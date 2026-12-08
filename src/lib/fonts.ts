import { IBM_Plex_Sans_Arabic } from "next/font/google";

/** One font for Arabic and English, store and admin (CLAUDE.md, Design). Exposed as --font-body. */
export const bodyFont = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});
