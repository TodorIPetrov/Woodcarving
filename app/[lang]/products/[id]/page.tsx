import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/dictionaries/getDictionary";
import { db } from "@/lib/firebase/admin";
import { normalizeCategory } from "@/lib/utils/categories";
import { getNumericPrice, resolvePriceMode } from "@/lib/utils/pricing";
import ProductClient from "./ProductClient";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://woodcarvingbg.eu';

export async function generateMetadata({ params }: { params: { lang: string, id: string } }): Promise<Metadata> {
  const dict = await getDictionary(params.lang as any);
  let title = "Kazanlak Woodcarving";
  let description = dict.metadata.site_description;
  let imageUrl = "";

  try {
    const doc = await db.collection("products").doc(params.id).get();
    if (doc.exists) {
      const data = doc.data() as any;
      title = data[`name_${params.lang}`] || data.name || title;
      description = data[`description_${params.lang}`] || data.description || description;
      imageUrl = (data.images && data.images.length > 0) ? data.images[0] : (data.image || "");
    }
  } catch (error) {}

  return {
    title: `${title} | Kazanlak Woodcarving`,
    description: description.substring(0, 160),
    openGraph: {
      title: title,
      description: description.substring(0, 160),
      images: imageUrl ? [{ url: imageUrl }] : [],
      type: 'website',
      locale: params.lang === 'bg' ? 'bg_BG' : 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description.substring(0, 160),
      images: imageUrl ? [imageUrl] : [],
    },
    alternates: {
      canonical: `${baseUrl}/${params.lang}/products/${params.id}`,
      languages: {
        'bg': `${baseUrl}/bg/products/${params.id}`,
        'en': `${baseUrl}/en/products/${params.id}`,
      },
    },
  };
}

export default async function ProductPage({ params }: { params: { lang: string, id: string } }) {
  const dict = await getDictionary(params.lang as any);

  let product: any = null;

  try {
    const doc = await db.collection("products").doc(params.id).get();
    if (doc.exists) {
      const data = doc.data() as any;
      product = {
        id: doc.id,
        ...data,
        category: normalizeCategory(data.category),
        priceMode: resolvePriceMode(data),
        name: data[`name_${params.lang}`] || data.name || '',
        description: data[`description_${params.lang}`] || data.description || '',
        woodType: data[`woodType_${params.lang}`] || data.woodType || '',
        createdAt: data.createdAt?.toDate?.()?.toISOString() || null,
      };
    }
  } catch (error) {
    console.error("Error fetching product:", error);
  }

  if (!product) {
    notFound();
  }

  const priceMode = resolvePriceMode(product);
  const numericPrice = getNumericPrice(product);

  // Build image URL for schema
  const schemaImage = (product.images && product.images.length > 0)
    ? product.images[0]
    : (product.image?.startsWith('http') ? product.image : `${baseUrl}${product.image || ''}`);

  const jsonLd: Record<string, any> = {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": product.name,
    "image": schemaImage,
    "description": product.description,
    "brand": {
      "@type": "Brand",
      "name": "Kazanlak Woodcarving",
    },
    "material": product.material || product.woodType || "Wood",
  };

  if (priceMode !== "request" && numericPrice > 0) {
    jsonLd.offers = {
      "@type": "Offer",
      "price": numericPrice,
      "priceCurrency": "EUR",
      "availability": product.isMadeToOrder ? "https://schema.org/PreOrder" : "https://schema.org/InStock",
      "seller": {
        "@type": "Organization",
        "name": "Kazanlak Woodcarving",
      },
    };
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd),
        }}
      />
      <ProductClient product={product} dict={dict.product} lang={params.lang} />
    </>
  );
}
