"use client";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { pistons } from "@/data/pistons";
import { site, whatsappLink } from "@/data/site";
import { Drawing, type Dim } from "./Drawing";
import { WhatsApp } from "./Icons";

const sizes: [Dim, string][] = [["diameter", "Diameter"], ["height", "Height"], ["pinHeight", "Pin height"], ["pin", "Pin bore"]];

export function QuoteForm({ emailReady }: { emailReady: boolean }) {
  const q = useSearchParams();
  const form = useRef<HTMLFormElement>(null);
  const [dim, setDim] = useState<Dim | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed" | "opened">("idle");
  const chosen = pistons.find((p) => p.slug === q.get("piston"));

  const read = () => Object.fromEntries([...new FormData(form.current!)].map(([k, v]) => [k, String(v).trim()])) as Record<string, string>;
  const message = (d: Record<string, string>) => {
    const s = sizes.filter(([k]) => d[k]).map(([k, l]) => `${l} ${d[k]} mm`).join(", ");
    const lines: (string | null)[] = [
      `Hello ${site.contact.person}, I would like a quote.`, "",
      `Piston: ${d.piston}`,
      `Quantity: ${d.quantity}`,
      s ? `Size: ${s}` : null,
      d.engine ? `Engine: ${d.engine}` : null,
      d.message ? `Notes: ${d.message}` : null, "",
      `Name: ${d.name}`,
      `Country: ${d.country}`,
      `Contact: ${d.reply}`,
    ];
    return lines.filter((x) => x !== null).join("\n");
  };

  const byWhatsApp = () => {
    if (!form.current!.reportValidity()) return;
    window.open(whatsappLink(message(read())), "_blank", "noopener");
    setState("opened");
  };
  const byEmail = async () => {
    if (!form.current!.reportValidity()) return;
    setState("sending");
    try {
      const r = await fetch("/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(read()) });
      setState(r.ok ? "sent" : "failed");
    } catch { setState("failed"); }
  };

  return (
    <form className="form" ref={form} onSubmit={(e) => { e.preventDefault(); byWhatsApp(); }}>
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
        <label className="wide">Email or phone number<input name="reply" required /></label>
        <label className="wide"><span>Anything else <small>(optional)</small></span><textarea name="message" rows={3} /></label>
      </fieldset>

      <div className="form-send">
        <button type="submit" className="btn btn-red btn-big"><WhatsApp />Send on WhatsApp</button>
        {emailReady && <button type="button" className="btn btn-dark btn-big" onClick={byEmail} disabled={state === "sending"}>{state === "sending" ? "Sending" : "Send by email"}</button>}
        <p className="form-note" role="status">
          {state === "sent" ? `Sent. ${site.contact.person} will reply to you directly.`
            : state === "failed" ? "That did not go through. Please use WhatsApp, or call us."
            : state === "opened" ? "WhatsApp has opened with your message. Press send there, then attach your drawing or photos."
            : "WhatsApp opens with your message ready to send. You can attach a drawing or photos there."}
        </p>
      </div>
    </form>
  );
}
