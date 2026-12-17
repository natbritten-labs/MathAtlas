/**
 * Editing operations on automata for the interactive editors: each returns a new automaton and
 * leaves the input alone. States keep their numbers except when one is deleted, when the later
 * ones move down by one.
 */

import { EPSILON, stateName, type Automaton } from './automata';

/** Most states an editor allows, to keep diagrams legible and constructions fast. */
export const MAX_EDIT_STATES = 12;

export function addState(a: Automaton): Automaton {
  if (a.states >= MAX_EDIT_STATES) return a;
  // After a deletion the names need not be q0 … qn−1, so pick the first unused one.
  let k = a.states;
  while (a.names?.includes(`q${k}`)) k++;
  const names = a.names ? [...a.names, `q${k}`] : undefined;
  return { ...a, states: a.states + 1, accepting: [...a.accepting, false], names };
}

export function removeState(a: Automaton, q: number): Automaton {
  if (a.states <= 1 || q < 0 || q >= a.states) return a;
  const shift = (s: number) => (s > q ? s - 1 : s);
  const edges = a.edges.filter((e) => e.from !== q && e.to !== q).map((e) => ({ ...e, from: shift(e.from), to: shift(e.to) }));
  const start = a.start === q ? 0 : shift(a.start);
  return {
    ...a,
    states: a.states - 1,
    accepting: a.accepting.filter((_, s) => s !== q),
    edges,
    start,
    names: a.names?.filter((_, s) => s !== q),
  };
}

export function toggleAccepting(a: Automaton, q: number): Automaton {
  return { ...a, accepting: a.accepting.map((x, s) => (s === q ? !x : x)) };
}

export function setStart(a: Automaton, q: number): Automaton {
  return q >= 0 && q < a.states ? { ...a, start: q } : a;
}

/**
 * Set the transition from q on a symbol. In deterministic mode this replaces any existing edge on
 * that symbol; otherwise it toggles the edge q → t (adding it, or removing it if present).
 * `to` null removes every edge from q on the symbol.
 */
export function setTransition(a: Automaton, from: number, symbol: string, to: number | null, deterministic: boolean): Automaton {
  if (deterministic && symbol === EPSILON) return a;
  if (to === null) return { ...a, edges: a.edges.filter((e) => !(e.from === from && e.symbol === symbol)) };
  if (deterministic) {
    const edges = a.edges.filter((e) => !(e.from === from && e.symbol === symbol));
    return { ...a, edges: [...edges, { from, to, symbol }] };
  }
  const exists = a.edges.some((e) => e.from === from && e.to === to && e.symbol === symbol);
  return {
    ...a,
    edges: exists ? a.edges.filter((e) => !(e.from === from && e.to === to && e.symbol === symbol)) : [...a.edges, { from, to, symbol }],
  };
}

/** Targets from q on a symbol, as names, for a table cell. */
export function targetsText(a: Automaton, from: number, symbol: string): string {
  return a.edges
    .filter((e) => e.from === from && e.symbol === symbol)
    .map((e) => stateName(a, e.to))
    .join(', ');
}

/**
 * Parse a table cell ("q1, q2" or "1 2") into state numbers. Unknown names are reported rather
 * than ignored.
 */
export function parseTargets(a: Automaton, text: string): { targets: number[]; error: string | null } {
  const parts = text.split(/[\s,]+/).filter(Boolean);
  const targets: number[] = [];
  for (const p of parts) {
    let q = Array.from({ length: a.states }, (_, s) => s).find((s) => stateName(a, s) === p);
    if (q === undefined && /^q?\d+$/.test(p)) {
      const n = Number(p.replace(/^q/, ''));
      if (n < a.states) q = n;
    }
    if (q === undefined) return { targets, error: `no state called ${p}` };
    if (!targets.includes(q)) targets.push(q);
  }
  return { targets, error: null };
}

/** Replace every edge from q on a symbol with edges to the given targets. */
export function setTargets(a: Automaton, from: number, symbol: string, targets: number[]): Automaton {
  const edges = a.edges.filter((e) => !(e.from === from && e.symbol === symbol));
  return { ...a, edges: [...edges, ...targets.map((to) => ({ from, to, symbol }))] };
}
