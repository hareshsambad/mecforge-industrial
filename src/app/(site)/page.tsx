import Image from "next/image";
import Link from "next/link";
import { ContactBand } from "@/components/Contact";
import { WhatsApp } from "@/components/Icons";
import { HeroLineup } from "@/components/HeroLineup";
import { MakingStory } from "@/components/MakingStory";
import { OrderSize } from "@/components/OrderSize";
import { Range } from "@/components/Range";
import { pistons, regular } from "@/data/pistons";
import { capacityText, site, whatsappLink } from "@/data/site";

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="wrap hero-in">
          <h1><span>We make pistons. </span><span>Tell us your size.</span></h1>
          <div className="hero-text">
            <p>Aluminium pistons for diesel and oil engines, cast and CNC machined in our own workshop in India.</p>
            <div className="btns">
              <Link className="btn btn-main btn-big" href="/quote">Get a quote</Link>
              <a className="btn btn-ghost btn-big" href={whatsappLink()} target="_blank" rel="noopener"><WhatsApp />WhatsApp us</a>
            </div>
          </div>
        </div>
        <HeroLineup />
        <ul className="wrap facts">
          <li><b>{site.years} years</b> making pistons</li>
          <li><b>Casting and CNC</b> under one roof</li>
          <li><b>{capacityText}</b> pistons a month</li>
          <li><b>Your drawing</b> or sample accepted</li>
        </ul>
      </section>

      <section className="sec sec-alu" id="range">
        <div className="wrap">
          <div className="sec-head">
            <h2>Sizes we make every month</h2>
            <p><span className="for-mouse">Move over a piston to turn it. </span>Open one to see it from every side and cut it open.</p>
          </div>
          <Range items={regular} own />
          <h3 className="range-also">Other types we make, in the size you need</h3>
          <Range items={pistons.filter((p) => !p.regular)} small />
        </div>
      </section>

      <section className="sec sec-dark" id="making">
        <div className="wrap">
          <div className="sec-head"><h2>From metal to finished piston</h2><p>Five steps, all in our own workshop.</p></div>
          <MakingStory />
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <div className="sec-head">
            <h2>The real ones, on our bench</h2>
            <p>No studio and no stock photos. The 3D pistons on this site were measured from pictures like these.</p>
          </div>
          <ul className="bench">
            {([["80", "crown", "80mm-piston", "80 mm"], ["102", "front", "102mm-piston", "102 mm"], ["87-5", "angle", "87-5mm-piston", "87.5 mm"], ["144-3", "front", "144-3mm-di-piston", "144.3 mm DI"]] as const).map(([id, view, slug, label]) => (
              <li key={id}><Link href={`/pistons/${slug}`}>
                <Image src={`/photos/${id}-${view}.webp`} alt={`${label} aluminium piston photographed in the workshop`} width={960} height={1200} sizes="(max-width: 860px) 50vw, 25vw" />
                <span>{label}</span>
              </Link></li>
            ))}
          </ul>
          <p className="bench-more">Kriston is the export name of {site.company}. We have been making pistons for {site.years} years. <Link href="/about">More about us</Link></p>
        </div>
      </section>

      <section className="sec sec-alu">
        <div className="wrap">
          <div className="sec-head">
            <h2>Not too small. Not too big.</h2>
            <p>We are big enough to take on a large order, and small enough that it matters to us. Move the slider to see where yours fits.</p>
          </div>
          <OrderSize />
          <p className="fine">Figures are a guide. Real timing depends on the piston and your order.</p>
        </div>
      </section>

      <ContactBand />
    </>
  );
}
