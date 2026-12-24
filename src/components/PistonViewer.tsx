"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PistonStage, ViewName } from "@/lib/piston3d";

type Props = { model: string; name: string; mode: "hero" | "detail" };
const views: [ViewName, string][] = [["angle", "Angle"], ["front", "Front"], ["side", "Side"], ["top", "Top"], ["bottom", "Underside"]];

export function PistonViewer({ model, name, mode }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<PistonStage | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [cut, setCut] = useState(false);
  const [parts, setParts] = useState(false);
  const [touched, setTouched] = useState(false);
  const used = useRef(false);

  useEffect(() => {
    let off = false;
    let timer = 0;
    (async () => {
      try {
        const { PistonStage } = await import("@/lib/piston3d");
        if (off || !canvas.current) return;
        const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const s = new PistonStage(canvas.current, {
          drag: mode === "hero" ? "x" : "both",
          onDrag: () => { s.spin = 0; used.current = true; setTouched(true); },
        });
        stage.current = s;
        await s.load(model);
        if (off) return;
        requestAnimationFrame(() => !off && setReady(true));
        if (calm) return;
        s.spin = mode === "hero" ? 0.1 : 0.22;
        if (mode === "hero") timer = window.setTimeout(() => { if (!used.current) { s.ease = 2.6; setCut(true); } }, 1300);
      } catch {
        if (!off) setFailed(true);
      }
    })();
    return () => { off = true; clearTimeout(timer); stage.current?.dispose(); stage.current = null; };
  }, [model, mode]);

  useEffect(() => { stage.current?.set({ cut: cut ? 1 : 0 }); }, [cut]);
  useEffect(() => { stage.current?.set({ parts: parts ? 1 : 0 }); }, [parts]);

  const act = useCallback((f: (s: PistonStage) => void) => {
    const s = stage.current;
    if (!s) return;
    used.current = true;
    s.spin = 0;
    s.ease = 5;
    f(s);
  }, []);

  const toggleCut = () => act((s) => {
    if (!cut) s.view("angle");
    setCut(!cut);
  });

  return (
    <div className={`viewer viewer-${mode}`}>
      <div className="viewer-stage">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/pistons/${model}-large.webp`} width={1000} height={1000} alt={ready ? "" : name} fetchPriority="high" className={ready ? "is-gone" : ""} />
        <canvas
          ref={canvas}
          className={ready ? "is-ready" : ""}
          tabIndex={ready ? 0 : -1}
          role="img"
          aria-label={`${name} in 3D. Drag to turn it, or use the arrow keys.`}
          onKeyDown={(e) => {
            const k = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2] }[e.key];
            if (!k) return;
            e.preventDefault();
            act((s) => s.turn(k[0], k[1]));
          }}
        />
        {ready && !touched && <p className="viewer-hint" aria-hidden="true">Drag to turn</p>}
        {mode === "detail" && ready && (
          <div className="viewer-zoom">
            <button onClick={() => act((s) => s.zoomBy(1.25))} aria-label="Zoom in">+</button>
            <button onClick={() => act((s) => s.zoomBy(0.8))} aria-label="Zoom out">−</button>
          </div>
        )}
      </div>
      {failed ? (
        <p className="viewer-note">Your browser could not start the 3D view, so this is a still picture.</p>
      ) : (
        <div className="viewer-controls">
          <button className="chip chip-cut" aria-pressed={cut} onClick={toggleCut} disabled={!ready}>{cut ? "Close it up" : "Cut it open"}</button>
          {mode === "detail" && (
            <>
              <button className="chip" aria-pressed={parts} onClick={() => act(() => setParts(!parts))} disabled={!ready}>{parts ? "Hide rings and pin" : "Show rings and pin"}</button>
              <div className="viewer-views" role="group" aria-label="View from">
                {views.map(([v, label]) => <button key={v} className="chip chip-quiet" disabled={!ready} onClick={() => act((s) => s.view(v))}>{label}</button>)}
              </div>
            </>
          )}
        </div>
      )}
      {mode === "detail" && parts && <p className="viewer-note">Rings and pin are shown so you can see how they fit.</p>}
    </div>
  );
}
