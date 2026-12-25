/**
 * Natural deduction after Gentzen (1935). A proof is a tree of rules. The kernel below is the only code that decides
 * whether a proof is good: everything else (dragging, tactics, the automatic prover) just builds trees for it to judge.
 * `lines` writes a tree out as numbered lines, and `checkLines` judges those again without using the kernel.
 */
import { type Formula, type Term, BOT, TOP, and, freeVars, iff, imp, not, or, same, show, showTerm, subst, v } from './formula';

export type Proof =
  /** A gap that the reader has not filled yet. */
  | { r: 'hole'; id: number }
  | { r: 'hyp'; h: string }
  | { r: 'topI' }
  | { r: 'botE'; p: Proof; f: Formula }
  | { r: 'andI'; p: Proof; q: Proof }
  | { r: 'andE1' | 'andE2'; p: Proof }
  | { r: 'orI1' | 'orI2'; p: Proof; f: Formula }
  | { r: 'orE'; p: Proof; h: string; q: Proof; k: string; s: Proof }
  | { r: 'impI' | 'notI'; h: string; f: Formula; p: Proof }
  | { r: 'impE' | 'notE'; p: Proof; q: Proof }
  | { r: 'iffI'; p: Proof; q: Proof }
  | { r: 'iffE1' | 'iffE2'; p: Proof }
  /** The one classical rule: suppose ¬A, reach a contradiction, conclude A. */
  | { r: 'raa'; h: string; f: Formula; p: Proof }
  | { r: 'allI'; x: string; v: string; f: Formula; p: Proof }
  | { r: 'allE'; p: Proof; t: Term }
  | { r: 'exI'; f: Formula; t: Term; p: Proof }
  | { r: 'exE'; p: Proof; x: string; h: string; q: Proof }
  /** A result proved once and then used by name. */
  | { r: 'have'; h: string; f: Formula; p: Proof; q: Proof };

export type Context = readonly (readonly [name: string, f: Formula])[];
export class BadProof extends Error {}
const bad = (why: string): never => {
  throw new BadProof(why);
};
const need = (f: Formula, g: Formula, what: string) => {
  if (!same(f, g)) bad(`${what}: needed ${show(g)} but got ${show(f)}`);
};
const isFreeIn = (x: string, hyps: Context) => hyps.some(([, f]) => freeVars(f).has(x));

/** What this tree proves from these hypotheses. Throws when any step is wrong or missing. */
export function conclude(p: Proof, hyps: Context, classical: boolean): Formula {
  const go = (q: Proof, more: Context = hyps) => conclude(q, more, classical);
  switch (p.r) {
    case 'hole': return bad('the proof has a gap');
    case 'hyp': {
      for (let i = hyps.length - 1; i >= 0; i--) if (hyps[i][0] === p.h) return hyps[i][1];
      return bad(`${p.h} is not available here`);
    }
    case 'topI': return TOP;
    case 'botE': need(go(p.p), BOT, 'from a contradiction'); return p.f;
    case 'andI': return and(go(p.p), go(p.q));
    case 'andE1':
    case 'andE2': {
      const f = go(p.p);
      return f.k === 'and' ? (p.r === 'andE1' ? f.a : f.b) : bad(`${show(f)} is not an “and”`);
    }
    case 'orI1': return or(go(p.p), p.f);
    case 'orI2': return or(p.f, go(p.p));
    case 'orE': {
      const f = go(p.p);
      if (f.k !== 'or') return bad(`${show(f)} is not an “or”`);
      const a = go(p.q, [...hyps, [p.h, f.a]]);
      need(go(p.s, [...hyps, [p.k, f.b]]), a, 'the two cases must agree');
      return a;
    }
    case 'impI': return imp(p.f, go(p.p, [...hyps, [p.h, p.f]]));
    case 'notI': need(go(p.p, [...hyps, [p.h, p.f]]), BOT, 'to deny'); return not(p.f);
    case 'impE': {
      const f = go(p.p);
      if (f.k !== 'imp') return bad(`${show(f)} is not an “if … then”`);
      need(go(p.q), f.a, 'the condition');
      return f.b;
    }
    case 'notE': {
      const f = go(p.p);
      if (f.k !== 'not') return bad(`${show(f)} is not a denial`);
      need(go(p.q), f.a, 'what is denied');
      return BOT;
    }
    case 'iffI': {
      const f = go(p.p);
      if (f.k !== 'imp') return bad(`${show(f)} is not an “if … then”`);
      need(go(p.q), imp(f.b, f.a), 'the way back');
      return iff(f.a, f.b);
    }
    case 'iffE1':
    case 'iffE2': {
      const f = go(p.p);
      if (f.k !== 'iff') return bad(`${show(f)} is not an “exactly when”`);
      return p.r === 'iffE1' ? imp(f.a, f.b) : imp(f.b, f.a);
    }
    case 'raa':
      if (!classical) return bad('proof by contradiction is switched off');
      need(go(p.p, [...hyps, [p.h, not(p.f)]]), BOT, 'by contradiction');
      return p.f;
    case 'allI': {
      // p.f is the body in terms of p.v; the proof must establish it for an unmentioned x.
      const whole: Formula = { k: 'all', v: p.v, a: p.f };
      if (isFreeIn(p.x, hyps) || freeVars(whole).has(p.x)) return bad(`${p.x} is already in use, so it is not arbitrary`);
      need(go(p.p), subst(p.f, p.v, v(p.x)), `for an arbitrary ${p.x}`);
      return whole;
    }
    case 'allE': {
      const f = go(p.p);
      return f.k === 'all' ? subst(f.a, f.v, p.t) : bad(`${show(f)} is not a “for all”`);
    }
    case 'exI': {
      if (p.f.k !== 'ex') return bad(`${show(p.f)} is not a “there is”`);
      need(go(p.p), subst(p.f.a, p.f.v, p.t), `the example ${showTerm(p.t)}`);
      return p.f;
    }
    case 'exE': {
      const f = go(p.p);
      if (f.k !== 'ex') return bad(`${show(f)} is not a “there is”`);
      if (isFreeIn(p.x, hyps) || freeVars(f).has(p.x)) return bad(`${p.x} is already in use, so it is not a new name`);
      const c = go(p.q, [...hyps, [p.h, subst(f.a, f.v, v(p.x))]]);
      return freeVars(c).has(p.x) ? bad(`the conclusion still mentions ${p.x}`) : c;
    }
    case 'have':
      need(go(p.p), p.f, `the step ${p.h}`);
      return go(p.q, [...hyps, [p.h, p.f]]);
  }
}
export function proves(p: Proof, hyps: Context, goal: Formula, classical: boolean): { ok: true } | { ok: false; why: string } {
  try {
    const f = conclude(p, hyps, classical);
    return same(f, goal) ? { ok: true } : { ok: false, why: `it proves ${show(f)}, not ${show(goal)}` };
  } catch (e) {
    if (e instanceof BadProof) return { ok: false, why: e.message };
    throw e;
  }
}

export const parts = (p: Proof): Proof[] => ('p' in p ? [p.p, ...('q' in p ? [p.q] : []), ...('s' in p ? [p.s] : [])] : []);
export const proofSize = (p: Proof): number => 1 + parts(p).reduce((n, q) => n + proofSize(q), 0);
export const usesClassical = (p: Proof): boolean => p.r === 'raa' || parts(p).some(usesClassical);

/* ------------------------------------------------------------ the same proof as numbered lines */

export type LineRule =
  | 'given' | 'suppose' | 'copy' | '⊤' | '⊥' | '∧ in' | '∧ out' | '∨ in' | '∨ cases' | '→ in' | '→ out' | '¬ in' | '¬ out' | '↔ in' | '↔ out' | 'contradiction' | '∀ in' | '∀ out' | '∃ in' | '∃ out';
export interface Line {
  f: Formula;
  rule: LineRule;
  /** Lines or whole blocks cited, by number from 0. */
  from: readonly (number | readonly [number, number])[];
  /** How many suppositions are open. */
  depth: number;
  /** The new name a block introduces. */
  fresh?: string;
  term?: Term;
}

/** Write the tree as lines with nested blocks, the way Fitch and Jaśkowski set proofs out. */
export function lines(p: Proof, hyps: Context, classical: boolean): Line[] {
  const out: Line[] = [];
  const put = (l: Line) => out.push(l) - 1;
  const where: [string, number][] = [];
  hyps.forEach(([h, f]) => where.push([h, put({ f, rule: 'given', from: [], depth: 0 })]));
  const block = (h: string | null, f: Formula | null, q: Proof, ctx: Context, depth: number, fresh?: string): readonly [number, number] => {
    const start = put(f ? { f, rule: 'suppose', from: [], depth: depth + 1, fresh } : { f: TOP, rule: 'suppose', from: [], depth: depth + 1, fresh });
    if (h) where.push([h, start]);
    let end = go(q, h && f ? [...ctx, [h, f]] : ctx, depth + 1);
    // A block must end with its own last line.
    if (end !== out.length - 1) end = put({ f: out[end].f, rule: 'copy', from: [end], depth: depth + 1 });
    if (h) where.pop();
    return [start, end];
  };
  const go = (q: Proof, ctx: Context, depth: number): number => {
    const say = (rule: LineRule, from: Line['from'], extra: Partial<Line> = {}) => put({ f: conclude(q, ctx, classical), rule, from, depth, ...extra });
    switch (q.r) {
      case 'hole': return bad('the proof has a gap');
      case 'hyp': {
        for (let i = where.length - 1; i >= 0; i--) if (where[i][0] === q.h) return where[i][1];
        return bad(`${q.h} is not available here`);
      }
      case 'topI': return say('⊤', []);
      case 'botE': return say('⊥', [go(q.p, ctx, depth)]);
      case 'andI':
      case 'iffI': {
        const a = go(q.p, ctx, depth);
        return say(q.r === 'andI' ? '∧ in' : '↔ in', [a, go(q.q, ctx, depth)]);
      }
      case 'andE1':
      case 'andE2': return say('∧ out', [go(q.p, ctx, depth)]);
      case 'iffE1':
      case 'iffE2': return say('↔ out', [go(q.p, ctx, depth)]);
      case 'orI1':
      case 'orI2': return say('∨ in', [go(q.p, ctx, depth)]);
      case 'orE': {
        const f = conclude(q.p, ctx, classical);
        const a = go(q.p, ctx, depth);
        if (f.k !== 'or') return bad('not an “or”');
        const b = block(q.h, f.a, q.q, ctx, depth);
        return say('∨ cases', [a, b, block(q.k, f.b, q.s, ctx, depth)]);
      }
      case 'impI': return say('→ in', [block(q.h, q.f, q.p, ctx, depth)]);
      case 'notI': return say('¬ in', [block(q.h, q.f, q.p, ctx, depth)]);
      case 'raa': return say('contradiction', [block(q.h, not(q.f), q.p, ctx, depth)]);
      case 'impE':
      case 'notE': {
        const a = go(q.p, ctx, depth);
        return say(q.r === 'impE' ? '→ out' : '¬ out', [a, go(q.q, ctx, depth)]);
      }
      case 'allI': return say('∀ in', [block(null, null, q.p, ctx, depth, q.x)]);
      case 'allE': return say('∀ out', [go(q.p, ctx, depth)], { term: q.t });
      case 'exI': return say('∃ in', [go(q.p, ctx, depth)], { term: q.t });
      case 'exE': {
        const f = conclude(q.p, ctx, classical);
        const a = go(q.p, ctx, depth);
        if (f.k !== 'ex') return bad('not a “there is”');
        return say('∃ out', [a, block(q.h, subst(f.a, f.v, v(q.x)), q.q, ctx, depth, q.x)]);
      }
      case 'have': {
        const a = go(q.p, ctx, depth);
        where.push([q.h, a]);
        const b = go(q.q, [...ctx, [q.h, q.f]], depth);
        where.pop();
        return b;
      }
    }
  };
  const last = go(p, hyps, 0);
  if (last !== out.length - 1) put({ f: out[last].f, rule: 'copy', from: [last], depth: 0 });
  return out;
}

/** Judge numbered lines on their own terms: each must follow from the lines it cites, which must still be open. −1 when all is well. */
export function checkLines(ls: readonly Line[], classical: boolean): { line: number; why: string } | null {
  const blockOf = (i: number): number[] => {
    // The suppositions open at line i, outermost first.
    const open: number[] = [];
    for (let j = 0; j <= i; j++) {
      open.length = Math.min(open.length, ls[j].rule === 'suppose' ? ls[j].depth - 1 : ls[j].depth);
      if (ls[j].rule === 'suppose') open.push(j);
    }
    return open;
  };
  for (let i = 0; i < ls.length; i++) {
    const { f, rule, from, depth, fresh } = ls[i];
    const no = (why: string) => ({ line: i, why });
    const mine = blockOf(i);
    if (mine.length !== depth) return no('its place in the blocks is wrong');
    const cited: Formula[] = [];
    const blocks: { start: Line; end: Formula }[] = [];
    for (const c of from) {
      const [s, e] = typeof c === 'number' ? [c, c] : c;
      if (!(s >= 0 && s <= e && e < i)) return no('it cites a line that does not come before it');
      const open = blockOf(s);
      if (typeof c === 'number') {
        if (open.some((b, j) => mine[j] !== b)) return no(`line ${c + 1} belongs to a supposition that has been closed`);
        cited.push(ls[c].f);
      } else {
        const inner = blockOf(e);
        if (ls[s].rule !== 'suppose' || inner.at(-1) !== s || open.slice(0, -1).some((b, j) => mine[j] !== b) || open.length !== depth + 1) return no('it cites something that is not a finished block');
        if (e + 1 < ls.length && blockOf(e + 1).includes(s)) return no('it cites a block that is not finished');
        blocks.push({ start: ls[s], end: ls[e].f });
      }
    }
    const [a, b] = cited;
    const [k, l] = blocks;
    const eq = (x: Formula | undefined, y: Formula) => x !== undefined && same(x, y);
    let ok = false;
    switch (rule) {
      case 'given': ok = depth === 0 && ls.slice(0, i).every((x) => x.rule === 'given'); break;
      case 'suppose': {
        ok = true;
        if (fresh) for (let j = 0; j < i; j++) if (mine.slice(0, -1).length >= blockOf(j).length && blockOf(j).every((x, n) => mine[n] === x) && freeVars(ls[j].f).has(fresh)) return no(`${fresh} is not a new name`);
        break;
      }
      case 'copy': ok = eq(a, f); break;
      case '⊤': ok = f.k === 'top'; break;
      case '⊥': ok = a?.k === 'bot'; break;
      case '∧ in': ok = f.k === 'and' && eq(a, f.a) && eq(b, f.b); break;
      case '∧ out': ok = a?.k === 'and' && (same(a.a, f) || same(a.b, f)); break;
      case '∨ in': ok = f.k === 'or' && (eq(a, f.a) || eq(a, f.b)); break;
      case '∨ cases': ok = a?.k === 'or' && !!k && !!l && same(k.start.f, a.a) && same(l.start.f, a.b) && same(k.end, f) && same(l.end, f); break;
      case '→ in': ok = f.k === 'imp' && !!k && same(k.start.f, f.a) && same(k.end, f.b); break;
      case '→ out': ok = a?.k === 'imp' && eq(b, a.a) && same(a.b, f); break;
      case '¬ in': ok = f.k === 'not' && !!k && same(k.start.f, f.a) && k.end.k === 'bot'; break;
      case '¬ out': ok = f.k === 'bot' && a?.k === 'not' && eq(b, a.a); break;
      case '↔ in': ok = f.k === 'iff' && eq(a, imp(f.a, f.b)) && eq(b, imp(f.b, f.a)); break;
      case '↔ out': ok = a?.k === 'iff' && (same(f, imp(a.a, a.b)) || same(f, imp(a.b, a.a))); break;
      case 'contradiction': ok = classical && !!k && same(k.start.f, not(f)) && k.end.k === 'bot'; break;
      case '∀ in': ok = f.k === 'all' && !!k?.start.fresh && !freeVars(f).has(k.start.fresh) && same(k.end, subst(f.a, f.v, v(k.start.fresh))); break;
      case '∀ out': ok = a?.k === 'all' && !!ls[i].term && same(f, subst(a.a, a.v, ls[i].term)); break;
      case '∃ in': ok = f.k === 'ex' && !!ls[i].term && eq(a, subst(f.a, f.v, ls[i].term)); break;
      case '∃ out': ok = a?.k === 'ex' && !!k?.start.fresh && !freeVars(f).has(k.start.fresh) && !freeVars(a).has(k.start.fresh) && same(k.start.f, subst(a.a, a.v, v(k.start.fresh))) && same(k.end, f); break;
    }
    if (!ok) return no(rule === 'contradiction' && !classical ? 'proof by contradiction is switched off' : `“${rule}” does not give this from the lines it cites`);
  }
  return null;
}
