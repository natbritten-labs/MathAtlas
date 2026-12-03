import { describe, expect, it } from 'vitest';
import {
  COVER_CELLS, COVER_PIECES, DpllRun, EXACT_COVER, NUMBER_INSTANCES, Search, choicesTo, cliqueInstance, colouringCount,
  colouringInstance, computationTree, deleteVertex, factorise, integerSqrt, isPrime, log10Big, modPow, pathTo,
  pieceCells, pigeonVariable, pigeonhole, prattCertificate, prattStepBound, replayChoices, scorePlacement,
  searchClique, searchColouring, searchFactor, searchTour, smallestFactor, subsetCount, tourCount, tourInstance,
  trialDivisorCount, verifierBound, verifyClique, verifyColouring, verifyFactor, verifyPratt, verifyTour,
  vertexName, visitedByDepthFirst, widthByDepth, type PrattCertificate,
} from '@/lib/pnp/certificates';
import {
  PETERSEN, chromaticNumber, completeGraph, cycleGraph, findColouring, findHamiltonianPath, isClique,
  isHamiltonianCycle, isProperColouring, maxClique, randomGraph,
} from '@/lib/pnp/graphs';
import { GUESS_PAIR, runNondeterministic } from '@/lib/pnp/turing';
import { bruteForceSolve, mulberry32 } from '@/lib/complexity/cnf';
import { dpll } from '@/lib/complexity/dpll';

const INSTANCES = Array.from({ length: 30 }, (_, i) => i);

describe('verifiers on the bench instances', () => {
  it('Hamiltonian cycle: accepts what the solvers find, rejects corrupted tours, within 2n + 1 checks', () => {
    let yes = 0;
    for (const index of INSTANCES) {
      const { graph } = tourInstance(index);
      const bound = verifierBound('tour', { n: graph.n, m: graph.edges.length, k: 0 });
      const reference = findHamiltonianPath(graph, true);
      const search = new Search(searchTour(graph)).advance();
      expect(search.done).toBe(true);
      expect(search.found !== null).toBe(reference !== null);
      for (const tour of [reference, search.found]) {
        if (!tour) continue;
        const v = verifyTour(graph, tour);
        expect(v.accepted).toBe(true);
        expect(isHamiltonianCycle(graph, tour)).toBe(true);
        expect(v.checks.length).toBe(bound);
        // Corruptions: a repeated vertex, a dropped vertex, and every swap of two positions.
        expect(verifyTour(graph, [...tour.slice(0, -1), tour[0]]).accepted).toBe(false);
        expect(verifyTour(graph, tour.slice(1)).accepted).toBe(false);
        for (let i = 0; i < tour.length; i++) {
          const swapped = [...tour];
          [swapped[i], swapped[(i + 1) % tour.length]] = [swapped[(i + 1) % tour.length], swapped[i]];
          const w = verifyTour(graph, swapped);
          expect(w.accepted).toBe(isHamiltonianCycle(graph, swapped));
          expect(w.checks.length).toBeLessThanOrEqual(bound);
        }
      }
      if (reference) yes++;
    }
    // The set has both kinds of instance in it.
    expect(yes).toBeGreaterThan(15);
    expect(yes).toBeLessThan(30);
  });

  it('the Petersen graph has no tour, but has one as soon as any vertex is deleted', () => {
    expect(tourInstance(1).graph).toBe(PETERSEN);
    const search = new Search(searchTour(PETERSEN)).advance();
    expect(search.found).toBeNull();
    expect(search.examined).toBeGreaterThan(100);
    expect(search.profile.reduce((a, b) => a + (b ?? 0), 0)).toBe(search.examined);
    for (let v = 0; v < 10; v++) {
      const smaller = deleteVertex(PETERSEN, v);
      expect(smaller.n).toBe(9);
      expect(smaller.edges.length).toBe(12);
      const found = new Search(searchTour(smaller)).advance().found;
      expect(found).not.toBeNull();
      expect(isHamiltonianCycle(smaller, found as number[])).toBe(true);
    }
  });

  it('3-colouring: accepts what the solvers find, rejects corrupted colourings, within n + m checks', () => {
    let yes = 0;
    for (const index of INSTANCES) {
      const { graph } = colouringInstance(index);
      const bound = verifierBound('colouring', { n: graph.n, m: graph.edges.length, k: 3 });
      const reference = findColouring(graph, 3);
      const search = new Search(searchColouring(graph)).advance();
      expect(search.found !== null).toBe(reference !== null);
      for (const colours of [reference, search.found]) {
        if (!colours) continue;
        const v = verifyColouring(graph, colours);
        expect(v.accepted).toBe(true);
        expect(v.checks.length).toBe(bound);
        for (const [a, b] of graph.edges) {
          // Copy one end's colour onto the other, and separately erase a colour.
          const clash = [...colours];
          clash[a] = clash[b];
          expect(verifyColouring(graph, clash).accepted).toBe(false);
          expect(isProperColouring(graph, clash)).toBe(false);
          const blank = [...colours];
          blank[b] = -1;
          expect(verifyColouring(graph, blank).accepted).toBe(false);
        }
      }
      if (reference) yes++;
    }
    expect(yes).toBeGreaterThan(15);
    expect(yes).toBeLessThan(30);
  });

  it('the Grötzsch graph has no triangle and needs four colours', () => {
    const { graph } = colouringInstance(1);
    expect(graph.n).toBe(11);
    expect(graph.edges.length).toBe(20);
    expect(maxClique(graph).length).toBe(2);
    expect(chromaticNumber(graph)).toBe(4);
  });

  it('Clique: accepts what the solvers find, rejects corrupted sets, within 1 + C(k, 2) checks', () => {
    for (const index of INSTANCES) {
      const { graph, k } = cliqueInstance(index);
      const bound = verifierBound('clique', { n: graph.n, m: graph.edges.length, k });
      const largest = maxClique(graph);
      const search = new Search(searchClique(graph, k)).advance();
      expect(search.found !== null).toBe(largest.length >= k);
      expect(search.found !== null).toBe(index % 2 === 0);
      if (search.found) {
        const v = verifyClique(graph, search.found, k);
        expect(v.accepted).toBe(true);
        expect(isClique(graph, search.found)).toBe(true);
        expect(v.checks.length).toBe(bound);
        expect(verifyClique(graph, largest.slice(0, k), k).accepted).toBe(true);
        // Too few, a repeat, and every single-vertex replacement.
        expect(verifyClique(graph, search.found.slice(1), k).accepted).toBe(false);
        expect(verifyClique(graph, [...search.found.slice(1), search.found[1]], k).accepted).toBe(false);
        for (let v2 = 0; v2 < graph.n; v2++) {
          if (search.found.includes(v2)) continue;
          const swapped = [v2, ...search.found.slice(1)];
          const w = verifyClique(graph, swapped, k);
          expect(w.accepted).toBe(isClique(graph, swapped));
          expect(w.checks.length).toBeLessThanOrEqual(bound);
        }
      } else {
        // A no-instance: the search looked at every subset of size k.
        expect(BigInt(search.examined)).toBe(subsetCount(graph.n, k));
      }
    }
  });

  it('Composite: accepts the factor trial division finds, rejects non-factors, in two checks', () => {
    const rng = mulberry32(42);
    for (let i = 0; i < 30; i++) {
      const a = 2 + Math.floor(rng() * 3000);
      const b = 2 + Math.floor(rng() * 3000);
      const n = BigInt(a) * BigInt(b);
      const search = new Search(searchFactor(n)).advance();
      const d = search.found as bigint;
      expect(d).toBe(BigInt(smallestFactor(a * b)));
      expect(BigInt(search.examined)).toBe(d - BigInt(1));
      const v = verifyFactor(n, d);
      expect(v.accepted).toBe(true);
      expect(v.checks.length).toBe(verifierBound('composite', { n: 0, m: 0, k: 0 }));
      expect(verifyFactor(n, BigInt(a)).accepted).toBe(true);
      expect(verifyFactor(n, d + BigInt(1)).accepted).toBe(n % (d + BigInt(1)) === BigInt(0));
      expect(verifyFactor(n, BigInt(1)).accepted).toBe(false);
      expect(verifyFactor(n, n).accepted).toBe(false);
      expect(verifyFactor(n, BigInt(0)).accepted).toBe(false);
    }
    // A prime has no certificate of compositeness at all, and trial division tries every divisor up to its root.
    const prime = BigInt(10007);
    for (let d = 0; d <= 10008; d++) expect(verifyFactor(prime, BigInt(d)).accepted).toBe(false);
    const search = new Search(searchFactor(prime)).advance();
    expect(search.found).toBeNull();
    expect(BigInt(search.examined)).toBe(trialDivisorCount(prime));
    // Two famous factorisations used by the demo.
    expect(verifyFactor(BigInt('4294967297'), BigInt(641)).accepted).toBe(true);
    expect(verifyFactor(BigInt('147573952589676412927'), BigInt('193707721')).accepted).toBe(true);
    expect(BigInt('193707721') * BigInt('761838257287')).toBe(BigInt(2) ** BigInt(67) - BigInt(1));
  });

  it('the numbers on the bench are what they are said to be', () => {
    const power = (b: bigint, e: bigint, m: bigint) => {
      let r = BigInt(1);
      for (const bit of e.toString(2)) {
        r = (r * r) % m;
        if (bit === '1') r = (r * b) % m;
      }
      return r;
    };
    // Miller–Rabin with the first twelve primes as bases, which is a proof of primality below 3 × 10²³.
    const millerRabin = (n: bigint) => {
      let d = n - BigInt(1);
      let s = 0;
      while (d % BigInt(2) === BigInt(0)) {
        d /= BigInt(2);
        s++;
      }
      return [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37].every((a) => {
        let x = power(BigInt(a), d, n);
        if (x === BigInt(1) || x === n - BigInt(1)) return true;
        for (let i = 1; i < s; i++) {
          x = (x * x) % n;
          if (x === n - BigInt(1)) return true;
        }
        return false;
      });
    };
    for (const { n, factor, label } of NUMBER_INSTANCES) {
      if (factor === null) {
        expect(millerRabin(n)).toBe(true);
        expect(n).toBe(BigInt(2) ** BigInt(61) - BigInt(1));
      } else {
        expect(verifyFactor(n, factor).accepted).toBe(true);
        expect(verifyFactor(n, n / factor).accepted).toBe(true);
        expect(millerRabin(n)).toBe(false);
      }
      if (label === '2^67 − 1') expect(n).toBe(BigInt(2) ** BigInt(67) - BigInt(1));
      if (label === '2^32 + 1') expect(n).toBe(BigInt(2) ** BigInt(32) + BigInt(1));
    }
    // The 39-digit number is a product of two 20-digit primes.
    const last = NUMBER_INSTANCES[NUMBER_INSTANCES.length - 1];
    expect(last.n.toString().length).toBe(39);
    expect(millerRabin(last.factor as bigint)).toBe(true);
    expect(millerRabin(last.n / (last.factor as bigint))).toBe(true);
  });

  it('names vertices by letter', () => {
    expect([0, 1, 13].map(vertexName).join('')).toBe('ABN');
  });
});

describe('search-space sizes', () => {
  it('(n − 1)!/2 tours: counted by listing every Hamiltonian cycle of the complete graph', () => {
    for (let n = 3; n <= 8; n++) {
      const g = completeGraph(n);
      let count = 0;
      const rest = Array.from({ length: n - 1 }, (_, i) => i + 1);
      const permute = (k: number) => {
        if (k === rest.length) {
          // Count each cycle once: fix vertex 0 first, and one of the two directions.
          if (rest[0] < rest[rest.length - 1] && isHamiltonianCycle(g, [0, ...rest])) count++;
          return;
        }
        for (let i = k; i < rest.length; i++) {
          [rest[k], rest[i]] = [rest[i], rest[k]];
          permute(k + 1);
          [rest[k], rest[i]] = [rest[i], rest[k]];
        }
      };
      permute(0);
      expect(BigInt(count)).toBe(tourCount(n));
    }
    expect(tourCount(12)).toBe(BigInt(19958400));
  });

  it('3ⁿ colourings and C(n, k) subsets: counted by enumeration', () => {
    for (let n = 1; n <= 9; n++) {
      // On a graph with no edges every assignment is proper, so the search space is the solution space.
      const empty = { n, edges: [] };
      let colourings = 0;
      for (let code = 0; code < 3 ** n; code++) {
        const colours = Array.from({ length: n }, (_, i) => Math.floor(code / 3 ** i) % 3);
        if (verifyColouring(empty, colours).accepted) colourings++;
      }
      expect(BigInt(colourings)).toBe(colouringCount(n));
      for (let k = 0; k <= n + 1; k++) {
        let subsets = 0;
        for (let mask = 0; mask < 1 << n; mask++) {
          let bits = 0;
          for (let i = 0; i < n; i++) if (mask & (1 << i)) bits++;
          if (bits === k) subsets++;
        }
        expect(BigInt(subsets)).toBe(subsetCount(n, k));
      }
    }
    expect(subsetCount(12, 5)).toBe(BigInt(792));
  });

  it('⌊√N⌋ − 1 trial divisors, and logarithms of big numbers', () => {
    for (let n = 0; n <= 3000; n++) {
      expect(integerSqrt(BigInt(n))).toBe(BigInt(Math.floor(Math.sqrt(n))));
      let divisors = 0;
      for (let d = 2; d * d <= n; d++) divisors++;
      expect(trialDivisorCount(BigInt(n))).toBe(BigInt(divisors));
    }
    const big = BigInt(10) ** BigInt(40) + BigInt(12345);
    expect(integerSqrt(big * big)).toBe(big);
    expect(integerSqrt(big * big - BigInt(1))).toBe(big - BigInt(1));
    expect(log10Big(BigInt(1000))).toBeCloseTo(3, 10);
    expect(log10Big(BigInt(2) ** BigInt(100))).toBeCloseTo(100 * Math.log10(2), 9);
    expect(log10Big(BigInt(7))).toBeCloseTo(Math.log10(7), 12);
    expect(log10Big(BigInt(0))).toBe(0);
  });

  it('the searches agree with the reference solvers on plain random graphs', () => {
    const rng = mulberry32(5);
    for (let i = 0; i < 30; i++) {
      const g = randomGraph(7 + (i % 4), 0.25 + 0.05 * (i % 6), rng);
      const tour = new Search(searchTour(g)).advance().found;
      expect(tour !== null).toBe(findHamiltonianPath(g, true) !== null);
      if (tour) expect(isHamiltonianCycle(g, tour)).toBe(true);
      const colours = new Search(searchColouring(g)).advance().found;
      expect(colours !== null).toBe(findColouring(g, 3) !== null);
      if (colours) expect(isProperColouring(g, colours)).toBe(true);
      const w = maxClique(g).length;
      expect(new Search(searchClique(g, w)).advance().found).not.toBeNull();
      expect(new Search(searchClique(g, w + 1)).advance().found).toBeNull();
    }
    expect(new Search(searchTour(cycleGraph(9))).advance().examined).toBe(8);
  });

  it('a search can be run in slices', () => {
    const whole = new Search(searchTour(PETERSEN)).advance();
    const sliced = new Search(searchTour(PETERSEN));
    let slices = 0;
    while (!sliced.done) {
      sliced.advance(50);
      slices++;
    }
    expect(sliced.examined).toBe(whole.examined);
    expect(slices).toBe(Math.floor(whole.examined / 50) + 1);
  });
});

describe('computation trees', () => {
  const brute = (s: string) => [...s].some((c, i) => s[i + 3] === c);

  it('GUESS_PAIR: an accepting leaf exists exactly when the machine accepts, and its choices replay to accept', () => {
    for (let length = 0; length <= 8; length++) {
      for (let x = 0; x < 1 << length; x++) {
        const s = length === 0 ? '' : x.toString(2).padStart(length, '0');
        const tree = computationTree(GUESS_PAIR, s);
        const reference = runNondeterministic(GUESS_PAIR, s);
        expect(tree.truncated).toBe(false);
        expect(tree.acceptingLeaves.length > 0).toBe(reference.accepted);
        expect(reference.accepted).toBe(brute(s));
        // One guess per input symbol: a branch for each place the pair might start, and one that never jumps.
        expect(tree.leaves.length).toBe(length + 1);
        expect(tree.depth).toBe(length + 1);
        expect(widthByDepth(tree).reduce((a, b) => a + b, 0)).toBe(tree.nodes.length);
        for (const leaf of tree.acceptingLeaves) {
          const replay = replayChoices(GUESS_PAIR, s, choicesTo(tree, leaf));
          expect(replay.accepted).toBe(true);
          expect(replay.configs.length).toBe(pathTo(tree, leaf).length);
        }
        for (const leaf of tree.leaves) {
          if (tree.nodes[leaf].status !== 'accept') {
            expect(replayChoices(GUESS_PAIR, s, choicesTo(tree, leaf)).accepted).toBe(false);
          }
        }
        if (reference.acceptingChoices) {
          expect(replayChoices(GUESS_PAIR, s, reference.acceptingChoices).accepted).toBe(true);
        }
        const visited = visitedByDepthFirst(tree);
        if (reference.accepted) expect(tree.nodes[visited - 1].status).toBe('accept');
        else expect(visited).toBe(tree.nodes.length);
      }
    }
  });

  it('nodes are in depth-first order with parents above the middle of their children', () => {
    const tree = computationTree(GUESS_PAIR, '0110100');
    tree.nodes.forEach((node, i) => {
      expect(node.id).toBe(i);
      if (node.parent >= 0) {
        expect(node.parent).toBeLessThan(i);
        expect(tree.nodes[node.parent].children[node.choice]).toBe(i);
        expect(node.depth).toBe(tree.nodes[node.parent].depth + 1);
      }
    });
    expect(tree.leaves.map((id) => tree.nodes[id].x)).toEqual(tree.leaves.map((_, i) => i));
    expect(pathTo(tree, tree.leaves[2])[0]).toBe(0);
  });

  it('exact cover machine: 2ⁿ leaves, and one accepting leaf for every exact cover', () => {
    const rng = mulberry32(11);
    const full = (1 << COVER_CELLS) - 1;
    expect(COVER_PIECES.length).toBe(full);
    expect(pieceCells('c')).toEqual([true, true, false, false]);
    expect(pieceCells('1')).toEqual([false, false, false, true]);
    for (let trial = 0; trial < 60; trial++) {
      const n = trial % 9;
      const input = Array.from({ length: n }, () => COVER_PIECES[Math.floor(rng() * COVER_PIECES.length)]).join('');
      const tree = computationTree(EXACT_COVER, input);
      expect(tree.truncated).toBe(false);
      expect(tree.leaves.length).toBe(2 ** n);
      expect(tree.depth).toBe(n + 1);
      expect(widthByDepth(tree).slice(0, n + 1)).toEqual(Array.from({ length: n + 1 }, (_, d) => 2 ** d));
      // Brute force: subsets whose pieces are pairwise disjoint and cover everything.
      let covers = 0;
      for (let subset = 0; subset < 1 << n; subset++) {
        let mask = 0;
        let clash = false;
        for (let i = 0; i < n; i++) {
          if (!(subset & (1 << i))) continue;
          const piece = parseInt(input[i], 16);
          if (mask & piece) clash = true;
          mask |= piece;
        }
        if (!clash && mask === full) covers++;
      }
      expect(tree.acceptingLeaves.length).toBe(covers);
      expect(runNondeterministic(EXACT_COVER, input).accepted).toBe(covers > 0);
      for (const leaf of tree.acceptingLeaves) {
        const choices = choicesTo(tree, leaf);
        expect(replayChoices(EXACT_COVER, input, choices).accepted).toBe(true);
        // The certificate is the subset: choice 1 means "take".
        const taken = choices.slice(0, n).reduce((m, c, i) => (c === 1 ? m | parseInt(input[i], 16) : m), 0);
        expect(taken).toBe(full);
      }
    }
    expect(replayChoices(EXACT_COVER, 'c3', [1, 0, 0]).accepted).toBe(false);
    expect(replayChoices(EXACT_COVER, 'c3', [1, 1, 0]).accepted).toBe(true);
    expect(replayChoices(EXACT_COVER, 'c3', [1, 7]).accepted).toBe(false);
  });

  it('reports truncation when the node budget runs out', () => {
    const tree = computationTree(EXACT_COVER, 'ffffffff', 100);
    expect(tree.truncated).toBe(true);
    expect(tree.nodes.length).toBeLessThanOrEqual(100);
  });
});

describe('Pratt certificates', () => {
  const MERSENNE_31 = 2 ** 31 - 1;

  it('number theory helpers', () => {
    expect(factorise(MERSENNE_31 - 1)).toEqual([
      { q: 2, e: 1 }, { q: 3, e: 2 }, { q: 7, e: 1 }, { q: 11, e: 1 }, { q: 31, e: 1 }, { q: 151, e: 1 }, { q: 331, e: 1 },
    ]);
    for (let n = 2; n < 400; n++) {
      expect(factorise(n).reduce((p, { q, e }) => p * q ** e, 1)).toBe(n);
      let direct = 1;
      for (let i = 0; i < 13; i++) direct = (direct * n) % 1009;
      const fast = modPow(n, 13, 1009);
      expect(fast.value).toBe(direct);
      expect(fast.multiplications).toBeLessThanOrEqual(2 * (13).toString(2).length);
    }
    expect(modPow(7, 999999999988, 999999999989).value).toBe(1);
    expect(isPrime(1)).toBe(false);
    expect(isPrime(1000003)).toBe(true);
    expect(isPrime(561)).toBe(false);
  });

  it('every odd prime below 2,000 has a certificate that verifies within the step bound', () => {
    let primes = 0;
    for (let p = 3; p < 2000; p++) {
      const certificate = prattCertificate(p);
      expect(certificate !== null).toBe(isPrime(p));
      if (!certificate) continue;
      primes++;
      const verdict = verifyPratt(certificate);
      expect(verdict.accepted).toBe(true);
      expect(verdict.steps).toBeLessThanOrEqual(prattStepBound(p));
      // No more nodes than binary digits.
      expect(verdict.nodes.length).toBeLessThanOrEqual(p.toString(2).length);
      expect(verdict.nodes.reduce((s, n) => s + n.steps, 0)).toBe(verdict.steps);
    }
    expect(primes).toBe(302);
    expect(prattCertificate(2)).toBeNull();
  });

  it('2³¹ − 1 and some twelve-digit primes verify quickly', () => {
    for (const p of [MERSENNE_31, 1000003, 999999999989, 100000000003, 600000000001]) {
      if (!isPrime(p)) continue;
      const certificate = prattCertificate(p) as PrattCertificate;
      const verdict = verifyPratt(certificate);
      expect(verdict.accepted).toBe(true);
      expect(verdict.steps).toBeLessThanOrEqual(prattStepBound(p));
      expect(verdict.nodes[0].certificate.p).toBe(p);
    }
    const verdict = verifyPratt(prattCertificate(MERSENNE_31) as PrattCertificate);
    expect(verdict.nodes.length).toBe(17);
    // Far fewer steps than the 46,340 trial divisions up to the square root.
    expect(verdict.steps).toBeLessThan(2000);
    expect(isPrime(MERSENNE_31)).toBe(true);
    expect(isPrime(999999999989)).toBe(true);
  });

  it('a tampered certificate fails', () => {
    const good = prattCertificate(MERSENNE_31) as PrattCertificate;
    // A witness that is a square has order at most (p − 1)/2.
    const square = Number((BigInt(good.g) * BigInt(good.g)) % BigInt(good.p));
    const badWitness = verifyPratt({ ...good, g: square });
    expect(badWitness.accepted).toBe(false);
    expect(badWitness.nodes[0].ok).toBe(false);
    expect(badWitness.nodes.slice(1).every((n) => n.ok)).toBe(true);
    for (const g of [0, 1, good.p, good.p + 5]) expect(verifyPratt({ ...good, g }).accepted).toBe(false);
    // Leave a prime out of the factorisation, or lie about one deeper in the tree.
    expect(verifyPratt({ ...good, factors: good.factors.slice(1) }).accepted).toBe(false);
    expect(verifyPratt({ ...good, factors: good.factors.map((f) => ({ ...f, certificate: null })) }).accepted).toBe(false);
    const deep = structuredClone(good);
    const child = deep.factors[deep.factors.length - 1].certificate as PrattCertificate;
    child.g = 1;
    const lied = verifyPratt(deep);
    expect(lied.accepted).toBe(false);
    expect(lied.nodes[0].ok).toBe(true);
    // Merge two primes into one composite "prime" with a made-up certificate: 3 × 7 = 21.
    const merged: PrattCertificate = {
      ...good,
      factors: [
        ...good.factors.filter((f) => f.q !== 3 && f.q !== 7),
        { q: 3, e: 1, certificate: prattCertificate(3) },
        { q: 21, e: 1, certificate: { p: 21, g: 2, factors: [{ q: 2, e: 2, certificate: null }, { q: 5, e: 1, certificate: prattCertificate(5) }] } },
      ],
    };
    expect(verifyPratt(merged).accepted).toBe(false);
  });

  it('no certificate exists for a composite: no witness passes, whatever it is', () => {
    for (let n = 9; n < 400; n += 2) {
      if (isPrime(n)) continue;
      expect(prattCertificate(n)).toBeNull();
      const factors = factorise(n - 1).map(({ q, e }) => ({ q, e, certificate: q === 2 ? null : prattCertificate(q) }));
      for (let g = 0; g <= n; g++) expect(verifyPratt({ p: n, g, factors }).nodes[0].ok).toBe(false);
    }
    // For a prime, by contrast, exactly φ(p − 1) witnesses work.
    const p = 211;
    const factors = (prattCertificate(p) as PrattCertificate).factors;
    let witnesses = 0;
    for (let g = 0; g <= p; g++) if (verifyPratt({ p, g, factors }).accepted) witnesses++;
    expect(witnesses).toBe(48);
  });
});

describe('pigeonhole formulas', () => {
  it('have (n + 1)n variables and (n + 1) + n·C(n + 1, 2) clauses', () => {
    for (let n = 1; n <= 8; n++) {
      const f = pigeonhole(n);
      expect(f.n).toBe((n + 1) * n);
      expect(f.clauses.length).toBe(n + 1 + (n * (n + 1) * n) / 2);
      const used = new Set(f.clauses.flat().map(Math.abs));
      expect(used.size).toBe(f.n);
      expect(pigeonVariable(n, n, n - 1)).toBe(f.n);
    }
  });

  it('are unsatisfiable for n = 1 … 6, with DPLL trees that grow by more than a factor of 2 from n = 3', () => {
    const sizes: number[] = [];
    for (let n = 1; n <= 6; n++) {
      const f = pigeonhole(n);
      const run = new DpllRun(f).advance();
      expect(run.done).toBe(true);
      expect(run.satisfiable).toBe(false);
      const reference = dpll(f);
      expect(reference.satisfiable).toBe(false);
      // The resumable search makes exactly the decisions of the module's DPLL solver.
      expect(run.nodes).toBe(reference.nodes);
      // In a finished refutation every decision has two outcomes, each a subtree or a dead end.
      if (run.nodes > 0) expect(run.conflicts).toBe(run.nodes / 2 + 1);
      sizes.push(run.nodes);
    }
    for (let n = 1; n <= 3; n++) expect(bruteForceSolve(pigeonhole(n)).solution).toBeNull();
    for (let i = 1; i < sizes.length; i++) expect(sizes[i]).toBeGreaterThan(sizes[i - 1]);
    for (let i = 2; i < sizes.length; i++) expect(sizes[i] / sizes[i - 1]).toBeGreaterThan(2);
    expect(sizes).toEqual([0, 2, 16, 102, 748, 6490]);
  });

  it('a satisfiable formula is reported satisfiable, and slicing does not change the count', () => {
    // n pigeons in n holes: drop the last pigeon's clause and its variables stay false.
    const f = pigeonhole(4);
    const easier = { n: f.n, clauses: f.clauses.slice(0, 4).concat(f.clauses.slice(5)) };
    const run = new DpllRun(easier).advance();
    expect(run.satisfiable).toBe(true);
    expect(dpll(easier).satisfiable).toBe(true);
    const sliced = new DpllRun(pigeonhole(5));
    while (!sliced.done) sliced.advance(37);
    expect(sliced.nodes).toBe(748);
  });

  it('no placement by hand satisfies every clause; the best leaves exactly one unsatisfied', () => {
    for (let n = 1; n <= 4; n++) {
      let best = 0;
      const holes = new Array<number>(n + 1).fill(-1);
      const total = scorePlacement(n, holes).clauses;
      expect(total).toBe(pigeonhole(n).clauses.length);
      const place = (i: number) => {
        if (i > n) {
          const score = scorePlacement(n, holes);
          expect(score.satisfied).toBeLessThan(total);
          expect(score.unplaced.length > 0 || score.crowded.length > 0).toBe(true);
          best = Math.max(best, score.satisfied);
          return;
        }
        for (let h = -1; h < n; h++) {
          holes[i] = h;
          place(i + 1);
        }
      };
      place(0);
      expect(best).toBe(total - 1);
    }
    const score = scorePlacement(3, [0, 0, 1, -1]);
    expect(score.unplaced).toEqual([3]);
    expect(score.crowded).toEqual([0]);
    expect(score.satisfied).toBe(score.clauses - 2);
  });
});
