'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type SeamDomain, arcPreimage, inverseStretch, unwrap, wrap } from '@/lib/topology/epsilonDelta';
import { INK } from '../shared/palette';

/**
 * Wrapping an interval round the circle, t ↦ (cos 2πt, sin 2πt). On [0, 1) it is a continuous
 * bijection, but its inverse tears the circle open at (1, 0): a small arc there pulls back to two
 * pieces at opposite ends of the interval.
 */

const CX = 330;
const CY = 120;
const R = 80;
const IX0 = 30;
const IX1 = 200;
const IY = 120;
const ix = (t: number) => IX0 + t * (IX1 - IX0);

const DOMAINS: { value: SeamDomain; label: string }[] = [
  { value: 'half-open', label: '[0, 1) onto the circle' },
  { value: 'open', label: '(0, 1) onto the circle minus a point' },
  { value: 'closed', label: '[0, 1] onto the circle' },
];

function arcPath(a: number, b: number): string {
  const steps = Math.max(2, Math.ceil(Math.abs(b - a) * 120));
  return Array.from({ length: steps + 1 }, (_, k) => {
    const [x, y] = wrap(a + ((b - a) * k) / steps);
    return `${k ? 'L' : 'M'}${(CX + R * x).toFixed(1)} ${(CY - R * y).toFixed(1)}`;
  }).join(' ');
}

export function SeamMap() {
  const [domain, setDomain] = useState<SeamDomain>('half-open');
  const [thetaRaw, setTheta] = useState(0);
  const [r, setR] = useState(0.4);
  const theta = Math.round(unwrap(thetaRaw) * 1000) / 1000;
  const stretch = inverseStretch(domain, theta, r);
  const pieces = arcPreimage(theta, r);
  const half = Math.min(0.5, r / (2 * Math.PI));
  const [px, py] = wrap(theta);
  const atSeam = theta === 0;
  const preimages = domain === 'closed' && atSeam ? [0, 1] : domain === 'open' && atSeam ? [] : [theta];

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox="0 0 440 240" width="100%" role="img" aria-label={`The interval wrapped round the circle. An arc of half-width ${r.toFixed(2)} around the point at ${theta.toFixed(3)} of a turn pulls back to ${pieces.length} piece${pieces.length > 1 ? 's' : ''} of the interval.`}>
          <text x={IX0} y={40} fontSize={11} fill={INK.dim}>
            {domain === 'half-open' ? '[0, 1)' : domain === 'open' ? '(0, 1)' : '[0, 1]'}
          </text>
          <line x1={ix(0)} x2={ix(1)} y1={IY} y2={IY} stroke={INK.space} strokeWidth={3} />
          <circle cx={ix(0)} cy={IY} r={5} fill={domain === 'open' ? INK.background : INK.space} stroke={INK.space} strokeWidth={2} />
          <circle cx={ix(1)} cy={IY} r={5} fill={domain === 'closed' ? INK.space : INK.background} stroke={INK.space} strokeWidth={2} />
          {pieces.map(([a, b], k) => (
            <line key={k} x1={ix(a)} x2={ix(b)} y1={IY} y2={IY} stroke={INK.image} strokeWidth={7} strokeLinecap="round" opacity={0.85} />
          ))}
          {preimages.map((t, k) => (
            <circle key={k} cx={ix(t)} cy={IY} r={6} fill={INK.highlight} />
          ))}
          <text x={ix(0)} y={IY + 22} fontSize={10} fill={INK.muted} textAnchor="middle">
            0
          </text>
          <text x={ix(1)} y={IY + 22} fontSize={10} fill={INK.muted} textAnchor="middle">
            1
          </text>
          <text x={(IX1 + CX - R) / 2} y={IY - 8} fontSize={16} fill={INK.dim} textAnchor="middle">
            →
          </text>
          <circle cx={CX} cy={CY} r={R} fill="none" stroke={INK.image} strokeWidth={3} />
          {domain === 'open' && <circle cx={CX + R} cy={CY} r={5} fill={INK.background} stroke={INK.image} strokeWidth={2} />}
          <path d={arcPath(theta - half, theta + half)} fill="none" stroke={INK.path} strokeWidth={8} strokeLinecap="round" opacity={0.8} />
          <circle cx={CX + R * px} cy={CY - R * py} r={6} fill={INK.highlight} />
          <text x={CX} y={CY + R + 26} fontSize={10} fill={INK.muted} textAnchor="middle">
            the seam is at the right, where 0 lands{domain === 'closed' ? ' (and 1)' : ''}
          </text>
        </svg>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Map" options={DOMAINS} value={domain} onValueChange={setDomain} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Point on the circle (fraction of a turn)" value={theta} min={0} max={0.999} step={0.001} displayValue={theta.toFixed(3)} onValueChange={setTheta} />
          <LabeledSlider label="Half-width of the blue arc (radians)" value={r} min={0.01} max={3} step={0.01} displayValue={r.toFixed(2)} onValueChange={setR} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={pieces.length} label="Pieces in the preimage of the arc (amber)" />
          <DemoStat value={stretch === null ? 'not in the image' : stretch.toFixed(3)} label="How far the inverse can move points near the yellow one" alarming={stretch !== null && stretch > 0.5} />
          <DemoStat value={domain === 'half-open' ? 'no' : domain === 'open' ? 'yes' : 'not a bijection'} label="Homeomorphism?" tone={domain === 'open' ? 'emerald' : undefined} />
        </div>
        <DemoCallout tone={stretch !== null && stretch > 0.5 ? 'rose' : undefined}>
          {domain === 'closed' ? (
            <>
              With both ends included, 0 and 1 land on the same point, so the map is not one-to-one and has no inverse at all. It is still continuous, and it is the
              standard way to build a circle: take [0, 1] and glue its ends.
            </>
          ) : domain === 'open' && atSeam ? (
            <>The seam point is not in the image: the map goes onto the circle with that point removed. Move the yellow point to see the inverse behave.</>
          ) : atSeam && domain === 'half-open' ? (
            <>
              At the seam the inverse tears. Points just above the yellow one come from near 0, points just below from near 1, so however small you make the blue arc,
              the inverse spreads it over almost the whole interval (by {stretch!.toFixed(3)}). The inverse is not continuous here, and the map is a continuous
              bijection that is not a homeomorphism.
            </>
          ) : domain === 'open' && pieces.length === 2 ? (
            <>
              The blue arc reaches across the missing point, so it pulls back to pieces near both ends of the interval. Shrink it until it fits on one side: at every point
              of the punctured circle some arc is small enough, so the inverse is continuous, even though how small depends on how close you are to the gap.
            </>
          ) : domain === 'half-open' && pieces.length === 2 ? (
            <>
              The blue arc reaches across the seam, so it pulls back to two pieces at opposite ends of the interval. Shrink the arc and the inverse behaves at this point;
              only at the seam itself can no arc be small enough.
            </>
          ) : (
            <>
              Away from the seam a small arc pulls back to one short piece of the interval, so the inverse is continuous here: shrinking the arc shrinks how far the
              inverse can move points. {domain === 'open' ? 'With the seam point removed this holds everywhere, so (0, 1) and the punctured circle are homeomorphic.' : 'Now move the point to 0.'}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The stretch is sampled: the page checks 801 points of the blue arc and reports the largest distance between their preimages and the yellow point’s. A
          continuous bijection from a compact space to a Hausdorff space is always a homeomorphism; [0, 1) is not compact, which is where this one escapes.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
