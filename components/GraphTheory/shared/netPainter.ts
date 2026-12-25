/** Draws a network of many thousand vertices: on the graphics card where there is one, and on a plain canvas where there is not. */

export interface Net {
  n: number;
  x: Float32Array;
  y: Float32Array;
  /** Ends of the edges, two by two. */
  ends: Uint32Array;
  /** Red, green, blue and opacity of each vertex, 0 to 255, and its radius in pixels. */
  colour: Uint8Array;
  size: Float32Array;
  /** Colour of each edge, four numbers per edge; or one colour for all. */
  edgeColour: Uint8Array;
}

export interface View {
  /** The point of the network in the middle of the frame, and pixels per unit. */
  cx: number;
  cy: number;
  scale: number;
}

const DOTS = `attribute vec2 p; attribute vec4 c; attribute float s; uniform vec4 v; uniform vec2 f; uniform float d; varying vec4 k; varying float r;
void main() { vec2 q = (p - v.xy) * v.z; gl_Position = vec4(q.x / f.x * 2.0, -q.y / f.y * 2.0, 0.0, 1.0); r = s * d; gl_PointSize = 2.0 * r + 2.0; k = c; }`;
const DOT = `precision mediump float; varying vec4 k; varying float r;
void main() { float d = length(gl_PointCoord - 0.5) * (2.0 * r + 2.0); float a = clamp(r - d + 0.5, 0.0, 1.0) * k.a; gl_FragColor = vec4(k.rgb * a, a); }`;
const LINES = `attribute vec2 p; attribute vec4 c; uniform vec4 v; uniform vec2 f; varying vec4 k;
void main() { vec2 q = (p - v.xy) * v.z; gl_Position = vec4(q.x / f.x * 2.0, -q.y / f.y * 2.0, 0.0, 1.0); k = c; }`;
const LINE = `precision mediump float; varying vec4 k; void main() { gl_FragColor = vec4(k.rgb * k.a, k.a); }`;

export type Painter = (net: Net, view: View, width: number, height: number, ratio: number) => void;

function withCard(canvas: HTMLCanvasElement): Painter | null {
  const gl = canvas.getContext('webgl', { antialias: true, premultipliedAlpha: true, alpha: false });
  if (!gl) return null;
  const program = (vs: string, fs: string) => {
    const p = gl.createProgram();
    for (const [kind, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(kind);
      if (!s || !p) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
      gl.attachShader(p, s);
    }
    gl.linkProgram(p!);
    return gl.getProgramParameter(p!, gl.LINK_STATUS) ? p : null;
  };
  const [dots, lines] = [program(DOTS, DOT), program(LINES, LINE)];
  if (!dots || !lines) return null;
  const buffers = Array.from({ length: 5 }, () => gl.createBuffer());
  const put = (p: WebGLProgram, name: string, k: number, data: Float32Array | Uint8Array, each: number) => {
    const at = gl.getAttribLocation(p, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[k]);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, each, data instanceof Uint8Array ? gl.UNSIGNED_BYTE : gl.FLOAT, data instanceof Uint8Array, 0, 0);
  };
  let points = new Float32Array(0);
  let ends = new Float32Array(0);
  let tints = new Uint8Array(0);
  return (net, view, width, height, ratio) => {
    if (gl.isContextLost()) return;
    const m = net.ends.length;
    if (points.length !== 2 * net.n) points = new Float32Array(2 * net.n);
    if (ends.length !== 2 * m) [ends, tints] = [new Float32Array(2 * m), new Uint8Array(4 * m)];
    for (let v = 0; v < net.n; v++) {
      points[2 * v] = net.x[v];
      points[2 * v + 1] = net.y[v];
    }
    const each = net.edgeColour.length > 4;
    for (let i = 0; i < m; i++) {
      const v = net.ends[i];
      ends[2 * i] = net.x[v];
      ends[2 * i + 1] = net.y[v];
      const e = each ? 4 * (i >> 1) : 0;
      for (let c = 0; c < 4; c++) tints[4 * i + c] = net.edgeColour[e + c];
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(10 / 255, 10 / 255, 26 / 255, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const set = (p: WebGLProgram) => {
      gl.useProgram(p);
      gl.uniform4f(gl.getUniformLocation(p, 'v'), view.cx, view.cy, view.scale, 0);
      gl.uniform2f(gl.getUniformLocation(p, 'f'), width, height);
    };
    for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i);
    if (m) {
      set(lines);
      put(lines, 'p', 0, ends, 2);
      put(lines, 'c', 1, tints, 4);
      gl.drawArrays(gl.LINES, 0, m);
      for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i);
    }
    set(dots);
    gl.uniform1f(gl.getUniformLocation(dots, 'd'), ratio);
    put(dots, 'p', 2, points, 2);
    put(dots, 'c', 3, net.colour, 4);
    put(dots, 's', 4, net.size, 1);
    gl.drawArrays(gl.POINTS, 0, net.n);
  };
}

function withoutCard(canvas: HTMLCanvasElement): Painter | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return (net, view, width, height, ratio) => {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, width, height);
    const [px, py] = [(v: number) => width / 2 + (net.x[v] - view.cx) * view.scale, (v: number) => height / 2 + (net.y[v] - view.cy) * view.scale];
    const css = (a: Uint8Array, at: number) => `rgba(${a[at]}, ${a[at + 1]}, ${a[at + 2]}, ${(a[at + 3] / 255).toFixed(3)})`;
    // One path for each run of edges of the same colour.
    ctx.lineWidth = 0.8;
    const each = net.edgeColour.length > 4;
    let now = '';
    for (let i = 0; i < net.ends.length; i += 2) {
      const c = each ? css(net.edgeColour, 2 * i) : now || css(net.edgeColour, 0);
      if (c !== now) {
        if (now) ctx.stroke();
        ctx.beginPath();
        ctx.strokeStyle = now = c;
      }
      ctx.moveTo(px(net.ends[i]), py(net.ends[i]));
      ctx.lineTo(px(net.ends[i + 1]), py(net.ends[i + 1]));
    }
    if (now) ctx.stroke();
    for (let v = 0; v < net.n; v++) {
      if (!net.colour[4 * v + 3]) continue;
      ctx.fillStyle = css(net.colour, 4 * v);
      ctx.beginPath();
      ctx.arc(px(v), py(v), Math.max(0.5, net.size[v]), 0, 2 * Math.PI);
      ctx.fill();
    }
  };
}

export const painter = (canvas: HTMLCanvasElement): Painter | null => withCard(canvas) ?? withoutCard(canvas);
