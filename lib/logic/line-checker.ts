/**
 * The second checker. It judges a proof written as numbered lines, and it shares nothing with the kernel but the type of
 * a formula: every import here is a type. The kernel renames bound variables and puts terms in; this checker never does
 * either. It turns a formula into a text in which each bound variable is a number, and a “case” of ∀x A is the text of A
 * read with x standing for the term. Two formulas are the same exactly when their texts are.
 */
import type { Formula, Term } from './formula';
import type { Line } from './kernel';

type Stands = readonly (readonly [name: string, text: string])[];

function termText(t: Term, stands: Stands): string {
  if (t.t === 'fn') return `${t.name}(${t.args.map((a) => termText(a, stands)).join(',')})`;
  for (let i = stands.length - 1; i >= 0; i--) if (stands[i][0] === t.name) return stands[i][1];
  return `?${t.name};`;
}
/** Bound variables become #0, #1, … by depth. Free ones become ?x; so that a search for “?x;” finds them and nothing else. */
function text(f: Formula, stands: Stands = [], depth = 0): string {
  switch (f.k) {
    case 'atom': return `<${f.p}:${f.args.map((a) => termText(a, stands)).join(',')}>`;
    case 'top': return 'T';
    case 'bot': return 'F';
    case 'all':
    case 'ex': return `${f.k}{${text(f.a, [...stands, [f.v, `#${depth}`]], depth + 1)}}`;
    case 'not':
    case 'box':
    case 'dia': return `${f.k}{${text(f.a, stands, depth)}}`;
    default: return `${f.k}{${text(f.a, stands, depth)}|${text(f.b, stands, depth)}}`;
  }
}
const arrow = (a: string, b: string) => `imp{${a}|${b}}`;

export interface Claim {
  facts: readonly Formula[];
  /** Left out when the question is only whether the lines hang together. */
  goal?: Formula;
  classical: boolean;
}

/** The first line that does not follow, or null when every line does and the last one is the goal. */
export function checkLines(ls: readonly Line[], { facts, goal, classical }: Claim): { line: number; why: string } | null {
  const known = new Set(facts.map((f) => text(f)));
  const texts = ls.map((l) => text(l.f));
  /** For each line, the suppositions it stands under, outermost first. */
  const under: number[][] = [];
  const within = (outer: readonly number[], inner: readonly number[]) => outer.length <= inner.length && outer.every((x, i) => inner[i] === x);

  for (let i = 0; i < ls.length; i++) {
    const { f, rule, from, depth, fresh, term } = ls[i];
    const no = (why: string) => ({ line: i, why });
    const before = i ? under[i - 1] : [];
    const opens = rule === 'suppose';
    if (!Number.isInteger(depth) || depth < (opens ? 1 : 0) || before.length < (opens ? depth - 1 : depth)) return no('its place in the blocks is wrong');
    under.push(opens ? [...before.slice(0, depth - 1), i] : before.slice(0, depth));
    const mine = under[i];

    const single: number[] = [];
    const blocks: { start: number; end: number }[] = [];
    for (const c of from) {
      if (typeof c === 'number') {
        if (!(c >= 0 && c < i)) return no('it cites a line that does not come before it');
        if (!within(under[c], mine)) return no(`line ${c + 1} belongs to a supposition that has been closed`);
        single.push(c);
      } else {
        const [start, end] = c;
        if (!(start >= 0 && start <= end && end < i)) return no('it cites a line that does not come before it');
        if (ls[start].rule !== 'suppose' || under[end].at(-1) !== start || !within(under[start].slice(0, -1), mine)) return no('it cites something that is not a finished block');
        if (under[end + 1].includes(start)) return no('it cites a block that is not finished');
        blocks.push({ start, end });
      }
    }
    const me = texts[i];
    const a = single.length ? ls[single[0]].f : undefined;
    const [ta, tb] = single.map((j) => texts[j]);
    const [k, l] = blocks;
    /** The block supposes the first text and ends in the second. */
    const runs = (x: typeof k | undefined, first: string, last: string) => !!x && texts[x.start] === first && texts[x.end] === last;
    /** The name a block introduces, if the block has one. */
    const novel = k ? ls[k.start].fresh : undefined;
    const caseOf = (g: { v: string; a: Formula }, by: string) => text(g.a, [[g.v, by]]);
    const F = 'F';
    let ok = false;
    switch (rule) {
      case 'given':
        ok = known.has(me) && depth === 0;
        break;
      case 'suppose': {
        // A new name must not occur in anything that is still being assumed.
        const clash = fresh !== undefined && [...facts.map((g) => text(g)), ...mine.slice(0, -1).map((j) => texts[j])].some((t) => t.includes(`?${fresh};`));
        if (clash) return no(`${fresh} is not a new name`);
        ok = true;
        break;
      }
      case 'copy': ok = ta === me; break;
      case '⊤': ok = me === 'T'; break;
      case '⊥': ok = ta === F; break;
      case '∧ in': ok = ta !== undefined && tb !== undefined && me === `and{${ta}|${tb}}`; break;
      case '∧ out': ok = a?.k === 'and' && (text(a.a) === me || text(a.b) === me); break;
      case '∨ in': ok = ta !== undefined && f.k === 'or' && (text(f.a) === ta || text(f.b) === ta); break;
      case '∨ cases': ok = a?.k === 'or' && runs(k, text(a.a), me) && runs(l, text(a.b), me); break;
      case '→ in': ok = !!k && me === arrow(texts[k.start], texts[k.end]); break;
      case '→ out': ok = ta !== undefined && tb !== undefined && ta === arrow(tb, me); break;
      case '¬ in': ok = !!k && texts[k.end] === F && me === `not{${texts[k.start]}}`; break;
      case '¬ out': ok = tb !== undefined && me === F && ta === `not{${tb}}`; break;
      case '↔ in': ok = f.k === 'iff' && ta === arrow(text(f.a), text(f.b)) && tb === arrow(text(f.b), text(f.a)); break;
      case '↔ out': ok = a?.k === 'iff' && (me === arrow(text(a.a), text(a.b)) || me === arrow(text(a.b), text(a.a))); break;
      case 'contradiction':
        if (!classical) return no('proof by contradiction is switched off');
        ok = runs(k, `not{${me}}`, F);
        break;
      // The block may assume nothing at all: it only introduces a name.
      case '∀ in': ok = f.k === 'all' && novel !== undefined && !me.includes(`?${novel};`) && runs(k, 'T', caseOf(f, `?${novel};`)); break;
      case '∀ out': ok = a?.k === 'all' && !!term && me === caseOf(a, termText(term, [])); break;
      case '∃ in': ok = f.k === 'ex' && !!term && ta === caseOf(f, termText(term, [])); break;
      case '∃ out': ok = a?.k === 'ex' && novel !== undefined && !ta.includes(`?${novel};`) && !me.includes(`?${novel};`) && runs(k, caseOf(a, `?${novel};`), me); break;
    }
    if (!ok) return no(rule === 'given' ? 'it is not one of the facts you were given' : `“${rule}” does not give this from the lines it cites`);
  }
  if (goal) {
    const end = ls.length - 1;
    if (end < 0) return { line: 0, why: 'there is no line at all' };
    if (under[end].length || texts[end] !== text(goal)) return { line: end, why: 'the last line is not the goal' };
  }
  return null;
}
