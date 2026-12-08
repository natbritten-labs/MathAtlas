'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { logLogBound, logLogConjecture, PROVED_BOUNDS, type ProvedBound } from '@/lib/abc/bounds';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { hitPoints, RECORD_POINTS } from './data';

/**
 * The proved upper bounds against the real triples. The vertical axis is log₁₀ of the number of
 * digits of c, the only scale on which an exponential bound and the data fit in one picture.
 */

const LN10 = Math.LN10;
const COLOURS: Record<ProvedBound, string> = { ST1986: '#5eead4', SY1991: '#2dd4bf', SY2001: '#14b8a6' };
const DASH: Record<ProvedBound, number[]> = { ST1986: [2, 3], SY1991: [8, 4], SY2001: [] };

/** log₁₀(number of digits of c) from ln ln c. */
const digitsExp = (lnln: number) => lnln / LN10 - Math.log10(LN10);

/** A number of digits as text: 37 → “37”, 10^11.3 → “2 × 10¹¹”. */
function digitsText(lnln: number): string {
  const e = digitsExp(lnln);
  if (!Number.isFinite(e)) return '—';
  if (e < 6) return Math.max(1, Math.round(10 ** e)).toLocaleString('en-US');
  const k = Math.floor(e);
  const m = 10 ** (e - k);
  return `${m.toFixed(1)} × 10^${k}`;
}

type Zoom = 'data' | 'bounds';

const BOUND_NAMES: Record<ProvedBound, string> = {
  ST1986: 'Stewart and Tijdeman’s of 1986',
  SY1991: 'Stewart and Yu’s of 1991',
  SY2001: 'Stewart and Yu’s of 2001',
};

export function ProvedBoundsPlot() {
  const [zoom, setZoom] = useState<Zoom>('bounds');
  const [logK, setLogK] = useState(0);
  const [epsilon, setEpsilon] = useState(0.1);
  const [radExp, setRadExp] = useState(20);
  const hits = useMemo(() => hitPoints(100_000), []);
  const points = useMemo(() => [...hits, ...RECORD_POINTS], [hits]);

  const L = radExp * LN10;
  const conj = logLogConjecture(L, epsilon);
  const proved = PROVED_BOUNDS.map((b) => ({ ...b, lnln: logLogBound(b.id, L, logK) }));
  const best = proved.reduce((m, p) => (p.lnln < m.lnln ? p : m));

  const ref = useCanvas(
    (ctx, w, h) => {
      const yMax = zoom === 'data' ? 2 : 24;
      const plot = makePlot(w, h, [0, 40], [0, yMax], { left: 48, right: 14, top: 14, bottom: 40 });
      const yTicks = zoom === 'data' ? [0, 0.5, 1, 1.5, 2] : [0, 6, 12, 18, 24];
      drawAxes(ctx, plot, [0, 10, 20, 30, 40], yTicks, {
        xLabel: 'log₁₀ rad(abc)',
        yLabel: 'log₁₀(digits of c)',
        fmtY: (v) => (zoom === 'data' ? v.toFixed(1) : String(v)),
      });
      const xs = Array.from({ length: 401 }, (_, i) => 0.05 + (i / 400) * 39.95);
      for (const b of PROVED_BOUNDS) {
        drawCurve(ctx, plot, xs.map((x) => [x, digitsExp(logLogBound(b.id, x * LN10, logK))]), COLOURS[b.id], 2, DASH[b.id]);
      }
      drawCurve(ctx, plot, xs.map((x) => [x, digitsExp(logLogConjecture(x * LN10, epsilon))]), INK.conjecture, 2, [6, 4]);
      for (const p of points) {
        const y = digitsExp(Math.log(p.logC));
        disc(ctx, plot.x(p.logRad / LN10), plot.y(y), p.record ? 2.6 : 1.8, p.record ? INK.data : INK.hit);
      }
      ctx.strokeStyle = INK.c;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(plot.x(radExp), plot.top);
      ctx.lineTo(plot.x(radExp), plot.top + plot.height);
      ctx.stroke();
      label(ctx, `rad = 10^${radExp}`, plot.x(radExp) + 4, plot.top + 10, INK.c);
    },
    [zoom, logK, epsilon, radExp, points],
  );

  const ratio = digitsExp(best.lnln) - digitsExp(conj);
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          aria-label="Vertical range"
          options={[
            { value: 'bounds', label: 'Show the proved bounds' },
            { value: 'data', label: 'Zoom in on the triples' },
          ]}
          value={zoom}
          onValueChange={setZoom}
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="rad(abc) = 10^r, r" min={1} max={40} step={1} value={radExp} onValueChange={(v) => setRadExp(Math.round(v))} />
          <LabeledSlider label="Unknown constant: log K" min={0} max={20} step={0.5} value={logK} onValueChange={setLogK} />
          <LabeledSlider label="ε in the conjecture" min={0.01} max={1} step={0.01} value={epsilon} displayValue={epsilon.toFixed(2)} onValueChange={setEpsilon} />
        </div>
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,280px)]">
        <canvas ref={ref} className="h-72 w-full rounded-md sm:h-80" aria-label="Proved bounds against the abc triples" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={digitsText(conj)} label={`digits of c the conjecture allows (c ≤ rad^${(1 + epsilon).toFixed(2)})`} />
          {proved.map((p) => (
            <DemoStat key={p.id} value={digitsText(p.lnln)} label={`digits allowed by ${p.label}`} tone="teal" />
          ))}
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.hit}>hits with c ≤ 100,000 (found live)</Key>
          <Key colour={INK.data}>record triples</Key>
          <Key colour={INK.conjecture} dashed>
            <span>conjecture, c = rad<sup>1+ε</sup></span>
          </Key>
          {PROVED_BOUNDS.map((b) => (
            <Key key={b.id} colour={COLOURS[b.id]} dashed={DASH[b.id].length > 0}>
              <MathText>{b.label}</MathText>
            </Key>
          ))}
        </Legend>
        <DemoCallout tone="teal">
          At rad(abc) = 10<sup>{radExp}</sup>, the conjecture allows c about {digitsText(conj)} digits long. The best proved bound here, {BOUND_NAMES[best.id]}, allows{' '}
          {digitsText(best.lnln)} digits{logK > 0 ? `, with log K = ${logK}` : ' even with K = 1'}: the gap is a factor of about 10<sup>{Math.max(0, ratio).toFixed(1)}</sup> in the
          number of digits. {zoom === 'bounds' ? 'Every real triple sits on the floor of this picture; zoom in to see them.' : 'Here the triples stay close to the conjecture’s line, and the proved bounds rise out of the top of the picture within the first few powers of ten.'}{' '}
          The constants K are effective but not small, and only make the gap wider.
        </DemoCallout>
        <DemoNote>
          Plotted are log₁₀ log₁₀ c against log₁₀ rad(abc). On these axes c &lt; exp(K·rad<sup>θ</sup>) becomes nearly a straight line of slope θ, and c ≤ rad<sup>1+ε</sup> becomes the
          slowly rising curve log₁₀((1 + ε)·log₁₀ rad). For Stewart–Yu 1991 the ε is taken as 0.01.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
