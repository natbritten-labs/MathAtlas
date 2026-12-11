'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { crossingsInDisc, heightRange } from '@/lib/topology/connectedness';
import { SvgMathText } from '@/components/shared/MathText';
import { INK } from '../shared/palette';

/**
 * The topologist's sine curve: y = sin(1/x) for 0 < x ≤ 1, together with the segment x = 0,
 * −1 ≤ y ≤ 1. Zoom towards the segment and follow the path along the curve that tries to reach
 * a point of it.
 */

const PW = 460;
const PH = 240;
const LEFT = 30;
const MAX_PERIODS = 500;
const PER_PERIOD = 24;

/** "0.25", or "3.2×10^−5" for small widths. */
function widthLabel(w: number): string {
  if (w >= 0.01) return w.toFixed(2);
  const e = Math.floor(Math.log10(w));
  return `${(w / 10 ** e).toFixed(1)}×10^${e < 0 ? '−' : ''}${Math.abs(e)}`;
}

export function SineCurve() {
  const [zoom, setZoom] = useState(0);
  const [c, setC] = useState(0.5);
  const width = 10 ** -zoom; // window x in [0, width]
  const sx = (x: number) => LEFT + (x / width) * (PW - LEFT - 10);
  const sy = (y: number) => PH / 2 - y * (PH / 2 - 16);

  const { d, denseBelow, periodsDrawn } = useMemo(() => {
    // Draw in u = 1/x, where the oscillation is even, from x = width down to where a period
    // is under a pixel or MAX_PERIODS have been drawn; below that the curve fills a band.
    const pixel = width / (PW - LEFT - 10);
    const xMinVisible = Math.sqrt(pixel / (2 * Math.PI));
    const uStart = 1 / width;
    // Zoomed far in, even the first period is under a pixel: then the whole window is the band.
    const uEnd = Math.max(uStart, Math.min(1 / xMinVisible, uStart + MAX_PERIODS * 2 * Math.PI));
    const steps = Math.max(1, Math.ceil(((uEnd - uStart) / (2 * Math.PI)) * PER_PERIOD));
    const parts: string[] = [];
    for (let k = 0; k <= steps; k++) {
      const u = uStart + ((uEnd - uStart) * k) / steps;
      parts.push(`${k ? 'L' : 'M'}${sx(1 / u).toFixed(2)} ${sy(Math.sin(u)).toFixed(2)}`);
    }
    return { d: parts.join(' '), denseBelow: 1 / uEnd, periodsDrawn: Math.round((uEnd - uStart) / (2 * Math.PI)) };
    // sx and sy depend only on width.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width]);

  const crossings = crossingsInDisc(c, width, 1e-12);
  const [lo, hi] = heightRange(1 - width, width);
  const worstGap = Math.max(Math.abs(hi - c), Math.abs(lo - c));

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${PW} ${PH}`} width="100%" role="img" aria-label={`The topologist’s sine curve for x between 0 and ${width.toExponential(0)}, with the segment at x = 0 and the target point at height ${c.toFixed(2)}.`}>
          <line x1={LEFT} x2={PW} y1={sy(0)} y2={sy(0)} stroke={INK.grid} />
          <rect x={LEFT} y={sy(1)} width={Math.max(0, sx(denseBelow) - LEFT)} height={sy(-1) - sy(1)} fill={INK.space} opacity={0.35} />
          <path d={d} fill="none" stroke={INK.space} strokeWidth={1} />
          <line x1={LEFT} x2={LEFT} y1={sy(1)} y2={sy(-1)} stroke={INK.path} strokeWidth={4} />
          <circle cx={LEFT} cy={sy(c)} r={6} fill={INK.highlight} />
          <line x1={LEFT} x2={PW - 10} y1={sy(c)} y2={sy(c)} stroke={INK.highlight} strokeDasharray="3 5" strokeWidth={1} opacity={0.6} />
          <text x={LEFT + 6} y={14} fontSize={10} fill={INK.dim}>
            <SvgMathText>{`x from 0 to ${widthLabel(width)}`}</SvgMathText>
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Zoom towards the segment" value={zoom} min={0} max={8} step={0.1} displayValue={`×10^${zoom.toFixed(1)}`} onValueChange={setZoom} />
          <LabeledSlider label="Target point on the segment, height" value={c} min={-1} max={1} step={0.01} displayValue={c.toFixed(2)} onValueChange={setC} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={periodsDrawn} label="Waves drawn in this window" />
          <DemoStat value={crossings > 1e9 ? `${(crossings / 1e9).toFixed(1)} billion` : crossings.toLocaleString('en-GB')} label="Times the curve crosses the yellow height here (x ≥ 10⁻¹²)" />
          <DemoStat value={`${lo.toFixed(2)} to ${hi.toFixed(2)}`} label="Height of the path over this last stretch" />
          <DemoStat value={worstGap.toFixed(2)} label="Furthest the path strays from the target here" alarming={worstGap > 0.5} />
        </div>
        <DemoCallout tone={worstGap > 0.2 ? 'rose' : undefined}>
          Every window, however narrow, still holds whole waves running from −1 to 1, so the curve comes within any distance of the yellow point: no open set separates
          the curve from the segment, and the union is <strong>connected</strong>. But a path along the curve, heading for the segment, spends this last stretch swinging
          between {lo.toFixed(2)} and {hi.toFixed(2)}, up to {worstGap.toFixed(2)} away from its target. Zooming never makes that settle, so the path has no limit and never
          arrives: the space is not <strong>path-connected</strong>.
        </DemoCallout>
        <DemoNote>
          The curve is drawn by sampling evenly in 1/x, 24 points per wave, for up to {MAX_PERIODS} waves; nearer to the segment the waves are thinner than a pixel and are
          shown as a shaded band. The crossing count is exact: the solutions of sin(1/x) = c with x between 10⁻¹² and the window’s width.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
