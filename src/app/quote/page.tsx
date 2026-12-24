import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactCard } from "@/components/Contact";
import { QuoteForm } from "@/components/QuoteForm";
export const metadata: Metadata = { title: "Get a quote", description: "Ask Kriston for a price on aluminium pistons. Choose from our range, or send a drawing or a sample.", alternates: { canonical: "/quote" } };
export default function Page() {
  return (
    <section className="sec sec-alu sec-top">
      <div className="wrap quote">
        <div className="sec-head"><h1>Get a quote</h1><p>Fill in what you know. It is fine to leave the sizes empty.</p></div>
        <Suspense><QuoteForm emailReady={Boolean(process.env.WEB3FORMS_ACCESS_KEY)} /></Suspense>
        <aside><ContactCard /></aside>
      </div>
    </section>
  );
}
