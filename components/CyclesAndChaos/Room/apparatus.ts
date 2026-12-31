import * as THREE from 'three';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { machineFlows, opening, RESERVE, type MachineSettings, type MachineState, type Valve } from '@/lib/cycles-and-chaos/phillips-room';
import {
  bent, brasswork, depth, GRAVITY, NIB_ANGLE, pen, plinth, pulley, PULLEY_SIZE, pulleysAt, RULER, rulerZ, tube, UNIT, wheel, YEAR,
  type Layout, type TankId, type TankSpec,
} from './machine';
import {
  CAUSTICS, FIZZ_FRAGMENT, FIZZ_VERTEX, NOISE, PIPE_FRAGMENT, PIPE_VERTEX, PLACE_VERTEX, SHEET_FRAGMENT, SHEET_VERTEX, STREAM_FRAGMENT, STREAM_VERTEX, TANK_FRAGMENT,
} from './shaders';

/** The lesson's four colours of water: how much of red, green and blue each takes out, and the light in it */
export const WATERS = {
  income: { dye: [4.8, 1.55, 0.42], lamp: [0.02, 0.45, 0.95], ink: '#1267b8', tag: '#8fd6ff' },
  saving: { dye: [4.8, 0.62, 2.9], lamp: [0.01, 0.62, 0.26], ink: '#0c7a4f', tag: '#7fe6b8' },
  taxes: { dye: [1.7, 4.0, 0.55], lamp: [0.36, 0.14, 1.0], ink: '#5b3cc4', tag: '#c5b2ff' },
  imports: { dye: [0.4, 2.7, 6.0], lamp: [1.05, 0.30, 0.02], ink: '#b4560e', tag: '#ffbe85' },
} as const;
export type Water = keyof typeof WATERS;
const HOLDS: Record<TankId, Water> = { income: 'income', bank: 'saving', treasury: 'taxes', foreign: 'imports', bowl: 'income', basin: 'income' };
export const OWN: Record<Valve, Water> = { taxes: 'taxes', saving: 'saving', imports: 'imports', investment: 'saving', government: 'taxes', exports: 'imports' };
const VALVES = Object.keys(OWN) as Valve[];
/** How fast the water leaves a nozzle */
const JET = 6;
/** Places on the paper all the way round, and the years that one turn takes */
export const MARKS = 512;
export const TURN = 18;
export const LAYER = { solid: 0, streams: 1, tanks: 2 };

const vec = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]);

export interface Shared {
  [name: string]: { value: unknown };
  uClock: { value: number };
  /** Light that the tanks throw on what they stand on: x, z, radius, strength */
  uThrow: { value: THREE.Vector4[] };
  uThrowTint: { value: THREE.Vector3[] };
}
interface Kit {
  shared: Shared;
  lamps: Record<Water, { value: THREE.Vector3 }>;
  ink: THREE.DataTexture;
  /** What is seen through a tank: the solid things, with the pipes and streams among them */
  past: { value: THREE.Texture };
  /** How many rays go through each point of the glass */
  rays: { value: number };
  /** How many bubbles belong to each stream */
  bubbles: number;
}

/** A material with marks of its own, and light added to it if `more` says so */
const worn = (material: THREE.MeshStandardMaterial, shared: Shared, marks: string, more = '') => {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt;\n${NOISE}\n${more && CAUSTICS}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${marks}`)
      .replace('#include <opaque_fragment>', `${more}\n#include <opaque_fragment>`);
  };
  // Without this, three.js would give every such material the same program
  material.customProgramCacheKey = () => marks;
  return material;
};

/** The scale behind the income tank, in the same units as the paper */
function scale(units: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 2048;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#4a3a24';
  g.fillRect(0, 0, 160, 2048);
  g.fillStyle = '#ffeec6';
  g.font = '600 92px Georgia, serif';
  g.textAlign = 'right';
  g.textBaseline = 'middle';
  for (let v = 10; v < units; v += 10) {
    const y = 2048 * (1 - v / units);
    const long = v % 50 === 0 ? 34 : 22;
    g.fillRect(0, y - (v % 50 === 0 ? 4 : 2), long, v % 50 === 0 ? 8 : 4);
    if (v % 50 === 0) g.fillText(String(v), 154, y + 4);
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** One machine, built to a layout: its brass, wood, paper, glass and water, and the way they follow the model */
export function createApparatus(layout: Layout, { shared, lamps, ink, past, rays, bubbles }: Kit) {
  const { tanks: TANKS, nozzles: NOZZLES, pipes: PIPES, wheels: WHEELS, drum: DRUM, rail: RAIL, float: FLOAT, zero: ZERO } = layout;
  const PULLEYS = pulleysAt(layout);
  const group = new THREE.Group();
  const brass = worn(new THREE.MeshStandardMaterial({ color: 0xc9a050, metalness: 1, roughness: 0.3 }), shared, /* glsl */ `
    float tarnish = 0.6 * noise3(vAt * 7.0) + 0.4 * noise3(vAt * 23.0);
    float scratch = noise3(vAt * vec3(140.0, 14.0, 140.0));
    roughnessFactor = clamp(roughnessFactor + 0.30 * smoothstep(0.45, 0.8, tarnish) + 0.10 * (scratch - 0.5), 0.22, 0.8);
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.62, 0.50, 0.40), smoothstep(0.42, 0.85, tarnish));
  `, 'outgoingLight = min(outgoingLight, vec3(1.7, 1.25, 0.8));');
  const wood = worn(new THREE.MeshStandardMaterial({ color: 0x2a0f07, roughness: 0.3, metalness: 0 }), shared, /* glsl */ `
    float rings = noise3(vec3(vAt.x * 1.1, vAt.y * 9.0, vAt.z * 9.0 + 1.5 * noise3(vAt * 1.3)));
    float fine = noise3(vec3(vAt.x * 5.0, vAt.y * 90.0, vAt.z * 90.0));
    diffuseColor.rgb *= 0.35 + 1.1 * smoothstep(0.2, 0.8, rings) * (0.7 + 0.5 * fine);
    roughnessFactor += 0.16 * fine;
  `, 'outgoingLight += thrown(vAt.xz, 0.45) * step(0.29, vAt.y) * 0.8;');
  const solid = (geometry: THREE.BufferGeometry, material: THREE.Material, shadow = true) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  solid(brasswork(layout), brass);
  solid(plinth(layout), wood);
  const income = TANKS.income;
  const reach = Math.floor((income.height - income.base - 0.03) / depth(income, 1));
  const marks = scale(reach);
  solid(new THREE.PlaneGeometry(RULER.width, depth(income, reach)).translate(RULER.x, ZERO + depth(income, reach) / 2, rulerZ(layout)),
    new THREE.MeshStandardMaterial({ map: marks, roughness: 0.4, side: THREE.DoubleSide }), false);

  // What the tanks throw on the wood and the bench
  const inside = (['bank', 'basin', 'treasury', 'foreign'] as const).map((id, i) => {
    const { at, outer } = TANKS[id];
    shared.uThrow.value[i].set(at[0], at[2], outer, id === 'basin' ? 0.6 : 1);
    shared.uThrowTint.value[i].copy(vec(WATERS[HOLDS[id]].lamp));
    const light = new THREE.PointLight(new THREE.Color(...WATERS[HOLDS[id]].lamp), 1.5, 2.6, 2);
    light.position.set(at[0], 0.62, outer + 0.3);
    light.layers.enableAll();
    group.add(light);
    return light;
  });

  const paper = new THREE.MeshStandardMaterial({ color: 0xe9dcc0, roughness: 0.9, metalness: 0 });
  (paper as THREE.MeshStandardMaterial & { defines: object }).defines = { USE_UV: '' };
  paper.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uInk: { value: ink }, uUnit: { value: depth(TANKS.income, 1) }, uTall: { value: DRUM.height } });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */ `#include <common>
      uniform sampler2D uInk;
      uniform float uUnit, uTall;
      ${NOISE}
      vec2 mark(float i) { return texture2D(uInk, vec2((i + 0.5) / ${MARKS}.0, 0.5)).rg; }
      // Distance from here to one piece of a line, in units of length
      float piece(vec2 p, float a, float b, float wide) {
        if (a < 0.0 || b < 0.0) return 1.0;
        vec2 u = vec2(wide, (b - a) * uUnit), q = p - vec2(0.0, a * uUnit);
        return length(q - u * clamp(dot(q, u) / dot(u, u), 0.0, 1.0));
      }`)
      .replace('#include <map_fragment>', /* glsl */ `
        float high = vUv.y * uTall, cell = vUv.x * ${MARKS}.0, i0 = floor(cell);
        float wide = ${(2 * Math.PI * DRUM.radius / MARKS).toFixed(6)};
        float px = max(fwidth(high), 0.5 * fwidth(vUv.x * ${(2 * Math.PI * DRUM.radius).toFixed(4)}));
        px = min(px, 0.02);
        vec2 d = vec2(1.0);
        for (float k = -4.0; k <= 4.0; k++) {
          vec2 a = mark(i0 + k), b = mark(i0 + k + 1.0);
          vec2 q = vec2((cell - i0 - k) * wide, high);
          d = min(d, vec2(piece(q, a.x, b.x, wide), piece(q, a.y, b.y, wide)));
        }
        // Ruled lines: ten units and a quarter of a year apart, heavier every fifty and every year
        float v = high / uUnit / 10.0, t = vUv.x * ${TURN}.0 * 2.0;
        vec2 g = abs(fract(vec2(v, t) - 0.5) - 0.5) / max(fwidth(vec2(v, t)), 1e-4);
        vec2 G = abs(fract(vec2(v / 5.0, t / 2.0) - 0.5) - 0.5) / max(fwidth(vec2(v / 5.0, t / 2.0)), 1e-4);
        float rule = 0.16 * max(smoothstep(1.0, 0.0, g.x), smoothstep(1.0, 0.0, g.y)) + 0.26 * max(smoothstep(1.2, 0.0, G.x), smoothstep(1.2, 0.0, G.y));
        diffuseColor.rgb *= 0.92 + 0.12 * noise(vUv * vec2(160.0, 120.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.24, 0.16), rule);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.004, 0.10, 0.42), smoothstep(0.011 + px, 0.011 - px * 0.3, d.x));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0, 0.20, 0.08), smoothstep(0.009 + px, 0.009 - px * 0.3, d.y));`)
      // Close to the lamp the paper glows without glaring
      .replace('#include <opaque_fragment>', 'outgoingLight /= 1.0 + 0.55 * max(outgoingLight.r, 0.0);\n#include <opaque_fragment>');
  };
  const drum = new THREE.Group();
  drum.position.set(DRUM.x, ZERO, 0);
  const sheet = new THREE.Mesh(new THREE.CylinderGeometry(DRUM.radius, DRUM.radius, DRUM.height, 96, 1, true).translate(0, DRUM.height / 2, 0), paper);
  sheet.castShadow = sheet.receiveShadow = true;
  const caps = new THREE.Mesh(new THREE.LatheGeometry(([[0, 0.06], [0.1, 0.06], [0.12, 0.035], [0.36, 0.03], [0.4, 0.03], [0.436, 0.022], [0.436, -0.03], [0.42, -0.034]] as const)
    .map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 80).translate(0, DRUM.height, 0), brass);
  const foot = new THREE.Mesh(new THREE.LatheGeometry(([[0.42, 0.034], [0.436, 0.03], [0.436, -0.022], [0.4, -0.03], [0, -0.03]] as const)
    .map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 80), brass);
  caps.castShadow = true;
  drum.add(sheet, caps, foot);
  group.add(drum);

  const nib = pen(layout);
  const pens = [0, 1].map(() => solid(nib, brass));
  const spool = pulley(PULLEY_SIZE);
  const spools = PULLEYS.map((at) => { const m = solid(spool, brass); m.position.set(...at); return m; });
  const float = solid(new THREE.SphereGeometry(0.075, 32, 20).scale(1, 0.62, 1), brass, false);
  const string = new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.8 });
  const strand = () => solid(new THREE.CylinderGeometry(0.0055, 0.0055, 1, 8).translate(0, 0.5, 0), string, false);
  const cords = [strand(), strand(), strand()];
  const across = solid(new THREE.CylinderGeometry(0.0055, 0.0055, 1, 8).rotateZ(Math.PI / 2), string, false);
  across.position.set((PULLEYS[0][0] + PULLEYS[1][0]) / 2, PULLEYS[0][1] + PULLEY_SIZE, FLOAT[1]);
  across.scale.x = PULLEYS[0][0] - PULLEYS[1][0];

  const parts = wheel();
  const wheels = Object.fromEntries(VALVES.map((v) => {
    const g = new THREE.Group();
    g.position.set(...WHEELS[v]);
    const metal = new THREE.Mesh(parts.metal, brass);
    const color = new THREE.Color(...WATERS[OWN[v]].lamp);
    const disc = new THREE.Mesh(parts.disc, new THREE.MeshStandardMaterial({ color: color.clone().multiplyScalar(0.7), emissive: color, emissiveIntensity: 0.35, roughness: 0.18 }));
    metal.castShadow = true;
    g.add(metal, disc);
    group.add(g);
    return [v, g];
  })) as Record<Valve, THREE.Group>;

  // ---- glass and water
  const clear = (mesh: THREE.Mesh | THREE.Points, layer: number, order = 0) => {
    mesh.layers.set(layer);
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    group.add(mesh);
  };
  const water = (w: Water) => ({ uDye: { value: vec(WATERS[w].dye) }, uLamp: lamps[w] });
  const tanks = Object.fromEntries((Object.keys(TANKS) as TankId[]).map((id) => {
    const spec: TankSpec = TANKS[id];
    const uniforms = {
      ...shared, uBack: past, ...water(HOLDS[id]), uAt: { value: vec(spec.at) }, uSize: { value: new THREE.Vector4(spec.outer, spec.inner, spec.height, spec.base) },
      uLevel: { value: spec.base }, uRays: rays, uFar: { value: id === 'income' ? rulerZ(layout) : -spec.outer - 0.2 }, uPour: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) },
    };
    const hull = new THREE.CylinderGeometry(spec.outer / Math.cos(Math.PI / 64), spec.outer / Math.cos(Math.PI / 64), spec.height, 64).translate(0, spec.height / 2, 0);
    const mesh = new THREE.Mesh(hull, new THREE.ShaderMaterial({ vertexShader: PLACE_VERTEX, fragmentShader: TANK_FRAGMENT, uniforms }));
    mesh.position.set(...spec.at);
    clear(mesh, LAYER.tanks);
    return [id, { spec, uniforms }];
  })) as unknown as Record<TankId, { spec: TankSpec; uniforms: { uLevel: { value: number }; uPour: { value: THREE.Vector4[] } } }>;

  const pipes = PIPES.map((p) => {
    const path = bent(p.points, 0.2);
    // The arms run from the bowl to a tank, and their water turns colour at the valve
    const arm = p.flow === 'saving' || p.flow === 'taxes' || p.flow === 'imports';
    let turn = -1;
    if (arm) {
      const at = WHEELS[p.flow as Valve][0];
      turn = 0;
      for (let i = 1; i < path.length && Math.abs(path[i].x) < Math.abs(at); i++) turn += path[i].distanceTo(path[i - 1]);
    }
    const dye = p.flow === 'consumption' ? 'income' : OWN[p.flow];
    const [own, before] = [water(dye), water(arm ? 'income' : dye)];
    const uniforms = {
      ...shared, uDye: before.uDye, uLamp: before.uLamp, uDyeAfter: own.uDye, uLampAfter: own.uLamp,
      uRadius: { value: p.radius }, uRun: { value: 0 }, uRunning: { value: 1 }, uValve: { value: turn },
    };
    clear(new THREE.Mesh(tube(path, p.radius, 28), new THREE.ShaderMaterial({ vertexShader: PIPE_VERTEX, fragmentShader: PIPE_FRAGMENT, uniforms })), LAYER.streams);
    return { spec: p, uniforms };
  });

  const column = new THREE.CylinderGeometry(1, 1, 1, 28, 90, true).translate(0, 0.5, 0);
  const falls = [
    ...(Object.keys(NOZZLES) as (Valve | 'consumption')[]).map((flow) => {
      const into: TankId = flow === 'saving' ? 'bank' : flow === 'taxes' ? 'treasury' : flow === 'imports' ? 'foreign' : 'income';
      return { flow, into, from: NOZZLES[flow], dye: flow === 'consumption' ? 'income' as const : OWN[flow] };
    }),
    { flow: 'income' as const, into: 'bowl' as const, from: [0, TANKS.income.at[1] - 0.12, 0] as [number, number, number], dye: 'income' as const },
  ].map((f) => {
    const uniforms = {
      ...shared, ...water(f.dye), uFrom: { value: vec(f.from) }, uSpeed: { value: new THREE.Vector3(0, -JET, 0) }, uTime: { value: 0.1 }, uFlow: { value: 0.1 },
    };
    const mesh = new THREE.Mesh(column, new THREE.ShaderMaterial({ vertexShader: STREAM_VERTEX, fragmentShader: STREAM_FRAGMENT, uniforms }));
    clear(mesh, LAYER.streams);
    return { ...f, uniforms, mesh };
  });
  const rim = TANKS.bowl;
  const curtain = {
    ...shared, ...water('income'), uFrom: { value: new THREE.Vector3(0, rim.at[1] + rim.height, 0) }, uTime: { value: 0.3 }, uFlow: { value: 0.3 }, uRim: { value: rim.outer },
  };
  const veil = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 160, 60, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({
    vertexShader: SHEET_VERTEX, fragmentShader: SHEET_FRAGMENT, uniforms: curtain, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }));
  clear(veil, LAYER.tanks, 2);

  // Bubbles and drops: one group for each stream, and four round the foot of the sheet
  const LANDINGS = falls.length + 4;
  const each = bubbles;
  const seeds = Array.from({ length: LANDINGS * each }, (_, i) => [Math.random(), Math.random(), Math.random(), Math.random(), i % LANDINGS]);
  const fizz = new THREE.BufferGeometry();
  fizz.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * seeds.length), 3));
  fizz.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds.flatMap((s) => s.slice(0, 4)), 4));
  fizz.setAttribute('aPour', new THREE.Float32BufferAttribute(seeds.map((s) => s[4]), 1));
  const landing = {
    uPlace: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }, uInside: { value: Array.from({ length: 12 }, () => new THREE.Vector2(0.4, 0.1)) },
    uTint: { value: Array.from({ length: 12 }, () => new THREE.Vector3()) }, uMiddle: { value: Array.from({ length: 12 }, () => new THREE.Vector2()) },
    uTall: { value: 1000 },
  };
  const spray = new THREE.Points(fizz, new THREE.ShaderMaterial({
    vertexShader: FIZZ_VERTEX, fragmentShader: FIZZ_FRAGMENT, uniforms: { ...shared, ...landing }, depthTest: false, depthWrite: false, transparent: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  }));
  clear(spray, LAYER.tanks, 3);

  const running = Object.fromEntries(PIPES.map((p) => [p.flow, 0])) as Record<string, number>;
  // CylinderGeometry starts its texture at +z and runs towards +x; the pen touches at NIB_ANGLE from +x towards +z
  const offset = Math.PI / 2 - NIB_ANGLE;

  /** Put the water, the pens and the wheels where the model says they are */
  function arrange(state: MachineState, settings: MachineSettings, years: number, dt: number) {
    const f = machineFlows(state, settings);
    const volume = (units: number) => (Math.max(units, 0) * UNIT) / YEAR;
    const stand = {
      income: depth(TANKS.income, state.income * settings.lag), bank: depth(TANKS.bank, RESERVE + state.bank), treasury: depth(TANKS.treasury, RESERVE + state.treasury),
      foreign: depth(TANKS.foreign, RESERVE + state.foreign), bowl: TANKS.bowl.height - TANKS.bowl.base - 0.004, basin: 0.28,
    };
    for (const id of Object.keys(tanks) as TankId[]) tanks[id].uniforms.uLevel.value = tanks[id].spec.base + stand[id];
    const used: Partial<Record<TankId, number>> = {};
    const surface = (id: TankId) => TANKS[id].at[1] + TANKS[id].base + stand[id];
    const land = (i: number, id: TankId, x: number, z: number, hard: number, dye: Water, r: number) => {
      const spec = TANKS[id];
      landing.uPlace.value[i].set(x, surface(id), z, hard);
      landing.uInside.value[i].set(spec.inner, stand[id]);
      landing.uMiddle.value[i].set(spec.at[0], spec.at[2]);
      landing.uTint.value[i].set(...(WATERS[dye].lamp as unknown as [number, number, number]));
      const k = (used[id] = (used[id] ?? -1) + 1);
      if (k < 4) tanks[id].uniforms.uPour.value[k].set(x - spec.at[0], z - spec.at[2], r, hard);
    };
    falls.forEach((s, i) => {
      const q = volume(f[s.flow]);
      s.mesh.visible = q > 5e-4;
      const drop = s.from[1] - surface(s.into) + 0.01;
      const t = (-JET + Math.sqrt(JET * JET + 2 * GRAVITY * drop)) / GRAVITY;
      s.uniforms.uTime.value = t;
      s.uniforms.uFlow.value = q;
      const r = Math.sqrt(q / (Math.PI * (JET + GRAVITY * t)));
      land(i, s.into, s.from[0], s.from[2], s.mesh.visible ? Math.min(1, 0.35 + r * 7) : 0, HOLDS[s.into], r);
    });
    const spill = volume(f.consumption);
    curtain.uFlow.value = spill;
    const drop = curtain.uFrom.value.y - surface('basin');
    curtain.uTime.value = (-0.7 + Math.sqrt(0.49 + 2 * GRAVITY * drop)) / GRAVITY;
    for (let k = 0; k < 4; k++) {
      const a = 0.6 + (k * Math.PI) / 2;
      land(falls.length + k, 'basin', 0.32 * Math.cos(a), 0.32 * Math.sin(a), Math.min(0.7, spill * 2.4), 'income', 0.06);
    }
    for (const p of pipes) {
      const q = volume(f[p.spec.flow]);
      running[p.spec.flow] = (running[p.spec.flow] + (q / (Math.PI * (0.76 * p.spec.radius) ** 2)) * dt) % 1000;
      p.uniforms.uRun.value = running[p.spec.flow];
      p.uniforms.uRunning.value = Math.min(1, q * 60);
    }
    // Pens, float, cord and wheels
    const high = ZERO + stand.income;
    pens[0].position.set(RAIL[0], high, RAIL[1]);
    pens[1].position.set(RAIL[0], ZERO + depth(TANKS.income, state.invested), RAIL[1]);
    float.position.set(FLOAT[0], high + 0.012 + 0.006 * Math.sin(shared.uClock.value * 5), FLOAT[1]);
    const top = PULLEYS[0][1];
    const reach = (m: THREE.Mesh, x: number, z: number, from: number, to: number) => { m.position.set(x, from, z); m.scale.y = Math.max(0.001, to - from); };
    reach(cords[0], FLOAT[0], FLOAT[1], float.position.y, top);
    reach(cords[1], RAIL[0] + 0.03, RAIL[1], high, top);
    reach(cords[2], RAIL[0] + 0.03, RAIL[1], ZERO - 0.2, high);
    spools.forEach((s) => { s.rotation.z = high / PULLEY_SIZE; });
    drum.rotation.y = -((years / TURN) * 2 * Math.PI) + offset;
    for (const v of VALVES) wheels[v].rotation.z = -opening(settings, v) * 2.4;
  }

  return {
    group, inside, landing, arrange,
    dispose() {
      marks.dispose();
      group.removeFromParent();
      disposeObject3D(group);
    },
  };
}
