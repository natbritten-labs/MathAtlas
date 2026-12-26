import { canCompute, makeGpu } from '@/components/Electromagnetism/shared/gl';
import { CROWD_PAINT_SHADER, CROWD_START_SHADER, CROWD_STEP_SHADER, newCrowdPlane, paintCrowd, stepCrowdPlane, type PlaneView } from '@/lib/chaos/pendulums';

/** A square of pendulums, on the graphics card or on the processor. */
export interface Engine {
  side: number;
  release(view: PlaneView): void;
  step(n: number): void;
  paint(): void;
  /** Angles and speeds of the pendulum in column i, row j, counted from the bottom left. */
  read(i: number, j: number): ArrayLike<number>;
  dispose(): void;
}
export const GPU_SIDE = 1024;
const CPU_SIDE = 128;

function onCard(canvas: HTMLCanvasElement): Engine | null {
  canvas.width = canvas.height = GPU_SIDE;
  const gpu = makeGpu(canvas);
  if (!gpu) return null;
  const { gl } = gpu;
  const start = gpu.pass(CROWD_START_SHADER);
  const move = gpu.pass(CROWD_STEP_SHADER, { u_s: 0 });
  const paint = gpu.pass(CROWD_PAINT_SHADER, { u_s: 0 });
  const states = [0, 1].map(() => gpu.texture(GPU_SIDE, GPU_SIDE, null));
  const frames = states.map((t) => gpu.frame(t));
  if (!start || !move || !paint) {
    gpu.dispose();
    return null;
  }
  let now = 0;
  const one = new Float32Array(4);
  return {
    side: GPU_SIDE,
    release(v) {
      start.use();
      gl.uniform4f(start.at('u_view'), v.x, v.y, v.span, v.span);
      gl.uniform2f(start.at('u_size'), GPU_SIDE, GPU_SIDE);
      start.draw(frames[now], GPU_SIDE, GPU_SIDE);
    },
    step(n) {
      // Short batches, so that slow cards are not held up for long.
      for (let left = n; left > 0; left -= 4) {
        gpu.bind(0, states[now]);
        move.use();
        gl.uniform1i(move.at('u_n'), Math.min(4, left));
        move.draw(frames[1 - now], GPU_SIDE, GPU_SIDE);
        now = 1 - now;
      }
    },
    paint() {
      gpu.bind(0, states[now]);
      paint.use();
      gl.uniform2f(paint.at('u_size'), GPU_SIDE, GPU_SIDE);
      gl.uniform2f(paint.at('u_out'), GPU_SIDE, GPU_SIDE);
      paint.draw(null, GPU_SIDE, GPU_SIDE);
    },
    read(i, j) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, frames[now]);
      gl.readPixels(i, j, 1, 1, gl.RGBA, gl.FLOAT, one);
      return Array.from(one);
    },
    dispose: () => gpu.dispose(),
  };
}
function onProcessor(canvas: HTMLCanvasElement): Engine | null {
  canvas.width = canvas.height = CPU_SIDE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  let state = new Float32Array(4 * CPU_SIDE * CPU_SIDE);
  return {
    side: CPU_SIDE,
    release: (v) => (state = newCrowdPlane(v, CPU_SIDE, CPU_SIDE) as Float32Array<ArrayBuffer>),
    step: (n) => stepCrowdPlane(state, n),
    paint() {
      const image = ctx.createImageData(CPU_SIDE, CPU_SIDE);
      paintCrowd(state, CPU_SIDE, CPU_SIDE, image.data);
      ctx.putImageData(image, 0, 0);
    },
    read: (i, j) => state.subarray(4 * (j * CPU_SIDE + i), 4 * (j * CPU_SIDE + i) + 4),
    dispose() {},
  };
}
export const makeEngine = (canvas: HTMLCanvasElement): Engine | null => (canCompute() ? onCard(canvas) : null) ?? onProcessor(canvas);
