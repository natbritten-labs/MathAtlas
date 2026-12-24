import { phaseCss, type Palette } from '@/lib/complex/portrait';
import { edgeFade, launchPacket, maxStep, PlaneSolver, V_LIMIT, type Launch, type Scene } from '@/lib/quantum-mechanics/plane';
import { PLANE_DRAW, PLANE_REDUCE, PLANE_STEP, PLANE_VERTEX } from '@/lib/quantum-mechanics/plane-shaders';
import { H2M, HBAR } from '@/lib/quantum-mechanics/units';

/** What the picture shows: the whole of ψ (hue for phase) or only the density. */
export type Look = 'phase' | 'density';

/** Sums of the density over square blocks of cells, for cheap totals. */
export interface Coarse {
  nx: number;
  ny: number;
  /** Cells along the side of a block. */
  block: number;
  /** Probability in each block. */
  p: Float32Array;
  total: number;
}

export interface PlaneEngine {
  kind: 'gpu' | 'cpu';
  readonly dt: number;
  time: number;
  /** Send the scene again after it was painted on. */
  updateScene(): void;
  launch(p: Launch): void;
  step(n: number): void;
  draw(gain: number, look: Look, palette: Palette): void;
  coarse(): Coarse;
  /** |ψ|² in every cell, 1/nm². */
  density(): Float32Array;
  dispose(): void;
}

export interface EngineOptions {
  /** Width (nm) and strength (eV) of the absorbing edge; zero width makes the edges hard walls. */
  absorb: { width: number; strength: number };
}

const BLOCK = 8;

const rgb = (css: string): [number, number, number] => {
  const m = css.match(/\d+(\.\d+)?/g);
  return m ? [Number(m[0]), Number(m[1]), Number(m[2])] : [255, 255, 255];
};
const wheel = (palette: Palette) => Array.from({ length: 256 }, (_, i) => rgb(phaseCss((i / 256) * 2 * Math.PI, palette)));

/** True when this browser can compute with floating-point textures. Tried on a spare canvas. */
export function canUseGpu(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return false;
    const ok = !!gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return ok;
  } catch {
    return false;
  }
}

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, source);
  gl.compileShader(s);
  return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
}

export function gpuEngine(canvas: HTMLCanvasElement, scene: Scene, { absorb }: EngineOptions): PlaneEngine | null {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null;
  const { nx, ny, h, mass } = scene;
  const dt = maxStep(scene, V_LIMIT);
  const vs = compile(gl, gl.VERTEX_SHADER, PLANE_VERTEX);
  const link = (fragment: string) => {
    const fs = compile(gl, gl.FRAGMENT_SHADER, fragment);
    const p = gl.createProgram();
    if (!vs || !fs || !p) return null;
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.bindAttribLocation(p, 0, 'a_pos');
    gl.linkProgram(p);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    gl.useProgram(p);
    const at = (n: string) => gl.getUniformLocation(p, n);
    gl.uniform1i(at('u_psi'), 0);
    gl.uniform1i(at('u_scene'), 1);
    gl.uniform1i(at('u_wheel'), 2);
    gl.uniform2i(at('u_size'), nx, ny);
    return { p, at };
  };
  const stepper = link(PLANE_STEP);
  const reducer = link(PLANE_REDUCE);
  const drawer = link(PLANE_DRAW);
  if (!stepper || !reducer || !drawer) return null;

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const texture = (w: number, ht: number, data: Float32Array | null) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, ht, 0, gl.RGBA, gl.FLOAT, data);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    return t;
  };
  gl.activeTexture(gl.TEXTURE0);
  const psi = [texture(nx, ny, null), texture(nx, ny, null)];
  const rx = Math.ceil(nx / BLOCK);
  const ry = Math.ceil(ny / BLOCK);
  const small = texture(rx, ry, null);
  const target = (t: WebGLTexture | null) => {
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return f;
  };
  const frames = psi.map(target);
  const smallFrame = target(small);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return null;

  const fade = edgeFade(scene, dt, absorb.width, absorb.strength);
  const sceneData = new Float32Array(nx * ny * 4);
  gl.activeTexture(gl.TEXTURE1);
  const sceneTexture = texture(nx, ny, null);
  gl.activeTexture(gl.TEXTURE2);
  const wheelTexture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, wheelTexture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  let loaded: Palette | null = null;
  let now = 0;

  const run = (part: 0 | 1, factor: number) => {
    gl.useProgram(stepper.p);
    gl.viewport(0, 0, nx, ny);
    gl.uniform1i(stepper.at('u_part'), part);
    gl.uniform1f(stepper.at('u_f'), (factor * dt) / HBAR);
    gl.uniform1f(stepper.at('u_c'), H2M / mass / (h * h));
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, psi[now]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frames[1 - now]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    now = 1 - now;
  };
  const partAt = stepper.at('u_part');
  const factorAt = stepper.at('u_f');
  const cAt = stepper.at('u_c');

  const engine: PlaneEngine = {
    kind: 'gpu',
    dt,
    time: 0,
    updateScene() {
      for (let k = 0; k < nx * ny; k++) {
        sceneData[4 * k] = scene.V[k];
        sceneData[4 * k + 1] = scene.wall[k];
        sceneData[4 * k + 2] = fade[k];
        sceneData[4 * k + 3] = 1;
      }
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, sceneTexture);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, nx, ny, gl.RGBA, gl.FLOAT, sceneData);
    },
    launch(p) {
      const R = new Float32Array(nx * ny);
      const I = new Float32Array(nx * ny);
      launchPacket(scene, p, R, I);
      const data = new Float32Array(nx * ny * 4);
      for (let k = 0; k < nx * ny; k++) {
        data[4 * k] = R[k];
        data[4 * k + 1] = I[k];
        data[4 * k + 2] = I[k];
        data[4 * k + 3] = 1;
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, psi[now]);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, nx, ny, gl.RGBA, gl.FLOAT, data);
      // Put I half a step ahead of R, as plane.ts does.
      run(1, 0.5);
      engine.time = 0;
    },
    step(n) {
      gl.useProgram(stepper.p);
      gl.viewport(0, 0, nx, ny);
      gl.uniform1f(factorAt, dt / HBAR);
      gl.uniform1f(cAt, H2M / mass / (h * h));
      gl.activeTexture(gl.TEXTURE0);
      for (let s = 0; s < 2 * n; s++) {
        gl.uniform1i(partAt, s % 2);
        gl.bindTexture(gl.TEXTURE_2D, psi[now]);
        gl.bindFramebuffer(gl.FRAMEBUFFER, frames[1 - now]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        now = 1 - now;
      }
      engine.time += n * dt;
    },
    draw(gain, look, palette) {
      if (palette !== loaded) {
        const data = new Uint8Array(256 * 4);
        wheel(palette).forEach(([r, g, b], i) => data.set([r, g, b, 255], 4 * i));
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, wheelTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
        loaded = palette;
      }
      gl.useProgram(drawer.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(drawer.at('u_gain'), gain);
      gl.uniform1i(drawer.at('u_mode'), look === 'phase' ? 0 : 1);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, psi[now]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    coarse() {
      gl.useProgram(reducer.p);
      gl.uniform1i(reducer.at('u_block'), BLOCK);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, psi[now]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, smallFrame);
      gl.viewport(0, 0, rx, ry);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const raw = new Float32Array(rx * ry * 4);
      gl.readPixels(0, 0, rx, ry, gl.RGBA, gl.FLOAT, raw);
      const p = new Float32Array(rx * ry);
      let total = 0;
      for (let k = 0; k < p.length; k++) total += p[k] = raw[4 * k] * h * h;
      return { nx: rx, ny: ry, block: BLOCK, p, total };
    },
    density() {
      const raw = new Float32Array(nx * ny * 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frames[now]);
      gl.readPixels(0, 0, nx, ny, gl.RGBA, gl.FLOAT, raw);
      return Float32Array.from({ length: nx * ny }, (_, k) => Math.max(0, raw[4 * k] ** 2 + raw[4 * k + 1] * raw[4 * k + 2]));
    },
    dispose() {
      [...psi, small, sceneTexture, wheelTexture].forEach((t) => gl.deleteTexture(t));
      [...frames, smallFrame].forEach((f) => gl.deleteFramebuffer(f));
      [stepper, reducer, drawer].forEach(({ p }) => gl.deleteProgram(p));
      gl.deleteShader(vs);
      gl.deleteBuffer(buffer);
    },
  };
  engine.updateScene();
  return engine;
}

/** The same thing on the processor, drawn into a 2D canvas. */
export function cpuEngine(canvas: HTMLCanvasElement, scene: Scene, { absorb }: EngineOptions): PlaneEngine | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const { nx, ny, h, wall, V } = scene;
  const solver = new PlaneSolver(scene);
  solver.setAbsorber(absorb.width, absorb.strength);
  const image = new ImageData(nx, ny);
  const buffer = document.createElement('canvas');
  buffer.width = nx;
  buffer.height = ny;
  const im = new Float32Array(nx * ny);
  let table: [number, number, number][] = [];
  let loaded: Palette | null = null;
  return {
    kind: 'cpu',
    dt: solver.dt,
    get time() {
      return solver.time;
    },
    set time(t: number) {
      solver.time = t;
    },
    updateScene() {},
    launch: (p) => solver.launch(p),
    step: (n) => solver.step(n),
    draw(gain, look, palette) {
      if (palette !== loaded) {
        table = wheel(palette);
        loaded = palette;
      }
      solver.imaginary(im);
      const d = image.data;
      for (let k = 0; k < nx * ny; k++) {
        const o = 4 * k;
        d[o + 3] = 255;
        if (wall[k]) {
          d[o] = 148;
          d[o + 1] = 163;
          d[o + 2] = 184;
          continue;
        }
        const re = solver.R[k];
        const b = Math.min(1, gain * Math.hypot(re, im[k]));
        const c = look === 'phase' ? table[Math.floor((Math.atan2(im[k], re) / (2 * Math.PI) + 1) * 256) & 255] : [242, 247, 255];
        const v = V[k];
        const s = v === 0 ? 0 : Math.min(1, 0.45 + 1.2 * Math.abs(v));
        const ground = v > 0 ? [10 + 107 * s, 10 + 66 * s, 26 + 26 * s] : [10 + 15 * s, 10 + 61 * s, 26 + 102 * s];
        for (let j = 0; j < 3; j++) d[o + j] = ground[j] + (c[j] - ground[j]) * b;
      }
      buffer.getContext('2d')?.putImageData(image, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(buffer, 0, 0, canvas.width, canvas.height);
    },
    coarse() {
      const rx = Math.ceil(nx / BLOCK);
      const ry = Math.ceil(ny / BLOCK);
      const p = new Float32Array(rx * ry);
      const d = solver.density();
      let total = 0;
      for (let k = 0; k < d.length; k++) {
        const v = d[k] * h * h;
        p[Math.floor(Math.floor(k / nx) / BLOCK) * rx + Math.floor((k % nx) / BLOCK)] += v;
        total += v;
      }
      return { nx: rx, ny: ry, block: BLOCK, p, total };
    },
    density: () => solver.density(),
    dispose() {},
  };
}
