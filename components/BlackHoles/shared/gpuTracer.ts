import { colourTable } from '@/lib/black-holes/disk';
import { cameraFrame, SKY_MODES, type CameraSettings, type ShadeSettings } from '@/lib/black-holes/raytrace';
import { FRAGMENT_SHADER, VERTEX_SHADER } from '@/lib/black-holes/shader';

/**
 * The WebGL 2 ray tracer: one full-screen triangle whose fragment shader traces a light ray per
 * pixel (lib/black-holes/shader.ts). Returns null when the browser has no WebGL 2 or the shader
 * fails to compile, and the caller falls back to the CPU tracer.
 */
export interface GpuTracer {
  render(cam: CameraSettings, shade: ShadeSettings, width: number, height: number): void;
  /** RGBA of the last frame, top row first (as the CPU tracer writes it). */
  read(width: number, height: number): Uint8ClampedArray;
  dispose(): void;
}

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    if (process.env.NODE_ENV === 'development') console.warn('Black hole shader did not compile:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function createGpuTracer(canvas: HTMLCanvasElement): GpuTracer | null {
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, alpha: false });
  } catch {
    return null;
  }
  if (!gl) return null;
  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, 'a_pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const u = (name: string) => gl!.getUniformLocation(program, name);
  const U = {
    res: u('u_res'),
    pos: u('u_pos'),
    fwd: u('u_fwd'),
    right: u('u_right'),
    up: u('u_up'),
    tanHalf: u('u_tanHalf'),
    camR: u('u_camR'),
    diskOn: u('u_diskOn'),
    beam: u('u_beam'),
    sky: u('u_sky'),
    rIn: u('u_rIn'),
    rOut: u('u_rOut'),
    peakT: u('u_peakT'),
    exposure: u('u_exposure'),
    time: u('u_time'),
    galaxy: u('u_galaxy'),
    colours: u('u_colours'),
  };
  gl.uniform3fv(U.colours, colourTable());

  return {
    render(cam, shade, width, height) {
      if (!gl) return;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const fr = cameraFrame(cam);
      gl.viewport(0, 0, width, height);
      gl.uniform2f(U.res, width, height);
      gl.uniform3fv(U.pos, fr.pos);
      gl.uniform3fv(U.fwd, fr.forward);
      gl.uniform3fv(U.right, fr.right);
      gl.uniform3fv(U.up, fr.up);
      gl.uniform1f(U.tanHalf, fr.tanHalf);
      gl.uniform1f(U.camR, cam.r);
      gl.uniform1i(U.diskOn, shade.disk.on ? 1 : 0);
      gl.uniform1i(U.beam, shade.beaming ? 1 : 0);
      gl.uniform1i(U.sky, SKY_MODES.indexOf(shade.sky));
      gl.uniform1f(U.rIn, shade.disk.rIn);
      gl.uniform1f(U.rOut, shade.disk.rOut);
      gl.uniform1f(U.peakT, shade.peakTemperature);
      gl.uniform1f(U.exposure, shade.exposure);
      gl.uniform1f(U.time, shade.time);
      gl.uniform3fv(U.galaxy, shade.galaxy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    read(width, height) {
      const raw = new Uint8Array(width * height * 4);
      if (!gl) return new Uint8ClampedArray(raw.buffer);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, raw);
      // WebGL reads bottom row first; flip to top-first.
      const out = new Uint8ClampedArray(raw.length);
      const row = width * 4;
      for (let y = 0; y < height; y++) out.set(raw.subarray((height - 1 - y) * row, (height - y) * row), y * row);
      return out;
    },
    // The context itself is kept: a canvas has only one, and React may mount the same canvas again.
    dispose() {
      if (!gl) return;
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl = null;
    },
  };
}
