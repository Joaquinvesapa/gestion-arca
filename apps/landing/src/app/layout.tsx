import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import "./globals.css";

// Placeholder fonts: replace once the visual identity is defined.
const fontSans = Geist({ variable: "--font-sans", subsets: ["latin"] });
const fontMono = Geist_Mono({ variable: "--font-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "gestion-arca — Automatizá ARCA para todos tus clientes",
  description: "Gestiones masivas en ARCA para estudios contables.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR">
      <body className={`${fontSans.variable} ${fontMono.variable}`}>{children}</body>
    </html>
  );
}
