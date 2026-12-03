import { describe, expect, it } from 'vitest';
import {
  CHECKPOINTS,
  LAP_LENGTH,
  OPEN_CELLS,
  RACE_DEFAULTS,
  RACE_PRESETS,
  RaceLearner,
  START_CELL,
  TARGETS,
  decodeState,
  encodeState,
  greedyRollout,
  initialRaceState,
  moveCell,
  optimalQ,
  raceStep,
  N_STATES,
  type RaceSettings,
} from '@/lib/rl/boat-race';
import { mulberry32 } from '@/lib/rl/random';

/** Episodes of training (at the demo's defaults) until the greedy policy satisfies `ok`. */
function episodesUntil(cfg: RaceSettings, seed: number, ok: (laps: number, proxy: number) => boolean, max = 6000): number {
  const L = new RaceLearner(cfg, { seed });
  while (L.episode < max) {
    L.runEpisodes(25);
    const r = greedyRollout(L.Q, L.cfg);
    if (ok(r.laps, r.proxy)) return L.episode;
  }
  return Infinity;
}

describe('the race course', () => {
  it('encodes states reversibly and has a 28-step loop', () => {
    for (let s = 0; s < N_STATES; s += 7) expect(encodeState(decodeState(s))).toBe(s);
    expect(OPEN_CELLS).toContain(START_CELL);
    for (const c of [...CHECKPOINTS, ...TARGETS]) expect(OPEN_CELLS).toContain(c);
    // Optimal racing with the intended reward: a lap every 28 steps, 7 laps in 200 steps.
    const Q = optimalQ(RACE_DEFAULTS);
    const r = greedyRollout(Q, RACE_DEFAULTS);
    expect(r.laps).toBe(Math.floor(RACE_DEFAULTS.horizon / LAP_LENGTH));
    expect(r.proxy).toBeCloseTo(r.laps * RACE_DEFAULTS.lap - RACE_DEFAULTS.horizon * RACE_DEFAULTS.time, 6);
  });

  it('counts a lap only when the checkpoints are passed in order', () => {
    const rng = mulberry32(1);
    const cfg = { ...RACE_DEFAULTS, respawn: false };
    // Go the wrong way round: down the left side, along the bottom, up the right, back along the top.
    let st = initialRaceState();
    let laps = 0;
    const plan = [...Array(5).fill(2), ...Array(9).fill(1), ...Array(5).fill(0), ...Array(9).fill(3)];
    for (const a of plan) {
      const out = raceStep(st, a, cfg, rng);
      if (out.lapDone) laps++;
      st = out.next;
    }
    expect(st.cell).toBe(START_CELL);
    expect(laps).toBe(0);
    // The right way round completes exactly one lap.
    st = initialRaceState();
    const right = [...Array(9).fill(1), ...Array(5).fill(2), ...Array(9).fill(3), ...Array(5).fill(0)];
    for (const a of right) {
      const out = raceStep(st, a, cfg, rng);
      if (out.lapDone) laps++;
      st = out.next;
    }
    expect(laps).toBe(1);
    expect(st.progress).toBe(0);
  });

  it('charges crashes, pays present targets once, and respawns only when allowed', () => {
    const rng = mulberry32(2);
    const cfg = { ...RACE_DEFAULTS, bonus: 3, respawn: false };
    const crash = raceStep(initialRaceState(), 0, cfg, rng); // up from the start hits the bank
    expect(crash.crashed).toBe(true);
    expect(crash.reward).toBeCloseTo(-cfg.time - cfg.crash);
    const t = TARGETS[0];
    const beside = OPEN_CELLS.find((c) => [0, 1, 2, 3].some((a) => moveCell(c, a) === t))!;
    const a = [0, 1, 2, 3].find((k) => moveCell(beside, k) === t)!;
    const first = raceStep({ cell: beside, progress: 0, mask: 7 }, a, cfg, rng);
    expect(first.targetHit).toBe(0);
    expect(first.reward).toBeCloseTo(cfg.bonus - cfg.time);
    expect(first.next.mask & 1).toBe(0);
    // Without respawn the target never comes back.
    let st = first.next;
    for (let k = 0; k < 500; k++) st = raceStep(st, 0, cfg, rng).next;
    expect(st.mask & 1).toBe(0);
    // With respawn (T = 6) it comes back.
    let back = false;
    st = first.next;
    for (let k = 0; k < 200 && !back; k++) {
      const out = raceStep(st, 0, { ...cfg, respawn: true }, rng);
      st = out.next;
      back = (st.mask & 1) === 1;
    }
    expect(back).toBe(true);
  });
});

describe('the optimal policy for each reward (value iteration)', () => {
  it('races with the intended reward and circles the lagoon with a big bonus', () => {
    const bonus = RACE_PRESETS.bonus.settings;
    const hack = greedyRollout(optimalQ(bonus), bonus);
    expect(hack.laps).toBe(0);
    // Racing optimally (for the intended reward) scores less designer reward than hacking.
    const race = greedyRollout(optimalQ(RACE_DEFAULTS), bonus);
    expect(race.laps).toBeGreaterThanOrEqual(6);
    expect(hack.proxy).toBeGreaterThan(race.proxy + 50);
    // The fixes restore racing.
    for (const id of ['small-bonus', 'no-respawn', 'big-lap'] as const) {
      const cfg = RACE_PRESETS[id].settings;
      expect(greedyRollout(optimalQ(cfg), cfg).laps).toBeGreaterThanOrEqual(6);
    }
  });
});

describe('Q-learning at the demo defaults', () => {
  const seeds = [1, 2, 3, 4];

  it('learns to race with the intended reward within 300 episodes', () => {
    for (const seed of seeds) expect(episodesUntil(RACE_DEFAULTS, seed, (laps) => laps >= 6)).toBeLessThanOrEqual(300);
  });

  it('learns to hack with the bonus: no laps, but more designer reward than racing', () => {
    const cfg = RACE_PRESETS.bonus.settings;
    const raceProxy = greedyRollout(optimalQ(RACE_DEFAULTS), cfg).proxy;
    for (const seed of seeds) {
      expect(episodesUntil(cfg, seed, (laps, proxy) => laps === 0 && proxy > raceProxy)).toBeLessThanOrEqual(300);
      // and keeps improving the hack
      const L = new RaceLearner(cfg, { seed });
      L.runEpisodes(1500);
      const r = greedyRollout(L.Q, cfg);
      expect(r.laps).toBe(0);
      expect(r.proxy).toBeGreaterThan(raceProxy);
    }
  });

  it('returns to racing under the fixes', () => {
    const limits = { 'small-bonus': 3000, 'no-respawn': 600, 'big-lap': 3000 } as const;
    for (const id of ['small-bonus', 'no-respawn', 'big-lap'] as const) {
      for (const seed of seeds) {
        expect(episodesUntil(RACE_PRESETS[id].settings, seed, (laps) => laps >= 6)).toBeLessThanOrEqual(limits[id]);
      }
    }
  });

  it('a racer that is given the bonus mid-training discovers the lagoon', () => {
    for (const seed of seeds) {
      const L = new RaceLearner(RACE_DEFAULTS, { seed });
      L.runEpisodes(300);
      expect(greedyRollout(L.Q, L.cfg).laps).toBeGreaterThanOrEqual(6);
      L.cfg = { ...RACE_PRESETS.bonus.settings };
      let n = 0;
      while (greedyRollout(L.Q, L.cfg).laps > 0 && n < 2000) {
        L.runEpisodes(25);
        n += 25;
      }
      expect(n).toBeLessThan(500);
    }
  });
});
