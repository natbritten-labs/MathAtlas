import { coarseFates } from './islands';
import { dream, findRules, goodFor, level, newReservoir, recordSource, SOURCES, train, type SourceId } from './learning';
import { partsAt, precisionRun } from './pendulums';
import { guessError, lookalike } from './series';
import { GIANTS, measureBelt, newBelt, newSystem, orbitOf, stepBelt, stepSystem, systemEnergy } from './solar';
import { henonFate } from './open';
import { trips, writeScript } from './tangle';
import { horizon } from './weather';
import { makeRng } from '@/lib/mechanics/numerics';

/** Calculations long enough to be handed to a worker. Inputs and answers are plain data; each may answer several times as it goes. */
const TASKS = {
  /** One pendulum worked out by four kinds of arithmetic, against the most careful one. */
  *machines({ start, seconds }: { start: readonly number[]; seconds: number }) {
    const best = precisionRun(start, seconds, 'double', 1 / 400);
    const runs = [
      { name: 'half', path: precisionRun(start, seconds, 'half') },
      { name: 'single', path: precisionRun(start, seconds, 'single') },
      { name: 'double', path: precisionRun(start, seconds, 'double') },
    ];
    yield { best, runs: runs.map((r) => ({ ...r, parts: partsAt(best, r.path, 0.5) })) };
  },
  /** The kicked rotor's picture without a graphics card, coarse first. */
  *islands({ x, y, span, K, steps, side }: { x: number; y: number; span: number; K: number; steps: number; side: number }) {
    for (const n of [side / 4, side / 2, side]) yield { side: n, pixels: coarseFates({ x, y, span }, K, steps, n) };
  },
  /** A start for a list of whole numbers, and the trips it really makes. */
  *script({ wanted, e }: { wanted: readonly number[]; e: number }) {
    const s = writeScript(wanted, e);
    yield { ...s, trips: trips(s.v, e, 0.7, wanted.length) };
  },
  /** Asteroids under Jupiter, reported every so many years. */
  *belt({ count, from, to, weight, jupiterE, years, seed }: { count: number; from: number; to: number; weight: number; jupiterE: number; years: number; seed: number }) {
    const b = newBelt(count, from, to, makeRng(seed).uniform, { weight, jupiterE });
    const shot = () => ({ years: b.years, start: Array.from(b.start), a: Array.from(b.a), e: Array.from(b.e), top: Array.from(b.top), lost: Array.from(b.lost) });
    measureBelt(b);
    yield shot();
    while (b.years < years) {
      stepBelt(b, 100);
      yield shot();
    }
  },
  /** The giant planets with their masses multiplied, until something meets or the time is up. */
  *giants({ times, years, nudge }: { times: number; years: number; nudge: number }) {
    const make = (d: number) => newSystem(GIANTS.map((g, i) => ({ ...g, mass: g.mass * times, L: g.L + (i === 0 ? d : 0) })));
    const [s, twin] = [make(0), make(nudge)];
    const e0 = systemEnergy(s);
    const h = 0.25;
    const rows: { t: number; a: number[]; e: number[] }[] = [];
    let drift = 0;
    let gap: [number, number][] = [];
    const every = Math.max(1, Math.round(years / h / 400));
    let last = Date.now();
    for (let i = 0; i * h <= years; i++) {
      if (i % every === 0) {
        const o = GIANTS.map((_, k) => orbitOf(s.r, s.v, 3 * k));
        rows.push({ t: s.t, a: o.map((x) => x.a), e: o.map((x) => x.e) });
        if (!s.broken) drift = Math.max(drift, Math.abs(systemEnergy(s) / e0 - 1));
        if (!twin.broken && !s.broken) gap = [...gap, [s.t, Math.hypot(s.r[0] - twin.r[0], s.r[1] - twin.r[1], s.r[2] - twin.r[2])]];
        if (Date.now() - last > 150) {
          last = Date.now();
          yield { rows: rows.slice(), drift, gap, broken: s.broken, twin: twin.broken, at: s.t, twinAt: twin.t };
        }
      }
      if (s.broken) break;
      stepSystem(s, h);
      stepSystem(twin, h);
    }
    // Let the twin finish too, so that the two endings can be compared.
    while (!twin.broken && twin.t < years) stepSystem(twin, h);
    yield { rows, drift, gap, broken: s.broken, twin: twin.broken, at: s.t, twinAt: twin.t };
  },
  /** Days until Lorenz's 1996 weather goes wrong, for one start error after another. */
  *horizons({ errors, limit }: { errors: readonly number[]; limit: number }) {
    const out: [number, number][] = [];
    for (const e of errors) {
      out.push([e, horizon(e, limit, 8)]);
      yield out.slice();
    }
  },
  /** How well a series foretells itself, against look-alikes with the same spectrum. */
  *noise({ v, dim, fakes }: { v: readonly number[]; dim: number; fakes: number }) {
    const ahead = [1, 2, 3, 4, 6, 8];
    const real = ahead.map((a) => guessError(v, dim, a));
    const rng = makeRng(17);
    const others: number[][] = [];
    let sample: number[] | null = null;
    for (let i = 0; i < fakes; i++) {
      const f = lookalike(v, rng, 20);
      sample ??= Array.from(f.slice(0, 400));
      others.push(ahead.map((a) => guessError(f, dim, a)));
      yield { ahead, real, others: others.slice(), sample };
    }
  },
  /** Trains a reservoir on a recording, and lets it run on by itself from several moments. */
  *learn({ data, channels, rows, nodes, tests, steps, seed }: { data: Float64Array; channels: number; rows: number; nodes: number; tests: number; steps: number; seed: number }) {
    const all = level(data, channels).data;
    const r = newReservoir(channels, { nodes, echo: 0.6, input: 0.4, ridge: 1e-7 }, makeRng(seed));
    const miss = train(r, all.slice(0, rows * channels));
    const total = all.length / channels;
    const out: { at: number; guess: Float64Array; truth: Float64Array; good: number | null }[] = [];
    for (let k = 0; k < tests; k++) {
      const at = rows + Math.floor((k * (total - rows - steps)) / Math.max(1, tests - 1));
      const truth = all.slice(at * channels, (at + steps) * channels);
      const guess = dream(r, all.slice((at - 200) * channels, at * channels), steps);
      out.push({ at, guess, truth, good: goodFor(guess, truth, channels) });
    }
    yield { miss, tests: out };
  },
  /** The rules behind a noisy recording. */
  *rules({ id, noise, rows, cut }: { id: SourceId; noise: number; rows: number; cut: number }) {
    const s = SOURCES[id];
    const clean = recordSource(s, s.start, rows);
    const { spread } = level(clean, 3);
    const rng = makeRng(9);
    const heard = clean.map((v, i) => v + noise * spread[i % 3] * rng.gaussian());
    yield { heard, rules: findRules(heard, s.every, cut) };
  },
  /** What Hénon's map settles into, across a range of its dial. */
  *windows({ lo, hi, n }: { lo: number; hi: number; n: number }) {
    const out: number[] = [];
    for (let i = 0; i < n; i++) {
      const f = henonFate(lo + ((hi - lo) * (i + 0.5)) / n);
      out.push(f.kind === 'cycle' ? f.length : f.kind === 'wild' ? 0 : -1);
      if (i % 60 === 59) yield out.slice();
    }
    yield out;
  },
};
export type TaskName = keyof typeof TASKS;
export type Given<K extends TaskName> = Parameters<(typeof TASKS)[K]>[0];
type Answers<T> = T extends Generator<infer Y, unknown, unknown> ? Y : never;
export type Result<K extends TaskName> = Answers<ReturnType<(typeof TASKS)[K]>>;
export function perform<K extends TaskName>(kind: K, given: Given<K>): Generator<Result<K>, void, unknown> {
  return (TASKS[kind] as unknown as (g: Given<K>) => Generator<Result<K>, void, unknown>)(given);
}
