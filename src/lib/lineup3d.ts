import * as THREE from "three";
import { fitMaterial, Floor, loadModel, PistonMaterial, studio, type ModelHead } from "./piston3d";

const HOME = THREE.MathUtils.degToRad(-56);
const TILT = THREE.MathUtils.degToRad(13);
type Item = {
  id: string; head: ModelHead; group: THREE.Group; mat: PistonMaterial; floor: Floor;
  yaw: number; toYaw: number; vel: number; light: number; cut: number;
};

/**
 * All the regular pistons standing on one polished floor, at true relative size.
 * They stand in a ring, so there is always one on each side of the chosen one.
 */
export class Lineup {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(17, 1, 10, 6000);
  private items: (Item | undefined)[];
  private asked = new Set<number>();
  private at: number;
  private to: number;
  private hover = -1;
  private raf = 0;
  private last = 0;
  private seen = true;
  private dead = false;
  private cut = false;
  private grabbed = -1;
  private ro: ResizeObserver;
  private io: IntersectionObserver;
  private abort = new AbortController();
  /** Slow turn of the chosen piston; stops as soon as someone takes hold of it. */
  spin = 0.16;

  constructor(private canvas: HTMLCanvasElement, private ids: string[], start: number, private on: { pick: (i: number) => void; touch: () => void }, private calm = false) {
    this.at = this.to = start;
    this.items = ids.map(() => undefined);
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.scene.environment = studio(this.renderer).texture;
    if (calm) this.spin = 0;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.io = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; if (this.seen) this.wake(); });
    this.io.observe(canvas);
    this.bind();
    this.resize();
  }

  /** Loads the chosen piston, then its neighbours, then the rest if the screen is wide enough to show them. */
  async start() {
    await this.load(this.to);
    this.wake();
    this.fill();
  }
  private async fill() {
    const reach = this.canvas.clientWidth < 700 ? 1 : 3;
    for (let k = 1; k <= reach && !this.dead; k++) {
      await Promise.all([this.load(this.mod(Math.round(this.to) + k)), this.load(this.mod(Math.round(this.to) - k))]);
      this.wake();
    }
  }
  private mod(i: number) { const n = this.ids.length; return ((i % n) + n) % n; }
  private offset(i: number) {
    const n = this.ids.length;
    return ((((i - this.at) % n) + n * 1.5) % n) - n / 2;
  }

  private async load(i: number) {
    if (this.asked.has(i)) return;
    this.asked.add(i);
    try {
      const { head, geometry } = await loadModel(this.ids[i]);
      if (this.dead) return;
      const mat = fitMaterial(new PistonMaterial(), head);
      const mesh = new THREE.Mesh(geometry, mat);
      mesh.scale.setScalar(head.scale);
      mesh.frustumCulled = false;
      const floor = new Floor(geometry, head, 0.34, 0.6);
      const group = new THREE.Group();
      group.add(mesh, floor.group);
      this.scene.add(group);
      const yaw = HOME + (this.calm ? 0 : -0.5);
      this.items[i] = { id: this.ids[i], head, group, mat, floor, yaw, toYaw: HOME, vel: 0, light: this.calm ? 1 : 0, cut: 0 };
    } catch { this.asked.delete(i); }
  }

  choose(i: number) {
    // go round the shorter way
    const n = this.ids.length, d = ((((i - this.to) % n) + n * 1.5) % n) - n / 2;
    if (!d) return;
    const old = this.items[this.mod(Math.round(this.to))];
    if (old) old.toYaw = HOME + Math.round((old.yaw - HOME) / (Math.PI * 2)) * Math.PI * 2;
    this.to += d;
    if (this.calm) this.at = this.to;
    this.load(i).then(() => this.wake());
    this.fill();
    this.wake();
  }
  open(cut: boolean) {
    this.cut = cut;
    const it = this.items[this.mod(this.to)];
    if (cut && it) it.toYaw = HOME + Math.round((it.yaw - HOME) / (Math.PI * 2)) * Math.PI * 2;
    if (cut) this.spin = 0;
    this.wake();
  }
  turn(by: number) {
    const it = this.items[this.mod(this.to)];
    this.spin = 0;
    if (it) it.toYaw += by;
    this.wake();
  }

  private hit(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 2 - 1, y = 1 - ((e.clientY - r.top) / r.height) * 2;
    let best = -1, near = Infinity;
    this.items.forEach((it, i) => {
      if (!it) return;
      const p = it.group.position, c = p.clone().project(this.camera), e1 = p.clone().add(new THREE.Vector3(it.head.D / 2, it.head.H / 2, 0)).project(this.camera);
      if (Math.abs(x - c.x) < Math.abs(e1.x - c.x) && Math.abs(y - c.y) < Math.abs(e1.y - c.y) * 1.2 && c.z < near) { near = c.z; best = i; }
    });
    return best;
  }
  private bind() {
    const c = this.canvas, signal = this.abort.signal;
    c.style.touchAction = "pan-y";
    let x0 = 0, moved = 0, down = -1;
    c.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      down = this.hit(e);
      if (down < 0) return;
      this.grabbed = down;
      x0 = e.clientX; moved = 0;
      c.setPointerCapture(e.pointerId);
      this.on.touch();
      this.wake();
    }, { signal });
    c.addEventListener("pointermove", (e) => {
      if (this.grabbed >= 0) {
        const dx = e.clientX - x0, it = this.items[this.grabbed];
        x0 = e.clientX; moved += Math.abs(dx);
        if (it && moved > 5) { it.toYaw += dx * 0.011; it.vel = dx * 0.011 * 60; if (this.grabbed === this.mod(this.to)) this.spin = 0; }
        this.wake();
      } else if (e.pointerType === "mouse") {
        const h = this.hit(e);
        if (h !== this.hover) { this.hover = h; c.style.cursor = h < 0 ? "" : h === this.mod(this.to) ? "grab" : "pointer"; this.wake(); }
      }
    }, { signal });
    const up = (e: PointerEvent) => {
      if (this.grabbed >= 0 && e.type === "pointerup" && moved <= 5 && down !== this.mod(this.to)) this.on.pick(down);
      this.grabbed = -1;
      this.wake();
    };
    c.addEventListener("pointerup", up, { signal });
    c.addEventListener("pointercancel", up, { signal });
    c.addEventListener("pointerleave", () => { if (this.grabbed < 0) { this.hover = -1; this.wake(); } }, { signal });
  }

  private resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 2 : 1.6));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // tall enough for the biggest piston plus its reflection; on phones, wide enough for one and a peek of the next
    const span = Math.max(178, 172 / this.camera.aspect);
    const dist = span / 2 / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const target = new THREE.Vector3(0, 46, 0);
    this.camera.position.set(0, target.y + dist * Math.sin(TILT), dist * Math.cos(TILT));
    this.camera.lookAt(target);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.wake();
  }

  wake() {
    if (this.raf || this.dead) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }
  private tick = (t: number) => {
    this.raf = 0;
    if (this.dead || !this.seen) return;
    const dt = Math.min(0.05, (t - this.last) / 1000);
    this.last = t;
    if (this.step(dt)) this.raf = requestAnimationFrame(this.tick);
  };
  private step(dt: number) {
    let busy = this.grabbed >= 0 || this.spin !== 0;
    const go = (from: number, to: number, speed: number) => {
      const d = to - from;
      if (Math.abs(d) < 0.0004) return to;
      busy = true;
      return from + d * (1 - Math.exp(-dt * speed));
    };
    this.at = go(this.at, this.to, 4.2);
    const main = this.mod(this.to);
    this.items.forEach((it, i) => {
      if (!it) return;
      const o = this.offset(i), a = Math.abs(o), near = Math.min(a, 1);
      const x = Math.sign(o) * (146 * near + 124 * Math.max(a - 1, 0)), z = -(62 * near + 34 * Math.max(a - 1, 0));
      it.group.position.set(x, it.head.H / 2, z);
      if (i !== this.grabbed) {
        it.vel *= Math.exp(-dt * 3.2);
        if (Math.abs(it.vel) > 0.01) busy = true; else it.vel = 0;
        const own = i === main ? this.spin : 0;
        const under = i === this.hover && i !== main && !this.calm ? 1.1 : 0;
        if (under) busy = true;
        it.toYaw += (it.vel + own + under) * dt;
      }
      it.yaw = go(it.yaw, it.toYaw, i === this.grabbed ? 24 : 4);
      it.light = go(it.light, i === this.hover ? 1 : 1 - 0.5 * Math.min(1, a / 2.2) , 2.6);
      it.cut = go(it.cut, this.cut && i === main ? 1 : 0, 2.8);
      it.group.rotation.y = it.yaw;
      it.group.updateMatrixWorld(true);
      const cam = it.group.worldToLocal(this.camera.position.clone());
      const cut = it.cut < 0.002 ? 999 : THREE.MathUtils.lerp(it.head.D / 2 + 1, 0, it.cut);
      it.mat.u.uCam.value.copy(cam);
      it.mat.u.uCut.value = cut;
      it.mat.u.uDim.value = it.light;
      it.floor.update(cam, cut, it.light, 1);
    });
    this.renderer.render(this.scene, this.camera);
    return busy;
  }

  /** One settled picture, for the still image shown before the 3D is ready. */
  async still(w: number, h: number) {
    await Promise.all(this.ids.map((_, i) => this.load(i)));
    this.calm = true;
    this.spin = 0;
    this.canvas.style.cssText += `;width:${w}px;height:${h}px`;
    this.resize();
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    for (let i = 0; i < 400; i++) this.step(0.05);
    return this.canvas.toDataURL("image/png");
  }

  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.abort.abort();
    this.ro.disconnect();
    this.io.disconnect();
    for (const it of this.items) { it?.mat.dispose(); it?.floor.dispose(); }
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
