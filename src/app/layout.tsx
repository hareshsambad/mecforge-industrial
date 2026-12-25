import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { site } from "@/data/site";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font", display: "swap" });

export const viewport: Viewport = { themeColor: "#0b2229" };
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "Kriston | Aluminium piston manufacturer in India", template: "%s | Kriston" },
  description: site.description,
  openGraph: { type: "website", siteName: site.name, images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Kriston aluminium pistons" }] },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body>{children}</body>
    </html>
  );
}
