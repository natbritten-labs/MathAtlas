import { describe, expect, it } from 'vitest';
import {
  FUSION_EFFICIENCY,
  SCHWARZSCHILD_EFFICIENCY,
  blackbodyColour,
  colourTable,
  diskRedshift,
  fluxExact,
  fluxNewtonian,
  fluxNumeric,
  peakFluxRadius,
  relativeTemperature,
  tableColour,
} from '@/lib/black-holes/disk';
import {
  DEFAULT_SHADE,
  compareImages,
  redshiftMap,
  RAY_MAX_STEPS,
  RAY_STEP,
  MIN_TRANSMISSION,
  DISK_TEXTURE_PERIOD,
  diskTexture,
  diskOpacity,
  cameraFrame,
  hash13,
  pixelDirection,
  renderPixel,
  renderRows,
  traceRay,
  type CameraSettings,
  type Vec3,
} from '@/lib/black-holes/raytrace';
import { FRAGMENT_SHADER, PEAK_FLUX } from '@/lib/black-holes/shader';
import { B_CRIT, circularOrbit, deflectionExact, einsteinRing, impactFromAngle, shadowAngle } from '@/lib/black-holes/schwarzschild';

const DEG = Math.PI / 180;

describe('thin disk', () => {
  it('Page–Thorne closed form agrees with the general integral and vanishes at the ISCO', () => {
    for (const r of [6.5, 8, 12, 30, 100]) expect(fluxExact(r) / fluxNumeric(r)).toBeCloseTo(1, 4);
    expect(fluxExact(6)).toBe(0);
    expect(fluxExact(6.0001)).toBeLessThan(1e-6);
  });

  it('tends to the Newtonian thin-disk flux far out', () => {
    // The relativistic bracket differs by a constant from x − x₀, so the ratio approaches 1 like 1/√r.
    expect(fluxExact(1e5) / fluxNewtonian(1e5)).toBeCloseTo(1, 2);
    expect(fluxExact(1e9) / fluxNewtonian(1e9)).toBeCloseTo(1, 4);
  });

  it('peaks a little outside the ISCO and the relative temperature is 1 there', () => {
    const rp = peakFluxRadius();
    expect(rp).toBeGreaterThan(8);
    expect(rp).toBeLessThan(11);
    expect(relativeTemperature(rp)).toBeCloseTo(1, 10);
    expect(relativeTemperature(5)).toBe(0);
  });

  it('efficiency: 5.7% at the Schwarzschild ISCO against 0.7% for fusion', () => {
    expect(SCHWARZSCHILD_EFFICIENCY).toBeCloseTo(0.05719, 5);
    expect(SCHWARZSCHILD_EFFICIENCY / FUSION_EFFICIENCY).toBeGreaterThan(8);
  });

  it('redshift factor: approaching gas is blueshifted, receding redshifted, and face-on light only time-dilated', () => {
    const r = 10;
    const c = circularOrbit(r);
    // λ = 0: no Doppler, just the emitter's clock rate √(1 − 3/r).
    expect(diskRedshift(r, 0)).toBeCloseTo(Math.sqrt(1 - 3 / r), 14);
    // Light emitted along the orbit's direction (λ > 0) is blueshifted.
    expect(diskRedshift(r, 6)).toBeGreaterThan(1);
    expect(diskRedshift(r, -6)).toBeLessThan(diskRedshift(r, 0));
    // Equivalent to the special-relativistic Doppler factor for the gas's speed in the static frame
    // times the gravitational shift: for light emitted straight along the motion at the emitter
    // (λ = r/√f, i.e. the local direction is tangential), g = √f · √((1 + v)/(1 − v)).
    const v = c.speed;
    const lam = r / Math.sqrt(1 - 2 / r);
    expect(diskRedshift(r, lam)).toBeCloseTo(Math.sqrt(1 - 2 / r) * Math.sqrt((1 + v) / (1 - v)), 12);
  });

  it('blackbody colours: hot is blue, cool is red, and ~6500 K is near white', () => {
    const cool = blackbodyColour(2000);
    const hot = blackbodyColour(20000);
    expect(cool[0]).toBeGreaterThan(cool[2]);
    expect(hot[2]).toBeGreaterThan(hot[0]);
    const white = blackbodyColour(6500);
    expect(Math.abs(white[0] - white[2]) / white[1]).toBeLessThan(0.15);
    const t = colourTable();
    const viaTable = tableColour(t, 4321);
    const direct = blackbodyColour(4321);
    for (let k = 0; k < 3; k++) expect(viaTable[k]).toBeCloseTo(direct[k], 1);
  });
});

const camera = (over: Partial<CameraSettings> = {}): CameraSettings => ({ r: 30, inclination: 90 * DEG, azimuth: 0, yaw: 0, pitch: 0, fov: 50 * DEG, ...over });

/** The direction a static camera at `pos` sends a ray at angle ψ from the hole, in the plane with +y. */
function rayAt(pos: Vec3, psi: number): Vec3 {
  const r = Math.hypot(...pos);
  const inward: Vec3 = [-pos[0] / r, -pos[1] / r, -pos[2] / r];
  return [inward[0] * Math.cos(psi), Math.sin(psi), inward[2] * Math.cos(psi)];
}

describe('ray tracer', () => {
  const off = { on: false, rIn: 6, rOut: 20 };

  it('splits captured from escaping rays exactly at the shadow edge, b = √27', () => {
    for (const r of [10, 30, 80]) {
      const pos: Vec3 = [r, 0, 0];
      const edge = shadowAngle(r);
      expect(traceRay(pos, rayAt(pos, edge * 0.995), off).kind).toBe('captured');
      expect(traceRay(pos, rayAt(pos, edge * 1.005), off).kind).toBe('sky');
      expect(impactFromAngle(r, edge)).toBeCloseTo(B_CRIT, 8);
    }
  });

  it('bends light by the exact deflection angle', () => {
    const r = 500;
    const pos: Vec3 = [r, 0, 0];
    for (const b of [8, 15, 40]) {
      const psi = Math.asin((b * Math.sqrt(1 - 2 / r)) / r);
      const out = traceRay(pos, rayAt(pos, psi), off);
      expect(out.kind).toBe('sky');
      if (out.kind !== 'sky') continue;
      // Light from a source at infinity in direction out.dir reaches the camera; the bending
      // relative to a straight line through the camera is the angle between −dir and out.dir,
      // less the small part the camera's finite distance has not yet bent.
      const d = rayAt(pos, psi);
      const turned = Math.acos(out.dir[0] * d[0] + out.dir[1] * d[1] + out.dir[2] * d[2]);
      expect(turned).toBeGreaterThan(deflectionExact(b) * 0.85);
      expect(turned).toBeLessThan(deflectionExact(b) * 1.01);
    }
  });

  it('a source directly behind the hole lands on the Einstein ring', () => {
    const r = 30;
    const pos: Vec3 = [r, 0, 0];
    const ring = einsteinRing(r)!;
    const out = traceRay(pos, rayAt(pos, ring.angle), off);
    expect(out.kind).toBe('sky');
    if (out.kind === 'sky') {
      // It leaves pointing straight away from the camera: along −x.
      expect(out.dir[0]).toBeCloseTo(-1, 3);
      expect(out.swept).toBeCloseTo(Math.PI, 3);
    }
  });

  it('hits the disk between its edges, both on the near side and over the top', () => {
    const cam = camera({ inclination: 80 * DEG });
    const frame = cameraFrame(cam);
    const disk = { on: true, rIn: 6, rOut: 20 };
    const centre = traceRay(frame.pos, frame.forward, disk);
    expect(centre.kind).toBe('captured');
    // A ray aimed above the hole: the far side of the disk, lifted into view by lensing.
    const above = traceRay(frame.pos, pixelDirection(frame, 100, 40, 200, 200), disk);
    expect(above.kind).toBe('disk');
    if (above.kind === 'disk') {
      expect(above.r).toBeGreaterThanOrEqual(6);
      expect(above.r).toBeLessThanOrEqual(20);
    }
    // Nothing is ever hit inside the inner edge.
    let hits = 0;
    for (let y = 0; y < 60; y++) {
      for (let x = 0; x < 60; x++) {
        const o = traceRay(frame.pos, pixelDirection(frame, x, y, 60, 60), disk);
        if (o.kind === 'disk') {
          hits++;
          expect(o.r).toBeGreaterThanOrEqual(6);
        }
        expect(o.steps).toBeLessThanOrEqual(RAY_MAX_STEPS);
      }
    }
    expect(hits).toBeGreaterThan(200);
  });

  it('beaming makes the approaching side brighter and bluer than the receding side', () => {
    const cam = camera({ inclination: 80 * DEG, fov: 40 * DEG });
    const frame = cameraFrame(cam);
    const disk = { on: true, rIn: 6, rOut: 20 };
    const g = (px: number) => {
      const o = traceRay(frame.pos, pixelDirection(frame, px, 100, 200, 200), disk);
      expect(o.kind).toBe('disk');
      return o.kind === 'disk' ? diskRedshift(o.r, o.lambda, cam.r) : NaN;
    };
    const left = g(30);
    const right = g(170);
    expect(Math.max(left, right)).toBeGreaterThan(1.1);
    expect(Math.min(left, right)).toBeLessThan(0.85);
    const patch = (shade: typeof DEFAULT_SHADE, x0: number) => {
      let sum = 0;
      let blue = 0;
      for (let x = x0; x < x0 + 8; x++) {
        const c = renderPixel(cam, shade, x, 100, 200, 200);
        sum += c[0] + c[1] + c[2];
        blue += c[2] - c[0];
      }
      return { sum, blue };
    };
    const bright = left > right ? 26 : 166;
    const dim = left > right ? 166 : 26;
    expect(patch(DEFAULT_SHADE, bright).sum).toBeGreaterThan(2 * patch(DEFAULT_SHADE, dim).sum);
    expect(patch(DEFAULT_SHADE, bright).blue).toBeGreaterThan(patch(DEFAULT_SHADE, dim).blue);
    const flat = { ...DEFAULT_SHADE, beaming: false };
    const ratio = patch(flat, bright).sum / patch(flat, dim).sum;
    expect(ratio).toBeGreaterThan(0.7);
    expect(ratio).toBeLessThan(1.4);
  });

  it('renders a finite image in chunks, black in the middle', () => {
    const w = 40;
    const h = 30;
    const out = new Uint8ClampedArray(w * h * 4);
    renderRows(camera(), DEFAULT_SHADE, w, h, 0, 15, out);
    renderRows(camera(), DEFAULT_SHADE, w, h, 15, 30, out);
    const mid = 4 * (15 * w + 20);
    expect(out[mid] + out[mid + 1] + out[mid + 2]).toBe(0);
    expect(out.every((v) => Number.isFinite(v))).toBe(true);
    // Camera close in, below the photon sphere, still works.
    const near = renderPixel(camera({ r: 2.6 }), DEFAULT_SHADE, 5, 5, 40, 30);
    expect(near.every((v) => v >= 0 && v <= 255)).toBe(true);
  });

  it('the disk texture stays the same coarseness however long the disk turns', () => {
    // Count the streaks met along a line out through the disk, from 6M to 20M.
    const crossings = (time: number, angle: number) => {
      let n = 0;
      let prev = diskTexture(6, angle, time) - 0.8;
      for (let k = 1; k <= 1400; k++) {
        const v = diskTexture(6 + k / 100, angle, time) - 0.8;
        if (v * prev < 0) n++;
        prev = v;
      }
      return n;
    };
    // A day of animation at 30 M per second would wind an unbounded texture beyond any resolution.
    for (const t of [0, 10, 1e3, 1e5, 2.6e6]) {
      for (const angle of [0, 1, 2.5]) expect(crossings(t, angle)).toBeLessThan(60);
    }
  });

  it('the hash is deterministic and spread over [0, 1)', () => {
    const hs = Array.from({ length: 1000 }, (_, i) => hash13(i, i * 3 - 7, -i));
    expect(Math.min(...hs)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...hs)).toBeLessThan(1);
    const mean = hs.reduce((a, b) => a + b, 0) / hs.length;
    expect(mean).toBeGreaterThan(0.4);
    expect(mean).toBeLessThan(0.6);
  });
});

describe('the disk fades out at its outer edge', () => {
  it('is opaque inside, clear at the rim, and lets a ray carry on through its edge', () => {
    expect(diskOpacity(6, 20)).toBe(1);
    expect(diskOpacity(9, 20)).toBe(1);
    expect(diskOpacity(15, 20)).toBeGreaterThan(0);
    expect(diskOpacity(15, 20)).toBeLessThan(1);
    expect(diskOpacity(20, 20)).toBe(0);
    // Find a ray whose first crossing is in the translucent band: it must still be able to go on.
    const cam = camera({ inclination: 80 * DEG });
    const frame = cameraFrame(cam);
    const disk = { on: true, rIn: 6, rOut: 20 };
    let found = 0;
    for (let y = 0; y < 60 && !found; y++) {
      for (let x = 0; x < 60; x++) {
        const dir = pixelDirection(frame, x, y, 60, 60);
        const first = traceRay(frame.pos, dir, disk);
        if (first.kind !== 'disk' || diskOpacity(first.r, 20) > 0.5) continue;
        const hits: number[] = [];
        const end = traceRay(frame.pos, dir, disk, (hit) => (hits.push(hit.r), true));
        expect(hits[0]).toBeCloseTo(first.r, 12);
        expect(end.kind).not.toBe('disk');
        found++;
        break;
      }
    }
    expect(found).toBe(1);
  });
});

describe('shader shares its constants with the CPU tracer', () => {
  it('step, step count, colour table and disk flux constants match', () => {
    expect(FRAGMENT_SHADER).toContain(`const float STEP = ${RAY_STEP};`);
    expect(FRAGMENT_SHADER).toContain(`const int MAX_STEPS = ${RAY_MAX_STEPS};`);
    expect(FRAGMENT_SHADER).toContain(`const float MIN_TRANSMISSION = ${MIN_TRANSMISSION};`);
    expect(FRAGMENT_SHADER).toContain(`const float TEXTURE_PERIOD = ${DISK_TEXTURE_PERIOD}.0;`);
    expect(FRAGMENT_SHADER).toContain('return 1.0 - smoothstep(u_rOut * 0.45, u_rOut, r);');
    expect(FRAGMENT_SHADER).toContain(`const float PEAK_FLUX = ${PEAK_FLUX};`);
    expect(FRAGMENT_SHADER).toContain('uniform vec3 u_colours[48];');
    // The same RK4 right-hand side and the same redshift factor.
    expect(FRAGMENT_SHADER).toContain('float k1v = -u + 3.0 * u * u;');
    expect(FRAGMENT_SHADER).toContain('g = 1.0 / (sqrt(fc) * ut * (1.0 - omega * lambda));');
    expect(FRAGMENT_SHADER).toContain('float du = -u * sqrt(fc) * c / s;');
  });
});

describe('comparing two traced images', () => {
  it('reports the largest, mean and visible differences', () => {
    const a = new Uint8ClampedArray([10, 20, 30, 255, 0, 0, 0, 255]);
    const b = new Uint8ClampedArray([10, 22, 30, 255, 0, 0, 40, 255]);
    const c = compareImages(a, b);
    expect(c.maxDiff).toBe(40);
    expect(c.meanDiff).toBeCloseTo(42 / 6, 12);
    expect(c.visible).toBe(0.5);
    expect(compareImages(a, a)).toEqual({ maxDiff: 0, meanDiff: 0, visible: 0 });
  });
});

describe('the redshift map of a disk', () => {
  const view = (incDeg: number) => ({ r: 100, inclination: (incDeg * Math.PI) / 180, azimuth: 0, yaw: 0, pitch: 0, fov: (18 * Math.PI) / 180 });
  const disk = { on: true, rIn: 6, rOut: 20 };

  it('is blue on the left (approaching) and red on the right when seen nearly edge on', () => {
    const W = 64;
    const H = 40;
    const { g } = redshiftMap(view(75), disk, W, H);
    let left = 0;
    let right = 0;
    let nl = 0;
    let nr = 0;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const v = g[y * W + x];
        if (!Number.isFinite(v)) continue;
        if (x < W / 2) {
          left += v;
          nl++;
        } else {
          right += v;
          nr++;
        }
      }
    expect(nl).toBeGreaterThan(100);
    expect(left / nl).toBeGreaterThan(1);
    expect(right / nr).toBeLessThan(0.85);
  });

  it('seen face on, matches the pure gravitational and time-dilation shift √(1 − 3M/r) / √(1 − 2M/r_obs)', () => {
    const W = 41;
    const H = 41;
    const { g, r } = redshiftMap({ ...view(0.5), fov: (30 * Math.PI) / 180 }, disk, W, H);
    let checked = 0;
    for (let k = 0; k < W * H; k++) {
      if (!Number.isFinite(g[k])) continue;
      expect(g[k]).toBeCloseTo(Math.sqrt(1 - 3 / r[k]) / Math.sqrt(1 - 2 / 100), 1);
      checked++;
    }
    expect(checked).toBeGreaterThan(200);
  });
});
