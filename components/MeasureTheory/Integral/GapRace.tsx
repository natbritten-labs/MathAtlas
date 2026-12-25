'use client';

import React, { useMemo, useState } from 'react';
import { SAMPLES, byHeight, byWidth } from '@/lib/measure-theory/functions';
import { Board, axes, curve, type Pen } from '../shared/Board';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, INK, Key, Legend, LabeledSlider, OptionGroup, TextBox, clamp, count, disc, label } from '../shared/kit';
import { sci } from '@/components/QuantumMechanics/shared/kit';
import { FUNCTIONS, choose, type FunctionId } from './choices';

const STEPS = 9;
const [FLOOR, CEILING] = [-4, 1.6];
const at = (gap: number) => (gap <= 0 ? FLOOR : clamp(Math.log10(gap), FLOOR, CEILING));

export function GapRace() {
  const [id, setId] = useState<FunctionId>('thomae');
  const [text, setText] = useState('sin(20*x)');
  const [k, setK] = useState(6);
  const { f, error } = useMemo(() => choose(id, text), [id, text]);
  const race = useMemo(() => {
    if (!f) return [];
    return Array.from({ length: STEPS + 1 }, (_, i) => {
      const [w, h] = [byWidth(f, 2 ** i), byHeight(f, 2 ** i)];
      return { width: w.upper - w.lower, height: Math.max(0, h.upper - h.lower) };
    });
  }, [f]);
  const draw = (pen: Pen) => {
    const { ctx, x, y } = pen;
    axes(pen, [0, 3, 6, 9], [-4, -3, -2, -1, 0, 1], { yName: 'gap between upper and lower sum', xName: 'pieces', fx: (v) => String(2 ** v), fy: (v) => (v >= 0 ? String(10 ** v) : `0.${'0'.repeat(-v - 1)}1`) });
    curve(pen, race.map((r, i) => [i, at(r.width)] as [number, number]), INK.outer, { width: 2.5 });
    curve(pen, race.map((r, i) => [i, at(r.height)] as [number, number]), INK.mass, { width: 2.5 });
    race.forEach((r, i) => {
      disc(ctx, x(i), y(at(r.width)), i === k ? 6 : 3, INK.outer);
      disc(ctx, x(i), y(at(r.height)), i === k ? 6 : 3, INK.mass);
    });
    if (race[k] && race[k].height < 1e-4) label(ctx, race[k].height < 1e-12 ? 'layers: gap 0' : 'layers: below the chart', x(0.15), y(FLOOR + 0.35), INK.mass);
    if (race[k] && !Number.isFinite(race[k].width)) label(ctx, 'strips: infinite gap', x(0.15), y(CEILING - 0.28), INK.outer);
  };
  const now = race[k];
  const show = (g: number) => (g < 1e-12 ? '0' : Number.isFinite(g) ? sci(g) : '∞');
  /** Strips that are still wider than the wiggles of the function make no headway yet. */
  const coarse = race.length > 0 && race[STEPS].width > 0.5 * race[STEPS - 4].width && race[STEPS].width > 1e-12;
  return (
    <DemoFrame>
      <Board view={[0, STEPS, FLOOR, CEILING]} height={330} margin={{ left: 50, right: 16, top: 28, bottom: 40 }} draw={draw} label="How the gap between the two sums shrinks, by strips and by layers" />
      <DemoControls>
        <Legend>
          <Key colour={INK.outer}>by strips</Key>
          <Key colour={INK.mass}>by layers</Key>
        </Legend>
        <OptionGroup aria-label="Function" value={id} onValueChange={setId} options={FUNCTIONS} />
        {id === 'typed' && <TextBox label="f(x), for x from 0 to 1" value={text} onChange={setText} error={error} />}
        <LabeledSlider label="Pieces" displayValue={count(2 ** k)} value={k} min={0} max={STEPS} onValueChange={setK} />
        {now && (
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={show(now.width)} label="gap by strips" />
            <DemoStat value={show(now.height)} label="gap by layers" />
          </div>
        )}
        {id === 'typed' && <DemoNote>A typed formula is read at {count(SAMPLES)} evenly spaced points, so the race is run on those values.</DemoNote>}
        <DemoCallout>
          {!now
            ? 'Type a formula in x to go on.'
            : !f!.riemann
              ? `The blue line ${Number.isFinite(now.width) ? 'never comes near 0' : 'is off the chart at every number of strips'}. More strips do not help, and Riemann’s integral does not exist here. The teal line ${race[1].height < 1e-12 ? 'was at 0 almost from the start' : 'keeps going down'}.`
              : race.every((r) => r.width < 1e-12)
                ? 'This function is level, so both gaps are 0 from the start. Try one that moves.'
              : coarse && id === 'typed'
                ? 'The blue line has hardly moved, because even the thinnest strips here are still wider than the wiggles of the function. Thinner ones would bring it down in the end. The layers do not care how fast the function wiggles.'
              : now.height > now.width * 1.01
                ? 'Both lines go down, and at this number of pieces the strips are ahead. Layers are not a faster way to do easy integrals. Their strength is that they never get stuck.'
                : `${now.height === 0 ? 'The blue line goes down, and the teal one was at 0 from the start, so both' : 'Both lines go down, so both'} integrals exist, and they agree. The layers have the smaller gap here. Theirs is at most the height of the picture divided by the number of layers, however wildly the function wiggles.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
