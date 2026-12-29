"use client";

import { useState } from "react";

interface PersonalizationProps {
  basePrice: number;
  surcharge: number;
  isPriceOnRequest?: boolean;
  onUpdate: (total: number, text: string) => void;
  dict?: any;
}

const MAX_ENGRAVING_LENGTH = 40;

export default function PersonalizationModule({
  basePrice,
  surcharge,
  isPriceOnRequest = false,
  onUpdate,
  dict,
}: PersonalizationProps) {
  const [isPersonalized, setIsPersonalized] = useState(false);
  const [text, setText] = useState("");

  const safeBase = Number.isFinite(basePrice) ? basePrice : 0;

  const t = dict || {
    engraving: "Custom Engraving",
    engraving_placeholder: "Enter text for engraving",
    engraving_label: `Engraving Text (Max ${MAX_ENGRAVING_LENGTH} characters)`,
  };

  const handleToggle = (checked: boolean) => {
    setIsPersonalized(checked);
    const nextTotal = isPriceOnRequest ? 0 : checked ? safeBase + surcharge : safeBase;
    onUpdate(nextTotal, checked ? text : "");
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setText(val);
    const nextTotal = isPriceOnRequest ? 0 : safeBase + surcharge;
    onUpdate(nextTotal, val);
  };

  return (
    <div className="mt-6 p-6 bg-white border border-gray-200 shadow-sm rounded-xl">
      <label className="flex items-center space-x-3 cursor-pointer mb-4">
        <input
          type="checkbox"
          className="form-checkbox h-5 w-5 text-custom-forest rounded border-gray-300 bg-white focus:ring-custom-forest"
          checked={isPersonalized}
          onChange={(e) => handleToggle(e.target.checked)}
        />
        <span className="text-lg font-medium text-custom-charcoal">
          {t.engraving} (+€{surcharge.toFixed(2)})
        </span>
      </label>

      {isPersonalized && (
        <div className="animate-fade-in mt-4">
          <label className="block text-sm text-custom-muted mb-2">{t.engraving_label}</label>
          <input
            type="text"
            maxLength={MAX_ENGRAVING_LENGTH}
            value={text}
            onChange={handleTextChange}
            placeholder={t.engraving_placeholder}
            className="w-full px-4 py-3 bg-custom-parchment border border-gray-200 rounded-lg text-custom-charcoal placeholder-gray-400 focus:outline-none focus:border-custom-forest focus:ring-1 focus:ring-custom-forest transition-colors"
          />
          <div className="text-right text-xs text-custom-muted mt-2">
            {text.length} / {MAX_ENGRAVING_LENGTH}
          </div>
        </div>
      )}
    </div>
  );
}
