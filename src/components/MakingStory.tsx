"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";

const Stage = dynamic(() => import("./Making"), { ssr: false });

const steps = [
  ["Melt", "We start with aluminium and melt it in our own workshop."],
  ["Cast", "The metal is poured into a mould and cools into a rough piston."],
  ["Turn", "A CNC lathe cuts the outside to size and makes the ring grooves."],
  ["Bore", "The hole for the pin is bored right through."],
  ["Check and pack", "We measure diameter, height, grooves and pin bore, weigh the piston, look over the surface, then clean and pack it."],
] as const;

export function MakingStory() {
  const root = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const [on, setOn] = useState(0);
  const onReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    const el = root.current!;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "700px 0px" });
    io.observe(el);
    const items = [...el.querySelectorAll<HTMLElement>("li")];
    const run = () => {
      // a step is "at" its middle when its text reaches the reading line
      const stage = el.firstElementChild!.getBoundingClientRect();
      const line = innerWidth < 860 ? stage.height + 92 : innerHeight * 0.5;
      let t = 0;
      items.forEach((li, i) => {
        const r = li.getBoundingClientRect();
        if (r.top <= line) t = i + Math.min(1, (line - r.top) / r.height);
      });
      progress.current = Math.min(4.9, t);
      setOn(Math.min(4, Math.floor(t)));
    };
    run();
    addEventListener("scroll", run, { passive: true });
    addEventListener("resize", run);
    return () => { io.disconnect(); removeEventListener("scroll", run); removeEventListener("resize", run); };
  }, []);

  return (
    <div className="making" ref={root}>
      <div className="making-stage">
        {!ready && <img src="/pistons/k76-large.webp" alt="" width={1000} height={1000} loading="lazy" />}
        {near && <Stage progress={progress} onReady={onReady} />}
      </div>
      <ol className="making-steps">
        {steps.map(([t, d], i) => (
          <li key={t} className={i === on ? "is-on" : ""}>
            <div>
              <h3><span>{i + 1}</span>{t}</h3>
              <p>{d}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
