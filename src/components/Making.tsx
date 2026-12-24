"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { loadModel, PistonStage, type PistonMaterial } from "@/lib/piston3d";

const clamp = THREE.MathUtils.clamp;
const sm = (a: number, b: number, t: number) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const mix = THREE.MathUtils.lerp;
const deg = THREE.MathUtils.degToRad;

function ingots(H: number) {
  const one = (len: number) => {
    const s = new THREE.Shape([[-19, 0], [19, 0], [14, 23], [-14, 23]].map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: true, bevelSize: 1.6, bevelThickness: 1.6, bevelSegments: 3 });
    g.translate(0, 1.6, -len / 2);
    return g;
  };
  const a = one(82).translate(-21, -H / 2, 0), b = one(82).translate(21, -H / 2, 0), c = one(78).rotateY(1.25).translate(0, -H / 2 + 26, 0);
  const parts = [a, b, c].map((g) => (g.index ? g.toNonIndexed() : g));
  const out = new THREE.BufferGeometry();
  for (const k of ["position", "normal"]) {
    const arr = parts.flatMap((g) => Array.from(g.attributes[k].array));
    out.setAttribute(k, new THREE.Float32BufferAttribute(arr, 3));
  }
  out.setAttribute("zone", new THREE.Float32BufferAttribute(new Array(out.attributes.position.count).fill(2), 1));
  return out;
}

export default function MakingStage({ progress, onReady }: { progress: React.RefObject<number>; onReady: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [ok, setOk] = useState(false);

  useEffect(() => {
    let off = false;
    let s: PistonStage | undefined;
    const wake = () => s?.invalidate();
    (async () => {
      await Promise.resolve();
      if (off) return;
      s = new PistonStage(canvas.current!, { drag: "none" });
      const [, blankM, turnedM] = await Promise.all([s.load("k76"), loadModel("k76-blank"), loadModel("k76-turned")]);
      if (off || !s.head) return;
      const h = s.head, R = h.D / 2, H2 = h.H / 2;
      const done = s.group.children[0] as THREE.Mesh;
      const blank = s.add(blankM.geometry, blankM.head), turned = s.add(turnedM.geometry, turnedM.head);
      const raw = s.add(ingots(h.H), { ...h, scale: 1, coat: null });
      const u = (m: THREE.Mesh) => (m.material as PistonMaterial).u;
      u(raw).uSize.value.set(0.1, 0.1);
      let t = progress.current;
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

      s.onFrame = (dt) => {
        const goal = progress.current;
        t = calm ? goal : t + (goal - t) * (1 - Math.exp(-dt * 7));
        if (Math.abs(goal - t) > 0.0008) s!.invalidate();
        // melt
        raw.visible = t < 1.3;
        u(raw).uHeat.value = sm(0.5, 0.95, t);
        u(raw).uY.value.set(-999, t < 0.9 ? 999 : mix(H2 + 16, -H2 - 2, sm(0.9, 1.25, t)));
        u(raw).uCapHeat.value = 1;
        // pour and cool
        const fill = sm(1.02, 1.42, t);
        const tool = mix(H2 + 19, -H2 - 1, sm(2.12, 2.82, t));
        blank.visible = t > 1.02 && t < 2.84;
        u(blank).uY.value.set(-999, t < 2.1 ? mix(-H2, H2 + 19, fill) : tool);
        u(blank).uHeat.value = 1 - sm(1.46, 1.95, t);
        u(blank).uCapHeat.value = 1 - sm(1.42, 1.5, t);
        // turn
        const bore = mix(R + 1, -0.1, sm(3.12, 3.72, t));
        turned.visible = t > 2.1 && bore > 0;
        u(turned).uY.value.set(t < 2.84 ? tool : -999, 999);
        u(turned).uX.value.set(-1, t > 3.1 ? bore : 999);
        // bore
        done.visible = t > 3.1;
        u(done).uX.value.set(bore, 999);
        const yaw = deg(-56) + t * 0.12 + sm(2.02, 2.95, t) * Math.PI * 6 + sm(3, 3.3, t) * deg(-14) + sm(3.95, 4.25, t) * deg(-8);
        const pitch = mix(deg(24), deg(9), sm(3.9, 4.25, t));
        const zoom = mix(0.92, 0.74, sm(3.9, 4.25, t));
        Object.assign(s!.now, { yaw, pitch, zoom });
        Object.assign(s!.to, { yaw, pitch, zoom });
        requestAnimationFrame(() => draw(sm(4.12, 4.32, t)));
      };

      const draw = (o: number) => {
        const g = svg.current;
        if (!g || !s) return;
        g.style.opacity = String(o);
        if (o === 0) return;
        const yaw = s.now.yaw;
        // a point given across the screen (x) and up the piston (y)
        const at = (x: number, y: number) => s!.project(x * Math.cos(yaw), y, x * Math.sin(yaw));
        const line = (id: string, a: [number, number], b: [number, number]) => {
          const l = g.querySelector(`#${id}`)!;
          l.setAttribute("x1", `${a[0]}`); l.setAttribute("y1", `${a[1]}`); l.setAttribute("x2", `${b[0]}`); l.setAttribute("y2", `${b[1]}`);
        };
        const text = (id: string, x: number, y: number) => { const e = g.querySelector(`#${id}`)!; e.setAttribute("x", `${x}`); e.setAttribute("y", `${y}`); };
        const top = H2 + 17, side = R + 11;
        line("d", at(-R, top), at(R, top));
        line("d1", at(-R, H2 + 3), at(-R, top + 3)); line("d2", at(R, H2 + 3), at(R, top + 3));
        let p = at(0, top); text("dt", p[0], p[1] - 10);
        line("h", at(side, H2), at(side, -H2));
        line("h1", at(R + 2, H2), at(side + 3, H2)); line("h2", at(R + 2, -H2), at(side + 3, -H2));
        p = at(side, -H2 * 0.2); text("ht", p[0] + 9, p[1]);
        line("k", at(-side, H2), at(-side, H2 - h.KH));
        line("k1", at(-R - 2, H2), at(-side - 3, H2)); line("k2", at(-R * 0.1, H2 - h.KH), at(-side - 3, H2 - h.KH));
        p = at(-side, H2 - h.KH / 2); text("kt", p[0] - 9, p[1]);
      };

      addEventListener("scroll", wake, { passive: true });
      wake();
      setOk(true);
      onReady();
    })().catch(() => {});
    return () => { off = true; removeEventListener("scroll", wake); s?.dispose(); };
  }, [progress, onReady]);

  return (
    <>
      <canvas ref={canvas} className={ok ? "is-ready" : ""} aria-hidden="true" />
      <svg ref={svg} className="dims" aria-hidden="true" style={{ opacity: 0 }}>
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="9.500" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0 1.800 10 5 0 8.200z" /></marker>
        </defs>
        {["d", "h", "k"].map((i) => <line key={i} id={i} markerStart="url(#arrow)" markerEnd="url(#arrow)" />)}
        {["d1", "d2", "h1", "h2", "k1", "k2"].map((i) => <line key={i} id={i} className="thin" />)}
        <text id="dt" textAnchor="middle">Diameter</text>
        <text id="ht">Height</text>
        <text id="kt" textAnchor="end">Pin height</text>
      </svg>
    </>
  );
}
