/** A full-screen WebGL 2 fragment shader with named uniforms, or null when the browser cannot give us one. */
export interface Painter {
  /** Set uniforms (number, vector or int with a leading "i:") and draw at this pixel size. */
  draw(width: number, height: number, uniforms: Readonly<Record<string, number | readonly number[]>>): void;
  /** Put an image on texture unit 0, sampler `u_image`. */
  image(source: TexImageSource): void;
  lost(): boolean;
  dispose(): void;
}
const VERTEX = `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

export function createPainter(canvas: HTMLCanvasElement, fragment: string): Painter | null {
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
  } catch {
    return null;
  }
  if (!gl) return null;
  const g = gl;
  const compile = (type: number, source: string) => {
    const s = g.createShader(type);
    if (!s) return null;
    g.shaderSource(s, source);
    g.compileShader(s);
    if (g.getShaderParameter(s, g.COMPILE_STATUS)) return s;
    if (process.env.NODE_ENV === 'development' && !g.isContextLost()) console.warn('Relativity shader did not compile:', g.getShaderInfoLog(s));
    return null;
  };
  const vs = compile(g.VERTEX_SHADER, VERTEX);
  const fs = compile(g.FRAGMENT_SHADER, fragment);
  const program = g.createProgram();
  if (!vs || !fs || !program) return null;
  g.attachShader(program, vs);
  g.attachShader(program, fs);
  g.linkProgram(program);
  if (!g.getProgramParameter(program, g.LINK_STATUS)) return null;
  g.useProgram(program);
  const buffer = g.createBuffer();
  g.bindBuffer(g.ARRAY_BUFFER, buffer);
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const loc = g.getAttribLocation(program, 'a_pos');
  g.enableVertexAttribArray(loc);
  g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
  const where = new Map<string, WebGLUniformLocation | null>();
  let texture: WebGLTexture | null = null;
  return {
    draw(width, height, uniforms) {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      g.viewport(0, 0, width, height);
      for (const [name, value] of Object.entries(uniforms)) {
        const whole = name.startsWith('i:');
        const key = whole ? name.slice(2) : name;
        if (!where.has(key)) where.set(key, g.getUniformLocation(program, key));
        const at = where.get(key)!;
        if (typeof value === 'number') {
          if (whole) g.uniform1i(at, value);
          else g.uniform1f(at, value);
        } else if (value.length === 2) g.uniform2fv(at, value as number[]);
        else if (value.length === 3) g.uniform3fv(at, value as number[]);
        else g.uniform4fv(at, value as number[]);
      }
      g.drawArrays(g.TRIANGLES, 0, 3);
    },
    image(source) {
      texture ??= g.createTexture();
      g.activeTexture(g.TEXTURE0);
      g.bindTexture(g.TEXTURE_2D, texture);
      g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, 1);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, source);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.MIRRORED_REPEAT);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.MIRRORED_REPEAT);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
      g.generateMipmap(g.TEXTURE_2D);
    },
    lost: () => g.isContextLost(),
    // The context itself is kept: a canvas has only one, and React may mount the same canvas again.
    dispose() {
      g.deleteBuffer(buffer);
      g.deleteProgram(program);
      g.deleteShader(vs);
      g.deleteShader(fs);
      if (texture) g.deleteTexture(texture);
    },
  };
}
