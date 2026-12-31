import { describe, expect, it, vi } from 'vitest';
import { depthIn, planFor, waters } from '@/components/Macroeconomics/Room/garden';
import { createPanel } from '@/components/Macroeconomics/Room/panel';
import { School } from '@/components/Macroeconomics/Room/school';
import * as DATA from '@/lib/macroeconomics/data/labour';
import { steadyState, twoStateRate } from '@/lib/macroeconomics/labour';
import {
  CROSSINGS, gated, monthOf, MONTHS, PER_FISH, publishedRate, ratesAt, record, seeded, settledRate, Shoal, type Counts,
} from '@/lib/macroeconomics/ponds';

const months = record();
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const RAW = [DATA.FLOW_EU, DATA.FLOW_EN, DATA.FLOW_UE, DATA.FLOW_UN, DATA.FLOW_NE, DATA.FLOW_NU];
/** Flow series start a month after the stocks */
const rawFlow = (k: number, m: number) => RAW[k].values[m - 1];
const ROOM = Math.max(...months.map((x) => x.fish[0] + x.fish[1] + x.fish[2]));

describe('the ponds against the published stocks', () => {
  it('holds the stocks to within half a fish in every month', () => {
    for (let m = 0; m < MONTHS; m++) {
      const [e, u, p] = [DATA.EMPLOYED_M.values[m], DATA.UNEMPLOYED_M.values[m], DATA.POPULATION_16_M.values[m]];
      if (e === null || u === null || p === null) { expect(m).toBe(monthOf(2025, 10)); expect(months[m].collected).toBe(false); continue; }
      [e, u, p - e - u].forEach((x, i) => expect(Math.abs(months[m].fish[i] * PER_FISH - x)).toBeLessThanOrEqual(PER_FISH / 2));
    }
  });
  it('has the numbers that the captions quote', () => {
    const at = (y: number, m: number) => months[monthOf(y, m)];
    expect(at(2019, 1).fish).toEqual([626, 26, 381]);
    expect(at(2020, 4).fish).toEqual([533, 92, 415]);
    expect(at(2020, 3).fish[1]).toBe(29);
    expect(at(2009, 10).fish[1]).toBe(61);
    // The small pond in 2019: 23 to 26 fish
    const small = Array.from({ length: 12 }, (_, i) => at(2019, i + 1).fish[1]);
    expect([Math.min(...small), Math.max(...small)]).toEqual([23, 26]);
    // About half of it leaves in an average month of 2019
    const out = Array.from({ length: 12 }, (_, i) => { const m = monthOf(2019, i + 1); return (rawFlow(2, m)! + rawFlow(3, m)!) / DATA.UNEMPLOYED_M.values[m - 1]!; });
    expect(mean(out)).toBeGreaterThan(0.48);
    expect(mean(out)).toBeLessThan(0.56);
    // Finding a job: about 28 in 100 in 2007 and 17 in 100 in 2009
    const finding = (y: number) => mean(Array.from({ length: 12 }, (_, i) => { const m = monthOf(y, i + 1); return rawFlow(2, m)! / DATA.UNEMPLOYED_M.values[m - 1]!; }));
    expect(Math.round(100 * finding(2007))).toBe(28);
    expect(Math.round(100 * finding(2009))).toBe(17);
    // April 2020: more than 17 million from work to unemployment, and no other month is anywhere near
    const lost = DATA.FLOW_EU.values.map((x, i) => [x ?? 0, i + 1]).sort((a, b) => b[0] - a[0]);
    expect(lost[0]).toEqual([17455, monthOf(2020, 4)]);
    expect(lost[1][0]).toBeLessThan(5000);
    // By December 2020 the pond had lost more than half of its fish
    expect(at(2020, 12).fish[1]).toBeLessThan(92 / 2);
  });
  it('gives the published rate, from the small and the great pond together', () => {
    for (let m = 0; m < MONTHS; m++) {
      const rate = publishedRate(m);
      if (rate === null) continue;
      const [e, u] = months[m].people;
      expect(Math.abs((100 * u) / (e + u) - rate)).toBeLessThan(0.0501);
      const [fe, fu] = months[m].fish;
      expect(Math.abs((100 * fu) / (fe + fu) - rate)).toBeLessThan(0.16);
    }
  });
});

describe('the crossings against the published flows', () => {
  it('leads exactly from one month to the next', () => {
    for (let m = 1; m < MONTHS; m++) {
      const fish = [...months[m - 1].fish];
      fish[2] += months[m].joined;
      months[m].crossings.forEach((n, k) => { expect(n).toBeGreaterThanOrEqual(0); fish[CROSSINGS[k][0]] -= n; fish[CROSSINGS[k][1]] += n; });
      expect(fish).toEqual(months[m].fish);
    }
  });
  it('stays close to the published flows, month by month and in the long run', () => {
    CROSSINGS.forEach((_, k) => {
      const off: number[] = [];
      let drawn = 0;
      let published = 0;
      for (let m = 1; m < MONTHS; m++) {
        const raw = rawFlow(k, m);
        if (raw === null) continue;
        off.push(Math.abs(months[m].crossings[k] - raw / PER_FISH));
        drawn += months[m].crossings[k];
        published += raw / PER_FISH;
      }
      expect(mean(off)).toBeLessThan(0.7);
      expect(Math.abs(drawn / published - 1)).toBeLessThan(0.012);
    });
    // April 2020, from work to unemployment: 17.455 million people
    expect(Math.abs(months[monthOf(2020, 4)].crossings[0] - 17455 / PER_FISH)).toBeLessThanOrEqual(1);
  });
});

describe('the shoal', () => {
  it('follows the record without losing or making a fish', () => {
    const shoal = new Shoal(months[0].fish, ROOM, 7);
    for (let m = 1; m < MONTHS; m++) {
      const before = [...shoal.home];
      const swims = shoal.month(m);
      expect(shoal.counts()).toEqual(months[m].fish);
      expect(new Set(swims.map((s) => s.fish)).size).toBe(swims.length);
      swims.forEach((s) => { expect(before[s.fish]).toBe(s.from); before[s.fish] = s.to; expect(s.when >= 0 && s.when <= 1).toBe(true); });
      expect(before).toEqual([...shoal.home]);
      CROSSINGS.forEach(([a, b], k) => expect(swims.filter((s) => s.from === a && s.to === b).length).toBe(months[m].crossings[k]));
      // Fish come and go only as the population changes, and only in the third pond
      const [came, went] = [swims.filter((s) => s.from === -1), swims.filter((s) => s.to === -1)];
      expect(came.length - went.length).toBe(months[m].joined);
      expect(Math.min(came.length, went.length)).toBe(0);
      expect([...came.map((s) => s.to), ...went.map((s) => s.from)].every((p) => p === 2)).toBe(true);
    }
  });
  it('keeps the counts when only a share of the swaps is drawn, and when it goes straight to a date', () => {
    const shoal = new Shoal(months[200].fish, ROOM, 3);
    let drawn = 0;
    let all = 0;
    for (let m = 201; m < 260; m++) { drawn += shoal.month(m, 0.3).length; all += months[m].crossings.reduce((a, b) => a + b, 0); expect(shoal.counts()).toEqual(months[m].fish); }
    expect(drawn).toBeLessThan(all * 0.5);
    for (const m of [0, MONTHS - 1, monthOf(2020, 4), 5]) {
      const now = shoal.counts();
      const swims = shoal.towards(months[m].fish);
      expect(shoal.counts()).toEqual(months[m].fish);
      // No more swims than the counts require, when fish come and go in the third pond only
      const off = months[m].fish.map((n, i) => n - now[i]);
      expect(swims.length).toBeLessThanOrEqual(Math.abs(off[0]) + Math.abs(off[1]) + Math.abs(off[0] + off[1] + off[2]));
    }
  });
  it('lets one fish be chosen, without changing how many cross', () => {
    const m = monthOf(2019, 6);
    const shoal = new Shoal(months[m - 1].fish, ROOM, 5);
    const swims = shoal.month(m, 1, { fish: 0, to: 1 });
    expect(swims.find((s) => s.fish === 0)).toMatchObject({ from: 0, to: 1 });
    expect(shoal.counts()).toEqual(months[m].fish);
    shoal.month(m + 1, 1, { fish: 0, to: null });
    expect(shoal.home[0]).toBe(1);
    shoal.month(m + 2, 1, { fish: 0, to: 0 });
    expect(shoal.home[0]).toBe(0);
    expect(shoal.counts()).toEqual(months[m + 2].fish);
  });
  it('picks every fish of a pond with the same chance', () => {
    const goes = new Array(30).fill(0);
    const from: Counts = [600, 30, 400];
    const p = { EU: 0, EN: 0, UE: 0.3, UN: 0, NE: 0, NU: 0 };
    const tries = 4000;
    for (let i = 0; i < tries; i++) new Shoal(from, 1030, i).chain(p).forEach((s) => { goes[s.fish - 600]++; });
    // 9 of 30 fish cross each time
    goes.forEach((g) => expect(Math.abs(g / tries - 0.3)).toBeLessThan(0.035));
  });
});

describe('where the ponds settle', () => {
  it('agrees with a chain in which every fish decides for itself, month after month', () => {
    const actual = ratesAt(monthOf(2019, 12));
    for (const chance of [actual.UE, 0.4 * actual.UE]) {
      const p = gated(actual, chance);
      const random = seeded(11);
      const state = new Int8Array(4000);
      const out = [[p.EU, p.EN], [p.UE, p.UN], [p.NE, p.NU]];
      const goes = [[1, 2], [0, 2], [0, 1]];
      const total = [0, 0, 0];
      for (let t = 0; t < 900; t++) {
        for (let i = 0; i < state.length; i++) {
          const s = state[i];
          const x = random();
          if (x < out[s][0]) state[i] = goes[s][0]; else if (x < out[s][0] + out[s][1]) state[i] = goes[s][1];
          if (t >= 200) total[state[i]]++;
        }
      }
      expect(Math.abs((100 * total[1]) / (total[0] + total[1]) - settledRate(p))).toBeLessThan(0.12);
    }
  });
  it('is where the drawn fish end up', () => {
    const m = monthOf(2019, 12);
    const p = gated(ratesAt(m), 0.11);
    const shoal = new Shoal(months[m].fish, ROOM, 2);
    const all = months[m].fish.reduce((a, b) => a + b, 0);
    for (let i = 0; i < 600; i++) shoal.chain(p);
    const goal = steadyState(p);
    shoal.counts().forEach((n, i) => expect(Math.abs(n - all * [goal.E, goal.U, goal.N][i])).toBeLessThanOrEqual(1.5));
    expect(settledRate(p)).toBeGreaterThan(settledRate(ratesAt(m)) + 1.5);
  });
  it('becomes s / (s + f) when nobody uses the third pond', () => {
    const p = { EU: 0.012, EN: 0, UE: 0.27, UN: 0, NE: 0, NU: 0 };
    // The formula for three ponds needs a way out of the third
    expect(settledRate({ ...p, NE: 1e-6, NU: 1e-9 })).toBeCloseTo(twoStateRate(0.012, 0.27), 2);
    // With nobody finding work directly, everyone who works comes through the third pond
    const shut = gated(ratesAt(monthOf(2019, 12)), 0);
    expect(shut.UE).toBe(0);
    expect(settledRate(shut)).toBeGreaterThan(settledRate(ratesAt(monthOf(2019, 12))));
  });
});

describe.each([['wide', false], ['upright', true]] as const)('the swimming fish in the %s garden', (_, tall) => {
  it('stay in the water, and are in the ponds that the record says', () => {
    const plan = planFor(tall);
    const all = waters(plan);
    const start = monthOf(2019, 11);
    const shoal = new Shoal(months[start].fish, ROOM, 4);
    const school = new School(plan, shoal.home);
    const dt = 1 / 30;
    const watch = () => {
      let worst = -1;
      school.pond.forEach((p, i) => { if (p >= 0) worst = Math.max(worst, depthIn(all, school.x[i], school.y[i])); });
      return worst;
    };
    expect(watch()).toBeLessThan(0);
    // A month every four seconds, with orders a month ahead, as in the picture: November 2019 to July 2020
    school.send(shoal.month(start + 1), 0, 4);
    for (let m = start + 1; m < start + 9; m++) {
      school.send(shoal.month(m + 1), 4, 4);
      for (let t = 0; t < 4; t += dt) { school.step(dt); if (t % 0.5 < dt) expect(watch()).toBeLessThan(0.004); }
      // At the end of the month a few fish may still be on their way
      const late = school.counts().map((n, i) => Math.abs(n - months[m].fish[i]));
      expect(Math.max(...late)).toBeLessThanOrEqual(m === monthOf(2020, 4) ? 9 : 5);
    }
    // Then straight to 1990 and 2026: every fish arrives, and nobody is lost
    for (const m of [0, MONTHS - 1]) {
      shoal.towards(months[m].fish);
      school.gather(shoal.home, 1, 1.1);
      for (let t = 0; t < 16; t += dt) school.step(dt);
      expect(watch()).toBeLessThan(0.004);
      expect(school.counts()).toEqual(months[m].fish);
      expect([...school.pond]).toEqual([...shoal.home]);
    }
  });
  it('fill the small pond in time when the opening hurries from 2007 to 2009', () => {
    const [from, to] = [monthOf(2007, 12), monthOf(2009, 10)];
    const shoal = new Shoal(months[from].fish, ROOM, 4);
    const school = new School(planFor(tall), shoal.home);
    const pace = 0.3;
    for (let m = from + 1; m <= to; m++) {
      school.send(shoal.month(m, pace / 2), 0, pace, 0.9);
      for (let t = 0; t < pace; t += 1 / 60) school.step(1 / 60);
    }
    for (let t = 0; t < 1.5; t += 1 / 60) school.step(1 / 60);
    expect(Math.abs(school.counts()[1] - months[to].fish[1])).toBeLessThanOrEqual(5);
  });
});

describe.each([['wide', false], ['upright', true]] as const)('the gate on the %s screen', (_, tall) => {
  const set = () => {
    const events = { pick: vi.fn(), gate: vi.fn() };
    const place = document.createElement('div');
    const panel = createPanel(place, tall, events);
    const slider = place.querySelector<HTMLInputElement>('input[type=range]')!;
    const knob = place.querySelector<HTMLElement>('[data-part=handle]')!;
    const at = () => Number(/\+ ([\d.]+) \*/.exec(knob.style.left)![1]);
    return { events, panel, slider, at, back: place.querySelector('button')!, words: () => slider.parentElement!.previousElementSibling!.textContent };
  };
  const actual = (y: number, m: number) => 100 * ratesAt(monthOf(y, m)).UE;

  it('stands at the actual rate of every month, within the ends of its line', () => {
    const { panel, slider, at, words } = set();
    for (let m = 0; m < MONTHS; m++) {
      const rate = 100 * ratesAt(m).UE;
      panel.chance(rate, null);
      expect(rate).toBeGreaterThan(Number(slider.min));
      expect(rate).toBeLessThan(Number(slider.max));
      expect(slider.value).toBe(rate.toFixed(0));
      expect(at()).toBeCloseTo((rate - Number(slider.min)) / (Number(slider.max) - Number(slider.min)), 3);
      expect(words()).toContain(`${rate.toFixed(0)} in 100`);
    }
    panel.chance(actual(2019, 6), null);
    const before = at();
    panel.chance(actual(2009, 11), null);
    expect(before - at()).toBeGreaterThan(0.2);
  });
  it('stays where the reader puts it, and goes back when asked', () => {
    const { events, panel, slider, at, back } = set();
    panel.chance(actual(2019, 6), null);
    expect(back.style.visibility).toBe('hidden');
    slider.value = '10';
    slider.dispatchEvent(new Event('input'));
    expect(events.gate).toHaveBeenLastCalledWith(10);
    panel.chance(actual(2019, 6), 10);
    const put = at();
    panel.chance(actual(2009, 11), 10);
    expect(at()).toBe(put);
    expect(slider.value).toBe('10');
    expect(back.style.visibility).not.toBe('hidden');
    back.click();
    expect(events.gate).toHaveBeenLastCalledWith(null);
    panel.chance(actual(2009, 11), null);
    expect(slider.value).toBe(actual(2009, 11).toFixed(0));
  });
});
