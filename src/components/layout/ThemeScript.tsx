import { THEME_STORAGE_KEY } from "@/hooks/use-theme";

/**
 * Runs before the first paint, so the page opens in the right mode with no white flash
 * (owner's store-shell spec): the customer's saved choice, else the device's setting.
 * It only reads localStorage (a display preference, nothing secret).
 */
const script = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
