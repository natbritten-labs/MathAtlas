/**
 * Checking a refutation without trusting the program that found it. Each line of the certificate must follow from
 * what came before by unit propagation: assume the line false, follow what is forced, and reach a contradiction.
 * A line that passes may be added. The last line is the empty clause, which nothing can satisfy.
 * (This is the "reverse unit propagation" test that the DRAT proof format is built on.)
 */
export type Verdict = { ok: true; checked: number } | { ok: false; checked: number; line: number; reason: 'does-not-follow' | 'no-ending' };

/** Does assuming every literal of `line` false lead, by forced moves alone, to a contradiction? */
export function follows(clauses: readonly (readonly number[])[], line: readonly number[]): boolean {
  const truth = new Map<number, boolean>();
  for (const l of line) {
    // A line containing both x and not-x is always true.
    if (truth.get(l >> 1) === ((l & 1) === 0)) return true;
    truth.set(l >> 1, (l & 1) === 1);
  }
  for (let moved = true; moved; ) {
    moved = false;
    for (const c of clauses) {
      let open = -1;
      let spare = 0;
      let satisfied = false;
      for (const l of c) {
        const t = truth.get(l >> 1);
        if (t === undefined) {
          if (l !== open) spare++;
          open = l;
        } else if (t === ((l & 1) === 0)) {
          satisfied = true;
          break;
        }
      }
      if (satisfied || spare > 1) continue;
      if (spare === 0) return true;
      truth.set(open >> 1, (open & 1) === 0);
      moved = true;
    }
  }
  return false;
}

export function checkCertificate(clauses: readonly (readonly number[])[], lines: readonly (readonly number[])[]): Verdict {
  const known = clauses.map((c) => [...c]);
  for (let i = 0; i < lines.length; i++) {
    if (!follows(known, lines[i])) return { ok: false, checked: i, line: i, reason: 'does-not-follow' };
    if (!lines[i].length) return { ok: true, checked: i + 1 };
    known.push([...lines[i]]);
  }
  return { ok: false, checked: lines.length, line: lines.length, reason: 'no-ending' };
}
