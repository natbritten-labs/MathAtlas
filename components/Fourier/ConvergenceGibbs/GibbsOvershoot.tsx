'use client';

import React, { useId, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, functionPath, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { GIBBS_FRACTION, overshootFraction, squareFejer, squarePartial, squarePeak } from '@/lib/fourier/gibbs';

/**
 * The square wave's partial sums overshoot beside the jump by about 9% of the jump, however many
 * terms are taken: the bump gets narrower but not lower. Fejér's averages of the partial sums do
 * not overshoot at all.
 */

type Method = 'partial' | 'fejer';
const W = 600;
const N_MAX = 401;
const HISTORY_N = [1, 3, 5, 7, 9, 13, 17, 25, 33, 49, 65, 99, 131, 199, 265, 401];

export function GibbsOvershoot() {
  const [n, setN] = useState(9);
  const [method, setMethod] = useState<Method>('partial');
  const fejer = method === 'fejer';
  const clipId = useId();
  const S = (x: number) => (fejer ? squareFejer(x, n) : squarePartial(x, n));

  const peak = useMemo(() => squarePeak(n, fejer), [n, fejer]);
  const over = (peak.value - 1) / 2;
  const history = useMemo(() => HISTORY_N.map((k) => ({ k, partial: overshootFraction(k), fejer: overshootFraction(k, true) })), []);

  const full = makeFrame(W, 216, [-Math.PI, Math.PI], [-1.45, 1.45], { left: 36, top: 26 });
  const zoomEnd = Math.min(Math.PI, (8 * Math.PI) / (n + 1));
  const zoom = makeFrame(W, 186, [0, zoomEnd], [0.6, 1.3], { left: 40, right: 18, bottom: 34 });
  const hist = makeFrame(W, 176, [0, Math.log10(N_MAX)], [-0.02, 0.2], { left: 40, right: 18, top: 26, bottom: 34 });

  const square = (x: number) => Math.sign(x);

  let message: string;
  if (fejer)
    message = `The Fejér mean σ${sub(n)} averages the partial sums S₀ … S${sub(n)}. It rises to the top without overshooting: its peak is ${fmt(peak.value, 4)}, below 1. Averaging trades the overshoot for a gentler slope at the jump, and the ringing is gone.`;
  else if (n <= 3) message = `With so few terms the sum is a smooth wobble; its highest point, ${fmt(peak.value, 3)}, is already above the square wave’s top of 1.`;
  else
    message = `With ${n} terms the sum peaks at ${fmt(peak.value, 5)}, at x = π/${n + 1}: an overshoot of ${fmt(over * 100, 2)}% of the jump. Add more terms and the bump moves closer to the jump and gets narrower, but it never gets lower. The limit is ${fmt(
      GIBBS_FRACTION * 100,
      3,
    )}%.`;

  return (
    <DemoFrame>
      <div className="space-y-2 p-4">
        <svg viewBox={`0 0 ${W} ${full.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The square wave and its partial sum over one period">
          <Axes frame={full} xTicks={[-Math.PI, 0, Math.PI]} formatX={(v) => (v === 0 ? '0' : v > 0 ? 'π' : '−π')} yTicks={[-1, 0, 1]} />
          <path d={functionPath(square, full, 801)} fill="none" stroke={INK.signal} strokeWidth={2} strokeOpacity={0.8} />
          <path d={functionPath(S, full, 1600)} fill="none" stroke={INK.approx} strokeWidth={1.8} />
          <rect x={full.x(0)} y={full.y(1.3)} width={Math.max(2, full.x(zoomEnd) - full.x(0))} height={full.y(0.6) - full.y(1.3)} fill="none" stroke={INK.highlight} strokeDasharray="3 3" />
          <text x={W - 10} y={16} fontSize={11} textAnchor="end" fill={INK.dim}>
            <tspan fill={INK.signal}>square wave</tspan> · <tspan fill={INK.approx}>{fejer ? `Fejér mean σ${sub(n)}` : `partial sum S${sub(n)}`}</tspan> · <tspan fill={INK.highlight}>zoomed below</tspan>
          </text>
        </svg>
        <svg viewBox={`0 0 ${W} ${zoom.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="Close-up of the overshoot just after the jump">
          <Axes frame={zoom} yTicks={[0.6, 0.8, 1, 1.2]} formatY={(v) => fmt(v, 1)} formatX={(v) => fmt(v, 2)} />
          <line x1={zoom.left} x2={zoom.right} y1={zoom.y(1 + 2 * GIBBS_FRACTION)} y2={zoom.y(1 + 2 * GIBBS_FRACTION)} stroke={INK.exact} strokeDasharray="6 4" />
          <line x1={zoom.left} x2={zoom.right} y1={zoom.y(1)} y2={zoom.y(1)} stroke={INK.signal} strokeOpacity={0.7} />
          <clipPath id={clipId}>
            <rect x={zoom.left} y={zoom.top} width={zoom.right - zoom.left} height={zoom.bottom - zoom.top} />
          </clipPath>
          <path d={functionPath(S, zoom, 600)} fill="none" stroke={INK.approx} strokeWidth={2.2} clipPath={`url(#${clipId})`} />
          <circle cx={zoom.x(peak.x)} cy={zoom.y(peak.value)} r={5} fill={INK.error} />
          <text x={zoom.right} y={zoom.y(1 + 2 * GIBBS_FRACTION) - 5} fontSize={11} textAnchor="end" fill={INK.exact}>
            limit 1 + 2 × 0.0895 = 1.179
          </text>
          <text x={zoom.right} y={zoom.bottom + 28} fontSize={10} fill={INK.dim} textAnchor="end">
            x from 0 to 8π/(N + 1)
          </text>
        </svg>
        <svg viewBox={`0 0 ${W} ${hist.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="Overshoot as a fraction of the jump against the number of terms">
          <Axes
            frame={hist}
            xTicks={[0, 1, 2, Math.log10(400)]}
            formatX={(v) => String(Math.round(10 ** v))}
            yTicks={[0, 0.05, 0.1, 0.15]}
            formatY={(v) => `${Math.round(v * 100)}%`}
          />
          <text x={hist.right} y={hist.bottom + 28} fontSize={10} fill={INK.dim} textAnchor="end">
            terms N
          </text>
          <line x1={hist.left} x2={hist.right} y1={hist.y(GIBBS_FRACTION)} y2={hist.y(GIBBS_FRACTION)} stroke={INK.exact} strokeDasharray="6 4" />
          <path d={linePath(history.map((h) => Math.log10(h.k)), history.map((h) => h.partial), hist)} fill="none" stroke={INK.approx} strokeWidth={1.8} />
          <path d={linePath(history.map((h) => Math.log10(h.k)), history.map((h) => Math.max(-0.02, h.fejer)), hist)} fill="none" stroke={INK.spectrum} strokeWidth={1.8} />
          <circle cx={hist.x(Math.log10(n))} cy={hist.y(Math.max(-0.02, over))} r={5} fill={INK.highlight} />
          <text x={W - 10} y={16} fontSize={11} textAnchor="end" fill={INK.dim}>
            overshoot of <tspan fill={INK.approx}>partial sums</tspan> and <tspan fill={INK.spectrum}>Fejér means</tspan>
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(peak.value, 5)} label="highest value" />
          <DemoStat value={`${fmt(over * 100, 2)}%`} label="overshoot, share of the jump" alarming={over > 0.01} />
          <DemoStat value={fmt(peak.x, 4)} label="where it peaks" />
        </div>
        <DemoCallout tone={fejer ? 'emerald' : undefined}>{message}</DemoCallout>
        <OptionGroup
          aria-label="Method"
          options={[
            { value: 'partial', label: 'Partial sums Sₙ' },
            { value: 'fejer', label: 'Fejér means σₙ' },
          ]}
          value={method}
          onValueChange={setMethod}
        />
        <LabeledSlider label="terms N (odd harmonics up to N)" value={n} min={1} max={N_MAX} step={2} onValueChange={setN} />
        <DemoNote>
          Sₙ(x) = (4/π)Σ sin(kx)/k over odd k ≤ N. The peak is found by scanning and then golden-section search, not taken from a formula; it lands on π/(N +
          1). The dashed green limit is (2/π)Si(π) = 1.17898, with the sine integral Si(π) computed from its power series.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function sub(n: number): string {
  return String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]);
}
