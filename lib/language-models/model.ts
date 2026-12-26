/**
 * A small GPT-style transformer (Vaswani and others, 2017; Radford and others, 2018 and 2019), written out in full.
 *
 * Every demo in the module that claims to show a transformer runs this code. The layout is the common "pre-norm" one:
 *
 *   x₀ = token vector + position vector
 *   for each layer:  x ← x + Attention(LayerNorm(x));  x ← x + MLP(LayerNorm(x))
 *   logits = LayerNorm(x) · (token vectors)ᵀ          (the input and output tables are tied)
 *
 * Attention is causal and multi-headed with scale 1/√(head size); the MLP is d → hidden → d with the tanh form of GELU;
 * no linear layer has a bias. `scripts/train-language-model.py` trains the same architecture, and a test checks that
 * both give the same logits for the bundled weights.
 *
 * Weights are stored as (inputs × outputs), row-major, so a layer is y = x·W with x a row vector.
 */

export interface ModelConfig {
  vocab: number;
  /** Longest context, in tokens. */
  context: number;
  /** Width of the residual stream. */
  width: number;
  layers: number;
  heads: number;
  /** Width of each MLP's hidden layer. */
  hidden: number;
}

export type Floats = Float32Array | Float64Array;

export interface Block {
  ln1g: Floats;
  ln1b: Floats;
  wq: Floats;
  wk: Floats;
  wv: Floats;
  wo: Floats;
  ln2g: Floats;
  ln2b: Floats;
  w1: Floats;
  w2: Floats;
}

/** Name and shape of every parameter tensor, in storage order. */
export function parameterShapes(c: ModelConfig): { name: string; shape: number[] }[] {
  const out = [
    { name: 'wte', shape: [c.vocab, c.width] },
    { name: 'wpe', shape: [c.context, c.width] },
  ];
  for (let l = 0; l < c.layers; l++) {
    out.push(
      { name: `h${l}.ln1.g`, shape: [c.width] },
      { name: `h${l}.ln1.b`, shape: [c.width] },
      { name: `h${l}.wq`, shape: [c.width, c.width] },
      { name: `h${l}.wk`, shape: [c.width, c.width] },
      { name: `h${l}.wv`, shape: [c.width, c.width] },
      { name: `h${l}.wo`, shape: [c.width, c.width] },
      { name: `h${l}.ln2.g`, shape: [c.width] },
      { name: `h${l}.ln2.b`, shape: [c.width] },
      { name: `h${l}.w1`, shape: [c.width, c.hidden] },
      { name: `h${l}.w2`, shape: [c.hidden, c.width] },
    );
  }
  out.push({ name: 'lnf.g', shape: [c.width] }, { name: 'lnf.b', shape: [c.width] });
  return out;
}

export function parameterCount(c: ModelConfig): number {
  return parameterShapes(c).reduce((s, p) => s + p.shape.reduce((a, b) => a * b, 1), 0);
}

const EPS = 1e-5;
const GELU_C = Math.sqrt(2 / Math.PI);

/** The smooth ramp x·Φ(x), by the usual tanh approximation (as in GPT-2). */
export function gelu(x: number): number {
  return 0.5 * x * (1 + Math.tanh(GELU_C * (x + 0.044715 * x * x * x)));
}

function geluGrad(x: number): number {
  const u = GELU_C * (x + 0.044715 * x * x * x);
  const t = Math.tanh(u);
  return 0.5 * (1 + t) + 0.5 * x * (1 - t * t) * GELU_C * (1 + 3 * 0.044715 * x * x);
}

/** out (n×m) = a (n×k) · w (k×m), overwriting out. */
function matmul(a: Floats, w: Floats, out: Floats, n: number, k: number, m: number, aOff = 0, outOff = 0): void {
  out.fill(0, outOff, outOff + n * m);
  for (let i = 0; i < n; i++) {
    const ao = aOff + i * k;
    const oo = outOff + i * m;
    for (let p = 0; p < k; p++) {
      const av = a[ao + p];
      if (av === 0) continue;
      const wo = p * m;
      for (let j = 0; j < m; j++) out[oo + j] += av * w[wo + j];
    }
  }
}

/** dA (n×k) += dOut (n×m) · wᵀ */
function matmulBackInput(dOut: Floats, w: Floats, dA: Floats, n: number, k: number, m: number): void {
  for (let i = 0; i < n; i++) {
    const oo = i * m;
    for (let p = 0; p < k; p++) {
      const wo = p * m;
      let s = 0;
      for (let j = 0; j < m; j++) s += dOut[oo + j] * w[wo + j];
      dA[i * k + p] += s;
    }
  }
}

/** dW (k×m) += aᵀ (k×n) · dOut (n×m) */
function matmulBackWeight(a: Floats, dOut: Floats, dW: Floats, n: number, k: number, m: number): void {
  for (let i = 0; i < n; i++) {
    const ao = i * k;
    const oo = i * m;
    for (let p = 0; p < k; p++) {
      const av = a[ao + p];
      if (av === 0) continue;
      const wo = p * m;
      for (let j = 0; j < m; j++) dW[wo + j] += av * dOut[oo + j];
    }
  }
}

/** Layer normalisation of each row; keeps the normalised rows and 1/σ for the backward pass. */
function layerNorm(x: Floats, g: Floats, b: Floats, out: Floats, xhat: Floats, rstd: Floats, n: number, d: number): void {
  for (let i = 0; i < n; i++) {
    const o = i * d;
    let mean = 0;
    for (let j = 0; j < d; j++) mean += x[o + j];
    mean /= d;
    let v = 0;
    for (let j = 0; j < d; j++) v += (x[o + j] - mean) ** 2;
    const r = 1 / Math.sqrt(v / d + EPS);
    rstd[i] = r;
    for (let j = 0; j < d; j++) {
      const h = (x[o + j] - mean) * r;
      xhat[o + j] = h;
      out[o + j] = h * g[j] + b[j];
    }
  }
}

function layerNormBack(dOut: Floats, xhat: Floats, rstd: Floats, g: Floats, dx: Floats, dg: Floats | null, db: Floats | null, n: number, d: number): void {
  for (let i = 0; i < n; i++) {
    const o = i * d;
    let s1 = 0;
    let s2 = 0;
    for (let j = 0; j < d; j++) {
      const dh = dOut[o + j] * g[j];
      s1 += dh;
      s2 += dh * xhat[o + j];
      if (dg) dg[j] += dOut[o + j] * xhat[o + j];
      if (db) db[j] += dOut[o + j];
    }
    s1 /= d;
    s2 /= d;
    for (let j = 0; j < d; j++) dx[o + j] += rstd[i] * (dOut[o + j] * g[j] - s1 - xhat[o + j] * s2);
  }
}

/** What one head passes to a later one through the stream; heads are numbered layer × heads + head. */
export interface Wire {
  from: number;
  to: number;
  input: 'q' | 'k' | 'v';
}

/** Options that change a forward pass, for experiments. */
export interface ForwardOptions {
  /** Heads to switch off, as layer × heads + head: their output is replaced by zeros. */
  ablate?: ReadonlySet<number>;
  /** Leave out the position vectors. */
  noPositions?: boolean;
  /** Keep everything the demos draw: residual streams, attention, head outputs, MLP activations. */
  trace?: boolean;
  /** Replace the residual stream entering layer `layer` at position `position` by `vector` (activation patching). */
  patch?: { layer: number; position: number; vector: ArrayLike<number> };
  /**
   * Cut wires between heads (path patching): head `to` forms its queries, keys or values from the stream as it would be
   * if head `from`, in an earlier layer, wrote only its average over the text. That includes what the MLPs between
   * them make of the write. Everything else still sees the real write.
   */
  cut?: readonly Wire[];
  /** Heads (layer × heads + head) whose output is replaced by its average over the positions of the text. */
  flatten?: ReadonlySet<number>;
  /** Replace head outputs (layer × heads + head) at every position by these T × headSize values. */
  headPatch?: ReadonlyMap<number, Floats>;
}

export interface Trace {
  /** residual[l] is the stream entering layer l (T × width); residual[layers] is the final one. */
  residual: Floats[];
  /** Attention weights, attention[l][h] is T × T (row t: where position t looks). */
  attention: Floats[][];
  /** Each head's output written into the stream, after the output map: headWrite[l][h] is T × width. */
  headWrite: Floats[][];
  /** Each head's output before the output map, T × headSize (for patching). */
  headOut: Floats[][];
  /** Each MLP's write into the stream, T × width. */
  mlpWrite: Floats[];
  /** MLP hidden activations after GELU, T × hidden. */
  neurons: Floats[];
  /** The final normalisation's 1/σ at each position. */
  finalRstd: Floats;
}

interface LayerCache {
  xIn: Floats;
  a: Floats;
  ahat: Floats;
  arstd: Floats;
  q: Floats;
  k: Floats;
  v: Floats;
  p: Floats; // heads × T × T
  o: Floats;
  xMid: Floats;
  bn: Floats;
  bhat: Floats;
  brstd: Floats;
  u: Floats;
  gel: Floats;
}

export class Model {
  readonly data: Floats;
  readonly wte: Floats;
  readonly wpe: Floats;
  readonly blocks: Block[] = [];
  readonly lnfg: Floats;
  readonly lnfb: Floats;
  readonly headSize: number;
  private readonly views = new Map<string, Floats>();

  constructor(
    readonly config: ModelConfig,
    data?: Floats,
  ) {
    if (config.width % config.heads !== 0) throw new Error('width must be a multiple of heads');
    const n = parameterCount(config);
    this.data = data ?? new Float32Array(n);
    if (this.data.length !== n) throw new Error(`expected ${n} parameters, got ${this.data.length}`);
    let at = 0;
    for (const p of parameterShapes(config)) {
      const size = p.shape.reduce((a, b) => a * b, 1);
      this.views.set(p.name, this.data.subarray(at, at + size));
      at += size;
    }
    const v = (name: string) => this.views.get(name)!;
    this.wte = v('wte');
    this.wpe = v('wpe');
    for (let l = 0; l < config.layers; l++) {
      this.blocks.push({
        ln1g: v(`h${l}.ln1.g`),
        ln1b: v(`h${l}.ln1.b`),
        wq: v(`h${l}.wq`),
        wk: v(`h${l}.wk`),
        wv: v(`h${l}.wv`),
        wo: v(`h${l}.wo`),
        ln2g: v(`h${l}.ln2.g`),
        ln2b: v(`h${l}.ln2.b`),
        w1: v(`h${l}.w1`),
        w2: v(`h${l}.w2`),
      });
    }
    this.lnfg = v('lnf.g');
    this.lnfb = v('lnf.b');
    this.headSize = config.width / config.heads;
  }

  view(name: string): Floats {
    const v = this.views.get(name);
    if (!v) throw new Error(`no parameter ${name}`);
    return v;
  }

  private alloc(n: number): Floats {
    return this.data instanceof Float64Array ? new Float64Array(n) : new Float32Array(n);
  }

  /** Small random weights in the usual way: normal(0, 0.02), output maps scaled by 1/√(2·layers), norms at 1. */
  initialise(rand: () => number): this {
    const normal = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
    const fill = (a: Floats, s: number) => {
      for (let i = 0; i < a.length; i++) a[i] = normal() * s;
    };
    const proj = 0.02 / Math.sqrt(2 * this.config.layers);
    fill(this.wte, 0.02);
    fill(this.wpe, 0.01);
    for (const b of this.blocks) {
      b.ln1g.fill(1);
      b.ln1b.fill(0);
      b.ln2g.fill(1);
      b.ln2b.fill(0);
      fill(b.wq, 0.02);
      fill(b.wk, 0.02);
      fill(b.wv, 0.02);
      fill(b.wo, proj);
      fill(b.w1, 0.02);
      fill(b.w2, proj);
    }
    this.lnfg.fill(1);
    this.lnfb.fill(0);
    return this;
  }

  /** The residual stream x₀: token vector plus position vector. */
  private embed(tokens: ArrayLike<number>, opts: ForwardOptions): Floats {
    const { width: d, context } = this.config;
    const T = tokens.length;
    if (T > context) throw new Error(`at most ${context} tokens`);
    const x = this.alloc(T * d);
    for (let t = 0; t < T; t++) {
      const id = tokens[t];
      if (!(id >= 0 && id < this.config.vocab)) throw new Error(`token ${id} is outside the vocabulary`);
      for (let j = 0; j < d; j++) x[t * d + j] = this.wte[id * d + j] + (opts.noPositions ? 0 : this.wpe[t * d + j]);
    }
    return x;
  }

  /**
   * Run one sequence through the model. Returns the logits for every position (T × vocab), the trace if asked for,
   * and the per-layer cache that `backward` needs.
   */
  forward(tokens: ArrayLike<number>, opts: ForwardOptions = {}): { logits: Floats; trace?: Trace; caches: LayerCache[]; final: { xhat: Floats; rstd: Floats; x: Floats } } {
    const { width: d, heads: H, hidden: M, layers: L, vocab: V } = this.config;
    const hs = this.headSize;
    const T = tokens.length;
    let x = this.embed(tokens, opts);
    const scale = 1 / Math.sqrt(hs);
    const caches: LayerCache[] = [];
    const trace: Trace | undefined = opts.trace
      ? { residual: [], attention: [], headWrite: [], headOut: [], mlpWrite: [], neurons: [], finalRstd: this.alloc(T) }
      : undefined;
    const streams = new Map<string, Floats>();
    for (let l = 0; l < L; l++) {
      const b = this.blocks[l];
      if (opts.patch && opts.patch.layer === l) {
        const { position, vector } = opts.patch;
        for (let j = 0; j < d; j++) x[position * d + j] = vector[j];
      }
      if (trace) trace.residual.push(x.slice());
      const c: LayerCache = {
        xIn: x,
        a: this.alloc(T * d),
        ahat: this.alloc(T * d),
        arstd: this.alloc(T),
        q: this.alloc(T * d),
        k: this.alloc(T * d),
        v: this.alloc(T * d),
        p: this.alloc(H * T * T),
        o: this.alloc(T * d),
        xMid: this.alloc(T * d),
        bn: this.alloc(T * d),
        bhat: this.alloc(T * d),
        brstd: this.alloc(T),
        u: this.alloc(T * M),
        gel: this.alloc(T * M),
      };
      layerNorm(x, b.ln1g, b.ln1b, c.a, c.ahat, c.arstd, T, d);
      matmul(c.a, b.wq, c.q, T, d, d);
      matmul(c.a, b.wk, c.k, T, d, d);
      matmul(c.a, b.wv, c.v, T, d, d);
      if (opts.cut?.length) this.cutWires(l, tokens, c, opts, streams);
      const headWrites: Floats[] = [];
      const headOuts: Floats[] = [];
      const atts: Floats[] = [];
      for (let h = 0; h < H; h++) {
        const off = h * hs;
        const P = c.p.subarray(h * T * T, (h + 1) * T * T);
        const off2 = l * H + h;
        const off_ablate = opts.ablate?.has(off2);
        for (let t = 0; t < T; t++) {
          let max = -Infinity;
          for (let s = 0; s <= t; s++) {
            let dot = 0;
            for (let j = 0; j < hs; j++) dot += c.q[t * d + off + j] * c.k[s * d + off + j];
            dot *= scale;
            P[t * T + s] = dot;
            if (dot > max) max = dot;
          }
          let sum = 0;
          for (let s = 0; s <= t; s++) {
            const e = Math.exp(P[t * T + s] - max);
            P[t * T + s] = e;
            sum += e;
          }
          for (let s = 0; s <= t; s++) P[t * T + s] /= sum;
          if (off_ablate) continue;
          for (let s = 0; s <= t; s++) {
            const w = P[t * T + s];
            for (let j = 0; j < hs; j++) c.o[t * d + off + j] += w * c.v[s * d + off + j];
          }
        }
        const patched = opts.headPatch?.get(off2);
        if (patched) for (let t = 0; t < T; t++) for (let j = 0; j < hs; j++) c.o[t * d + off + j] = patched[t * hs + j];
        if (opts.flatten?.has(off2))
          for (let j = off; j < off + hs; j++) {
            let mean = 0;
            for (let t = 0; t < T; t++) mean += c.o[t * d + j] / T;
            for (let t = 0; t < T; t++) c.o[t * d + j] = mean;
          }
        if (trace) {
          atts.push(P.slice());
          const ho = this.alloc(T * hs);
          for (let t = 0; t < T; t++) for (let j = 0; j < hs; j++) ho[t * hs + j] = c.o[t * d + off + j];
          headOuts.push(ho);
          headWrites.push(this.headWrite(c.o, b, h, T));
        }
      }
      if (trace) {
        trace.attention.push(atts);
        trace.headWrite.push(headWrites);
        trace.headOut.push(headOuts);
      }
      matmul(c.o, b.wo, c.xMid, T, d, d);
      for (let i = 0; i < T * d; i++) c.xMid[i] += x[i];
      layerNorm(c.xMid, b.ln2g, b.ln2b, c.bn, c.bhat, c.brstd, T, d);
      matmul(c.bn, b.w1, c.u, T, d, M);
      for (let i = 0; i < T * M; i++) c.gel[i] = gelu(c.u[i]);
      const next = this.alloc(T * d);
      matmul(c.gel, b.w2, next, T, M, d);
      if (trace) {
        trace.mlpWrite.push(next.slice());
        trace.neurons.push(c.gel.slice());
      }
      for (let i = 0; i < T * d; i++) next[i] += c.xMid[i];
      caches.push(c);
      x = next;
    }
    if (trace) trace.residual.push(x.slice());
    const fin = this.alloc(T * d);
    const fhat = this.alloc(T * d);
    const frstd = this.alloc(T);
    layerNorm(x, this.lnfg, this.lnfb, fin, fhat, frstd, T, d);
    if (trace) trace.finalRstd.set(frstd);
    const logits = this.alloc(T * V);
    for (let t = 0; t < T; t++)
      for (let v = 0; v < V; v++) {
        let s = 0;
        for (let j = 0; j < d; j++) s += fin[t * d + j] * this.wte[v * d + j];
        logits[t * V + v] = s;
      }
    return { logits, trace, caches, final: { xhat: fhat, rstd: frstd, x: fin } };
  }

  /** What head h writes into the stream: its slice of the mixed values times its rows of the output map. */
  private headWrite(o: Floats, b: Block, h: number, T: number): Floats {
    const d = this.config.width;
    const hs = this.headSize;
    const w = this.alloc(T * d);
    for (let t = 0; t < T; t++)
      for (let j = h * hs; j < (h + 1) * hs; j++) {
        const ov = o[t * d + j];
        if (ov === 0) continue;
        for (let m = 0; m < d; m++) w[t * d + m] += ov * b.wo[j * d + m];
      }
    return w;
  }

  /**
   * Recompute the queries, keys or values of layer l's heads whose wires from earlier heads are cut, by reading them
   * off the stream of a second run in which those earlier heads write only their average.
   */
  private cutWires(l: number, ids: ArrayLike<number>, c: LayerCache, opts: ForwardOptions, streams: Map<string, Floats>): void {
    const { width: d, heads: H } = this.config;
    const hs = this.headSize;
    const T = ids.length;
    const b = this.blocks[l];
    for (let h = 0; h < H; h++)
      for (const input of ['q', 'k', 'v'] as const) {
        const from = [...new Set(opts.cut!.filter((e) => e.to === l * H + h && e.input === input && e.from < l * H).map((e) => e.from))].sort((x, y) => x - y);
        if (!from.length) continue;
        const key = `${l}:${from.join()}`;
        let seen = streams.get(key);
        if (!seen) {
          seen = this.forward(ids, { ...opts, cut: undefined, trace: true, flatten: new Set(from) }).trace!.residual[l];
          streams.set(key, seen);
        }
        const a = this.alloc(T * d);
        layerNorm(seen, b.ln1g, b.ln1b, a, this.alloc(T * d), this.alloc(T), T, d);
        const all = this.alloc(T * d);
        matmul(a, input === 'q' ? b.wq : input === 'k' ? b.wk : b.wv, all, T, d, d);
        for (let t = 0; t < T; t++) for (let j = h * hs; j < (h + 1) * hs; j++) c[input][t * d + j] = all[t * d + j];
      }
  }

  /** Logits for one residual vector, through the final normalisation and the unembedding (the "logit lens"). */
  unembed(vec: ArrayLike<number>): Float64Array<ArrayBuffer> {
    const { width: d, vocab: V } = this.config;
    let mean = 0;
    for (let j = 0; j < d; j++) mean += vec[j];
    mean /= d;
    let s2 = 0;
    for (let j = 0; j < d; j++) s2 += (vec[j] - mean) ** 2;
    const r = 1 / Math.sqrt(s2 / d + EPS);
    const n = new Float64Array(d);
    for (let j = 0; j < d; j++) n[j] = (vec[j] - mean) * r * this.lnfg[j] + this.lnfb[j];
    const out = new Float64Array(V);
    for (let v = 0; v < V; v++) {
      let s = 0;
      for (let j = 0; j < d; j++) s += n[j] * this.wte[v * d + j];
      out[v] = s;
    }
    return out;
  }

  /**
   * How much a piece of the residual stream adds to the final logit of `token` at a position whose final
   * normalisation had 1/σ = `rstd`. With σ held fixed the final normalisation is linear, so these pieces add up
   * exactly to the logit, less the constant from the normalisation's bias (`biasLogit`).
   */
  directLogit(piece: ArrayLike<number>, rstd: number, token: number): number {
    const d = this.config.width;
    let mean = 0;
    for (let j = 0; j < d; j++) mean += piece[j];
    mean /= d;
    let s = 0;
    for (let j = 0; j < d; j++) s += (piece[j] - mean) * rstd * this.lnfg[j] * this.wte[token * d + j];
    return s;
  }

  biasLogit(token: number): number {
    const d = this.config.width;
    let s = 0;
    for (let j = 0; j < d; j++) s += this.lnfb[j] * this.wte[token * d + j];
    return s;
  }

  /**
   * Mean cross-entropy (in nats) of predicting each next token, and its gradient added into `grad` (same layout as
   * `data`). Each sequence predicts tokens 1…n from 0…n−1. `mask`, if given, weights each predicted position
   * (1 counts, 0 ignores). Layers below `trainFrom` are frozen: no gradient reaches them or the embeddings.
   */
  lossAndGradient(
    sequences: readonly ArrayLike<number>[],
    grad: Floats | null,
    options: { masks?: readonly ArrayLike<number>[]; trainFrom?: number } = {},
  ): number {
    const { width: d, heads: H, hidden: M, layers: L, vocab: V } = this.config;
    const hs = this.headSize;
    const scale = 1 / Math.sqrt(hs);
    const trainFrom = options.trainFrom ?? 0;
    let weightTotal = 0;
    for (let i = 0; i < sequences.length; i++) {
      const n = sequences[i].length - 1;
      const m = options.masks?.[i];
      for (let t = 0; t < n; t++) weightTotal += m ? m[t] : 1;
    }
    if (weightTotal === 0) return 0;
    let loss = 0;
    const gv = grad ? new Model(this.config, grad) : null;
    for (let si = 0; si < sequences.length; si++) {
      const seq = sequences[si];
      const T = seq.length - 1;
      if (T < 1) continue;
      const input = Array.prototype.slice.call(seq, 0, T) as number[];
      const mask = options.masks?.[si];
      const { logits, caches, final } = this.forward(input);
      // Loss and d(logits).
      const dlog = this.alloc(T * V);
      for (let t = 0; t < T; t++) {
        const w = (mask ? mask[t] : 1) / weightTotal;
        if (w === 0) continue;
        let max = -Infinity;
        for (let v = 0; v < V; v++) max = Math.max(max, logits[t * V + v]);
        let sum = 0;
        for (let v = 0; v < V; v++) sum += Math.exp(logits[t * V + v] - max);
        const target = seq[t + 1];
        loss += w * (Math.log(sum) + max - logits[t * V + target]);
        if (!gv) continue;
        for (let v = 0; v < V; v++) dlog[t * V + v] = (w * Math.exp(logits[t * V + v] - max)) / sum;
        dlog[t * V + target] -= w;
      }
      if (!gv) continue;
      // Unembedding (tied with the token table).
      const dfin = this.alloc(T * d);
      for (let t = 0; t < T; t++)
        for (let v = 0; v < V; v++) {
          const g = dlog[t * V + v];
          if (g === 0) continue;
          for (let j = 0; j < d; j++) {
            dfin[t * d + j] += g * this.wte[v * d + j];
            if (trainFrom === 0) gv.wte[v * d + j] += g * final.x[t * d + j];
          }
        }
      let dx = this.alloc(T * d);
      layerNormBack(dfin, final.xhat, final.rstd, this.lnfg, dx, gv.lnfg, gv.lnfb, T, d);
      for (let l = L - 1; l >= trainFrom; l--) {
        const b = this.blocks[l];
        const gb = gv.blocks[l];
        const c = caches[l];
        // x_out = xMid + gelu(LN2(xMid) W1) W2
        const dgel = this.alloc(T * M);
        matmulBackInput(dx, b.w2, dgel, T, M, d);
        matmulBackWeight(c.gel, dx, gb.w2, T, M, d);
        for (let i = 0; i < T * M; i++) dgel[i] *= geluGrad(c.u[i]);
        const dbn = this.alloc(T * d);
        matmulBackInput(dgel, b.w1, dbn, T, d, M);
        matmulBackWeight(c.bn, dgel, gb.w1, T, d, M);
        const dmid = dx.slice();
        layerNormBack(dbn, c.bhat, c.brstd, b.ln2g, dmid, gb.ln2g, gb.ln2b, T, d);
        // xMid = xIn + o Wo
        const dO = this.alloc(T * d);
        matmulBackInput(dmid, b.wo, dO, T, d, d);
        matmulBackWeight(c.o, dmid, gb.wo, T, d, d);
        const dq = this.alloc(T * d);
        const dk = this.alloc(T * d);
        const dvv = this.alloc(T * d);
        const dP = new Float64Array(T);
        for (let h = 0; h < H; h++) {
          const off = h * hs;
          const P = c.p.subarray(h * T * T, (h + 1) * T * T);
          for (let t = 0; t < T; t++) {
            // o_t = Σ_s P[t,s] v_s
            let dot = 0;
            for (let s = 0; s <= t; s++) {
              let g = 0;
              for (let j = 0; j < hs; j++) {
                g += dO[t * d + off + j] * c.v[s * d + off + j];
                dvv[s * d + off + j] += P[t * T + s] * dO[t * d + off + j];
              }
              dP[s] = g;
              dot += g * P[t * T + s];
            }
            for (let s = 0; s <= t; s++) {
              const dsc = P[t * T + s] * (dP[s] - dot) * scale;
              if (dsc === 0) continue;
              for (let j = 0; j < hs; j++) {
                dq[t * d + off + j] += dsc * c.k[s * d + off + j];
                dk[s * d + off + j] += dsc * c.q[t * d + off + j];
              }
            }
          }
        }
        const da = this.alloc(T * d);
        matmulBackInput(dq, b.wq, da, T, d, d);
        matmulBackInput(dk, b.wk, da, T, d, d);
        matmulBackInput(dvv, b.wv, da, T, d, d);
        matmulBackWeight(c.a, dq, gb.wq, T, d, d);
        matmulBackWeight(c.a, dk, gb.wk, T, d, d);
        matmulBackWeight(c.a, dvv, gb.wv, T, d, d);
        const dIn = dmid.slice();
        layerNormBack(da, c.ahat, c.arstd, b.ln1g, dIn, gb.ln1g, gb.ln1b, T, d);
        dx = dIn;
      }
      if (trainFrom === 0)
        for (let t = 0; t < T; t++) {
          const id = seq[t];
          for (let j = 0; j < d; j++) {
            gv.wte[id * d + j] += dx[t * d + j];
            gv.wpe[t * d + j] += dx[t * d + j];
          }
        }
    }
    return loss;
  }

  /** Mean loss in nats per predicted token, without gradients. */
  loss(sequences: readonly ArrayLike<number>[], masks?: readonly ArrayLike<number>[]): number {
    return this.lossAndGradient(sequences, null, { masks });
  }
}

/** Probabilities from logits, with an optional temperature. */
export function softmax(logits: ArrayLike<number>, temperature = 1): Float64Array {
  const n = logits.length;
  const out = new Float64Array(n);
  let max = -Infinity;
  for (let i = 0; i < n; i++) max = Math.max(max, logits[i]);
  let sum = 0;
  for (let i = 0; i < n; i++) sum += out[i] = Math.exp((logits[i] - max) / temperature);
  for (let i = 0; i < n; i++) out[i] /= sum;
  return out;
}

/**
 * Generation one token at a time with a key–value cache: each new token's keys and values are stored, so a step costs
 * work in proportion to the context so far instead of recomputing every earlier position.
 */
export class Session {
  readonly tokens: number[] = [];
  private readonly keys: Float32Array[];
  private readonly values: Float32Array[];

  constructor(readonly model: Model) {
    const { layers, context, width } = model.config;
    this.keys = Array.from({ length: layers }, () => new Float32Array(context * width));
    this.values = Array.from({ length: layers }, () => new Float32Array(context * width));
  }

  get full(): boolean {
    return this.tokens.length >= this.model.config.context;
  }

  /** Add one token and return the logits for the token after it. */
  step(token: number): Float64Array<ArrayBuffer> {
    const m = this.model;
    const { width: d, heads: H, hidden: M, vocab: V } = m.config;
    const hs = m.headSize;
    const t = this.tokens.length;
    if (t >= m.config.context) throw new Error('the context is full');
    if (!(token >= 0 && token < V)) throw new Error(`token ${token} is outside the vocabulary`);
    this.tokens.push(token);
    let x = new Float64Array(d);
    for (let j = 0; j < d; j++) x[j] = m.wte[token * d + j] + m.wpe[t * d + j];
    const a = new Float64Array(d);
    const ahat = new Float64Array(d);
    const r = new Float64Array(1);
    const q = new Float64Array(d);
    const o = new Float64Array(d);
    const scale = 1 / Math.sqrt(hs);
    const scores = new Float64Array(t + 1);
    for (let l = 0; l < m.config.layers; l++) {
      const b = m.blocks[l];
      layerNorm(x, b.ln1g, b.ln1b, a, ahat, r, 1, d);
      matmul(a, b.wq, q, 1, d, d);
      const K = this.keys[l];
      const Vv = this.values[l];
      const kk = new Float64Array(d);
      const vv = new Float64Array(d);
      matmul(a, b.wk, kk, 1, d, d);
      matmul(a, b.wv, vv, 1, d, d);
      K.set(kk, t * d);
      Vv.set(vv, t * d);
      o.fill(0);
      for (let h = 0; h < H; h++) {
        const off = h * hs;
        let max = -Infinity;
        for (let s = 0; s <= t; s++) {
          let dot = 0;
          for (let j = 0; j < hs; j++) dot += q[off + j] * K[s * d + off + j];
          scores[s] = dot * scale;
          if (scores[s] > max) max = scores[s];
        }
        let sum = 0;
        for (let s = 0; s <= t; s++) sum += scores[s] = Math.exp(scores[s] - max);
        for (let s = 0; s <= t; s++) {
          const w = scores[s] / sum;
          for (let j = 0; j < hs; j++) o[off + j] += w * Vv[s * d + off + j];
        }
      }
      const mid = new Float64Array(d);
      matmul(o, b.wo, mid, 1, d, d);
      for (let j = 0; j < d; j++) mid[j] += x[j];
      const bn = new Float64Array(d);
      const bhat = new Float64Array(d);
      layerNorm(mid, b.ln2g, b.ln2b, bn, bhat, r, 1, d);
      const u = new Float64Array(M);
      matmul(bn, b.w1, u, 1, d, M);
      for (let i = 0; i < M; i++) u[i] = gelu(u[i]);
      const next = new Float64Array(d);
      matmul(u, b.w2, next, 1, M, d);
      for (let j = 0; j < d; j++) next[j] += mid[j];
      x = next;
    }
    return m.unembed(x);
  }
}
