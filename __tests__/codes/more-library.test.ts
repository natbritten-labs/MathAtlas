import { describe, expect, it } from 'vitest';
import { estimate, sigmaFor } from '@/lib/codes/channel';
import { SCHEMES, inputProblem, randomValid, repairCheck, trySlips } from '@/lib/codes/check-digits';
import { NASA_CODE, SMALL_CODE, convBound, convEncode, detourBits } from '@/lib/codes/convolutional';
import { curveAt, curveThrough, voteOnCurves } from '@/lib/codes/curve';
import { GF16 } from '@/lib/codes/gf';
import { pixelErrorRate, receivePicture } from '@/lib/codes/hadamard';
import { addressOf, lookAlikes, secDedDecode, secDedEncode, tripleFates } from '@/lib/codes/hamming';
import { burstFate, playThroughScratch } from '@/lib/codes/interleave';
import { BLOCK_CODES, bchDimension, gapToWall, milestones, noiseBorne, randomBookTrial } from '@/lib/codes/limits';
import { MARS, MARS_HEIGHT, MARS_WIDTH } from '@/lib/codes/mars';
import { PICTURES, decodeEight, encodeEight, hammingBitError, sendPicture, tallyEight } from '@/lib/codes/picture';
import { completions, peelSudoku } from '@/lib/codes/puzzles';
import { makeRng, randomBits } from '@/lib/codes/random';
import { coveredShare, rsDecode } from '@/lib/codes/reed-solomon';
import { copies, fillBucket, localCode, lossChance, makeDrop, peel, raid, recoverable, reedSolomonStorage, robustSoliton, type StorageScheme } from '@/lib/codes/storage';
import { TUNE_RATE, tuneSample } from '@/lib/codes/tune';

describe('pictures and eight bits for four', () => {
  it('a quiet line changes nothing and decoded errors match theory', () => {
    for (const how of ['none', 'three', 'five', 'hamming'] as const) expect(sendPicture(PICTURES.heart, 0, how, 1).picture).toEqual(PICTURES.heart);
    let wrong = 0;
    for (let s = 0; s < 300; s++) wrong += sendPicture(PICTURES.rocket, 0.08, 'hamming', s).picture.filter((b, i) => b !== PICTURES.rocket[i]).length;
    expect(wrong / (300 * 400)).toBeCloseTo(hammingBitError(0.08), 2);
  });

  it('two copies repair nothing; the sums repair every flip and report every pair', () => {
    expect(tallyEight('twice', 1)).toEqual({ repaired: 0, refused: 8, wrong: 0 });
    expect(tallyEight('clever', 1)).toEqual({ repaired: 8, refused: 0, wrong: 0 });
    expect(tallyEight('clever', 2)).toEqual({ repaired: 0, refused: 28, wrong: 0 });
    expect(decodeEight(encodeEight([1, 0, 1, 1], 'clever'), 'clever')).toEqual({ data: [1, 0, 1, 1], nearest: 1, distance: 0 });
  });
});

describe('check digits and Hamming extras', () => {
  it('random numbers are valid, and every wrong digit in them is caught', () => {
    const rng = makeRng(3);
    for (const s of SCHEMES) for (let t = 0; t < 20; t++) {
      const n = randomValid(s, rng);
      expect(inputProblem(s, n), s.id).toBeNull();
      expect(repairCheck(s, n), s.id).toBe(n);
    }
    expect(trySlips(SCHEMES.find((s) => s.id === 'damm')!, randomValid(SCHEMES.find((s) => s.id === 'damm')!, rng))).toBeTruthy();
  });

  it('counts the fates of triple flips exactly as the decoder does', () => {
    // Eight data bits need four checks and the overall one: thirteen places.
    const word = secDedEncode(new Array<number>(8).fill(0));
    const n = word.length;
    let mis = 0;
    let told = 0;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) {
      const got = word.map((v, i) => (i === a || i === b || i === c ? v ^ 1 : v));
      if (secDedDecode(got).verdict === 'repaired') mis++;
      else told++;
    }
    expect(tripleFates(n)).toEqual({ misrepaired: mis, reported: told });
    expect(addressOf([0, 0, 1])).toBe(3);
  });

  it('finds circle placements that cannot be told apart', () => {
    expect(lookAlikes([1, 2, 4, 3, 5, 6, 7])).toEqual({ silent: [], clashes: [] });
    expect(lookAlikes([1, 1, 0])).toEqual({ silent: [2], clashes: [[0, 1]] });
  });
});

describe('curves and Reed–Solomon beyond the limit', () => {
  it('passes through its points, and the majority wins', () => {
    const truth = curveThrough([[0, 1], [1, 3], [2, 2]]);
    const points = Array.from({ length: 7 }, (_, x) => [x, curveAt(truth, x)] as [number, number]);
    points[2][1] += 3;
    points[5][1] -= 4;
    expect(voteOnCurves(points)[0].on).toEqual([0, 1, 3, 4, 6]);
  });

  it('the share of words near a codeword matches random words', () => {
    const rng = makeRng(8);
    const trials = 20_000;
    let near = 0;
    for (let t = 0; t < trials; t++) if (rsDecode(GF16, Array.from({ length: 15 }, () => Math.floor(rng() * 16)), 4).ok) near++;
    const seen = estimate(near, trials);
    const share = coveredShare(GF16, 15, 4);
    expect(share).toBeGreaterThan(seen.low * 0.98);
    expect(share).toBeLessThan(seen.high * 1.02);
  });
});

describe('spacecraft codes', () => {
  it('picture errors match the integral, and voltages beat rounded bits', () => {
    expect(MARS).toHaveLength(MARS_WIDTH * MARS_HEIGHT);
    const wrong = (how: 'hard' | 'soft', db: number) => receivePicture(MARS, sigmaFor(db, 6 / 32), how, makeRng(4)).filter((v, i) => v !== MARS[i]).length / MARS.length;
    expect(wrong('soft', 2)).toBeGreaterThan(0.8 * pixelErrorRate(2));
    expect(wrong('soft', 2)).toBeLessThan(1.2 * pixelErrorRate(2));
    expect(wrong('hard', 2)).toBeGreaterThan(2 * wrong('soft', 2));
  });

  it('path counts agree with the published spectra', () => {
    // Four-state (7,5): free distance 5, then 1, 4, 12, 32, 80 wrong bits. NASA code: free distance 10, 36, 211, 1404.
    expect(detourBits(SMALL_CODE, 9).slice(5, 10)).toEqual([1, 4, 12, 32, 80]);
    const nasa = detourBits(NASA_CODE, 14);
    expect([nasa[10], nasa[12], nasa[14]]).toEqual([36, 211, 1404]);
    expect(convBound(nasa, 5)).toBeLessThan(convBound(nasa, 4));
    expect(convEncode(SMALL_CODE, [0, 0, 0]).every((b) => b === 0)).toBe(true);
  });
});

describe('the Shannon limit', () => {
  it('BCH sizes match the standard tables, and no code beats the wall', () => {
    expect([bchDimension(4, 2), bchDimension(4, 3), bchDimension(7, 10), bchDimension(8, 18)]).toEqual([7, 5, 64, 131]);
    for (const c of BLOCK_CODES) expect(noiseBorne(c, 1e-3)).toBeGreaterThan(noiseBorne(c, 1e-6));
    for (const m of milestones()) expect(gapToWall(m), m.name).toBeGreaterThan(0);
  });

  it('random books improve with length below capacity', () => {
    const rate = (n: number, k: number) => {
      const rng = makeRng(n);
      let ok = 0;
      for (let t = 0; t < 1500; t++) if (randomBookTrial(n, k, 0.03, rng)) ok++;
      return ok / 1500;
    };
    expect(rate(20, 10)).toBeGreaterThan(rate(8, 4) + 0.05);
  });
});

describe('the disc', () => {
  it('sixteen frames repair exactly, forty bridge, eighty fall silent', () => {
    const states = (n: number) => new Set(burstFate(n, makeRng(2)).state);
    expect([...states(16)]).toEqual(['read']);
    expect(states(40).has('bridged')).toBe(true);
    expect(states(40).has('muted')).toBe(false);
    expect(states(80).has('muted')).toBe(true);
    const tune = Array.from({ length: 3000 }, (_, i) => Math.round(tuneSample(i)));
    expect(TUNE_RATE).toBe(44_100);
    expect(playThroughScratch(tune, 150, 16, makeRng(1)).samples).toEqual(tune);
  });
});

describe('storage chances and fountains', () => {
  const byHand = (s: StorageScheme, p: number) => {
    const n = s.rows.length;
    let loss = 0;
    for (let m = 0; m < 1 << n; m++) {
      const lost = new Set(Array.from({ length: n }, (_, i) => i).filter((i) => (m >> i) & 1));
      if (!recoverable(s, lost)) loss += p ** lost.size * (1 - p) ** (n - lost.size);
    }
    return loss;
  };
  it('loss chances agree with listing every subset', () => {
    for (const s of [copies(4, 2), copies(3, 3), raid(6, 6), reedSolomonStorage(6, 3), localCode(6)]) for (const p of [0.01, 0.2]) {
      const exact = byHand(s, p);
      expect(Math.abs(lossChance(s, p) / exact - 1), s.name).toBeLessThan(1e-6);
    }
    expect(lossChance(copies(12, 3), 1e-4)).toBeGreaterThan(0);
  });

  it('a bucket recovers the true values, exactly where peeling reaches', () => {
    const k = 60;
    const rng = makeRng(5);
    const p = robustSoliton(k);
    const values = Array.from({ length: k }, () => Math.floor(rng() * 256));
    for (const count of [0, 30, 60, 90, 150]) {
      const drops = Array.from({ length: count }, () => makeDrop(k, p, rng));
      const got = fillBucket(values, drops);
      expect(got.flatMap((v, i) => (v === null ? [] : [i]))).toEqual([...peel(k, drops)].sort((a, b) => a - b));
      got.forEach((v, i) => v !== null && expect(v).toBe(values[i]));
    }
  });
});

describe('small sudokus', () => {
  const all = completions(new Array<number>(16).fill(0));

  it('grids differ in at least four cells', () => {
    let least = 16;
    for (const a of all) for (const b of all) if (a !== b) least = Math.min(least, a.filter((v, i) => v !== b[i]).length);
    expect(least).toBe(4);
  });

  it('no puzzle with three clues has one answer, and some with four do', () => {
    for (const g of all.filter((_, i) => i % 24 === 0)) {
      let four = 0;
      for (let m = 0; m < 1 << 16; m++) {
        const size = m.toString(2).replace(/0/g, '').length;
        if (size !== 3 && size !== 4) continue;
        const one = completions(g.map((v, i) => ((m >> i) & 1 ? v : 0)), 2).length === 1;
        if (size === 3) expect(one).toBe(false);
        else if (one) four++;
      }
      expect(four).toBeGreaterThan(0);
    }
  });

  it('peeling never fills a wrong digit', () => {
    const rng = makeRng(6);
    for (let t = 0; t < 200; t++) {
      const g = all[Math.floor(rng() * all.length)];
      const keep = randomBits(16, rng);
      peelSudoku(g.map((v, i) => (keep[i] ? v : 0))).grid.forEach((v, i) => v && expect(v).toBe(g[i]));
    }
  });
});
