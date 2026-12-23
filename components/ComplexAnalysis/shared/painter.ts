/**
 * Paints phase portraits onto ordinary 2D canvases. One hidden WebGL 2 context serves every
 * portrait on the page: browsers drop the oldest context once about a dozen are open, and a lesson
 * can hold more portraits than that. Without WebGL 2, or when single precision runs out, the
 * processor paints instead.
 */
import type { Complex } from '@/lib/complex/arithmetic';
import type { Formula } from '@/lib/complex/formula';
import { gpuResolves, paintRows, portraitFragment, PORTRAIT_VERTEX, type Paintable, type Shading, type View } from '@/lib/complex/portrait';

interface Card {
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  vertex: WebGLShader;
  programs: Map<string, { program: WebGLProgram; at: (name: string) => WebGLUniformLocation | null } | null>;
}

let card: Card | null | undefined;
const PROGRAM_LIMIT = 24;

function openCard(): Card | null {
  if (card !== undefined && !(card && card.gl.isContextLost())) return card;
  card = null;
  if (typeof document === 'undefined') return null;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
    const vertex = gl?.createShader(gl.VERTEX_SHADER);
    if (!gl || !vertex) return null;
    gl.shaderSource(vertex, PORTRAIT_VERTEX);
    gl.compileShader(vertex);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    card = { canvas, gl, vertex, programs: new Map() };
  } catch {
    card = null;
  }
  return card;
}

function programFor(c: Card, f: Formula) {
  const source = portraitFragment(f.program);
  const known = c.programs.get(source);
  if (known !== undefined) return known;
  const { gl } = c;
  const fragment = gl.createShader(gl.FRAGMENT_SHADER);
  const program = gl.createProgram();
  let entry: { program: WebGLProgram; at: (name: string) => WebGLUniformLocation | null } | null = null;
  if (fragment && program) {
    gl.shaderSource(fragment, source);
    gl.compileShader(fragment);
    gl.attachShader(program, c.vertex);
    gl.attachShader(program, fragment);
    gl.bindAttribLocation(program, 0, 'a_pos');
    gl.linkProgram(program);
    gl.deleteShader(fragment);
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const places = new Map<string, WebGLUniformLocation | null>();
      entry = {
        program,
        at: (name) => {
          if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
          return places.get(name) ?? null;
        },
      };
    } else {
      if (process.env.NODE_ENV === 'development') console.warn('Portrait shader:', gl.getProgramInfoLog(program), gl.getShaderInfoLog(fragment));
      gl.deleteProgram(program);
    }
  }
  if (c.programs.size >= PROGRAM_LIMIT) {
    const [oldest, old] = c.programs.entries().next().value!;
    if (old) gl.deleteProgram(old.program);
    c.programs.delete(oldest);
  }
  c.programs.set(source, entry);
  return entry;
}

/** Paint with the graphics card. False if it cannot: no WebGL, or a shader it refuses. */
function paintOnCard(ctx: CanvasRenderingContext2D, f: Formula, params: readonly Complex[], view: View, shading: Shading): boolean {
  const c = openCard();
  if (!c) return false;
  const p = programFor(c, f);
  if (!p) return false;
  const { gl, canvas } = c;
  const { width, height } = ctx.canvas;
  // Grow only: resizing a WebGL canvas is slow, and a corner of a larger one serves as well.
  if (canvas.width < width) canvas.width = width;
  if (canvas.height < height) canvas.height = height;
  gl.viewport(0, 0, width, height);
  gl.useProgram(p.program);
  gl.uniform2f(p.at('u_centre'), view.re, view.im);
  gl.uniform2f(p.at('u_size'), width, height);
  gl.uniform1f(p.at('u_pixel'), (2 * view.half) / width);
  gl.uniform1i(p.at('u_palette'), shading.palette === 'wheel' ? 0 : 1);
  gl.uniform1i(p.at('u_contours'), shading.contours ? 1 : 0);
  if (f.program.params.length) gl.uniform2fv(p.at('u_param'), f.program.params.flatMap((_, k) => [params[k]?.re ?? 0, params[k]?.im ?? 0]));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (gl.isContextLost()) return false;
  ctx.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
  return true;
}

/**
 * Paint a portrait over the whole canvas. The processor's version starts coarse and sharpens in
 * short slices, so typing and dragging stay quick; the returned function stops it.
 */
export function paintPortrait(canvas: HTMLCanvasElement, paint: Paintable, params: readonly Complex[], view: View, shading: Shading): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx || !canvas.width || !canvas.height) return () => {};
  if (typeof paint !== 'function' && gpuResolves(view, canvas.width) && paintOnCard(ctx, paint, params, view, shading)) return () => {};
  const f = typeof paint === 'function' ? paint : (re: number, im: number) => paint.at(re, im, params);
  const sheet = (across: number) => {
    const w = Math.max(2, Math.min(canvas.width, across));
    const h = Math.max(2, Math.round((w * canvas.height) / canvas.width));
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const o = off.getContext('2d');
    return o ? { w, h, off, o, img: o.createImageData(w, h) } : null;
  };
  const show = (s: NonNullable<ReturnType<typeof sheet>>) => {
    s.o.putImageData(s.img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(s.off, 0, 0, canvas.width, canvas.height);
  };
  const coarse = sheet(120);
  if (!coarse) return () => {};
  paintRows(f, view, coarse.w, coarse.h, shading, coarse.img.data);
  show(coarse);
  let timer = setTimeout(() => {
    const fine = sheet(560);
    if (!fine) return;
    let row = 0;
    const slice = () => {
      const start = performance.now();
      while (row < fine.h && performance.now() - start < 10) {
        paintRows(f, view, fine.w, fine.h, shading, fine.img.data, row, row + 1);
        row++;
      }
      if (row < fine.h) timer = setTimeout(slice, 0);
      else show(fine);
    };
    slice();
  }, 90);
  return () => clearTimeout(timer);
}
