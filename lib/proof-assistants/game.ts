/** A proof in progress, one move at a time. Positions never change, so going back is free. */
import { Elaborator, assumptions } from './elaborate';
import { Kernel, KernelError } from './kernel';
import { type Goal, perform } from './moves';
import { type Move, parseMove } from './parser';
import { print } from './print';
import { messageOf, readStatement } from './session';
import { type Decl, type Free, type Term, cnst, metered, same, some, sort, spine } from './term';

interface Known {
  name: string;
  type: Term;
  text: string;
  /** Data such as a number or a proposition, as against a fact. */
  data: boolean;
}
export interface OpenGoal {
  known: Known[];
  type: Term;
  text: string;
}
export type Outcome = { ok: true; position: Position } | { ok: false; message: string };

/** How many nodes one move may look at. */
const NODES = 10_000_000;

export class Position {
  private constructor(readonly kernel: Kernel, readonly statement: Term, private readonly gaps: Elaborator['gaps'], private readonly goals: readonly Goal[], private readonly root: Term, readonly script: readonly string[]) {}

  static start(statement: string | Term, kernel: Kernel): Position {
    const type = typeof statement === 'string' ? readStatement(statement, kernel) : statement;
    const el = new Elaborator(kernel.fork());
    const root = el.gap([], type);
    return new Position(kernel, type, el.gaps, [{ gap: root, ctx: [], type }], root, []);
  }
  private elaborator(): Elaborator {
    const el = new Elaborator(this.kernel.fork());
    el.gaps = this.gaps.map((g) => ({ ...g }));
    return el;
  }
  play(text: string | Move, label = typeof text === 'string' ? text : text.m): Outcome {
    try {
      const el = this.elaborator();
      const goals = metered(NODES, () => perform(el, this.goals, typeof text === 'string' ? parseMove(text) : text));
      return { ok: true, position: new Position(this.kernel, this.statement, el.gaps, goals.map((g) => ({ ...g, type: el.tidy(g.type), ctx: g.ctx })), this.root, [...this.script, label]) };
    } catch (e) {
      return { ok: false, message: messageOf(e) };
    }
  }
  /** Play several moves. Stops at the first that fails. */
  playAll(moves: readonly string[]): Position {
    if (!moves.length) return this;
    const r = this.play(moves[0]);
    return r.ok ? r.position.playAll(moves.slice(1)) : this;
  }
  get done(): boolean {
    return this.goals.length === 0;
  }
  get left(): number {
    return this.goals.length;
  }
  open(): OpenGoal[] {
    const el = this.elaborator();
    return this.goals.map((g) => {
      const type = el.tidy(g.type);
      return { type, text: print(type), known: g.ctx.filter((x) => !x.x.startsWith('_')).map((x) => known(el, x)) };
    });
  }
  /** The proof so far. Gaps are shown as numbered boxes, in the order they will be filled. */
  term(): Term {
    const el = this.elaborator();
    const t = el.tidy(this.root);
    const ids = this.goals.map((g) => (spine(el.tidy(g.gap))[0] as Extract<Term, { k: 'meta' }>).id);
    const box = (s: Term): Term => {
      const [h] = spine(s);
      if (h.k === 'meta') return cnst(ids.includes(h.id) ? `⬚${ids.indexOf(h.id) + 1}` : '⬚');
      if (s.k === 'app') return { ...s, f: box(s.f), a: box(s.a) };
      return s.k === 'pi' || s.k === 'lam' ? { ...s, a: box(s.a), b: box(s.b) } : s;
    };
    return box(t);
  }
  /** Hand the finished term to the kernel. */
  submit(kernel: Kernel = this.kernel): { ok: boolean; message?: string; decl: Decl; assumes: string[] } {
    const decl: Decl = { k: 'def', name: 'yours', type: this.statement, value: this.elaborator().tidy(this.root), theorem: true };
    try {
      if (some(decl.value, (s) => s.k === 'meta')) throw new KernelError('the proof still has a gap in it', 'variable');
      const k = kernel.fork();
      k.add(decl);
      return { ok: true, decl, assumes: assumptions(k, decl.name) };
    } catch (e) {
      if (!(e instanceof KernelError)) throw e;
      return { ok: false, message: e.message, decl, assumes: [] };
    }
  }
}
function known(el: Elaborator, x: Free): Known {
  const type = el.tidy(x.type);
  return { name: x.x, type, text: print(type), data: el.level(type) > 0 };
}

/** Moves worth offering for a goal, given what is known. Each is something a reader could also type. */
export function suggest(g: OpenGoal, kernel: Kernel, lemmas: readonly string[] = []): string[] {
  const out: string[] = [];
  const [h, args] = spine(g.type);
  const name = h.k === 'const' ? h.name : '';
  if (g.type.k === 'pi') out.push('intro');
  if (name === 'And' || name === 'Iff' || name === 'True') out.push('constructor');
  if (name === 'Or') out.push('left', 'right');
  if (name === 'Exists') for (const x of [...g.known.filter((k) => k.data && same(k.type, args[0])).map((k) => k.name), '0', '1']) out.push(`exists ${x}`);
  if (name === 'Eq') out.push('rfl');
  const headOf = (t: Term) => (t.k === 'pi' ? 'pi' : JSON.stringify([spine(t)[0].k, (spine(t)[0] as { name?: string }).name, (spine(t)[0] as { id?: number }).id]));
  if (g.known.some((k) => !k.data && headOf(k.type) === headOf(g.type))) out.push('assumption');
  for (const k of g.known) {
    if (k.data) {
      if (k.type.k === 'const' && k.type.name === 'Nat' && g.type.k !== 'pi') out.push(`induction ${k.name}`);
      continue;
    }
    let t = k.type;
    let depth = 0;
    while (t.k === 'pi' && depth < 6) {
      t = t.b;
      depth++;
    }
    const [e] = spine(k.type);
    if (e.k === 'const' && ['And', 'Or', 'False', 'Exists', 'Iff'].includes(e.name)) out.push(`cases ${k.name}`);
    if (depth) out.push(`apply ${k.name}`);
    const [r] = spine(t);
    if (r.k === 'const' && r.name === 'Eq') out.push(`rw [${k.name}]`, `rw [← ${k.name}]`);
  }
  if (name === 'Eq' || name === 'le') out.push('compute');
  for (const l of lemmas) {
    let t = kernel.env.get(l)?.type ?? sort(0);
    while (t.k === 'pi') t = t.b;
    const [r] = spine(t);
    if (r.k === 'const' && r.name === 'Eq' && name === 'Eq') out.push(`rw [${l}]`);
    if (r.k !== 'const' || r.name === name || r.name === 'False') out.push(`apply ${l}`);
  }
  return out;
}
/** The suggestions that really do something, with where each leads. */
export function playable(p: Position, lemmas: readonly string[] = []): { move: string; next: Position }[] {
  const [g] = p.open();
  if (!g) return [];
  return metered(3 * NODES, () => suggest(g, p.kernel, lemmas).flatMap((move) => {
    const r = p.play(move);
    return r.ok ? [{ move, next: r.position }] : [];
  }));
}
