/** Lindenmayer systems: rewrite every letter at once, then let a turtle draw the result. */
import { makeRandom } from '@/lib/quantum-mechanics/random';

export interface LSystem {
  axiom: string;
  /** Rules as typed, one to a line or parted by commas: "F = F+F−−F+F". */
  rules: string;
  /** Degrees turned by + and −. */
  angle: number;
  /** Heading at the start, in degrees from the x-axis. */
  heading?: number;
}

/** Letters the turtle obeys. Any other letter only takes part in the rewriting. */
export const TURTLE = 'F or G: step and draw · f: step without drawing · + and −: turn · [ and ]: remember a place, go back to it · |: turn right round';
const SYMBOLS = /^[A-Za-z+\-[\]|]*$/;
const MAX_TEXT = 120;
const MAX_RULES = 8;
/** Longest word that will be written out. */
export const MAX_WORD = 260000;

const tidy = (s: string) => s.replace(/[−–]/g, '-').replace(/\s+/g, '');

function balance(word: string): boolean {
  let depth = 0;
  for (const c of word) {
    if (c === '[') depth++;
    if (c === ']' && --depth < 0) return false;
  }
  return depth === 0;
}

export type Rules = Map<string, string>;

/** Reads the rules, or says plainly what is wrong with them. */
export function readRules(axiom: string, rules: string): { axiom: string; rules: Rules } | { error: string } {
  const start = tidy(axiom);
  if (!start) return { error: 'The starting word is empty.' };
  if (start.length > MAX_TEXT) return { error: `Keep the starting word to ${MAX_TEXT} letters.` };
  if (!SYMBOLS.test(start)) return { error: 'The starting word can hold letters, + − [ ] and |.' };
  if (!balance(start)) return { error: 'The starting word has a bracket without its partner.' };
  const map: Rules = new Map();
  for (const line of rules.split(/[\n,;]/)) {
    const text = tidy(line).replace(/->|→/g, '=');
    if (!text) continue;
    const [left, right, extra] = text.split('=');
    if (right === undefined || extra !== undefined || !/^[A-Za-z]$/.test(left)) return { error: `“${line.trim()}” should be one letter, an equals sign, and what replaces it.` };
    if (right.length > MAX_TEXT) return { error: `Keep each rule to ${MAX_TEXT} letters.` };
    if (!SYMBOLS.test(right)) return { error: `The rule for ${left} can hold letters, + − [ ] and |.` };
    if (!balance(right)) return { error: `The rule for ${left} has a bracket without its partner.` };
    if (map.has(left)) return { error: `There are two rules for ${left}.` };
    map.set(left, right);
  }
  if (map.size > MAX_RULES) return { error: `Use at most ${MAX_RULES} rules.` };
  return { axiom: start, rules: map };
}

/** Length of the word after each round, from letter counts alone: nothing is written out. */
export function wordLengths(axiom: string, rules: Rules, rounds: number): number[] {
  const count = (s: string) => {
    const m = new Map<string, number>();
    for (const c of s) m.set(c, (m.get(c) ?? 0) + 1);
    return m;
  };
  const products = new Map([...rules].map(([k, v]) => [k, count(v)]));
  let now = count(axiom);
  const total = () => [...now.values()].reduce((a, b) => a + b, 0);
  const out = [total()];
  for (let k = 0; k < rounds; k++) {
    const next = new Map<string, number>();
    for (const [c, n] of now) for (const [d, m] of products.get(c) ?? [[c, 1] as const]) next.set(d, (next.get(d) ?? 0) + n * m);
    now = next;
    out.push(total());
  }
  return out;
}

/** The word after `rounds` rounds, or after as many as fit in `limit` letters. */
export function rewrite(axiom: string, rules: Rules, rounds: number, limit = MAX_WORD): { word: string; rounds: number } {
  const lengths = wordLengths(axiom, rules, rounds);
  let word = axiom;
  let k = 0;
  while (k < rounds && lengths[k + 1] <= limit) {
    let next = '';
    for (const c of word) next += rules.get(c) ?? c;
    word = next;
    k++;
  }
  return { word, rounds: k };
}

export interface Drawing {
  /** x0, y0, x1, y1 for every stroke, y upwards. */
  strokes: Float64Array;
  /** How many brackets deep each stroke was drawn. */
  depth: Uint8Array;
  box: { x0: number; y0: number; x1: number; y1: number };
}

/**
 * Follow the word. With `wobble` above 0 every turn is changed by a random amount up to that share of
 * itself, and every step a little too, so that no two plants from one rule are alike.
 */
export function drawWord(word: string, angle: number, heading = 0, wobble = 0, seed = 1): Drawing {
  const rand = makeRandom(seed);
  const strokes: number[] = [];
  const depth: number[] = [];
  const box = { x0: 0, y0: 0, x1: 0, y1: 0 };
  let [x, y, h] = [0, 0, (heading * Math.PI) / 180];
  const turn = (angle * Math.PI) / 180;
  const stack: [number, number, number][] = [];
  const jitter = () => (wobble ? 1 + wobble * (2 * rand() - 1) : 1);
  for (const c of word) {
    if (c === 'F' || c === 'G' || c === 'f') {
      const l = wobble ? 1 + 0.4 * wobble * (2 * rand() - 1) : 1;
      const [u, v] = [x + l * Math.cos(h), y + l * Math.sin(h)];
      if (c !== 'f') {
        strokes.push(x, y, u, v);
        depth.push(Math.min(255, stack.length));
      }
      [x, y] = [u, v];
      box.x0 = Math.min(box.x0, x);
      box.x1 = Math.max(box.x1, x);
      box.y0 = Math.min(box.y0, y);
      box.y1 = Math.max(box.y1, y);
    } else if (c === '+') h += turn * jitter();
    else if (c === '-') h -= turn * jitter();
    else if (c === '|') h += Math.PI;
    else if (c === '[') stack.push([x, y, h]);
    else if (c === ']') [x, y, h] = stack.pop() ?? [x, y, h];
  }
  return { strokes: Float64Array.from(strokes), depth: Uint8Array.from(depth), box };
}

export interface LPreset extends LSystem {
  id: string;
  name: string;
  rounds: number;
}

/** Rules in the notation of Prusinkiewicz and Lindenmayer, The Algorithmic Beauty of Plants (1990). */
export const L_PRESETS: readonly LPreset[] = [
  { id: 'bush', name: 'Bush', axiom: 'X', rules: 'X = F+[[X]-X]-F[-FX]+X\nF = FF', angle: 25, heading: 65, rounds: 5 },
  { id: 'weed', name: 'Weed', axiom: 'F', rules: 'F = F[+F]F[-F]F', angle: 25.7, heading: 90, rounds: 4 },
  { id: 'twig', name: 'Twig', axiom: 'X', rules: 'X = F[+X]F[-X]+X\nF = FF', angle: 20, heading: 90, rounds: 6 },
  { id: 'dragon', name: 'Dragon curve', axiom: 'FX', rules: 'X = X+YF+\nY = -FX-Y', angle: 90, heading: 0, rounds: 11 },
  { id: 'koch', name: 'Koch snowflake', axiom: 'F--F--F', rules: 'F = F+F--F+F', angle: 60, heading: 0, rounds: 4 },
  { id: 'gasket', name: 'Arrowhead', axiom: 'F', rules: 'F = G-F-G\nG = F+G+F', angle: 60, heading: 0, rounds: 7 },
  { id: 'hilbert', name: 'Hilbert curve', axiom: 'A', rules: 'A = +BF-AFA-FB+\nB = -AF+BFB+FA-', angle: 90, heading: 0, rounds: 5 },
];

/** Cell (x, y) of the Hilbert curve's d-th step on a grid of side 2ᵏ. */
export function hilbertPoint(k: number, d: number): [number, number] {
  let [x, y, t] = [0, 0, d];
  for (let s = 1; s < 2 ** k; s *= 2) {
    const rx = 1 & Math.floor(t / 2);
    const ry = 1 & (t ^ rx);
    if (!ry) {
      if (rx) [x, y] = [s - 1 - x, s - 1 - y];
      [x, y] = [y, x];
    }
    x += s * rx;
    y += s * ry;
    t = Math.floor(t / 4);
  }
  return [x, y];
}

/** The step at which the Hilbert curve visits cell (x, y). */
export function hilbertIndex(k: number, x: number, y: number): number {
  let d = 0;
  let [u, v] = [x, y];
  for (let s = 2 ** (k - 1); s >= 1; s /= 2) {
    const rx = (u & s) > 0 ? 1 : 0;
    const ry = (v & s) > 0 ? 1 : 0;
    d += s * s * ((3 * rx) ^ ry);
    if (!ry) {
      if (rx) [u, v] = [2 ** k - 1 - u, 2 ** k - 1 - v];
      [u, v] = [v, u];
    }
  }
  return d;
}
