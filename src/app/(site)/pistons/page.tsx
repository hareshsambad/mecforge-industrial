import type { Metadata } from "next";
import { ContactBand } from "@/components/Contact";
import { Range } from "@/components/Range";
import { pistons, regular } from "@/data/pistons";
export const metadata: Metadata = { title: "Diesel and oil engine pistons", description: "See Kriston aluminium pistons in 3D: 76, 80, 85, 87.5, 95, 102 and 144.3 mm, plus four-valve, graphite skirt, four-ring and flat top types.", alternates: { canonical: "/pistons" } };
export default function Page() {
  return (
    <>
      <section className="sec sec-alu sec-top">
        <div className="wrap">
          <div className="sec-head"><h1>Our pistons</h1><p>Seven sizes we make every month, and seven more types made to the size you need. Open one to turn it, look underneath and cut it open.</p></div>
          <Range items={regular} own />
          <h2 className="range-also">Other types, in the size you need</h2>
          <Range items={pistons.filter((p) => !p.regular)} />
        </div>
      </section>
      <ContactBand />
    </>
  );
}
