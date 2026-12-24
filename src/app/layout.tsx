import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import Link from "next/link";
import { ContactBar, Header } from "@/components/Header";
import { Logo } from "@/components/Logo";
import { site, whatsappLink } from "@/data/site";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font", display: "swap" });

export const viewport: Viewport = { themeColor: "#17338f" };
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "Kriston | Aluminium piston manufacturer in India", template: "%s | Kriston" },
  description: site.description,
  openGraph: { type: "website", siteName: site.name, images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Kriston aluminium pistons" }] },
  twitter: { card: "summary_large_image" },
};

const org = {
  "@context": "https://schema.org", "@type": "Organization", name: site.name, legalName: site.company, url: site.url, logo: `${site.url}/icon.svg`,
  description: site.description, contactPoint: { "@type": "ContactPoint", telephone: site.contact.phone, contactType: "sales", areaServed: "Worldwide" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <footer className="foot">
          <div className="wrap foot-in">
            <div><Logo className="foot-logo" /><p>Pistons by {site.company}, India.</p></div>
            <nav aria-label="Footer">
              <Link href="/pistons">Pistons</Link>
              <Link href="/#making">How we make them</Link>
              <Link href="/about">About us</Link>
              <Link href="/quote">Get a quote</Link>
            </nav>
            <p className="foot-contact">
              <a href={whatsappLink()} target="_blank" rel="noopener">WhatsApp</a>
              <a href={`tel:${site.contact.phone}`}>{site.contact.phoneDisplay}</a>
              {site.contact.email && <a href={`mailto:${site.contact.email}`}>{site.contact.email}</a>}
            </p>
          </div>
        </footer>
        <ContactBar />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }} />
      </body>
    </html>
  );
}
