"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { pistons } from "@/data/pistons";
import type { PistonStage } from "@/lib/piston3d";

const filters = [["all", "All pistons"], ["diesel", "Diesel engines"], ["oil", "Oil engines"]] as const;
const POSE = { yaw: (-56 * Math.PI) / 180, pitch: (24 * Math.PI) / 180 };

/** The whole range on one shelf. One 3D canvas moves to whichever piston is being looked at. */
export function Range({ filter = false }: { filter?: boolean }) {
  const [show, setShow] = useState<(typeof filters)[number][0]>("all");
  const list = useRef<HTMLUListElement>(null);
  const stage = useRef<PistonStage | null>(null);
  const active = useRef<HTMLElement | null>(null);
  const turn = useRef(0);

  const leave = useCallback(() => {
    const shot = active.current;
    active.current = null;
    turn.current++;
    if (shot) shot.classList.remove("is-live");
    if (stage.current) stage.current.spin = 0;
  }, []);

  const enter = useCallback(async (shot: HTMLElement, auto: boolean) => {
    if (active.current === shot) return;
    leave();
    active.current = shot;
    const id = ++turn.current;
    try {
      const { PistonStage } = await import("@/lib/piston3d");
      if (id !== turn.current) return;
      if (!stage.current) {
        const c = document.createElement("canvas");
        c.setAttribute("aria-hidden", "true");
        shot.append(c);
        stage.current = new PistonStage(c, { framing: "shelf", drag: "none" });
      }
      const s = stage.current;
      s.spin = 0;
      s.canvas.style.visibility = "hidden";
      shot.append(s.canvas);
      await s.load(shot.dataset.model!);
      if (id !== turn.current) return;
      s.set(POSE, true);
      s.spin = auto ? 0.7 : 0;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (id !== turn.current) return;
        s.canvas.style.visibility = "";
        shot.classList.add("is-live");
      }));
    } catch { /* the still picture stays */ }
  }, [leave]);

  // On touch screens there is no hover, so the piston nearest the middle comes alive.
  useEffect(() => {
    if (!matchMedia("(hover: none)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const pick = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        const mid = innerHeight * 0.45;
        let best: HTMLElement | null = null, d = innerHeight * 0.3;
        list.current?.querySelectorAll<HTMLElement>(".shot[data-model]").forEach((el) => {
          const r = el.getBoundingClientRect();
          const off = Math.abs(r.top + r.height / 2 - mid) + r.left * 0.01;
          if (off < d) { d = off; best = el; }
        });
        if (best) enter(best, true); else leave();
      }, 180);
    };
    addEventListener("scroll", pick, { passive: true });
    pick();
    return () => { removeEventListener("scroll", pick); clearTimeout(timer); };
  }, [enter, leave, show]);

  useEffect(() => () => { stage.current?.dispose(); stage.current = null; }, []);

  const items = pistons.filter((p) => show === "all" || p.engine === show);
  return (
    <>
      {filter && (
        <div className="filters" role="group" aria-label="Show pistons for">
          {filters.map(([k, label]) => <button key={k} className="chip" aria-pressed={show === k} onClick={() => { leave(); setShow(k); }}>{label}</button>)}
        </div>
      )}
      <ul className="range" ref={list}>
        {items.map((p, i) => (
          <li key={p.slug}>
            <Link
              href={`/pistons/${p.slug}`}
              className="item"
              onPointerEnter={(e) => e.pointerType === "mouse" && enter(e.currentTarget.querySelector<HTMLElement>(".shot")!, false)}
              onPointerLeave={(e) => e.pointerType === "mouse" && leave()}
              onPointerMove={(e) => {
                if (e.pointerType !== "mouse" || !active.current || !stage.current) return;
                const r = active.current.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
                stage.current.set({ yaw: POSE.yaw + x * 6.3, pitch: Math.max(-0.9, Math.min(1.4, POSE.pitch - y * 2.2)) });
              }}
            >
              <span className="shot" data-model={p.model}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/pistons/${p.model}.webp`} width={640} height={640} alt="" loading={i < 4 && filter ? "eager" : "lazy"} />
              </span>
              <span className="item-name">{p.name}</span>
              <span className="item-short">{p.short}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
