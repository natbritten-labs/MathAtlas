import { dabField, GLSL_HELPERS, newField, SAFE, sampleField, stepField, type Dab, type Field, type Rule } from '@/lib/pdes/field';

/** How a field is turned into a picture. */
export interface Look {
  /** Between 0 and 1, from the four numbers of the state `s` and of the material `m`. Written once for each kind of processor. */
  value: (s: ArrayLike<number>, at: number, m: ArrayLike<number>, o: readonly number[]) => number;
  glsl: string;
  /** 256 colours, four bytes each. */
  colours: Uint8Array;
  /** Light from the upper left on the slopes of the value: 0 is flat. */
  relief?: number;
  /** Painted over: a channel of the material, the band of values it stands for, a colour from 0 to 255 and an opacity. */
  tints?: readonly { channel: number; from: number; to: number; colour: readonly [number, number, number]; alpha: number }[];
  /** Lines of equal value, this many between 0 and 1. */
  lines?: number;
}
export interface Engine {
  kind: 'graphics card' | 'processor';
  nx: number;
  ny: number;
  step(p: readonly number[], n: number): void;
  dab(d: Dab): void;
  /** Replace everything. */
  load(f: Field): void;
  /** The numbers as they are now. */
  read(): Field;
  draw(look: Look, options: readonly number[]): void;
  close(): void;
}

const VERTEX = `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D state;
uniform sampler2D material;
uniform ivec2 size;
`;
const stepSource = (r: Rule) => `${HEAD}
uniform float P[12];
uniform int pass;
layout(location = 0) out vec4 result;
${GLSL_HELPERS}
vec4 next(vec4 c, vec4 n, vec4 s, vec4 e, vec4 w, vec4 mc, vec4 mn, vec4 ms, vec4 me, vec4 mw) {
  ${r.glsl}
}
ivec2 near(ivec2 a) { ${r.edge === 'wrap' ? 'return (a + size) % size;' : 'return clamp(a, ivec2(0), size - 1);'} }
void main() {
  ivec2 a = ivec2(gl_FragCoord.xy);
  ivec2 n = near(a + ivec2(0, -1)), s = near(a + ivec2(0, 1)), e = near(a + ivec2(1, 0)), w = near(a + ivec2(-1, 0));
  result = next(texelFetch(state, a, 0), texelFetch(state, n, 0), texelFetch(state, s, 0), texelFetch(state, e, 0), texelFetch(state, w, 0),
    texelFetch(material, a, 0), texelFetch(material, n, 0), texelFetch(material, s, 0), texelFetch(material, e, 0), texelFetch(material, w, 0));
}`;
const DAB = `${HEAD}
uniform sampler2D target;
uniform vec4 line;
uniform float radius;
uniform float add;
uniform vec4 colour;
uniform vec4 weight;
out vec4 result;
void main() {
  ivec2 a = ivec2(gl_FragCoord.xy);
  vec4 old = texelFetch(target, a, 0);
  vec2 p = vec2(a), v = line.zw - line.xy;
  float len = dot(v, v);
  float t = len > 0.0 ? clamp(dot(p - line.xy, v) / len, 0.0, 1.0) : 0.0;
  float q = length(p - line.xy - t * v) / radius;
  float k = add > 0.5 ? (q < 1.0 ? (1.0 - q * q) * (1.0 - q * q) : 0.0) : (q <= 1.0 ? 1.0 : 0.0);
  result = add > 0.5 ? old + k * weight * colour : old + k * weight * (colour - old);
}`;
const lookSource = (l: Look) => `${HEAD}
uniform sampler2D colours;
uniform vec2 screen;
uniform float O[4];
out vec4 result;
float value(vec4 s, vec4 m) { ${l.glsl} }
float at(ivec2 a) { a = clamp(a, ivec2(0), size - 1); return value(texelFetch(state, a, 0), texelFetch(material, a, 0)); }
// A cubic spline through the cells: smooth to the eye and to the light.
vec4 spline(float t) { float u = 1.0 - t; return vec4(u * u * u, 3.0 * t * t * t - 6.0 * t * t + 4.0, 3.0 * u * u * u - 6.0 * u * u + 4.0, t * t * t) / 6.0; }
vec4 slope(float t) { float u = 1.0 - t; return vec4(-u * u, 3.0 * t * t - 4.0 * t, -3.0 * u * u + 4.0 * u, t * t) / 2.0; }
void main() {
  vec2 p = vec2(gl_FragCoord.x, screen.y - gl_FragCoord.y) / screen * vec2(size) - 0.5;
  ivec2 b = ivec2(floor(p));
  vec2 f = p - floor(p);
  vec4 wx = spline(f.x), wy = spline(f.y), dx = slope(f.x), dy = slope(f.y);
  float v = 0.0; vec2 g = vec2(0.0);
  for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) {
    float q = at(b + ivec2(i - 1, j - 1));
    v += wx[i] * wy[j] * q;
    g += vec2(dx[i] * wy[j], wx[i] * dy[j]) * q;
  }
  vec3 c = texelFetch(colours, ivec2(clamp(v, 0.0, 1.0) * 255.0 + 0.5, 0), 0).rgb;
  ${l.lines ? `float z = v * float(${l.lines}); float d = abs(fract(z - 0.5) - 0.5) / max(1e-6, length(g) * float(${l.lines}) * float(size.x) / screen.x); c = mix(c, vec3(1.0), 0.35 * (1.0 - smoothstep(0.6, 1.6, d)));` : ''}
  ${l.relief ? `vec3 normal = normalize(vec3(-g * float(${l.relief.toFixed(3)}) * float(size.x) / 160.0, 1.0));
  float light = dot(normal, normalize(vec3(-0.5, -0.6, 0.75)));
  float shine = pow(max(0.0, dot(normal, normalize(vec3(-0.32, -0.42, 0.95)))), 40.0);
  c = c * (0.35 + 0.87 * max(0.0, light)) + 0.22 * shine * smoothstep(0.0, 0.05, length(g));` : ''}
  vec4 m = texelFetch(material, clamp(ivec2(floor(p + 0.5)), ivec2(0), size - 1), 0);
  ${(l.tints ?? []).map((t) => `if (m[${t.channel}] >= float(${t.from}) && m[${t.channel}] <= float(${t.to})) c = mix(c, vec3(${t.colour.map((v) => (v / 255).toFixed(4)).join(', ')}), ${t.alpha.toFixed(3)});`).join('\n  ')}
  result = vec4(c, 1.0);
}`;

/** The graphics card, drawing straight to `canvas`. Null if it lacks what is needed or gives other answers than the processor. */
export function gpuEngine(canvas: HTMLCanvasElement, rule: Rule, nx: number, ny: number, onLost: () => void): Engine | null {
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null;
  const programs = new Map<string, WebGLProgram | null>();
  const program = (source: string) => {
    if (programs.has(source)) return programs.get(source)!;
    const p = gl.createProgram()!;
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, source]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    const ok = gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
    programs.set(source, ok);
    return ok;
  };
  gl.bindVertexArray(gl.createVertexArray());
  const texture = () => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  let [state, spare, material, spareMaterial] = [texture(), texture(), texture(), texture()];
  const colours = texture();
  let coloursFor: Uint8Array | null = null;
  const target = gl.createFramebuffer();
  let [w, h] = [0, 0];
  const fill = (f: Field) => {
    [w, h] = [f.nx, f.ny];
    for (const [t, data] of [[state, f.state], [spare, null], [material, f.material], [spareMaterial, null]] as const) {
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, data);
    }
  };
  const bind = (p: WebGLProgram) => {
    gl.useProgram(p);
    gl.uniform1i(gl.getUniformLocation(p, 'state'), 0);
    gl.uniform1i(gl.getUniformLocation(p, 'material'), 1);
    gl.uniform2i(gl.getUniformLocation(p, 'size'), w, h);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, material);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, state);
  };
  const into = (t: WebGLTexture) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.viewport(0, 0, w, h);
  };
  let closed = false;
  const lost = (e: Event) => {
    e.preventDefault();
    if (!closed) onLost();
  };
  canvas.addEventListener('webglcontextlost', lost);
  const grab = (t: WebGLTexture) => {
    into(t);
    const out = new Float32Array(4 * w * h);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, out);
    return out;
  };
  const engine: Engine = {
    kind: 'graphics card',
    nx,
    ny,
    step(p, n) {
      const prog = program(stepSource(rule));
      if (!prog || gl.isContextLost()) return;
      bind(prog);
      const twelve = new Float32Array(12);
      twelve.set(p.slice(0, 12));
      gl.uniform1fv(gl.getUniformLocation(prog, 'P'), twelve);
      const pass = gl.getUniformLocation(prog, 'pass');
      for (let k = 0; k < n * rule.passes; k++) {
        into(spare);
        gl.uniform1i(pass, k % rule.passes);
        gl.bindTexture(gl.TEXTURE_2D, state);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        [state, spare] = [spare, state];
      }
    },
    dab(d) {
      const prog = program(DAB);
      if (!prog || gl.isContextLost()) return;
      const once = (from: WebGLTexture, to: WebGLTexture, colour: readonly number[], weight: readonly number[]) => {
        bind(prog);
        gl.uniform1i(gl.getUniformLocation(prog, 'target'), 0);
        gl.uniform4f(gl.getUniformLocation(prog, 'line'), d.from[0], d.from[1], d.to[0], d.to[1]);
        gl.uniform1f(gl.getUniformLocation(prog, 'radius'), d.radius);
        gl.uniform1f(gl.getUniformLocation(prog, 'add'), d.add ? 1 : 0);
        gl.uniform4fv(gl.getUniformLocation(prog, 'colour'), colour);
        gl.uniform4fv(gl.getUniformLocation(prog, 'weight'), weight);
        // Neither texture may be read while it is written.
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, from);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, from);
        into(to);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      if (d.stateWeight) {
        once(state, spare, d.state ?? [0, 0, 0, 0], d.stateWeight);
        [state, spare] = [spare, state];
      }
      if (d.materialWeight) {
        once(material, spareMaterial, d.material ?? [0, 0, 0, 0], d.materialWeight);
        [material, spareMaterial] = [spareMaterial, material];
      }
    },
    load: fill,
    read: () => ({ nx: w, ny: h, state: grab(state), material: grab(material), spare: new Float32Array(0) }),
    draw(look, o) {
      const prog = program(lookSource(look));
      if (!prog || gl.isContextLost()) return;
      if (coloursFor !== look.colours) {
        coloursFor = look.colours;
        gl.bindTexture(gl.TEXTURE_2D, colours);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, look.colours);
      }
      bind(prog);
      gl.uniform1i(gl.getUniformLocation(prog, 'colours'), 2);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, colours);
      gl.activeTexture(gl.TEXTURE0);
      const four = new Float32Array(4);
      four.set(o.slice(0, 4));
      gl.uniform1fv(gl.getUniformLocation(prog, 'O'), four);
      gl.uniform2f(gl.getUniformLocation(prog, 'screen'), canvas.width, canvas.height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    close() {
      closed = true;
      canvas.removeEventListener('webglcontextlost', lost);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
  // Trust it only if it agrees with the plain program.
  const plain = sampleField(28, 20);
  fill(plain);
  const p = SAFE[rule.name];
  engine.step(p, 4);
  const card = engine.read().state;
  stepField(plain, rule, p, 4);
  if (gl.getError() || card.some((v, i) => !(Math.abs(v - plain.state[i]) < 2e-3))) {
    engine.close();
    return null;
  }
  return engine;
}

/** The same on the processor, painting an ordinary canvas. */
export function cpuEngine(canvas: HTMLCanvasElement, rule: Rule, nx: number, ny: number): Engine {
  let field = newField(nx, ny);
  const small = document.createElement('canvas');
  const engine: Engine = {
    kind: 'processor',
    nx,
    ny,
    step: (p, n) => stepField(field, rule, p, n),
    dab: (d) => dabField(field, d),
    load: (f) => (field = { ...newField(f.nx, f.ny), state: f.state.slice(), material: f.material.slice() }),
    read: () => field,
    draw(look, o) {
      const ctx = canvas.getContext('2d');
      const sctx = small.getContext('2d');
      if (!ctx || !sctx) return;
      const { nx: w, ny: h, state, material } = field;
      if (small.width !== w || small.height !== h) [small.width, small.height] = [w, h];
      const image = sctx.createImageData(w, h);
      if (!image) return;
      const v = new Float32Array(w * h);
      for (let i = 0; i < v.length; i++) v[i] = look.value(state, 4 * i, material, o);
      const d = image.data;
      const steep = ((look.relief ?? 0) * w) / 160;
      for (let y = 0, i = 0; y < h; y++)
        for (let x = 0; x < w; x++, i++) {
          const k = 4 * Math.round(255 * (v[i] > 0 ? Math.min(1, v[i]) : 0));
          let [r, g, b] = [look.colours[k], look.colours[k + 1], look.colours[k + 2]];
          if (steep) {
            const gx = (steep * (v[x < w - 1 ? i + 1 : i] - v[x ? i - 1 : i])) / 2;
            const gy = (steep * (v[y < h - 1 ? i + w : i] - v[y ? i - w : i])) / 2;
            const light = 0.35 + 0.87 * Math.max(0, (0.5 * gx + 0.6 * gy + 0.75) / (1.083 * Math.sqrt(1 + gx * gx + gy * gy)));
            [r, g, b] = [r * light, g * light, b * light];
          }
          for (const t of look.tints ?? []) {
            const q = material[4 * i + t.channel];
            if (q >= t.from && q <= t.to) [r, g, b] = [r + t.alpha * (t.colour[0] - r), g + t.alpha * (t.colour[1] - g), b + t.alpha * (t.colour[2] - b)];
          }
          d[4 * i] = r;
          d[4 * i + 1] = g;
          d[4 * i + 2] = b;
          d[4 * i + 3] = 255;
        }
      sctx.putImageData(image, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
    },
    close() {},
  };
  return engine;
}
