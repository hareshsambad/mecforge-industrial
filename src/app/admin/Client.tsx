"use client";
import { useEffect, useRef, useState } from "react";
import { Phone, WhatsApp } from "@/components/Icons";
import { api, dayKey, dayName, STATUSES, timeOf, type Lead, type Status } from "./api";
import { expired } from "./Panel";

type Field = "name" | "country" | "phone" | "email" | "piston" | "quantity" | "engine" | "sizes" | "message" | "notes";
const fields: [Field, string, ("wide" | "long")?][] = [
  ["name", "Name"], ["country", "Country"], ["phone", "Phone or WhatsApp"], ["email", "Email"],
  ["piston", "Piston"], ["quantity", "Quantity"], ["engine", "Engine", "wide"], ["sizes", "Sizes", "wide"],
  ["message", "Their message", "long"], ["notes", "Your notes", "long"],
];
const from = { website: "from the website form", whatsapp: "from the website, then WhatsApp", panel: "added by you" };

/** The order moves along the cylinder as its status changes. */
function Track({ value, onChange }: { value: Status; onChange: (s: Status) => void }) {
  const at = STATUSES.findIndex(([s]) => s === value);
  return (
    <fieldset className={`track s-${value}`} style={{ "--at": at } as React.CSSProperties}>
      <legend>Order status</legend>
      <div className="track-bore" aria-hidden="true">
        <svg viewBox="0 0 44 40" className="track-piston"><path d="M4 2h36v5H4zM4 9.500h36v3.500H4zM4 15.500h36V38H4z" /><circle cx="22" cy="26" r="6.500" /></svg>
      </div>
      <div className="track-stops">
        {STATUSES.map(([s, label]) => (
          <label key={s} className={s === value ? "is-on" : ""}><input type="radio" name="status" value={s} checked={s === value} onChange={() => onChange(s)} />{label}</label>
        ))}
      </div>
    </fieldset>
  );
}

export function Client({ lead, onClose, onExpired }: { lead: Lead | null; onClose: () => void; onExpired: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const saved = useRef<Partial<Record<Field | "status", string>>>({ ...lead });
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const [now, setNow] = useState({ status: (lead?.status ?? "new") as Status, phone: lead?.phone ?? "", email: lead?.email ?? "", name: lead?.name ?? "" });
  const [note, setNote] = useState<{ text: string; bad?: boolean }>({ text: lead ? "Changes save by themselves" : "" });
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    box.current?.showModal();
    if (lead) box.current?.querySelector("h2")?.focus();
  }, [lead]);

  const read = () => Object.fromEntries(fields.map(([f]) => [f, String(new FormData(form.current!).get(f) ?? "").trim()])) as Record<Field, string>;

  /** Sends only what changed. Edits are sent one after another, so the last one always wins. */
  const save = (extra: { status?: Status } = {}) => {
    if (!lead) return Promise.resolve(true);
    const d: Record<string, string> = { ...read(), ...extra };
    const job = queue.current.then(async () => {
      const diff = Object.fromEntries(Object.entries(d).filter(([k, v]) => v !== saved.current[k as Field]));
      if (!Object.keys(diff).length) return true;
      if (diff.name === "") { setNote({ text: "Not saved. The client needs a name.", bad: true }); return false; }
      setNote({ text: "Saving" });
      try {
        await api(`/leads/${lead.id}`, "PATCH", diff);
        Object.assign(saved.current, diff);
        setNote({ text: "Saved" });
        return true;
      } catch (e) {
        if (expired(e)) onExpired();
        setNote({ text: `Not saved. ${(e as Error).message}`, bad: true });
        return false;
      }
    });
    queue.current = job;
    return job;
  };

  const leave = async () => { if (await save()) onClose(); };
  const setStatus = async (s: Status) => {
    const old = now.status;
    setNow((n) => ({ ...n, status: s }));
    if (lead && !(await save({ status: s }))) setNow((n) => ({ ...n, status: old }));
  };
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lead) return leave();
    setBusy(true);
    try { await api("/leads/manual", "POST", { ...read(), status: now.status }); onClose(); }
    catch (x) { if (expired(x)) onExpired(); setNote({ text: (x as Error).message, bad: true }); setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    try { await queue.current; await api(`/leads/${lead!.id}`, "DELETE"); onClose(); }
    catch (x) { if (expired(x)) onExpired(); setNote({ text: `Not deleted. ${(x as Error).message}`, bad: true }); setBusy(false); }
  };

  const digits = now.phone.replace(/\D/g, "").replace(/^00/, "");
  const hello = encodeURIComponent(`Hello ${now.name}, this is Kriston. Thank you for asking about our pistons.`);
  return (
    <dialog
      ref={box}
      className="client"
      aria-label={lead ? lead.name : "Add client"}
      onCancel={(e) => { e.preventDefault(); if (lead) leave(); else onClose(); }}
      onMouseDown={(e) => { if (e.target === e.currentTarget && lead) leave(); }}
    >
      <form ref={form} onSubmit={add} onBlur={(e) => { if (lead && e.target instanceof HTMLElement && e.target.matches("[data-f]")) save(); }}
        onInput={() => { const d = read(); setNow((n) => ({ ...n, phone: d.phone, email: d.email, name: d.name })); }}>
        <header className="client-head">
          <div>
            <h2 tabIndex={-1}>{lead ? now.name || lead.name : "Add client"}</h2>
            {lead && <p>{dayName(dayKey(lead.created_at))}, {timeOf(lead.created_at)}, {from[lead.source]}</p>}
          </div>
          <button type="button" className="btn btn-line" onClick={lead ? leave : onClose}>Close</button>
        </header>

        {lead && (digits.length > 6 || now.email) && (
          <div className="reach">
            {digits.length > 6 && <a className="btn btn-dark" href={`https://wa.me/${digits}?text=${hello}`} target="_blank" rel="noopener"><WhatsApp />WhatsApp</a>}
            {digits.length > 6 && <a className="btn btn-line" href={`tel:${now.phone.replace(/[^\d+]/g, "")}`}><Phone />Call</a>}
            {now.email && <a className="btn btn-line" href={`mailto:${now.email}?subject=${encodeURIComponent("Your piston enquiry")}`}>Email</a>}
          </div>
        )}

        <Track value={now.status} onChange={setStatus} />

        <div className="client-fields">
          {fields.map(([f, label, kind]) => (
            <label key={f} className={kind ? "wide" : ""}>{label}
              {kind === "long" ? <textarea data-f name={f} rows={f === "notes" ? 4 : 3} defaultValue={lead?.[f] ?? ""} />
                : <input data-f name={f} defaultValue={lead?.[f] ?? ""} required={f === "name"} type={f === "phone" ? "tel" : "text"} autoComplete="off" autoFocus={!lead && f === "name"} />}
            </label>
          ))}
        </div>

        <footer className="client-foot">
          <p className={note.bad ? "is-bad" : ""} role="status">{note.text}</p>
          {!lead ? <button className="btn btn-main" disabled={busy}>Add client</button>
            : sure ? <><button type="button" className="btn btn-line" onClick={() => setSure(false)}>Keep</button><button type="button" className="btn btn-main" onClick={remove} disabled={busy}>Delete for good</button></>
            : <button type="button" className="btn btn-line" onClick={() => setSure(true)}>Delete</button>}
        </footer>
      </form>
    </dialog>
  );
}
