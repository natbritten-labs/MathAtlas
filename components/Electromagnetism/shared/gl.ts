/** The little of WebGL 2 the simulations need: full-screen passes between floating-point textures. */
import { FULL_VERTEX } from '@/lib/electromagnetism/fdtd-shaders';

export interface Pass {
  use(): void;
  at(name: string): WebGLUniformLocation | null;
  draw(target: WebGLFramebuffer | null, w: number, h: number): void;
}
export interface Gpu {
  gl: WebGL2RenderingContext;
  /** A fragment shader over the whole target. Samplers are bound to units by name. Null if it will not compile. */
  pass(fragment: string, samplers?: Record<string, number>): Pass | null;
  program(vertex: string, fragment: string): WebGLProgram | null;
  texture(w: number, h: number, data: Float32Array | null, linear?: boolean): WebGLTexture | null;
  frame(t: WebGLTexture | null): WebGLFramebuffer | null;
  bind(unit: number, t: WebGLTexture | null): void;
  dispose(): void;
}

/** True when this browser can compute with floating-point textures. Tried on a spare canvas. */
export function canCompute(): boolean {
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

export function makeGpu(canvas: HTMLCanvasElement): Gpu | null {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null;
  const textures: (WebGLTexture | null)[] = [];
  const frames: (WebGLFramebuffer | null)[] = [];
  const programs: WebGLProgram[] = [];
  const compile = (type: number, source: string) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const program = (vertex: string, fragment: string) => {
    const v = compile(gl.VERTEX_SHADER, vertex);
    const f = compile(gl.FRAGMENT_SHADER, fragment);
    const p = gl.createProgram();
    if (!v || !f || !p) return null;
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    gl.bindAttribLocation(p, 0, 'a_pos');
    gl.linkProgram(p);
    gl.deleteShader(v);
    gl.deleteShader(f);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    programs.push(p);
    return p;
  };
  const vao = gl.createVertexArray();
  const buffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return {
    gl,
    program,
    pass(fragment, samplers = {}) {
      const p = program(FULL_VERTEX, fragment);
      if (!p) return null;
      const where = new Map<string, WebGLUniformLocation | null>();
      const at = (name: string) => {
        if (!where.has(name)) where.set(name, gl.getUniformLocation(p, name));
        return where.get(name) ?? null;
      };
      gl.useProgram(p);
      for (const [name, unit] of Object.entries(samplers)) gl.uniform1i(at(name), unit);
      return {
        use: () => gl.useProgram(p),
        at,
        draw(target, w, h) {
          gl.useProgram(p);
          gl.bindVertexArray(vao);
          gl.bindFramebuffer(gl.FRAMEBUFFER, target);
          gl.viewport(0, 0, w, h);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
      };
    },
    texture(w, h, data, linear = false) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, linear ? gl.RGBA16F : gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, data);
      for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, linear ? gl.LINEAR : gl.NEAREST);
      for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
      textures.push(t);
      return t;
    },
    frame(t) {
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      frames.push(f);
      return f;
    },
    bind(unit, t) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
    },
    dispose() {
      textures.forEach((t) => gl.deleteTexture(t));
      frames.forEach((f) => gl.deleteFramebuffer(f));
      programs.forEach((p) => gl.deleteProgram(p));
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
    },
  };
}
