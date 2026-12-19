/**
 * Conditional probability: Monty Hall with several hosts, and the two-children puzzles. Each
 * has an exact answer from counting and a simulator, and the tests check that they agree.
 */

import { randInt, type Rng } from './random';

// ---------------------------------------------------------------------------
// Monty Hall
// ---------------------------------------------------------------------------

/**
 * How the host behaves:
 *  - knows: knows where the car is, always opens goat doors, choosing at random among them;
 *  - ignorant: opens doors at random among the others; a game where he reveals the car is void;
 *  - lazy: knows, but always opens the lowest-numbered goat doors he is allowed to;
 *  - hostile: knows, and offers a switch only when your first pick is the car.
 */
export type HostKind = 'knows' | 'ignorant' | 'lazy' | 'hostile';

export interface MontyGame {
  doors: number;
  car: number;
  pick: number;
  opened: number[];
  /** Whether the host offered a switch at all (the hostile host only does when you picked the car). */
  offered: boolean;
  /** The ignorant host opened the car: the game does not count. */
  void: boolean;
  /** The door you switch to (the lowest unopened other door when several remain). */
  switchTo: number;
}

/** What the host does once the car is placed and you have picked: the doors he opens, and whether he offers a switch. */
export function hostMove(rng: Rng, kind: HostKind, doors: number, opens: number, car: number, pick: number): { opened: number[]; offered: boolean } {
  const others = Array.from({ length: doors }, (_, i) => i).filter((d) => d !== pick);
  if (kind === 'hostile' && pick !== car) return { opened: [], offered: false };
  const allowed = kind === 'ignorant' ? others : others.filter((d) => d !== car);
  let opened: number[];
  if (kind === 'lazy') opened = allowed.slice(0, opens);
  else {
    const pool = allowed.slice();
    opened = [];
    for (let i = 0; i < opens && pool.length; i++) opened.push(pool.splice(randInt(rng, pool.length), 1)[0]);
  }
  return { opened: opened.sort((a, b) => a - b), offered: true };
}

/** Play one game with `doors` doors where the host opens `opens` of the others. */
export function playMonty(rng: Rng, kind: HostKind, doors = 3, opens = 1, pickDoor?: number): MontyGame {
  const car = randInt(rng, doors);
  const pick = pickDoor ?? randInt(rng, doors);
  const { opened, offered } = hostMove(rng, kind, doors, opens, car, pick);
  const closed = Array.from({ length: doors }, (_, i) => i).filter((d) => d !== pick && !opened.includes(d));
  const switchTo = closed.length ? closed[randInt(rng, closed.length)] : pick;
  return { doors, car, pick, opened, offered, void: opened.includes(car), switchTo };
}

/**
 * Exact chances of winning by sticking and by switching (to a random unopened door), among games
 * that count and in which a switch is offered.
 */
export function montyExact(kind: HostKind, doors = 3, opens = 1): { stay: number; swap: number } {
  const n = doors;
  const remaining = n - 1 - opens; // closed doors you could switch to
  if (remaining < 1) return { stay: 1 / n, swap: 0 };
  switch (kind) {
    case 'knows':
    case 'lazy':
      // Averaged over which doors he opens, the lazy host gives the same totals as the random one.
      return { stay: 1 / n, swap: (n - 1) / n / remaining };
    case 'ignorant':
      // Given that every opened door shows a goat, every closed door is equally likely.
      return { stay: 1 / (n - opens), swap: 1 / (n - opens) };
    case 'hostile':
      return { stay: 1, swap: 0 };
  }
}

/**
 * Three doors and the lazy host: the chance that switching wins given which door he opened. If he
 * opened the door he prefers it is 1/2; if he opened the other one, he had no choice, and it is 1.
 */
export function lazyHostSwitchGivenOpened(pick: number, opened: number): number {
  let swapWins = 0;
  let total = 0;
  for (let car = 0; car < 3; car++) {
    const allowed = [0, 1, 2].filter((d) => d !== pick && d !== car);
    if (allowed[0] !== opened) continue;
    total += 1 / 3;
    if (car !== pick) swapWins += 1 / 3;
  }
  return total ? swapWins / total : 0;
}

// ---------------------------------------------------------------------------
// Two children
// ---------------------------------------------------------------------------

export interface Child {
  boy: boolean;
  /** Day of the week born, 0 = Monday … 6 = Sunday. */
  day: number;
}

/**
 * How you learned something about the family:
 *  - any-boy: you asked "is at least one a boy?" and were told yes;
 *  - older-boy: you were told the older child is a boy;
 *  - met-one: you met one of the two children at random and it was a boy;
 *  - tuesday-boy: you asked "is at least one a boy born on a Tuesday?" and were told yes.
 */
export type Protocol = 'any-boy' | 'older-boy' | 'met-one' | 'tuesday-boy';

export const TUESDAY = 1;

/** Whether a family passes the test, and (for met-one) which child you met. */
function passes(family: [Child, Child], protocol: Protocol, met: 0 | 1): boolean {
  const [a, b] = family;
  switch (protocol) {
    case 'any-boy':
      return a.boy || b.boy;
    case 'older-boy':
      return a.boy;
    case 'met-one':
      return family[met].boy;
    case 'tuesday-boy':
      return (a.boy && a.day === TUESDAY) || (b.boy && b.day === TUESDAY);
  }
}

/** Exact P(both boys | what you learned), by listing the 196 equally likely families with each child met. */
export function twoChildrenExact(protocol: Protocol): { favourable: number; total: number; probability: number } {
  let favourable = 0;
  let total = 0;
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 14; j++)
      for (const met of [0, 1] as const) {
        const family: [Child, Child] = [
          { boy: i < 7, day: i % 7 },
          { boy: j < 7, day: j % 7 },
        ];
        if (!passes(family, protocol, met)) continue;
        total++;
        if (family[0].boy && family[1].boy) favourable++;
      }
  return { favourable, total, probability: favourable / total };
}

/** A random family, the child you met, and whether it passes the protocol. */
export function randomFamily(rng: Rng, protocol: Protocol): { family: [Child, Child]; met: 0 | 1; passes: boolean } {
  const child = (): Child => ({ boy: rng() < 0.5, day: randInt(rng, 7) });
  const family: [Child, Child] = [child(), child()];
  const met = (rng() < 0.5 ? 0 : 1) as 0 | 1;
  return { family, met, passes: passes(family, protocol, met) };
}
