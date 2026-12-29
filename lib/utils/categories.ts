export const CANONICAL_CATEGORIES = ["Icons", "Reliefs", "Panels", "Custom"] as const;

export type CanonicalCategory = (typeof CANONICAL_CATEGORIES)[number];

const CATEGORY_MAP: Record<string, CanonicalCategory> = {
  icons: "Icons",
  icon: "Icons",
  "икони": "Icons",
  "икона": "Icons",
  reliefs: "Reliefs",
  relief: "Reliefs",
  "релефи": "Reliefs",
  "релеф": "Reliefs",
  panels: "Panels",
  panel: "Panels",
  "пана": "Panels",
  "пано": "Panels",
  "панели": "Panels",
  "панел": "Panels",
  custom: "Custom",
  "по поръчка": "Custom",
  "индивидуални проекти": "Custom",
};

export function normalizeCategory(raw?: string | null): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  const mapped = CATEGORY_MAP[trimmed.toLowerCase()];
  return mapped || trimmed;
}
