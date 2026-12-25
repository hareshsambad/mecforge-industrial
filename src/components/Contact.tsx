import Link from "next/link";
import { site, whatsappLink } from "@/data/site";
import { Phone, WhatsApp } from "./Icons";
import { IndiaTime } from "./IndiaTime";

export function ContactCard() {
  const c = site.contact;
  return (
    <div className="card-contact">
      <h3>Talk to {c.person}</h3>
      <p>You deal directly with the workshop, not an agent.</p>
      <a className="btn btn-white btn-big" href={whatsappLink()} target="_blank" rel="noopener"><WhatsApp />Message on WhatsApp</a>
      <a className="btn btn-ghost btn-big" href={`tel:${c.phone}`}><Phone />{c.phoneDisplay}</a>
      {c.email && <a className="plain" href={`mailto:${c.email}`}>{c.email}</a>}
      {c.address && <p>{c.address}</p>}
      <IndiaTime />
    </div>
  );
}

export function ContactBand() {
  return (
    <section className="band" id="contact">
      <div className="wrap band-in">
        <div>
          <h2>Start with whatever you have.</h2>
          <dl className="ways">
            <div><dt>A piston from our range</dt><dd>Tell us which one, the size and how many.</dd></div>
            <div><dt>A drawing</dt><dd>Send a PDF, CAD file or a clear photo. We make the piston to it.</dd></div>
            <div><dt>A sample piston</dt><dd>Send us one. We measure it and make yours to match.</dd></div>
          </dl>
          <Link className="btn btn-main btn-big" href="/quote">Get a quote</Link>
        </div>
        <ContactCard />
      </div>
    </section>
  );
}
