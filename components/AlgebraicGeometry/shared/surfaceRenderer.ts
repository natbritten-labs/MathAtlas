import { along, CUT_NORMAL, cross, dot, tracer, unit, type SurfaceShape, type Vec3 } from '@/lib/algebraic-geometry/surface';
import { lit, type Look } from '@/lib/algebraic-geometry/shade';
import { make, type Poly } from '@/lib/algebraic-geometry/poly';
import { qfrom } from '@/lib/algebraic-geometry/rational';
import { fragment, MAX_BALLS, MAX_LINES, VERTEX } from './surfaceShader';

export interface SceneLine {
  at: Vec3;
  dir: Vec3;
  /** Linear light, 0 to 1. */
  ink: Vec3;
  thick?: number;
}
interface SceneBall {
  at: Vec3;
  size: number;
  ink: Vec3;
}
export interface SurfaceScene {
  shape: SurfaceShape;
  coefficients: readonly number[];
  radius: number;
  look: Look;
  /** Everything beyond this distance along the cutting direction is removed. */
  cut?: number;
  cutNormal?: Vec3;
  /** 0 is solid, 1 hides the surface. */
  veil?: number;
  lines?: readonly SceneLine[];
  balls?: readonly SceneBall[];
}
export interface Camera {
  yaw: number;
  pitch: number;
  zoom: number;
}
const LENS = 0.42;
function cameraFrame({ yaw, pitch, zoom }: Camera, radius: number) {
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  const towards: Vec3 = [cp * cy, cp * sy, sp];
  const forward: Vec3 = [-towards[0], -towards[1], -towards[2]];
  const right: Vec3 = [-sy, cy, 0];
  const up = cross(right, forward);
  const distance = (radius * 2.65) / zoom;
  return { eye: along([0, 0, 0], towards, distance), right, up, forward };
}

export interface Painter {
  /** Draw at a share of full resolution; `fine` asks for smoothing as well. False when this painter cannot draw this surface. */
  paint: (scene: SurfaceScene, camera: Camera, scale: number, fine: boolean) => boolean;
  /** Milliseconds one frame takes at full resolution, measured. */
  cost: (scene: SurfaceScene, camera: Camera) => number;
  dispose: () => void;
}

const shapeKey = (s: SurfaceShape) => `${s.degree}|${s.exponents.join(';')}`;

/** Null when the browser gives no WebGL 2 context or refuses the shader. */
export function webglPainter(canvas: HTMLCanvasElement, first: SurfaceShape): Painter | null {
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
  } catch {
    return null;
  }
  if (!gl) return null;
  const g = gl;
  const programs = new Map<string, WebGLProgram | null>();
  const build = (shape: SurfaceShape): WebGLProgram | null => {
    const key = shapeKey(shape);
    const ready = programs.get(key);
    if (ready !== undefined) return ready;
    const p = g.createProgram();
    for (const [type, source] of [[g.VERTEX_SHADER, VERTEX], [g.FRAGMENT_SHADER, fragment(shape)]] as const) {
      const s = g.createShader(type);
      if (!s) return null;
      g.shaderSource(s, source);
      g.compileShader(s);
      g.attachShader(p, s);
      g.deleteShader(s);
    }
    g.bindAttribLocation(p, 0, 'a');
    g.linkProgram(p);
    const good = g.getProgramParameter(p, g.LINK_STATUS) ? p : null;
    if (programs.size > 6) {
      const [oldKey, old] = programs.entries().next().value!;
      g.deleteProgram(old);
      programs.delete(oldKey);
    }
    programs.set(key, good);
    return good;
  };
  if (!build(first)) return null;
  const buffer = g.createBuffer();
  g.bindBuffer(g.ARRAY_BUFFER, buffer);
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0);
  g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);

  const paint: Painter['paint'] = (scene, camera, scale, fine) => {
    // a lost context comes back on its own; a refused shader does not
    if (g.isContextLost()) return true;
    const p = build(scene.shape);
    if (!p) return g.isContextLost();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const [w, h] = [canvas.clientWidth, canvas.clientHeight].map((v) => Math.max(1, Math.round(v * dpr * scale)));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    g.viewport(0, 0, w, h);
    g.useProgram(p);
    const at = (n: string) => g.getUniformLocation(p, n);
    const f = cameraFrame(camera, scene.radius);
    g.uniform1fv(at('u'), Float32Array.from(scene.coefficients));
    g.uniform2f(at('size'), w, h);
    g.uniform3fv(at('eye'), f.eye);
    g.uniform3fv(at('rt'), f.right);
    g.uniform3fv(at('up'), f.up);
    g.uniform3fv(at('fw'), f.forward);
    g.uniform1f(at('radius'), scene.radius);
    g.uniform1f(at('cut'), scene.cut ?? 1e4);
    g.uniform3fv(at('CN'), scene.cutNormal ?? CUT_NORMAL);
    g.uniform1f(at('lens'), LENS);
    g.uniform1f(at('veil'), scene.veil ?? 0);
    g.uniform1i(at('samples'), fine ? 4 : 1);
    g.uniform3fv(at('outside'), scene.look.outside);
    g.uniform3fv(at('inside'), scene.look.inside);
    const lines = (scene.lines ?? []).slice(0, MAX_LINES);
    g.uniform1i(at('lineCount'), lines.length);
    if (lines.length) {
      g.uniform4fv(at('lineAt'), lines.flatMap((l) => [...l.at, (l.thick ?? 1) * 0.013 * scene.radius]));
      g.uniform4fv(at('lineDir'), lines.flatMap((l) => [...l.dir, 0]));
      g.uniform3fv(at('lineInk'), lines.flatMap((l) => l.ink));
    }
    const balls = (scene.balls ?? []).slice(0, MAX_BALLS);
    g.uniform1i(at('ballCount'), balls.length);
    if (balls.length) {
      g.uniform4fv(at('ball'), balls.flatMap((b) => [...b.at, b.size]));
      g.uniform3fv(at('ballInk'), balls.flatMap((b) => b.ink));
    }
    g.drawArrays(g.TRIANGLES, 0, 3);
    return true;
  };
  return {
    paint,
    cost: (scene, camera) => {
      const pixel = new Uint8Array(4);
      paint(scene, camera, 0.12, false); // the first draw also compiles
      g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, pixel);
      const t = performance.now();
      paint(scene, camera, 0.25, false);
      g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, pixel);
      return (performance.now() - t) * 16;
    },
    dispose: () => {
      programs.forEach((p) => g.deleteProgram(p));
      g.deleteBuffer(buffer);
      g.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

const asPoly = (s: SurfaceScene): Poly => make(3, s.shape.exponents.map((e, i) => ({ e, c: qfrom(s.coefficients[i] ?? 0) })));

/** One colour, 0 to 255, for one ray. Exported for the tests. */
function traceColour(ray: ReturnType<typeof tracer>, scene: SurfaceScene, o: Vec3, d: Vec3, view: ReturnType<typeof cameraFrame>): Vec3 {
  const inView = (n: Vec3): Vec3 => [dot(n, view.right), dot(n, view.up), -dot(n, view.forward)];
  let colour: Vec3 = [12, 11, 27];
  const veil = scene.veil ?? 0;
  const t = veil < 1 ? ray.hit(o, d, scene.radius, scene.cut, scene.cutNormal) : -1;
  if (t >= 0) {
    const g = ray.gradient(along(o, d, t));
    let n = Math.hypot(...g) > 0 ? unit(g) : ([-d[0], -d[1], -d[2]] as Vec3);
    const back = dot(n, d) > 0;
    if (back) n = [-n[0], -n[1], -n[2]];
    const c = lit(back ? scene.look.inside : scene.look.outside, inView(n), inView([-d[0], -d[1], -d[2]]));
    colour = colour.map((v, i) => c[i] * (1 - veil) + v * veil) as Vec3;
  }
  let best = Infinity;
  let over: Vec3 | null = null;
  for (const l of scene.lines ?? []) {
    const r = (l.thick ?? 1) * 0.013 * scene.radius;
    const w: Vec3 = [o[0] - l.at[0], o[1] - l.at[1], o[2] - l.at[2]];
    const [b1, e1] = [dot(d, l.dir), dot(l.dir, w)];
    const v = along(d, l.dir, -b1);
    const w1 = along(w, l.dir, -e1);
    const [qa, qb, qc] = [dot(v, v), dot(v, w1), dot(w1, w1) - r * r];
    const disc = qb * qb - qa * qc;
    if (disc <= 0 || qa < 1e-9) continue;
    const s = (-qb - Math.sqrt(disc)) / qa;
    const p = along(o, d, s);
    if (s <= 0 || s >= best || dot(p, p) > scene.radius ** 2 || (scene.cut !== undefined && dot(p, scene.cutNormal ?? CUT_NORMAL) > scene.cut)) continue;
    best = s;
    const q: Vec3 = [p[0] - l.at[0], p[1] - l.at[1], p[2] - l.at[2]];
    over = lit(l.ink, inView(unit(along(q, l.dir, -dot(q, l.dir)))), inView([-d[0], -d[1], -d[2]]));
  }
  for (const b of scene.balls ?? []) {
    const w: Vec3 = [o[0] - b.at[0], o[1] - b.at[1], o[2] - b.at[2]];
    const b1 = dot(d, w);
    const disc = b1 * b1 - dot(w, w) + b.size ** 2;
    const s = -b1 - Math.sqrt(disc);
    if (!(disc > 0) || s <= 0 || s >= best) continue;
    best = s;
    over = lit(b.ink, inView(unit(along(w, d, s))), inView([-d[0], -d[1], -d[2]]));
  }
  if (over) colour = t < 0 || best < t ? over : (colour.map((v, i) => v * 0.76 + over![i] * 0.24) as Vec3);
  return colour;
}

/** Draws in rounds, each finer than the last, a few milliseconds at a time, on an ordinary 2D canvas. */
export function processorPainter(canvas: HTMLCanvasElement): Painter | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last: { key: string; ray: ReturnType<typeof tracer> } | null = null;
  return {
    paint: (scene, camera) => {
      clearTimeout(timer);
      const [w, h] = [Math.max(1, canvas.clientWidth), Math.max(1, canvas.clientHeight)];
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const key = shapeKey(scene.shape) + scene.coefficients.join();
      if (last?.key !== key) last = { key, ray: tracer(asPoly(scene)) };
      const { ray } = last;
      const view = cameraFrame(camera, scene.radius);
      const rounds = [12, 6, 3, 2];
      let [round, y] = [0, 0];
      const work = () => {
        const until = performance.now() + 14;
        while (performance.now() < until) {
          const step = rounds[round];
          for (let x = 0; x < w; x += step) {
            const [qx, qy] = [(2 * (x + step / 2) - w) / Math.min(w, h), (h - 2 * (y + step / 2)) / Math.min(w, h)];
            const d = unit(along(along(view.forward, view.right, LENS * qx), view.up, LENS * qy));
            const c = traceColour(ray, scene, view.eye, d, view);
            ctx.fillStyle = `rgb(${c.map(Math.round).join()})`;
            ctx.fillRect(x, y, step, step);
          }
          y += step;
          if (y >= h) {
            y = 0;
            if (++round >= rounds.length) return;
          }
        }
        timer = setTimeout(work, 0);
      };
      work();
      return true;
    },
    cost: () => 1e4,
    dispose: () => clearTimeout(timer),
  };
}
