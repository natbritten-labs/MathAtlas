/**
 * A machine that prints sentences about what it prints, after Raymond Smullyan's printing puzzle. The symbols are ¬ P D and a colon.
 *   P:w   “the machine prints w”            ¬P:w   “the machine does not print w”
 *   PD:w  “the machine prints w:w”          ¬PD:w  “the machine does not print w:w”
 * The sentence ¬PD:¬PD says that ¬PD:¬PD, which is itself, is never printed.
 */
export const SIGNS = ['¬', 'P', 'D', ':'] as const;
export interface Claim {
  negative: boolean;
  doubled: boolean;
  word: string;
}
export function readClaim(s: string): Claim | null {
  const m = /^(¬?)P(D?):([¬PD:]+)$/.exec(s);
  return m && { negative: m[1] === '¬', doubled: m[2] === 'D', word: m[3] };
}
export const target = (c: Claim): string => (c.doubled ? `${c.word}:${c.word}` : c.word);
/** Is the sentence true, given everything the machine prints? */
export function isTrue(s: string, printed: ReadonlySet<string>): boolean | null {
  const c = readClaim(s);
  return c && printed.has(target(c)) !== c.negative;
}
export const SELF = '¬PD:¬PD';

/** Every sentence about a word of at most three symbols. */
export const SENTENCES: readonly string[] = (() => {
  const words = [...SIGNS] as string[];
  let layer = words;
  const all = [...words];
  for (let n = 2; n <= 3; n++) {
    layer = layer.flatMap((w) => SIGNS.map((s) => w + s));
    all.push(...layer);
  }
  return ['P:', 'PD:', '¬P:', '¬PD:'].flatMap((head) => all.map((w) => head + w));
})();

export interface Audit {
  /** Printed though false. */
  lies: string[];
  /** True but not printed. */
  missed: string[];
}
export function audit(printed: ReadonlySet<string>): Audit {
  return {
    lies: SENTENCES.filter((s) => printed.has(s) && !isTrue(s, printed)),
    missed: SENTENCES.filter((s) => !printed.has(s) && isTrue(s, printed)),
  };
}
/** Print every true sentence whose printing makes no printed sentence false and does not make itself false. */
export function printMore(printed: ReadonlySet<string>): Set<string> {
  const now = new Set(printed);
  for (let changed = true; changed; ) {
    changed = false;
    for (const s of SENTENCES) {
      if (now.has(s) || !isTrue(s, now)) continue;
      now.add(s);
      if (audit(now).lies.length) now.delete(s);
      else changed = true;
    }
  }
  return now;
}
