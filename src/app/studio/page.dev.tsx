"use client";
// Local tool: scripts/render-stills.mjs opens this page to photograph the 3D models.
import { useEffect, useRef } from "react";
import { PistonStage } from "@/lib/piston3d";
export default function Studio() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    Object.assign(window, {
      shoot: async (id: string, framing: "fit" | "shelf", size: number, state = {}) => {
        const c = document.createElement("canvas");
        c.style.cssText = `width:${size}px;height:${size}px`;
        ref.current!.replaceChildren(c);
        const s = new PistonStage(c, { framing, drag: "none" });
        await s.load(id);
        s.set(state, true);
        const out = s.still(size);
        s.dispose();
        return out;
      },
    });
  }, []);
  return <div ref={ref} />;
}
