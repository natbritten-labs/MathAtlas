import { CONTACT, type Part } from '@/lib/electromagnetism/circuit';
import { INK } from '../shared/kit';

/** The board of the circuit bench: parts on the edges of a grid of terminals. */

export const COLS = 7;
export const ROWS = 5;
export type Kind = 'wire' | 'resistor' | 'capacitor' | 'inductor' | 'battery' | 'supply' | 'diode' | 'switch';

export interface Item {
  id: number;
  kind: Kind;
  /** Terminal it starts at, and whether it runs down or across. */
  i: number;
  j: number;
  down: boolean;
  /** Runs from the far terminal back. */
  flip: boolean;
  /** Ohms, farads, henries or volts. */
  value: number;
  hertz: number;
  closed: boolean;
}

/** Everything that can be changed: name, unit, smallest and largest value on a logarithmic scale. */
export const VALUES: Partial<Record<Kind, { name: string; unit: string; lo: number; hi: number; start: number }>> = {
  resistor: { name: 'Resistance', unit: 'Ω', lo: 1, hi: 1e5, start: 1000 },
  capacitor: { name: 'Capacitance', unit: 'F', lo: 1e-7, hi: 1e-3, start: 1e-4 },
  inductor: { name: 'Inductance', unit: 'H', lo: 1e-3, hi: 10, start: 1 },
  battery: { name: 'Voltage', unit: 'V', lo: 1, hi: 12, start: 9 },
  supply: { name: 'Peak voltage', unit: 'V', lo: 1, hi: 12, start: 9 },
};
export const NAMES: Record<Kind, string> = { wire: 'wire', resistor: 'resistor', capacitor: 'capacitor', inductor: 'coil', battery: 'battery', supply: 'alternating supply', diode: 'diode', switch: 'switch' };

/** 4700 → "4.7 k", with the unit after it. */
export function engineering(v: number, unit: string): string {
  if (!(Math.abs(v) > 0)) return `0 ${unit}`;
  const e = Math.max(-12, Math.min(9, Math.floor(Math.log10(Math.abs(v)) / 3 + 1e-9) * 3));
  const prefix = { '-12': 'p', '-9': 'n', '-6': 'µ', '-3': 'm', '0': '', '3': 'k', '6': 'M', '9': 'G' }[String(e)] ?? '';
  return `${Number((v / 10 ** e).toPrecision(3))} ${prefix}${unit}`.replace('-', '−');
}

export const near = (it: Pick<Item, 'i' | 'j'>) => it.j * COLS + it.i;
export const far = (it: Pick<Item, 'i' | 'j' | 'down'>) => (it.down ? (it.j + 1) * COLS + it.i : it.j * COLS + it.i + 1);

export function toParts(items: readonly Item[]): Part[] {
  return items.map((it) => {
    const [a, b] = it.flip ? [far(it), near(it)] : [near(it), far(it)];
    switch (it.kind) {
      case 'wire':
        return { kind: 'resistor', a, b, ohms: CONTACT };
      case 'resistor':
        return { kind: 'resistor', a, b, ohms: it.value };
      case 'capacitor':
        return { kind: 'capacitor', a, b, farads: it.value };
      case 'inductor':
        return { kind: 'inductor', a, b, henries: it.value };
      case 'battery':
        return { kind: 'source', a, b, wave: 'dc', volts: it.value, hertz: 0 };
      case 'supply':
        return { kind: 'source', a, b, wave: 'sine', volts: it.value, hertz: it.hertz };
      case 'diode':
        return { kind: 'diode', a, b };
      case 'switch':
        return { kind: 'switch', a, b, closed: it.closed };
    }
  });
}

/** For every terminal in use, the lowest (then leftmost) terminal joined to it by any chain of parts. */
export function zeros(items: readonly Item[]): Map<number, number> {
  const root = new Map<number, number>();
  const find = (n: number): number => {
    let r = n;
    while ((root.get(r) ?? r) !== r) r = root.get(r) as number;
    return r;
  };
  // Lower rows have larger numbers; within a row the smaller column wins.
  const rank = (n: number) => Math.floor(n / COLS) * COLS + (COLS - 1 - (n % COLS));
  for (const it of items) {
    const [a, b] = [find(near(it)), find(far(it))];
    const [low, high] = rank(a) > rank(b) ? [a, b] : [b, a];
    root.set(high, low);
    root.set(low, low);
  }
  return new Map([...new Set(items.flatMap((x) => [near(x), far(x)]))].map((n) => [n, find(n)]));
}

type Short = [Kind, number, number, boolean, number?, Partial<Item>?];
/** Items from a compact list: kind, column, row, runs down, value, anything else. */
export function lay(list: readonly Short[]): Item[] {
  return list.map(([kind, i, j, down, value, more], id) => ({ id, kind, i, j, down, flip: false, value: value ?? VALUES[kind]?.start ?? 0, hertz: 50, closed: true, ...more }));
}
const run = (i0: number, i1: number, j: number): Short[] => Array.from({ length: i1 - i0 }, (_, k) => ['wire', i0 + k, j, false] as Short);

export interface Setup {
  items: Item[];
  probes: [number, number];
  /** Simulated seconds for each second of the reader's. */
  pace: number;
  chosen: number;
}
const t = (i: number, j: number) => j * COLS + i;
export const SETUPS = {
  /** A supply, a diode, and a capacitor that rides over the gaps. */
  rectifier: () => ({
    items: lay([['supply', 1, 1, true, 9], ['wire', 1, 2, true], ['wire', 1, 1, false], ['diode', 2, 1, false], ['wire', 3, 1, false], ['wire', 4, 1, false], ['capacitor', 3, 1, true, 4.7e-5], ['wire', 3, 2, true], ['resistor', 5, 1, true, 2200], ['wire', 5, 2, true], ...run(1, 5, 3)]),
    probes: [t(1, 1), t(4, 1)],
    pace: 0.02,
    chosen: 6,
  }),
  charging: () => ({
    items: lay([['battery', 1, 1, true, 9], ['wire', 1, 2, true], ['switch', 1, 1, false], ['resistor', 2, 1, false, 4700], ['wire', 3, 1, false], ['capacitor', 4, 1, true, 1e-4], ['wire', 4, 2, true], ['wire', 4, 1, false], ['switch', 5, 1, true, 0, { closed: false }], ['resistor', 5, 2, true, 2200], ...run(1, 5, 3)]),
    probes: [t(4, 1), t(1, 1)],
    pace: 0.35,
    chosen: 2,
  }),
  ringing: () => ({
    items: lay([['battery', 1, 1, true, 9], ['wire', 1, 2, true], ['resistor', 1, 1, false, 100], ['switch', 2, 1, false, 0, { closed: true }], ['capacitor', 3, 1, true, 1e-5], ['wire', 3, 2, true], ['wire', 3, 1, false], ['resistor', 4, 1, false, 10], ['inductor', 5, 1, true, 1], ['wire', 5, 2, true], ...run(1, 5, 3)]),
    probes: [t(3, 1), t(5, 1)],
    pace: 0.06,
    chosen: 3,
  }),
  filter: () => ({
    items: lay([['supply', 1, 1, true, 9, { hertz: 50 }], ['wire', 1, 2, true], ['resistor', 1, 1, false, 1000], ['wire', 2, 1, false], ['capacitor', 3, 1, true, 4.7e-6], ['wire', 3, 2, true], ...run(1, 3, 3)]),
    probes: [t(1, 1), t(3, 1)],
    pace: 0.03,
    chosen: 0,
  }),
  empty: () => ({ items: [], probes: [t(1, 1), t(5, 1)], pace: 0.05, chosen: -1 }),
} satisfies Record<string, () => Setup>;

/** The symbol of a part drawn from (0, 0) along +x to (l, 0). */
export function symbol(ctx: CanvasRenderingContext2D, it: Item, l: number, colours: [string, string]) {
  const s = Math.min(1, l / 60);
  const half = 16 * s;
  const m = l / 2;
  ctx.lineWidth = 2.4;
  ctx.lineCap = ctx.lineJoin = 'round';
  const wire = (x0: number, x1: number, c: string) => {
    ctx.strokeStyle = c;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x1, 0);
    ctx.stroke();
  };
  const [a, b] = colours;
  const gap = { wire: 0, resistor: half, capacitor: 4 * s, inductor: half, battery: 4 * s, supply: 13 * s, diode: 9 * s, switch: 12 * s }[it.kind];
  wire(0, m - gap, a);
  wire(m + gap, l, b);
  ctx.strokeStyle = ctx.fillStyle = INK.force;
  ctx.beginPath();
  switch (it.kind) {
    case 'wire':
      break;
    case 'resistor':
      ctx.moveTo(m - half, 0);
      for (let k = 0; k < 6; k++) ctx.lineTo(m - half + ((k + 0.5) / 6) * 2 * half, (k % 2 ? 1 : -1) * 7 * s);
      ctx.lineTo(m + half, 0);
      break;
    case 'capacitor':
      ctx.moveTo(m - gap, -11 * s);
      ctx.lineTo(m - gap, 11 * s);
      ctx.moveTo(m + gap, -11 * s);
      ctx.lineTo(m + gap, 11 * s);
      break;
    case 'inductor':
      for (let k = 0; k < 4; k++) ctx.arc(m - half + ((k + 0.5) / 4) * 2 * half, 0, half / 4, Math.PI, 0);
      break;
    case 'battery':
      ctx.moveTo(m - gap, -13 * s);
      ctx.lineTo(m - gap, 13 * s);
      ctx.moveTo(m + gap, -7 * s);
      ctx.lineTo(m + gap, 7 * s);
      break;
    case 'supply':
      ctx.arc(m, 0, 13 * s, 0, 2 * Math.PI);
      for (let k = 0; k <= 12; k++) {
        const x = m + ((k / 12) * 2 - 1) * 8 * s;
        const y = -5 * s * Math.sin((k / 12) * 2 * Math.PI);
        if (k) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      break;
    case 'diode':
      ctx.moveTo(m - gap, -9 * s);
      ctx.lineTo(m + gap, 0);
      ctx.lineTo(m - gap, 9 * s);
      ctx.closePath();
      ctx.fill();
      ctx.moveTo(m + gap, -9 * s);
      ctx.lineTo(m + gap, 9 * s);
      break;
    case 'switch':
      ctx.moveTo(m - gap, 0);
      ctx.lineTo(m + gap * (it.closed ? 1 : 0.75), it.closed ? 0 : -13 * s);
      break;
  }
  ctx.stroke();
  if (it.kind === 'battery') {
    ctx.font = `bold ${Math.max(11, 13 * s)}px ui-sans-serif, system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = INK.pos;
    ctx.fillText('+', m - gap - 8, -11 * s);
  }
}
