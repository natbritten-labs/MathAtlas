'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fromSines, fredholm } from '@/lib/functional-analysis/operators';
import { shape, size, type Curve } from '@/lib/functional-analysis/curves';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, pointsOf, Shapes, SketchPad, Stage } from '../shared/kit';

const wave = (k: number) => fromSines(Array.from({ length: k }, (_, i) => (i === k - 1 ? 1 : 0)));
export function ResonanceDemo() {
  const [g, setG] = useState<Curve>(() => shape('hill'));
  const [s, setS] = useState(0.8);
  const [free, setFree] = useState(0);
  const { f, parts, resonance, solvable } = useMemo(() => fredholm(g, s), [g, s]);
  const shown = useMemo(() => (resonance && solvable && free ? f.map((v, i) => v + free * wave(resonance)[i]) : f), [f, resonance, solvable, free]);
  const near = Math.max(1, Math.round(s));
  const clear = () => setG((q) => {
    const w = wave(near);
    const c = q.reduce((t, v, i) => t + v * w[i], 0) / q.length;
    return q.map((v, i) => v - c * w[i]);
  });
  const top = clamp(1.15 * size(shown, 'sup'), 1.2, 12);
  const gone = resonance !== null && !solvable;
  const factor = (k: number) => 1 / (1 - (s / k) ** 2);
  return (
    <DemoFrame>
      <SketchPad f={g} onDraw={setG} colour={INK.two} name="The source g" axes={{ yName: 'g, what you ask for. Draw it' }} height={(w) => clamp(w * 0.34, 180, 230)} />
      <Stage
        label="The solution f"
        height={(w) => clamp(w * 0.36, 190, 250)}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, 1], y: [-top, top], xTicks: [0, 0.5, 1], yTicks: [-Math.floor(top / 1.15), 0, Math.floor(top / 1.15)], yName: gone ? 'no solution' : 'f, the solution', left: 34, bottom: 30 });
          c.level(0, INK.axis, []);
          if (gone) c.curve(pointsOf(wave(resonance)), INK.gap, 2.4, [6, 4]);
          else c.curve(pointsOf(shown), INK.one, 2.8);
        }}
      />
      <Stage<number>
        label="How strongly each wave is amplified"
        height={() => 170}
        pointer={{ start: (px, _y, w) => { setS(clamp(Math.round(((px - 40) / (w - 54)) * 60) / 10, 0, 6)); return 0; }, move: (px, _y, _s, w) => setS(clamp(Math.round(((px - 40) / (w - 54)) * 60) / 10, 0, 6)) }}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, 6], y: [0, 12], xTicks: [1, 2, 3, 4, 5, 6], yTicks: [0, 4, 8, 12], yName: 'the greatest amplification of any wave', xName: '√λ ⁄ π. Drag along here' });
          const pts: [number, number][] = [];
          for (let i = 0; i <= 600; i++) {
            const x = i / 100;
            let m = 1;
            for (let k = 1; k <= 8; k++) m = Math.max(m, Math.min(60, Math.abs(1 / (1 - (x / k) ** 2 || 1e-9))));
            pts.push([x, m]);
          }
          c.curve(pts, INK.gap, 2.2);
          c.upright(s, INK.one, [], 2.5);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.two}>g</Key>
          {gone ? <Key colour={INK.gap} dashed>the wave that causes trouble</Key> : <Key colour={INK.one}>f with f − λKf = g</Key>}
        </Legend>
        <LabeledSlider label="√λ ⁄ π" value={s} min={0} max={6} step={0.1} onValueChange={(v) => { setS(v); setFree(0); }} displayValue={fmt(s, 1)} />
        <Shapes onPick={(q) => setG(q)} only={['hill', 'step', 'wave', 'mixed']}>
          <ActionButton onClick={clear}>Take wave {near} out of g</ActionButton>
        </Shapes>
        {resonance && solvable ? <LabeledSlider label={`Amount of wave ${resonance} to add, as you like`} value={free} min={-2} max={2} step={0.1} onValueChange={setFree} displayValue={fmt(free, 1)} /> : null}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={gone ? 'none' : resonance ? 'infinitely many' : 'one'} label="solutions" alarming={gone} />
          <DemoStat value={resonance ? 'no limit' : `× ${fmt(factor(near), 1)}`} label={`what happens to wave ${near}`} />
          <DemoStat value={gone ? '—' : fmt(parts.reduce((m, v) => Math.max(m, Math.abs(v)), 0), 2)} label="largest coordinate of f" />
        </div>
        <Callout tone={gone ? 'orange' : resonance ? 'teal' : undefined}>
          {gone
            ? <>λ has hit an eigenvalue, and g contains some of the wave that belongs to it. No f solves the equation. Take that wave out of g, or move λ a little.</>
            : resonance
              ? <>λ has hit an eigenvalue, but g contains nothing of its wave. So there is a solution, and adding any amount of the wave gives another.</>
              : <>There is exactly one solution, whatever g you draw. {Math.abs(s - near) < 0.25 && s > 0.5 ? `But resonance is near: wave ${near} comes out ${fmt(Math.abs(factor(near)), 1)} times as large.` : 'Move √λ ⁄ π towards a whole number to see a wave swell.'}</>}
        </Callout>
        <DemoNote>K is the operator with kernel min(x, y) − xy, which bends a string under a load; its eigenvalues are 1 ⁄ (kπ)², so resonance comes at whole numbers. Either there is one solution for every g, or the equation with g = 0 has solutions other than 0: that is Fredholm’s alternative. Waves up to number 60 are solved for and the faint rest of g is passed on unchanged.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
