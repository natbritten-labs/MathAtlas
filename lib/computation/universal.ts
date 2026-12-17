/**
 * Machines as data, and a universal machine.
 *
 * 1. Turing's own encoding (“On computable numbers”, 1936, section 5). States are q1, q2, …
 *    (written D followed by i A's), symbols S0 = blank, S1, S2, … (D followed by j C's), and an
 *    instruction “in state qi reading Sj, write Sk, move M, go to ql” is written
 *    DA…A DC…C DC…C M DA…A, followed by a semicolon. The whole table is the machine's standard
 *    description; replacing A, C, D, L, R, N, ; by 1, 2, 3, 4, 5, 6, 7 gives its description
 *    number. Turing's first example machine has description number
 *    31332531173113353111731113322531111731111335317.
 *
 * 2. A universal machine in the rule format of turing.ts: a three-tape machine that reads the
 *    table of any two-symbol machine from its first tape and carries out its steps on the second,
 *    keeping the simulated machine's state in unary on the third. It is a fixed set of rules; the
 *    machine it runs is data.
 */

import { parseTM, TmError, type TuringMachine } from './turing';

// ---------------------------------------------------------------------------------------------
// Turing's standard description and description number

const DIGIT: Record<string, string> = { A: '1', C: '2', D: '3', L: '4', R: '5', N: '6', ';': '7' };
const LETTER: Record<string, string> = Object.fromEntries(Object.entries(DIGIT).map(([k, v]) => [v, k]));

/**
 * Symbols in Turing's numbering: S0 is the blank, S1 is 0 and S2 is 1 (slots left unused if the
 * machine never writes them, so 1 is always S2), then any others as they appear.
 */
function symbolOrder(m: TuringMachine): string[] {
  const UNUSED = '\u0000';
  const order = [m.blank, m.blank === '0' ? UNUSED : '0', m.blank === '1' ? UNUSED : '1'];
  const add = (c: string) => !order.includes(c) && order.push(c);
  for (const r of m.rules) {
    add(r.read);
    add(r.write);
  }
  return order;
}

/** States in Turing's numbering: the start state is q1, the rest in order of appearance. */
function stateOrder(m: TuringMachine): string[] {
  return [m.start, ...m.states.filter((s) => s !== m.start)];
}

/** Turing's standard description of a one-tape machine (no wildcards). Throws TmError. */
export function standardDescription(m: TuringMachine): string {
  if (m.tapes !== 1) throw new TmError('Turing’s encoding is for one-tape machines', 1);
  const syms = symbolOrder(m);
  const states = stateOrder(m);
  return m.rules
    .map((r) => {
      if (r.read === '*' || r.write === '*') throw new TmError('spell out the * patterns as separate rules to encode them', r.line);
      const q = (s: string) => `D${'A'.repeat(states.indexOf(s) + 1)}`;
      const S = (c: string) => `D${'C'.repeat(syms.indexOf(c))}`;
      const move = r.moves[0] === 'S' ? 'N' : r.moves[0];
      return `${q(r.state)}${S(r.read)}${S(r.write)}${move}${q(r.next)};`;
    })
    .join('');
}

/** The description number: A C D L R N ; → 1 2 3 4 5 6 7. */
export const descriptionNumber = (sd: string) => [...sd].map((c) => DIGIT[c]).join('');

/** Symbols for S0, S1, S2, … when decoding. */
const DECODE_SYMBOLS = ['_', '0', '1', 'x', 'y', 'z', 'u', 'v', 'w'];

/**
 * Decode a description number (or a standard description) back to rule text, with states named
 * q1, q2, … Throws TmError with a message saying what is wrong.
 */
export function decodeDescription(input: string): string {
  const raw = input.replace(/[\s,]/g, '');
  if (raw.length === 0) throw new TmError('type a description number', 1);
  if (raw.length > 2000) throw new TmError('at most 2000 digits', 1);
  const sd = /^[1-7]+$/.test(raw) ? [...raw].map((d) => LETTER[d]).join('') : raw.toUpperCase();
  if (!/^[ACDLRN;]+$/.test(sd)) throw new TmError('use the digits 1 to 7 (or the letters A C D L R N ;)', 1);
  if (!sd.endsWith(';')) throw new TmError('a description ends with 7 (a semicolon)', 1);
  const lines = ['start: q1'];
  const seen = new Set<string>();
  sd.slice(0, -1)
    .split(';')
    .forEach((ins, k) => {
      const m = /^D(A+)D(C*)D(C*)([LRN])D(A+)$/.exec(ins);
      if (!m) throw new TmError(`instruction ${k + 1} is not of the form DA…DC…DC…(L, R or N)DA…`, 1);
      const [, i, j, w, move, l] = m;
      if (j.length >= DECODE_SYMBOLS.length || w.length >= DECODE_SYMBOLS.length) throw new TmError(`at most ${DECODE_SYMBOLS.length} symbols`, 1);
      if (i.length > 60 || l.length > 60) throw new TmError('at most 60 states', 1);
      const key = `${i.length}:${j.length}`;
      if (seen.has(key)) throw new TmError(`two instructions for state q${i.length} reading S${j.length}`, 1);
      seen.add(key);
      lines.push(`q${i.length} ${DECODE_SYMBOLS[j.length]} -> q${l.length} ${DECODE_SYMBOLS[w.length]} ${move === 'N' ? 'S' : move}`);
    });
  return lines.join('\n');
}

/** Turing's first example (1936, section 3): prints 0 1 0 1 … on alternate squares, for ever. */
export const TURING_FIRST_MACHINE = `# Turing 1936: m-configurations b, c, e, k
start: b
b _ -> c 0 R
c _ -> e _ R
e _ -> k 1 R
k _ -> b _ R`;

/** Its description number, as printed in the paper. */
export const TURING_FIRST_DN = '31332531173113353111731113322531111731111335317';

// ---------------------------------------------------------------------------------------------
// The universal machine

/**
 * Three tapes: (1) the program, `$` then, for each state A, B, … and each symbol read (0 then 1),
 * an entry `|` write move x…x, with as many x's as the number of the next state (none: halt),
 * or `|-` for a missing transition; (2) the simulated tape, where blank reads as 0; (3) the
 * simulated state in unary after a `>` marker. Each simulated step: find the entry by skipping two
 * entries per x beyond the first and one more if the simulated head reads 1, write and move on
 * tape 2, then copy the new state onto tape 3 and rewind.
 */
export const UNIVERSAL_TM = `# A universal machine for two-symbol machines. Tapes: program, simulated tape, state.
start: look
look $*> -> seek *** RSR
seek **_ -> halt *** SSS
seek **x -> seekq *** SSR
seekq **x -> skip *** SSS
seekq **_ -> bit *** SSS
skip |** -> skipa *** RSS
skipa |** -> skipb *** RSS
skipa *** -> skipa *** RSS
skipb |** -> seek *** SSS
skipb *** -> skipb *** RSS
bit *1* -> skip1 *** RSS
bit *0* -> exec *** SSS
bit *_* -> exec *** SSS
skip1 |** -> exec *** SSS
skip1 *** -> skip1 *** RSS
exec |** -> wr *** RSS
wr 0** -> mv *0* RSS
wr 1** -> mv *1* RSS
wr -** -> halt *** SSS
mv L** -> er *** RLS
mv R** -> er *** RRS
er **x -> er **_ SSL
er **_ -> er *** SSL
er **> -> cp *** SSR
cp x** -> cp **x RSR
cp |** -> back *** SSL
cp _** -> back *** SSL
back **x -> back *** SSL
back **> -> rew *** SSS
rew $** -> look *** SSS
rew *** -> rew *** LSS`;

let utmCache: TuringMachine | null = null;
/** The universal machine, parsed. */
export function universalMachine(): TuringMachine {
  utmCache ??= parseTM(UNIVERSAL_TM);
  return utmCache;
}

/** The program tape for a two-symbol machine in bbchallenge notation. Throws TmError. */
export function encodeForUniversal(code: string): string {
  const groups = code.trim().split('_');
  if (groups.length < 1 || groups.length > 12 || groups.some((g) => !/^([01][LR][A-Z]|---){2}$/.test(g))) {
    throw new TmError('type a machine in bbchallenge notation, like 1RB1LB_1LA1RZ', 1);
  }
  let tape = '$';
  for (const g of groups) {
    for (const sym of [0, 1]) {
      const t = g.slice(sym * 3, sym * 3 + 3);
      if (t === '---') {
        tape += '|-';
        continue;
      }
      const next = t.charCodeAt(2) - 65;
      tape += `|${t[0]}${t[1]}${'x'.repeat(next < groups.length ? next + 1 : 0)}`;
    }
  }
  return tape;
}

/** The three input tapes for the universal machine running a machine from a blank tape. */
export const universalInputs = (code: string): string[] => [encodeForUniversal(code), '', '>x'];

/** The universal machine's state that marks the start of a simulated step's write. */
export const SIMULATED_STEP_STATE = 'mv';

// ---------------------------------------------------------------------------------------------
// Wolfram's 2,3 machine

/**
 * Wolfram's 2-state 3-symbol machine (rule 596440 in A New Kind of Science, 2002). Rule
 * table from https://www.wolframscience.com/prizes/tm23/technicaldetails.html (retrieved
 * 2026-12-17), states 1 and 2 written A and B. It has no halting state. Alex Smith's proof that
 * it is universal, with an infinite non-periodic initial tape, won Wolfram Research's $25,000
 * prize on 24 October 2007 and was published in Complex Systems 29(1), 2020.
 */
export const WOLFRAM_2_3 = `start: A
blank: 0
A 0 -> B 1 R
A 1 -> A 2 L
A 2 -> A 1 L
B 0 -> A 2 L
B 1 -> B 2 R
B 2 -> A 0 R`;
