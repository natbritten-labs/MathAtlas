/**
 * Numbers that are products of ∜2, √3, √5, i and ∛2, up to a fraction, inside a field of degree 96. The 96 products
 * with exponents below 4, 2, 2, 2 and 3 are independent over the fractions, so counting products counts degrees.
 */
export type Mono = number[];
const SIZE = [4, 2, 2, 2, 3];
export interface Card { name: string; at: Mono }
export const CARDS: Card[] = [
  { name: '√2', at: [2, 0, 0, 0, 0] }, { name: '√3', at: [0, 1, 0, 0, 0] }, { name: '√5', at: [0, 0, 1, 0, 0] }, { name: '√6', at: [2, 1, 0, 0, 0] },
  { name: 'i', at: [0, 0, 0, 1, 0] }, { name: '√−3', at: [0, 1, 0, 1, 0] }, { name: '∛2', at: [0, 0, 0, 0, 1] }, { name: '∜2', at: [1, 0, 0, 0, 0] }, { name: '⁶√2', at: [2, 0, 0, 0, 2] },
];
export const plus = (a: Mono, b: Mono): Mono => a.map((v, i) => (v + b[i]) % SIZE[i]);
const key = (a: Mono) => a.join('');
export interface Floor { card: Card; degree: number; basis: Mono[]; /** The first power of the new number that was there before, as a brick; empty when that is a fraction. */ power: string }
/** The products on each floor: the group that the cards so far generate. */
export function floorsOf(cards: readonly Card[]): Floor[] {
  let basis: Mono[] = [[0, 0, 0, 0, 0]];
  return cards.map((card) => {
    const known = new Set(basis.map(key));
    const wider = [...basis];
    let degree = 1;
    let p = card.at;
    while (!known.has(key(p))) { for (const b of basis) wider.push(plus(b, p)); p = plus(p, card.at); degree++; }
    basis = wider;
    return { card, degree, basis, power: powerText(card, degree) };
  });
}
/** What the power of a card really is, as a fraction times a brick. */
function powerText({ name }: Card, n: number): string {
  if (n === 1) return '';
  const squares: Record<string, string> = { '√2': '2', '√3': '3', '√5': '5', '√6': '6', i: '−1', '√−3': '−3', '∜2': '√2', '⁶√2': '∛2' };
  if (n === 2) return squares[name];
  if (n === 3) return name === '⁶√2' ? '√2' : '2';
  return '2';
}
/** A brick as a product of roots of whole numbers. */
export function brick([a, b, c, d, e]: Mono): string {
  const under = (b ? 3 : 1) * (c ? 5 : 1);
  const parts: string[] = [];
  if (d) parts.push('i');
  if (a === 2) parts.push(`√${2 * under}`);
  else if (under > 1) parts.push(`√${under}`);
  if (a % 2) parts.push(a === 1 ? '∜2' : '∜8');
  if (e) parts.push(e === 1 ? '∛2' : '∛4');
  return parts.join('') || '1';
}
