/** Run a term one visible step at a time, showing which part of it moves. */
import { type Kernel, KernelError, type RuleName } from './kernel';
import { print } from './print';
import { type Term, app, close, cnst, fresh, metered, open, spine } from './term';

const HOLE = '\u25a1';
interface Frame {
  /** The whole term, split around the part that is about to change. */
  before: string;
  part: string;
  after: string;
  rule?: RuleName;
}
/** How many nodes a run may look at. */
const NODES = 60_000_000;

export interface Trace {
  frames: Frame[];
  /** Steps taken, counting those that change nothing a reader can see. */
  steps: number;
  finished: boolean;
  result: Term;
}
type Next = { rule: RuleName; at: Term; to: Term; wrap: (t: Term) => Term };
function next(t: Term, k: Kernel): Next | null {
  const [head, args] = spine(t);
  const here = (rule: RuleName, to: Term): Next => ({ rule, at: t, to, wrap: (s) => s });
  const inside = (i: number, s: Next): Next => ({ ...s, wrap: (x) => app(head, ...args.map((a, j) => (j === i ? s.wrap(x) : a))) });
  if (head.k === 'lam' && args.length) return here('compute', k.step(t, true)!);
  if (head.k === 'const') {
    const e = k.env.get(head.name);
    if (e?.kind === 'recursor') {
      const f = e.family!;
      const main = f.params + 1 + f.ctors.length + f.indices;
      if (args.length > main) {
        const [c] = spine(args[main]);
        if (c.k === 'const' && f.ctors.some((x) => x.name === c.name)) return here('recurse', k.step(t, true)!);
        const s = next(args[main], k);
        if (s) return inside(main, s);
      }
    } else if (e?.value) return here('unfold', k.step(t, true)!);
  }
  for (let i = 0; i < args.length; i++) {
    const s = next(args[i], k);
    if (s) return inside(i, s);
  }
  if ((t.k === 'lam' || t.k === 'pi') && !args.length) {
    const a = next(t.a, k);
    if (a) return { ...a, wrap: (x) => ({ ...t, a: a.wrap(x) }) };
    const x = fresh(t.x, t.a);
    const b = next(open(t.b, x), k);
    if (b) return { ...b, wrap: (y) => ({ ...t, b: close(b.wrap(y), x) }) };
  }
  return null;
}
/** With `answer`, stop as soon as it is clear which constructor the result was made with. */
export function run(t: Term, kernel: Kernel, limit = 400, answer = false): Trace {
  const k = kernel.fork();
  const out: Trace = { frames: [], steps: 0, finished: false, result: t };
  k.begin();
  let shown = '';
  const oneStep = (): boolean => {
    const [h] = spine(out.result);
    const s = answer && h.k === 'const' && k.env.get(h.name)?.kind === 'constructor' ? null : next(out.result, k);
    if (!s) {
      out.finished = true;
      return false;
    }
    const text = print(out.result);
    const [before, after] = print(s.wrap(cnst(HOLE))).split(HOLE);
    const part = print(s.at);
    // The printer may hide the moving part, or change the brackets around it.
    const bracketed = `${before}(${part})${after}` === text;
    const plain = `${before}${part}${after}` === text;
    const frame: Frame = after === undefined || (!plain && !bracketed) ? { before: text, part: '', after: '', rule: s.rule } : { before: bracketed ? `${before}(` : before, part, after: bracketed ? `)${after}` : after, rule: s.rule };
    if (text === shown) out.frames[out.frames.length - 1] = frame;
    else out.frames.push(frame);
    shown = text;
    out.result = s.wrap(s.to);
    out.steps++;
    return true;
  };
  try {
    metered(NODES, () => {
      while (out.steps < limit && oneStep());
    });
  } catch (e) {
    if (!(e instanceof KernelError)) throw e; // the term grew too large, so it counts as not finished
  }
  const last = print(out.result);
  if (last !== shown) out.frames.push({ before: last, part: '', after: '' });
  else out.frames[out.frames.length - 1] = { before: last, part: '', after: '' };
  return out;
}
