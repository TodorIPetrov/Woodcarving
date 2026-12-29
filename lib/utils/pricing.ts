export type PriceMode = "request" | "exact" | "from";

export interface PriceableProduct {
  priceMode?: string | null;
  price?: number | string | null;
}

export interface PriceDict {
  price_on_request?: string;
  price_from?: string;
}

export function getNumericPrice(product: PriceableProduct): number {
  const num = Number(product?.price);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

export function resolvePriceMode(product: PriceableProduct): PriceMode {
  const numericPrice = getNumericPrice(product);
  const rawMode = (product?.priceMode || "").trim().toLowerCase();

  if (rawMode === "request") {
    return "request";
  }
  if (rawMode === "from" && numericPrice > 0) {
    return "from";
  }
  if (rawMode === "exact" && numericPrice > 0) {
    return "exact";
  }

  return numericPrice > 0 ? "exact" : "request";
}

export function formatProductPrice(
  product: PriceableProduct,
  dict?: PriceDict,
  options?: { decimals?: number }
): { mode: PriceMode; label: string; numericPrice: number } {
  const mode = resolvePriceMode(product);
  const numericPrice = getNumericPrice(product);
  const decimals = options?.decimals ?? 2;

  if (mode === "request") {
    return {
      mode,
      label: dict?.price_on_request || "Цена при запитване",
      numericPrice: 0,
    };
  }

  const formatted = decimals === 0 ? `${Math.round(numericPrice)}` : numericPrice.toFixed(decimals);

  if (mode === "from") {
    const prefix = dict?.price_from || "От";
    return {
      mode,
      label: `${prefix} €${formatted}`,
      numericPrice,
    };
  }

  return {
    mode,
    label: `€${formatted}`,
    numericPrice,
  };
}
