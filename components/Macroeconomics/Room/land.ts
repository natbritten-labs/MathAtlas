import * as THREE from 'three';
import { screenFiller, smooth } from '@/components/shared/room/stage';
import { seeded } from '@/lib/macroeconomics/ponds';
import { BLEND, depthIn, waters, type Plan } from './garden';
import { BED_FRAGMENT, GROUND_FRAGMENT, LAND_FRAGMENT, PLAN_VERTEX, STONE_FRAGMENT, STONE_VERTEX } from './shaders';

/** What a raised thing in the garden is made of; the shaders know these numbers */
const GRANITE = 3;
const LANTERN = 5;
const SHRUB = 6;

interface Thing { x: number; y: number; long: number; wide: number; turn: number; high: number; own: number; kind: number }

/** Stones along the shores, a few great ones, clipped shrubs, stepping stones and the lantern */
function furnish(plan: Plan, half: number): Thing[] {
  const random = seeded(plan.tall ? 12 : 4);
  const things: Thing[] = [];
  const all = waters(plan);
  const free = (x: number, y: number, r: number, gap = 0.8) => things.every((o) => Math.hypot(o.x - x, o.y - y) > gap * (r + (o.long + o.wide) / 2));
  const { bridge, lantern, gate } = plan;
  things.push({ x: lantern[0], y: lantern[1], long: 0.070, wide: 0.070, turn: 0.4, high: 0.145, own: 0.5, kind: LANTERN });
  /** Put a stone on the shore nearest to a random place */
  const shoreStone = (r: number, away: number) => {
    let x = (random() * 2 - 1) * (half + 0.05);
    let y = plan.low - 0.05 + random() * (plan.high - plan.low + 0.45);
    for (let i = 0; i < 6; i++) {
      const d = depthIn(all, x, y);
      const e = 0.003;
      const [nx, ny] = [(depthIn(all, x + e, y) - d) / e, (depthIn(all, x, y + e) - d) / e];
      const long = Math.hypot(nx, ny) + 1e-4;
      x -= (nx / long) * (d - away);
      y -= (ny / long) * (d - away);
    }
    if (Math.abs(depthIn(all, x, y) - away) > 0.006 || y < plan.low + r * 0.8 || Math.abs(x) > half + 0.05) return;
    if (Math.hypot(x - bridge.at[0], y - bridge.at[1]) < bridge.wide + r * 0.6 || Math.hypot(x - gate.at[0], y - gate.at[1]) < gate.half + r + 0.02) return;
    if (!free(x, y, r)) return;
    const e = 0.004;
    const along = Math.atan2(depthIn(all, x, y + e) - depthIn(all, x, y - e), depthIn(all, x + e, y) - depthIn(all, x - e, y)) + Math.PI / 2;
    things.push({ x, y, long: r * (1.1 + 0.45 * random()), wide: r * (0.78 + 0.2 * random()), turn: along + (random() - 0.5) * 0.7, high: r * (0.55 + 0.5 * random()), own: random(), kind: GRANITE });
  };
  for (let i = 0; i < 260; i++) shoreStone(0.050 + 0.028 * random(), 0.034);
  // Not every stretch of the shore has stones: some of it is moss down to the water
  things.splice(0, things.length, ...things.filter((t) => t.kind !== GRANITE || random() < 0.42));
  for (let i = 0; i < 900; i++) shoreStone(0.024 + 0.020 * random(), 0.018);
  for (let i = 0; i < 1500; i++) shoreStone(0.011 + 0.010 * random(), 0.007);
  const shrubs: [number, number, number][] = plan.tall
    ? [[0.51, 0.10, 0.065], [0.505, -0.005, 0.045], [-0.87, 0.10, 0.10], [-0.92, -0.42, 0.07], [0.93, -0.40, 0.08], [0.95, 0.22, 0.10], [-0.92, -1.17, 0.09], [0.24, -0.475, 0.04]]
    : [[-0.33, -0.30, 0.085], [-0.235, -0.245, 0.055], [-0.41, -0.335, 0.055], [0.52, -0.255, 0.065], [0.37, -0.335, 0.045], [0.335, 0.225, 0.075], [0.425, 0.17, 0.048], [-0.40, 0.315, 0.07], [-1.55, 0.24, 0.10], [1.56, 0.17, 0.08], [-0.50, -0.625, 0.050], [0.62, -0.60, 0.060], [0.70, -0.565, 0.040]];
  for (const [x, y, r] of shrubs) things.push({ x, y, long: r * 1.12, wide: r, turn: random() * 3, high: r * 0.72, own: random(), kind: SHRUB });
  // Stepping stones on either side of the bridge
  const steps: [number, number][] = plan.tall ? [[0.43, -0.075], [0.905, -0.03]] : [[0.045, -0.345], [0.058, -0.66]];
  for (const [x, y] of steps) things.push({ x, y, long: 0.036, wide: 0.030, turn: random() * 3, high: 0.012, own: 0.55 + 0.3 * random(), kind: GRANITE });
  // One standing group in the gravel
  const group: [number, number, number][] = plan.tall ? [[0.52, 0.045, 0.045]] : [[-0.245, 0.375, 0.055], [-0.165, 0.395, 0.034], [0.60, 0.33, 0.045]];
  for (const [x, y, r] of group) things.push({ x, y, long: r * 1.3, wide: r, turn: random() * 3, high: r * 1.2, own: random(), kind: GRANITE });
  return things;
}

const instanced = (rows: number[][], split: [string, number][]) => {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  let at = 0;
  for (const [name, n] of split) {
    g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(rows.flatMap((r) => r.slice(at, at + n))), n));
    at += n;
  }
  g.instanceCount = rows.length;
  return g;
};

/** Paint the garden once, as large as the screen needs: the ground in the sun, and the bottom of the ponds */
export function paintGarden(renderer: THREE.WebGLRenderer, plan: Plan, area: THREE.Vector4, wood: number, wide: number) {
  const target = (w: number, half: boolean, mips: boolean) => {
    const t = new THREE.WebGLRenderTarget(w, Math.round((w * area.w) / area.z), {
      type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, colorSpace: half ? THREE.NoColorSpace : THREE.SRGBColorSpace,
      generateMipmaps: mips, minFilter: mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, depthBuffer: half,
    });
    t.texture.anisotropy = 4;
    return t;
  };
  const land = target(wide, true, true);
  const ground = target(wide, true, true);
  const bed = target(Math.round(wide * 0.75), true, true);
  const shapes = waters(plan);
  const uniforms = {
    uArea: { value: area }, uWood: { value: wood },
    uShape: { value: shapes.map((s) => new THREE.Vector4(...s.a, ...s.b)) }, uThick: { value: shapes.map((s) => new THREE.Vector2(s.ra, s.rb)) },
    uBridge: { value: new THREE.Vector4(...plan.bridge.at, plan.bridge.long, plan.bridge.wide) }, uBridgeTurn: { value: plan.bridge.turn },
    uLand: { value: land.texture }, uTexel: { value: new THREE.Vector2(1 / land.width, 1 / land.height) },
  };
  const defines = { SHAPES: shapes.length, BLEND: BLEND.toFixed(4) };
  const camera = new THREE.Camera();
  const paint = (scene: THREE.Scene, to: THREE.WebGLRenderTarget) => {
    renderer.setRenderTarget(to);
    renderer.clear();
    renderer.render(scene, camera);
  };
  const plain = (fragmentShader: string, depth = false) => {
    const scene = new THREE.Scene();
    const mesh = screenFiller(new THREE.ShaderMaterial({ vertexShader: PLAN_VERTEX, fragmentShader, uniforms, defines, depthTest: depth, depthWrite: depth }));
    scene.add(mesh);
    return scene;
  };
  const heights = plain(LAND_FRAGMENT, true);
  const things = furnish(plan, area.z / 2).map((t) => [t.x, t.y, t.long, t.wide, t.turn, t.high, t.own, t.kind]);
  const stones = new THREE.Mesh(instanced(things, [['aSeat', 4], ['aSort', 4]]), new THREE.ShaderMaterial({ vertexShader: STONE_VERTEX, fragmentShader: STONE_FRAGMENT, uniforms }));
  stones.frustumCulled = false;
  stones.renderOrder = 1;
  heights.add(stones);
  const scenes = [heights, plain(GROUND_FRAGMENT), plain(BED_FRAGMENT)];
  [land, ground, bed].forEach((t, i) => paint(scenes[i], t));
  renderer.setRenderTarget(null);
  for (const s of scenes) s.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  land.dispose();
  return { ground: ground.texture, bed: bed.texture, grain: new THREE.Vector2(bed.width, bed.height), dispose() { ground.dispose(); bed.dispose(); } };
}

/** Soft noise that repeats, for clouds in the water and the shade of the trees */
export function cloudTexture(): THREE.DataTexture {
  const n = 256;
  const random = seeded(3);
  const data = new Uint8Array(n * n * 4);
  const sums = [new Float32Array(n * n), new Float32Array(n * n)];
  for (const [c, sum] of sums.entries()) {
    for (let cells = 4 * (c + 1), a = 0.5; cells <= 64; cells *= 2, a *= 0.5) {
      const grid = Float32Array.from({ length: cells * cells }, () => random());
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const [u, v] = [(x / n) * cells, (y / n) * cells];
        const [i, j] = [Math.floor(u), Math.floor(v)];
        const [f, g] = [u - i, v - j].map((t) => t * t * (3 - 2 * t));
        const at = (p: number, q: number) => grid[(q % cells) * cells + (p % cells)];
        sum[y * n + x] += a * ((at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g);
      }
    }
  }
  for (let i = 0; i < n * n; i++) { data[i * 4] = 255 * sums[0][i]; data[i * 4 + 1] = 255 * sums[1][i]; data[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** The maple over the top of the garden: dark leaves in the shade, and a red branch reaching into the sun */
export function growMaple(plan: Plan, half: number, top: number, few: boolean) {
  const random = seeded(plan.tall ? 21 : 8);
  const leaves: number[][] = [];
  const twigs: number[] = [];
  const edges: number[] = [];
  const size = plan.tall ? 0.047 : 0.036;
  // The red leaves stop short of the fish
  const reach = (x: number) => (plan.tall ? -9 : 0.40 - 0.34 * smooth((x - 0.95) / 0.75) + 0.14 * random());
  const branch = (x: number, y: number, turn: number, long: number, thick: number, red: boolean, order: number) => {
    const steps = Math.max(3, Math.round(long / 0.035));
    let [px, py] = [x, y];
    for (let i = 0; i < steps; i++) {
      turn += (random() - 0.5) * 0.34;
      const [nx, ny] = [px + (Math.cos(turn) * long) / steps, py + (Math.sin(turn) * long) / steps];
      const [ta, tb] = [thick * (1 - (0.75 * i) / steps), thick * (1 - (0.75 * (i + 1)) / steps)];
      const [ex, ey] = [-Math.sin(turn), Math.cos(turn)];
      const light = red ? 1 : 0.3;
      for (const [cx, cy, s, t] of [[px, py, -1, ta], [px, py, 1, ta], [nx, ny, 1, tb], [px, py, -1, ta], [nx, ny, 1, tb], [nx, ny, -1, tb]]) {
        twigs.push(cx + ex * s * t, cy + ey * s * t, 0);
        edges.push(s * (ey > 0 ? 1 : -1), light);
      }
      [px, py] = [nx, ny];
      if (red && py < reach(px)) break;
      if (order > 0 && i > 0 && random() < 0.80) branch(px, py, turn + (random() < 0.5 ? -1 : 1) * (0.45 + 0.5 * random()), long * (0.34 + 0.22 * random()), tb * 0.55, red, order - 1);
      if (order < 2) {
        const many = few ? 1 : 2;
        for (let k = 0; k < many; k++) {
          const s = size * (0.62 + 0.55 * random());
          const depth = random();
          const [ox, oy] = [(random() - 0.5) * 0.055, (random() - 0.5) * 0.055];
          leaves.push([px + ox, py + oy, turn - Math.PI / 2 + (random() - 0.5) * 1.9, s, red ? random() ** 1.5 : -1, (red ? 0.13 + 0.95 * depth ** 1.6 : 0.45 + 0.75 * depth), random(), 0.93 + 0.07 * depth]);
        }
      }
    }
  };
  // Along the whole top in the shade
  const across = plan.tall ? 9 : 17;
  for (let i = 0; i < across; i++) {
    const x = -half * 1.02 + ((i + random()) / across) * half * 2.04;
    branch(x, top + 0.10, -Math.PI / 2 + (random() - 0.5) * 1.5, (plan.tall ? 0.40 : 0.34) + 0.12 * random(), 0.007, false, 2);
  }
  // The red branch leans in from the right
  if (plan.tall) {
    branch(half + 0.08, top - 0.32, 3.55, 0.50, 0.013, true, 2);
    branch(half + 0.06, top - 0.10, 3.45, 0.55, 0.011, true, 2);
  } else {
    branch(half + 0.06, 0.72, 3.46, 0.62, 0.014, true, 2);
    branch(half + 0.05, 0.92, 3.40, 0.80, 0.013, true, 2);
    branch(half + 0.08, 0.50, 3.62, 0.26, 0.009, true, 1);
  }
  leaves.sort((a, b) => a[7] - b[7]);
  const wood = new THREE.BufferGeometry();
  wood.setAttribute('position', new THREE.Float32BufferAttribute(twigs, 3));
  wood.setAttribute('aEdge', new THREE.Float32BufferAttribute(edges, 2));
  return { leaves: instanced(leaves, [['aSpot', 4], ['aTone', 4]]), wood };
}

/** Leaves that have come down: on moss and gravel for good, on the water adrift, and a few still in the air */
export function fallenLeaves(plan: Plan, half: number) {
  const random = seeded(17);
  const all = waters(plan);
  const rows: number[][] = [];
  const size = plan.tall ? 0.020 : 0.0165;
  const tone = () => [random(), 0.45 + 0.5 * random(), random()];
  const spot = () => {
    // Most lie near the tree
    const x = half - (half * 2) * random() ** 1.5;
    return [x, plan.low + 0.02 + random() * (plan.high - plan.low)];
  };
  const still = plan.tall ? 46 : 105;
  while (rows.length < still) {
    const [x, y] = spot();
    if (depthIn(all, x, y) > 0.012 && plan.names.every(([a, b]) => Math.abs(a - x) > 0.26 || Math.abs(b - y) > 0.13)) rows.push([x, y, random() * 6.3, size * (0.55 + 0.7 * random()), ...tone(), 0]);
  }
  const afloat = plan.tall ? 14 : 26;
  while (rows.length < still + afloat) {
    const [x, y] = spot();
    if (depthIn(all, x, y) < -0.03) rows.push([x, y, random() * 6.3, size * (0.8 + 0.5 * random()), ...tone(), 0.012]);
  }
  const falling = 9;
  for (let i = 0; i < falling; i++) rows.push([0, 0, random() * 6.3, 0, ...tone(), 0.5]);
  const geometry = instanced(rows, [['aSpot', 4], ['aTone', 4]]);
  const seat = geometry.getAttribute('aSpot') as THREE.InstancedBufferAttribute;
  const mood = geometry.getAttribute('aTone') as THREE.InstancedBufferAttribute;
  const full = rows.map((r) => r[3] || size);
  const life = rows.map((_, i) => (i < still + afloat ? 1e3 : -6 * random() - (i - still - afloat) * 1.7));
  return {
    geometry,
    /** Drift, fall, and touch the water: `splash` is told where */
    step(dt: number, clock: number, splash: (x: number, y: number) => void) {
      for (let i = still; i < rows.length; i++) {
        let [x, y] = [seat.getX(i), seat.getY(i)];
        const own = rows[i][6];
        if (i >= still + afloat && life[i] < 6) {
          const before = life[i];
          life[i] += dt;
          if (life[i] < 0) continue;
          if (before <= 0) { x = half * (1 - 0.95 * random()); y = plan.high - random() * 0.35 * (plan.high - plan.low); seat.setW(i, full[i]); }
          const t = life[i] / 6;
          x += (-0.030 + 0.045 * Math.sin(clock * 1.7 + own * 9)) * dt;
          y += (-0.045 + 0.02 * Math.cos(clock * 1.3 + own * 20)) * dt;
          mood.setW(i, 0.85 * (1 - t) + 0.012 * t);
          if (life[i] >= 6) {
            const wet = depthIn(all, x, y) < -0.02;
            if (wet) splash(x, y);
            mood.setW(i, wet ? 0.012 : 0);
          }
        } else {
          if (i >= still + afloat) { life[i] += dt; if (life[i] > 26) { life[i] = -4 * random(); seat.setW(i, 0); continue; } if (mood.getW(i) === 0) continue; if (life[i] > 24) seat.setW(i, (full[i] * (26 - life[i])) / 2); }
          const go = Math.sin(clock * 0.05 + own * 30) * 3;
          const [nx, ny] = [x + Math.cos(go) * 0.006 * dt, y + Math.sin(go) * 0.006 * dt];
          if (depthIn(all, nx, ny) < -0.022) { x = nx; y = ny; }
          seat.setZ(i, seat.getZ(i) + 0.05 * dt * Math.sin(own * 50));
        }
        seat.setXY(i, x, y);
      }
      seat.needsUpdate = mood.needsUpdate = true;
    },
  };
}
