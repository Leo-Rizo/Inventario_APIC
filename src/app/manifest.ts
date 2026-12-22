import type { MetadataRoute } from "next";

// Manifest de la PWA. Solo describe la app instalable; no contiene datos.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Inventario APIC",
    short_name: "APIC",
    description: "Sistema interno de inventario de Constructora APIC",
    lang: "es",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F7F7F7",
    theme_color: "#294260",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
