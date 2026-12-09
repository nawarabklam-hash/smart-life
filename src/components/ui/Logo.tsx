import { cn } from "@/lib/utils";
import { logoMark, logoText, type LogoTone } from "./logo-paths";

/**
 * The Smart Life logo as inline SVG (no request, sharp at any size), from src/assets/brand/logo.svg.
 * - `color`: brand blue and brand gray, for light backgrounds.
 * - `mono`: one colour (`currentColor`), for coloured backgrounds: set it with a text-* class.
 * `withText={false}` draws the "S" mark only. Height comes from `className` (e.g. `h-10`).
 */
export function Logo({
  variant = "color",
  withText = true,
  className,
  title = "Smart Life",
}: {
  variant?: "color" | "mono";
  withText?: boolean;
  className?: string;
  /** Accessible name. Pass "" when the logo is decorative (it is then hidden from screen readers). */
  title?: string;
}) {
  const fill = (tone: LogoTone) =>
    variant === "mono" ? "fill-current" : tone === "blue" ? "fill-brand" : "fill-brand-gray";
  const decorative = title === "";

  return (
    <svg
      viewBox={withText ? "430 298 340 299" : "430 298 340 230"}
      className={cn("w-auto shrink-0", className)}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : title}
      aria-hidden={decorative || undefined}
      focusable="false"
    >
      {logoMark.map((part) => (
        <path key={part.d} d={part.d} className={fill(part.tone)} />
      ))}
      {withText
        ? logoText.map((letter) => (
            <path
              key={`${letter.x}`}
              d={letter.d}
              transform={`translate(${letter.x} ${letter.y})`}
              className={fill(letter.tone)}
            />
          ))
        : null}
    </svg>
  );
}
