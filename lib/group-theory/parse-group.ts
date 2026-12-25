/** Read a group that someone has typed: a name, a product of names, or permutations that generate it. */
import { StabiliserChain } from './chain';
import { alternating, cyclic, dicyclic, dihedral, projectiveSpecialLinear, quaternions, specialLinear, symmetric } from './catalogue';
import { direct, fromPerms, type FiniteGroup } from './finite';
import { fromCycles, parseCycles } from './perm';

/** The most elements that are listed. */
export const MOST = 720;
export type Reading = { group: FiniteGroup; name: string } | { order: bigint } | { error: string };

function single(token: string): { order: number; make: () => FiniteGroup; name: string } | string {
  const line = /^(P?SL)\(?2,(\d+)\)?$/i.exec(token);
  if (line) {
    const p = Number(line[2]);
    if (![2, 3, 5, 7].includes(p)) return `${line[1].toUpperCase()}(2, p) is offered for p = 2, 3, 5 and 7.`;
    const whole = p * (p * p - 1);
    const small = line[1].length === 3;
    return { order: small && p > 2 ? whole / 2 : whole, make: () => (small ? projectiveSpecialLinear(p) : specialLinear(p)), name: `${line[1].toUpperCase()}(2, ${p})` };
  }
  const m = /^(Dic|[ZCDSAQ])_?\{?(\d{1,4})\}?$/i.exec(token);
  if (!m) return `“${token}” is not a group I know. Try Z_6, D_5, S_4, A_5, Q_8, SL(2,3) or PSL(2,7).`;
  const kind = m[1].length === 3 ? 'Dic' : m[1].toUpperCase();
  const n = Number(m[2]);
  if (n < 1) return 'Use a whole number from 1 up.';
  const factorial = (k: number): number => (k < 2 ? 1 : k > 12 ? Infinity : k * factorial(k - 1));
  switch (kind) {
    case 'Z':
    case 'C': return { order: n, make: () => cyclic(n), name: `Z_{${n}}` };
    case 'D': return n < 3 ? 'D_n is the symmetries of a polygon with n sides, so n is at least 3.' : { order: 2 * n, make: () => dihedral(n), name: `D_{${n}}` };
    case 'S': return { order: factorial(n), make: () => symmetric(n), name: `S_{${n}}` };
    case 'A': return { order: Math.max(1, factorial(n) / 2), make: () => alternating(n), name: `A_{${n}}` };
    case 'Q': return n === 8 ? { order: 8, make: quaternions, name: 'Q_{8}' } : n >= 16 && Number.isInteger(Math.log2(n)) ? { order: n, make: () => dicyclic(n / 4), name: `Q_{${n}}` } : 'Q_n needs n to be 8, 16, 32 and so on.';
    default: return n < 2 ? 'Dic_n needs n to be at least 2.' : { order: 4 * n, make: () => dicyclic(n), name: `Dic_{${n}}` };
  }
}

export function readGroup(text: string): Reading {
  const s = text.trim();
  if (!s) return { error: 'Type a group, such as S_4 or (1 2 3 4), (1 3).' };
  if (s.startsWith('(')) {
    const read = s.split(/[,;](?![^(]*\))/).map((t) => t.trim()).filter(Boolean).map((t) => parseCycles(t));
    for (const r of read) if ('error' in r) return r;
    const all = read as { cycles: number[][]; degree: number }[];
    const n = Math.max(1, ...all.map((r) => r.degree));
    const gens = all.map((r) => fromCycles(r.cycles, n));
    const { order } = new StabiliserChain(n, gens);
    if (order > BigInt(MOST)) return { order };
    return { group: fromPerms(gens)!, name: '' };
  }
  const tokens = s.replace(/\s+/g, '').split(/[×x*]/i);
  if (tokens.some((t) => !t)) return { error: 'Put a group on each side of ×.' };
  if (tokens.length > 6) return { error: 'Keep it to six factors.' };
  const parts = tokens.map(single);
  for (const p of parts) if (typeof p === 'string') return { error: p };
  const ok = parts as { order: number; make: () => FiniteGroup; name: string }[];
  const order = ok.reduce((a, p) => a * p.order, 1);
  if (!Number.isFinite(order) || order > MOST) return Number.isSafeInteger(order) ? { order: BigInt(order) } : { error: 'That group is far too large to list.' };
  return { group: ok.map((p) => p.make()).reduce((G, H) => direct(G, H)), name: ok.map((p) => p.name).join(' × ') };
}
