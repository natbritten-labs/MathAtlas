/**
 * Least counterexamples. By the well-ordering principle, a claim about whole numbers that fails
 * somewhere fails at a least place, and a search upward from the start finds it. For a true claim
 * the search finds nothing, and the proof argues that a least counterexample would produce a
 * smaller one. Each claim here can be checked at any n and, where it is true, gives the smaller
 * case its proof reduces n to.
 */

const ONE = BigInt(1);
const TWO = BigInt(2);

export type ClaimId = 'prime-factor' | 'threes-and-fives' | 'goldbach-odd' | 'fermat-primes' | 'mersenne';

export interface CounterexampleClaim {
  id: ClaimId;
  label: string;
  statement: string;
  /** The values n the claim is about, in increasing order, up to the search limit. */
  domain: (limit: number) => number[];
  /** The largest n the slider and search go to. */
  limit: number;
  /** True claims come with a proof by minimal counterexample. */
  isTrue: boolean;
}

export function smallestFactor(n: bigint): bigint {
  if (n % TWO === BigInt(0)) return TWO;
  for (let d = BigInt(3); d * d <= n; d += TWO) if (n % d === BigInt(0)) return d;
  return n;
}

const isPrime = (n: number) => n >= 2 && smallestFactor(BigInt(n)) === BigInt(n);

function primesUpTo(n: number): number[] {
  const sieve = new Uint8Array(n + 1);
  const out: number[] = [];
  for (let i = 2; i <= n; i++) {
    if (sieve[i]) continue;
    out.push(i);
    for (let j = i * i; j <= n; j += i) sieve[j] = 1;
  }
  return out;
}

const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

export const CLAIMS: CounterexampleClaim[] = [
  {
    id: 'prime-factor',
    label: 'every n ≥ 2 has a prime factor',
    statement: 'Every whole number n ≥ 2 has a prime factor.',
    domain: (limit) => range(2, limit),
    limit: 2000,
    isTrue: true,
  },
  {
    id: 'threes-and-fives',
    label: 'every n ≥ 8 is 3a + 5b',
    statement: 'Every whole number n ≥ 8 is a sum of 3s and 5s.',
    domain: (limit) => range(8, limit),
    limit: 2000,
    isTrue: true,
  },
  {
    id: 'goldbach-odd',
    label: 'odd composites are p + 2s²',
    statement: 'Every odd composite number is a prime plus twice a square (Goldbach).',
    domain: (limit) => range(9, limit).filter((n) => n % 2 === 1 && !isPrime(n)),
    limit: 6000,
    isTrue: false,
  },
  {
    id: 'fermat-primes',
    label: '2^(2ⁿ) + 1 is prime',
    statement: 'Every Fermat number 2^(2ⁿ) + 1 is prime (Fermat, 1640).',
    domain: (limit) => range(0, limit),
    limit: 6,
    isTrue: false,
  },
  {
    id: 'mersenne',
    label: '2ᵖ − 1 is prime for prime p',
    statement: 'For every prime p, 2ᵖ − 1 is prime.',
    domain: (limit) => primesUpTo(limit),
    limit: 31,
    isTrue: false,
  },
];

export const claimById = (id: ClaimId) => CLAIMS.find((c) => c.id === id)!;

export interface ClaimCheck {
  holds: boolean;
  /** Why it holds or fails at n, as a short equation or factorisation. */
  witness: string;
  /**
   * For a true claim: the smaller case the minimal-counterexample proof reduces n to, or null
   * when n is handled directly (a base case, or a prime).
   */
  smaller: number | null;
}

function threesAndFives(n: number): [number, number] | null {
  for (let b = Math.floor(n / 5); b >= 0; b--) if ((n - 5 * b) % 3 === 0) return [(n - 5 * b) / 3, b];
  return null;
}

export function checkClaim(id: ClaimId, n: number): ClaimCheck {
  switch (id) {
    case 'prime-factor': {
      const p = smallestFactor(BigInt(n));
      if (p === BigInt(n)) return { holds: true, witness: `${n} is prime, so it is its own prime factor`, smaller: null };
      const a = n / Number(p);
      return { holds: true, witness: `${n} = ${p} × ${a}`, smaller: a };
    }
    case 'threes-and-fives': {
      const ab = threesAndFives(n);
      if (!ab) return { holds: false, witness: `${n} is not a sum of 3s and 5s`, smaller: null };
      const [a, b] = ab;
      const parts = [a ? `${a} × 3` : '', b ? `${b} × 5` : ''].filter(Boolean).join(' + ');
      return { holds: true, witness: `${n} = ${parts}`, smaller: n >= 11 ? n - 3 : null };
    }
    case 'goldbach-odd': {
      for (let s = 1; 2 * s * s < n; s++) {
        const p = n - 2 * s * s;
        if (isPrime(p)) return { holds: true, witness: `${n} = ${p} + 2 × ${s}²`, smaller: null };
      }
      return { holds: false, witness: `${n} − 2s² is never prime for s = 1, 2, …, ${Math.floor(Math.sqrt((n - 1) / 2))}`, smaller: null };
    }
    case 'fermat-primes': {
      const F = (ONE << (ONE << BigInt(n))) + ONE;
      const p = smallestFactor(F);
      return p === F
        ? { holds: true, witness: `2^${2 ** n} + 1 = ${F} is prime`, smaller: null }
        : { holds: false, witness: `2^${2 ** n} + 1 = ${F} = ${p} × ${F / p}`, smaller: null };
    }
    case 'mersenne': {
      const M = (ONE << BigInt(n)) - ONE;
      const p = smallestFactor(M);
      return p === M
        ? { holds: true, witness: `2^${n} − 1 = ${M} is prime`, smaller: null }
        : { holds: false, witness: `2^${n} − 1 = ${M} = ${p} × ${M / p}`, smaller: null };
    }
  }
}

export interface SearchResult {
  checked: { n: number; holds: boolean }[];
  /** The least counterexample within the limit, or null. */
  least: number | null;
}

/** Search upward from the start of the domain; stop at the first counterexample. */
export function searchLeast(id: ClaimId): SearchResult {
  const claim = claimById(id);
  const checked: SearchResult['checked'] = [];
  for (const n of claim.domain(claim.limit)) {
    const holds = checkClaim(id, n).holds;
    checked.push({ n, holds });
    if (!holds) return { checked, least: n };
  }
  return { checked, least: null };
}

/** For a true claim, the chain of smaller cases the proof passes through from n. */
export function descentChain(id: ClaimId, n: number): number[] {
  const chain = [n];
  for (let guard = 0; guard < 2000; guard++) {
    const next = checkClaim(id, chain[chain.length - 1]).smaller;
    if (next === null) break;
    chain.push(next);
  }
  return chain;
}
