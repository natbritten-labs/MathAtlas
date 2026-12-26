'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { HUMP_TOP, harmonicOfPower, placeHumps } from '@/lib/functional-analysis/theorems';
import { Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, Legend, line, SMALL, Stage } from '../shared/kit';

const DRAWN = 4;
const MOST = 14;
const share = (k: number) => 1 / (k + 1) ** 2;
/** Sizes 2^a, one for each hump. */
const START = [2, 3, 4];
/** The smallest power of two that makes hump k rise to `height`. */
const reaching = (k: number, height: number) => Math.min(4000, Math.ceil((height / share(k) - 0.5772) / Math.LN2));
export function GlidingHumpDemo() {
  const [sizes, setSizes] = useState<number[]>(START);
  const [open, setOpen] = useState(2);
  const live = Math.min(open, sizes.length - 1);
  // Only the first few, and only while they are small, can be drawn wave by wave.
  const shown = sizes.slice(0, DRAWN).filter((a, i, l) => l.slice(0, i + 1).every((v) => v <= 6));
  const drawn = shown.map((a) => 2 ** a);
  const code = shown.join();
  const waves = useMemo(() => {
    const at = placeHumps(drawn);
    const last = at.length ? at[at.length - 1] + drawn[drawn.length - 1] : 0;
    // Coefficients of cos(jx), which are also what the partial sums at 0 add up.
    const c = new Float64Array(last + 1);
    drawn.forEach((n, i) => {
      for (let k = 1; k <= n; k++) {
        c[at[i] - k] += share(i) / k;
        c[at[i] + k] -= share(i) / k;
      }
    });
    const sums = new Float64Array(last + 1);
    let s = 0;
    c.forEach((v, j) => (sums[j] = s += v));
    const m = 900;
    const f = Float64Array.from({ length: m }, (_, i) => {
      const x = (Math.PI * i) / (m - 1);
      let v = 0;
      for (let j = 1; j <= last; j++) if (c[j]) v += c[j] * Math.cos(j * x);
      return v;
    });
    return { f, sums, last };
  }, [code]); // eslint-disable-line react-hooks/exhaustive-deps
  const peaks = sizes.map((a, k) => share(k) * harmonicOfPower(a));
  const roof = sizes.reduce((s, _, k) => s + share(k) * HUMP_TOP, 0);
  const top = Math.max(...peaks);
  const next = () => setSizes((s) => (s.length < MOST ? [...s, reaching(s.length, Math.max(...peaks) + 1)] : s));
  return (
    <DemoFrame>
      <Stage
        label="The function built from the humps"
        height={(w) => clamp(w * 0.34, 170, 220)}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, Math.PI], y: [-7, 7], xTicks: [0, Math.PI / 2, Math.PI], xText: (v) => (v === 0 ? '0' : v < 2 ? 'π⁄2' : 'π'), yTicks: [-6, -3, 0, 3, 6], yName: `the function${shown.length < sizes.length ? `, first ${shown.length} humps only` : ''}` });
          ctx.fillStyle = INK.crowdSoft;
          ctx.fillRect(c.left, c.Y(roof), c.right - c.left, c.Y(-roof) - c.Y(roof));
          c.level(roof, INK.crowd);
          c.level(-roof, INK.crowd);
          c.curve(Array.from(waves.f, (v, i): [number, number] => [(Math.PI * i) / (waves.f.length - 1), v]), INK.one, 1.4);
          label(ctx, `never outside ±${fmt(roof, 2)}`, c.right - 6, c.Y(roof) + 10, INK.crowd, 'right', SMALL);
        }}
      />
      <Stage
        label="Its Fourier series at 0, added up term by term"
        height={(w) => clamp(w * 0.3, 160, 200)}
        draw={(ctx, w, h) => {
          const most = Math.max(3, ...waves.sums) * 1.15;
          const c = chart(ctx, w, h, { x: [0, Math.max(4, waves.last)], y: [-0.4, most], xTicks: [0, Math.round(waves.last / 2), waves.last], yTicks: [0, 1, 2, 3, 4].filter((v) => v < most), yName: 'sum of its Fourier series at 0, so far', xName: 'terms used' });
          line(ctx, c.left, c.Y(0), c.right, c.Y(0), INK.out, 1.4, [5, 4]);
          c.curve(Array.from(waves.sums, (v, j): [number, number] => [j, v]), INK.gap, 2.2);
          label(ctx, 'the true value, 0', c.right - 6, c.Y(0) - 9, INK.out, 'right', SMALL);
        }}
      />
      <Stage<number>
        label={`Heights of the ${sizes.length} peaks`}
        height={(w) => clamp(w * 0.3, 170, 210)}
        pointer={{ start: (px, _y, w) => { const k = Math.floor(((px - 40) / (w - 54)) * Math.max(8, sizes.length)); if (k >= 0 && k < sizes.length) setOpen(k); return k; }, move: () => {} }}
        draw={(ctx, w, h) => {
          const n = Math.max(8, sizes.length);
          const most = Math.max(6, top) * 1.2;
          const c = chart(ctx, w, h, { x: [0, n], y: [0, most], yTicks: [0, 1, 2, 3].map((t) => t * Math.ceil(most / 4)), yName: 'how high each hump pushes the sum at 0', xName: 'hump' });
          ctx.fillStyle = INK.crowdSoft;
          ctx.fillRect(c.left, c.Y(roof), c.right - c.left, c.bottom - c.Y(roof));
          peaks.forEach((v, k) => {
            c.bar(k + 0.12, k + 0.88, v, k === live ? INK.two : INK.gap);
            label(ctx, fmt(v, 1), c.X(k + 0.5), c.Y(v) - 8, INK.text, 'center', SMALL);
            label(ctx, `${k + 1}`, c.X(k + 0.5), c.bottom + 11, INK.dim, 'center', SMALL);
          });
          c.level(roof, INK.crowd);
          label(ctx, 'height the function never exceeds', c.right - 6, c.Y(roof) - 9, INK.crowd, 'right', SMALL);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>the function</Key>
          <Key colour={INK.crowd}>its bound</Key>
          <Key colour={INK.gap}>its Fourier sums at 0</Key>
          <Key colour={INK.two}>the hump you are setting</Key>
        </Legend>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={next} disabled={sizes.length >= MOST}>Add a hump that beats them all</ActionButton>
          <ActionButton onClick={() => setSizes((s) => s.slice(0, -1))} disabled={sizes.length < 2}>Take the last one off</ActionButton>
          <ActionButton onClick={() => { setSizes(START); setOpen(2); }}>Start again</ActionButton>
        </div>
        <LabeledSlider label={`Waves in hump ${live + 1}`} value={Math.min(6, sizes[live])} min={0} max={6} onValueChange={(v) => setSizes((s) => s.map((a, i) => (i === live ? v : a)))} displayValue={<>2<sup>{sizes[live]}</sup></>} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(roof, 2)} label="the function stays within this" />
          <DemoStat value={fmt(top, 2)} label="highest Fourier sum at 0" alarming={top > roof} />
          <DemoStat value={<>2<sup>{Math.max(...sizes)}</sup></>} label="waves in the largest hump" />
        </div>
        <Callout tone={top > roof ? 'orange' : undefined}>
          {top > roof
            ? <>A function that never leaves ±{fmt(roof, 2)} has a Fourier sum of {fmt(top, 1)} at a point where its value is 0. Its humps shrink like 1, ¼, ⅑, … and so add up to a continuous function, however many you use. The peaks can be made to grow for ever.</>
            : <>Hump {live + 1} is worth 1⁄{(live + 1) ** 2} of a full one. Yet its Fourier sum climbs to 1 + ½ + ⅓ + … before the second half takes it back to 0, and that sum has no limit. Add humps until a peak breaks through the blue bound.</>}
        </Callout>
        <DemoNote>One hump is 2 sin(<em>Nx</em>) times (sin <em>x</em> + sin(2<em>x</em>) / 2 + … + sin(<em>nx</em>) / <em>n</em>), which never leaves ±3.71 for any <em>N</em> and <em>n</em>. The humps glide along to frequencies of their own, so while one of them is being added up the others keep out of the way. Humps of up to 64 waves are drawn exactly; the heights of larger ones are calculated without drawing them.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
