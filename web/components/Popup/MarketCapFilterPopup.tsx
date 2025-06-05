"use client";

import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { useState } from "react";

type MarketCapFilter = {
  operator: "<" | ">" | "=";
  value: string;
};

export const MarketCapFilterPopup = ({
  isOpen,
  onClose,
  onApply,
  currentFilter,
}: {
  isOpen: boolean;
  onClose: () => void;
  onApply: (filter: MarketCapFilter | null) => void;
  currentFilter: MarketCapFilter | null;
}) => {
  const [operator, setOperator] = useState<"<" | ">" | "=">(
    currentFilter?.operator || ">"
  );
  const [value, setValue] = useState(currentFilter?.value || "");

  const handleApply = () => {
    if (!value) {
      onApply(null);
      onClose();
      return;
    }
    onApply({ operator, value });
    onClose();
  };

  const handleClear = () => {
    setOperator(">");
    setValue("");
    onApply(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-[#151515] p-6 rounded-lg border border-[#FFFFFF20] max-w-md w-full shadow-xl">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-white">Market Cap Filter</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex flex-col gap-4 mb-6">
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-300 w-24">Condition:</label>
            <select
              value={operator}
              onChange={(e) => setOperator(e.target.value as "<" | ">" | "=")}
              className="bg-[#FFFFFF10] border border-[#FFFFFF20] rounded px-3 py-2 text-white w-full focus:outline-none focus:ring-1 focus:ring-[#FFFFFF40] transition-all"
            >
              <option value="<">Less than</option>
              <option value=">">Greater than</option>
              <option value="=">Equal to</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-300 w-24">Value (USD):</label>
            <input
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Enter amount"
              className="bg-[#FFFFFF10] border border-[#FFFFFF20] rounded px-3 py-2 text-white w-full focus:outline-none focus:ring-1 focus:ring-[#FFFFFF40] transition-all"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={handleClear}
            className="bg-transparent border-[#FFFFFF20] hover:bg-[#FFFFFF10] hover:text-[#fff] transition-colors"
          >
            Clear Filter
          </Button>
          <Button
            onClick={handleApply}
            className="bg-[#FFFFFF15] hover:bg-[#FFFFFF25] transition-colors"
          >
            Apply Filter
          </Button>
        </div>
      </div>
    </div>
  );
};
