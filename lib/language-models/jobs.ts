/**
 * Everything the demos ask of a bundled model, as plain functions of the model and a request. The page runs these in
 * a worker (components/LanguageModels/shared/lm.worker.ts), or on the page itself if a worker cannot start.
 */
import { Model, Session, type Floats, type Wire } from './model';
import { reshape, sample, topIndices, entropyBits, logSoftmax, type Decoding } from './sampling';
import { quantizedCopy, type LoadedModel } from './weights';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { fitProbe, probeAccuracy, probeScores } from './probe';

export type ModelName = 'story' | 'facts' | 'sums-direct' | 'sums-working' | 'copy' | 'tool';

export type Job =
  | { kind: 'info' }
  | { kind: 'next'; ids: number[]; ablate?: number[]; noPositions?: boolean }
  | { kind: 'trace'; ids: number[]; ablate?: number[]; cut?: Wire[]; top?: number }
  | { kind: 'needs'; ids: number[]; position: number }
  | { kind: 'losses'; ids: number[]; ablate?: number[]; cut?: Wire[]; noPositions?: boolean; bits?: number }
  | { kind: 'generate'; ids: number[]; steps: number; decoding: Decoding; seed: number; count?: number; stop?: number[]; bits?: number }
  | { kind: 'tables' }
  | { kind: 'contextual'; texts: number[][] }
  | { kind: 'patch'; clean: number[]; corrupt: number[]; target: number; foil: number }
  | { kind: 'heads'; run: number[]; gap: number[] }
  | { kind: 'timing'; prompt: number[]; steps: number }
  | { kind: 'head'; ids: number[]; layer: number; head: number }
  | { kind: 'occlusion'; ids: number[] }
  | { kind: 'neurons'; ids: number[]; layer: number }
  | { kind: 'scores'; texts: number[][] }
  | { kind: 'tree'; ids: number[]; depth: number; branch: number }
  | { kind: 'many'; prompts: number[][]; steps: number; decoding: Decoding; seed: number; stop?: number[] }
  | { kind: 'neuronTop'; corpus: number[][]; layer: number; keep?: number }
  | { kind: 'probe'; train: number[][]; trainLabels: (boolean | null)[][]; test: number[][]; testLabels: (boolean | null)[][] };

/** Run one request. `model` is the loaded model the request names. */
export function runJob(lm: LoadedModel, job: Job): unknown {
  const m = lm.model;
  const { vocab: V, layers: L, context: C } = m.config;
  const set = (a?: number[]) => (a && a.length ? new Set(a) : undefined);
  switch (job.kind) {
    case 'info':
      return { config: m.config, merges: lm.header.merges ?? null, meta: lm.header.meta };
    case 'next': {
      const ids = job.ids.slice(-C);
      if (!ids.length) return { logits: new Float32Array(V) };
      const { logits } = m.forward(ids, { ablate: set(job.ablate), noPositions: job.noPositions });
      return { logits: Float32Array.from(logits.subarray((ids.length - 1) * V)) };
    }
    case 'trace':
      return traceJob(m, job.ids.slice(-C), set(job.ablate), job.top ?? 5, job.cut);
    case 'needs': {
      // The probability of the token the whole model likes best at one position, with each head switched off in turn.
      const ids = job.ids.slice(-C).slice(0, job.position + 1);
      const at = (off?: Set<number>) => softmaxOf(m.forward(ids, { ablate: off }).logits.subarray((ids.length - 1) * V));
      const base = at();
      const [target] = topIndices(base, 1);
      return { target, p: base[target], without: Float32Array.from({ length: L * m.config.heads }, (_, k) => at(new Set([k]))[target]) };
    }
    case 'losses':
      return { losses: losses(job.bits ? quantizedCopy(m, job.bits).model : m, job.ids, set(job.ablate), job.noPositions, job.cut) };
    case 'generate':
      return generate(job.bits ? quantizedCopy(m, job.bits).model : m, job);
    case 'tables':
      return { wte: Float32Array.from(m.wte), wpe: Float32Array.from(m.wpe) };
    case 'contextual':
      return {
        // Every layer's residual stream, (layers + 1) × tokens × width, for each text.
        streams: job.texts.map((ids) => {
          const { trace } = m.forward(ids.slice(-C), { trace: true });
          const T = Math.min(ids.length, C);
          const out = new Float32Array((L + 1) * T * m.config.width);
          trace!.residual.forEach((r, l) => out.set(r, l * T * m.config.width));
          return out;
        }),
      };
    case 'patch':
      return patchJob(m, job);
    case 'heads':
      return headsJob(m, job.run, job.gap);
    case 'timing':
      return timingJob(m, job.prompt, job.steps);
    case 'head':
      return headJob(m, job.ids.slice(-C), job.layer, job.head);
    case 'occlusion':
      return occlusionJob(m, job.ids.slice(-C));
    case 'neurons': {
      const { trace } = m.forward(job.ids.slice(-C), { trace: true });
      return { acts: Float32Array.from(trace!.neurons[job.layer]), hidden: m.config.hidden };
    }
    case 'scores':
      // Total surprise in nats over each text (every token after the first).
      return { totals: Float64Array.from(job.texts, (ids) => losses(m, ids).reduce((a, b) => a + b, 0)) };
    case 'many':
      // One continuation for each prompt.
    {
      const runs = job.prompts.map((ids, i) => generate(m, { kind: 'generate', ids, steps: job.steps, decoding: job.decoding, seed: job.seed + i, stop: job.stop }).samples[0]);
      return { outputs: runs.map((r) => r.ids), probs: runs.map((r) => r.probs) };
    }
    case 'tree':
      return { nodes: tree(m, job.ids.slice(-C), Math.min(4, job.depth), Math.min(5, job.branch)) };
    case 'neuronTop':
      return neuronTop(m, job.corpus, job.layer, job.keep ?? 8);
    case 'probe':
      return probeJob(m, job);
  }
}

/**
 * Fit one linear probe per layer (0 is the token and position vectors, before any layer) on the labelled tokens of
 * the training texts, and score it on the test texts. Unlabelled (null) tokens are skipped.
 */
function probeJob(m: Model, job: Extract<Job, { kind: 'probe' }>) {
  const { layers: L, width: d, context: C } = m.config;
  const gather = (texts: number[][], labels: (boolean | null)[][]) => {
    const rows: number[][] = Array.from({ length: L + 1 }, () => []);
    const ys: boolean[] = [];
    texts.forEach((ids, k) => {
      const T = Math.min(ids.length, C);
      const { trace } = m.forward(ids.slice(0, T), { trace: true });
      for (let t = 0; t < T; t++) {
        const y = labels[k][t];
        if (y === null || y === undefined) continue;
        ys.push(y);
        for (let l = 0; l <= L; l++) for (let j = 0; j < d; j++) rows[l].push(trace!.residual[l][t * d + j]);
      }
    });
    return { rows: rows.map((r) => Float32Array.from(r)), ys };
  };
  const tr = gather(job.train, job.trainLabels);
  const te = gather(job.test, job.testLabels);
  const layers = tr.rows.map((rows, l) => {
    const probe = fitProbe(rows, tr.ys, d);
    const scores = probeScores(probe, te.rows[l], d);
    return { train: probeAccuracy(probeScores(probe, rows, d), tr.ys), test: probeAccuracy(scores, te.ys), probe, scores };
  });
  return { layers, trainCount: tr.ys.length, testCount: te.ys.length, trainYes: tr.ys.filter(Boolean).length, testYes: te.ys.filter(Boolean).length };
}

/**
 * Loss in nats of each token after the first (length n − 1). Text longer than the context is read in overlapping
 * windows, so every token is predicted from at least half a context of what came before.
 */
function losses(m: Model, ids: readonly number[], ablate?: Set<number>, noPositions?: boolean, cut?: Wire[]): Float32Array {
  const { context: C, vocab: V } = m.config;
  const out = new Float32Array(Math.max(0, ids.length - 1));
  const half = Math.floor(C / 2);
  let done = 0; // predictions made so far (index of the next target − 1)
  let start = 0;
  while (done < out.length) {
    const end = Math.min(ids.length, start + C);
    const window = ids.slice(start, end);
    const { logits } = m.forward(window, { ablate, noPositions, cut });
    for (let t = 0; t < window.length - 1; t++) {
      const target = start + t + 1;
      if (target - 1 < done) continue;
      const row = logits.subarray(t * V, (t + 1) * V);
      const lp = logSoftmax(row);
      out[target - 1] = -lp[ids[target]];
      done = target;
    }
    if (end >= ids.length) break;
    start = end - half;
  }
  return out;
}

function traceJob(m: Model, ids: number[], ablate: Set<number> | undefined, top: number, cut?: Wire[]) {
  const { vocab: V, layers: L, heads: H, width: d } = m.config;
  const T = ids.length;
  const { logits, trace } = m.forward(ids, { ablate, cut, trace: true });
  const tr = trace!;
  const attention = new Float32Array(L * H * T * T);
  tr.attention.forEach((layer, l) => layer.forEach((P, h) => attention.set(P, (l * H + h) * T * T)));
  // The logit lens: what the stream at each layer would predict at each position.
  const lensIds = new Int32Array((L + 1) * T * top);
  const lensProbs = new Float32Array((L + 1) * T * top);
  const lensTarget = new Float32Array((L + 1) * T); // probability given to the final top choice
  const norms = new Float32Array((L + 1) * T);
  const finalTop: number[] = [];
  for (let t = 0; t < T; t++) {
    let b = 0;
    for (let v = 1; v < V; v++) if (logits[t * V + v] > logits[t * V + b]) b = v;
    finalTop.push(b);
  }
  for (let l = 0; l <= L; l++)
    for (let t = 0; t < T; t++) {
      const vec = tr.residual[l].subarray(t * d, (t + 1) * d);
      let n = 0;
      for (let j = 0; j < d; j++) n += vec[j] * vec[j];
      norms[l * T + t] = Math.sqrt(n);
      const p = softmaxOf(m.unembed(vec));
      const best = topIndices(p, top);
      best.forEach((id, k) => {
        lensIds[(l * T + t) * top + k] = id;
        lensProbs[(l * T + t) * top + k] = p[id];
      });
      lensTarget[l * T + t] = p[finalTop[t]];
    }
  // Direct contributions to the final top token's logit at the last position.
  const t = T - 1;
  const rstd = tr.finalRstd[t];
  const target = finalTop[t];
  const at = (a: Floats) => a.subarray(t * d, (t + 1) * d);
  const heads = new Float32Array(L * H);
  const mlps = new Float32Array(L);
  for (let l = 0; l < L; l++) {
    for (let h = 0; h < H; h++) heads[l * H + h] = m.directLogit(at(tr.headWrite[l][h]), rstd, target);
    mlps[l] = m.directLogit(at(tr.mlpWrite[l]), rstd, target);
  }
  const embed = m.directLogit(at(tr.residual[0]), rstd, target) + m.biasLogit(target);
  const final = softmaxOf(logits.subarray(t * V, (t + 1) * V));
  const finalIds = topIndices(final, 10);
  // Loss at each position for the token that actually came next.
  const loss = new Float32Array(Math.max(0, T - 1));
  for (let s = 0; s + 1 < T; s++) loss[s] = -logSoftmax(logits.subarray(s * V, (s + 1) * V))[ids[s + 1]];
  return {
    ids,
    attention,
    lensIds,
    lensProbs,
    lensTarget,
    norms,
    finalTop: Int32Array.from(finalTop),
    contributions: { heads, mlps, embed, target, logit: logits[t * V + target] },
    next: { ids: Int32Array.from(finalIds), probs: Float32Array.from(finalIds, (i) => final[i]), entropy: entropyBits(final) },
    loss,
  };
}

function softmaxOf(logits: ArrayLike<number>): Float64Array {
  const lp = logSoftmax(logits);
  return lp.map(Math.exp);
}

function generate(m: Model, job: Extract<Job, { kind: 'generate' }>) {
  const rand = makeRandom(job.seed);
  const count = Math.max(1, Math.min(64, job.count ?? 1));
  const steps = Math.max(0, Math.min(400, job.steps));
  const C = m.config.context;
  const outs: { ids: number[]; probs: number[]; entropies: number[] }[] = [];
  for (let c = 0; c < count; c++) {
    const ids = job.ids.slice();
    const probs: number[] = [];
    const entropies: number[] = [];
    let s = new Session(m);
    let logits = new Float64Array(0);
    for (const id of ids.slice(-C + 1)) logits = s.step(id);
    for (let k = 0; k < steps; k++) {
      if (!logits.length) break;
      const p = reshape(logits, job.decoding);
      const id = sample(p, rand);
      const raw = softmaxOf(logits);
      probs.push(raw[id]);
      entropies.push(entropyBits(raw));
      ids.push(id);
      if (job.stop?.includes(id)) break;
      if (s.full) {
        // Slide the window: start a fresh cache on the most recent three quarters of a context.
        s = new Session(m);
        for (const t of ids.slice(-Math.floor((3 * C) / 4))) logits = s.step(t);
      } else logits = s.step(id);
    }
    outs.push({ ids: ids.slice(job.ids.length), probs, entropies });
  }
  return { samples: outs };
}

/**
 * Activation patching (Meng, Bau, Andonian and Belinkov, 2022; Vig and others, 2020): run the corrupted prompt, but
 * copy in the clean run's residual stream at one layer and position, and measure how far the logit difference
 * (target − foil) moves back towards the clean run. 1 means fully restored, 0 means no effect.
 */
function patchJob(m: Model, job: Extract<Job, { kind: 'patch' }>) {
  const { vocab: V, layers: L, width: d } = m.config;
  const T = job.clean.length;
  if (job.corrupt.length !== T) throw new Error('the two prompts must have the same number of tokens');
  const diff = (logits: Floats) => logits[(T - 1) * V + job.target] - logits[(T - 1) * V + job.foil];
  const clean = m.forward(job.clean, { trace: true });
  const cleanDiff = diff(clean.logits);
  const corruptDiff = diff(m.forward(job.corrupt).logits);
  const restored = new Float32Array(L * T);
  for (let l = 0; l < L; l++)
    for (let t = 0; t < T; t++) {
      const vector = clean.trace!.residual[l].subarray(t * d, (t + 1) * d);
      const out = diff(m.forward(job.corrupt, { patch: { layer: l, position: t, vector } }).logits);
      restored[l * T + t] = cleanDiff === corruptDiff ? 0 : (out - corruptDiff) / (cleanDiff - corruptDiff);
    }
  return { restored, cleanDiff, corruptDiff };
}

/**
 * Following Olsson and others (2022). A run of tokens, a gap, then the run again. For every head: how much attention
 * it pays in the first run to the token just before (a previous-token head: only there does the circuit need it) and,
 * in the repeat, to the earlier copy of the current token (a duplicate-token head) and to the token after it (an
 * induction head); and the loss on each copy with that head switched off.
 */
function headsJob(m: Model, run: number[], gap: number[]) {
  const { layers: L, heads: H, context: C } = m.config;
  const n = Math.min(run.length, Math.floor((C - gap.length) / 2));
  const first = run.slice(0, n);
  const ids = [...first, ...gap, ...first];
  const T = ids.length;
  const shift = n + gap.length;
  const { trace } = m.forward(ids, { trace: true });
  const prev = new Float32Array(L * H);
  const induction = new Float32Array(L * H);
  const duplicate = new Float32Array(L * H);
  for (let l = 0; l < L; l++)
    for (let h = 0; h < H; h++) {
      const P = trace!.attention[l][h];
      let a = 0;
      let b = 0;
      let c = 0;
      for (let t = 1; t < n; t++) a += P[t * T + t - 1];
      for (let t = shift; t < T; t++) {
        b += P[t * T + (t - shift + 1)];
        c += P[t * T + (t - shift)];
      }
      prev[l * H + h] = a / (n - 1);
      induction[l * H + h] = b / n;
      duplicate[l * H + h] = c / n;
    }
  // Loss on each copy after its first token (which nothing can predict): positions 1..n−1 and shift+1..T−1.
  const copies = (ls: Float32Array) => {
    let f = 0;
    let s = 0;
    for (let t = 0; t < n - 1; t++) f += ls[t];
    for (let t = shift; t < T - 1; t++) s += ls[t];
    return [f / (n - 1), s / (n - 1)] as const;
  };
  const base = copies(losses(m, ids));
  const firstOff = new Float32Array(L * H);
  const secondOff = new Float32Array(L * H);
  for (let k = 0; k < L * H; k++) {
    const [f, s] = copies(losses(m, ids, new Set([k])));
    firstOff[k] = f;
    secondOff[k] = s;
  }
  const attention = new Float32Array(L * H * T * T);
  trace!.attention.forEach((layer, l) => layer.forEach((P, h) => attention.set(P, (l * H + h) * T * T)));
  return { ids, n, shift, attention, prev, induction, duplicate, first: base[0], second: base[1], firstOff, secondOff };
}

/** Time generating `steps` tokens with and without the key–value cache. */
function timingJob(m: Model, prompt: number[], steps: number) {
  const C = m.config.context;
  const n = Math.max(1, Math.min(steps, C - prompt.length));
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  // With the cache: one new position per step.
  let t0 = now();
  const s = new Session(m);
  let logits = new Float64Array(0);
  for (const id of prompt) logits = s.step(id);
  const a: number[] = prompt.slice();
  const cachedTimes: number[] = [];
  for (let k = 0; k < n; k++) {
    let best = 0;
    for (let v = 1; v < logits.length; v++) if (logits[v] > logits[best]) best = v;
    a.push(best);
    const t1 = now();
    logits = s.step(best);
    cachedTimes.push(now() - t1);
  }
  const cached = now() - t0;
  // Without: the whole sequence again for every new token.
  t0 = now();
  const b: number[] = prompt.slice();
  const fullTimes: number[] = [];
  for (let k = 0; k < n; k++) {
    const t1 = now();
    const lg = m.forward(b).logits;
    fullTimes.push(now() - t1);
    const V = m.config.vocab;
    let best = 0;
    for (let v = 1; v < V; v++) if (lg[(b.length - 1) * V + v] > lg[(b.length - 1) * V + best]) best = v;
    b.push(best);
  }
  const uncached = now() - t0;
  const same = a.every((id, i) => id === b[i]);
  return { steps: n, cached, uncached, cachedTimes, fullTimes, same };
}

/** One head's queries, keys and values (T × head size each) and its attention weights, for showing the arithmetic. */
function headJob(m: Model, ids: number[], layer: number, head: number) {
  const { width: d } = m.config;
  const hs = m.headSize;
  const T = ids.length;
  const { caches, trace } = m.forward(ids, { trace: true });
  const c = caches[layer];
  const pick = (a: Floats) => {
    const out = new Float32Array(T * hs);
    for (let t = 0; t < T; t++) for (let j = 0; j < hs; j++) out[t * hs + j] = a[t * d + head * hs + j];
    return out;
  };
  return { q: pick(c.q), k: pick(c.k), v: pick(c.v), weights: Float32Array.from(trace!.attention[layer][head]), headSize: hs };
}

/**
 * For the prediction after the last token: how much it changes (KL divergence in bits) when each earlier token is
 * left out, and how much attention, averaged over every head of every layer, the last position paid to that token.
 */
function occlusionJob(m: Model, ids: number[]) {
  const { vocab: V, layers: L, heads: H } = m.config;
  const T = ids.length;
  const { logits, trace } = m.forward(ids, { trace: true });
  const p = softmaxOf(logits.subarray((T - 1) * V, T * V));
  const effect = new Float32Array(T - 1);
  const attention = new Float32Array(T - 1);
  for (let s = 0; s < T - 1; s++) {
    const without = ids.slice(0, s).concat(ids.slice(s + 1));
    const lg = m.forward(without).logits;
    const q = softmaxOf(lg.subarray((without.length - 1) * V, without.length * V));
    let kl = 0;
    for (let v = 0; v < V; v++) if (p[v] > 0) kl += p[v] * Math.log2(p[v] / Math.max(1e-300, q[v]));
    effect[s] = kl;
    let a = 0;
    for (let l = 0; l < L; l++) for (let h = 0; h < H; h++) a += trace!.attention[l][h][(T - 1) * T + s];
    attention[s] = a / (L * H);
  }
  return { effect, attention };
}

/**
 * For every neuron of one layer's MLP, the `keep` places in the corpus where it fires most: activation value, which
 * text and which position, best first.
 */
function neuronTop(m: Model, corpus: readonly number[][], layer: number, keep: number) {
  const N = m.config.hidden;
  const value = new Float32Array(N * keep).fill(-Infinity);
  const text = new Int32Array(N * keep).fill(-1);
  const pos = new Int32Array(N * keep).fill(-1);
  corpus.forEach((ids, w) => {
    const window = ids.slice(0, m.config.context);
    const { trace } = m.forward(window, { trace: true });
    const acts = trace!.neurons[layer];
    for (let t = 0; t < window.length; t++)
      for (let n = 0; n < N; n++) {
        const a = acts[t * N + n];
        const base = n * keep;
        if (a <= value[base + keep - 1]) continue;
        let k = keep - 1;
        while (k > 0 && value[base + k - 1] < a) {
          value[base + k] = value[base + k - 1];
          text[base + k] = text[base + k - 1];
          pos[base + k] = pos[base + k - 1];
          k--;
        }
        value[base + k] = a;
        text[base + k] = w;
        pos[base + k] = t;
      }
  });
  return { value, text, pos, keep, hidden: N };
}

export interface TreeNode {
  parent: number;
  id: number;
  /** Probability of this token given its path. */
  p: number;
  depth: number;
}

/** The `branch` most likely next tokens, and theirs, `depth` levels down; parents come before children. */
function tree(m: Model, ids: number[], depth: number, branch: number): TreeNode[] {
  const V = m.config.vocab;
  const C = m.config.context;
  const nodes: TreeNode[] = [];
  const expand = (prefix: number[], parent: number, d: number) => {
    if (d > depth) return;
    const window = prefix.slice(-C);
    const { logits } = m.forward(window);
    const p = softmaxOf(logits.subarray((window.length - 1) * V, window.length * V));
    for (const id of topIndices(p, branch)) {
      nodes.push({ parent, id, p: p[id], depth: d });
      expand([...prefix, id], nodes.length - 1, d + 1);
    }
  };
  expand(ids, -1, 1);
  return nodes;
}
