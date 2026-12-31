import { pageBlock } from "@/components/ui/card-styles";
import { productGrid } from "./toolbar-styles";

const block = `${pageBlock} rounded-md`;

/** Grey cards in the product card's shape while a list loads (owner's spec: six of them). */
export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <ul className={productGrid} aria-hidden>
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className="flex flex-col gap-2">
          <div className={`${block} aspect-square rounded-media`} />
          <div className={`${block} h-3 w-1/3`} />
          <div className={`${block} h-3.5 w-full`} />
          <div className={`${block} h-3.5 w-2/3`} />
          <div className={`${block} mt-1 h-4 w-1/2`} />
        </li>
      ))}
    </ul>
  );
}
