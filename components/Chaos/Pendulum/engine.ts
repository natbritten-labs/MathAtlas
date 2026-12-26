import { canCompute, makeGpu } from '@/components/Electromagnetism/shared/gl';
import { CROWD_PAINT_SHADER, CROWD_START_SHADER, CROWD_STEP_SHADER, newCrowdPlane, paintCrowd, stepCrowdPlane, WHOLE_PLANE, type PlaneView } from '@/lib/chaos/pendulums';

/** A square of pendulums, on the graphics card or on the processor. */
export interface Engine {
  side: number;
  card: boolean;
  /** Steps that can be done in one frame without holding up the page. */
  most: number;
  release(view: PlaneView): void;
  step(n: number): void;
  paint(): void;
  /** Angles and speeds of the pendulum in column i, row j, counted from the bottom left. */
  read(i: number, j: number): ArrayLike<number>;
  dispose(): void;
}
/** A million pendulums if the card can take it, fewer if not. */
const CARD_SIDES = [1024, 512, 256];
const CPU_SIDE = 128;
const BATCH = 4;
/** Longest that one batch of steps may take, in milliseconds. */
const PATIENCE = 14;

/** Works on a canvas of its own and copies the picture over, so that the visible one stays usable if the card gives up. */
function onCard(ctx: CanvasRenderingContext2D, side: number, onLost: () => void): Engine | null {
  const hidden = document.createElement('canvas');
  hidden.width = hidden.height = side;
  const gpu = makeGpu(hidden);
  if (!gpu) return null;
  const { gl } = gpu;
  const start = gpu.pass(CROWD_START_SHADER);
  const move = gpu.pass(CROWD_STEP_SHADER, { u_s: 0 });
  const paint = gpu.pass(CROWD_PAINT_SHADER, { u_s: 0 });
  const states = [0, 1].map(() => gpu.texture(side, side, null));
  const frames = states.map((t) => gpu.frame(t));
  const drop = () => {
    hidden.removeEventListener('webglcontextlost', onLost);
    gpu.dispose();
    // Browsers keep only a handful of these; hand it back at once.
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  if (!start || !move || !paint) {
    drop();
    return null;
  }
  hidden.addEventListener('webglcontextlost', onLost);
  let now = 0;
  const one = new Float32Array(4);
  const engine: Engine = {
    side,
    card: true,
    most: 16,
    release(v) {
      start.use();
      gl.uniform4f(start.at('u_view'), v.x, v.y, v.span, v.span);
      gl.uniform2f(start.at('u_size'), side, side);
      start.draw(frames[now], side, side);
    },
    step(n) {
      // Short batches, so that slow cards are not held up for long.
      for (let left = n; left > 0; left -= BATCH) {
        gpu.bind(0, states[now]);
        move.use();
        gl.uniform1i(move.at('u_n'), Math.min(BATCH, left));
        move.draw(frames[1 - now], side, side);
        now = 1 - now;
      }
    },
    paint() {
      gpu.bind(0, states[now]);
      paint.use();
      gl.uniform2f(paint.at('u_size'), side, side);
      gl.uniform2f(paint.at('u_out'), side, side);
      paint.draw(null, side, side);
      ctx.drawImage(hidden, 0, 0);
    },
    read(i, j) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, frames[now]);
      gl.readPixels(i, j, 1, 1, gl.RGBA, gl.FLOAT, one);
      return Array.from(one);
    },
    dispose: drop,
  };
  return engine;
}
/** Time for one batch of steps. The first batch only gets the card ready. Reading a pixel back waits for the card to finish. */
function batchTime(e: Engine): number {
  e.release(WHOLE_PLANE);
  e.step(BATCH);
  e.read(0, 0);
  const from = performance.now();
  e.step(BATCH);
  e.read(0, 0);
  return performance.now() - from;
}
function onProcessor(ctx: CanvasRenderingContext2D): Engine {
  let state = new Float32Array(4 * CPU_SIDE * CPU_SIDE);
  return {
    side: CPU_SIDE,
    card: false,
    most: 6,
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
/** The best engine that this device can run smoothly. `onLost` is called if the graphics card drops out later. */
export function makeEngine(canvas: HTMLCanvasElement, onLost: () => void, card = canCompute()): Engine | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  let found: Engine | null = null;
  let hopeless = Infinity;
  for (const side of card ? CARD_SIDES : []) {
    if (side >= hopeless) continue;
    const e = onCard(ctx, side, onLost);
    if (!e) break;
    const time = batchTime(e);
    if (time > PATIENCE && side !== CARD_SIDES[CARD_SIDES.length - 1]) {
      e.dispose();
      // A quarter of the pendulums takes about a quarter of the time, so a very slow card need not try the next size.
      if (time > 6 * PATIENCE && side / 2 > CARD_SIDES[CARD_SIDES.length - 1]) hopeless = side / 2;
      continue;
    }
    e.most = BATCH * Math.max(1, Math.min(4, Math.floor((2 * PATIENCE) / Math.max(1, time))));
    found = e;
    break;
  }
  found ??= onProcessor(ctx);
  canvas.width = canvas.height = found.side;
  return found;
}
