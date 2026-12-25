/** A small neural network that names a shape drawn on an 8 × 8 pad, trained from scratch on made-up drawings. */
export const PAD = 8;
export const SHAPES = ['level line', 'upright line', 'slanting line', 'ring'] as const;
const HIDDEN = 16;

export interface Network {
  /** 64 × 16 and 16 × 4 tables of weights, along the rows, and the constant added to each output. */
  first: Float64Array;
  second: Float64Array;
  shift1: Float64Array;
  shift2: Float64Array;
}

/** A drawing of a shape: somewhere on the pad, with a few stray or missing squares. */
export function drawShape(kind: number, rand: () => number): number[] {
  const px = new Array<number>(PAD * PAD).fill(0);
  const dot = (x: number, y: number) => {
    if (x >= 0 && y >= 0 && x < PAD && y < PAD) px[y * PAD + x] = 1;
  };
  const pick = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
  const at = pick(0, PAD - 1);
  const [lo, hi] = [pick(0, 2), pick(5, 7)];
  if (kind === 0) for (let x = lo; x <= hi; x++) dot(x, at);
  else if (kind === 1) for (let y = lo; y <= hi; y++) dot(at, y);
  else if (kind === 2) {
    const shift = pick(-2, 2);
    const back = rand() < 0.5;
    for (let t = lo; t <= hi; t++) dot(back ? PAD - 1 - t : t, t + shift);
  } else {
    const r = 1.5 + rand() * 2;
    const [cx, cy] = [3.5 + (rand() - 0.5) * 2, 3.5 + (rand() - 0.5) * 2];
    for (let t = 0; t < 40; t++) dot(Math.round(cx + r * Math.cos((t * Math.PI) / 20)), Math.round(cy + r * Math.sin((t * Math.PI) / 20)));
  }
  return px.map((v) => (rand() < 0.02 ? 1 - v : v));
}

/** One pass: 64 × 16 multiplications, negative sums set to zero, then 16 × 4 more. */
export function readPad(net: Network, pad: readonly number[]): { hidden: number[]; shares: number[] } {
  const hidden = Array.from({ length: HIDDEN }, (_, h) => {
    let s = net.shift1[h];
    for (let i = 0; i < pad.length; i++) s += pad[i] * net.first[i * HIDDEN + h];
    return Math.max(0, s);
  });
  const scores = SHAPES.map((_, o) => hidden.reduce((s, v, h) => s + v * net.second[h * SHAPES.length + o], net.shift2[o]));
  const top = Math.max(...scores);
  const e = scores.map((s) => Math.exp(s - top));
  const total = e.reduce((s, v) => s + v, 0);
  return { hidden, shares: e.map((v) => v / total) };
}

/** Plain gradient descent, one drawing at a time. */
export function trainNetwork(rand: () => number, drawings = 6000): Network {
  const outs = SHAPES.length;
  const small = (n: number, size: number) => Float64Array.from({ length: n }, () => (rand() - 0.5) * size);
  const net: Network = { first: small(PAD * PAD * HIDDEN, 0.5), second: small(HIDDEN * outs, 0.7), shift1: new Float64Array(HIDDEN), shift2: new Float64Array(outs) };
  for (let t = 0; t < drawings; t++) {
    const kind = t % outs;
    const pad = drawShape(kind, rand);
    const { hidden, shares } = readPad(net, pad);
    const rate = 0.05 * (1 - (0.9 * t) / drawings);
    const miss = shares.map((s, o) => s - (o === kind ? 1 : 0));
    const back = hidden.map((v, h) => (v > 0 ? miss.reduce((s, d, o) => s + d * net.second[h * outs + o], 0) : 0));
    hidden.forEach((v, h) => miss.forEach((d, o) => (net.second[h * outs + o] -= rate * d * v)));
    miss.forEach((d, o) => (net.shift2[o] -= rate * d));
    back.forEach((d, h) => {
      if (!d) return;
      net.shift1[h] -= rate * d;
      for (let i = 0; i < pad.length; i++) if (pad[i]) net.first[i * HIDDEN + h] -= rate * d;
    });
  }
  return net;
}
