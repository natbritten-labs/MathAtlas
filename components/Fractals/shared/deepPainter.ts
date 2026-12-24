/**
 * Paints escape-time pictures of any depth onto ordinary 2D canvases. One hidden WebGL 2 context
 * serves every picture on the page. The graphics card follows each pixel's 32-bit difference from a
 * 400-bit reference orbit; deeper than its numbers reach, or without WebGL 2, web workers do the same
 * with 64-bit differences.
 */
import { CYCLES, INSIDE, SHADINGS, shade, colourTable, TABLE_SIZE, type ColorPalette, type Shading } from '@/lib/fractals/coloring';
import { ESCAPE2, referenceOrbit, type Orbit } from '@/lib/fractals/escape';
import { fromFixed } from '@/lib/fractals/fixed';
import { gpuCanHold, pixelFollower, sampleView, type Arithmetic, type Scene } from '@/lib/fractals/scene';
import type { FromWorker, ToWorker } from './escape.worker';
import { blankImage } from './image';

export interface Look {
  palette: ColorPalette;
  shading: Shading;
}

export interface PaintReport {
  arithmetic: Arithmetic;
  /** True once the picture is at full sharpness. */
  done: boolean;
  /** Share of sampled pixels that had not escaped when the counting stopped. */
  stuck: number;
}

const ORBIT_WIDTH = 2048;
const f = (v: number) => (Number.isInteger(v) ? v.toFixed(1) : String(v));

const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D u_orbit;
uniform sampler2D u_table;
uniform int u_length;
uniform int u_restart;
uniform int u_steps;
uniform bool u_julia;
uniform bool u_shallow;
uniform int u_shading;
uniform vec2 u_size;
uniform vec2 u_centre;
uniform float u_pixel;
uniform float u_base;
out vec4 colour;
vec2 orbit(int k) { return texelFetch(u_orbit, ivec2(k % ${ORBIT_WIDTH}, k / ${ORBIT_WIDTH}), 0).xy; }
const vec3 INSIDE = vec3(${INSIDE.map((v) => f(v / 255)).join(', ')});
void main() {
  vec2 a = (gl_FragCoord.xy - 0.5 * u_size) * u_pixel;
  colour = vec4(INSIDE, 1.0);
  if (u_shallow) {
    vec2 c = u_centre + a;
    float q = (c.x - 0.25) * (c.x - 0.25) + c.y * c.y;
    if (q * (q + c.x - 0.25) < 0.25 * c.y * c.y || (c.x + 1.0) * (c.x + 1.0) + c.y * c.y < 0.0625) return;
  }
  vec2 d = u_julia ? a : vec2(0.0);
  vec2 e = u_julia ? vec2(0.0) : a;
  vec2 g = u_julia ? vec2(u_pixel, 0.0) : vec2(0.0);
  float g0 = u_julia ? 0.0 : u_pixel;
  int m = 0;
  int end = u_julia ? u_restart : u_length;
  for (int n = 0; n <= u_steps; n++) {
    vec2 Z = orbit(m);
    vec2 z = Z + d;
    float size = dot(z, z);
    if (size > ${f(ESCAPE2)}) {
      float logz = 0.5 * log(size);
      float mu = max(0.0, float(n + 1) - log2(logz / 0.6931471805599453));
      float slope = length(g);
      float dist = slope > 0.0 && slope < 1e37 ? sqrt(size) * logz / slope : 0.0;
      if (u_shading == 2) {
        colour = vec4(mix(INSIDE, vec3(${f(250 / 255)}), clamp(pow(dist / 24.0, 0.35), 0.0, 1.0)), 1.0);
        return;
      }
      if (u_shading == 1) mu = floor(mu);
      float t = log2(1.0 + max(0.0, mu - u_base) / 4.0) * ${f(CYCLES)};
      vec3 k = texelFetch(u_table, ivec2(int(fract(t) * ${f(TABLE_SIZE)}) % ${TABLE_SIZE}, 0), 0).rgb;
      colour = vec4(k * min(1.0, 0.25 + 0.75 * dist), 1.0);
      return;
    }
    // Largest components, not squares: a square would underflow in a deep view.
    if (max(abs(z.x), abs(z.y)) < max(abs(d.x), abs(d.y)) || m == end - 1) {
      d = z;
      m = u_restart;
      end = u_length;
      Z = orbit(m);
      z = Z + d;
    }
    vec2 s = 2.0 * Z + d;
    d = vec2(s.x * d.x - s.y * d.y, s.x * d.y + s.y * d.x) + e;
    g = 2.0 * vec2(z.x * g.x - z.y * g.y, z.x * g.y + z.y * g.x) + vec2(g0, 0.0);
    m++;
  }
}`;

interface Card {
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  at: (name: string) => WebGLUniformLocation | null;
  orbit: WebGLTexture;
  table: WebGLTexture;
  heldOrbit: Orbit | null;
  heldTable: Uint8Array | null;
}

let card: Card | null | undefined;

function openCard(): Card | null {
  if (card !== undefined && !(card && card.gl.isContextLost())) return card;
  card = null;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
    if (!gl) return null;
    const program = gl.createProgram()!;
    for (const [kind, source] of [
      [gl.VERTEX_SHADER, '#version 300 es\nin vec2 p;\nvoid main() { gl_Position = vec4(p, 0.0, 1.0); }'],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      if (process.env.NODE_ENV === 'development' && !gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.warn('Escape shader:', gl.getShaderInfoLog(shader));
    }
    gl.bindAttribLocation(program, 0, 'p');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const texture = (unit: number) => {
      const t = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
      for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
      return t;
    };
    const places = new Map<string, WebGLUniformLocation | null>();
    const at = (name: string) => {
      if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
      return places.get(name) ?? null;
    };
    const orbit = texture(0);
    const table = texture(1);
    gl.uniform1i(at('u_orbit'), 0);
    gl.uniform1i(at('u_table'), 1);
    gl.enable(gl.SCISSOR_TEST);
    card = { canvas, gl, at, orbit, table, heldOrbit: null, heldTable: null };
  } catch {
    card = null;
  }
  return card;
}

function load(c: Card, scene: Scene, orbit: Orbit, base: number, look: Look) {
  const { gl, at } = c;
  if (c.heldOrbit !== orbit) {
    const rows = Math.ceil(orbit.length / ORBIT_WIDTH);
    const data = new Float32Array(2 * ORBIT_WIDTH * rows);
    data.set(orbit.z);
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, ORBIT_WIDTH, rows, 0, gl.RG, gl.FLOAT, data);
    c.heldOrbit = orbit;
  }
  const table = colourTable(look.palette);
  if (c.heldTable !== table) {
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TABLE_SIZE, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, table);
    c.heldTable = table;
  }
  const { view, family, steps } = scene;
  gl.uniform1i(at('u_length'), orbit.length);
  gl.uniform1i(at('u_restart'), orbit.restart);
  gl.uniform1i(at('u_steps'), steps);
  gl.uniform1i(at('u_julia'), family.kind === 'julia' ? 1 : 0);
  gl.uniform1i(at('u_shallow'), family.kind === 'mandelbrot' && view.half > 1e-4 ? 1 : 0);
  gl.uniform1i(at('u_shading'), SHADINGS.indexOf(look.shading));
  gl.uniform2f(at('u_centre'), fromFixed(view.centre.re), fromFixed(view.centre.im));
  gl.uniform1f(at('u_base'), base);
}

/** Paint rows [from, to) of a w × h picture with the card and copy them, stretched, onto the canvas. */
function strip(c: Card, ctx: CanvasRenderingContext2D, scene: Scene, w: number, h: number, from: number, to: number) {
  const { gl, at, canvas } = c;
  // Grow only: resizing a WebGL canvas is slow, and a corner of a larger one serves as well.
  if (canvas.width < w) canvas.width = w;
  if (canvas.height < h) canvas.height = h;
  gl.viewport(0, 0, w, h);
  gl.scissor(0, h - to, w, to - from);
  gl.uniform2f(at('u_size'), w, h);
  gl.uniform1f(at('u_pixel'), (2 * scene.view.half) / w);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const [W, H] = [ctx.canvas.width, ctx.canvas.height];
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(canvas, 0, canvas.height - h + from, w, to - from, 0, (from * H) / h, W, ((to - from) * H) / h);
}

// Workers

interface Pool {
  workers: Worker[];
  /** Who is waiting for each job's rows. */
  waiting: Map<number, (m: FromWorker, worker: Worker) => void>;
  /** What each job does if the workers fail: it starts again without them. */
  failed: Map<number, () => void>;
}
let pool: Pool | null | undefined;
let jobs = 0;

function openPool(): Pool | null {
  if (pool !== undefined) return pool;
  pool = null;
  try {
    const count = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
    const p: Pool = { workers: [], waiting: new Map(), failed: new Map() };
    for (let i = 0; i < count; i++) {
      const w = new Worker(new URL('./escape.worker.ts', import.meta.url), { type: 'module' });
      w.onmessage = (e: MessageEvent<FromWorker>) => p.waiting.get(e.data.id)?.(e.data, w);
      // A worker that cannot load leaves the main thread to do the work, the pictures under way included.
      w.onerror = () => {
        if (pool === p) pool = null;
        const jobs = [...p.failed.values()];
        p.waiting.clear();
        p.failed.clear();
        for (const other of p.workers) other.terminate();
        for (const again of jobs) again();
      };
      p.workers.push(w);
    }
    pool = p;
  } catch {
    pool = null;
  }
  return pool;
}

function sheet(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = blankImage(w, h);
  return ctx && img ? { canvas, ctx, img } : null;
}

/**
 * Paint the scene over the whole canvas, coarsely at once and then sharply in slices. Returns a
 * function that stops the work, for when the view changes first.
 */
export function paintDeep(canvas: HTMLCanvasElement, scene: Scene, look: Look, onReport?: (r: PaintReport) => void): () => void {
  const ctx = canvas.getContext('2d');
  const { width: W, height: H } = canvas;
  if (!ctx || !W || !H) return () => {};
  const orbit = scene.plain ? null : referenceOrbit(scene.family, scene.view.centre, scene.steps);
  const { base, stuck } = sampleView(scene, W / H, orbit ?? undefined);
  const table = colourTable(look.palette);
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let frame = 0;
  /** Stops the second attempt, if there had to be one. */
  let restart = () => {};
  const report = (arithmetic: Arithmetic, done: boolean) => onReport?.({ arithmetic, done, stuck });

  const c = orbit && gpuCanHold(scene.view, W) ? openCard() : null;
  if (c && orbit) {
    // A slice of at most this many steps keeps each frame short on a modest card.
    const cost = (w: number) => w * scene.steps * (0.15 + stuck);
    const budget = 1.2e8;
    const run = (w: number, h: number, last: boolean) => {
      const rows = Math.max(4, Math.floor(budget / cost(w)));
      let row = 0;
      const next = () => {
        if (stopped) return;
        // The browser can take the graphics card away in the middle of a picture. Start again with whatever there is.
        if (c.gl.isContextLost()) {
          restart = paintDeep(canvas, scene, look, onReport);
          return;
        }
        load(c, scene, orbit, base, look);
        const to = Math.min(h, row + rows);
        strip(c, ctx, scene, w, h, row, to);
        row = to;
        if (row < h) frame = requestAnimationFrame(next);
        else if (!last) frame = requestAnimationFrame(() => run(W, H, true));
        else report('gpu', true);
      };
      next();
    };
    const cheap = cost(W) * H < budget * 1.5;
    report('gpu', false);
    if (cheap) run(W, H, true);
    else run(Math.ceil(W / 5), Math.ceil(H / 5), false);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      restart();
    };
  }

  const kind: Arithmetic = scene.plain ? 'double' : 'cpu';
  report(kind, false);
  const colourRows = (s: NonNullable<ReturnType<typeof sheet>>, row: number, rows: number, values: Float32Array) => {
    const w = s.canvas.width;
    for (let k = 0; k < rows * w; k++) shade(values[2 * k], values[2 * k + 1], base, table, look.shading, s.img.data, 4 * (row * w + k));
  };
  const show = (s: NonNullable<ReturnType<typeof sheet>>, row = 0, rows = s.canvas.height) => {
    s.ctx.putImageData(s.img, 0, 0, 0, row, s.canvas.width, rows);
    ctx.imageSmoothingEnabled = true;
    const k = H / s.canvas.height;
    ctx.drawImage(s.canvas, 0, row, s.canvas.width, rows, 0, row * k, W, rows * k);
  };
  let release = (): unknown => undefined;
  /** Each pass is a picture `w` wide; the coarse one is there in a moment. */
  const pass = (w: number, then?: () => void) => {
    const h = Math.max(2, Math.round((w * H) / W));
    const s = sheet(w, h);
    if (!s || stopped) return;
    // Asked for at every pass: the workers may have failed since the last one.
    const p = openPool();
    let row = 0;
    let left = h;
    const finish = () => (then ? then() : report(kind, true));
    if (p) {
      const id = ++jobs;
      const rows = Math.max(1, Math.min(8, Math.floor(6e6 / (w * scene.steps))));
      const ask = (worker: Worker) => {
        if (stopped || row >= h) return;
        const count = Math.min(rows, h - row);
        worker.postMessage({ id, row, rows: count } satisfies ToWorker);
        row += count;
      };
      const { waiting, failed, workers } = p;
      release = () => (waiting.delete(id), failed.delete(id));
      failed.set(id, () => {
        if (!stopped) pass(w, then);
      });
      waiting.set(id, (m, worker) => {
        if (stopped) return;
        colourRows(s, m.row, m.rows, m.values);
        show(s, m.row, m.rows);
        left -= m.rows;
        if (left <= 0) {
          release();
          show(s); // in one piece, or the edges of the strips show faintly
          finish();
        } else ask(worker);
      });
      for (const worker of workers) {
        worker.postMessage({ id, scene, orbit, width: w, height: h } satisfies ToWorker);
        ask(worker);
        ask(worker);
      }
      return;
    }
    const pixel = (2 * scene.view.half) / w;
    const follow = pixelFollower(scene, pixel, orbit ?? undefined);
    const out = new Float64Array(2);
    let k = 0;
    const slice = () => {
      const start = performance.now();
      while (k < w * h) {
        follow(((k % w) + 0.5 - w / 2) * pixel, (h / 2 - Math.floor(k / w) - 0.5) * pixel, out);
        shade(out[0], out[1], base, table, look.shading, s.img.data, 4 * k);
        k++;
        if (k % 32 === 0 && performance.now() - start > 12) break;
      }
      if (k < w * h) timer = setTimeout(slice, 0);
      else {
        show(s);
        finish();
      }
    };
    slice();
  };
  const sharp = Math.min(W, 720);
  pass(Math.min(sharp, 72), sharp > 72 ? () => (timer = setTimeout(() => pass(sharp), 30)) : undefined);
  return () => {
    stopped = true;
    release();
    clearTimeout(timer);
  };
}
