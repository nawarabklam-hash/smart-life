import type { MetadataRoute } from "next";

/** Web app manifest: name and icons when the store is added to a phone's home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Smart Life",
    short_name: "Smart Life",
    start_url: "/ar",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#009fe3",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
