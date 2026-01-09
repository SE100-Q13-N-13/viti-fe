import { SlidersHorizontal } from "lucide-react";
import { shopCategories, shopPrices } from "@/data/mockData";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function FilterSection() {
  return (
    <ScrollArea className="w-full lg:w-[262px] shrink-0 pr-0 lg:pr-8 space-y-8">
      <div className="flex items-center gap-2 mb-6 text-gray-900 font-semibold">
        <SlidersHorizontal className="w-5 h-5" />
        <span>Filter</span>
      </div>

      <div className="space-y-4 mb-8">
        <h3 className="font-semibold text-sm uppercase tracking-wider text-black">Categories</h3>
        <div className="flex flex-col space-y-3">
          {shopCategories.map((cat, idx) => (
            <button
              key={idx}
              className={`text-left text-sm transition-colors ${
                cat === "Laptop" 
                  ? "font-semibold text-black border-b border-black w-fit pb-0.5" 
                  : "text-gray-500 hover:text-black"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="font-semibold text-sm uppercase tracking-wider text-gray-900">Price</h3>
        <div className="flex flex-col space-y-3">
          {shopPrices.map((price, idx) => (
            <div key={idx} className="flex items-center space-x-3">
              <Checkbox 
                id={`price-${idx}`} 
                className="rounded border-gray-400 data-[state=checked]:bg-black data-[state=checked]:text-white"
                checked={idx === 1} // Mock checked state
              />
              <Label 
                htmlFor={`price-${idx}`} 
                className="text-sm text-gray-600 font-normal cursor-pointer hover:text-black"
              >
                {price}
              </Label>
            </div>
          ))}
        </div>
      </div>
    </ScrollArea>
  );
}