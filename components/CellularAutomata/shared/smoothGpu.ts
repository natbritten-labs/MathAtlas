import { kernelOf, newSmooth, stepSmooth, type SmoothRule, type SmoothWorld } from '@/lib/cellular-automata/lenia';

/** Something that moves a smooth world on. `cells` in the world are always up to date after `step`. */
export interface SmoothEngine {
  kind: 'graphics card' | 'processor';
  step(world: SmoothWorld, rule: SmoothRule, steps: number): void;
  close(): void;
}
export const cpuEngine: SmoothEngine = {
  kind: 'processor',
  step(world, rule, steps) {
    for (let k = 0; k < steps; k++) stepSmooth(world, rule);
  },
  close() {},
};
const VERTEX = `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const STEP = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D cells;
uniform sampler2D kernel;
uniform ivec2 size;
uniform int reach;
uniform vec3 rule;
out vec4 result;
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  float sum = 0.0;
  for (int y = -reach; y <= reach; y++) {
    for (int x = -reach; x <= reach; x++) {
      float w = texelFetch(kernel, ivec2(x + reach, y + reach), 0).r;
      if (w > 0.0) sum += w * texelFetch(cells, (at - ivec2(x, y) + size) % size, 0).r;
    }
  }
  float d = (sum - rule.x) / rule.y;
  float v = texelFetch(cells, at, 0).r + rule.z * (2.0 * exp(-0.5 * d * d) - 1.0);
  result = vec4(clamp(v, 0.0, 1.0), 0.0, 0.0, 1.0);
}`;

/**
 * The same step on the graphics card, where all cells are worked out at once. Returns null if WebGL 2 or its number textures
 * are missing, or if the first step differs from the one the processor works out.
 */
export function gpuEngine(onLost: () => void): SmoothEngine | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null;
  const compile = (type: number, source: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return s;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, STEP));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [uCells, uKernel, uSize, uReach, uRule] = ['cells', 'kernel', 'size', 'reach', 'rule'].map(at);
  gl.bindVertexArray(gl.createVertexArray());
  const texture = () => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const pair = [texture(), texture()];
  const kernel = texture();
  const target = gl.createFramebuffer();
  let made = '';
  let kernelFor = -1;
  let four = new Float32Array(0);
  let closed = false;
  const lost = (e: Event) => {
    e.preventDefault();
    if (!closed) onLost();
  };
  canvas.addEventListener('webglcontextlost', lost);
  const engine: SmoothEngine = {
    kind: 'graphics card',
    step(world, rule, steps) {
      if (gl.isContextLost()) return onLost();
      const { width: w, height: h, cells } = world;
      if (made !== `${w}x${h}`) {
        made = `${w}x${h}`;
        canvas.width = w;
        canvas.height = h;
        four = new Float32Array(w * h * 4);
        gl.bindTexture(gl.TEXTURE_2D, pair[1]);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, null);
      }
      const reach = Math.ceil(rule.radius);
      if (kernelFor !== rule.radius) {
        kernelFor = rule.radius;
        const side = 2 * reach + 1;
        const k = kernelOf(rule.radius);
        const data = new Float32Array(side * side);
        k.dx.forEach((dx, i) => (data[(k.dy[i] + reach) * side + dx + reach] = k.weight[i]));
        gl.bindTexture(gl.TEXTURE_2D, kernel);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, side, side, 0, gl.RED, gl.FLOAT, data);
      }
      for (let i = 0; i < cells.length; i++) four[4 * i] = cells[i];
      gl.bindTexture(gl.TEXTURE_2D, pair[0]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, four);
      gl.viewport(0, 0, w, h);
      gl.useProgram(program);
      gl.uniform1i(uCells, 0);
      gl.uniform1i(uKernel, 1);
      gl.uniform2i(uSize, w, h);
      gl.uniform1i(uReach, reach);
      gl.uniform3f(uRule, rule.middle, rule.spread, rule.dt);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, kernel);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      for (let k = 0; k < steps; k++) {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pair[(k + 1) % 2], 0);
        gl.bindTexture(gl.TEXTURE_2D, pair[k % 2]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, four);
      for (let i = 0; i < cells.length; i++) cells[i] = four[4 * i];
    },
    close() {
      closed = true;
      canvas.removeEventListener('webglcontextlost', lost);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
  // Trust it only if it agrees with the plain program.
  const [a, b] = [newSmooth(40, 36), newSmooth(40, 36)];
  for (let i = 0; i < a.cells.length; i++) a.cells[i] = b.cells[i] = i % 7 === 0 || i % 40 < 9 ? ((i * 37) % 100) / 100 : 0;
  const rule = { radius: 7, middle: 0.15, spread: 0.03, dt: 0.1 };
  engine.step(a, rule, 3);
  cpuEngine.step(b, rule, 3);
  if (gl.getError() || a.cells.some((v, i) => !(Math.abs(v - b.cells[i]) < 2e-3))) {
    engine.close();
    return null;
  }
  return engine;
}
