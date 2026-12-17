import { cn } from "@/lib/utils";
import { horizontalGroups, horizontalViewBox } from "./logo-horizontal-paths";

/**
 * The horizontal Smart Life logo (store header): the "S" mark and "SMART LIFE" side by side, as
 * inline SVG (no request, sharp at any size). Same colours in light and dark mode (owner's spec).
 * Height comes from `className` (e.g. `h-8`).
 */
export function LogoHorizontal({ className, title = "Smart Life" }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox={horizontalViewBox}
      className={cn("w-auto shrink-0", className)}
      role="img"
      aria-label={title}
      focusable="false"
    >
      {horizontalGroups.map((group) => (
        <g key={group.transform} transform={group.transform}>
          {group.paths.map((shape) => (
            <path key={shape.d} d={shape.d} className={shape.tone === "blue" ? "fill-brand" : "fill-brand-gray"} />
          ))}
        </g>
      ))}
    </svg>
  );
}
