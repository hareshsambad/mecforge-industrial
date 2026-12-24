import * as THREE from "three";

export type ModelHead = {
  verts: number; idx: number; wide: boolean; scale: number;
  D: number; H: number; KH: number; pin: number; face: number | null;
  coat: { from: number; to: number; x: number } | null;
  rings: [number, number, number][];
};
type Loaded = { head: ModelHead; geometry: THREE.BufferGeometry };

const cache = new Map<string, Promise<Loaded>>();

export function loadModel(id: string): Promise<Loaded> {
  let hit = cache.get(id);
  if (!hit) {
    hit = (async () => {
      const res = await fetch(`/models/${id}.bin`);
      if (!res.ok || !res.body) throw new Error(`Model ${id} not found`);
      const raw = await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
      const len = new DataView(raw).getUint32(0, true);
      const head: ModelHead = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, len)));
      let at = 4 + len;
      const take = <T,>(C: { new (b: ArrayBuffer, o: number, n: number): T; BYTES_PER_ELEMENT: number }, n: number, align = 4) => {
        const a = new C(raw, at, n);
        at += Math.ceil((n * C.BYTES_PER_ELEMENT) / align) * align;
        return a;
      };
      const index = head.wide ? take(Uint32Array, head.idx) : take(Uint16Array, head.idx);
      const pos = take(Int16Array, head.verts * 3);
      const nor = take(Int8Array, head.verts * 4);
      const zone = take(Uint8Array, head.verts, 1);
      const geometry = new THREE.BufferGeometry();
      geometry.setIndex(new THREE.BufferAttribute(index as Uint16Array, 1));
      geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geometry.setAttribute("normal", new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(nor, 4), 3, 0, true));
      geometry.setAttribute("zone", new THREE.BufferAttribute(zone, 1));
      return { head, geometry };
    })();
    hit.catch(() => cache.delete(id));
    cache.set(id, hit);
  }
  return hit;
}

/** Aluminium with turned, cast, bored and milled finishes, plus the painted section cut. */
class PistonMaterial extends THREE.MeshPhysicalMaterial {
  u = {
    uScale: { value: 1 },
    uCam: { value: new THREE.Vector3() },
    uCut: { value: 999 },
    uY: { value: new THREE.Vector2(-999, 999) },
    uX: { value: new THREE.Vector2(-1, 999) },
    uHeat: { value: 0 },
    uCapHeat: { value: 0 },
    uSize: { value: new THREE.Vector2(38, 90) },
    uCoat: { value: new THREE.Vector3(0, 0, -1) },
    uPlain: { value: 0 },
  };
  constructor() {
    super({ color: 0xffffff, metalness: 1, roughness: 0.3, side: THREE.DoubleSide });
    this.anisotropy = 0.6;
    this.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float zone;\nuniform float uScale;\nvarying vec3 vL;\nvarying vec3 vNL;\nvarying float vZone;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvL = position * uScale; vNL = normal; vZone = zone;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", /* glsl */ `#include <common>
          uniform vec3 uCam; uniform float uCut; uniform vec2 uY; uniform vec2 uX; uniform float uHeat; uniform float uCapHeat;
          uniform vec2 uSize; uniform vec3 uCoat; uniform float uPlain; uniform mat3 normalMatrix;
          varying vec3 vL; varying vec3 vNL; varying float vZone;
          float h1(float n){ return fract(sin(n) * 43758.5453); }
          float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(h1(i), h1(i+1.), f); }
          float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
          float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
            return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
                       mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
          vec3 molten(float n){ return mix(vec3(.93,.30,.07), vec3(1.,.66,.26), n); }
          float wZone; float wCoat; float wFine;`)
        .replace("#include <clipping_planes_fragment>", /* glsl */ `
          if (vL.x > uCut && vL.z > uCut) discard;
          if (vL.y < uY.x || vL.y > uY.y) discard;
          if (abs(vL.x) < uX.x || abs(vL.x) > uX.y) discard;
          wZone = floor(vZone + .5);
          float rr = length(vL.xz);
          wCoat = step(uCoat.x, vL.y) * step(vL.y, uCoat.y) * step(abs(vL.x), uCoat.z) * step(uSize.x - .25, rr) * (wZone < .5 ? 1. : 0.);
          bool flatFace = abs(vNL.y) > .75;
          float q = flatFace ? rr : vL.y;
          float fw = fwidth(q);
          wFine = (n1(q*7.) - .5) * (1. - smoothstep(.04, .22, fw)) + (n1(q*1.7) - .5) * .5 * (1. - smoothstep(.2, .9, fw));`)
        .replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
          vec3 alu = vec3(.875,.885,.9);
          if (uPlain > .5) alu = vec3(.60,.62,.66);
          else if (wZone < .5) alu *= 1. + wFine * .09;
          else if (wZone < 1.5) alu = vec3(.66,.67,.68) * (.92 + .16 * n3(vL * .7));
          diffuseColor.rgb = mix(alu, vec3(.05,.053,.06), wCoat);`)
        .replace("#include <roughnessmap_fragment>", /* glsl */ `
          float roughnessFactor = .3;
          if (uPlain > .5) roughnessFactor = .2;
          else if (wZone < .5) roughnessFactor = .33 + wFine * .07;
          else if (wZone < 1.5) roughnessFactor = .62;
          else if (wZone < 2.5) roughnessFactor = .24;
          else roughnessFactor = .36;
          roughnessFactor = mix(roughnessFactor, .5, wCoat);`)
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor = mix(1., 0., wCoat);")
        .replace("#include <normal_fragment_maps>", /* glsl */ `#include <normal_fragment_maps>
          if (wZone > .5 && wZone < 1.5 && uPlain < .5) {
            vec3 e = vec3(.35, 0., 0.); vec3 p = vL * .42; float n0 = n3(p);
            vec3 gr = vec3(n3(p+e.xyy)-n0, n3(p+e.yxy)-n0, n3(p+e.yyx)-n0);
            normal = normalize(normal - (normalMatrix * gr) * .17 * (1. - smoothstep(.5, 1.6, length(fwidth(vL)))));
          }`)
        .replace("#include <lights_physical_fragment>", /* glsl */ `#include <lights_physical_fragment>
          {
            // machining marks: highlights stretch across the direction of cut
            vec3 along = wZone > 1.5 && wZone < 2.5 ? vec3(0., -vL.z, vL.y) : vec3(-vL.z, 0., vL.x);
            along = normalize(along + vec3(1e-4, 0., 0.));
            vec3 B = normalize(normalMatrix * along);
            B = normalize(B - normal * dot(B, normal));
            float an = uPlain > .5 ? .3 : (wZone < .5 ? .5 : (wZone < 1.5 ? .0 : .5));
            an *= (1. - wCoat);
            material.anisotropy = an;
            material.anisotropyB = B;
            material.anisotropyT = normalize(cross(B, normal));
            material.alphaT = mix(pow2(material.roughness), 1., pow2(an));
          }`)
        .replace("#include <opaque_fragment>", /* glsl */ `
          {
            float ao = 1.; float R = uSize.x, hh = uSize.y * .5;
            if (uPlain < .5) {
              if (wZone < .5) {
                if (rr > R * .84 && vL.y < hh - .9) ao = mix(1., .3, .62 * smoothstep(.06, .6, R - rr) + .38 * smoothstep(.8, 4., R - rr));
                else if (vL.y > 0.) ao = mix(1., .66, smoothstep(0., 28., hh - vL.y));
              } else if (wZone < 1.5) ao = rr > R + .5 || vL.y > hh ? 1. : mix(.95, .3, smoothstep(-hh, hh * .8, vL.y));
              else if (wZone < 2.5) ao = mix(.95, .34, smoothstep(R * .95, R * .35, abs(vL.x)));
            }
            // chamfers and groove edges catch the light
            if (wZone < .5 && uPlain < .5 && rr > R * .84) ao *= 1. + .5 * smoothstep(.25, .6, abs(vNL.y)) * (1. - smoothstep(.8, .97, abs(vNL.y)));
            outgoingLight *= ao;
          }
          #include <opaque_fragment>`)
        .replace("#include <dithering_fragment>", /* glsl */ `#include <dithering_fragment>
          float glow = clamp((vL.y / uSize.y + .5) * .55 + n3(vL * .07) * .5, 0., 1.);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, molten(glow) * (.62 + .62 * gl_FragColor.r), uHeat);
          if (!gl_FrontFacing) {
            if (uCut < 900.) {
              // where the view ray leaves the removed quarter is the painted cut face
              vec3 d = normalize(vL - uCam);
              float tx = d.x < 0. ? (uCut - uCam.x) / d.x : 1e6;
              float tz = d.z < 0. ? (uCut - uCam.z) / d.z : 1e6;
              bool onX = tx < tz;
              vec3 p = uCam + d * min(tx, tz);
              float u = (onX ? p.z : p.x) + p.y;
              float w = length(vec2(dFdx(p.y), dFdy(p.y))) + 1e-4;
              float l = abs(fract(u / 4.2) - .5) * 4.2;
              float line = (1. - smoothstep(.28, .28 + w * 1.6, l)) * (1. - smoothstep(.5, 1.4, w));
              vec3 red = onX ? vec3(.80,.185,.075) : vec3(.90,.235,.10);
              gl_FragColor = vec4(mix(red, red * .66, line), 1.);
            } else {
              gl_FragColor = vec4(mix(vec3(.80,.82,.84), molten(.55 + .45 * glow), uCapHeat), 1.);
            }
          }`);
    };
    this.customProgramCacheKey = () => "piston";
  }
}

/** Photo-studio lighting: big soft boxes with dark gaps, which is what makes metal look like metal. */
function studio(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0.27, 0.285, 0.31);
  const box = (x: number, y: number, z: number, w: number, h: number, i: number, tint = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  box(-6, 1.5, 4, 3.4, 9, 1.75);
  box(7, 1, 1.5, 2, 9, 1.9, 0xf2f6ff);
  box(2.2, 1, 8, 1.1, 8, 1.0);
  box(0, 8, 1.5, 9, 5, 1.35);
  box(-3.4, .5, 6.6, .9, 8, .12);
  box(4.6, .5, 5.2, 1.6, 8, .13);
  box(0, 1, -8, 14, 5, .8, 0xdfe8ff);
  box(0, -7, 2, 10, 6, 0.5, 0xe8eeff);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.015, 0.1, 60);
  pm.dispose();
  return rt;
}

const rad = THREE.MathUtils.degToRad;
export const POSE = { yaw: rad(-56), pitch: rad(24) };
export const VIEWS = {
  top: { yaw: rad(0), pitch: rad(90) },
  front: { yaw: rad(-90), pitch: rad(0) },
  side: { yaw: rad(0), pitch: rad(0) },
  bottom: { yaw: rad(-30), pitch: rad(-62) },
  angle: POSE,
};
export type ViewName = keyof typeof VIEWS;

type State = { yaw: number; pitch: number; zoom: number; cut: number; parts: number };
export type StageOptions = { framing?: "fit" | "shelf"; drag?: "both" | "x" | "none"; spin?: number; onDrag?: () => void };

export class PistonStage {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(20, 1, 1, 5000);
  group = new THREE.Group();
  head?: ModelHead;
  now: State = { ...POSE, zoom: 1, cut: 0, parts: 0 };
  to: State = { ...POSE, zoom: 1, cut: 0, parts: 0 };
  spin: number;
  ease = 6;
  onFrame?: (dt: number) => void;
  private mats: PistonMaterial[] = [];
  private body?: THREE.Mesh;
  private ringMeshes: { m: THREE.Mesh; y: number; lift: number }[] = [];
  private pinMeshes: { m: THREE.Mesh; x: number; out: number }[] = [];
  private raf = 0;
  private last = 0;
  private dirty = true;
  private seen = true;
  private vel = 0;
  private held = false;
  private ro: ResizeObserver;
  private io: IntersectionObserver;
  private abort = new AbortController();
  private dead = false;

  constructor(public canvas: HTMLCanvasElement, private opt: StageOptions = {}) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.scene.environment = studio(this.renderer).texture;
    this.scene.add(this.group);
    this.spin = opt.spin ?? 0;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.io = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; if (this.seen) this.wake(); });
    this.io.observe(canvas);
    if (opt.drag !== "none") this.bindDrag();
    this.resize();
  }

  material() {
    const m = new PistonMaterial();
    this.mats.push(m);
    return m;
  }

  async load(id: string) {
    const { head, geometry } = await loadModel(id);
    if (this.dead) return;
    this.group.clear();
    this.mats = [];
    this.ringMeshes = [];
    this.pinMeshes = [];
    this.head = head;
    this.body = this.add(geometry, head);
    this.invalidate();
  }

  add(geometry: THREE.BufferGeometry, head: ModelHead) {
    const mat = this.material();
    mat.u.uScale.value = head.scale;
    mat.u.uSize.value.set(head.D / 2, head.H);
    if (head.coat) mat.u.uCoat.value.set(head.H / 2 - head.coat.to, head.H / 2 - head.coat.from, head.coat.x);
    const m = new THREE.Mesh(geometry, mat);
    m.scale.setScalar(head.scale);
    m.frustumCulled = false;
    this.group.add(m);
    return m;
  }

  /** Rings, pin and circlips, made only when first asked for. */
  private makeParts() {
    const h = this.head!, R = h.D / 2;
    const plain = (g: THREE.BufferGeometry, zone = 0) => {
      g.setAttribute("zone", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(zone), 1));
      const mat = this.material();
      mat.u.uPlain.value = 1;
      const m = new THREE.Mesh(g, mat);
      m.frustumCulled = false;
      this.group.add(m);
      return m;
    };
    h.rings.forEach(([t, w, d], i) => {
      const ri = R - d * 0.92, ro = R + 0.35, hw = (w * 0.94) / 2, gap = 0.035;
      const shape = new THREE.Shape();
      shape.absarc(0, 0, ro, gap, Math.PI * 2 - gap, false);
      shape.absarc(0, 0, ri, Math.PI * 2 - gap, gap, true);
      const g = new THREE.ExtrudeGeometry(shape, { depth: hw * 2, bevelEnabled: false, curveSegments: 72 });
      g.rotateX(-Math.PI / 2);
      g.translate(0, -hw, 0);
      g.rotateY(-1.1 + i * 2.1);
      const y = h.H / 2 - t - w / 2;
      const upper = y > 0;
      const n = h.rings.length;
      this.ringMeshes.push({ m: plain(g), y, lift: upper ? h.H * 0.18 + (n - i) * h.H * 0.13 + (h.H / 2 - y) : -h.H * 0.32 });
    });
    const len = (h.face ?? Math.sqrt(R * R - (h.pin / 2) ** 2)) * 2 - 12;
    const r = h.pin / 2 - 0.15;
    const tube = (l: number, a: number, b: number) => {
      const s = new THREE.Shape();
      s.absarc(0, 0, a, 0, Math.PI * 2, false);
      const hole = new THREE.Path();
      hole.absarc(0, 0, b, 0, Math.PI * 2, true);
      s.holes.push(hole);
      const g = new THREE.ExtrudeGeometry(s, { depth: l - 1.6, bevelEnabled: true, bevelSize: 0.7, bevelThickness: 0.8, bevelOffset: -0.7, bevelSegments: 2, curveSegments: 48 });
      g.translate(0, 0, -(l - 1.6) / 2);
      g.rotateY(Math.PI / 2);
      return g;
    };
    this.pinMeshes.push({ m: plain(tube(len, r, r * 0.55), 2), x: 0, out: h.D * 0.98 });
    this.pinMeshes.forEach(({ m }) => (m.position.y = h.H / 2 - h.KH));
  }

  bindDrag() {
    const c = this.canvas, signal = this.abort.signal;
    c.style.touchAction = this.opt.drag === "x" ? "pan-y" : "none";
    const pts = new Map<number, [number, number]>();
    let pinch = 0;
    c.addEventListener("pointerdown", (e) => {
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      c.setPointerCapture(e.pointerId);
      this.held = true;
      this.vel = 0;
      this.opt.onDrag?.();
      this.wake();
    }, { signal });
    c.addEventListener("pointermove", (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1];
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) this.zoomBy(d / pinch);
        pinch = d;
        return;
      }
      const k = 4.2 / Math.min(c.clientWidth, c.clientHeight);
      this.turn(dx * k, dy * k * (this.opt.drag === "x" && e.pointerType === "touch" ? 0.4 : 1));
      this.vel = dx * k * 60;
    }, { signal });
    const up = (e: PointerEvent) => { pts.delete(e.pointerId); pinch = 0; this.held = pts.size > 0; this.wake(); };
    c.addEventListener("pointerup", up, { signal });
    c.addEventListener("pointercancel", up, { signal });
  }

  turn(yaw: number, pitch: number) {
    this.to.yaw += yaw;
    this.to.pitch = THREE.MathUtils.clamp(this.to.pitch + pitch, -Math.PI / 2, Math.PI / 2);
    this.wake();
  }
  zoomBy(f: number) {
    this.to.zoom = THREE.MathUtils.clamp(this.to.zoom * f, 0.7, 2.6);
    this.wake();
  }
  view(v: ViewName) {
    const t = VIEWS[v];
    // take the short way round
    const turns = Math.round((this.now.yaw - t.yaw) / (Math.PI * 2));
    this.to.yaw = t.yaw + turns * Math.PI * 2;
    this.to.pitch = t.pitch;
    this.to.zoom = 1;
    this.vel = 0;
    this.wake();
  }
  set(s: Partial<State>, jump = false) {
    Object.assign(this.to, s);
    if (jump) Object.assign(this.now, s);
    this.invalidate();
  }
  invalidate() { this.dirty = true; this.wake(); }

  private resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, w < 500 ? 2 : 1.75));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.invalidate();
  }

  private frame() {
    const h = this.head;
    if (!h) return;
    const { now } = this, R = h.D / 2;
    this.group.rotation.set(now.pitch, now.yaw, 0, "XYZ");
    if (now.parts > 0.002 && !this.pinMeshes.length) this.makeParts();
    const p = now.parts;
    for (const r of this.ringMeshes) { r.m.visible = p > 0.002; r.m.position.y = r.y + r.lift * p; }
    for (const q of this.pinMeshes) { q.m.visible = p > 0.002; q.m.position.x = q.x + q.out * p; }

    const half = Math.tan(rad(this.camera.fov / 2));
    const a = this.camera.aspect;
    let span: number, cy = 0;
    if (this.opt.framing === "shelf") {
      // part-way to true relative scale, always standing on the same line
      const tall = h.H * Math.cos(POSE.pitch) + h.D * Math.sin(POSE.pitch);
      span = 172 * Math.pow(tall / 150, 0.5);
      cy = span * 0.43 - tall / 2;
      if (a < 1) span /= a;
    } else {
      const r = Math.hypot(R, h.H / 2) * (1 + p * 0.72);
      span = (r * 2.06) / Math.min(1, a);
      cy = p * h.H * 0.2;
    }
    const dist = span / 2 / half / now.zoom + R * 0.6;
    this.camera.position.set(0, cy, dist);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.group.updateMatrixWorld(true);
    const cam = this.group.worldToLocal(this.camera.position.clone());
    const cut = now.cut < 0.002 ? 999 : THREE.MathUtils.lerp(R + 1, 0, now.cut);
    for (const m of this.mats) { m.u.uCam.value.copy(cam); m.u.uCut.value = cut; }
    for (const q of this.pinMeshes) (q.m.material as PistonMaterial).u.uCut.value = 999;
    this.renderer.render(this.scene, this.camera);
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
    if (!this.held) {
      this.vel *= Math.exp(-dt * 3);
      this.to.yaw += (this.vel + this.spin) * dt;
    }
    this.onFrame?.(dt);
    let moving = this.held || Math.abs(this.vel) > 0.01 || this.spin !== 0;
    const k = 1 - Math.exp(-dt * (this.held ? 22 : this.ease));
    for (const key of ["yaw", "pitch", "zoom", "cut", "parts"] as const) {
      const d = this.to[key] - this.now[key];
      if (Math.abs(d) > 0.0005) { this.now[key] += d * k; moving = true; } else this.now[key] = this.to[key];
    }
    if (moving || this.dirty) { this.dirty = false; this.frame(); }
    if (moving && !this.raf) this.raf = requestAnimationFrame(this.tick);
  };

  /** Draw immediately and return a PNG (used to make the still images). */
  still(size: number) {
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(size, size, false);
    this.camera.aspect = 1;
    this.now = { ...this.to };
    this.frame();
    return this.canvas.toDataURL("image/png");
  }

  /** A point on the piston (mm, crown up) in canvas pixels. */
  project(x: number, y: number, z: number): [number, number] {
    const v = this.group.localToWorld(new THREE.Vector3(x, y, z)).project(this.camera);
    return [((v.x + 1) / 2) * this.canvas.clientWidth, ((1 - v.y) / 2) * this.canvas.clientHeight];
  }

  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.abort.abort();
    this.ro.disconnect();
    this.io.disconnect();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
export type { PistonMaterial };
