'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { seededRandom } from '@/lib/fourier/random';
import { cumulative, doubleSlitDensity, sampleBin } from '@/lib/waves/quanta';
import { CanvasBox, INK, Key, Legend, PlayButtons, fmt, label, polyline, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * The double slit, one particle at a time. Each lands at a single random spot, drawn with the
 * probability that the wave through both slits predicts. If something records which slit each one
 * took, the two waves no longer interfere and the fringes are gone.
 */

const BINS = 120;
const RANGE = 0.13; // in sin θ
const MAX_DOTS = 6000;

export function OneAtATimeDemo() {
  const [path, setPath] = useState<'unknown' | 'known'>('unknown');
  const [d, setD] = useState(40); // slit separation in wavelengths
  const [rate, setRate] = useState(1.5); // log10 of particles a second
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const rand = useRef(seededRandom(1801));
  const hits = useRef({ counts: new Float64Array(BINS), dots: [] as [number, number][], total: 0 });
  const due = useRef(0);

  const density = useMemo(() => doubleSlitDensity(12, d, 1, RANGE, BINS, path === 'known'), [d, path]);
  const cdf = useMemo(() => cumulative(density), [density]);
  const clear = () => {
    hits.current = { counts: new Float64Array(BINS), dots: [], total: 0 };
    redraw();
  };
  const land = (count: number) => {
    const h = hits.current;
    const r = rand.current;
    for (let k = 0; k < count; k++) {
      const b = sampleBin(cdf, r());
      h.counts[b]++;
      h.total++;
      if (h.dots.length < MAX_DOTS) h.dots.push([(b + r()) / BINS, r()]);
    }
  };
  useSimLoop(
    (dt) => {
      if (hits.current.total >= 200000) return;
      due.current += dt * 10 ** rate;
      const n = Math.floor(due.current);
      due.current -= n;
      if (n > 0) {
        land(n);
        redraw();
      }
    },
    running,
    box,
  );

  const h = hits.current;
  // Fringe contrast in the counts near the middle: (max − min)/(max + min), over bins grouped by fringe phase.
  const contrast = useMemo(() => {
    if (h.total < 300) return NaN;
    let c = 0;
    let s = 0;
    let n = 0;
    for (let b = 0; b < BINS; b++) {
      const x = -RANGE + ((b + 0.5) * 2 * RANGE) / BINS;
      if (Math.abs(x) > 1 / 12) continue;
      c += h.counts[b] * Math.cos(2 * Math.PI * d * x);
      s += h.counts[b] * Math.sin(2 * Math.PI * d * x);
      n += h.counts[b];
    }
    return n > 0 ? Math.min(1, (2 * Math.hypot(c, s)) / n) : NaN;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, d]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 12;
      const w = width - 24;
      const sh = height * 0.48;
      ctx.fillStyle = 'rgba(148, 163, 184, 0.07)';
      ctx.fillRect(left, 22, w, sh);
      ctx.fillStyle = INK.wave;
      const r = h.total < 400 ? 2.4 : h.total < 2500 ? 1.8 : 1.3;
      ctx.globalAlpha = h.total < 1000 ? 1 : 0.7;
      for (const [x, y] of h.dots) ctx.fillRect(left + x * w - r / 2, 22 + y * sh - r / 2, r, r);
      ctx.globalAlpha = 1;
      label(ctx, 'the screen', left, 11, INK.dim);
      const base = height - 14;
      const ph = height - sh - 62;
      const top = Math.max(...density) * 1.1;
      const bw = w / BINS;
      ctx.fillStyle = 'rgba(232, 121, 249, 0.55)';
      if (h.total > 0)
        for (let b = 0; b < BINS; b++) {
          const v = Math.min(1.12, h.counts[b] / h.total / top) * ph;
          ctx.fillRect(left + b * bw, base - v, bw - 0.5, v);
        }
      polyline(ctx, Array.from(density, (v, b) => [left + (b + 0.5) * bw, base - (v / top) * ph] as [number, number]), INK.exact, 2, [5, 3]);
      label(ctx, 'share landing in each strip', left, sh + 36, INK.wave);
    },
    [tick, density],
  );

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[360px] w-full" role="img" aria-label={`${h.total} particles have landed on the screen behind a double slit`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <OptionGroup
          options={[
            { value: 'unknown', label: 'Nothing records the slit' },
            { value: 'known', label: 'The slit is recorded' },
          ]}
          value={path}
          onValueChange={(v) => {
            setPath(v);
            clear();
          }}
          aria-label="Whether the path is recorded"
        />
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)} onReset={clear} resetLabel="Clear the screen">
          <ActionButton onClick={() => { land(1); redraw(); }}>Send one</ActionButton>
          <ActionButton onClick={() => { land(5000); redraw(); }}>Send 5,000</ActionButton>
        </PlayButtons>
        <LabeledSlider label="Particles a second" value={rate} displayValue={fmt(10 ** rate, 0)} min={0} max={3.5} step={0.1} onValueChange={setRate} />
        <LabeledSlider
          label="Distance between the slits"
          value={d}
          displayValue={`${d} wavelengths`}
          min={24}
          max={70}
          step={1}
          onValueChange={(v) => {
            setD(v);
            clear();
          }}
        />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={h.total.toLocaleString('en-US')} label="particles so far" />
          <DemoStat value={Number.isFinite(contrast) ? `${fmt(contrast * 100, 0)}%` : '…'} label="strength of the fringes in the counts" tone="amber" />
        </div>
        <DemoCallout>
          {h.total < 100 ? (
            <>Each particle arrives whole, at one spot, and no rule says where. So far the spots look scattered at random.</>
          ) : path === 'known' ? (
            <>With a record of which slit each one took, the fringes are gone. The pattern is the plain sum of two single slits. It makes no difference whether anyone reads the record.</>
          ) : h.total < 1200 ? (
            <>After {h.total.toLocaleString('en-US')} particles, stripes begin to show. Each one was alone in the apparatus, so they are not pushing one another into line.</>
          ) : (
            <>The counts follow the interference pattern of a wave that went through both slits. The wave gives only the odds; each particle still lands in one place.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>particles landed</Key>
          <Key colour={INK.exact} dashed>
            prediction of the wave
          </Key>
        </Legend>
        <DemoNote>
          Two slits, each 12 wavelengths wide. The prediction is the squared sum of wavelets from the openings, and landing places are drawn from it with a seeded random generator. “Recorded” here means a perfect record; a partial one would leave weaker fringes.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
