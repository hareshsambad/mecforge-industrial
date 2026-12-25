"use client";
// Local tool: scripts/render-stills.mjs opens this page to photograph the 3D models.
import { useEffect, useRef } from "react";
import { Lineup } from "@/lib/lineup3d";
import { PistonStage, type StageOptions } from "@/lib/piston3d";
export default function Studio() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    Object.assign(window, {
      shoot: async (id: string, framing: "fit" | "shelf", size: number, state = {}, floor?: StageOptions["floor"]) => {
        const c = document.createElement("canvas");
        c.style.cssText = `width:${size}px;height:${size}px`;
        ref.current!.replaceChildren(c);
        const s = new PistonStage(c, { framing, drag: "none", floor });
        await s.load(id);
        s.set(state, true);
        const out = s.still(size);
        s.dispose();
        return out;
      },
      shootLineup: async (ids: string[], start: number, w: number, h: number) => {
        const c = document.createElement("canvas");
        ref.current!.replaceChildren(c);
        const s = new Lineup(c, ids, start, { pick() {}, touch() {} }, true);
        const out = await s.still(w, h);
        s.dispose();
        return out;
      },
    });
  }, []);
  return <div ref={ref} />;
}
