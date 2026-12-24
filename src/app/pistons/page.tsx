import type { Metadata } from "next";
import { ContactBand } from "@/components/Contact";
import { Range } from "@/components/Range";
export const metadata: Metadata = { title: "Diesel and oil engine pistons", description: "See every Kriston aluminium piston in 3D: conical, deep and wide bowl, four-valve, graphite skirt, four-ring and flat top. Made to your size.", alternates: { canonical: "/pistons" } };
export default function Page() {
  return (
    <>
      <section className="sec sec-alu sec-top">
        <div className="wrap">
          <div className="sec-head"><h1>Our pistons</h1><p>Eight types, each made to the size you need. Open one to turn it, look underneath and cut it in half.</p></div>
          <Range filter />
        </div>
      </section>
      <ContactBand />
    </>
  );
}
