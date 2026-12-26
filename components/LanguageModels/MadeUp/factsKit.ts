import { makeRandom } from '@/lib/quantum-mechanics/random';
import { question, readAnswer, truth, type FactKind, type Person } from '@/lib/language-models/facts';
import { CHARS } from '../Training/charData';

export const STOP = CHARS.encode('.');
export const STEPS = 18;

export function ask(prefix: string, name: string, kind: FactKind): number[] {
  return CHARS.encode(`\n${prefix}${question(name, kind)}`);
}

export interface Graded {
  person: Person;
  answer: string;
  confidence: number;
  right: boolean;
}

export function grade(people: readonly Person[], kind: FactKind, outputs: number[][], probs: number[][]): Graded[] {
  return people.map((p, i) => {
    const a = readAnswer(CHARS.decode(outputs[i]), probs[i]);
    return { person: p, ...a, right: a.answer === truth(p, kind) };
  });
}

/** Up to `per` people from each exposure group, chosen with a fixed seed. */
export function sampleGroups(people: readonly Person[], per: number, seed: number): Person[] {
  const groups = [...new Set(people.map((p) => p.count))].sort((a, b) => a - b);
  const r = makeRandom(seed);
  return groups.flatMap((g) => {
    const pool = people.filter((p) => p.count === g);
    const out: Person[] = [];
    const used = new Set<number>();
    while (out.length < Math.min(per, pool.length)) {
      const i = Math.floor(r() * pool.length);
      if (!used.has(i)) {
        used.add(i);
        out.push(pool[i]);
      }
    }
    return out;
  });
}
