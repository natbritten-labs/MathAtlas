import { parseMachine } from '@/lib/collatz/turing';

/**
 * A two-symbol Turing machine as an instrument that moves along an endless row of lamps, with its whole
 * history kept as a picture. Machines are in the bbchallenge notation of `lib/collatz/turing.ts`, and
 * steps are counted as there: the step on which the machine stops counts.
 *
 * The history is a stack of lines, each of them the row of lamps at one true moment. For a short run
 * ('each') line n shows step n. For a long one ('turns') it shows the moment when the machine first turns
 * round after n × n steps. The stretch of lamps that the five-state champion uses grows about as the square
 * root of the time, so with squares the picture widens evenly and every stage of the run is seen at the
 * same shape. And as every line catches the machine at one of the two ends of its journey, neighbouring
 * lines are alike, and the ends show as edges of light.
 */

/** Lamps we have room for, half of them on each side of the start. The runs here need under 12,300 a side. */
const SIZE = 1 << 15;
const START = SIZE >> 1;
/** When it was last at a lamp it has not been to */
const NEVER = -1e9;

export type Pace = 'each' | 'turns';

interface Moment { steps: number; head: number; way: number; state: number; ones: number; lo: number; hi: number; lamps: Uint8Array; seen: Int32Array }

export class Walker {
  readonly lamps = new Uint8Array(SIZE);
  /** The step at which the machine last stood at each lamp */
  readonly seen = new Int32Array(SIZE).fill(NEVER);
  steps = 0;
  ones = 0;
  state = 0;
  stopped = false;
  private head = START;
  /** Which way it last went, 0 before its first step */
  private way = 0;
  /** The furthest lamps it has been to */
  private from = START;
  private to = START;
  /** Six numbers a rule: for a dark lamp and then a lit one, what to leave, which way to go, and the next rule (−1 stops) */
  private readonly rules: Int8Array;

  constructor(code: string) {
    const machine = parseMachine(code);
    this.rules = new Int8Array(machine.length * 6);
    // A blank entry ("---") is treated as a stop; no run here reaches one
    machine.forEach((pair, i) => pair.forEach((t, lit) => this.rules.set(t ? [t.write, t.move, t.next] : [lit, 1, -1], i * 6 + lit * 3)));
  }

  /** Lamps are numbered from the one it started at */
  get at() { return this.head - START; }
  get lo() { return this.from - START; }
  get hi() { return this.to - START; }
  lit(lamp: number) { return this.lamps[lamp + START]; }

  /** What it is about to do */
  next() {
    const lit = this.lamps[this.head], k = this.state * 6 + lit * 3;
    return { lit, write: this.rules[k], move: this.rules[k + 1], state: this.rules[k + 2] };
  }

  /**
   * Take up to `count` steps, or fewer if it stops or, given a `goal`, once it stands at that lamp having moved `side`.
   * With `turn`, stop after the first step that goes the other way from the step before it.
   */
  run(count: number, goal = NaN, side = 0, turn = false) {
    if (this.stopped) return;
    const { lamps, seen, rules } = this;
    const aim = goal + START;
    let { head, way, state, ones, from, to, steps } = this;
    const end = steps + count;
    while (steps < end) {
      const lit = lamps[head], k = state * 6 + lit * 3, write = rules[k], move = rules[k + 1];
      seen[head] = steps;
      ones += write - lit;
      lamps[head] = write;
      head += move;
      steps++;
      if (head < from) from = head;
      else if (head > to) to = head;
      if (rules[k + 2] < 0) { this.stopped = true; break; }
      state = rules[k + 2];
      const turned = move === -way;
      way = move;
      if ((turn && turned) || (head === aim && move === side)) break;
      if (head === 1 || head === SIZE - 2) throw new Error('the machine has left the lake');
    }
    Object.assign(this, { head, way, state, ones, from, to, steps });
  }

  save(): Moment {
    const { steps, head, way, state, ones, from, to } = this;
    return { steps, head, way, state, ones, lo: from, hi: to, lamps: this.lamps.slice(from, to + 1), seen: this.seen.slice(from, to + 1) };
  }

  load(m: Moment) {
    this.lamps.fill(0);
    this.seen.fill(NEVER);
    this.lamps.set(m.lamps, m.lo);
    this.seen.set(m.seen, m.lo);
    Object.assign(this, { steps: m.steps, head: m.head, way: m.way, state: m.state, ones: m.ones, from: m.lo, to: m.hi, stopped: false });
  }
}

/** Where a strip of lamps is kept: texel i covers the `each` lamps from `from + i × each` */
export interface Span { from: number; each: number }

/**
 * Write the row of lamps as `columns` pairs of bytes: how many of a texel's lamps are lit, and how warm those are.
 * A lamp cools after the machine passes: mostly within a sixth of a journey along the row, a little of it over a
 * whole journey, and the last of it over a twelfth of the time that the machine has run.
 * Lit lamps often repeat every three (one lit, two dark), which beats against texels of 2, 4 or 8 lamps, so each
 * texel takes the mean of itself and of itself moved one lamp to either side: that pattern then comes out perfectly even.
 */
export function writeRow(w: Walker, { from, each }: Span, columns: number, out: Uint8Array, offset = 0) {
  const wide = w.hi - w.lo + 1;
  const [quick, slow, slowest] = [0.16 * wide + 3, 0.8 * wide + 4, w.steps / 12 + 4];
  const heat = (i: number) => {
    if (i < 0 || i >= SIZE || !w.lamps[i]) return 0;
    const age = w.steps - 1 - w.seen[i];
    return (age < 7 * quick ? 0.80 * Math.exp(-age / quick) : 0) + (age < 7 * slow ? 0.13 * Math.exp(-age / slow) : 0) + (age < 7 * slowest ? 0.07 * Math.exp(-age / slowest) : 0);
  };
  const lamp = (i: number) => w.lamps[i] ?? 0;
  const [low, high] = [w.lo + START - 1, w.hi + START + 1];
  out.fill(0, offset, offset + 2 * columns);
  for (let c = 0; c < columns; c++) {
    const a = from + c * each + START, b = a + each;
    if (b < low || a > high) continue;
    let [lit, warm] = [0, 0];
    if (each === 1) { lit = lamp(a); warm = heat(a); } else {
      for (let i = a; i < b; i++) { lit += lamp(i); warm += heat(i); }
      lit = (3 * lit + lamp(a - 1) - lamp(b - 1) + lamp(b) - lamp(a)) / (3 * each);
      warm = (3 * warm + heat(a - 1) - heat(b - 1) + heat(b) - heat(a)) / (3 * each);
    }
    out[offset + 2 * c] = Math.round(255 * lit);
    out[offset + 2 * c + 1] = Math.round(255 * Math.min(1, warm));
  }
}

/** A picture of the run from its start: row n is line n, exactly */
export interface Sheet extends Span { columns: number; lines: number; done: boolean; data: Uint8Array }

/** The run of one machine, worked out in slices so that the page never waits for it */
export class History {
  /** The machine to look at. It can be used once the history is `known`. */
  readonly walker: Walker;
  readonly sheets: Sheet[] = [];
  known = false;
  /** Where the walk ended, once it is known: it stopped there, or we did */
  last = 0;
  stops = false;
  private readonly scout: Walker;
  /** The step of each line */
  private readonly steps: number[] = [];
  private readonly marks: Moment[] = [];
  private readonly reach: (Span & { columns: number; lines: number })[] = [];
  private drawn = 0;

  /**
   * Sheets end at the numbers of lines in `ends`, and one more holds every line. Each is as fine as `finest` columns allow.
   * At the most `most` steps are taken.
   */
  constructor(readonly code: string, readonly pace: Pace, private readonly most: number, private readonly finest: number, private readonly ends: number[]) {
    this.walker = new Walker(code);
    this.scout = new Walker(code);
  }

  /** Every sheet is drawn */
  get ready() { return this.known && this.drawn >= this.steps.length; }
  /** The number of the last line */
  get lines() { return this.steps.length - 1; }

  /** Go on for about this many milliseconds */
  work(milliseconds: number) {
    const end = performance.now() + milliseconds;
    while (!this.ready && performance.now() < end) {
      if (!this.known) this.explore();
      else this.draw();
    }
  }

  /** First walk: find the moment of each line and how far the machine gets, and keep moments to go back to */
  private explore() {
    const { scout: w, steps, pace, most } = this;
    const line = steps.length;
    if (pace === 'each') w.run(Math.min(most, line) - w.steps);
    else {
      w.run(Math.min(most, line * line) - w.steps);
      if (line && w.steps < most) w.run(most - w.steps, NaN, 0, true);
    }
    const over = w.stopped || w.steps >= most;
    if (steps[line - 1] !== w.steps) steps.push(w.steps);
    if (!over && line % 72 === 0) this.marks.push(w.save());
    if (line === this.ends[this.reach.length] || over) this.close(line + 1);
    if (!over) return;
    this.last = w.steps;
    this.stops = w.stopped;
    this.reach.forEach((r) => this.sheets.push({ ...r, done: false, data: new Uint8Array(r.columns * r.lines * 2) }));
    w.load(this.marks[0]);
    this.known = true;
  }

  private close(lines: number) {
    const { lo, hi } = this.scout;
    let each = 1;
    while ((hi - lo + 9) / each > this.finest) each *= 2;
    const from = Math.floor((lo - 4) / each) * each;
    this.reach.push({ from, each, columns: Math.ceil((hi + 5 - from) / each), lines });
  }

  /** Second walk: draw the lines */
  private draw() {
    const { scout: w, drawn: line } = this;
    w.run(this.steps[line] - w.steps);
    for (const s of this.sheets) {
      if (line < s.lines) writeRow(w, s, s.columns, s.data, line * s.columns * 2);
      s.done = line >= s.lines - 1;
    }
    this.drawn++;
  }

  /** The step that a line shows. Between lines, in proportion. */
  stepOf(line: number) {
    const n = Math.max(0, Math.min(this.lines, Math.floor(line)));
    const [a, b] = [this.steps[n], this.steps[Math.min(this.lines, n + 1)]];
    return a + (b - a) * Math.max(0, Math.min(1, line - n));
  }

  /** The line that shows a step. Between the steps of two lines, in proportion, and past the last line at the pace of the squares. */
  lineOf(step: number) {
    const { steps, lines } = this;
    if (step >= steps[lines]) return lines + Math.sqrt(step) - Math.sqrt(steps[lines]);
    let [a, b] = [0, lines];
    while (b - a > 1) { const m = (a + b) >> 1; if (steps[m] <= step) a = m; else b = m; }
    return a + (step - steps[a]) / Math.max(1, steps[b] - steps[a]);
  }

  /** Put the machine at exactly this step */
  seek(step: number) {
    const w = this.walker;
    if (step >= w.steps && step - w.steps < 1e6) { w.run(step - w.steps); return; }
    let mark = this.marks[0];
    for (const m of this.marks) if (m.steps <= step) mark = m;
    if (step < w.steps || mark.steps > w.steps) w.load(mark);
    w.run(step - w.steps);
  }
}
