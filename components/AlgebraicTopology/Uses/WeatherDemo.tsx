'use client';

import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { makeSurface } from '@/lib/algebraic-topology/surface';
import { readAt, sameLine, twins, type Weather } from '@/lib/algebraic-topology/weather';
import { direction, random, unit } from '@/lib/polytopes/vec';
import { Callout, fmt, INK, Key, LabeledSlider, Legend, Scene3, type Shape3 } from '../shared/kit';
import { blendHex, meet, skin, tube } from '../shared/draw';

const BALL = (() => {
  const s = makeSurface('sphere', 0.13);
  const points = s.points.map((p) => unit(p));
  return { ...s, points, normals: points };
})();
const make = (seed: number): [Weather, Weather] => {
  const rnd = random(seed);
  const one = (): Weather => ({ waves: Array.from({ length: 4 }, () => ({ at: direction(3, rnd), k: 1.2 + 2.2 * rnd(), size: 0.35 + 0.5 * rnd(), phase: 6.28 * rnd() })), marks: [] });
  return [one(), one()];
};
const ramp = (stops: string[], t: number): string => {
  const x = Math.max(0, Math.min(0.9999, t)) * (stops.length - 1);
  return blendHex(stops[Math.floor(x)], stops[Math.floor(x) + 1], x % 1);
};
const HEAT = ['#1e40af', '#0e7490', '#4d7c0f', '#ca8a04', '#b91c1c'];
const PRESS = ['#3b0764', '#5b21b6', '#6366f1', '#a5b4fc', '#e0e7ff'];
const degrees = (v: number) => 12 + 14 * v;
const hecto = (v: number) => 1013 + 18 * v;
/** Paint temperature and pressure on a globe. Somewhere two opposite places have both the same. */
export function WeatherDemo() {
  const [seed, setSeed] = useState(4);
  const [[heat, press], setBoth] = useState(() => make(4));
  const [show, setShow] = useState<'heat' | 'press'>('heat');
  const [mode, setMode] = useState<'turn' | 'up' | 'down'>('turn');
  const [width, setWidth] = useState(0.35);
  const [spin, setSpin] = useState(false);
  const field = show === 'heat' ? heat : press;
  const latest = useRef<[Weather, Weather]>([heat, press]);
  latest.current = [heat, press];
  const slowHeat = useDeferredValue(heat);
  const slowPress = useDeferredValue(press);
  const pairs = useMemo(() => twins(BALL, slowHeat, slowPress), [slowHeat, slowPress]);
  const lines = useMemo(() => [sameLine(BALL, slowHeat), sameLine(BALL, slowPress)], [slowHeat, slowPress]);
  const shape = useMemo((): Shape3 => {
    const v = BALL.points.map((p) => readAt(field, p));
    const [lo, hi] = [Math.min(...v), Math.max(...v)];
    const stops = show === 'heat' ? HEAT : PRESS;
    const up = (p: readonly number[]) => p.map((x) => 1.008 * x);
    return {
      faces: skin(BALL, INK.space, { corner: v.map((x) => ramp(stops, (x - lo) / (hi - lo || 1))) }),
      rods: [...lines[0].flatMap(([a, b]) => tube([up(a), up(b)], INK.loop, 0.011)), ...lines[1].flatMap(([a, b]) => tube([up(a), up(b)], INK.hollow, 0.011))],
      balls: pairs.flatMap((p, i) => [1, -1].map((s) => ({ at: p.map((x) => 1.01 * s * x), colour: i ? '#cbd5e1' : INK.law, r: i ? 0.04 : 0.06 }))),
      labels: pairs.slice(0, 1).flatMap((p) => [1, -1].map((s) => ({ at: p.map((x) => 1.2 * s * x), text: `${fmt(degrees(readAt(slowHeat, p)), 1)}°, ${Math.round(hecto(readAt(slowPress, p)))} hPa`, colour: INK.law }))),
    };
  }, [field, show, lines, pairs, slowHeat, slowPress]);
  const dab = (at: number[]) => {
    const size = (mode === 'up' ? 1 : -1) * 0.16;
    const add = (w: Weather): Weather => {
      const last = w.marks[w.marks.length - 1];
      // Dabs on nearly the same place add up in one mark, so that long strokes stay light to compute.
      if (last && last.width === width && Math.hypot(...last.at.map((v, i) => v - at[i])) < width * 0.25) return { ...w, marks: [...w.marks.slice(0, -1), { ...last, size: Math.max(-5, Math.min(5, last.size + size)) }] };
      return { ...w, marks: [...w.marks, { at, size, width }].slice(-60) };
    };
    const [a, b] = latest.current;
    const next: [Weather, Weather] = show === 'heat' ? [add(a), b] : [a, add(b)];
    latest.current = next;
    setBoth(next);
  };
  const first = pairs[0];
  return (
    <DemoFrame>
      <Scene3 shape={shape} reach={1.42} spin={spin} label="A globe painted by temperature or pressure" height={(w) => Math.min(520, Math.max(330, w * 0.64))}
        grab={mode === 'turn' ? undefined : (hit, eye) => {
          const at = (x: number, y: number) => {
            const m = meet(eye, BALL, x, y);
            if (m) dab(unit(m.at));
          };
          const [px, py] = eye.project(hit.at);
          at(px, py);
          return { move: at };
        }} />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Colours show" value={show} onValueChange={setShow} options={[{ value: 'heat', label: 'Temperature' }, { value: 'press', label: 'Pressure' }]} />
          <OptionGroup aria-label="Dragging on the globe" value={mode} onValueChange={setMode} options={[{ value: 'turn', label: 'Turn' }, { value: 'up', label: show === 'heat' ? 'Paint warm' : 'Paint high' }, { value: 'down', label: show === 'heat' ? 'Paint cold' : 'Paint low' }]} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => { setSeed(seed + 1); setBoth(make(seed + 1)); }}>Another day</ActionButton>
          <ActionButton onClick={() => dab(direction(3, Math.random))} disabled={mode === 'turn'}>A dab somewhere</ActionButton>
          <ActionButton onClick={() => setSpin(!spin)}>{spin ? 'Stop turning' : 'Keep turning'}</ActionButton>
        </div>
        <LabeledSlider label="Width of the brush" value={width} min={0.15} max={0.7} step={0.05} onValueChange={setWidth} />
        <Legend>
          <Key colour={INK.loop}>as warm as the place opposite</Key>
          <Key colour={INK.hollow}>the same pressure as the place opposite</Key>
          <Key colour={INK.law} dot>both</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pairs.length} label={pairs.length === 1 ? 'pair of opposite places with both the same' : 'pairs of opposite places with both the same'} />
          <DemoStat value={first ? `${fmt(degrees(readAt(slowHeat, first)), 2)}°` : '–'} label="temperature at both ends of the bright pair" tone="amber" />
          <DemoStat value={first ? `${fmt(hecto(readAt(slowPress, first)), 1)}` : '–'} label="pressure there, in hPa" tone="cyan" />
        </div>
        <Callout>
          {pairs.length ? `Paint as wildly as you like: there is always such a pair.${pairs.length % 2 ? ` Now there ${pairs.length === 1 ? 'is just one' : `are ${pairs.length}`}, and the number is odd unless two lines only touch.` : ''} The yellow line looks the same from the opposite side of the globe, and some part of it goes all the way round between a place and its opposite. The blue line has such a part too, so the two have to cross.` : 'The lines nearly touch here, and the search for the exact crossing has failed for this picture. Paint a little more: the theorem says the pair is there.'}
        </Callout>
        <DemoNote>Each place and the one opposite are compared. The points are found by looking for a change of sign on {BALL.faces.length.toLocaleString('en-US')} triangles and then improved by Newton’s method until both differences are below a millionth. The numbers are invented weather, not data.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
