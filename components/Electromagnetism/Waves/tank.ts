import { DT, PML, makeTank, stepTank, type Feed, type Matter, type Tank } from '@/lib/electromagnetism/fdtd';
import { TANK_DRAW, TANK_E, TANK_GLOW, TANK_H } from '@/lib/electromagnetism/fdtd-shaders';
import { makeGpu } from '../shared/gl';

/** A tank of light in the plane, run on the graphics card where there is one and on the processor where not. */

export const MOST_FEEDS = 16;
/** A wide beam sent rightwards from the column x: its middle and half-width in cells, the angle downwards, and strength. */
export interface BeamFeed {
  x: number;
  y: number;
  wide: number;
  angle: number;
  value: number;
}
export interface Running {
  readonly gpu: boolean;
  readonly nx: number;
  readonly ny: number;
  t: number;
  /** Replace the matter. */
  lay(m: Matter): void;
  /** One time step. `wave` is the phase of the beam, `k` its wavenumber per cell. */
  step(feeds: readonly Feed[], beam?: { feed: BeamFeed; phase: number; k: number } | null): void;
  draw(mode: 'wave' | 'glow', gain: number): void;
  /** Mean square of the field at a cell, averaged over the recent past. */
  glow(x: number, y: number): number;
  clear(): void;
  dispose(): void;
}
/** How fast the running average forgets, for each time step. */
const MIX = 0.012;

export function gpuTank(canvas: HTMLCanvasElement, nx: number, ny: number, matter: Matter): Running | null {
  const g = makeGpu(canvas);
  if (!g) return null;
  const { gl } = g;
  const h = g.pass(TANK_H, { u_f: 0, u_matter: 1 });
  const e = g.pass(TANK_E, { u_f: 0, u_matter: 1 });
  const soft = g.pass(TANK_GLOW, { u_f: 0, u_old: 2 });
  const show = g.pass(TANK_DRAW, { u_f: 0, u_matter: 1, u_glow: 2 });
  if (!h || !e || !soft || !show) return null;
  const f = [g.texture(nx, ny, null), g.texture(nx, ny, null)];
  const at = f.map((t) => g.frame(t));
  const b = [g.texture(nx, ny, null), g.texture(nx, ny, null)];
  const bt = b.map((t) => g.frame(t));
  const stuff = g.texture(nx, ny, null);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return null;
  let a = 0;
  let c = 0;
  const spot = new Float32Array(4);
  const list = new Float32Array(4 * MOST_FEEDS);
  const clear = () => {
    for (const q of [...at, ...bt]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, q);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
  };
  const me: Running = {
    gpu: true,
    nx,
    ny,
    t: 0,
    lay(m) {
      const d = new Float32Array(4 * nx * ny);
      for (let k = 0; k < nx * ny; k++) d.set([1 / m.eps[k], m.metal[k], m.loss[k], 0], 4 * k);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, stuff);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, nx, ny, gl.RGBA, gl.FLOAT, d);
    },
    step(feeds, beam) {
      g.bind(1, stuff);
      h.use();
      gl.uniform2i(h.at('u_size'), nx, ny);
      g.bind(0, f[a]);
      h.draw(at[1 - a], nx, ny);
      a = 1 - a;
      e.use();
      gl.uniform2i(e.at('u_size'), nx, ny);
      const n = Math.min(MOST_FEEDS, feeds.length);
      for (let i = 0; i < n; i++) list.set([feeds[i].x, feeds[i].y, feeds[i].value, 0], 4 * i);
      gl.uniform4fv(e.at('u_feed'), list);
      gl.uniform1i(e.at('u_feeds'), n);
      if (beam) {
        gl.uniform4f(e.at('u_beam'), Math.round(beam.feed.x), beam.feed.y, beam.feed.wide, 1);
        gl.uniform4f(e.at('u_wave'), Math.sin(beam.phase), Math.cos(beam.phase), beam.k * Math.sin(beam.feed.angle), beam.feed.value);
      } else gl.uniform4f(e.at('u_beam'), 0, 0, 1, 0);
      g.bind(0, f[a]);
      e.draw(at[1 - a], nx, ny);
      a = 1 - a;
      soft.use();
      gl.uniform2i(soft.at('u_size'), nx, ny);
      gl.uniform1f(soft.at('u_mix'), MIX);
      g.bind(0, f[a]);
      g.bind(2, b[c]);
      soft.draw(bt[1 - c], nx, ny);
      c = 1 - c;
      me.t += DT;
    },
    draw(mode, gain) {
      g.bind(0, f[a]);
      g.bind(1, stuff);
      g.bind(2, b[c]);
      show.use();
      gl.uniform2i(show.at('u_size'), nx, ny);
      gl.uniform1f(show.at('u_gain'), gain);
      gl.uniform1f(show.at('u_edge'), PML);
      gl.uniform1i(show.at('u_mode'), mode === 'wave' ? 0 : 1);
      show.draw(null, canvas.width, canvas.height);
    },
    glow(x, y) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, bt[c]);
      gl.readPixels(Math.max(0, Math.min(nx - 1, Math.round(x))), Math.max(0, Math.min(ny - 1, Math.round(y))), 1, 1, gl.RGBA, gl.FLOAT, spot);
      return spot[0];
    },
    clear() {
      clear();
      me.t = 0;
    },
    dispose: () => g.dispose(),
  };
  me.lay(matter);
  clear();
  return me;
}

export function cpuTank(canvas: HTMLCanvasElement, nx: number, ny: number, matter: Matter): Running {
  let s: Tank = makeTank(nx, ny, matter);
  const glow = new Float32Array(nx * ny);
  const image = typeof ImageData === 'undefined' ? null : new ImageData(nx, ny);
  const small = document.createElement('canvas');
  small.width = nx;
  small.height = ny;
  const me: Running = {
    gpu: false,
    nx,
    ny,
    t: 0,
    lay(m) {
      s.matter = m;
    },
    step(feeds, beam) {
      stepTank(s, feeds);
      if (beam) {
        const x = Math.round(beam.feed.x);
        for (let y = 0; y < ny; y++) {
          const k = y * nx + x;
          if (s.matter.metal[k]) continue;
          const v = (y - beam.feed.y) / beam.feed.wide;
          const add = 0.5 * DT * beam.feed.value * Math.exp(-v * v) * Math.sin(beam.phase - beam.k * Math.sin(beam.feed.angle) * (y - beam.feed.y));
          s.ezx[k] += add;
          s.ezy[k] += add;
        }
      }
      for (let k = 0; k < glow.length; k++) glow[k] += MIX * (2 * (s.ezx[k] + s.ezy[k]) ** 2 - glow[k]);
      me.t += DT;
    },
    draw(mode, gain) {
      const ctx = canvas.getContext('2d');
      const off = small.getContext('2d');
      if (!ctx || !off || !image) return;
      for (let k = 0; k < nx * ny; k++) {
        const { metal, eps, loss } = s.matter;
        const base = metal[k] ? [148, 163, 184] : loss[k] ? [33, 26, 23] : eps[k] > 1 ? [18, 43, 61] : [10, 10, 26];
        const v = mode === 'wave' ? gain * (s.ezx[k] + s.ezy[k]) : gain * Math.sqrt(glow[k]);
        const a = metal[k] ? 0 : 1 - Math.exp(-1.6 * Math.abs(v));
        const hot = mode === 'glow' ? [191, 133, 252] : v > 0 ? [250, 191, 36] : [125, 92, 250];
        for (let q = 0; q < 3; q++) image.data[4 * k + q] = base[q] + (hot[q] - base[q]) * a;
        image.data[4 * k + 3] = 255;
      }
      off.putImageData(image, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(small, PML, PML, nx - 2 * PML, ny - 2 * PML, 0, 0, canvas.width, canvas.height);
    },
    glow: (x, y) => glow[Math.max(0, Math.min(ny - 1, Math.round(y))) * nx + Math.max(0, Math.min(nx - 1, Math.round(x)))],
    clear() {
      s = makeTank(nx, ny, s.matter);
      glow.fill(0);
      me.t = 0;
    },
    dispose() {},
  };
  return me;
}
