"use server";

import { db } from "@/lib/firebase/admin";
import * as admin from "firebase-admin";
import { revalidatePath } from "next/cache";
import { requireAdminAuth } from "@/lib/auth/adminSession";
import { normalizeCategory } from "@/lib/utils/categories";
import { sortProductsCatalogOrder } from "@/lib/utils/productSort";
import type { PriceMode } from "@/lib/utils/pricing";

function parsePriceMode(raw: FormDataEntryValue | null): PriceMode {
  const val = String(raw || "").trim().toLowerCase();
  if (val === "exact" || val === "from" || val === "request") {
    return val;
  }
  return "request";
}

function revalidateStorefront() {
  revalidatePath("/[lang]", "page");
  revalidatePath("/[lang]/catalogue", "page");
  revalidatePath("/[lang]/products/[id]", "page");
  revalidatePath("/[lang]/admin", "page");
}

export async function addProduct(formData: FormData) {
  try {
    await requireAdminAuth();

    const nameBG = String(formData.get("name_bg") || "").trim();
    const descBG = String(formData.get("description_bg") || "").trim();
    const nameEN = String(formData.get("name_en") || "").trim();
    const descEN = String(formData.get("description_en") || "").trim();
    const priceMode = parsePriceMode(formData.get("priceMode"));
    const priceStr = String(formData.get("price") || "").trim();
    const category = normalizeCategory(String(formData.get("category") || ""));
    const stockStatus = String(formData.get("stockStatus") || "В наличност");
    const material = String(formData.get("material") || "").trim();
    const widthStr = String(formData.get("width") || "").trim();
    const heightStr = String(formData.get("height") || "").trim();
    const files = formData.getAll("images") as File[];

    if (!nameBG || files.length === 0) {
      return { success: false, error: "Моля, попълнете задължителните полета и добавете поне една снимка." };
    }

    const parsedPrice = priceStr ? parseFloat(priceStr) : NaN;
    if (priceMode !== "request" && (!Number.isFinite(parsedPrice) || parsedPrice <= 0)) {
      return { success: false, error: "Моля, въведете валидна цена (по-голяма от 0) или изберете „Цена при запитване“." };
    }

    const price = Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : null;
    const width = widthStr ? parseFloat(widthStr) : null;
    const height = heightStr ? parseFloat(heightStr) : null;
    const dimensions = width && height ? `${width} × ${height} см` : (width ? `${width} см` : (height ? `${height} см` : ""));

    // Upload images to Firebase Storage
    const bucket = admin.storage().bucket(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET);
    const imageUrls: string[] = [];

    for (const file of files) {
      if (file.size === 0) continue;
      const fileName = `products/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
      const fileBuffer = Buffer.from(await file.arrayBuffer());
      const fileRef = bucket.file(fileName);
      await fileRef.save(fileBuffer, { metadata: { contentType: file.type } });
      await fileRef.makePublic();
      imageUrls.push(`https://storage.googleapis.com/${bucket.name}/${fileName}`);
    }

    // Add to Firestore
    const newDoc = db.collection("products").doc();
    const productData = {
      id: newDoc.id,
      name: nameBG,
      name_bg: nameBG,
      description_bg: descBG,
      name_en: nameEN || nameBG,
      description_en: descEN || descBG,
      price,
      priceMode,
      category,
      stockStatus,
      material,
      width,
      height,
      dimensions,
      images: imageUrls,
      image: imageUrls[0] || "", // fallback legacy
      isMadeToOrder: stockStatus === "Изработва се по поръчка",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    await newDoc.set(productData);
    revalidateStorefront();

    return { success: true, message: "Продуктът е добавен успешно!" };
  } catch (error: any) {
    if (error?.message === "Unauthorized") {
      return { success: false, error: "Нямате оторизиран достъп. Моля, влезте отново." };
    }
    console.error("Failed to add product:", error);
    return { success: false, error: "Грешка при добавяне: " + error.message };
  }
}

export async function getProducts() {
  try {
    await requireAdminAuth();

    const snapshot = await db.collection("products").orderBy("createdAt", "desc").get();
    const products = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        category: normalizeCategory(data.category),
        createdAt: data.createdAt?.toDate()?.toISOString() || null,
      };
    });
    return { success: true, products: sortProductsCatalogOrder(products) };
  } catch (error: any) {
    if (error?.message === "Unauthorized") {
      return { success: false, error: "Unauthorized" };
    }
    console.error("Failed to fetch products:", error);
    return { success: false, error: error.message };
  }
}

export async function deleteProduct(productId: string, imageUrl?: string) {
  try {
    await requireAdminAuth();

    const docRef = db.collection("products").doc(productId);
    const doc = await docRef.get();

    if (doc.exists) {
      const data = doc.data();
      const imagesToDelete = data?.images || (imageUrl ? [imageUrl] : []);

      for (const img of imagesToDelete) {
        try {
          if (img && img.includes("storage.googleapis.com")) {
            const bucket = admin.storage().bucket(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET);
            const pathParts = img.split(`${bucket.name}/`);
            if (pathParts.length > 1) {
              const fileName = pathParts[1];
              await bucket.file(fileName).delete();
            }
          }
        } catch (e) {
          console.error("Failed to delete image from storage:", img, e);
        }
      }
    }

    await docRef.delete();
    revalidateStorefront();
    return { success: true };
  } catch (error: any) {
    if (error?.message === "Unauthorized") {
      return { success: false, error: "Нямате оторизиран достъп." };
    }
    console.error("Failed to delete product:", error);
    return { success: false, error: error.message };
  }
}

export async function updateProduct(formData: FormData) {
  try {
    await requireAdminAuth();

    const id = String(formData.get("id") || "").trim();
    const nameBG = String(formData.get("name_bg") || "").trim();
    const descBG = String(formData.get("description_bg") || "").trim();
    const nameEN = String(formData.get("name_en") || "").trim();
    const descEN = String(formData.get("description_en") || "").trim();
    const priceMode = parsePriceMode(formData.get("priceMode"));
    const priceStr = String(formData.get("price") || "").trim();
    const category = normalizeCategory(String(formData.get("category") || ""));
    const stockStatus = String(formData.get("stockStatus") || "В наличност");
    const material = String(formData.get("material") || "").trim();
    const widthStr = String(formData.get("width") || "").trim();
    const heightStr = String(formData.get("height") || "").trim();
    const files = formData.getAll("images") as File[];
    const existingImagesStr = formData.get("existingImages") as string;
    const existingImages = existingImagesStr ? JSON.parse(existingImagesStr) : [];

    if (!id || !nameBG) {
      return { success: false, error: "Липсва ID или име на продукта." };
    }

    const parsedPrice = priceStr ? parseFloat(priceStr) : NaN;
    if (priceMode !== "request" && (!Number.isFinite(parsedPrice) || parsedPrice <= 0)) {
      return { success: false, error: "Моля, въведете валидна цена (по-голяма от 0) или изберете „Цена при запитване“." };
    }

    const width = widthStr ? parseFloat(widthStr) : null;
    const height = heightStr ? parseFloat(heightStr) : null;
    const dimensions = width && height ? `${width} × ${height} см` : (width ? `${width} см` : (height ? `${height} см` : ""));

    const updateData: any = {
      name: nameBG,
      name_bg: nameBG,
      description_bg: descBG,
      name_en: nameEN,
      description_en: descEN,
      priceMode,
      category,
      stockStatus,
      material,
      width,
      height,
      dimensions,
      isMadeToOrder: stockStatus === "Изработва се по поръчка",
    };

    if (priceStr) {
      updateData.price = Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : null;
    } else if (priceMode !== "request") {
      updateData.price = null;
    }

    const bucket = admin.storage().bucket(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET);
    const newImageUrls: string[] = [];

    // Upload new images if provided
    for (const file of files) {
      if (file.size === 0) continue;
      const fileName = `products/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
      const fileBuffer = Buffer.from(await file.arrayBuffer());
      const fileRef = bucket.file(fileName);
      await fileRef.save(fileBuffer, { metadata: { contentType: file.type } });
      await fileRef.makePublic();
      newImageUrls.push(`https://storage.googleapis.com/${bucket.name}/${fileName}`);
    }

    const finalImages = [...existingImages, ...newImageUrls];
    updateData.images = finalImages;
    updateData.image = finalImages[0] || ""; // fallback legacy

    await db.collection("products").doc(id).update(updateData);
    revalidateStorefront();
    return { success: true, message: "Продуктът е обновен успешно!" };
  } catch (error: any) {
    if (error?.message === "Unauthorized") {
      return { success: false, error: "Нямате оторизиран достъп. Моля, влезте отново." };
    }
    console.error("Failed to update product:", error);
    return { success: false, error: "Грешка при редакция: " + error.message };
  }
}

export async function setAllProductsPriceOnRequest() {
  try {
    await requireAdminAuth();

    const snapshot = await db.collection("products").get();
    if (snapshot.empty) {
      return { success: true, count: 0, message: "Няма продукти за обновяване." };
    }

    const batchSize = 400;
    const docs = snapshot.docs;
    for (let i = 0; i < docs.length; i += batchSize) {
      const batch = db.batch();
      const chunk = docs.slice(i, i + batchSize);
      for (const doc of chunk) {
        batch.update(doc.ref, { priceMode: "request" });
      }
      await batch.commit();
    }

    revalidateStorefront();
    return {
      success: true,
      count: docs.length,
      message: `${docs.length} продукта са зададени като „Цена при запитване“ (числовите цени са запазени).`,
    };
  } catch (error: any) {
    if (error?.message === "Unauthorized") {
      return { success: false, error: "Нямате оторизиран достъп." };
    }
    console.error("Failed to update all products priceMode:", error);
    return { success: false, error: "Грешка при масова промяна: " + error.message };
  }
}
