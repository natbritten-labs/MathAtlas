/**
 * Switch-level circuits: networks of switches in series and in parallel, which is how relays and
 * transistors compute before anyone draws a gate symbol.
 *
 * A switch is controlled by a literal (an input, or its complement). A normally open relay contact
 * or an n-channel transistor closes when its literal is 1; a normally closed contact or a
 * p-channel transistor closes when it is 0. Series networks conduct when every part does (AND),
 * parallel networks when any part does (OR), which is the observation of Shannon's 1937 thesis.
 *
 * A static CMOS gate is a pull-up network of p-channel transistors between the supply and the
 * output, and a pull-down network of n-channel transistors between the output and ground, wired
 * as duals (series in one is parallel in the other), so exactly one of them conducts for every
 * input. Break the duality and some inputs leave the output floating or short the supply to ground.
 */

/** 'n': closes when its literal is 1 (n-channel, normally open). 'p': closes when it is 0 (p-channel, normally closed). */
export type SwitchType = 'n' | 'p';

export interface Literal {
  name: string;
  negated: boolean;
}

export type SwitchNet =
  | { kind: 'switch'; id: string; type: SwitchType; literal: Literal }
  | { kind: 'series'; id: string; parts: SwitchNet[] }
  | { kind: 'parallel'; id: string; parts: SwitchNet[] };

export type Inputs = Record<string, 0 | 1>;

export const literalValue = (l: Literal, inputs: Inputs): 0 | 1 => ((inputs[l.name] ?? 0) ^ (l.negated ? 1 : 0)) as 0 | 1;

/** Whether one switch is closed. */
export function switchClosed(s: Extract<SwitchNet, { kind: 'switch' }>, inputs: Inputs): boolean {
  const v = literalValue(s.literal, inputs);
  return s.type === 'n' ? v === 1 : v === 0;
}

/** Whether the network connects its two ends. */
export function conducts(net: SwitchNet, inputs: Inputs): boolean {
  if (net.kind === 'switch') return switchClosed(net, inputs);
  if (net.kind === 'series') return net.parts.every((p) => conducts(p, inputs));
  return net.parts.some((p) => conducts(p, inputs));
}

/**
 * The ids of every node (switches and sub-networks) on a closed path between the two ends, empty
 * when the network does not conduct. Series: all parts are on the path. Parallel: the parts that
 * conduct.
 */
export function pathNodes(net: SwitchNet, inputs: Inputs, out = new Set<string>()): Set<string> {
  if (!conducts(net, inputs)) return out;
  out.add(net.id);
  if (net.kind !== 'switch') for (const p of net.parts) if (conducts(p, inputs)) pathNodes(p, inputs, out);
  return out;
}

export const switches = (net: SwitchNet): Extract<SwitchNet, { kind: 'switch' }>[] =>
  net.kind === 'switch' ? [net] : net.parts.flatMap(switches);

/** The most switches any closed path must pass through in series (sets how slow a CMOS gate is). */
export function seriesDepth(net: SwitchNet): number {
  if (net.kind === 'switch') return 1;
  if (net.kind === 'series') return net.parts.reduce((s, p) => s + seriesDepth(p), 0);
  return Math.max(...net.parts.map(seriesDepth));
}

/** The dual network: series ↔ parallel, each switch of the other type, same literals. */
export function dual(net: SwitchNet, prefix = 'u'): SwitchNet {
  if (net.kind === 'switch') return { kind: 'switch', id: `${prefix}${net.id}`, type: net.type === 'n' ? 'p' : 'n', literal: net.literal };
  return { kind: net.kind === 'series' ? 'parallel' : 'series', id: `${prefix}${net.id}`, parts: net.parts.map((p) => dual(p, prefix)) };
}

/** Rebuild a network with its top-level combination flipped (series ↔ parallel), keeping the switches. */
export function flipTop(net: SwitchNet): SwitchNet {
  if (net.kind === 'switch') return net;
  return { ...net, kind: net.kind === 'series' ? 'parallel' : 'series' };
}

// ── Building networks ───────────────────────────────────────────────────────

let counter = 0;
const nextId = (p: string) => `${p}${counter++}`;

export const sw = (name: string, type: SwitchType = 'n', negated = false, id?: string): SwitchNet => ({
  kind: 'switch',
  id: id ?? nextId('s'),
  type,
  literal: { name, negated },
});
export const series = (...parts: SwitchNet[]): SwitchNet => ({ kind: 'series', id: nextId('S'), parts });
export const parallel = (...parts: SwitchNet[]): SwitchNet => ({ kind: 'parallel', id: nextId('P'), parts });

// ── CMOS gates ──────────────────────────────────────────────────────────────

/** One CMOS stage: pull-up (p-type) and pull-down (n-type) networks driving an output. */
export interface CmosStage {
  output: string;
  pullUp: SwitchNet;
  pullDown: SwitchNet;
}

/** 1 or 0 when exactly one network conducts; 'Z' (floating) when neither; 'short' when both. */
export type StageValue = 0 | 1 | 'Z' | 'short';

export function stageValue(s: CmosStage, inputs: Inputs): StageValue {
  const up = conducts(s.pullUp, inputs);
  const down = conducts(s.pullDown, inputs);
  if (up && down) return 'short';
  if (up) return 1;
  if (down) return 0;
  return 'Z';
}

/**
 * Evaluate stages in order; each stage's output becomes an input of later stages. A floating or
 * shorted output is passed on as 0 (its value is not defined; callers should report it).
 */
export function evalStages(stages: readonly CmosStage[], inputs: Inputs): { values: Record<string, StageValue>; all: Inputs } {
  const all: Inputs = { ...inputs };
  const values: Record<string, StageValue> = {};
  for (const s of stages) {
    const v = stageValue(s, all);
    values[s.output] = v;
    all[s.output] = v === 1 ? 1 : 0;
  }
  return { values, all };
}

/** A complementary stage from its pull-down network: the output is NOT(pull-down function). */
export function complementaryStage(output: string, pullDown: SwitchNet): CmosStage {
  return { output, pullDown, pullUp: dual(pullDown, `${output}u`) };
}

export type CmosGateKind = 'NOT' | 'NAND' | 'NOR' | 'AND' | 'OR' | 'NAND3';

/** The textbook static CMOS gates, as stages. AND and OR are a NAND or NOR followed by a NOT. */
export function cmosGate(kind: CmosGateKind): CmosStage[] {
  const n = (name: string, id: string) => sw(name, 'n', false, id);
  switch (kind) {
    case 'NOT':
      return [complementaryStage('Y', n('A', 'nA'))];
    case 'NAND':
      return [complementaryStage('Y', { kind: 'series', id: 'pd', parts: [n('A', 'nA'), n('B', 'nB')] })];
    case 'NAND3':
      return [complementaryStage('Y', { kind: 'series', id: 'pd', parts: [n('A', 'nA'), n('B', 'nB'), n('C', 'nC')] })];
    case 'NOR':
      return [complementaryStage('Y', { kind: 'parallel', id: 'pd', parts: [n('A', 'nA'), n('B', 'nB')] })];
    case 'AND':
      return [complementaryStage('W', { kind: 'series', id: 'pd', parts: [n('A', 'nA'), n('B', 'nB')] }), complementaryStage('Y', n('W', 'nW'))];
    case 'OR':
      return [complementaryStage('W', { kind: 'parallel', id: 'pd', parts: [n('A', 'nA'), n('B', 'nB')] }), complementaryStage('Y', n('W', 'nW'))];
  }
}

export const transistorCount = (stages: readonly CmosStage[]) => stages.reduce((s, g) => s + switches(g.pullUp).length + switches(g.pullDown).length, 0);

/** The inputs a list of stages reads (excluding outputs of earlier stages), in first-seen order. */
export function stageInputs(stages: readonly CmosStage[]): string[] {
  const outs = new Set(stages.map((s) => s.output));
  const seen: string[] = [];
  for (const s of stages)
    for (const t of [...switches(s.pullDown), ...switches(s.pullUp)]) if (!outs.has(t.literal.name) && !seen.includes(t.literal.name)) seen.push(t.literal.name);
  return seen;
}

// ── Expressions → switch networks ───────────────────────────────────────────

export type Expr = { op: 'var'; name: string; negated: boolean } | { op: 'and' | 'or'; args: Expr[] };

export const MAX_LITERALS = 12;

/**
 * Parse a Boolean expression over single-letter variables A–H: · * & or juxtaposition for AND,
 * + | for OR, parentheses, and a postfix ' or prefix ¬ ! ~ on a variable for NOT. Returns an
 * error message instead of throwing. NOT of a parenthesised group is rejected (a single CMOS
 * stage cannot compute it without De Morgan).
 */
export function parseExpr(text: string): { expr: Expr } | { error: string } {
  const src = text.replace(/\s+/g, '');
  if (!src) return { error: 'Type an expression, such as A·B + C.' };
  if (src.length > 120) return { error: 'That expression is too long; keep it under 120 characters.' };
  let i = 0;
  const peek = () => src[i];
  const fail = (msg: string) => ({ error: msg });
  type R = Expr | { error: string };
  const isErr = (r: R): r is { error: string } => 'error' in r;

  const primary = (): R => {
    const c = peek();
    if (c === undefined) return fail('The expression ends too soon.');
    if ('¬!~'.includes(c)) {
      i++;
      const v = peek();
      if (v === '(') return fail('NOT of a bracket needs De Morgan’s law first: write ¬(A·B) as ¬A + ¬B.');
      const inner = primary();
      if (isErr(inner)) return inner;
      if (inner.op !== 'var') return fail('NOT applies to single variables here.');
      return { ...inner, negated: !inner.negated };
    }
    if (c === '(') {
      i++;
      const e = orExpr();
      if (isErr(e)) return e;
      if (peek() !== ')') return fail('A bracket is not closed.');
      i++;
      if (peek() === "'") return fail('NOT of a bracket needs De Morgan’s law first: write (A·B)′ as A′ + B′.');
      return e;
    }
    const up = c.toUpperCase();
    if (/[A-H]/.test(up)) {
      i++;
      let negated = false;
      while (peek() === "'" || peek() === '′') {
        negated = !negated;
        i++;
      }
      return { op: 'var', name: up, negated };
    }
    if (/[A-Z]/i.test(c)) return fail(`Use variables A to H; ${c} is not one of them.`);
    return fail(`Unexpected “${c}”.`);
  };
  const andExpr = (): R => {
    const args: Expr[] = [];
    for (;;) {
      const p = primary();
      if (isErr(p)) return p;
      args.push(p);
      const c = peek();
      if (c === '·' || c === '*' || c === '&' || c === '.') {
        i++;
        continue;
      }
      if (c !== undefined && (c === '(' || /[A-Za-z¬!~]/.test(c))) continue;
      break;
    }
    return args.length === 1 ? args[0] : { op: 'and', args };
  };
  const orExpr = (): R => {
    const args: Expr[] = [];
    for (;;) {
      const a = andExpr();
      if (isErr(a)) return a;
      args.push(a);
      if (peek() === '+' || peek() === '|') {
        i++;
        continue;
      }
      break;
    }
    return args.length === 1 ? args[0] : { op: 'or', args };
  };
  const e = orExpr();
  if (isErr(e)) return e;
  if (i < src.length) return fail(src[i] === ')' ? 'There is a closing bracket with no opening one.' : `Unexpected “${src[i]}”.`);
  if (literalsOf(e).length > MAX_LITERALS) return fail(`Keep it to ${MAX_LITERALS} literals or fewer; real gates rarely stack more than four transistors.`);
  return { expr: e };
}

export function literalsOf(e: Expr): Literal[] {
  return e.op === 'var' ? [{ name: e.name, negated: e.negated }] : e.args.flatMap(literalsOf);
}

export function evalExpr(e: Expr, inputs: Inputs): 0 | 1 {
  if (e.op === 'var') return literalValue(e, inputs);
  return (e.op === 'and' ? e.args.every((a) => evalExpr(a, inputs) === 1) : e.args.some((a) => evalExpr(a, inputs) === 1)) ? 1 : 0;
}

export function exprText(e: Expr, top = true): string {
  if (e.op === 'var') return e.negated ? `${e.name}′` : e.name;
  const inner = e.args.map((a) => exprText(a, false)).join(e.op === 'and' ? '·' : ' + ');
  return !top && e.op === 'or' ? `(${inner})` : inner;
}

/** The pull-down network computing e: AND → series, OR → parallel, one n-type switch per literal. */
export function pullDownOf(e: Expr, path = 'd'): SwitchNet {
  if (e.op === 'var') return { kind: 'switch', id: path, type: 'n', literal: { name: e.name, negated: e.negated } };
  return { kind: e.op === 'and' ? 'series' : 'parallel', id: path, parts: e.args.map((a, k) => pullDownOf(a, `${path}.${k}`)) };
}

/**
 * Cost of computing NOT(e): as one compound CMOS stage (two transistors per literal, plus an
 * inverter for each distinct complemented input), and as separate two-input gates (each AND or
 * OR is a 6-transistor NAND/NOR plus NOT, the final NOT 2 more, and the same input inverters).
 */
export function compoundCost(e: Expr): { compound: number; separate: number; inverters: number; stack: number } {
  const lits = literalsOf(e);
  const inverters = new Set(lits.filter((l) => l.negated).map((l) => l.name)).size;
  const binaryOps = (x: Expr): number => (x.op === 'var' ? 0 : x.args.length - 1 + x.args.reduce((s, a) => s + binaryOps(a), 0));
  const pd = pullDownOf(e);
  return {
    compound: 2 * lits.length + 2 * inverters,
    separate: 6 * binaryOps(e) + 2 + 2 * inverters,
    inverters,
    stack: Math.max(seriesDepth(pd), seriesDepth(dual(pd))),
  };
}

// ── Layout ──────────────────────────────────────────────────────────────────

/**
 * A series–parallel network laid out on a grid, current flowing top to bottom: series parts are
 * stacked, parallel parts side by side between two short rails. Each switch occupies a 1×1 cell
 * whose terminals are the middles of its top and bottom edges. Wire segments carry the id of the
 * node whose path lights them (see pathNodes).
 */
export interface SpLayout {
  width: number;
  height: number;
  switches: { id: string; x: number; y: number }[];
  wires: { x1: number; y1: number; x2: number; y2: number; lit: string[] }[];
}

const RAIL = 0.3;

export function layoutNet(net: SwitchNet): SpLayout {
  if (net.kind === 'switch') return { width: 1, height: 1, switches: [{ id: net.id, x: 0, y: 0 }], wires: [] };
  const kids = net.parts.map(layoutNet);
  const shift = (l: SpLayout, dx: number, dy: number): SpLayout => ({
    ...l,
    switches: l.switches.map((s) => ({ ...s, x: s.x + dx, y: s.y + dy })),
    wires: l.wires.map((w) => ({ ...w, x1: w.x1 + dx, x2: w.x2 + dx, y1: w.y1 + dy, y2: w.y2 + dy })),
  });
  if (net.kind === 'series') {
    const width = Math.max(...kids.map((k) => k.width));
    let y = 0;
    const out: SpLayout = { width, height: 0, switches: [], wires: [] };
    for (const k of kids) {
      const s = shift(k, (width - k.width) / 2, y);
      out.switches.push(...s.switches);
      out.wires.push(...s.wires);
      y += k.height;
    }
    out.height = y;
    return out;
  }
  // Parallel.
  const inner = Math.max(...kids.map((k) => k.height));
  const height = inner + 2 * RAIL;
  const width = kids.reduce((s, k) => s + k.width, 0);
  const out: SpLayout = { width, height, switches: [], wires: [] };
  const centres: { x: number; id: string }[] = [];
  let x = 0;
  net.parts.forEach((p, k) => {
    const kid = kids[k];
    const top = RAIL + (inner - kid.height) / 2;
    const s = shift(kid, x, top);
    out.switches.push(...s.switches);
    out.wires.push(...s.wires);
    const cx = x + kid.width / 2;
    centres.push({ x: cx, id: p.id });
    out.wires.push({ x1: cx, y1: 0, x2: cx, y2: top, lit: [p.id] });
    out.wires.push({ x1: cx, y1: top + kid.height, x2: cx, y2: height, lit: [p.id] });
    x += kid.width;
  });
  // Rails: split at every branch and at the parent's terminal (the middle); a piece is lit when a
  // lit branch lies beyond it, seen from the terminal.
  const mid = width / 2;
  const xs = [...new Set([...centres.map((c) => c.x), mid])].sort((a, b) => a - b);
  for (let k = 0; k + 1 < xs.length; k++) {
    const a = xs[k];
    const b = xs[k + 1];
    const beyond = centres.filter((c) => (mid <= a ? c.x >= b : c.x <= a)).map((c) => c.id);
    for (const y of [0, height]) out.wires.push({ x1: a, y1: y, x2: b, y2: y, lit: beyond });
  }
  return out;
}
