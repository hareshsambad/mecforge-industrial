"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { regular } from "@/data/pistons";
import type { Lineup } from "@/lib/lineup3d";

const START = Math.max(0, regular.findIndex((p) => p.model === "k102"));

/** The regular sizes on one floor. The size scale under them chooses which one stands in front. */
export function HeroLineup() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Lineup | null>(null);
  const [i, setI] = useState(START);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [cut, setCut] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    let off = false;
    (async () => {
      try {
        const { Lineup } = await import("@/lib/lineup3d");
        if (off || !canvas.current) return;
        const s = new Lineup(canvas.current, regular.map((p) => p.model), START, {
          pick: (n) => pick(n),
          touch: () => setTouched(true),
        }, matchMedia("(prefers-reduced-motion: reduce)").matches);
        stage.current = s;
        await s.start();
        if (!off) requestAnimationFrame(() => !off && setReady(true));
      } catch {
        if (!off) setFailed(true);
      }
    })();
    return () => { off = true; stage.current?.dispose(); stage.current = null; };
  }, []);

  const pick = (n: number) => {
    setI(n);
    setCut(false);
    stage.current?.open(false);
    stage.current?.choose(n);
  };
  const p = regular[i];

  return (
    <div className="line">
      <div className="line-stage">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/pistons/lineup.webp" width={2400} height={700} alt={ready ? "" : "Kriston pistons from 76 to 144.3 mm standing side by side"} fetchPriority="high" className={ready ? "is-gone" : ""} />
        <canvas
          ref={canvas}
          className={ready ? "is-ready" : ""}
          tabIndex={ready ? 0 : -1}
          role="img"
          aria-label={`${p.name} in 3D, with the other regular sizes beside it. Drag to turn it, or use the arrow keys.`}
          onKeyDown={(e) => {
            const k = { ArrowLeft: -0.3, ArrowRight: 0.3 }[e.key];
            if (!k) return;
            e.preventDefault();
            setTouched(true);
            stage.current?.turn(k);
          }}
        />
        {ready && !touched && <p className="line-hint" aria-hidden="true">Drag to turn</p>}
      </div>
      <div className="wrap line-foot">
        <div className="scale" role="group" aria-label="Choose a piston diameter in millimetres">
          {regular.map((r, n) => (
            <button key={r.slug} aria-pressed={n === i} onClick={() => pick(n)} disabled={!ready && !failed}>
              <b>{r.regular}</b><small> mm</small>
            </button>
          ))}
        </div>
        <div className="line-now">
          <p aria-live="polite"><b>{p.name}</b><span>{p.short}</span></p>
          {!failed && <button className="btn btn-ghost" aria-pressed={cut} disabled={!ready} onClick={() => { setTouched(true); setCut(!cut); stage.current?.open(!cut); }}>{cut ? "Close it up" : "Cut it open"}</button>}
          <Link className="btn btn-ghost" href={`/pistons/${p.slug}`}>See this piston</Link>
        </div>
      </div>
    </div>
  );
}
