'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { flatUniverse, hubbleGyr, timeAt, timeline } from '@/lib/cosmology/universe';
import { Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, layout, Legend, Pair, Panel, sci, SMALL, Stage, trace, years, type Axes } from '../shared/kit';

const [A, B] = [-6, 2];
const SHARES: Axes = { x: [A, B], y: [0, 1], xTicks: [-6, -4, -2, 0, 2], xText: (v) => ['one millionth', '1/10,000', '1/100', 'today', '× 100'][(v + 6) / 2], yTicks: [0, 0.5, 1], yText: (v) => `${100 * v}%`, xName: 'size of the universe', yName: 'share of the energy', left: 42, right: 22 };
const DENSITY: Axes = { ...SHARES, y: [-6, 24], yTicks: [0, 10, 20], yText: (v) => (v ? `10^{${v}}` : '1'), yName: 'energy in a cubic metre, today’s total = 1' };
/** Light, matter and dark energy thin out at different rates, so each has its turn. */
export function WhoRulesDemo() {
  const [x, setX] = useState(-3.4);
  const [matter, setMatter] = useState(0.315);
  const u = useMemo(() => flatUniverse(matter), [matter]);
  const T = useMemo(() => timeline(u, 120)!, [u]);
  const parts = (v: number) => {
    const a = 10 ** v;
    return [u.radiation / a ** 4, u.matter / a ** 3, u.dark];
  };
  const share = (v: number) => {
    const p = parts(v);
    const s = p[0] + p[1] + p[2];
    return p.map((q) => q / s);
  };
  const now = share(x);
  const a = 10 ** x;
  const lead = now.indexOf(Math.max(...now));
  const age = timeAt(T, a) * hubbleGyr(u.h0) * 1e9;
  const equal = Math.log10(u.radiation / u.matter);
  const handover = Math.log10(Math.cbrt(u.matter / Math.max(1e-9, u.dark)));
  const kelvin = 2.7255 / a;
  const drag = (axes: Axes) => ({
    start: (px: number, _y: number, w: number, h: number) => (setX(clamp(layout(w, h, axes).atX(px), A, B)), true as const),
    move: (px: number, _y: number, _s: true, w: number, h: number) => setX(clamp(layout(w, h, axes).atX(px), A, B)),
  });
  const law = ['as the square root of time', 'as time to the power 2/3', 'at a rate that hardly changes, doubling again and again'][lead];
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Who makes up the universe">
          <Stage<true>
            label="Shares of light, matter and dark energy as the universe grows"
            height={(w) => clamp(w * 0.72, 260, 340)}
            pointer={drag(SHARES)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, SHARES);
              const s = trace((v) => v, A, B, 200).map(([v]) => [v, ...share(v)] as const);
              const l: [number, number][] = s.map((q) => [q[0], q[1]]);
              const m: [number, number][] = s.map((q) => [q[0], q[1] + q[2]]);
              c.fill(l, 'rgba(253, 224, 71, 0.7)');
              c.fill(m, 'rgba(167, 139, 250, 0.7)', l);
              c.fill(s.map((q) => [q[0], 1]), 'rgba(232, 121, 249, 0.6)', m);
              c.upright(x, INK.here, [], 2);
              c.upright(0, INK.here);
            }}
          />
        </Panel>
        <Panel title="How each thins out">
          <Stage<true>
            label="Densities of light, matter and dark energy as the universe grows"
            height={(w) => clamp(w * 0.72, 260, 340)}
            pointer={drag(DENSITY)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, DENSITY);
              [INK.light, INK.dark, INK.energy].forEach((colour, k) => c.curve(trace((v) => Math.log10(Math.max(1e-30, parts(v)[k])), A, B, 60), colour, k === lead ? 3.4 : 1.8));
              c.upright(x, INK.here, [], 2);
              label(ctx, 'steepest: light', c.X(-4.6), c.Y(20.2), INK.light, 'left', SMALL);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.light}>light and neutrinos</Key>
          <Key colour={INK.dark}>matter, dark and ordinary</Key>
          <Key colour={INK.energy}>dark energy, if constant</Key>
        </Legend>
        <LabeledSlider label="Size of the universe" value={x} min={A} max={B} step={0.02} displayValue={x > 0.01 ? `${fmt(a, 1)} times today’s` : x > -0.01 ? 'today' : a > 0.05 ? `${fmt(100 * a, 0)}% of today’s` : `1/${Number((1 / a).toPrecision(2)).toLocaleString('en-GB')} of today’s`} onValueChange={setX} />
        <LabeledSlider label="Matter today (dark energy makes up the rest)" value={matter} min={0.05} max={0.95} step={0.005} displayValue={`${fmt(100 * matter, 1)}%`} onValueChange={setMatter} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setX(clamp(equal, A, B))}>Light and matter equal</ActionButton>
          <ActionButton onClick={() => setX(-3.04)}>Fog clears</ActionButton>
          <ActionButton onClick={() => setX(clamp(handover, A, B))}>Matter and dark energy equal</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={years(age)} label="after the Big Bang" />
          <DemoStat value={kelvin > 9999 ? `${Number(kelvin.toPrecision(2)).toLocaleString('en-GB')} K` : `${sci(kelvin, 1)} K`} label="temperature of the light" />
          <DemoStat value={`${fmt(100 * now[0], 0)} / ${fmt(100 * now[1], 0)} / ${fmt(100 * now[2], 0)}%`} label="light / matter / dark energy" />
        </div>
        <Callout>
          {now[lead] < 0.55 ? <>A change of rule: two contents are nearly level here.</> : <>{['Light', 'Matter', 'Dark energy'][lead]} rules, and distances grow {law}.</>}{' '}
          {lead === 0 ? 'Every photon is stretched as space grows, so light loses energy on top of being spread out. That is why it led first and fell behind.' : lead === 1 ? 'Matter only gets spread out. In this era its ripples can grow, and it is when galaxies form.' : 'It does not thin out at all, so sooner or later it wins.'}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
