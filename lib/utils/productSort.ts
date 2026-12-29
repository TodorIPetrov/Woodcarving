export interface SortableProduct {
  id?: string;
  name?: string;
  name_bg?: string;
  name_en?: string;
  dimensions?: string | null;
  width?: number | null;
  height?: number | null;
  createdAt?: string | number | Date | { toDate?: () => Date } | null;
}

const GENERATED_NAME_PATTERNS = [
  /^дърворезба\s*[-–—]\s*модел\s*\d+/i,
  /^woodcarving\s*[-–—]\s*model\s*\d+/i,
  /^(?:модел|model)\s*\d+$/i,
];

export function isGeneratedProductName(product: SortableProduct): boolean {
  const candidates = [product.name_bg, product.name, product.name_en]
    .map((v) => (typeof v === "string" ? v.trim() : ""))
    .filter(Boolean);

  if (candidates.length === 0) return true;

  // Treat as generated if the primary BG/default name (or only available name) matches generated patterns
  const primary = candidates[0];
  return GENERATED_NAME_PATTERNS.some((re) => re.test(primary));
}

export function hasProductDimensions(product: SortableProduct): boolean {
  if (typeof product.dimensions === "string" && product.dimensions.trim().length > 0) {
    return true;
  }
  if (typeof product.width === "number" && Number.isFinite(product.width) && product.width > 0) {
    return true;
  }
  if (typeof product.height === "number" && Number.isFinite(product.height) && product.height > 0) {
    return true;
  }
  return false;
}

/**
 * Priority tiers for catalog ordering:
 * 0 - Written (non-generated) name AND size/dimensions (top)
 * 1 - Written (non-generated) name without size (middle)
 * 2 - Auto-generated name ("Дърворезба - Модел ..." / "Woodcarving - Model ...") (bottom)
 */
export function getProductPriorityTier(product: SortableProduct): 0 | 1 | 2 {
  if (isGeneratedProductName(product)) return 2;
  if (hasProductDimensions(product)) return 0;
  return 1;
}

function getTimestampMs(value: SortableProduct["createdAt"]): number | null {
  if (!value) return null;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isFinite(ms) ? ms : null;
  }
  if (typeof value === "string") {
    const ms = Date.parse(value);
    return Number.isFinite(ms) ? ms : null;
  }
  if (typeof value === "object" && typeof value.toDate === "function") {
    const d = value.toDate();
    if (d instanceof Date && Number.isFinite(d.getTime())) return d.getTime();
  }
  return null;
}

function extractNumericSuffix(product: SortableProduct): number | null {
  const nameCandidates = [product.name_bg, product.name, product.name_en];
  for (const raw of nameCandidates) {
    if (typeof raw !== "string") continue;
    const m = raw.match(/(?:модел|model)\s*(\d+)/i);
    if (m) return parseInt(m[1], 10);
  }
  if (typeof product.id === "string") {
    const m = product.id.match(/drive_prod_(\d+)$/i) || product.id.match(/(\d+)$/);
    if (m) return parseInt(m[1], 10);
  }
  return null;
}

export function sortProductsCatalogOrder<T extends SortableProduct>(products: T[]): T[] {
  return [...products].sort((a, b) => {
    const tierDiff = getProductPriorityTier(a) - getProductPriorityTier(b);
    if (tierDiff !== 0) return tierDiff;

    const timeA = getTimestampMs(a.createdAt);
    const timeB = getTimestampMs(b.createdAt);
    if (timeA !== null && timeB !== null && Math.abs(timeA - timeB) > 1000) {
      return timeB - timeA;
    }

    const numA = extractNumericSuffix(a);
    const numB = extractNumericSuffix(b);
    if (numA !== null && numB !== null && numA !== numB) {
      return numA - numB;
    }

    const labelA = (a.name_bg || a.name || a.name_en || a.id || "").trim();
    const labelB = (b.name_bg || b.name || b.name_en || b.id || "").trim();
    return labelA.localeCompare(labelB, "bg", { numeric: true, sensitivity: "base" });
  });
}
