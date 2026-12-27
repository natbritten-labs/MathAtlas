'use client';

import { useMemo, useRef, useState } from 'react';
import { remaining, remainingSteady, type Dose } from '@/lib/diff-equations/one';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Grip, INK, Key, LabeledSlider, layout, Legend, OptionGroup, Row, Stage, Stats, ToggleButton, trace, type Axes } from '../shared/kit';

type Mode = 'coffee' | 'alcohol' | 'pill';
const CUP = 95;
const BED = 23;
const clock = (t: number) => {
  const minutes = Math.round(t * 60);
  return `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
};
const quarter = (t: number) => Math.round(t * 4) / 4;
/** What the body clears: a fixed share each hour, or a fixed amount. */
export function MedicineDemo() {
  const [mode, setMode] = useState<Mode>('coffee');
  const [cups, setCups] = useState<number[]>([8, 10.5, 15]);
  const [half, setHalf] = useState(5);
  const [drinks, setDrinks] = useState<number[]>([19, 20, 21, 22]);
  const [rate, setRate] = useState(17);
  const [every, setEvery] = useState(8);
  const [pillHalf, setPillHalf] = useState(6);
  const [forgot, setForgot] = useState(false);
  const held = useRef(-1);
  const pill = mode === 'pill';
  const times = mode === 'coffee' ? cups : drinks;
  const setTimes = mode === 'coffee' ? setCups : setDrinks;
  const unit = mode === 'coffee' ? 'mg' : mode === 'alcohol' ? 'mg/100 mL' : 'mg';
  const doses = useMemo((): Dose[] => {
    if (pill) return Array.from({ length: Math.ceil(96 / every) }, (_, i) => ({ at: i * every, mg: 100 })).filter((_, i) => !(forgot && i === Math.ceil(48 / every)));
    return times.map((at) => ({ at, mg: mode === 'coffee' ? CUP : 25 }));
  }, [pill, every, forgot, times, mode]);
  const level = useMemo(() => (t: number) => (mode === 'alcohol' ? remainingSteady(doses, rate, t) : remaining(doses, pill ? pillHalf : half, t)), [mode, doses, rate, pill, pillHalf, half]);
  const range: [number, number] = pill ? [0, 96] : mode === 'coffee' ? [6, 30] : [17, 41];
  const curve = useMemo(() => {
    const pts = trace(level, range[0], range[1], 700);
    // Doses are jumps: put both sides of each into the curve.
    for (const d of doses) pts.push([d.at - 1e-6, level(d.at - 1e-6)], [d.at, level(d.at)]);
    return [...pts].sort((a, b) => a[0] - b[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level, doses, range[0], range[1]]);
  const most = Math.max(...curve.map((p) => p[1]), 40);
  const step = [20, 25, 50, 100, 200, 500].find((s) => most / s <= 4.5) ?? 1000;
  const hours = pill ? [0, 24, 48, 72, 96] : mode === 'coffee' ? [6, 12, 18, 24, 30] : [17, 23, 29, 35, 41];
  const axes: Axes = { x: range, y: [0, Math.ceil((most * 1.05) / step) * step], xTicks: hours, xText: (v) => (pill ? `${v} h` : clock(v)), yTicks: [0, 1, 2, 3, 4, 5].map((k) => k * step), xName: pill ? 'hours since the first pill' : 'time of day', yName: mode === 'alcohol' ? 'alcohol in the blood, mg per 100 mL' : `${mode === 'coffee' ? 'caffeine' : 'medicine'} in the body, mg`, left: 40, bottom: 38 };
  // Steady state of a regular pill, by a geometric series.
  const share = 2 ** (-every / pillHalf);
  const [peak, dip] = [100 / (1 - share), (100 * share) / (1 - share)];
  const first = Math.min(...times);
  const bed = level(BED);
  const zero = mode === 'alcohol' ? (() => { let t = Math.max(...times); while (level(t) > 0 && t < 200) t += 0.05; return t; })() : 0;
  // What leaves the body in each stretch: hour by hour, or from one pill to the next.
  const wide = pill ? every : 1;
  const cleared = Array.from({ length: Math.floor((range[1] - range[0]) / wide) }, (_, i) => {
    const [a, b] = [range[0] + i * wide, range[0] + (i + 1) * wide];
    const taken = doses.filter((d) => d.at > a + 1e-6 && d.at <= b + 1e-6).reduce((s, d) => s + d.mg, 0);
    return [a, Math.max(0, level(a) + taken - level(b))] as const;
  });
  const tall = pill ? 120 : Math.max(20, 1.15 * Math.max(...cleared.map((q) => q[1])));
  const mark = pill ? 50 : tall > 60 ? 25 : 10;
  const put = (i: number, t: number) => setTimes(times.map((q, k) => (k === i ? clamp(quarter(t), range[0], range[1] - 1) : q)));
  return (
    <DemoFrame>
      <Stage
        label={pill ? 'Amount of medicine through four days' : `Level through the day after ${times.length} ${mode === 'coffee' ? 'cups' : 'drinks'}. Tap to add one, drag to move it.`}
        height={(w) => clamp(w * 0.55, 290, 420)}
        pointer={pill ? undefined : {
          start: (px, py, w, h) => {
            const p = layout(w, h, axes);
            const near = times.map((t, i) => [Math.abs(p.X(t) - px), i]).sort((a, b) => a[0] - b[0])[0];
            if (near && near[0] < 18) held.current = near[1];
            else if (times.length < 8) {
              held.current = times.length;
              setTimes([...times, clamp(quarter(p.atX(px)), range[0], range[1] - 1)]);
            } else held.current = -1;
            return {};
          },
          move: (px, _y, _s, w, h) => {
            if (held.current >= 0 && held.current < times.length) put(held.current, layout(w, h, axes).atX(px));
          },
        }}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, axes);
          if (!pill) c.upright(mode === 'coffee' ? BED : 32, INK.wall, [4, 4], 1.4);
          if (pill) {
            c.level(peak, INK.exact, [5, 5]);
            c.level(dip, INK.exact, [5, 5]);
          }
          for (const d of doses) c.upright(d.at, INK.startSoft, [], 2);
          c.curve(curve, INK.path, 2.8);
        }}
        overlay={pill ? undefined : (w, h) => {
          const p = layout(w, h, axes);
          return times.map((t, i) => <Grip key={i} x={p.X(t)} y={p.bottom} colour={INK.start} name={`${mode === 'coffee' ? 'Cup' : 'Drink'} ${i + 1}`} value={clock(t)} onMove={(x) => put(i, p.atX(x))} onNudge={(x) => put(i, t + 0.25 * x)} />);
        }}
      />
      <Stage
        label={pill ? 'Amount cleared between one pill and the next' : 'Amount cleared in each hour'}
        height={() => 150}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: range, y: [0, tall], xTicks: hours, xText: () => '', yTicks: Array.from({ length: 12 }, (_, i) => i * mark).filter((v) => v <= tall), yName: pill ? 'cleared from one pill to the next, mg' : `cleared in each hour, ${unit}`, left: 40, bottom: 14 });
          for (const [a, v] of cleared) c.bar(a + 0.12 * wide, a + 0.88 * wide, v, 'rgba(192, 132, 252, 0.7)');
          if (pill) c.level(100, INK.start, [6, 5]);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.path}>in the body</Key>
          <Key colour={INK.other}>cleared</Key>
          <Key colour={INK.start}>{pill ? 'pills of 100 mg' : mode === 'coffee' ? 'cups of coffee, 95 mg each' : 'drinks, each adding 25'}</Key>
          <Key colour={pill ? INK.exact : INK.wall} dashed>{pill ? 'where it settles, by the formula' : mode === 'coffee' ? '23:00' : '08:00'}</Key>
        </Legend>
        <OptionGroup aria-label="What is taken" options={[{ value: 'coffee', label: 'Coffee' }, { value: 'alcohol', label: 'Alcohol' }, { value: 'pill', label: 'A regular pill' }]} value={mode} onValueChange={setMode} />
        {!pill && (
          <Row>
            <ActionButton onClick={() => setTimes([...times, clamp(Math.max(range[0] + 1, ...times) + 1, range[0], range[1] - 1)])} disabled={times.length >= 8}>One more</ActionButton>
            <ActionButton onClick={() => setTimes(times.slice(0, -1))} disabled={times.length < 2}>One fewer</ActionButton>
          </Row>
        )}
        {mode === 'coffee' && <LabeledSlider label="Half-life in hours. People differ a great deal" value={half} min={1.5} max={9.5} step={0.1} displayValue={fmt(half, 1)} onValueChange={setHalf} />}
        {mode === 'alcohol' && <LabeledSlider label="Cleared in one hour, mg per 100 mL" value={rate} min={15} max={20} step={0.5} displayValue={fmt(rate, 1)} onValueChange={setRate} />}
        {pill && (
          <>
            <LabeledSlider label="Hours between pills" value={every} min={2} max={24} step={1} onValueChange={setEvery} />
            <LabeledSlider label="Half-life in hours" value={pillHalf} min={1} max={24} step={0.5} displayValue={fmt(pillHalf, 1)} onValueChange={setPillHalf} />
            <ToggleButton pressed={forgot} onPressedChange={setForgot}>Forget one pill</ToggleButton>
          </>
        )}
        <Stats>
          {pill ? (
            <>
              <DemoStat value={`${fmt(peak, 0)} mg`} label="highest, once settled" />
              <DemoStat value={`${fmt(dip, 0)} mg`} label="lowest, once settled" />
            </>
          ) : mode === 'coffee' ? (
            <>
              <DemoStat value={`${fmt(bed, 0)} mg`} label="left at 23:00" />
              <DemoStat value={`${fmt(bed / CUP, 2)}`} label="of a cup, still at work at 23:00" />
            </>
          ) : (
            <>
              <DemoStat value={`${fmt(Math.max(...curve.map((p) => p[1])), 0)} ${unit}`} label="highest level" />
              <DemoStat value={`${clock(zero)}${zero >= 48 ? ', two days on' : zero >= 24 ? ', next day' : ''}`} label="all cleared" />
            </>
          )}
        </Stats>
        <Callout>
          {pill
            ? every > 4 * pillHalf
              ? 'The pills are so far apart that each is nearly gone before the next. Nothing builds up, and most of the time there is little in the body.'
              : `Each pill adds 100 mg, and between pills a fixed share is lost. The level climbs, and the violet bars with it, until one interval removes exactly one pill. That happens between ${fmt(dip, 0)} and ${fmt(peak, 0)} mg, whatever was there at first.${forgot ? ' The gap left by the forgotten pill fades with the same half-life.' : ''}`
            : mode === 'coffee'
              ? `The body clears a fixed share each hour: much when there is much, as the violet bars show. So the curve bends. ${times.length} ${times.length === 1 ? 'cup leaves' : 'cups leave'} ${fmt(bed, 0)} mg at 23:00. Twice as much coffee would not take twice as long to clear, only one half-life of ${fmt(half, 1)} hours more.`
              : `The body clears a fixed amount each hour, because the enzymes work at full speed: the violet bars are all the same height until little is left. So the way down is a straight line, and each further drink adds ${fmt(25 / rate, 1)} hours. ${first >= 17 && zero > 32 ? 'At eight in the morning there is still some left.' : 'Coffee, sleep or a shower do not change the slope.'}`}
        </Callout>
        <DemoNote>A sketch with every dose taken up at once, not medical advice and no guide to when you may drive. Caffeine: half-life about 5 hours, range 1.5 to 9.5 (US National Academies). Alcohol: typically 15 to 20 mg per 100 mL and hour. How much one drink adds depends on the drink and the body.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
