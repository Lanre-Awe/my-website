import * as THREE from "three/webgpu";
import {
  abs, color, float, floor, fract, hash, length, mix, mx_noise_float, normalWorld, positionLocal,
  positionWorld, screenUV, sin, smoothstep, step, time, uniform, uv, vec2, vec3,
} from "three/tsl";
import { pads, rings, type PadId, type Phase } from "@/lib/pads";

const CRUISE = 9;
const LANDED = 2.15;
const BOUNDS = { x: 48, zMin: -33, zMax: 38 };

const palettes: Record<Phase, { zenith: string; horizon: string; deep: string; shallow: string; sun: string; sunPower: number; sky: number; night: number }> = {
  day: { zenith: "#7cc7ee", horizon: "#e6f3ea", deep: "#0f7f8c", shallow: "#3db7ae", sun: "#fff1d0", sunPower: 3.4, sky: 1.9, night: 0 },
  dusk: { zenith: "#33265c", horizon: "#ff9e6b", deep: "#3a3f74", shallow: "#c8707a", sun: "#ff9a5c", sunPower: 3, sky: 1.3, night: 0.6 },
  night: { zenith: "#071526", horizon: "#1f4460", deep: "#07233a", shallow: "#12506a", sun: "#9fc4ff", sunPower: 0.9, sky: 0.7, night: 1 },
};

// Small seeded generator, so the city looks the same on every visit.
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export type WorldEvents = {
  onReady: () => void;
  onLand: (id: PadId) => void;
  onTakeoff: () => void;
  onRing: (passed: number) => void;
};

export type World = {
  setFlying: (on: boolean) => void;
  setPhase: (phase: Phase) => void;
  goTo: (id: PadId) => void;
  steer: (x: number, z: number) => void;
  position: () => { x: number; y: number; z: number };
  resetRings: () => void;
  dispose: () => void;
};

export async function createWorld(
  host: HTMLElement,
  labels: Map<PadId, HTMLElement>,
  events: WorldEvents,
  opts: { phase: Phase; reducedMotion: boolean; forceWebGL?: boolean },
): Promise<World> {
  const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL: opts.forceWebGL });
  await renderer.init();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 260);
  const rand = seeded(234);

  // ---- light and sky -------------------------------------------------------
  const p0 = palettes[opts.phase];
  const u = {
    zenith: uniform(new THREE.Color(p0.zenith)),
    horizon: uniform(new THREE.Color(p0.horizon)),
    deep: uniform(new THREE.Color(p0.deep)),
    shallow: uniform(new THREE.Color(p0.shallow)),
    night: uniform(p0.night),
  };
  const fog = new THREE.Fog(p0.horizon, 55, 165);
  scene.fog = fog;
  scene.backgroundNode = mix(u.zenith, u.horizon, smoothstep(0.38, 0.74, screenUV.y));

  const hemi = new THREE.HemisphereLight("#ffffff", "#6d8f7a", p0.sky);
  const sun = new THREE.DirectionalLight(p0.sun, p0.sunPower);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.06;
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 120 });
  scene.add(hemi, sun, sun.target);

  // ---- materials -----------------------------------------------------------
  const mat = (c: string, roughness = 0.8) => new THREE.MeshStandardNodeMaterial({ color: c, roughness });
  const yellow = mat("#f7b500", 0.45);
  const black = mat("#15181a", 0.5);
  const white = mat("#f6f3ea");
  const pink = mat("#ff4b7d", 0.5);
  const green = mat("#6fae5c");
  const sand = mat("#ecd9a4");
  const concrete = mat("#c9c6bb");

  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = scene) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

  // ---- lagoon --------------------------------------------------------------
  const water = new THREE.MeshStandardNodeMaterial({ roughness: 0.35 });
  const swell = mx_noise_float(vec3(positionWorld.xz.mul(0.09), time.mul(0.12)));
  const ripple = mx_noise_float(vec3(positionWorld.xz.mul(vec2(0.5, 1.3)), time.mul(0.45)));
  water.colorNode = mix(u.deep, u.shallow, smoothstep(-0.7, 0.8, swell.add(ripple.mul(0.35))));
  water.emissiveNode = u.horizon.mul(smoothstep(0.5, 0.62, ripple)).mul(0.4);
  const sea = add(new THREE.PlaneGeometry(420, 320).rotateX(-Math.PI / 2), water);
  sea.castShadow = false;

  // ---- islands -------------------------------------------------------------
  function blob(r: number, wobble: number, depth: number) {
    const pts = Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2;
      const rr = r * (1 - wobble / 2 + rand() * wobble);
      return new THREE.Vector2(Math.cos(a) * rr, Math.sin(a) * rr);
    });
    const shape = new THREE.Shape().setFromPoints(new THREE.SplineCurve([...pts, pts[0]]).getPoints(72));
    return new THREE.ExtrudeGeometry(shape, { depth, bevelSize: 0.35, bevelThickness: 0.3, bevelSegments: 2 }).rotateX(-Math.PI / 2);
  }
  function island(x: number, z: number, r: number) {
    add(blob(r + 1.5, 0.16, 0.25), sand, x, -0.15, z);
    add(blob(r, 0.18, 0.55), green, x, 0, z);
  }
  const GROUND = 0.85;
  const small = (id: PadId) => id === "contact" || id === "array";
  for (const p of pads) island(p.x, p.z, small(p.id) ? 7 : 8.5);
  const islets = [[-12, -10, 3.2], [12, 31, 3], [-34, 28, 4.5], [44, 2, 3], [-42, -8, 4], [10, -18, 2.6]];
  for (const [x, z, r] of islets) island(x, z, r);

  // ---- city: instanced, with windows that light up at night -----------------
  const wall = (c: string) => {
    const m = mat(c);
    const side = step(abs(normalWorld.y), 0.5);
    const along = positionWorld.x.add(positionWorld.z).mul(1.1);
    const up = positionWorld.y.mul(1.25);
    const pane = step(0.3, fract(along)).mul(step(0.42, fract(up))).mul(side);
    const lit = step(0.45, hash(floor(along).add(floor(up).mul(57)).add(500)));
    m.colorNode = mix(color(c), color(c).mul(0.62), pane);
    m.emissiveNode = color("#ffc870").mul(pane).mul(lit).mul(u.night).mul(1.5);
    return m;
  };
  type Block = { x: number; z: number; w: number; h: number; d: number };
  const blocks: Block[] = [];
  for (let i = 0; i < 330; i++) {
    const x = -100 + rand() * 200;
    const z = -45 - rand() * 42;
    const downtown = Math.exp(-((x - 14) ** 2) / 700);
    blocks.push({ x, z, w: 2 + rand() * 2.4, d: 2 + rand() * 2.4, h: 1.8 + rand() * 4 + downtown * rand() * 15 });
  }
  for (const [x, z, n] of [[-29, 3, 5], [32, 11.5, 4], [-34, 28, 3]]) {
    for (let i = 0; i < n; i++) blocks.push({ x: x - 3 + rand() * 5, z: z - 2 + rand() * 4, w: 1.5, d: 1.5, h: 1.3 + rand() * 2 });
  }
  add(new THREE.BoxGeometry(230, 1.7, 50), green, 0, 0, -66);
  add(new THREE.BoxGeometry(234, 0.9, 54), sand, 0, 0, -66);

  const dummy = new THREE.Object3D();
  const instanced = (geo: THREE.BufferGeometry, m: THREE.Material, n: number, place: (i: number) => void) => {
    const mesh = new THREE.InstancedMesh(geo, m, n);
    for (let i = 0; i < n; i++) {
      dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
      place(i);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  ["#f3e7d0", "#e08e63", "#a9c9c4", "#f2c879"].forEach((c, k, all) => {
    const mine = blocks.filter((_, i) => i % all.length === k);
    instanced(box(1, 1, 1), wall(c), mine.length, (i) => {
      const b = mine[i];
      dummy.position.set(b.x, GROUND + b.h / 2, b.z);
      dummy.scale.set(b.w, b.h, b.d);
    });
  });

  // ---- palms ---------------------------------------------------------------
  const palms: { x: number; z: number; s: number; r: number }[] = [];
  const plant = (x: number, z: number, r: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2;
      palms.push({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, s: 0.75 + rand() * 0.5, r: rand() * 6 });
    }
  };
  for (const p of pads) plant(p.x, p.z, small(p.id) ? 5.6 : 7, 7);
  for (const [x, z, r] of islets) plant(x, z, r * 0.5, 3);
  for (let i = 0; i < 46; i++) palms.push({ x: -95 + i * 4.2, z: -42 + rand() * 1.5, s: 0.9 + rand() * 0.5, r: rand() * 6 });
  instanced(new THREE.CylinderGeometry(0.09, 0.16, 2.4, 6).translate(0, 1.2, 0), mat("#8a6844"), palms.length, (i) => {
    const p = palms[i];
    dummy.position.set(p.x, GROUND, p.z); dummy.scale.setScalar(p.s);
  });
  const leaf = new THREE.ConeGeometry(0.24, 1.7, 4).scale(1, 1, 0.35).translate(0, 0.85, 0);
  instanced(leaf, mat("#2f7d4a"), palms.length * 7, (i) => {
    const p = palms[Math.floor(i / 7)];
    dummy.position.set(p.x, GROUND + 2.35 * p.s, p.z);
    dummy.rotation.set(0, p.r + ((i % 7) / 7) * Math.PI * 2, -1.85, "YXZ");
    dummy.scale.setScalar(p.s);
  });

  // ---- the long bridge, with danfo buses -----------------------------------
  const road = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-115, 2.6, -14), new THREE.Vector3(-55, 2.6, -24), new THREE.Vector3(0, 3, -27),
    new THREE.Vector3(50, 2.6, -31), new THREE.Vector3(115, 2.6, -24),
  ]);
  const along = (t: number, lane = 0) => {
    const pos = road.getPointAt(t);
    const dir = road.getTangentAt(t);
    dummy.position.set(pos.x - dir.z * lane, pos.y, pos.z + dir.x * lane);
    dummy.rotation.set(0, Math.atan2(dir.x, dir.z), 0);
  };
  instanced(box(4.4, 0.35, 2.15), concrete, 118, (i) => along(i / 117));
  instanced(box(3, 3.2, 0.6), concrete, 38, (i) => { along((i + 0.5) / 38); dummy.position.y = 1; });
  for (const lane of [-2.1, 2.1]) instanced(box(0.14, 0.4, 2.15), white, 118, (i) => { along(i / 117, lane); dummy.position.y += 0.35; });
  const buses = Array.from({ length: 15 }, (_, i) => {
    const g = new THREE.Group();
    add(box(1, 0.8, 2.1), yellow, 0, 0.72, 0, g);
    add(box(1.03, 0.09, 2.13), black, 0, 0.62, 0, g);
    add(box(1.03, 0.09, 2.13), black, 0, 0.8, 0, g);
    add(box(0.88, 0.28, 1.7), black, 0, 1.12, -0.05, g);
    add(box(0.96, 0.08, 1.9), yellow, 0, 1.28, -0.05, g);
    scene.add(g);
    return { g, t: (i + rand() * 0.6) / 15, speed: 0.011 + rand() * 0.005, lane: i % 2 ? 1 : -1 };
  });

  // ---- canoes --------------------------------------------------------------
  const paint = ["#b6532f", "#2f6f9f", "#e5e0d0"].map((c) => {
    const m = mat(c);
    m.side = THREE.DoubleSide; // the hull is open, so its inside shows from above
    return m;
  });
  const boats = Array.from({ length: 7 }, (_, i) => {
    const g = new THREE.Group();
    add(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.42, 0.45, 1.6), paint[i % 3], 0, 0.5, 0, g);
    add(new THREE.CapsuleGeometry(0.13, 0.35, 3, 8), black, 0, 0.72, -0.5, g);
    g.position.set([-14, 15, -41, 40, 3, -18, 34][i], 0, [14, 3, 14, 31, 14, 34, 2][i]);
    g.rotation.y = rand() * 6;
    scene.add(g);
    return g;
  });

  // ---- landing pads and landmarks -------------------------------------------
  const padMark = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const x = c.getContext("2d")!;
    x.fillStyle = "#2b3437"; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = "#f7b500"; x.lineWidth = 13; x.beginPath(); x.arc(128, 128, 100, 0, 7); x.stroke();
    x.fillStyle = "#ffffff"; x.fillRect(82, 72, 24, 112); x.fillRect(150, 72, 24, 112); x.fillRect(100, 116, 56, 24);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  })();
  const padTop = new THREE.MeshStandardNodeMaterial({ map: padMark, roughness: 0.8 });
  const landmark = new Map<PadId, THREE.Group>();
  for (const p of pads) {
    add(new THREE.CylinderGeometry(2.7, 2.9, 0.4, 40), concrete, p.x, GROUND + 0.2, p.z);
    add(new THREE.CircleGeometry(2.6, 40).rotateX(-Math.PI / 2), padTop, p.x, GROUND + 0.415, p.z).castShadow = false;
    const g = new THREE.Group();
    g.position.set(p.x, GROUND, p.z);
    scene.add(g);
    landmark.set(p.id, g);
  }

  // NaijaCP: a giant game controller
  const controller = new THREE.Group();
  controller.position.set(4.3, 2.3, -3.2);
  controller.rotation.set(-0.95, -0.25, 0, "YXZ");
  landmark.get("naijacp")!.add(controller);
  add(new THREE.CapsuleGeometry(1.05, 2.1, 8, 20).rotateZ(Math.PI / 2).scale(1, 1, 0.55), pink, 0, 0, 0, controller);
  for (const s of [-1, 1]) {
    const grip = add(new THREE.CapsuleGeometry(0.62, 1.1, 8, 16).scale(1, 1, 0.8), pink, s * 1.55, -0.85, 0, controller);
    grip.rotation.z = s * 0.45;
    add(new THREE.CylinderGeometry(0.32, 0.38, 0.4, 20).rotateX(Math.PI / 2), black, s * 0.62, -0.45, 0.6, controller);
  }
  add(box(0.75, 0.24, 0.2), white, -1.25, 0.25, 0.55, controller);
  add(box(0.24, 0.75, 0.2), white, -1.25, 0.25, 0.55, controller);
  [[0, 0.3], [0, -0.3], [0.3, 0], [-0.3, 0]].forEach(([x, y], i) =>
    add(new THREE.SphereGeometry(0.15, 12, 10), [yellow, white, green, black][i], 1.25 + x, 0.25 + y, 0.58, controller));

  // The Architect's Array: its logo, an array with things in it
  const array = landmark.get("array")!;
  const blue = mat("#3f68e8", 0.45);
  for (const s of [-1, 1]) {
    add(box(0.42, 3, 0.5), blue, s * 2.5, 1.9, -3.7, array);
    for (const y of [0.61, 3.19]) add(box(0.95, 0.42, 0.5), blue, s * 2.23, y, -3.7, array);
  }
  const items = [-1.05, 0, 1.05].map((x) => add(new THREE.SphereGeometry(0.36, 20, 16), x ? blue : white, x, 1.9, -3.7, array));

  // AI coaching: a notebook being marked
  const notes = new THREE.Group();
  notes.position.set(-4.2, 2.4, -2.8);
  notes.rotation.set(-0.35, 0.35, 0, "YXZ");
  landmark.get("coaching")!.add(notes);
  add(box(3.3, 4.1, 0.3), mat("#2b6f8f"), 0, 0, 0, notes);
  add(box(2.9, 3.7, 0.1), white, 0.08, 0, 0.18, notes);
  const lines = [1.25, 0.6, -0.05, -0.7, -1.35].map((y, i) => {
    const line = add(box(1.6 - (i % 2) * 0.3, 0.16, 0.06), mat("#9fb0ae"), 0.45, y, 0.25, notes);
    const tick = new THREE.Group();
    tick.position.set(-0.85, y, 0.27);
    add(box(0.12, 0.26, 0.08), green, -0.11, -0.02, 0, tick).rotation.z = 0.75;
    add(box(0.12, 0.48, 0.08), green, 0.1, 0.05, 0, tick).rotation.z = -0.65;
    notes.add(tick);
    return { line, tick, i };
  });

  // Forecasting: a skyline that behaves like a chart
  const bars = Array.from({ length: 8 }, (_, i) => {
    const m = add(box(0.85, 1, 0.85).translate(0, 0.5, 0), wall(i % 2 ? "#7fd1c4" : "#f6f3ea"), -4.6 + i * 1.2, 0, -4.6 + Math.abs(i - 3.5) * 0.22, landmark.get("numin")!);
    return m;
  });

  // Home: a small control tower
  const home = landmark.get("contact")!;
  add(new THREE.CylinderGeometry(0.55, 0.75, 3.6, 14), white, 4.1, 1.8, -2.4, home);
  add(new THREE.CylinderGeometry(1.25, 0.9, 0.9, 10), black, 4.1, 4, -2.4, home);
  add(new THREE.CylinderGeometry(1.35, 1.35, 0.2, 10), yellow, 4.1, 4.55, -2.4, home);
  const beaconMat = new THREE.MeshStandardNodeMaterial({ color: "#ff5a3c" });
  beaconMat.emissiveNode = color("#ff4422").mul(smoothstep(0.3, 1, sin(time.mul(3)))).mul(3);
  add(new THREE.SphereGeometry(0.2, 12, 10), beaconMat, 4.1, 4.9, -2.4, home);

  // Benchmarks: the ring course
  const ringMeshes = rings.map((r) => {
    const m = new THREE.MeshStandardNodeMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.25, roughness: 0.4 });
    const mesh = add(new THREE.TorusGeometry(2.7, 0.2, 12, 48), m, r.x, CRUISE + 0.2, r.z);
    mesh.rotation.set(-0.5, r.turn, 0, "YXZ"); // tipped back so the opening faces the camera
    return { mesh, m, passed: false, pop: 0 };
  });

  // ---- clouds --------------------------------------------------------------
  const cloudMat = new THREE.MeshStandardNodeMaterial({ color: "#ffffff", roughness: 1, transparent: true, opacity: 0.9 });
  const clouds = [[34, 25, -70], [58, 31, -85], [-66, 20, -88], [8, 18, -92]].map(([x, y, z]) => {
    const g = new THREE.Group();
    for (let i = 0; i < 5; i++) add(new THREE.IcosahedronGeometry(2.4 + rand() * 2, 2), cloudMat, i * 3 - 6, rand() * 1.5, rand() * 2, g).castShadow = false;
    g.position.set(x, y, z);
    g.scale.y = 0.6;
    scene.add(g);
    return g;
  });

  // ---- the danfo helicopter --------------------------------------------------
  const heli = new THREE.Group();
  const hull = new THREE.Group();
  heli.add(hull);
  scene.add(heli);
  const livery = new THREE.MeshStandardNodeMaterial({ roughness: 0.35, metalness: 0.05 });
  const band = (y: number) => step(abs(positionLocal.y.sub(y)), 0.055);
  livery.colorNode = mix(color("#f7b500"), color("#15181a"), band(0.02).add(band(-0.2)));
  add(new THREE.SphereGeometry(1, 40, 28).scale(0.82, 0.86, 1.35), livery, 0, 0, 0, hull);
  const glass = new THREE.MeshStandardNodeMaterial({ color: "#1c3a47", roughness: 0.08, metalness: 0.4 });
  add(new THREE.SphereGeometry(1, 32, 24).scale(0.74, 0.62, 0.95), glass, 0, 0.27, 0.52, hull);
  add(new THREE.CylinderGeometry(0.13, 0.32, 2.5, 14).rotateX(-Math.PI / 2), yellow, 0, 0.2, -2.1, hull);
  add(box(0.09, 0.95, 0.5), black, 0, 0.55, -3.25, hull).rotation.x = -0.35;
  add(box(1.05, 0.07, 0.32), yellow, 0, 0.25, -2.9, hull);
  add(new THREE.CylinderGeometry(0.1, 0.14, 0.5, 10), black, 0, 1, -0.05, hull);
  for (const s of [-1, 1]) {
    add(new THREE.CapsuleGeometry(0.06, 2.1, 4, 8).rotateX(Math.PI / 2), black, s * 0.68, -1.12, 0.1, hull);
    for (const z of [-0.5, 0.65]) add(new THREE.CylinderGeometry(0.045, 0.045, 0.62, 6), black, s * 0.56, -0.86, z, hull).rotation.z = s * 0.4;
  }
  const rotor = new THREE.Group();
  rotor.position.set(0, 1.28, -0.05);
  hull.add(rotor);
  for (let i = 0; i < 2; i++) add(box(0.17, 0.035, 5), black, 0, 0, 0, rotor).rotation.y = (i * Math.PI) / 2;
  const blurMat = new THREE.MeshBasicNodeMaterial({ color: "#ffffff", transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide });
  add(new THREE.CircleGeometry(2.5, 48).rotateX(-Math.PI / 2), blurMat, 0, 0.03, 0, rotor).castShadow = false;
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.13, 0.6, -3.3);
  hull.add(tailRotor);
  for (let i = 0; i < 2; i++) add(box(0.03, 1.05, 0.09), white, 0, 0, 0, tailRotor).rotation.x = (i * Math.PI) / 2;

  // Rotor wash on whatever is below
  const wash = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  const fromCentre = length(uv().sub(0.5)).mul(2);
  wash.colorNode = color("#ffffff");
  wash.opacityNode = smoothstep(0.55, 1, sin(fromCentre.mul(26).sub(time.mul(9)))).mul(smoothstep(float(1), float(0.25), fromCentre)).mul(0.3);
  const washMesh = add(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), wash, 0, 0.06, 0);
  washMesh.castShadow = washMesh.receiveShadow = false;

  // ---- state ---------------------------------------------------------------
  const pos = new THREE.Vector3(0, CRUISE, 0);
  const vel = new THREE.Vector3();
  const input = new THREE.Vector2();
  const keys = new Set<string>();
  let yaw = -0.75;
  let flying = false;
  let target: (typeof pads)[number] | null = null;
  let landedOn: PadId | null = null;
  let idle = 0;
  let mustLeave = false; // stay up after taking off until the pad is behind us
  let phase = palettes[opts.phase];
  let still = opts.reducedMotion;
  let visible = true;
  let running = false;
  let ready = false;
  let last = 0;
  let clock = 0;
  let blend = 0; // 0 = hero framing, 1 = flight camera
  let lift = 0; // slides the view down so the landing card doesn't cover the helicopter
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  const c1 = new THREE.Color();
  const v = new THREE.Vector3();

  const wanted: Record<string, [number, number]> = {
    ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
    ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  };
  const onKey = (e: KeyboardEvent) => {
    if (!flying || !(e.code in wanted) || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    if (e.type === "keydown") keys.add(e.code);
    else keys.delete(e.code);
  };
  const clearKeys = () => keys.clear();
  addEventListener("keydown", onKey);
  addEventListener("keyup", onKey);
  addEventListener("blur", clearKeys);

  function fly(dt: number) {
    let ix = input.x;
    let iz = input.y;
    for (const k of keys) { ix += wanted[k][0]; iz += wanted[k][1]; }
    const size = Math.hypot(ix, iz);
    if (size > 1) { ix /= size; iz /= size; }
    const steering = flying && size > 0.12;
    if (steering) {
      target = null;
      idle = 0;
      if (landedOn) { landedOn = null; mustLeave = true; events.onTakeoff(); }
    } else idle += dt;

    if (target) {
      const dx = target.x - pos.x;
      const dz = target.z - pos.z;
      const d = Math.hypot(dx, dz);
      const speed = Math.min(1, d / 9);
      ix = d > 0.05 ? (dx / d) * speed : 0;
      iz = d > 0.05 ? (dz / d) * speed : 0;
    }
    const pull = 1 - Math.exp(-dt * 2.6);
    const moving = steering || target;
    vel.x += ((moving ? ix * 17 : 0) - vel.x) * pull;
    vel.z += ((moving ? iz * 17 : 0) - vel.z) * pull;

    // Settle onto a pad when the visitor lets go above it
    const near = flying ? pads.find((p) => Math.hypot(p.x - pos.x, p.z - pos.z) < 3.6) : undefined;
    if (!near) mustLeave = false;
    const landing = near && !steering && !mustLeave && (target ? target === near && Math.hypot(near.x - pos.x, near.z - pos.z) < 1.2 : idle > 0.35);
    if (landing) {
      const settle = 1 - Math.exp(-dt * 3);
      pos.x += (near.x - pos.x) * settle;
      pos.z += (near.z - pos.z) * settle;
      vel.multiplyScalar(1 - settle);
    }
    const bob = still ? 0 : Math.sin(clock * 1.7) * 0.16;
    const height = landing || landedOn ? LANDED + 0.25 : CRUISE + bob;
    pos.y += (height - pos.y) * (1 - Math.exp(-dt * (landing ? 2.4 : 2.8)));
    if (landing && !landedOn && pos.y < LANDED + 0.6) {
      landedOn = near.id;
      target = null;
      events.onLand(near.id);
    }
    pos.x = THREE.MathUtils.clamp(pos.x + vel.x * dt, -BOUNDS.x, BOUNDS.x);
    pos.z = THREE.MathUtils.clamp(pos.z + vel.z * dt, BOUNDS.zMin, BOUNDS.zMax);

    const pace = Math.hypot(vel.x, vel.z);
    if (pace > 1.2) {
      const turn = Math.atan2(vel.x, vel.z) - yaw;
      yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 5));
    }
    heli.position.copy(pos);
    heli.rotation.y = yaw;
    const sideways = ix * Math.cos(yaw) - iz * Math.sin(yaw);
    const ease = 1 - Math.exp(-dt * 5);
    hull.rotation.x += (pace * 0.018 - hull.rotation.x) * ease;
    hull.rotation.z += ((moving ? -sideways * 0.35 : 0) - hull.rotation.z) * ease;

    if (flying) ringMeshes.forEach((r, i) => {
      if (r.passed || Math.hypot(pos.x - rings[i].x, pos.z - rings[i].z) > 1.9 || pos.y < CRUISE - 1.8) return;
      r.passed = true;
      r.pop = 1;
      r.m.color.set("#2fbf71");
      r.m.emissive.set("#2fbf71");
      r.m.emissiveIntensity = 0.7;
      events.onRing(ringMeshes.filter((x) => x.passed).length);
    });
  }

  function animate(dt: number) {
    rotor.rotation.y += dt * (still ? 0 : 24);
    tailRotor.rotation.x += dt * (still ? 0 : 30);
    const overLand = pads.some((p) => Math.hypot(p.x - pos.x, p.z - pos.z) < 7.5);
    washMesh.position.set(pos.x, overLand ? GROUND + 0.45 : 0.06, pos.z);
    washMesh.visible = !still;
    if (!still) {
      for (const b of buses) {
        b.t = (b.t + b.speed * dt * b.lane + 1) % 1;
        along(b.t, b.lane);
        b.g.position.copy(dummy.position);
        b.g.rotation.y = dummy.rotation.y + (b.lane < 0 ? Math.PI : 0);
      }
      boats.forEach((b, i) => { b.position.y = Math.sin(clock * 1.1 + i) * 0.07; b.rotation.z = Math.sin(clock * 0.9 + i * 2) * 0.06; });
      clouds.forEach((g, i) => { g.position.x += dt * (0.25 + i * 0.06); if (g.position.x > 110) g.position.x = -110; });
      controller.position.y = 2.5 + Math.sin(clock * 1.3) * 0.18;
    }
    const t = still ? 2 : clock;
    items.forEach((m, i) => { m.position.y = 1.9 + Math.max(0, Math.sin(t * 2.2 - i * 0.8)) * 0.45; });
    bars.forEach((b, i) => { b.scale.y = 2.6 + i * 0.36 + Math.sin(t * 0.9 + i * 1.1) * 0.75; });
    lines.forEach(({ tick, i }) => { tick.scale.setScalar(THREE.MathUtils.smoothstep((t * 0.9) % 8, i, i + 0.35) || 0.001); });
    ringMeshes.forEach((r) => { r.pop = Math.max(0, r.pop - dt * 1.8); r.mesh.scale.setScalar(1 + Math.sin(r.pop * Math.PI) * 0.35); });

    const k = 1 - Math.exp(-dt * 2.2);
    u.zenith.value.lerp(c1.set(phase.zenith), k);
    u.horizon.value.lerp(c1.set(phase.horizon), k);
    u.deep.value.lerp(c1.set(phase.deep), k);
    u.shallow.value.lerp(c1.set(phase.shallow), k);
    u.night.value += (phase.night - u.night.value) * k;
    sun.color.lerp(c1.set(phase.sun), k);
    sun.intensity += (phase.sunPower - sun.intensity) * k;
    hemi.intensity += (phase.sky - hemi.intensity) * k;
    fog.color.copy(u.horizon.value);
    // Move the shadow camera in steps so shadow edges don't shimmer
    const sx = Math.round(pos.x / 4) * 4;
    const sz = Math.round(pos.z / 4) * 4;
    sun.position.set(sx - 24, 40, sz + 20);
    sun.target.position.set(sx, 0, sz - 6);
  }

  function frame(dt: number) {
    const { clientWidth: w, clientHeight: h } = host;
    const portrait = w / h < 0.95;
    blend += ((flying ? 1 : 0) - blend) * (still ? 1 : 1 - Math.exp(-dt * 2.4));
    const e = blend;
    // Hero: low camera and open sky for the headline. Flight: high and behind.
    if (portrait) { v.set(0, 7.6, 25); camPos.copy(pos).setY(0).add(v); camLook.set(pos.x, 13.4, pos.z); }
    else { v.set(-5.6, 8.1, 16.5); camPos.copy(pos).setY(0).add(v); camLook.set(pos.x - 5.6, 10.3, pos.z); }
    lift += ((landedOn ? (portrait ? 9 : 2.5) : 0) - lift) * (still ? 1 : 1 - Math.exp(-dt * 3));
    const high = portrait ? 30 : 24;
    const back = portrait ? 27 : 24;
    v.set(pos.x, 3 + pos.y * 0.25 + high, pos.z + back + lift);
    camera.position.lerpVectors(camPos, v, e);
    v.set(pos.x, 3 + pos.y * 0.25, pos.z - 1 + lift);
    camLook.lerp(v, e);
    camera.lookAt(camLook);
  }

  function placeLabels() {
    for (const p of pads) {
      const el = labels.get(p.id);
      if (!el) continue;
      v.set(p.x, GROUND + 1, p.z + 3.9).project(camera);
      const show = flying && blend > 0.8 && landedOn !== p.id && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      el.style.opacity = show ? "1" : "0";
      if (show) el.style.transform = `translate(-50%, 0) translate(${((v.x + 1) / 2) * host.clientWidth}px, ${((1 - v.y) / 2) * host.clientHeight}px)`;
    }
  }

  function tick(now: number) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    clock += dt;
    fly(dt);
    animate(dt);
    frame(dt);
    placeLabels();
    renderer.render(scene, camera);
    if (!ready) { ready = true; events.onReady(); }
    // With reduced motion the hero is a still picture until the visitor flies.
    if (still && !flying && clock > 1) stop();
  }
  function start() {
    if (running) return;
    running = true;
    last = performance.now();
    renderer.setAnimationLoop(tick);
  }
  function stop() {
    running = false;
    renderer.setAnimationLoop(null);
  }
  function sync() {
    if (visible && !document.hidden) start();
    else stop();
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    clock = Math.min(clock, still ? 0 : clock);
    sync();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
  io.observe(host);
  document.addEventListener("visibilitychange", sync);

  // Place buses once, so they are on the bridge even when motion is reduced
  for (const b of buses) { along(b.t, b.lane); b.g.position.copy(dummy.position); b.g.rotation.y = dummy.rotation.y; }
  resize();

  return {
    setFlying(on) {
      flying = on;
      keys.clear();
      input.set(0, 0);
      target = null;
      landedOn = null;
      mustLeave = true;
      if (!on) { pos.set(0, CRUISE, 0); vel.set(0, 0, 0); yaw = -0.75; clock = still ? 0 : clock; }
      sync();
    },
    setPhase(next) { phase = palettes[next]; if (still) clock = 0; sync(); },
    goTo(id) {
      const next = pads.find((p) => p.id === id)!;
      if (landedOn === id) return;
      if (landedOn) { landedOn = null; events.onTakeoff(); }
      mustLeave = false;
      target = next;
    },
    steer(x, z) { input.set(x, z); },
    position() { return { x: pos.x, y: pos.y, z: pos.z }; },
    resetRings() {
      for (const r of ringMeshes) {
        r.passed = false;
        r.m.color.set("#ffffff");
        r.m.emissive.set("#ffffff");
        r.m.emissiveIntensity = 0.25;
      }
    },
    dispose() {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      removeEventListener("keydown", onKey);
      removeEventListener("keyup", onKey);
      removeEventListener("blur", clearKeys);
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      });
      padMark.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
