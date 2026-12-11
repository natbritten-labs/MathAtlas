/**
 * The cut-and-paste proof of the classification of closed surfaces, run on a word.
 *
 * Every step is a genuine cut and paste: cut a polygon along a diagonal into two pieces, then glue
 * the pieces back together along a pair of edges that ended up in different pieces. The surface
 * never changes; only its polygon does. The steps follow the textbook order (as in Massey,
 * Algebraic Topology: An Introduction, chapter 1):
 *
 *   0. glue several faces into one polygon;
 *   1. cancel adjacent pairs xx⁻¹;
 *   2. make all corners one point, one corner at a time;
 *   3. bring each twisted pair (x … x) together as a crosscap xx;
 *   4. bring each interlocked pair x … y … x⁻¹ … y⁻¹ together as a handle xyx⁻¹y⁻¹;
 *   5. if handles and crosscaps are both present, turn a handle and a crosscap into three crosscaps.
 *
 * The result is aa⁻¹ (sphere), a₁b₁a₁⁻¹b₁⁻¹⋯ (g handles) or a₁a₁⋯ (k crosscaps).
 */
import { type Letter, type Word, analyse, formatWord, inverseLetter, inverseWord, letterCounts, rotate, vertexClasses } from './surfaceWords';

export type StepKind = 'join' | 'cancel' | 'vertex' | 'crosscap' | 'handle' | 'convert' | 'relabel';

interface NormalFormStep {
  kind: StepKind;
  /** The polygon before the step, rotated so the cut (if any) is easy to draw. */
  before: Word;
  /** The cut, as two corner indices of `before`, when the step cuts. */
  cut: [number, number] | null;
  /** The letter glued back along, when the step glues. */
  glue: string | null;
  after: Word;
  text: string;
}

export interface NormalFormRun {
  steps: NormalFormStep[];
  result: Word;
  /** Crosscaps and handles in the result. */
  crosscaps: number;
  handles: number;
  /** Why the run did not start, if it did not. */
  error: string | null;
}

const MAX_STEPS = 400;

const same = (x: Letter, y: Letter) => x.label === y.label && x.e === y.e;

/** A fresh letter not used in the word. */
function fresh(words: Word[], prefer: string[] = []): string {
  const used = new Set(words.flat().map((x) => x.label));
  for (const p of prefer) if (!used.has(p)) return p;
  for (const c of 'abcdefghijklmnopqrstuvwxyz') if (!used.has(c)) return c;
  for (let i = 1; ; i++) if (!used.has(`x${i}`)) return `x${i}`;
}

/**
 * Glue two cyclic words along the letter g that appears once in each: in p, g^e = (rest of p)⁻¹,
 * so substitute that into q.
 */
function glueAlong(p: Word, q: Word, g: string): Word {
  const i = p.findIndex((x) => x.label === g);
  const j = q.findIndex((x) => x.label === g);
  if (i < 0 || j < 0) throw new Error(`glueAlong: ${g} must be in both words`);
  // Rotate p so g is last: p = A g^e, and A g^e is a closed loop, so g^e = A⁻¹.
  const pr = rotate(p, i + 1);
  const A = pr.slice(0, -1);
  const gp = pr[pr.length - 1];
  const gPlus = gp.e === 1 ? inverseWord(A) : A; // the word equal to g itself
  const gq = q[j];
  const replacement = gq.e === 1 ? gPlus : inverseWord(gPlus);
  return [...q.slice(0, j), ...replacement, ...q.slice(j + 1)];
}

/**
 * Cut the polygon w along a new diagonal c from corner i to corner j (i < j; corner k is the start
 * of edge k), then glue the two pieces along g. Corner i to j: the first piece is w[i..j) c⁻¹ and
 * the second is c w[j..] w[..i).
 */
export function cutAndGlue(w: Word, i: number, j: number, c: string, g: string): Word {
  const p1: Word = [...w.slice(i, j), { label: c, e: -1 }];
  const p2: Word = [{ label: c, e: 1 }, ...w.slice(j), ...w.slice(0, i)];
  const inP1 = p1.some((x) => x.label === g);
  const inP2 = p2.some((x) => x.label === g);
  if (!inP1 || !inP2) throw new Error(`cutAndGlue: ${g} must be split by the cut`);
  return glueAlong(p1, p2, g);
}

/** Cancel the first cyclically adjacent pair xx⁻¹, if the word is longer than 2. */
function findCancel(w: Word): number {
  if (w.length <= 2) return -1;
  for (let k = 0; k < w.length; k++) {
    const x = w[k];
    const y = w[(k + 1) % w.length];
    if (x.label === y.label && x.e !== y.e) return k;
  }
  return -1;
}

function removePair(w: Word, k: number): Word {
  const n = w.length;
  const k2 = (k + 1) % n;
  return w.filter((_, i) => i !== k && i !== k2);
}

/** Rename a letter everywhere. */
function rename(w: Word, from: string, to: string): Word {
  return w.map((x) => (x.label === from ? { label: to, e: x.e } : x));
}

/** Is w[k..k+1] a crosscap block (xx) and is w[k..k+3] a handle block (xyx⁻¹y⁻¹)? */
const isCrosscapAt = (w: Word, k: number) => k + 1 < w.length && same(w[k], w[k + 1]);
const isHandleAt = (w: Word, k: number) =>
  k + 3 < w.length &&
  w[k].label !== w[k + 1].label &&
  same(w[k + 2], inverseLetter(w[k])) &&
  same(w[k + 3], inverseLetter(w[k + 1]));

/** Split a word into blocks from position 0, or null if it is not made of blocks. */
export function blocksOf(w: Word): ('crosscap' | 'handle')[] | null {
  const out: ('crosscap' | 'handle')[] = [];
  let k = 0;
  while (k < w.length) {
    if (isCrosscapAt(w, k)) {
      out.push('crosscap');
      k += 2;
    } else if (isHandleAt(w, k)) {
      out.push('handle');
      k += 4;
    } else return null;
  }
  return out;
}

export function runNormalForm(faces: Word[]): NormalFormRun {
  const counts = letterCounts(faces);
  const fail = (error: string): NormalFormRun => ({ steps: [], result: faces[0] ?? [], crosscaps: 0, handles: 0, error });
  if (!faces.length || faces.some((f) => !f.length)) return fail('There is no polygon to work on.');
  for (const [label, n] of counts) if (n !== 2) return fail(`The letter ${label} is used once, so the surface has a boundary. The normal form here is for closed surfaces: give every letter a partner.`);
  const info = analyse(faces);
  if (info.pieces > 1) return fail('These faces make more than one piece. Share a letter between them to join them.');

  const steps: NormalFormStep[] = [];
  const push = (s: NormalFormStep) => {
    if (steps.length >= MAX_STEPS) throw new Error('normal form: step limit');
    steps.push(s);
  };

  // 0. Join the faces into one polygon, gluing along a letter shared by the first face and another.
  let pool = faces.map((f) => f.slice());
  while (pool.length > 1) {
    const first = pool[0];
    let joined = false;
    for (let k = 1; k < pool.length && !joined; k++) {
      const g = first.find((x) => pool[k].some((y) => y.label === x.label));
      if (!g) continue;
      const merged = glueAlong(pool[k], first, g.label);
      push({ kind: 'join', before: first, cut: null, glue: g.label, after: merged, text: `Glue face ${k + 1} onto the first face along ${g.label}. One polygon now holds both.` });
      pool = [merged, ...pool.filter((_, i) => i !== 0 && i !== k)];
      joined = true;
    }
    if (!joined) return fail('These faces make more than one piece.');
  }
  let w = pool[0];

  // 1–2. Cancel and reduce corners to a single point.
  for (let guard = 0; guard < MAX_STEPS; guard++) {
    const k = findCancel(w);
    if (k >= 0) {
      const after = removePair(w, k);
      push({ kind: 'cancel', before: w, cut: null, glue: null, after, text: `${formatWord([w[k], w[(k + 1) % w.length]])} folds shut like a zip: the two edges are glued to each other, so remove them.` });
      w = after;
      continue;
    }
    if (w.length <= 2) break;
    const classes = vertexClasses([w])[0];
    const nClasses = new Set(classes).size;
    if (nClasses <= 1) break;
    // The class with the fewest corners loses one corner per step.
    const size = new Map<number, number>();
    for (const c of classes) size.set(c, (size.get(c) ?? 0) + 1);
    let Q = classes[0];
    for (const [c, s] of size) if (s < size.get(Q)! || (s === size.get(Q)! && c < Q)) Q = c;
    // A corner i of class Q whose previous corner is in another class.
    const n = w.length;
    let i = -1;
    for (let t = 0; t < n; t++) if (classes[t] === Q && classes[(t - 1 + n) % n] !== Q) i = i < 0 ? t : i;
    // Rotate so that edge a = w[0] ends at that corner and b = w[1] leaves it.
    const r = rotate(w, i - 1);
    const a = r[0];
    const b = r[1];
    const c = fresh([r]);
    // Cut off the triangle a b c⁻¹ (corners 0 to 2) and glue it back along b.
    let after = cutAndGlue(r, 0, 2, c, b.label);
    after = rename(after, c, b.label);
    push({
      kind: 'vertex',
      before: r,
      cut: [0, 2],
      glue: b.label,
      after,
      text: `Corners of ${nClasses} different colours remain. Cut off the triangle ${formatWord([a, b])} and glue it back along ${b.label}: one corner of the rarest colour disappears.`,
    });
    w = after;
  }

  const isSphere = w.length === 2 && w[0].label === w[1].label && w[0].e !== w[1].e;
  if (!isSphere) {
    w = collectCrosscaps(w, push);
    const finished = new Set(twistedLabels(w));
    for (let guard = 0; guard < MAX_STEPS; guard++) {
      // 4. Handles: every untwisted pair not yet in a handle.
      for (let h = 0; h < MAX_STEPS; h++) {
        const x = w.find((y) => !finished.has(y.label));
        if (!x) break;
        const ready = existingHandle(w, x.label);
        if (ready) {
          finished.add(ready[0]);
          finished.add(ready[1]);
          continue;
        }
        const pair = collectHandle(w, x.label, push);
        w = pair.word;
        finished.add(pair.labels[0]);
        finished.add(pair.labels[1]);
      }
      // 5. A crosscap beside a handle becomes three crosscaps.
      const r = blockRotation(w);
      if (!r) break;
      const blocks = blocksOf(r)!;
      if (!(blocks.includes('crosscap') && blocks.includes('handle'))) {
        w = r;
        break;
      }
      const starts: number[] = [];
      let k = 0;
      for (const b of blocks) {
        starts.push(k);
        k += b === 'crosscap' ? 2 : 4;
      }
      let at = 0;
      for (let t = 0; t < blocks.length; t++) {
        if (blocks[t] === 'crosscap' && blocks[(t + 1) % blocks.length] === 'handle') {
          at = starts[t];
          break;
        }
      }
      const rr = rotate(r, at);
      // rr = x x y z y⁻¹ z⁻¹ R. Cut from corner 1 to corner 3 and glue along x: x z y⁻¹ z⁻¹ R x y⁻¹,
      // where x and y are twisted. Collecting y, then z, then x leaves three crosscaps.
      const x = rr[0];
      const y = rr[2];
      const z = rr[3];
      const c = fresh([rr]);
      const after = rename(cutAndGlue(rr, 1, 3, c, x.label), c, x.label);
      push({
        kind: 'convert',
        before: rr,
        cut: [1, 3],
        glue: x.label,
        after,
        text: `A crosscap ${formatWord(rr.slice(0, 2))} sits beside a handle ${formatWord(rr.slice(2, 6))}. Cut and glue along ${x.label}: passing through the crosscap gives ${y.label} a twist. Three more crosscap moves follow, and the handle and crosscap become three crosscaps.`,
      });
      for (const t of rr.slice(0, 6)) finished.delete(t.label);
      w = collectCrosscaps(after, push, [y.label, z.label, x.label]);
      for (const t of twistedLabels(w)) finished.add(t);
    }
    w = blockRotation(w) ?? w;
  }

  // Relabel into the standard alphabet.
  const blocks = isSphere ? [] : blocksOf(w) ?? [];
  const crosscaps = blocks.filter((b) => b === 'crosscap').length;
  const handles = blocks.filter((b) => b === 'handle').length;
  const standard = standardWord(isSphere, crosscaps, handles);
  if (formatWord(standard) !== formatWord(w)) {
    push({ kind: 'relabel', before: w, cut: null, glue: null, after: standard, text: 'Rename the letters (and flip arrows where needed) to the standard alphabet.' });
  }
  return { steps, result: standard, crosscaps, handles, error: null };
}

/** The standard word: aa⁻¹, a₁b₁a₁⁻¹b₁⁻¹⋯ or a₁a₁a₂a₂⋯. */
function standardWord(sphere: boolean, crosscaps: number, handles: number): Word {
  if (sphere || (crosscaps === 0 && handles === 0)) return [{ label: 'a', e: 1 }, { label: 'a', e: -1 }];
  const out: Word = [];
  if (crosscaps > 0) {
    for (let i = 1; i <= crosscaps; i++) out.push({ label: `a${i}`, e: 1 }, { label: `a${i}`, e: 1 });
    return out;
  }
  for (let i = 1; i <= handles; i++) out.push({ label: `a${i}`, e: 1 }, { label: `b${i}`, e: 1 }, { label: `a${i}`, e: -1 }, { label: `b${i}`, e: -1 });
  return out;
}

/** A rotation of w that splits into blocks from position 0, if there is one. */
function blockRotation(w: Word): Word | null {
  for (let k = 0; k < w.length; k++) {
    const r = rotate(w, k);
    if (blocksOf(r)) return r;
  }
  return null;
}

/** If the pair of this label already sits in a handle block, the block's two labels. */
function existingHandle(w: Word, label: string): [string, string] | null {
  for (let k = 0; k < w.length; k++) {
    const r = rotate(w, k);
    if (isHandleAt(r, 0) && (r[0].label === label || r[1].label === label)) return [r[0].label, r[1].label];
  }
  return null;
}

/** Labels that appear twice pointing the same way. */
function twistedLabels(w: Word): string[] {
  const out: string[] = [];
  w.forEach((x, k) => {
    if (w.some((y, m) => m > k && same(x, y))) out.push(x.label);
  });
  return out;
}

/** Cyclic position of a twisted pair whose two letters are not next to each other, or −1. */
function separatedTwist(w: Word, only?: string): number {
  const n = w.length;
  for (let p = 0; p < n; p++) {
    if (only !== undefined && w[p].label !== only) continue;
    const q = w.findIndex((y, m) => m > p && same(y, w[p]));
    if (q < 0) continue;
    const adjacent = q === p + 1 || (p === 0 && q === n - 1);
    if (!adjacent) return p;
  }
  return -1;
}

/**
 * Step 3: a S a T → a a T S⁻¹ for every twisted pair still apart. Each step makes one more crosscap,
 * and crosscaps already made stay whole (each lies inside S or inside T), so this stops. `order`
 * names letters to collect first.
 */
function collectCrosscaps(w: Word, push: (s: NormalFormStep) => void, order: string[] = []): Word {
  for (let guard = 0; guard < MAX_STEPS; guard++) {
    let p = -1;
    for (const label of order) {
      p = separatedTwist(w, label);
      if (p >= 0) break;
    }
    if (p < 0) p = separatedTwist(w);
    if (p < 0) return w;
    const r = rotate(w, p);
    const q = r.findIndex((y, m) => m > 0 && same(y, r[0]));
    const a = r[0];
    const S = r.slice(1, q);
    const c = fresh([r]);
    // Cut from corner 1 (head of the first a) to corner q + 1 (head of the second); glue along a.
    let after = rename(cutAndGlue(r, 1, q + 1, c, a.label), c, a.label);
    const idx = after.findIndex((y, k) => y.label === a.label && after[(k + 1) % after.length].label === a.label);
    after = rotate(after, idx);
    push({
      kind: 'crosscap',
      before: r,
      cut: [1, q + 1],
      glue: a.label,
      after,
      text: `${a.label} appears twice pointing the same way. Cut from the head of one ${a.label} to the head of the other, then glue back along ${a.label}: the two now sit side by side as a crosscap ${formatWord([a, a])}${S.length ? `, and ${formatWord(S)} turns over to become ${formatWord(inverseWord(S))}` : ''}.`,
    });
    w = after;
  }
  return w;
}

/**
 * Step 4: with one corner class and every twist collected, an untwisted pair x … x⁻¹ always has a
 * letter y with one end between them and one outside. Two cut-and-pastes make x y x⁻¹ y⁻¹ adjacent.
 */
function collectHandle(w: Word, label: string, push: (s: NormalFormStep) => void): { word: Word; labels: [string, string] } {
  const r0 = rotate(
    w,
    w.findIndex((y) => y.label === label),
  );
  const a = r0[0];
  const xi = r0.findIndex((y, k) => k > 0 && y.label === a.label);
  let bi = -1;
  for (let k = 1; k < xi && bi < 0; k++) {
    const other = r0.findIndex((y, m) => m !== k && y.label === r0[k].label);
    if (other > xi) bi = k;
  }
  if (bi < 0) throw new Error('normal form: no interlocked letter (more than one corner class?)');
  const b = r0[bi];
  // r0 = a A b B a⁻¹ C b⁻¹ D. Cut from corner 1 to corner xi and glue along b: a c a⁻¹ C B c⁻¹ A D.
  const c1 = fresh([r0]);
  let s1 = rename(cutAndGlue(r0, 1, xi, c1, b.label), c1, b.label);
  s1 = rotate(
    s1,
    s1.findIndex((y) => same(y, a)),
  );
  push({
    kind: 'handle',
    before: r0,
    cut: [1, xi],
    glue: b.label,
    after: s1,
    text: `${a.label} and ${b.label} interlock: going round, you meet ${a.label}, then ${b.label}, then ${a.label} again, then ${b.label} again. Cut and glue along ${b.label} so that only one letter separates the two ${a.label} edges.`,
  });
  // s1 = a c a⁻¹ X c⁻¹ Y. Cut from corner 2 to the start of c⁻¹ and glue along a: X d⁻¹ c d c⁻¹ Y.
  const ci = s1.findIndex((y, k) => k > 1 && y.label === s1[1].label);
  const d = fresh([s1]);
  let s2 = rename(cutAndGlue(s1, 2, ci, d, a.label), d, a.label);
  for (let k = 0; k < s2.length; k++) {
    const r = rotate(s2, k);
    if (isHandleAt(r, 0) && new Set([r[0].label, r[1].label]).has(a.label) && new Set([r[0].label, r[1].label]).has(b.label)) {
      s2 = r;
      break;
    }
  }
  push({
    kind: 'handle',
    before: s1,
    cut: [2, ci],
    glue: a.label,
    after: s2,
    text: `Cut again and glue along ${a.label}: the four edges ${formatWord(s2.slice(0, 4))} now run in a row, a handle.`,
  });
  return { word: s2, labels: [a.label, b.label] };
}
