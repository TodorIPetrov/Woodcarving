"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { normalizeCategory } from "@/lib/utils/categories";
import { formatProductPrice, resolvePriceMode } from "@/lib/utils/pricing";
import { getProductPriorityTier, sortProductsCatalogOrder } from "@/lib/utils/productSort";

interface Product {
  id: string;
  name: string;
  name_bg?: string;
  name_en?: string;
  description: string;
  price?: number | null;
  priceMode?: string | null;
  image?: string;
  images?: string[];
  category?: string;
  isMadeToOrder?: boolean;
  width?: number | null;
  height?: number | null;
  dimensions?: string;
  createdAt?: string | null;
}

interface CatalogueDict {
  made_to_order: string;
  in_stock?: string;
  view: string;
  search_placeholder: string;
  sort_by: string;
  sort_price_asc: string;
  sort_price_desc: string;
  sort_newest: string;
  all_categories: string;
  no_results: string;
  category_icons: string;
  category_reliefs: string;
  category_panels: string;
  category_custom: string;
  filter_availability?: string;
  filter_all?: string;
  filter_in_stock?: string;
  filter_made_to_order?: string;
  occasion_title?: string;
  occasion_all?: string;
  occasion_new_home?: string;
  occasion_jubilee?: string;
  occasion_name_day?: string;
  showing_prefix?: string;
  showing_of?: string;
  showing_suffix?: string;
  clear_filters?: string;
  show_all_products?: string;
  price_on_request?: string;
  price_from?: string;
}

export default function CatalogueClient({
  products,
  dict,
  lang,
  initialCategory = "all",
}: {
  products: Product[];
  dict: CatalogueDict;
  lang: string;
  initialCategory?: string;
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(
    initialCategory === "all" ? "all" : normalizeCategory(initialCategory) || "all"
  );
  const [availability, setAvailability] = useState<"all" | "in_stock" | "made_to_order">("all");
  const [occasion, setOccasion] = useState<"all" | "new_home" | "jubilee" | "name_day">("all");
  const [sortBy, setSortBy] = useState("newest");

  useEffect(() => {
    setCategory(
      initialCategory === "all" ? "all" : normalizeCategory(initialCategory) || "all"
    );
  }, [initialCategory]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const catParam = params.get("category");
      if (catParam) {
        setCategory(catParam === "all" ? "all" : normalizeCategory(catParam) || "all");
      }
    }
  }, []);

  const handleCategoryChange = (nextCategory: string) => {
    const normalized = nextCategory === "all" ? "all" : normalizeCategory(nextCategory) || "all";
    setCategory(normalized);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (normalized === "all") {
        url.searchParams.delete("category");
      } else {
        url.searchParams.set("category", normalized);
      }
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: products.length,
      Icons: 0,
      Reliefs: 0,
      Panels: 0,
      Custom: 0,
    };
    for (const p of products) {
      const cat = normalizeCategory(p.category);
      if (cat in counts) counts[cat] += 1;
    }
    return counts;
  }, [products]);

  const categories = [
    { key: "all", label: dict.all_categories },
    { key: "Icons", label: dict.category_icons },
    { key: "Reliefs", label: dict.category_reliefs },
    { key: "Panels", label: dict.category_panels },
    { key: "Custom", label: dict.category_custom },
  ];

  const occasions = [
    { key: "all", label: dict.occasion_all || "Всички поводи" },
    { key: "new_home", label: dict.occasion_new_home || "За нов дом" },
    { key: "jubilee", label: dict.occasion_jubilee || "За юбилей / рожден ден" },
    { key: "name_day", label: dict.occasion_name_day || "За имен ден" },
  ];

  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Filter by search
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }

    // Filter by normalized canonical category
    if (category !== "all") {
      result = result.filter((p) => normalizeCategory(p.category) === category);
    }

    // Filter by availability
    if (availability === "in_stock") {
      result = result.filter((p) => !p.isMadeToOrder);
    } else if (availability === "made_to_order") {
      result = result.filter((p) => p.isMadeToOrder);
    }

    // Filter by occasion (matches BG + EN keywords and canonical categories)
    if (occasion !== "all") {
      if (occasion === "new_home") {
        result = result.filter((p) => {
          const cat = normalizeCategory(p.category);
          const text = (p.name + " " + p.description).toLowerCase();
          return (
            cat === "Icons" ||
            cat === "Panels" ||
            text.includes("вечеря") ||
            text.includes("last supper") ||
            text.includes("икона") ||
            text.includes("icon") ||
            text.includes("богородица") ||
            text.includes("virgin mary") ||
            text.includes("theotokos") ||
            text.includes("дом") ||
            text.includes("home") ||
            text.includes("house") ||
            text.includes("плакет") ||
            text.includes("plaque") ||
            text.includes("панел") ||
            text.includes("пано") ||
            text.includes("panel") ||
            text.includes("rosette")
          );
        });
      } else if (occasion === "jubilee") {
        result = result.filter((p) => {
          const cat = normalizeCategory(p.category);
          const text = (p.name + " " + p.description).toLowerCase();
          return (
            cat === "Reliefs" ||
            text.includes("георги") ||
            text.includes("george") ||
            text.includes("димитър") ||
            text.includes("dimitar") ||
            text.includes("demetrius") ||
            text.includes("николай") ||
            text.includes("nicholas") ||
            text.includes("релеф") ||
            text.includes("relief") ||
            text.includes("вечеря") ||
            text.includes("last supper") ||
            text.includes("плакет") ||
            text.includes("plaque")
          );
        });
      } else if (occasion === "name_day") {
        result = result.filter((p) => {
          const cat = normalizeCategory(p.category);
          const text = (p.name + " " + p.description).toLowerCase();
          return (
            cat === "Icons" ||
            text.includes("св.") ||
            text.includes("st.") ||
            text.includes("saint") ||
            text.includes("икона") ||
            text.includes("icon") ||
            text.includes("георги") ||
            text.includes("george") ||
            text.includes("димитър") ||
            text.includes("demetrius") ||
            text.includes("николай") ||
            text.includes("nicholas") ||
            text.includes("мина") ||
            text.includes("mina") ||
            text.includes("йоан") ||
            text.includes("john") ||
            text.includes("петка") ||
            text.includes("petka") ||
            text.includes("богородица") ||
            text.includes("virgin mary") ||
            text.includes("theotokos")
          );
        });
      }
    }

    // Sort: always keep written name + size items at the top when breaking ties or in default order
    switch (sortBy) {
      case "price_asc":
        result = sortProductsCatalogOrder(result).sort((a, b) => {
          const aReq = resolvePriceMode(a) === "request";
          const bReq = resolvePriceMode(b) === "request";
          if (aReq && bReq) return getProductPriorityTier(a) - getProductPriorityTier(b);
          if (aReq) return 1;
          if (bReq) return -1;
          const diff = Number(a.price || 0) - Number(b.price || 0);
          return diff !== 0 ? diff : getProductPriorityTier(a) - getProductPriorityTier(b);
        });
        break;
      case "price_desc":
        result = sortProductsCatalogOrder(result).sort((a, b) => {
          const aReq = resolvePriceMode(a) === "request";
          const bReq = resolvePriceMode(b) === "request";
          if (aReq && bReq) return getProductPriorityTier(a) - getProductPriorityTier(b);
          if (aReq) return 1;
          if (bReq) return -1;
          const diff = Number(b.price || 0) - Number(a.price || 0);
          return diff !== 0 ? diff : getProductPriorityTier(a) - getProductPriorityTier(b);
        });
        break;
      case "newest":
      default:
        result = sortProductsCatalogOrder(result);
        break;
    }

    return result;
  }, [products, search, category, availability, occasion, sortBy]);

  return (
    <>
      {/* Search and Sort Controls */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-grow">
          <svg
            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-custom-muted"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={dict.search_placeholder}
            className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-custom-gold focus:ring-1 focus:ring-custom-gold transition-colors text-sm"
          />
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="px-4 py-3 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-custom-gold text-sm text-custom-charcoal cursor-pointer"
        >
          <option value="newest">{dict.sort_newest}</option>
          <option value="price_asc">{dict.sort_price_asc}</option>
          <option value="price_desc">{dict.sort_price_desc}</option>
        </select>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 mb-4">
        {categories.map((cat) => (
          <button
            key={cat.key}
            type="button"
            onClick={() => handleCategoryChange(cat.key)}
            className={`px-4 py-2 rounded-full text-xs md:text-sm font-semibold transition-all duration-200 cursor-pointer ${
              category === cat.key
                ? "bg-custom-forest text-white shadow-md"
                : "bg-white text-custom-charcoal/70 border border-gray-200 hover:border-custom-gold hover:text-custom-gold"
            }`}
          >
            {cat.label} ({categoryCounts[cat.key] ?? 0})
          </button>
        ))}
      </div>

      {/* Secondary Filters: Availability & Occasion */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8 p-3 bg-white/70 backdrop-blur-sm rounded-xl border border-gray-100 text-xs">
        {/* Availability Filter */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-custom-charcoal uppercase tracking-wider text-[11px]">
            {dict.filter_availability || "Наличност:"}
          </span>
          <button
            type="button"
            onClick={() => setAvailability("all")}
            className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
              availability === "all"
                ? "bg-custom-forest text-white"
                : "bg-gray-100 hover:bg-gray-200 text-custom-charcoal/80"
            }`}
          >
            {dict.filter_all || "Всички"}
          </button>
          <button
            type="button"
            onClick={() => setAvailability("in_stock")}
            className={`px-3 py-1.5 rounded-md font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
              availability === "in_stock"
                ? "bg-emerald-700 text-white"
                : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            {dict.filter_in_stock || "В наличност (до 24ч)"}
          </button>
          <button
            type="button"
            onClick={() => setAvailability("made_to_order")}
            className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
              availability === "made_to_order"
                ? "bg-amber-700 text-white"
                : "bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200"
            }`}
          >
            {dict.filter_made_to_order || "По поръчка"}
          </button>
        </div>

        {/* Occasion Filter */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-custom-charcoal uppercase tracking-wider text-[11px]">
            {dict.occasion_title || "Повод:"}
          </span>
          {occasions.map((occ) => (
            <button
              key={occ.key}
              type="button"
              onClick={() => setOccasion(occ.key as any)}
              className={`px-2.5 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                occasion === occ.key
                  ? "bg-custom-gold text-white font-bold"
                  : "bg-gray-100 hover:bg-gray-200 text-custom-charcoal/70"
              }`}
            >
              {occ.label}
            </button>
          ))}
        </div>
      </div>

      {/* Product count and active filters indicator */}
      <div className="flex justify-between items-center mb-6 text-xs text-custom-muted px-1">
        <span>
          {dict.showing_prefix || "Показани"}{" "}
          <strong className="text-custom-forest">{filteredProducts.length}</strong>{" "}
          {dict.showing_of || "от"} {products.length} {dict.showing_suffix || "творби"}
        </span>
        {(search || category !== "all" || availability !== "all" || occasion !== "all") && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              handleCategoryChange("all");
              setAvailability("all");
              setOccasion("all");
            }}
            className="text-custom-forest hover:text-custom-gold underline font-semibold cursor-pointer"
          >
            {dict.clear_filters || "Изчисти филтрите"}
          </button>
        )}
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="text-center py-16 text-custom-muted bg-white rounded-xl border border-gray-100 p-8">
          <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <p className="text-lg mb-4">{dict.no_results}</p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              handleCategoryChange("all");
              setAvailability("all");
              setOccasion("all");
            }}
            className="px-6 py-2.5 bg-custom-forest text-white text-xs font-bold uppercase tracking-wider rounded hover:bg-custom-forest/90 transition-colors"
          >
            {dict.show_all_products || "Покажи всички продукти"}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {filteredProducts.map((p) => {
            const imageSrc =
              p.images && p.images.length > 0 ? p.images[0] : p.image;
            const priceInfo = formatProductPrice(p, dict);

            return (
              <Link
                href={`/${lang}/products/${p.id}`}
                key={p.id}
                className="bg-white rounded-lg overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 flex flex-col h-full group cursor-pointer hover:-translate-y-1"
              >
                <div className="relative h-64 bg-custom-parchment flex items-center justify-center border-b border-gray-50 overflow-hidden">
                  {imageSrc ? (
                    <Image
                      src={imageSrc}
                      alt={p.name}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-700"
                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    />
                  ) : (
                    <div className="w-full h-full border border-dashed border-gray-300 rounded flex items-center justify-center text-gray-400 text-xs bg-custom-parchment text-center p-2">
                      {p.name}
                    </div>
                  )}

                  {p.isMadeToOrder ? (
                    <div className="absolute top-3 right-3 bg-white/95 backdrop-blur text-amber-800 text-[10px] font-bold px-2.5 py-1 rounded-full shadow-sm border border-amber-200 uppercase tracking-wider">
                      {dict.made_to_order}
                    </div>
                  ) : (
                    <div className="absolute top-3 right-3 bg-emerald-50 text-emerald-800 text-[10px] font-bold px-2.5 py-1 rounded-full shadow-sm border border-emerald-200 uppercase tracking-wider">
                      {dict.in_stock || "В наличност"}
                    </div>
                  )}
                </div>

                <div className="p-6 flex flex-col flex-grow text-center">
                  <h3 className="font-bold text-custom-charcoal text-base mb-1.5 group-hover:text-custom-gold transition-colors">
                    {p.name}
                  </h3>
                  {p.dimensions && (
                    <p className="text-xs font-medium text-custom-forest/80 mb-2">
                      {lang === "en" ? p.dimensions.replace(/см/g, "cm") : p.dimensions}
                    </p>
                  )}
                  <p className="text-xs text-custom-muted mb-4 flex-grow line-clamp-3">
                    {p.description}
                  </p>
                  <div className="mt-auto">
                    <p
                      className={
                        priceInfo.mode === "request"
                          ? "text-custom-forest font-semibold text-base mb-4"
                          : "text-custom-gold font-bold text-xl mb-4"
                      }
                    >
                      {priceInfo.label}
                    </p>
                    <div className="block w-full py-2.5 bg-custom-forest hover:bg-custom-forest/90 text-white font-bold text-xs tracking-widest uppercase transition-colors rounded shadow-sm">
                      {dict.view}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
