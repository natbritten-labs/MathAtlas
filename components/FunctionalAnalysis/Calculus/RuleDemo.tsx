'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { shape, size, type Curve } from '@/lib/functional-analysis/curves';
import { throughRule } from '@/lib/functional-analysis/calculus';
import { Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, pointsOf, Shapes, SketchPad, SMALL, Stage } from '../shared/kit';

/** Rules as functions of √λ ⁄ π = k; t runs from 0 to 1. */
const RULES = {
  heat: { name: 'Heat', at: (k: number, t: number) => Math.exp(-((k * Math.PI) ** 2) * 0.02 * t * t), says: 'h(λ) = e^{−λt}. High tones die at once, low ones linger. This is what heat does in time t.' },
  cut: { name: 'Keep the low tones', at: (k: number, t: number) => (k <= 1 + Math.round((1 - t) * 23) ? 1 : 0), says: 'h is 1 up to a level and 0 beyond it. Doing it twice is the same as doing it once: a projection.' },
  inverse: { name: 'Undo A', at: (k: number, t: number) => 1 / (1 + t * 40 * (k * Math.PI) ** 2 / 100), says: 'h(λ) = 1 ⁄ (1 + tλ). The result u solves u − t u″ = f, an equation solved by dividing.' },
  wave: { name: 'Vibrate', at: (k: number, t: number) => Math.cos(k * Math.PI * t), says: 'h(λ) = cos(t√λ). Each tone swings at its own pace. This is the plucked string at time t, and the shape comes back.' },
  root: { name: 'Square root', at: (k: number, t: number) => (k * Math.PI) ** t / 6 ** t, says: 'h(λ) is a power of λ, up to the square root of A: an operator R with R² = A. Divided by the same power of 6 to keep it in sight; for large powers it still runs off the top.' },
  own: { name: 'Your own', at: () => 1, says: 'Any bounded h you draw gives an operator, and multiplying two such rules means doing one operator after the other.' },
} as const;
type RuleId = keyof typeof RULES;
const TONES = 24;
export function RuleDemo() {
  const [f, setF] = useState<Curve>(() => shape('mixed'));
  const [id, setId] = useState<RuleId>('heat');
  const [t, setT] = useState(0.4);
  const [own, setOwn] = useState<Curve>(() => Float64Array.from({ length: 128 }, (_, i) => (i < 40 ? 1 : i < 70 ? -0.6 : 0)));
  const rule = (k: number) => (id === 'own' ? (k > TONES ? 0 : own[Math.min(127, Math.floor(((k - 0.5) / TONES) * 128))]) : RULES[id].at(k, t));
  const { out, before, after } = throughRule(f, rule);
  const drawn = useMemo(() => Float64Array.from({ length: 128 }, (_, i) => (id === 'own' ? 0 : RULES[id].at(Math.max(id === 'cut' ? 0.5 : 0, ((i + 0.5) / 128) * TONES), t))), [id, t]);
  const top = clamp(1.15 * size(out, 'sup'), 1.2, 8);
  const reach = Math.max(0.2, ...before.slice(0, TONES).map(Math.abs));
  const bars = (list: number[], colour: string, name: string) => (
    <Stage
      label={name}
      height={() => 110}
      draw={(ctx, w, h) => {
        const m = h / 2 + 6;
        label(ctx, name, 8, 12, INK.dim, 'left', SMALL);
        line(ctx, 34, m, w - 12, m, INK.axis);
        list.slice(0, TONES).forEach((v, k) => {
          const x = 34 + ((k + 0.5) / TONES) * (w - 46);
          line(ctx, x, m, x, m - clamp(v / reach, -1, 1) * (h / 2 - 16), colour, 5);
        });
      }}
    />
  );
  return (
    <DemoFrame>
      <Pair>
        <Panel title="In: draw it" tone={INK.one}>
          <SketchPad f={f} onDraw={setF} name="The input" height={(w) => clamp(w * 0.55, 180, 220)} />
          {bars(before, INK.one, 'its tones')}
        </Panel>
        <Panel title="Out: h(A) of it" tone={INK.out}>
          <Stage
            label="The output"
            height={(w) => clamp(w * 0.55, 180, 220)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, 1], y: [-top, top], xTicks: [0, 0.5, 1], yTicks: [-Math.floor(top / 1.15), 0, Math.floor(top / 1.15)], left: 34, right: 12, top: 24, bottom: 30 });
              c.level(0, INK.axis, []);
              c.curve(pointsOf(f), INK.oneSoft, 1.4);
              c.curve(pointsOf(out), INK.out, 2.6);
            }}
          />
          {bars(after, INK.out, 'each tone times h')}
        </Panel>
      </Pair>
      <SketchPad f={id === 'own' ? own : drawn} onDraw={(g) => { setOwn((o) => g(id === 'own' ? o : drawn.map((v) => clamp(v, -1.2, 1.2)))); setId('own'); }} colour={INK.aid} name="The rule h" axes={{ x: [0, TONES], xTicks: [0, 6, 12, 18, 24], yName: 'the rule h. Draw it to make your own', xName: '√λ ⁄ π: the number of the tone' }} height={() => 210} />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>f</Key>
          <Key colour={INK.aid}>h, a rule for numbers</Key>
          <Key colour={INK.out}>h(A) f, where A = −d² ⁄ dx²</Key>
        </Legend>
        <OptionGroup aria-label="Rule" value={id} onValueChange={setId} options={(Object.keys(RULES) as RuleId[]).map((k) => ({ value: k, label: RULES[k].name }))} />
        <LabeledSlider label={id === 'cut' ? 'How much is cut off' : id === 'root' ? 'Power of √λ' : 't'} value={t} min={0} max={1} step={0.01} onValueChange={setT} disabled={id === 'own'} displayValue={id === 'own' ? 'not used' : id === 'heat' ? fmt(0.02 * t * t, 4) : id === 'inverse' ? fmt(0.4 * t, 3) : fmt(t, 2)} />
        <Shapes onPick={(g) => setF(g)} only={['hill', 'step', 'tent', 'mixed']} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(size(f, 'two'), 2)} label="length of f" />
          <DemoStat value={fmt(size(out, 'two'), 2)} label="length of h(A) f" />
        </div>
        <Callout>{RULES[id].says}</Callout>
        <DemoNote>A is minus the second derivative with the ends held at 0; its tones are the waves sin(kπx), with λ = (kπ)². To apply a rule h to the operator, apply it to each λ. Up to 128 tones are used, of which {TONES} are drawn; your own rule counts as 0 beyond them.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
