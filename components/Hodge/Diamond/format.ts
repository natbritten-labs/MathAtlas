/** Number formatting and cell sentences for the Hodge diamond demos. */

/** An integer or exact fraction with a typographic minus and no "−0", or "—" if missing or not finite. */
export function num(x: number | null | undefined): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return '—';
  if (Number.isInteger(x)) return x === 0 ? '0' : String(x).replace('-', '−');
  return x.toFixed(3).replace(/0+$/, '').replace('-', '−');
}

export type Cell = { p: number; q: number };

export const sameCell = (a: Cell | null | undefined, b: Cell | null | undefined) => !!a && !!b && a.p === b.p && a.q === b.q;

/** The cell if it lies inside a diamond of dimension n, otherwise null. */
export function inDiamond(cell: Cell | null | undefined, n: number): Cell | null {
  return cell && cell.p >= 0 && cell.q >= 0 && cell.p <= n && cell.q <= n ? cell : null;
}

/** h^{p,q} as a MathText string. */
export const hpq = (p: number, q: number) => `h^{${p},${q}}`;

/**
 * One or two sentences on what the number h^{p,q} counts in a variety of dimension n, as a MathText string.
 */
export function describeCell(p: number, q: number, n: number, value: number): string {
  const k = p + q;
  const head = `${hpq(p, q)} = ${num(value)}: classes of type (${p}, ${q}) in H^${k}.`;
  let what: string;
  if (p === 0 && q === 0) what = 'It counts connected pieces: one, so the variety is in one piece.';
  else if (p === n && q === n) what = `The top class, the class of a single point; Serre duality pairs it with ${hpq(0, 0)}.`;
  else if (p === q)
    what = `This is the middle column: the only place in H^${k} where Hodge classes can live. A subvariety of codimension ${p} has its class here.`;
  else if (q === 0)
    what =
      p === n
        ? `The holomorphic ${p}-forms of top degree (volume forms)${n === 2 ? ', whose number is the geometric genus' : ''}.`
        : `The holomorphic ${p}-forms, written locally with ${p} of the dz's.`;
  else if (p === 0) what = `The complex conjugates of the holomorphic ${q}-forms, so it equals ${hpq(q, 0)}.`;
  else what = `Forms with ${p} dz's and ${q} conjugate dz's; off the middle column, so no Hodge class can sit here.`;
  return `${head} ${what}`;
}
