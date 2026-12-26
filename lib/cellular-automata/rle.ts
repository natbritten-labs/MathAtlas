import { parseRule, type LifeRule } from './rules';

/** Live cells as [x, y], y downwards. */
export type Cells = readonly (readonly [number, number])[];

export interface Pattern {
  cells: [number, number][];
  width: number;
  height: number;
  rule: LifeRule | null;
  error?: string;
}

const LIMIT = 400_000;

/** Reads a pattern in run-length encoding, the usual format for Life patterns, or one drawn with dots and letters. */
export function readPattern(text: string, limit = LIMIT): Pattern {
  const cells: [number, number][] = [];
  const bad = (error: string): Pattern => ({ cells: [], width: 0, height: 0, rule: null, error });
  let rule: LifeRule | null = null;
  const body: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*[#!]/.test(line)) continue;
    const head = /^\s*x\s*=\s*\d+\s*,\s*y\s*=\s*\d+(?:\s*,\s*rule\s*=\s*([^\s,]+))?/i.exec(line);
    if (head) {
      if (head[1]) {
        rule = parseRule(head[1]);
        if (!rule) return bad(`This viewer has no rule called ${head[1].slice(0, 20)}`);
      }
      continue;
    }
    body.push(line);
  }
  const all = body.join('\n');
  if (!all.trim()) return bad('There is no pattern in this text');
  let x = 0;
  let y = 0;
  if (!/[$!\d]/.test(all) && /[.*]/.test(all)) {
    // Rows of dots and stars or O’s.
    for (const row of body.map((r) => r.trim()).filter(Boolean)) {
      for (const c of row) {
        if (/[*oO]/.test(c)) cells.push([x, y]);
        else if (c !== '.') return bad(`“${c}” is not a cell`);
        x++;
      }
      x = 0;
      y++;
    }
  } else {
    let run = 0;
    let counting = false;
    for (const c of all) {
      if (c >= '0' && c <= '9') {
        run = run * 10 + +c;
        counting = true;
        if (run > 1e6) return bad('A run in this pattern is too long');
        continue;
      }
      if (/\s/.test(c)) continue;
      const n = counting ? run : 1;
      run = 0;
      counting = false;
      if (c === 'b' || c === 'B' || c === '.') x += n;
      else if (c === '$') {
        y += n;
        x = 0;
      } else if (c === 'o' || c === 'O' || c === 'A') {
        if (cells.length + n > limit) return bad(`This viewer takes patterns of up to ${limit.toLocaleString('en-US')} live cells`);
        for (let i = 0; i < n; i++) cells.push([x++, y]);
      } else if (c === '!') break;
      else return bad(`“${c}” is not part of a pattern with two states`);
      if (x > 1e6 || y > 1e6) return bad('This pattern is too wide');
    }
  }
  const box = bounds(cells);
  return { cells, width: box ? box.x1 + 1 : 0, height: box ? box.y1 + 1 : 0, rule };
}

export interface Bounds {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** The smallest box around the cells, ends included, or null if there are none. */
export function bounds(cells: Cells): Bounds | null {
  if (!cells.length) return null;
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const [x, y] of cells) {
    if (x < b.x0) b.x0 = x;
    if (x > b.x1) b.x1 = x;
    if (y < b.y0) b.y0 = y;
    if (y > b.y1) b.y1 = y;
  }
  return b;
}

/** Run-length encoding of the cells, in lines of at most 70 characters. */
export function writeRle(cells: Cells, rule = 'B3/S23'): string {
  const b = bounds(cells);
  if (!b) return `x = 0, y = 0, rule = ${rule}\n!`;
  const sorted = [...cells].sort((p, q) => p[1] - q[1] || p[0] - q[0]);
  const out: string[] = [];
  const put = (n: number, c: string) => n > 0 && out.push(n === 1 ? c : `${n}${c}`);
  let y = b.y0;
  let x = b.x0;
  let run = 0;
  for (const [cx, cy] of sorted) {
    if (cy !== y) {
      put(run, 'o');
      run = 0;
      put(cy - y, '$');
      y = cy;
      x = b.x0;
    }
    if (cx > x) {
      put(run, 'o');
      run = 0;
      put(cx - x, 'b');
    } else if (cx < x) continue;
    run++;
    x = cx + 1;
  }
  put(run, 'o');
  const lines = [''];
  for (const t of [...out, '!']) {
    if (lines[lines.length - 1].length + t.length > 70) lines.push('');
    lines[lines.length - 1] += t;
  }
  return `x = ${b.x1 - b.x0 + 1}, y = ${b.y1 - b.y0 + 1}, rule = ${rule}\n${lines.join('\n')}`;
}

/** The eight ways to turn a pattern: quarter turns clockwise 0 to 3, and the same after a left-right flip, 4 to 7. */
export type Turn = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export function turnCell([x, y]: readonly [number, number], turn: Turn): [number, number] {
  const u = turn >= 4 ? -x : x;
  switch (turn & 3) {
    case 0: return [u, y];
    case 1: return [-y, u];
    case 2: return [-u, -y];
    default: return [y, -u];
  }
}
export const turned = (cells: Cells, turn: Turn): [number, number][] => cells.map((c) => turnCell(c, turn));
export const moved = (cells: Cells, dx: number, dy: number): [number, number][] => cells.map(([x, y]) => [x + dx, y + dy]);
