import type { Thing } from '@/lib/logic/sky';

export const START: Thing[] = [
  { body: 'sun', size: 3, x: 24, y: 72, name: 'a' },
  { body: 'moon', size: 1, x: 44, y: 60 },
  { body: 'moon', size: 2, x: 72, y: 36, name: 'b' },
  { body: 'comet', size: 1, x: 66, y: 82 },
  { body: 'sun', size: 1, x: 30, y: 24 },
];
export const SENTENCES: readonly (readonly [string, string])[] = [
  ['∀x. Moon(x) → ∃y (Sun(y) ∧ near(x, y))', 'Every moon has a sun near it.'],
  ['∃y. Sun(y) ∧ ∀x. Moon(x) → near(x, y)', 'One sun is near every moon.'],
  ['∀x. Comet(x) → Small(x)', 'All comets are small.'],
  ['¬∃x (Moon(x) ∧ Big(x))', 'No moon is large.'],
  ['∀x. Big(x) → ∀y. Small(y) → left(x, y)', 'Large things are to the left of small ones.'],
  ['∃x∃y (Sun(x) ∧ Sun(y) ∧ x ≠ y)', 'There are at least two suns.'],
  ['∀x∀y. bigger(x, y) → above(x, y)', 'Larger things are always higher up.'],
];
