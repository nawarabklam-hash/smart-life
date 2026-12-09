import { IBM_Plex_Mono, IBM_Plex_Sans, IBM_Plex_Sans_Arabic } from "next/font/google";

/** One font for Arabic and English, store and admin (CLAUDE.md, Design). Exposed as --font-body. */
export const bodyFont = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

/**
 * Admin only (owner's choice, notifications): Latin faces of the same IBM Plex family for figures.
 * Prices in Plex Sans, order numbers in Plex Mono. Latin subset and one weight each, so they stay small.
 */
export const latinFont = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["600"],
  variable: "--font-plex-sans",
  display: "swap",
});

export const monoFont = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-plex-mono",
  display: "swap",
});
