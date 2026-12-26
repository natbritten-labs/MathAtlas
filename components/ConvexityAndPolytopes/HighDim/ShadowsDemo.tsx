'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { regular, stretch } from '@/lib/polytopes/flat';
import { shadow, unevenness } from '@/lib/polytopes/many';
import { random } from '@/lib/polytopes/vec';
import { Callout, chart, disc, fmt, frame2, INK, Key, LabeledSlider, Legend, Pair, Panel, PlayButtons, polygon, Stage, useSimLoop } from '../shared/kit';

const DIMS = [2, 3, 4, 5, 6, 8, 10, 15, 20, 30, 50, 70, 100, 200, 300, 500, 1000];
type Kind = 'cube' | 'cross';
const COLOUR: Record<Kind, string> = { cube: INK.shape, cross: INK.partner };
const average = (kind: Kind, d: number) => {
  const rnd = random(d * 7 + 1);
  const n = d > 100 ? 12 : 30;
  // The middle value of several throws: an average would be spoilt by a single sliver.
  return Array.from({ length: n }, () => unevenness(shadow(kind, d, rnd))).sort((a, b) => a - b)[n >> 1];
};
/** Shadows of cubes and cross-polytopes thrown at random from many dimensions onto a sheet of paper. */
export function ShadowsDemo() {
  const [kind, setKind] = useState<Kind>('cube');
  const [k, setK] = useState(DIMS.indexOf(10));
  const [seed, setSeed] = useState(1);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const clock = useRef(0);
  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.7) return;
    clock.current = 0;
    setSeed((s) => (s % 9999) + 1);
  }, running, box);
  const d = DIMS[k];
  const now = useMemo(() => {
    const p = shadow(kind, d, random(seed * 131 + d));
    const far = Math.max(...p.map(([x, y]) => Math.hypot(x, y)));
    const s = stretch(p, 1 / far);
    return { p: s, uneven: unevenness(s) };
  }, [kind, d, seed]);
  const curves = useMemo(() => ({ cube: DIMS.map((v) => [Math.log10(v), average('cube', v)] as [number, number]), cross: DIMS.map((v) => [Math.log10(v), average('cross', v)] as [number, number]) }), []);
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={`Shadow of a ${kind === 'cube' ? 'cube' : 'cross-polytope'} in ${d.toLocaleString('en-US')} dimensions`} tone={COLOUR[kind]}>
            <Stage
              label={`A shadow with ${now.p.length} corners`}
              height={(w) => Math.min(420, Math.max(290, w * 0.9))}
              draw={(ctx, w, h) => {
                const f = frame2(w, h, 1.15);
                polygon(ctx, f, regular(96), null, INK.law, 1.2, [5, 5]);
                polygon(ctx, f, now.p, kind === 'cube' ? INK.shapeSoft : INK.partnerSoft, COLOUR[kind], 2.2);
                polygon(ctx, f, regular(96, 1 / now.uneven), null, INK.answer, 1.6);
                if (now.p.length <= 60) now.p.forEach(([x, y]) => disc(ctx, f.X(x), f.Y(y), 3.2, COLOUR[kind]));
              }}
            />
          </Panel>
          <Panel title="Outer circle ÷ inner circle, for a typical throw" tone={INK.answer}>
            <Stage
              label="How uneven a typical shadow is, against the dimension"
              height={(w) => Math.min(420, Math.max(250, w * 0.75))}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0.28, 3.05], y: [1, 4], xTicks: [1, 2, 3], yTicks: [1, 2, 3, 4], xText: (v) => (10 ** v).toLocaleString('en-US'), yName: 'outer ÷ inner', xName: 'dimensions' });
                for (const id of ['cube', 'cross'] as const) {
                  c.curve(curves[id], COLOUR[id], 2.2);
                  curves[id].forEach(([a, b]) => c.dot(a, b, COLOUR[id], 3));
                }
                c.dot(Math.log10(d), Math.min(4, now.uneven), INK.answer, 6);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <LabeledSlider label="Dimensions" value={k} min={0} max={DIMS.length - 1} displayValue={d.toLocaleString('en-US')} onValueChange={setK} />
        <OptionGroup aria-label="Body" value={kind} onValueChange={setKind} options={[{ value: 'cube', label: 'Cube' }, { value: 'cross', label: 'Cross-polytope' }]} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => setSeed((s) => (s % 9999) + 1)}>Throw again</ActionButton>
        </PlayButtons>
        <Legend>
          <Key colour={INK.law} dashed>smallest circle round it</Key>
          <Key colour={INK.answer}>largest circle inside; this throw</Key>
          <Key colour={INK.shape}>cube</Key>
          <Key colour={INK.partner}>cross-polytope</Key>
        </Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(now.uneven, 3)} label="outer circle ÷ inner circle" />
          <DemoStat value={now.p.length.toLocaleString('en-US')} label="corners of this shadow" />
        </div>
        <Callout>
          {now.uneven < 1.15
            ? `Within ${fmt(100 * (now.uneven - 1), 0)}% of a circle, and nobody chose the direction. Throw again: nearly every shadow looks like this.`
            : now.uneven > 2
              ? 'This throw came out long. In few dimensions that is common. The more dimensions there are, the rarer it gets.'
            : d < 6
              ? 'In few dimensions the shadow still shows the corners it comes from. Go up.'
              : kind === 'cross'
                ? 'The cross-polytope is slower. It is the spikiest of all, and its shadows still turn round in the end.'
                : 'Already the corners are getting blunt. Add dimensions, or throw again.'}
        </Callout>
        <DemoNote>Each shadow is thrown by random numbers for all {d.toLocaleString('en-US')} directions, which also slants the paper a little. The effect of that fades as the dimensions grow.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
