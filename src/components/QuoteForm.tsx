"use client";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { pistons } from "@/data/pistons";
import { site, whatsappLink } from "@/data/site";
import { Drawing, type Dim } from "./Drawing";
import { WhatsApp } from "./Icons";

const sizes: [Dim, string][] = [["diameter", "Diameter"], ["height", "Height"], ["pinHeight", "Pin height"], ["pin", "Pin bore"]];

export function QuoteForm({ panelReady }: { panelReady: boolean }) {
  const q = useSearchParams();
  const form = useRef<HTMLFormElement>(null);
  const [dim, setDim] = useState<Dim | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed" | "opened">("idle");
  const chosen = pistons.find((p) => p.slug === q.get("piston"));

  const read = () => Object.fromEntries([...new FormData(form.current!)].map(([k, v]) => [k, String(v).trim()])) as Record<string, string>;
  const sizeText = (d: Record<string, string>) => sizes.filter(([k]) => d[k]).map(([k, l]) => `${l} ${d[k]} mm`).join(", ");
  const message = (d: Record<string, string>) => {
    const s = sizeText(d);
    const lines: (string | null)[] = [
      `Hello ${site.contact.person}, I would like a quote.`, "",
      `Piston: ${d.piston}`,
      `Quantity: ${d.quantity}`,
      s ? `Size: ${s}` : null,
      d.engine ? `Engine: ${d.engine}` : null,
      d.message ? `Notes: ${d.message}` : null, "",
      `Name: ${d.name}`,
      `Country: ${d.country}`,
      d.phone ? `Phone: ${d.phone}` : null,
      d.email ? `Email: ${d.email}` : null,
    ];
    return lines.filter((x) => x !== null).join("\n");
  };

  const valid = () => {
    const f = form.current!;
    const phone = f.elements.namedItem("phone") as HTMLInputElement, email = f.elements.namedItem("email") as HTMLInputElement;
    phone.setCustomValidity(phone.value.trim() || email.value.trim() ? "" : "Please give a phone number or an email, so we can reply.");
    return f.reportValidity();
  };
  /** Puts the enquiry in the client panel. keepalive lets it finish while WhatsApp opens. */
  const save = (d: Record<string, string>, source: "website" | "whatsapp") =>
    fetch("/api/leads", {
      method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source, name: d.name, country: d.country, phone: d.phone, email: d.email, piston: d.piston, quantity: d.quantity, engine: d.engine, sizes: sizeText(d), message: d.message, website: d.website }),
    }).then((r) => { if (!r.ok) throw new Error(String(r.status)); });

  const byWhatsApp = () => {
    if (!valid()) return;
    const d = read();
    window.open(whatsappLink(message(d)), "_blank", "noopener");
    if (panelReady && state !== "sent" && state !== "opened") save(d, "whatsapp").catch(() => {});
    if (state !== "sent") setState("opened");
  };
  const send = async () => {
    if (!valid()) return;
    setState("sending");
    try { await save(read(), "website"); setState("sent"); } catch { setState("failed"); }
  };

  if (state === "sent") {
    return (
      <div className="form-done" role="status" ref={(el) => el?.scrollIntoView({ block: "nearest" })}>
        <h2>We have it.</h2>
        <p>{site.contact.person} will read your enquiry and reply to you directly. If you have a drawing or photos, send them on WhatsApp.</p>
        <a className="btn btn-main btn-big" href={whatsappLink(`Hello ${site.contact.person}, I just sent an enquiry on your website. Here is my drawing.`)} target="_blank" rel="noopener"><WhatsApp />Send a drawing</a>
      </div>
    );
  }

  return (
    <form className="form" ref={form} onSubmit={(e) => { e.preventDefault(); if (panelReady) send(); else byWhatsApp(); }} onInput={() => (form.current!.elements.namedItem("phone") as HTMLInputElement).setCustomValidity("")}>
      <fieldset>
        <legend>What do you need?</legend>
        <label>Piston
          <select name="piston" defaultValue={chosen ? `${chosen.name} (${chosen.ref})` : "Not sure yet"}>
            <option>Not sure yet</option>
            <option>I have a drawing</option>
            <option>I have a sample piston</option>
            {pistons.map((p) => <option key={p.slug}>{`${p.name} (${p.ref})`}</option>)}
          </select>
        </label>
        <label>Quantity
          <input name="quantity" required inputMode="numeric" defaultValue={q.get("quantity") ?? ""} placeholder="For example 2,000" />
        </label>
        <label className="wide"><span>Engine make and model <small>(optional)</small></span>
          <input name="engine" />
        </label>
      </fieldset>

      <fieldset className="sizes">
        <legend>Sizes, if you know them</legend>
        <Drawing active={dim} />
        <div className="sizes-in">
          {sizes.map(([k, l]) => (
            <label key={k}>{l}
              <span className="mm"><input name={k} inputMode="decimal" onFocus={() => setDim(k)} onBlur={() => setDim(null)} />mm</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>About you</legend>
        <label>Your name<input name="name" required autoComplete="name" /></label>
        <label>Country<input name="country" required autoComplete="country-name" /></label>
        <label>Phone or WhatsApp<input name="phone" type="tel" autoComplete="tel" placeholder="With country code" /></label>
        <label>Email<input name="email" type="email" autoComplete="email" /></label>
        <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <label className="wide"><span>Anything else <small>(optional)</small></span><textarea name="message" rows={3} /></label>
      </fieldset>

      <div className="form-send">
        {panelReady ? (
          <>
            <button type="submit" className="btn btn-main btn-big" disabled={state === "sending"}>{state === "sending" ? "Sending" : "Send enquiry"}</button>
            <button type="button" className="btn btn-line btn-big" onClick={byWhatsApp}><WhatsApp />Send on WhatsApp</button>
          </>
        ) : (
          <button type="submit" className="btn btn-main btn-big"><WhatsApp />Send on WhatsApp</button>
        )}
        <p className="form-note" role="status">
          {state === "failed" ? "That did not go through. Please use the WhatsApp button, or call us."
            : state === "opened" ? "WhatsApp has opened with your message. Press send there, then attach your drawing or photos."
            : panelReady ? "We use your details only to answer you and handle your order."
            : "WhatsApp opens with your message ready to send. You can attach a drawing or photos there."}
        </p>
      </div>
    </form>
  );
}
