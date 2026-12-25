/** Primes on the spokes of a wheel, races between them, and primes in even steps. */
import { gcd } from './divisibility';
import { isPrimeB } from './big';

export const spokesOf = (m: number): number[] => (m === 1 ? [0] : Array.from({ length: m }, (_, a) => a).filter((a) => gcd(a, m) === 1));

export interface Race {
  m: number;
  lanes: number[];
  /** Upper ends of the sampled stretches. */
  at: number[];
  /** counts[lane][sample] */
  counts: number[][];
  /** Whole numbers x up to the limit at which each lane was strictly ahead of every other. */
  ahead: number[];
  limit: number;
}

/** Count primes in each class mod m up to `limit`, sampled at `samples` evenly spaced points. */
export function primeRace(isPrime: (n: number) => boolean, m: number, limit: number, samples = 240): Race {
  const lanes = spokesOf(m);
  const lane = new Int16Array(m).fill(-1);
  lanes.forEach((a, i) => (lane[a] = i));
  const now = new Int32Array(lanes.length);
  const race: Race = { m, lanes, at: [], counts: lanes.map(() => []), ahead: lanes.map(() => 0), limit };
  let [next, k, leader, since] = [Math.max(1, Math.floor(limit / samples)), 1, -1, 1];
  const lead = () => {
    let best = -1;
    let alone = false;
    for (let i = 0; i < now.length; i++) {
      if (best < 0 || now[i] > now[best]) [best, alone] = [i, true];
      else if (now[i] === now[best]) alone = false;
    }
    return alone ? best : -1;
  };
  for (let n = 1; n <= limit; n++) {
    if (isPrime(n) && lane[n % m] >= 0) {
      now[lane[n % m]]++;
      const l = lead();
      if (l !== leader) {
        if (leader >= 0) race.ahead[leader] += n - since;
        [leader, since] = [l, n];
      }
    }
    if (n === next) {
      race.at.push(n);
      now.forEach((c, i) => race.counts[i].push(c));
      k++;
      next = k >= samples ? limit : Math.floor((k * limit) / samples);
    }
  }
  if (leader >= 0) race.ahead[leader] += limit + 1 - since;
  return race;
}

export interface Steps { start: number; step: number; length: number }

/** Progressions of primes of the wanted length below `limit`, those with the smallest last term first. */
export function primeSteps(isPrime: (n: number) => boolean, length: number, limit: number, most = 40): Steps[] {
  // The step must be a multiple of every prime below the length (or the start is that prime).
  let wheel = 1;
  for (let p = 2; p < length; p++) if (isPrime(p)) wheel *= p;
  const out: Steps[] = [];
  for (let step = wheel; step * (length - 1) < limit; step += wheel) {
    for (let start = 2; start + step * (length - 1) <= limit; start++) {
      let k = 0;
      while (k < length && isPrime(start + k * step)) k++;
      if (k === length) out.push({ start, step, length });
    }
  }
  if (isPrime(length)) {
    // The one exception: starting at the length itself, a smaller step will do.
    const small = wheel;
    for (let step = small; step * (length - 1) + length <= limit; step += small) {
      if (step % length === 0) continue;
      let k = 0;
      while (k < length && isPrime(length + k * step)) k++;
      if (k === length && !out.some((o) => o.start === length && o.step === step)) out.push({ start: length, step, length });
    }
  }
  const end = (o: Steps) => o.start + o.step * (o.length - 1);
  return out.sort((a, b) => end(a) - end(b) || a.step - b.step).slice(0, most);
}

/**
 * The first known 27 primes in even steps: Rob Gahan with PrimeGrid, 23 September 2019.
 * https://www.primegrid.com/download/AP27-19.pdf
 */
export const AP27 = { start: BigInt('224584605939537911'), step: BigInt(81292139) * BigInt(223092870), length: 27 };
export const ap27Term = (k: number): { value: bigint; prime: boolean } => {
  const value = AP27.start + AP27.step * BigInt(k);
  return { value, prime: isPrimeB(value) };
};
