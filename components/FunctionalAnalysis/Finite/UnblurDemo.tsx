'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { mix, N, sample, size, type Curve } from '@/lib/functional-analysis/curves';
import { blurFactor, cosineParts, fromCosines, unblur } from '@/lib/functional-analysis/operators';
import { makeRng } from '@/lib/mechanics/numerics';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, pointsOf, sci, Shapes, SketchPad, Stage, tens } from '../shared/kit';

const CODE = sample((x) => ([[0.08, 0.14], [0.19, 0.32], [0.38, 0.41], [0.47, 0.6], [0.66, 0.69], [0.75, 0.79], [0.85, 0.94]].some(([a, b]) => x > a && x < b) ? 0.8 : 0));
export function UnblurDemo() {
  const [f, setF] = useState<Curve>(CODE);
  const [width, setWidth] = useState(0.02);
  const [noise, setNoise] = useState(-4);
  const [care, setCare] = useState(0);
  const [seed, setSeed] = useState(1);
  const e = noise < -7 ? 0 : 10 ** noise;
  // 0 is a plain inverse; then from 10⁻¹² up to 1.
  const alpha = care ? 10 ** (care / 2 - 12.5) : 0;
  const hum = useMemo(() => { const r = makeRng(seed); return Float64Array.from({ length: N }, () => r.gaussian()); }, [seed]);
  const seen = useMemo(() => fromCosines(cosineParts(f).map((c, k) => c * blurFactor(k, width))).map((v, i) => v + e * hum[i]), [f, width, e, hum]);
  const back = useMemo(() => unblur(seen, width, alpha), [seen, width, alpha]);
  const error = size(mix(1, back, -1, f), 'two');
  // Look for the setting that comes nearest, as someone who knew the answer could.
  const best = () => {
    let [b, at] = [Infinity, 1];
    for (let c = 1; c <= 25; c++) {
      const q = size(mix(1, unblur(seen, width, 10 ** (c / 2 - 12.5)), -1, f), 'two');
      if (q < b) [b, at] = [q, c];
    }
    setCare(at);
  };
  const wild = error > 0.6;
  const parts = Array.from({ length: 64 }, (_, k) => blurFactor(k, width));
  return (
    <DemoFrame>
      <SketchPad f={f} onDraw={setF} name="The true shape and what the camera sees" axes={{ y: [-0.5, 1.3], yTicks: [0, 1], yName: 'the truth. Draw it' }} height={(w) => clamp(w * 0.3, 160, 210)} over={(_, c) => c.curve(pointsOf(seen), INK.two, 2.2)} />
      <Pair>
        <Panel title="Recovered from the blurred picture" tone={INK.out}>
          <Stage
            label="The recovered shape"
            height={(w) => clamp(w * 0.6, 190, 240)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, 1], y: [-0.5, 1.3], xTicks: [0, 0.5, 1], yTicks: [0, 1], left: 30, bottom: 30, top: 14 });
              c.curve(pointsOf(f), INK.oneSoft, 2);
              c.curve(pointsOf(back), INK.out, wild ? 1.2 : 2.2);
            }}
          />
        </Panel>
        <Panel title="How much of each wave gets through the blur" tone={INK.gap}>
          <Stage
            label="Blur factors by wave number, with the noise level"
            height={(w) => clamp(w * 0.6, 190, 240)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, 64], y: [1e-12, 3], logY: true, xTicks: [0, 20, 40, 60], yTicks: [1e-12, 1e-8, 1e-4, 1], yText: tens, left: 44, top: 14, xName: 'wave' });
              parts.forEach((v, k) => c.bar(k + 0.1, k + 0.9, Math.max(v, 1e-12), v > Math.sqrt(alpha) ? INK.out : INK.gap));
              if (e) c.level(e, INK.two);
              if (alpha) c.level(Math.sqrt(alpha), INK.exact);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>the truth</Key>
          <Key colour={INK.two}>what is seen; noise level</Key>
          <Key colour={INK.out}>recovered; waves trusted</Key>
          {alpha ? <Key colour={INK.exact} dashed>where trust ends</Key> : null}
        </Legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Blur" value={width} min={0.005} max={0.05} step={0.001} onValueChange={setWidth} displayValue={fmt(width, 3)} />
          <LabeledSlider label="Noise" value={noise} min={-8} max={-1} onValueChange={setNoise} displayValue={e ? <>10<sup>{noise}</sup></> : 'none'} />
          <LabeledSlider label="Care" value={care} min={0} max={25} onValueChange={setCare} displayValue={alpha ? sci(alpha, 0) : 'none'} />
        </div>
        <Shapes onPick={(q) => setF(q.map((v) => clamp(v, 0, 1)))} only={['hill', 'tent']}>
          <ActionButton onClick={() => setF(CODE)}>Bar code</ActionButton>
          <ActionButton primary onClick={best}>Best care for this picture</ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Other noise</ActionButton>
        </Shapes>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={error > 1000 ? sci(error, 1) : fmt(error, 3)} label="distance from recovered to true" alarming={wild} />
          <DemoStat value={sci(blurFactor(20, width), 1)} label="share of wave 20 that survives" />
        </div>
        <Callout tone={wild ? 'orange' : undefined}>
          {wild
            ? <>Dividing by the blur is right in theory and hopeless in practice. Fast waves come through almost at 0, so undoing the blur multiplies {e ? 'the noise in them' : 'even the computer’s own rounding errors, in the sixteenth digit,'} by enormous numbers. Turn up the care.</>
            : alpha
              ? <>With some care the waves lost in the noise are left alone and the rest are restored. The answer is a compromise: too little care brings back the noise, too much brings back the blur.</>
              : <>With so little blur and noise the plain inverse gets away with it. Give either of them a push.</>}
        </Callout>
        <DemoNote>A compact operator squeezes some directions as near to 0 as you like, so in infinitely many dimensions its inverse is never bounded. With care α, each wave with factor s is multiplied by s ⁄ (s² + α) and not by 1 ⁄ s, a method named after Andrey Tikhonov. “Best care” peeks at the truth, which no camera can.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
