import { colourTable, diskRedshift, relativeTemperature, tableColour } from './disk';
import { ISCO, f } from './schwarzschild';

/**
 * The black-hole ray tracer, on the CPU. The WebGL shader in ./shader.ts runs exactly this
 * algorithm on every pixel; this version is the reference the tests check, and the fallback that
 * draws a low-resolution picture where WebGL is missing.
 *
 * Units: G = c = M = 1. The hole sits at the origin, the disk lies in the plane y = 0 and turns
 * about +y. The camera is a static observer (it hovers, holding its radius with its rockets), so
 * the directions it sees are measured in its own local frame.
 *
 * Each ray stays in the plane through the hole that contains the camera and the ray's starting
 * direction. In that plane u = 1/r obeys the Binet equation u″ = −u + 3u², which we step with
 * fixed-step RK4 in the angle φ, from the camera backwards along the light's path. A ray ends when
 * u reaches 0 (it escaped, and we look up the sky in its outgoing direction), when u reaches 1/2
 * (it crossed the horizon), when it crosses the disk between its edges, or after RAY_MAX_STEPS.
 */

/** Step in φ, radians. */
export const RAY_STEP = 0.05;
/** Most steps per ray: 14 radians, over two turns. Rays still circling after this are very near the photon sphere. */
export const RAY_MAX_STEPS = 280;

export interface CameraSettings {
  /** Distance from the hole, in M. */
  r: number;
  /** Angle between the line of sight and the disk's axis: 0 looks down on the disk, 90° is edge on. Radians. */
  inclination: number;
  /** Angle round the disk's axis. Radians. */
  azimuth: number;
  /** Turning the camera away from the hole: left–right and up–down. Radians. */
  yaw: number;
  pitch: number;
  /** Vertical field of view, radians. */
  fov: number;
}

export type Vec3 = [number, number, number];

export interface CameraFrame {
  pos: Vec3;
  forward: Vec3;
  right: Vec3;
  up: Vec3;
  tanHalf: number;
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const scale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const norm = (a: Vec3): Vec3 => scale(a, 1 / Math.hypot(a[0], a[1], a[2]));

export function cameraFrame(cam: CameraSettings): CameraFrame {
  const inc = Math.max(0.01, Math.min(Math.PI - 0.01, cam.inclination));
  const pos: Vec3 = [cam.r * Math.sin(inc) * Math.cos(cam.azimuth), cam.r * Math.cos(inc), cam.r * Math.sin(inc) * Math.sin(cam.azimuth)];
  const f0 = norm(scale(pos, -1));
  const r0 = norm(cross(f0, [0, 1, 0]));
  const u0 = cross(r0, f0);
  const cy = Math.cos(cam.yaw);
  const sy = Math.sin(cam.yaw);
  const cp = Math.cos(cam.pitch);
  const sp = Math.sin(cam.pitch);
  const forward = norm(add(add(scale(f0, cy * cp), scale(r0, sy * cp)), scale(u0, sp)));
  const right = norm(add(scale(r0, cy), scale(f0, -sy)));
  const up = cross(right, forward);
  return { pos, forward, right, up, tanHalf: Math.tan(cam.fov / 2) };
}

/** Unit direction of the ray through pixel (px, py) of a w × h image (py = 0 at the top). */
export function pixelDirection(frame: CameraFrame, px: number, py: number, w: number, h: number): Vec3 {
  const x = ((2 * (px + 0.5)) / w - 1) * frame.tanHalf * (w / h);
  const y = (1 - (2 * (py + 0.5)) / h) * frame.tanHalf;
  return norm(add(add(frame.forward, scale(frame.right, x)), scale(frame.up, y)));
}

export interface DiskSettings {
  on: boolean;
  rIn: number;
  rOut: number;
}

export type RayOutcome =
  | { kind: 'captured'; steps: number }
  | { kind: 'sky'; dir: Vec3; steps: number; swept: number }
  | { kind: 'disk'; r: number; angle: number; steps: number; lambda: number };

export interface DiskHit {
  r: number;
  angle: number;
  lambda: number;
}

/**
 * Trace one ray from a static camera at `pos` in local direction `dir`. The ray stops at the first
 * disk crossing unless `throughDisk` returns true for it, in which case it carries on (the renderer
 * uses this to see through the disk's faint outer edge) and the outcome is where it finally ends.
 */
export function traceRay(
  pos: Vec3,
  dir: Vec3,
  disk: DiskSettings = { on: false, rIn: ISCO, rOut: 20 },
  throughDisk?: (hit: DiskHit) => boolean,
): RayOutcome {
  const r0 = Math.hypot(pos[0], pos[1], pos[2]);
  const e1 = scale(pos, 1 / r0);
  const c = dot(dir, e1);
  const perp: Vec3 = [dir[0] - c * e1[0], dir[1] - c * e1[1], dir[2] - c * e1[2]];
  const s = Math.hypot(perp[0], perp[1], perp[2]);
  if (s < 1e-7) return c < 0 ? { kind: 'captured', steps: 0 } : { kind: 'sky', dir, steps: 0, swept: 0 };
  const e2 = scale(perp, 1 / s);
  let u = 1 / r0;
  let du = (-u * Math.sqrt(f(r0)) * c) / s;
  let phi = 0;
  let prevY = pos[1];
  const h = RAY_STEP;
  const lambda = (pos[0] * dir[2] - pos[2] * dir[0]) / Math.sqrt(f(r0));
  for (let i = 0; i < RAY_MAX_STEPS; i++) {
    const k1u = du;
    const k1v = -u + 3 * u * u;
    const u2 = u + 0.5 * h * k1u;
    const k2u = du + 0.5 * h * k1v;
    const k2v = -u2 + 3 * u2 * u2;
    const u3 = u + 0.5 * h * k2u;
    const k3u = du + 0.5 * h * k2v;
    const k3v = -u3 + 3 * u3 * u3;
    const u4 = u + h * k3u;
    const k4u = du + h * k3v;
    const k4v = -u4 + 3 * u4 * u4;
    const nu = u + (h / 6) * (k1u + 2 * k2u + 2 * k3u + k4u);
    const ndu = du + (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    if (nu <= 0) {
      const pe = phi + h * (u / (u - nu));
      const out = norm(add(scale(e1, Math.cos(pe)), scale(e2, Math.sin(pe))));
      return { kind: 'sky', dir: out, steps: i + 1, swept: pe };
    }
    const nphi = phi + h;
    const y = (Math.cos(nphi) * e1[1] + Math.sin(nphi) * e2[1]) / nu;
    if (disk.on && prevY * y < 0) {
      const t = prevY / (prevY - y);
      const rh = 1 / (u + t * (nu - u));
      if (rh >= disk.rIn && rh <= disk.rOut) {
        const ph = phi + t * h;
        const px = (Math.cos(ph) * e1[0] + Math.sin(ph) * e2[0]) * rh;
        const pz = (Math.cos(ph) * e1[2] + Math.sin(ph) * e2[2]) * rh;
        const hit = { r: rh, angle: Math.atan2(pz, px), lambda };
        if (!throughDisk?.(hit)) return { kind: 'disk', ...hit, steps: i + 1 };
      }
    }
    if (nu >= 0.5) return { kind: 'captured', steps: i + 1 };
    u = nu;
    du = ndu;
    phi = nphi;
    prevY = y;
  }
  return { kind: 'captured', steps: RAY_MAX_STEPS };
}

/* ---------------- Shading, mirrored in the shader ---------------- */

export type SkyMode = 'stars' | 'grid' | 'galaxy';
export const SKY_MODES: readonly SkyMode[] = ['stars', 'grid', 'galaxy'];

export interface ShadeSettings {
  disk: DiskSettings;
  /** Doppler beaming and gravitational redshift on the disk. */
  beaming: boolean;
  sky: SkyMode;
  /** Temperature of the disk's hottest ring, kelvin. */
  peakTemperature: number;
  exposure: number;
  /** Animation time, in units of M; the disk's texture turns at the gas's own Ω. */
  time: number;
  /** Direction of the bright galaxy in 'galaxy' mode. */
  galaxy: Vec3;
}

export const DEFAULT_SHADE: ShadeSettings = {
  disk: { on: true, rIn: ISCO, rOut: 20 },
  beaming: true,
  sky: 'stars',
  peakTemperature: 6500,
  exposure: 1.6,
  time: 0,
  galaxy: [-1, 0, 0],
};

const fract = (x: number) => x - Math.floor(x);

/** Dave Hoskins' "hash without sine" (hash13), written so GLSL and JS agree to float rounding. */
export function hash13(x: number, y: number, z: number): number {
  let a = fract(x * 0.1031);
  let b = fract(y * 0.1031);
  let c = fract(z * 0.1031);
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  a += d;
  b += d;
  c += d;
  return fract((a + b) * c);
}

let TABLE: Float32Array | null = null;
function table(): Float32Array {
  if (!TABLE) TABLE = colourTable();
  return TABLE;
}

/** Spiral streaks carried round at the gas's own angular speed Ω = r^(−3/2) for a time t. */
function diskStreaks(r: number, angle: number, t: number): number {
  const a = angle + t * r ** -1.5;
  const lr = Math.log(r);
  const s1 = Math.sin(7 * a + 9 * lr) * Math.sin(13 * a - 5 * lr + 1.3);
  const s2 = Math.sin(17 * a + 13 * lr + 0.7);
  return 0.14 * s1 + 0.06 * s2;
}

/**
 * How long, in M, one set of streaks is carried round before it fades out. The inner gas laps the
 * outer, so streaks wind tighter for ever; two sets half a period apart, cross-faded, keep the
 * winding bounded (and free of aliasing) however long the disk turns.
 */
export const DISK_TEXTURE_PERIOD = 150;

/** The disk's texture: brightness about 0.8 with the streaks on top. */
export function diskTexture(r: number, angle: number, time: number): number {
  const ph = fract(time / DISK_TEXTURE_PERIOD);
  const ph2 = fract(ph + 0.5);
  const w = 1 - Math.abs(2 * ph - 1);
  return 0.8 + w * diskStreaks(r, angle, ph * DISK_TEXTURE_PERIOD) + (1 - w) * diskStreaks(r, angle, ph2 * DISK_TEXTURE_PERIOD);
}

/**
 * How opaque the disk is at radius r: fully opaque inside, thinning to nothing over its outer
 * half, so its edge fades into the sky behind instead of ending in a hard rim.
 */
export function diskOpacity(r: number, rOut: number): number {
  return 1 - smoothstep(rOut * 0.45, rOut, r);
}

/** Below this fraction of light still getting through, a ray stops at the disk. */
export const MIN_TRANSMISSION = 0.02;

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Linear-light colour of the sky in direction d. */
function skyColour(d: Vec3, mode: SkyMode, galaxy: Vec3): Vec3 {
  if (mode === 'grid') {
    const lat = Math.asin(Math.max(-1, Math.min(1, d[1])));
    const lon = Math.atan2(d[2], d[0]);
    const step = Math.PI / 12;
    const a = lat / step;
    const b = lon / step;
    const checker = (Math.floor(a) + Math.floor(b)) % 2 === 0 ? 1 : 0;
    const la = Math.abs(fract(a + 0.5) - 0.5);
    const lb = Math.abs(fract(b + 0.5) - 0.5) * Math.cos(lat);
    const line = Math.max(1 - smoothstep(0.02, 0.06, la), 1 - smoothstep(0.02, 0.06, lb));
    const base: Vec3 = checker ? [0.05, 0.11, 0.16] : [0.1, 0.06, 0.14];
    const hemi = d[1] > 0 ? 1 : 0.65;
    return [base[0] * hemi + line * 0.35, base[1] * hemi + line * 0.38, base[2] * hemi + line * 0.42];
  }
  let col: Vec3 = [0.004, 0.005, 0.012];
  // A faint band of the galaxy we live in.
  const band = d[0] * 0.28 + d[1] * 0.93 + d[2] * 0.24;
  const glow = Math.exp(-((band / 0.2) ** 2)) * (0.65 + 0.35 * Math.sin(5 * d[0] + 3 * d[2]) * Math.sin(4 * d[1] - 2 * d[0]));
  col = add(col, scale([0.05, 0.045, 0.06], glow));
  for (const [n, density, size, gain] of [
    [90, 0.82, 0.09, 1.6],
    [34, 0.86, 0.07, 6],
  ] as const) {
    const qx = d[0] * n;
    const qy = d[1] * n;
    const qz = d[2] * n;
    const cx = Math.floor(qx);
    const cy = Math.floor(qy);
    const cz = Math.floor(qz);
    const h = hash13(cx, cy, cz);
    if (h > density) {
      const sx = cx + 0.5 + (hash13(cx + 7, cy, cz) - 0.5) * 0.6;
      const sy = cy + 0.5 + (hash13(cx, cy + 7, cz) - 0.5) * 0.6;
      const sz = cz + 0.5 + (hash13(cx, cy, cz + 7) - 0.5) * 0.6;
      const dd = (qx - sx) ** 2 + (qy - sy) ** 2 + (qz - sz) ** 2;
      const b = gain * ((h - density) / (1 - density)) ** 2 * Math.exp(-dd / (2 * size * size));
      const tint = tableColour(table(), 3500 + 9000 * hash13(cx, cy + 3, cz + 5));
      col = add(col, scale(tint, b));
    }
  }
  if (mode === 'galaxy') {
    const g = dot(d, galaxy);
    const ang = Math.acos(Math.max(-1, Math.min(1, g)));
    const core = Math.exp(-((ang / 0.012) ** 2)) * 30 + Math.exp(-((ang / 0.045) ** 2)) * 1.5;
    col = add(col, scale([1, 0.85, 0.65], core));
  }
  return col;
}

/** Linear-light colour of the disk gas at a hit, fully opaque, before tone mapping. */
function diskColour(hit: DiskHit, cameraR: number, s: ShadeSettings): Vec3 {
  const g = s.beaming ? diskRedshift(hit.r, hit.lambda, cameraR) : 1;
  const rel = relativeTemperature(hit.r);
  const T = s.peakTemperature * rel * g;
  const I = (rel * g) ** 4 * diskTexture(hit.r, hit.angle, s.time);
  return scale(tableColour(table(), T), Math.max(0, I) * 1.4);
}

/**
 * Linear-light colour along one ray, before tone mapping: each disk crossing adds its glow,
 * weighted by its opacity, and dims whatever lies behind it.
 */
function shadeRay(pos: Vec3, dir: Vec3, cameraR: number, s: ShadeSettings): Vec3 {
  let col: Vec3 = [0, 0, 0];
  let trans = 1;
  const o = traceRay(pos, dir, s.disk, (hit) => {
    const alpha = diskOpacity(hit.r, s.disk.rOut);
    col = add(col, scale(diskColour(hit, cameraR, s), trans * alpha));
    trans *= 1 - alpha;
    return trans >= MIN_TRANSMISSION;
  });
  if (o.kind === 'sky') col = add(col, scale(skyColour(o.dir, s.sky, s.galaxy), trans));
  return col;
}

/** Tone map and gamma: 1 − e^(−exposure·c), then sRGB. Returns 0–255. */
function toDisplay(c: Vec3, exposure: number): Vec3 {
  return c.map((v) => {
    const x = 1 - Math.exp(-exposure * Math.max(0, v));
    const srgb = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
    return Math.round(255 * Math.max(0, Math.min(1, srgb)));
  }) as Vec3;
}

/** The colour of one pixel, 0–255, exactly as the shader computes it (in double precision). */
export function renderPixel(cam: CameraSettings, s: ShadeSettings, px: number, py: number, w: number, h: number, frame = cameraFrame(cam)): Vec3 {
  const d = pixelDirection(frame, px, py, w, h);
  return toDisplay(shadeRay(frame.pos, d, cam.r, s), s.exposure);
}

/** Render rows [y0, y1) of a w × h RGBA image into `out`. Used in chunks by the fallback. */
export function renderRows(cam: CameraSettings, s: ShadeSettings, w: number, h: number, y0: number, y1: number, out: Uint8ClampedArray) {
  const frame = cameraFrame(cam);
  for (let y = y0; y < Math.min(y1, h); y++) {
    for (let x = 0; x < w; x++) {
      const [r, g, b] = renderPixel(cam, s, x, y, w, h, frame);
      const o = 4 * (y * w + x);
      out[o] = r;
      out[o + 1] = g;
      out[o + 2] = b;
      out[o + 3] = 255;
    }
  }
}

/** How far apart two RGBA images are. */
export interface Comparison {
  maxDiff: number;
  meanDiff: number;
  /** Fraction of pixels whose colour differs by more than 8 levels out of 255 in some channel. */
  visible: number;
}

export function compareImages(a: ArrayLike<number>, b: ArrayLike<number>): Comparison {
  let max = 0;
  let sum = 0;
  let visible = 0;
  const n = Math.min(a.length, b.length) / 4;
  for (let p = 0; p < n; p++) {
    let worst = 0;
    for (let c = 0; c < 3; c++) {
      const d = Math.abs(a[4 * p + c] - b[4 * p + c]);
      worst = Math.max(worst, d);
      sum += d;
    }
    max = Math.max(max, worst);
    if (worst > 8) visible++;
  }
  return { maxDiff: max, meanDiff: sum / (3 * n || 1), visible: visible / (n || 1) };
}

/**
 * For each pixel of a w × h view, the redshift factor g of the disk gas seen there (NaN where the
 * ray misses the disk) and the radius it left from. Row 0 is the top.
 */
export function redshiftMap(cam: CameraSettings, disk: DiskSettings, w: number, h: number): { g: Float32Array; r: Float32Array } {
  const frame = cameraFrame(cam);
  const g = new Float32Array(w * h).fill(NaN);
  const r = new Float32Array(w * h).fill(NaN);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = traceRay(frame.pos, pixelDirection(frame, x, y, w, h), disk);
      if (o.kind !== 'disk') continue;
      g[y * w + x] = diskRedshift(o.r, o.lambda, cam.r);
      r[y * w + x] = o.r;
    }
  }
  return { g, r };
}
