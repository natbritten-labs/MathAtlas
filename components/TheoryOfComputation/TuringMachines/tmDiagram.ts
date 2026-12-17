import { layoutStates, type DiagramEdge, type DiagramState } from '../shared/StateDiagram';
import type { TmRule, TuringMachine } from '@/lib/computation/turing';

/**
 * A one-tape Turing machine drawn as a state diagram: one circle per state, edges labelled
 * “read→write,move”. Long state names are shortened to four characters for the circles (the full
 * names are listed in `legend`), so labels stay inside the circles on a phone.
 */
function shortNames(states: readonly string[]): string[] {
  const out: string[] = [];
  states.forEach((s, i) => {
    const candidates = s.length <= 4 ? [s] : [s.slice(0, 3) + s[s.length - 1], s.slice(0, 4), `q${i}`];
    out.push(candidates.find((c) => !out.includes(c)) ?? `q${i}`);
  });
  return out;
}

const edgeText = (r: TmRule) => `${r.read}→${r.write},${r.moves.join('')}`;

export interface TmDiagram {
  states: DiagramState[];
  edges: DiagramEdge[];
  start: number;
  /** Shortened names, as "carr = carry". Empty if no name was shortened. */
  legend: string[];
}

export function tmDiagram(m: TuringMachine): TmDiagram {
  const names = shortNames(m.states);
  const index = (s: string) => m.states.indexOf(s);
  const edges = m.rules.map((r) => ({ from: index(r.state), to: index(r.next), label: edgeText(r) }));
  const start = index(m.start);
  const pos = layoutStates(m.states.length, edges, start);
  const halting = new Set(m.states.filter((s) => !m.rules.some((r) => r.state === s)));
  const states = m.states.map((s, i) => ({
    label: names[i],
    x: pos[i].x,
    y: pos[i].y,
    accepting: m.accept.includes(s) || (m.accept.length === 0 && halting.has(s)),
  }));
  const legend = m.states.flatMap((s, i) => (names[i] === s ? [] : [`${names[i]} = ${s}`]));
  return { states, edges, start, legend };
}
