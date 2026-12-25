"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { api, dayKey, dayName, shift, startOf, STATUSES, timeOf, today, type Lead, type LeadList, type Status } from "./api";
import { Client } from "./Client";
import { expired } from "./Panel";

const days = [["all", "All days"], ["today", "Today"], ["yesterday", "Yesterday"], ["7", "Last 7 days"], ["30", "Last 30 days"], ["pick", "Choose a day"]] as const;
type Days = (typeof days)[number][0];

function range(d: Days, picked: string) {
  const t = today();
  const one = (k: string) => ({ from: startOf(k), to: startOf(shift(k, 1)) });
  if (d === "today") return one(t);
  if (d === "yesterday") return one(shift(t, -1));
  if (d === "pick") return picked ? one(picked) : {};
  if (d === "all") return {};
  return { from: startOf(shift(t, 1 - Number(d))) };
}

export function Clients({ onExpired }: { onExpired: () => void }) {
  const [status, setStatus] = useState<Status | "all">("all");
  const [day, setDay] = useState<Days>("all");
  const [picked, setPicked] = useState(today);
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  const [list, setList] = useState<LeadList | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<Lead | "add" | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const seen = useRef<Set<string> | null>(null);
  const turn = useRef(0);
  const long = useRef(false);

  useEffect(() => { const t = setTimeout(() => setQ(typed.trim()), 250); return () => clearTimeout(t); }, [typed]);

  const query = useMemo(() => () => {
    const p = new URLSearchParams(range(day, picked) as Record<string, string>);
    if (status !== "all") p.set("status", status);
    if (q) p.set("q", q);
    return p;
  }, [status, day, picked, q]);

  const load = useCallback(async (quiet = false) => {
    const id = ++turn.current;
    try {
      const r = await api<LeadList>(`/leads?${query()}`);
      if (id !== turn.current) return;
      // only a background check can reveal something that has just arrived
      if (quiet && seen.current) setFresh(new Set(r.leads.filter((l) => !seen.current!.has(l.id)).map((l) => l.id)));
      else setFresh(new Set());
      seen.current = new Set([...(seen.current ?? []), ...r.leads.map((l) => l.id)]);
      long.current = false;
      setList(r);
      setError("");
    } catch (e) {
      if (id !== turn.current) return;
      if (expired(e)) onExpired(); else setError((e as Error).message);
    }
  }, [query, onExpired]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    // check for new enquiries every 20 seconds, but never while reading further down the list
    const check = () => { if (!document.hidden && !long.current) load(true); };
    const t = setInterval(check, 20_000);
    document.addEventListener("visibilitychange", check);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", check); };
  }, [load]);
  useEffect(() => { document.title = list?.waiting ? `(${list.waiting}) Clients | Kriston` : "Clients | Kriston"; }, [list?.waiting]);

  const more = async () => {
    const id = turn.current, p = query();
    p.set("before", list!.leads.at(-1)!.created_at);
    try {
      const r = await api<LeadList>(`/leads?${p}`);
      if (id !== turn.current) return;
      long.current = true;
      setList((l) => l && { ...l, leads: [...l.leads, ...r.leads], more: r.more });
    } catch (e) { if (expired(e)) onExpired(); else setError((e as Error).message); }
  };

  const mark = async (lead: Lead, to: Status) => {
    const swap = (s: Status) => setList((l) => l && { ...l, leads: l.leads.map((x) => (x.id === lead.id ? { ...x, status: s } : x)) });
    swap(to);
    try { await api(`/leads/${lead.id}`, "PATCH", { status: to }); await load(); }
    catch (e) { swap(lead.status); if (expired(e)) onExpired(); else setError(`Not saved. ${(e as Error).message}`); }
  };

  const groups = useMemo(() => {
    const m = new Map<string, Lead[]>();
    list?.leads.forEach((l) => { const k = dayKey(l.created_at); m.set(k, [...(m.get(k) ?? []), l]); });
    return [...m];
  }, [list]);
  const total = Object.values(list?.counts ?? {}).reduce((a, b) => a + b, 0);
  const filtered = status !== "all" || day !== "all" || Boolean(q);
  const w = list?.waiting ?? 0;

  return (
    <>
      <header className="ahead">
        <div className="awrap ahead-in">
          <Logo className="ahead-logo" />
          <button className="btn btn-main" onClick={() => setOpen("add")}>Add client</button>
          <button className="btn btn-line" onClick={async () => { await api("/auth/logout", "POST").catch(() => {}); onExpired(); }}>Log out</button>
        </div>
      </header>
      <main className="awrap clients">
        <h1>{!list ? "Clients" : w === 0 ? "Everyone has been answered" : w === 1 ? "1 new client to answer" : `${w} new clients to answer`}</h1>

        <div className="tools">
          <div className="tabs" role="group" aria-label="Show">
            {([["all", "All"], ...STATUSES] as const).map(([k, label]) => (
              <button key={k} aria-pressed={status === k} onClick={() => setStatus(k)} className={`tab s-${k}`}>{label}<span>{k === "all" ? total : list?.counts[k] ?? 0}</span></button>
            ))}
          </div>
          <div className="tools-end">
            <select aria-label="Day" value={day} onChange={(e) => setDay(e.target.value as Days)}>{days.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            {day === "pick" && <input type="date" aria-label="Choose a day" value={picked} max={today()} onChange={(e) => setPicked(e.target.value)} />}
            <input type="search" aria-label="Search clients" placeholder="Name, country, phone" value={typed} onChange={(e) => setTyped(e.target.value)} />
          </div>
        </div>

        {error && <p className="problem" role="alert">{error} <button onClick={() => load()}>Try again</button></p>}
        {!list && !error && <p className="empty" role="status">Loading clients</p>}
        {list && list.leads.length === 0 && (
          <div className="empty">
            {filtered ? <><h2>No clients match this</h2><button className="btn btn-line" onClick={() => { setStatus("all"); setDay("all"); setTyped(""); setQ(""); }}>Show all clients</button></>
              : <><h2>No clients yet</h2><p>When someone sends the quote form on the website, they appear here by themselves. If a client calls or writes first, add them yourself.</p><button className="btn btn-main" onClick={() => setOpen("add")}>Add client</button></>}
          </div>
        )}

        {groups.map(([k, leads]) => (
          <section key={k} className="day">
            <h2>{dayName(k)}</h2>
            <ul>
              {leads.map((l) => (
                <li key={l.id} className={`row s-${l.status}${fresh.has(l.id) ? " is-fresh" : ""}`}>
                  <button className="row-open" onClick={() => setOpen(l)}><b>{l.name}</b><span>{l.country}</span></button>
                  <p className="row-want">{l.quantity && <b>{l.quantity}</b>}<span>{l.piston}</span></p>
                  <time dateTime={l.created_at}>{timeOf(l.created_at)}</time>
                  <select className="mark" aria-label={`Status for ${l.name}`} value={l.status} onChange={(e) => mark(l, e.target.value as Status)}>
                    {STATUSES.map(([s, label]) => <option key={s} value={s}>{label}</option>)}
                  </select>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {list?.more && <button className="btn btn-line btn-big older" onClick={more}>Show older clients</button>}
      </main>
      {open && <Client key={open === "add" ? "add" : open.id} lead={open === "add" ? null : open} onClose={() => { setOpen(null); load(); }} onExpired={onExpired} />}
    </>
  );
}
