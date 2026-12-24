import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WhatsApp } from "@/components/Icons";
import { PistonViewer } from "@/components/PistonViewer";
import { findPiston, pistons } from "@/data/pistons";
import { site, whatsappLink } from "@/data/site";

type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => pistons.map(({ slug }) => ({ slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = findPiston((await params).slug);
  return p ? { title: `${p.name}, aluminium, for ${p.engine} engines`, description: p.about, alternates: { canonical: `/pistons/${p.slug}` } } : {};
}

export default async function Page({ params }: P) {
  const p = findPiston((await params).slug);
  if (!p) notFound();
  const i = pistons.indexOf(p);
  const others = [1, 2, 3, 4].map((k) => pistons[(i + k) % pistons.length]);
  return (
    <>
      <section className="product">
        <div className="product-view"><PistonViewer key={p.model} model={p.model} name={p.name} mode="detail" /></div>
        <div className="product-text">
          <Link className="back" href="/pistons">All pistons</Link>
          <h1>{p.name}</h1>
          <p className="lead">{p.about}</p>
          <dl className="specs">
            <div><dt>For</dt><dd>{p.engine === "diesel" ? "Diesel engines" : "Oil engines"}</dd></div>
            {p.specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            <div><dt>Our reference</dt><dd>{p.ref}</dd></div>
          </dl>
          <div className="btns">
            <Link className="btn btn-red btn-big" href={`/quote?piston=${p.slug}`}>Get a quote</Link>
            <a className="btn btn-line btn-big" href={whatsappLink(`Hello ${site.contact.person}, I am interested in the ${p.name} (${p.ref}).`)} target="_blank" rel="noopener"><WhatsApp />Ask on WhatsApp</a>
          </div>
          {!p.photos && <p className="fine">The 3D model shows the type of piston. Final sizes follow your drawing or sample.</p>}
        </div>
      </section>
      {p.photos && (
        <section className="sec">
          <div className="wrap">
            <div className="sec-head"><h2>The finished part</h2><p>Photographed in our workshop.</p></div>
            <div className="photos">{p.photos.map((f) => <Image key={f.src} src={f.src} alt={f.alt} width={f.w} height={f.h} sizes="(max-width: 700px) 100vw, 50vw" />)}</div>
          </div>
        </section>
      )}
      <section className="sec sec-alu">
        <div className="wrap">
          <div className="sec-head"><h2>Other pistons</h2></div>
          <ul className="range">
            {others.map((o) => (
              <li key={o.slug}><Link className="item" href={`/pistons/${o.slug}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <span className="shot"><img src={`/pistons/${o.model}.webp`} width={640} height={640} alt="" loading="lazy" /></span>
                <span className="item-name">{o.name}</span><span className="item-short">{o.short}</span>
              </Link></li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
