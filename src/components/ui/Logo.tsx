import { cn } from "@/lib/utils";
import { logoMark, logoText, type LogoTone } from "./logo-paths";

/**
 * The Smart Life logo as inline SVG (no request, sharp at any size), from src/assets/brand/logo.svg.
 * - `color`: brand blue and brand gray, for light backgrounds.
 * - `mono`: one colour (`currentColor`), for coloured backgrounds: set it with a text-* class.
 * - `dark`: for dark backgrounds (the admin's navy sidebar): blue stays, the gray parts turn white.
 * `withText={false}` draws the "S" mark only, `part="text"` the letters only (for a side-by-side
 * lockup). Height comes from `className` (e.g. `h-10`).
 */
export function Logo({
  variant = "color",
  withText = true,
  part = "full",
  className,
  title = "Smart Life",
}: {
  variant?: "color" | "mono" | "dark";
  withText?: boolean;
  part?: "full" | "text";
  className?: string;
  /** Accessible name. Pass "" when the logo is decorative (it is then hidden from screen readers). */
  title?: string;
}) {
  const fill = (tone: LogoTone) =>
    variant === "mono" ? "fill-current" : tone === "blue" ? "fill-brand" : variant === "dark" ? "fill-white" : "fill-brand-gray";
  const textOnly = part === "text";
  const decorative = title === "";

  return (
    <svg
      viewBox={textOnly ? "430 548 340 49" : withText ? "430 298 340 299" : "430 298 340 230"}
      className={cn("w-auto shrink-0", className)}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : title}
      aria-hidden={decorative || undefined}
      focusable="false"
    >
      {textOnly
        ? null
        : logoMark.map((shape) => <path key={shape.d} d={shape.d} className={fill(shape.tone)} />)}
      {withText || textOnly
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
