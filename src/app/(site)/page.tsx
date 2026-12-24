import Image from "next/image";
import Link from "next/link";
import { ContactBand } from "@/components/Contact";
import { WhatsApp } from "@/components/Icons";
import { MakingStory } from "@/components/MakingStory";
import { OrderSize } from "@/components/OrderSize";
import { PistonViewer } from "@/components/PistonViewer";
import { Range } from "@/components/Range";
import { capacityText, site, whatsappLink } from "@/data/site";

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="wrap hero-in">
          <div className="hero-text">
            <h1><span>We make pistons. </span><span>Tell us your size.</span></h1>
            <p>Aluminium pistons for diesel and oil engines, cast and CNC machined in our own workshop in India.</p>
            <div className="btns">
              <Link className="btn btn-red btn-big" href="/quote">Get a quote</Link>
              <a className="btn btn-ghost btn-big" href={whatsappLink()} target="_blank" rel="noopener"><WhatsApp />WhatsApp us</a>
            </div>
          </div>
          <PistonViewer model="k76" name="Kriston 76 mm piston" mode="hero" />
        </div>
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
            <h2>Our pistons</h2>
            <p><span className="for-mouse">Move over a piston to turn it. </span>Open one to see it from every side and cut it in half.</p>
          </div>
          <Range />
          <p className="range-more">Need a different piston? <Link href="/quote">Send a drawing or a sample</Link> and we will make it.</p>
        </div>
      </section>

      <section className="sec" id="making">
        <div className="wrap">
          <div className="sec-head"><h2>From metal to finished piston</h2><p>Five steps, all in our own workshop.</p></div>
          <MakingStory />
        </div>
      </section>

      <section className="proof">
        <div className="proof-photo"><Image src="/photos/workshop-76-front.webp" alt="Finished 76 mm aluminium piston in the workshop with a lathe behind it" fill sizes="(max-width: 860px) 100vw, 50vw" /></div>
        <div className="proof-text">
          <h2>And here is the real one.</h2>
          <p>The same 76 mm piston, photographed in our workshop with the lathe behind it. No studio, no stock photo.</p>
          <p>Kriston is the export name of {site.company}. We have been making pistons for {site.years} years.</p>
          <Link className="link" href="/about">More about us</Link>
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
