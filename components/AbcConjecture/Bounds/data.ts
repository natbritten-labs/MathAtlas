/**
 * The triples plotted in the What Is Proved demos: every hit up to a bound (found live) and the
 * 241 record triples, each as natural logarithms of c and rad(abc).
 */
import { ln } from '@/lib/abc/bigint';
import { findHits } from '@/lib/abc/hits';
import { RECORD_TRIPLES } from '@/lib/abc/records';
import { prettyFactorString } from '@/lib/abc/triple';

export interface LogTriple {
  label: string;
  logC: number;
  logRad: number;
  record: boolean;
}

export const RECORD_POINTS: readonly LogTriple[] = RECORD_TRIPLES.map((r) => ({
  label: `record #${r.rank}: ${prettyFactorString(r.aText)} + ${prettyFactorString(r.bText)} = ${prettyFactorString(r.cText)}`,
  logC: ln(r.c),
  logRad: ln(r.rad),
  record: true,
}));

export function hitPoints(N: number): LogTriple[] {
  return findHits(N).map((h) => ({ label: `${h.a} + ${h.b} = ${h.c}`, logC: Math.log(h.c), logRad: Math.log(h.rad), record: false }));
}
