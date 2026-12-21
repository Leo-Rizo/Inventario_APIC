import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Inventario APIC",
  description: "Sistema interno de inventario de Constructora APIC",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body>{children}</body></html>;
}
