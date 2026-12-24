import type { Metadata } from "next";
import Image from "next/image";
import { ContactBand } from "@/components/Contact";
import { capacityText, site } from "@/data/site";
export const metadata: Metadata = { title: "About us", description: `Kriston is the export name of ${site.company}, an Indian aluminium piston maker with ${site.years} years of experience.`, alternates: { canonical: "/about" } };
export default function Page() {
  return (
    <>
      <section className="sec sec-top about">
        <div className="wrap about-in">
          <div className="about-text">
            <h1>A piston workshop, ready for bigger orders.</h1>
            <p className="lead">Kriston is the export name of {site.company}. We have made aluminium pistons in India for {site.years} years, and now we want to make them for engines in other countries too.</p>
            <p>We do the melting, casting and machining ourselves. That means one team is responsible for your order from start to finish, and you can ask that team anything.</p>
            <p>We are a mid-size workshop. We can make {capacityText} pistons a month, so there is room for a large order. If something is not possible, or needs more time, we tell you before you order.</p>
          </div>
          <Image className="about-photo" src="/photos/workshop-76-top.webp" alt="76 mm aluminium piston from above, in the workshop" width={1100} height={1375} sizes="(max-width: 860px) 100vw, 42vw" priority />
        </div>
      </section>
      <section className="sec sec-alu">
        <div className="wrap">
          <div className="sec-head"><h2>How we handle a large order</h2></div>
          <ol className="stages">
            <li><h3>You approve a sample</h3><p>We make a few pistons first. You check the size and the fit.</p></li>
            <li><h3>We make a first batch</h3><p>A smaller quantity, made the same way as the full order.</p></li>
            <li><h3>We make the rest in lots</h3><p>We agree the size and timing of each lot with you, and keep you informed.</p></li>
          </ol>
        </div>
      </section>
      <section className="sec">
        <div className="wrap checks-in">
          <div className="sec-head"><h2>What we check</h2><p>Before pistons are packed, we check:</p></div>
          <ul className="checks"><li>Outside diameter</li><li>Pin bore</li><li>Ring grooves</li><li>Height and pin height</li><li>Weight</li><li>Surface</li></ul>
        </div>
      </section>
      <ContactBand />
    </>
  );
}
