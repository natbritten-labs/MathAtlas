/**
 * The adding task of the "thinking step by step" lesson. Questions are lines like "Q 12 45 7"; the direct model was
 * trained to answer at once ("A 64"), the working model to write running totals first ("W 57 64", then "A 64"). The
 * format matches scripts/train-language-model.py (sums).
 */

export interface SumQuestion {
  terms: number[];
  answer: number;
}

export function makeQuestion(rand: () => number, count?: number): SumQuestion {
  const k = count ?? 2 + Math.floor(rand() * 6);
  const terms = Array.from({ length: k }, () => 1 + Math.floor(rand() * 99));
  return { terms, answer: terms.reduce((s, x) => s + x, 0) };
}

export function questionText(q: SumQuestion): string {
  return `Q ${q.terms.join(' ')}\n`;
}

export function runningTotals(terms: readonly number[]): number[] {
  const out: number[] = [];
  terms.reduce((s, x) => {
    out.push(s + x);
    return s + x;
  }, 0);
  return out.slice(1);
}

export interface ParsedReply {
  working: number[] | null;
  answer: number | null;
}

/** Read a model's reply (the text after the question): an optional "W …" line, then "A n". */
export function parseReply(text: string): ParsedReply {
  const w = /^W ([0-9 ]*)\n/.exec(text);
  const rest = w ? text.slice(w[0].length) : text;
  const a = /^A (\d+)(\n|$)/.exec(rest);
  return {
    working: w ? w[1].trim().split(/ +/).filter(Boolean).map(Number) : null,
    answer: a ? Number(a[1]) : null,
  };
}

/** A checker for the working: every running total right, and the answer equal to the last. */
export function workingChecks(q: SumQuestion, reply: ParsedReply): boolean {
  const want = runningTotals(q.terms);
  const w = reply.working;
  if (!w || w.length !== want.length || reply.answer === null) return false;
  return w.every((x, i) => x === want[i]) && reply.answer === (want.length ? want[want.length - 1] : q.answer);
}

/** The commonest answer among replies (ties go to the earliest), or null if none answered. */
export function majority(answers: readonly (number | null)[]): number | null {
  const count = new Map<number, number>();
  let best: number | null = null;
  for (const a of answers) {
    if (a === null) continue;
    const c = (count.get(a) ?? 0) + 1;
    count.set(a, c);
    if (best === null || c > count.get(best)!) best = a;
  }
  return best;
}
