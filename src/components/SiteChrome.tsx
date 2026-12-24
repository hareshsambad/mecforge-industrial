import Link from "next/link";
import { site, whatsappLink } from "@/data/site";
import { ContactBar, Header } from "./Header";
import { Logo } from "./Logo";

const org = {
  "@context": "https://schema.org", "@type": "Organization", name: site.name, legalName: site.company, url: site.url, logo: `${site.url}/icon.svg`,
  description: site.description, contactPoint: { "@type": "ContactPoint", telephone: site.contact.phone, contactType: "sales", areaServed: "Worldwide" },
};

/** Header, footer and phone contact bar around every public page. */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <>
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
    </>
  );
}
