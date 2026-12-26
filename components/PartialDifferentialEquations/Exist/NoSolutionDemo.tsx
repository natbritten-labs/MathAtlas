'use client';

import React, { useMemo, useState } from 'react';
import { smallestAnswer, type Bend } from '@/lib/pdes/limits';
import { CurvePad, sample } from '../shared/CurvePad';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, OptionGroup, Row, Stage, Stats, trace } from '../shared/kit';

const N = 161;
const RIPPLES = Array.from({ length: 27 }, (_, i) => 2 + 6 * i);
const BENDS: { value: Bend; label: string; law: React.ReactNode }[] = [
  { value: 'steady', label: 'b = 1', law: <>u<sub>x</sub> + i u<sub>y</sub> = f</> },
  { value: 'touching', label: 'b = x<sup>2</sup>', law: <>u<sub>x</sub> + i x<sup>2</sup> u<sub>y</sub> = f</> },
  { value: 'crossing', label: 'b = x', law: <>u<sub>x</sub> + i x u<sub>y</sub> = f</> },
];
const BELL = sample((q) => 0.9 * Math.exp(-(((q - 0.5) / 0.15) ** 2)), N);
const EVEN = (f: ArrayLike<number>) => Float64Array.from({ length: N }, (_, i) => (f[i] - f[N - 1 - i]) / 2);
/** The strength that a perfectly smooth right-hand side may give to its ripples: e^{−√η}, as a power of ten. */
const strength = (eta: number) => -Math.sqrt(eta) / Math.LN10;
/** A linear equation with a smooth right-hand side and no answer whatever. */
export function NoSolutionDemo() {
  const [bend, setBend] = useState<Bend>('crossing');
  const [f, setF] = useState(BELL);
  const [eta, setEta] = useState(80);
  const sizes = useMemo(() => RIPPLES.map((e) => smallestAnswer(f, e, bend)), [f, bend]);
  const one = useMemo(() => smallestAnswer(f, eta, bend), [f, eta, bend]);
  const empty = Math.max(...f.map(Math.abs)) < 1e-6;
  const last = sizes[sizes.length - 1] + strength(RIPPLES[RIPPLES.length - 1]);
  const fails = !empty && last > sizes[0] + strength(RIPPLES[0]) + 1;
  const lump = f.reduce((s, v) => s + v, 0) / N;
  const top = clamp(Math.ceil(Math.max(2, last) / 5) * 5, 5, 35);
  const show = (v: number) => (empty ? '0' : v > 3 ? `10 to the ${fmt(v, 0)}` : fmt(10 ** v, 2));
  return (
    <DemoFrame>
      <div className="border-b bg-[#0a0a1a] px-3 py-4 text-center font-serif text-xl text-white">{BENDS.find((b) => b.value === bend)!.law}</div>
      <CurvePad label="Right-hand side across the strip" values={f} onChange={setF} axes={{ x: [-1, 1], y: [-1, 1], xTicks: [-1, 0, 1], yTicks: [0], left: 20, right: 14, bottom: 34, top: 24, xName: 'x', yName: 'f across the strip: draw it' }} height={() => 170} />
      <Stage label="Sizes of ripples in the right-hand side and in the best answer" height={(w) => clamp(w * 0.45, 230, 320)} draw={(ctx, w, h) => {
        const c = chart(ctx, w, h, { x: [0, 160], y: [-8, top], xTicks: [0, 40, 80, 120, 160], yTicks: [-5, 0, 5, 10, 20, 30].filter((v) => v <= top), left: 44, xName: 'how fine the ripple is in the direction of y', yName: 'size, as a power of ten' });
        c.level(0, INK.axis, []);
        c.curve(trace(strength, 0, 160, 80), INK.start, 2.4);
        if (!empty) {
          const pts = RIPPLES.map((e, i) => [e, sizes[i] + strength(e)] as const);
          c.curve(pts, fails ? INK.warn : INK.now, 2.6);
          pts.forEach(([x, y]) => c.dot(x, y, fails ? INK.warn : INK.now, 3));
        }
        c.upright(eta, INK.exact);
      }} />
      <DemoControls>
        <Legend>
          <Key colour={INK.start}>ripples in f: fading so fast that f is perfectly smooth</Key>
          <Key colour={fails ? INK.warn : INK.now}>the same ripples in the smallest possible answer</Key>
        </Legend>
        <Row>
          <OptionGroup aria-label="Coefficient b" options={BENDS.map(({ value, label }) => ({ value, label }))} value={bend} onValueChange={setBend} />
          <ActionButton onClick={() => setF(BELL)}>One lump</ActionButton>
          <ActionButton onClick={() => setF(EVEN(f).some((v) => Math.abs(v) > 0.01) ? EVEN(f) : EVEN(sample((q) => 1.6 * Math.exp(-(((q - 0.6) / 0.15) ** 2)), N)))}>Balance it</ActionButton>
        </Row>
        <LabeledSlider label="Look at ripple" value={eta} min={2} max={158} step={2} onValueChange={setEta} />
        <Stats>
          <DemoStat value={show(one)} label="enlargement of this ripple, at the very least" alarming={!empty && one > 3} />
          <DemoStat value={fmt(lump, 2)} label="average of f across the strip" />
        </Stats>
        <Callout tone={fails ? 'rose' : undefined}>
          {empty
            ? 'With nothing on the right-hand side, u = 0 is an answer. Draw something.'
            : fails
              ? 'Each ripple can be solved on its own. But even the smallest answers grow without limit, and no function is made of ripples that grow like this. You may choose f as smooth as you like: the equation has no solution, not even a rough one.'
              : bend === 'crossing'
                ? 'For this f the trouble is gone or nearly so: what the two halves would do cancels out. The balance has to be exact, though. The slightest lump brings the disaster back at finer ripples.'
                : 'Every ripple of f gets an answer of modest size, so they add up to a solution. The coefficient here never changes from negative to positive.'}
        </Callout>
        <DemoNote>For each ripple the free constant in the answer is chosen so that its largest value in the strip −1 ≤ x ≤ 1 is as small as it can be. The equation with b = x is named after Sigeru Mizohata and is a simpler relative of Hans Lewy’s example of 1957. Only ripples that go one way round are shown; the others give no trouble.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
