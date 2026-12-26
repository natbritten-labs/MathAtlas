/**
 * Von Neumann’s plan for a machine that builds machines like itself, reduced to a toy. The body is 8 × 8 cells, the tape
 * the same 64 bits in reading order. One corner of the body is the builder, which reads the tape as instructions, and
 * another is the copier, which copies the tape without reading it. Each works only if it is complete.
 */
export const SIDE = 8;
export interface Machine {
  body: readonly number[];
  tape: readonly number[] | null;
}
/** The first machine, drawn row by row. */
const PLAN = [
  '11100111',
  '10100101',
  '11100111',
  '00011000',
  '00111100',
  '01111110',
  '01000010',
  '11000011',
].join('');
export const FIRST: readonly number[] = [...PLAN].map(Number);
const block = (x0: number) => [0, 1, 2].flatMap((y) => [0, 1, 2].map((x) => y * SIDE + x0 + x));
/** The cells of the two organs. */
export const BUILDER = block(0);
export const COPIER = block(5);
const works = (body: readonly number[], organ: readonly number[]) => organ.every((i) => body[i] === FIRST[i]);
export const canBuild = (m: Machine): boolean => works(m.body, BUILDER) && m.tape !== null;
export const canCopy = (m: Machine): boolean => works(m.body, COPIER);
/** One generation: the builder follows the tape, then the copier copies it. Null if nothing is built. */
export function childOfMachine(m: Machine, copies = true): Machine | null {
  if (!canBuild(m)) return null;
  return { body: [...m.tape!], tape: copies && canCopy(m) ? [...m.tape!] : null };
}
/** The line of descent, up to `most` machines after the first. */
export function lineage(first: Machine, most: number, copies = true): Machine[] {
  const out = [first];
  while (out.length <= most) {
    const next = childOfMachine(out[out.length - 1], copies);
    if (!next) break;
    out.push(next);
  }
  return out;
}
/** The other plan: no tape, the machine looks at its own body and copies what it sees. */
export const lineageByLooking = (body: readonly number[], most: number): Machine[] => Array.from({ length: works(body, BUILDER) ? most + 1 : 1 }, () => ({ body: [...body], tape: null }));
