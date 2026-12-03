import { describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { isProbablePrime, modPow } from '@/lib/crypto/bigint';
import { toHex, utf8 } from '@/lib/crypto/bytes';
import { randomBelow, randomBytes, randomInt, seededRng } from '@/lib/crypto/random';
import {
  blumCoinFlip,
  badEdges,
  chiSquaredTwoSample,
  chiSquaredUniform,
  colourPairIndex,
  COLOUR_PAIRS,
  commit,
  enumerateNonces,
  fiatShamirChallenge,
  gmwCaughtAt,
  gmwCommit,
  gmwOpen,
  gmwSimulate,
  gmwVerify,
  GRAPHS,
  guessCommitment,
  openCommitment,
  pedersenCommit,
  pedersenEquivocate,
  pedersenSetup,
  primeOrderGroup,
  randomScalar,
  roundsForConfidence,
  schnorrCheatRun,
  schnorrCommitment,
  schnorrExtract,
  schnorrForge,
  schnorrKeys,
  schnorrResponse,
  schnorrSides,
  schnorrSign,
  schnorrVerify,
  schnorrVerifySignature,
  searchColourings,
  survivalProbability,
} from '@/lib/crypto/zero-knowledge';

vi.setConfig({ testTimeout: 30_000 });

const B = (n: number) => BigInt(n);
/** The 0.1% critical value of chi-squared with 5 degrees of freedom (the 5% value is 11.07). */
const CHI2_5DF_999 = 20.52;

describe('hash commitments', () => {
  it('are SHA-256(nonce ‖ value), matching Node', () => {
    const nonce = randomBytes(seededRng(3), 16);
    const node = createHash('sha256').update(Buffer.from(nonce)).update('heads').digest('hex');
    expect(toHex(commit('heads', nonce))).toBe(node);
  });

  it('open with the right value and nonce, and bind: no other value or nonce opens them', () => {
    const rng = seededRng(5);
    for (let i = 0; i < 50; i++) {
      const nonce = randomBytes(rng, 16);
      const value = `prediction ${i} é😀`;
      const c = commit(value, nonce);
      expect(openCommitment(c, value, nonce)).toBe(true);
      expect(openCommitment(c, value + ' ', nonce)).toBe(false);
      expect(openCommitment(c, value, randomBytes(rng, 16))).toBe(false);
    }
    expect(openCommitment(commit('', new Uint8Array(0)), '', new Uint8Array(0))).toBe(true);
  });

  it('do not hide without a nonce: Bob hashes heads and tails and reads the value', () => {
    const c = commit('tails', new Uint8Array(0));
    const { match, hashes } = guessCommitment(c, ['heads', 'tails'], [new Uint8Array(0)]);
    expect(match?.value).toBe('tails');
    expect(hashes).toBe(2);
  });

  it('a 1-byte nonce falls to trying all 256, but a 16-byte one survives a long brute force', () => {
    const rng = seededRng(9);
    for (let i = 0; i < 10; i++) {
      const short = randomBytes(rng, 1);
      const value = i % 2 ? 'heads' : 'tails';
      const found = guessCommitment(commit(value, short), ['heads', 'tails'], enumerateNonces(1, 0, 256));
      expect(found.match?.value).toBe(value);
      expect(toHex(found.match!.nonce)).toBe(toHex(short));
      expect(found.hashes).toBeLessThanOrEqual(512);
    }
    const nonce = randomBytes(rng, 16);
    const c = commit('heads', nonce);
    const guesses = Array.from({ length: 3000 }, () => randomBytes(rng, 16));
    const result = guessCommitment(c, ['heads', 'tails'], guesses);
    expect(result.match).toBeNull();
    expect(result.hashes).toBe(6000);
    // ...unless the guesses include the nonce.
    expect(guessCommitment(c, ['heads', 'tails'], [...guesses.slice(0, 5), nonce]).match?.value).toBe('heads');
  });

  it('enumerates nonces big-endian and stops at the end of the space', () => {
    expect(enumerateNonces(2, 255, 3).map((n) => toHex(n))).toEqual(['00ff', '0100', '0101']);
    expect(enumerateNonces(1, 250, 100)).toHaveLength(6);
    expect(enumerateNonces(0, 0, 10)).toHaveLength(1);
  });
});

describe('coin flipping by telephone', () => {
  it('gives the XOR of the two bits when Alice opens honestly', () => {
    const nonce = randomBytes(seededRng(1), 16);
    for (const a of [0, 1]) for (const b of [0, 1]) expect(blumCoinFlip(a, nonce, b).coin).toBe(a ^ b);
  });

  it('refuses the result when Alice reveals a different bit from the one she committed to', () => {
    const nonce = randomBytes(seededRng(2), 16);
    const run = blumCoinFlip(0, nonce, 1, 1);
    expect(run.opened).toBe(false);
    expect(run.coin).toBeNull();
  });
});

describe('Pedersen commitments', () => {
  const G = primeOrderGroup(4242, 64);
  it('the group is a safe prime with g of order q', () => {
    expect(isProbablePrime(G.p) && isProbablePrime(G.q)).toBe(true);
    expect(G.p).toBe(B(2) * G.q + B(1));
    expect(modPow(G.g, G.q, G.p)).toBe(B(1));
  });

  it('whoever knows log_g h can open a commitment to any value (equivocation)', () => {
    const rng = seededRng(17);
    for (let i = 0; i < 40; i++) {
      const trapdoor = randomScalar(G, rng);
      const P = pedersenSetup(G, trapdoor);
      const m = randomBelow(rng, B(1000));
      const r = randomScalar(G, rng);
      const C = pedersenCommit(P, m, r);
      const m2 = randomBelow(rng, B(1000));
      const r2 = pedersenEquivocate(P, trapdoor, m, r, m2);
      expect(r2).not.toBeNull();
      expect(pedersenCommit(P, m2, r2!)).toBe(C);
    }
    expect(pedersenEquivocate(pedersenSetup(G, B(5)), G.q, B(1), B(2), B(3))).toBeNull();
  });
});

describe('graph 3-colouring', () => {
  it('the colourable preset has a valid planted colouring and the others have none', () => {
    const colourable = GRAPHS.filter((g) => g.colouring);
    expect(colourable.length).toBeGreaterThan(0);
    for (const g of GRAPHS) {
      const search = searchColourings(g);
      if (g.colouring) {
        expect(badEdges(g, g.colouring)).toBe(0);
        expect(search.fewestBad).toBe(0);
      } else expect(search.fewestBad).toBeGreaterThan(0);
      expect(search.cheatBad).toBe(badEdges(g, search.cheat));
      expect(search.cheatBad).toBeGreaterThan(0);
      for (const [u, v] of g.edges) expect(u !== v && u < g.positions.length && v < g.positions.length).toBe(true);
    }
    expect(GRAPHS.find((g) => g.id === 'petersen')!.edges).toHaveLength(15);
    expect(GRAPHS.find((g) => g.id === 'grotzsch')!.edges).toHaveLength(20);
  });

  it('an honest prover always passes, and every opening is a pair of distinct colours', () => {
    const g = GRAPHS[0];
    const rng = seededRng(21);
    for (let i = 0; i < 300; i++) {
      const round = gmwCommit(g.colouring!, rng);
      const opening = gmwOpen(g, round, randomInt(rng, g.edges.length));
      expect(gmwVerify(round.commitments, opening)).toBe(true);
    }
  });

  it('a cheater is caught exactly on the bad edges, at a rate close to b/E per round', () => {
    for (const g of GRAPHS) {
      const { cheat, cheatBad } = searchColourings(g);
      const rng = seededRng(33);
      let caught = 0;
      const rounds = 4000;
      for (let i = 0; i < rounds; i++) {
        const round = gmwCommit(cheat, rng);
        const edge = randomInt(rng, g.edges.length);
        const opening = gmwOpen(g, round, edge);
        const [u, v] = g.edges[edge];
        const accepted = gmwVerify(round.commitments, opening);
        expect(accepted).toBe(cheat[u] !== cheat[v]);
        if (!accepted) caught++;
      }
      const p = cheatBad / g.edges.length;
      const sd = Math.sqrt((p * (1 - p)) / rounds);
      expect(Math.abs(caught / rounds - p)).toBeLessThan(4 * sd);
    }
  });

  it('a cheater who opens a different colour from the one committed is rejected (binding)', () => {
    const g = GRAPHS[1];
    const { cheat } = searchColourings(g);
    const round = gmwCommit(cheat, seededRng(4));
    const badEdge = g.edges.findIndex(([u, v]) => cheat[u] === cheat[v]);
    const opening = gmwOpen(g, round, badEdge);
    expect(gmwVerify(round.commitments, opening)).toBe(false);
    const lie = { ...opening, colourV: (opening.colourU + 1) % 3 };
    expect(gmwVerify(round.commitments, lie)).toBe(false);
  });

  it('survival over many runs matches (1 − b/E)ᵗ', () => {
    const g = GRAPHS[1];
    const { cheat, cheatBad } = searchColourings(g);
    const rng = seededRng(77);
    const runs = 4000;
    const t = 10;
    let survived = 0;
    for (let i = 0; i < runs; i++) if (gmwCaughtAt(g, cheat, t, rng) === null) survived++;
    const p = survivalProbability(cheatBad, g.edges.length, t);
    expect(p).toBeCloseTo((13 / 14) ** 10, 12);
    expect(Math.abs(survived / runs - p)).toBeLessThan(4 * Math.sqrt((p * (1 - p)) / runs));
    expect(gmwCaughtAt(GRAPHS[0], GRAPHS[0].colouring!, 500, rng)).toBeNull();
  });

  it('simulated transcripts verify and open uniform colour pairs, like real ones', () => {
    const g = GRAPHS[0];
    const rng = seededRng(99);
    const real = new Array(6).fill(0);
    const sim = new Array(6).fill(0);
    const realEdges = new Array(g.edges.length).fill(0);
    const simEdges = new Array(g.edges.length).fill(0);
    const n = 6000;
    for (let i = 0; i < n; i++) {
      const e1 = randomInt(rng, g.edges.length);
      const r = gmwCommit(g.colouring!, rng);
      const o1 = gmwOpen(g, r, e1);
      real[colourPairIndex(o1.colourU, o1.colourV)]++;
      realEdges[e1]++;
      const e2 = randomInt(rng, g.edges.length);
      const s = gmwSimulate(g, e2, rng);
      const o2 = gmwOpen(g, s, e2);
      expect(gmwVerify(s.commitments, o2)).toBe(true);
      sim[colourPairIndex(o2.colourU, o2.colourV)]++;
      simEdges[e2]++;
    }
    expect(chiSquaredUniform(real)).toBeLessThan(CHI2_5DF_999);
    expect(chiSquaredUniform(sim)).toBeLessThan(CHI2_5DF_999);
    // Two-sample check: the pooled table of real against simulated counts is homogeneous.
    expect(chiSquaredTwoSample(real, sim)).toBeLessThan(CHI2_5DF_999);
    expect(Math.min(...realEdges, ...simEdges)).toBeGreaterThan(0);
  });

  it('pair indices and labels agree, and the statistics handle empty input', () => {
    COLOUR_PAIRS.forEach(([a, b], k) => expect(colourPairIndex(a, b)).toBe(k));
    expect(colourPairIndex(1, 1)).toBe(-1);
    expect(colourPairIndex(3, 0)).toBe(-1);
    expect(chiSquaredUniform([0, 0, 0])).toBe(0);
    expect(chiSquaredUniform([])).toBe(0);
    expect(chiSquaredUniform([5, 5, 5])).toBe(0);
    expect(chiSquaredTwoSample([10, 20, 0], [20, 40, 0])).toBeCloseTo(0, 12);
    expect(chiSquaredTwoSample([10, 0], [0, 10])).toBeCloseTo(20, 12);
    expect(chiSquaredTwoSample([], [1, 2])).toBe(0);
    expect(survivalProbability(0, 15, 100)).toBe(1);
    expect(survivalProbability(1, 0, 10)).toBe(1);
    expect(roundsForConfidence(1 / 14, 1e-6)).toBe(Math.ceil(Math.log(1e-6) / Math.log(13 / 14)));
    expect(roundsForConfidence(0, 1e-6)).toBeNull();
    expect(roundsForConfidence(1, 1e-6)).toBe(1);
  });
});

describe('Schnorr identification', () => {
  const G = primeOrderGroup(6464, 64);

  it('an honest prover always passes', () => {
    const rng = seededRng(1);
    for (let i = 0; i < 100; i++) {
      const { x, y } = schnorrKeys(G, rng);
      const r = randomScalar(G, rng);
      const t = schnorrCommitment(G, r);
      const c = randomBelow(rng, G.q);
      const s = schnorrResponse(G, x, r, c);
      expect(schnorrVerify(G, y, t, c, s)).toBe(true);
      const { left, right } = schnorrSides(G, y, t, c, s);
      expect(left).toBe(right);
      expect(schnorrVerify(G, y, t, c, (s + B(1)) % G.q)).toBe(false);
    }
    const { y } = schnorrKeys(G, rng);
    expect(schnorrVerify(G, y, B(0), B(0), B(0))).toBe(false);
  });

  it('a cheater who guesses the challenge passes exactly when the guess is right', () => {
    const rng = seededRng(2);
    const { y } = schnorrKeys(G, rng);
    for (let i = 0; i < 50; i++) {
      const guess = B(randomInt(rng, 16));
      const s = randomBelow(rng, G.q);
      const t = schnorrForge(G, y, guess, s);
      expect(schnorrVerify(G, y, t, guess, s)).toBe(true);
      expect(schnorrVerify(G, y, t, (guess + B(1)) % B(16), s)).toBe(false);
    }
  });

  it('cheating succeeds about 1/|C| of the time per round, and (1/|C|)ᵏ over k rounds', () => {
    const rng = seededRng(3);
    const { y } = schnorrKeys(G, rng);
    for (const space of [2, 4, 16]) {
      const runs = 3000;
      let one = 0;
      let three = 0;
      for (let i = 0; i < runs; i++) {
        if (schnorrCheatRun(G, y, space, 1, rng) === 1) one++;
        if (schnorrCheatRun(G, y, space, 3, rng) === 3) three++;
      }
      const p1 = 1 / space;
      const p3 = p1 ** 3;
      expect(Math.abs(one / runs - p1)).toBeLessThan(4 * Math.sqrt((p1 * (1 - p1)) / runs) + 1e-9);
      expect(Math.abs(three / runs - p3)).toBeLessThan(4 * Math.sqrt((p3 * (1 - p3)) / runs) + 2 / runs);
    }
  });

  it('two answers to one commitment reveal x exactly (special soundness)', () => {
    const rng = seededRng(4);
    for (let i = 0; i < 60; i++) {
      const { x, y } = schnorrKeys(G, rng);
      const r = randomScalar(G, rng);
      const c1 = randomBelow(rng, G.q);
      let c2 = randomBelow(rng, G.q);
      if (c2 === c1) c2 = (c1 + B(1)) % G.q;
      const s1 = schnorrResponse(G, x, r, c1);
      const s2 = schnorrResponse(G, x, r, c2);
      const extracted = schnorrExtract(G, c1, s1, c2, s2);
      expect(extracted).toBe(x);
      expect(modPow(G.g, extracted!, G.p)).toBe(y);
      // With fresh randomness for the second round the same formula gives garbage.
      const s2fresh = schnorrResponse(G, x, randomScalar(G, rng), c2);
      expect(schnorrExtract(G, c1, s1, c2, s2fresh)).not.toBe(x);
    }
    expect(schnorrExtract(G, B(5), B(1), B(5), B(2))).toBeNull();
  });
});

describe('Schnorr signatures (Fiat–Shamir)', () => {
  const G = primeOrderGroup(6464, 64);

  it('the challenge is SHA-256(t ‖ y ‖ message) mod q, matching Node', () => {
    const t = B(123456789);
    const y = B(987654321);
    const message = utf8('hello');
    const { digest, c } = fiatShamirChallenge(G, t, y, message);
    const tb = Buffer.from(t.toString(16).padStart(16, '0'), 'hex');
    const yb = Buffer.from(y.toString(16).padStart(16, '0'), 'hex');
    const node = createHash('sha256').update(tb).update(yb).update(message).digest('hex');
    expect(toHex(digest)).toBe(node);
    expect(c).toBe(BigInt('0x' + node) % G.q);
  });

  it('signatures verify, and fail when the message, t or s is changed', () => {
    const rng = seededRng(5);
    for (let i = 0; i < 40; i++) {
      const { x, y } = schnorrKeys(G, rng);
      const message = utf8(i === 0 ? '' : `Pay Bob ${i} pounds — café`);
      const sig = schnorrSign(G, x, message, randomScalar(G, rng));
      expect(schnorrVerifySignature(G, y, message, sig.t, sig.s).valid).toBe(true);
      expect(schnorrVerifySignature(G, y, message, sig.t, sig.s).c).toBe(sig.c);
      expect(schnorrVerifySignature(G, y, utf8(`Pay Bob ${i + 1} pounds`), sig.t, sig.s).valid).toBe(false);
      expect(schnorrVerifySignature(G, y, message, sig.t, (sig.s + B(1)) % G.q).valid).toBe(false);
      expect(schnorrVerifySignature(G, y, message, (sig.t * G.g) % G.p, sig.s).valid).toBe(false);
      expect(schnorrVerifySignature(G, schnorrKeys(G, rng).y, message, sig.t, sig.s).valid).toBe(false);
    }
  });
});
