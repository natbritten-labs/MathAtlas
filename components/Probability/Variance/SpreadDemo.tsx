'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, PixelSvg, linear } from '@/components/CollatzConjecture/shared/chart';
import { normalise } from '@/lib/probability/chance';
import { pick, mulberry32 } from '@/lib/probability/random';
import { moments } from '@/lib/probability/variance';
import { useHoldTouch } from '@/hooks/useTouchDrag';
import { INK } from '../shared/palette';
import { fix } from '../shared/format';

/**
 * Draw a distribution on the values 0 to 10 by dragging the bars, and read off its mean, variance
 * and standard deviation. The band shows μ ± σ. Samples drawn from it give a sample mean and
 * variance that wander around the exact ones.
 */

const VALUES = Array.from({ length: 11 }, (_, i) => i);
const PRESETS: { value: string; label: string; weights: number[] }[] = [
  { value: 'middle', label: 'Bunched', weights: [0, 0, 0, 1, 4, 8, 4, 1, 0, 0, 0] },
  { value: 'flat', label: 'Flat', weights: Array(11).fill(1) },
  { value: 'ends', label: 'Both ends', weights: [8, 1, 0, 0, 0, 0, 0, 0, 0, 1, 8] },
  { value: 'skew', label: 'Skewed', weights: [9, 7, 5, 3, 2, 1, 1, 0.5, 0.3, 0.2, 0.1] },
];

export function SpreadDemo() {
  const [weights, setWeights] = useState<number[]>(PRESETS[0].weights);
  const [preset, setPreset] = useState('middle');
  const [selected, setSelected] = useState(5);
  const [seed, setSeed] = useState(1);
  const plotRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  useHoldTouch(plotRef, () => dragging.current);
  const probs = normalise(weights);
  const m = moments(VALUES, probs);
  const maxP = Math.max(0.2, ...probs) * 1.15;

  const sample = useMemo(() => {
    const rng = mulberry32(seed * 19);
    const ps = normalise(weights);
    const xs = Array.from({ length: 50 }, () => VALUES[pick(rng, ps)]);
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
    const v = xs.reduce((a, b) => a + (b - mean) ** 2, 0) / (xs.length - 1);
    return { mean, v };
  }, [seed, weights]);

  const setBar = (i: number, h: number) => {
    const next = weights.slice();
    next[i] = Math.max(0, h);
    setWeights(next);
    setPreset('custom');
  };

  let callout = `Mean μ = Σ x·P(x) = ${fix(m.mean, 2)}. Variance σ² = Σ (x − μ)²·P(x) = ${fix(m.variance, 2)}, so the standard deviation is σ = ${fix(m.sd, 2)}, in the same units as x.`;
  if (m.variance < 0.05) callout += ' Almost all the probability sits on one value: no spread at all.';
  else if (m.sd > 4) callout += ' Probability piled at both ends gives the largest spread possible on 0–10: σ can be at most 5.';
  else callout += ' Move weight away from the mean and the variance grows with the square of the distance.';
  callout += ` Fifty draws from this distribution gave a sample mean of ${fix(sample.mean, 2)} and sample variance of ${fix(sample.v, 2)}.`;

  return (
    <DemoFrame>
      <div ref={plotRef} className="p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg
          height={(w) => Math.min(260, Math.max(200, w * 0.45))}
          label={`A distribution on 0 to 10 with mean ${fix(m.mean, 2)} and standard deviation ${fix(m.sd, 2)}. Drag the bars to change it.`}
        >
          {(w, h) => {
            const b = { left: 40, right: w - 10, top: 14, bottom: h - 30 };
            const x = linear(-0.5, 10.5, b.left, b.right);
            const y = linear(0, maxP, b.bottom, b.top);
            const bw = (b.right - b.left) / 11;
            const drag = (e: React.PointerEvent<SVGRectElement>) => {
              if (e.buttons === 0 && e.type !== 'pointerdown') return;
              const svg = e.currentTarget.ownerSVGElement!;
              const box = svg.getBoundingClientRect();
              const px = ((e.clientX - box.left) / box.width) * w;
              const py = ((e.clientY - box.top) / box.height) * h;
              const i = Math.max(0, Math.min(10, Math.round(linear(b.left, b.right, -0.5, 10.5)(px))));
              const p = Math.max(0, Math.min(maxP, linear(b.bottom, b.top, 0, maxP)(py)));
              setSelected(i);
              // Set this bar so that, after normalising, it has probability p (other bars keep their ratios).
              const others = weights.reduce((s, v, j) => (j === i ? s : s + v), 0);
              const target = p >= 0.999 || others === 0 ? 1 : (p * others) / (1 - p);
              setBar(i, target);
            };
            return (
              <>
                <rect x={x(m.mean - m.sd)} y={b.top} width={Math.max(0, x(m.mean + m.sd) - x(m.mean - m.sd))} height={b.bottom - b.top} fill={INK.exact} fillOpacity={0.1} />
                <line x1={x(m.mean)} x2={x(m.mean)} y1={b.top} y2={b.bottom} stroke={INK.exact} strokeWidth={2} />
                <text x={x(m.mean)} y={b.top - 2} fontSize={FONT.tick} fill={INK.exact} textAnchor="middle">
                  μ
                </text>
                {VALUES.map((v, i) => (
                  <g key={v}>
                    <rect x={x(v) - bw * 0.38} y={y(probs[i])} width={bw * 0.76} height={Math.max(0, b.bottom - y(probs[i]))} fill={i === selected ? INK.pick : INK.sim} fillOpacity={0.85} />
                    <text x={x(v)} y={b.bottom + 14} fontSize={FONT.tick} fill={INK.dim} textAnchor="middle">
                      {v}
                    </text>
                  </g>
                ))}
                <line x1={b.left} x2={b.right} y1={b.bottom} y2={b.bottom} stroke={INK.axis} />
                <text x={(b.left + b.right) / 2} y={h - 3} fontSize={FONT.tick} fill={INK.dim} textAnchor="middle">
                  shaded band: μ ± σ · drag a bar to reshape
                </text>
                <rect
                  x={b.left}
                  y={b.top}
                  width={b.right - b.left}
                  height={b.bottom - b.top}
                  fill="transparent"
                  style={{ cursor: 'ns-resize' }}
                  onPointerDown={(e) => {
                    dragging.current = true;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    drag(e);
                  }}
                  onPointerUp={() => {
                    dragging.current = false;
                  }}
                  onPointerCancel={() => {
                    dragging.current = false;
                  }}
                  onPointerMove={drag}
                />
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Preset"
          options={[...PRESETS.map((p) => ({ value: p.value, label: p.label })), { value: 'custom', label: 'Your own', disabled: preset !== 'custom' }]}
          value={preset}
          onValueChange={(v) => {
            const p = PRESETS.find((q) => q.value === v);
            if (p) {
              setWeights(p.weights);
              setPreset(v);
            }
          }}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Bar to change (keyboard)" value={selected} min={0} max={10} onValueChange={(v) => setSelected(Math.round(v))} />
          <LabeledSlider
            label={`Weight of bar ${selected}`}
            value={weights[selected]}
            min={0}
            max={10}
            step={0.1}
            displayValue={fix(probs[selected], 3)}
            onValueChange={(v) => setBar(selected, v)}
          />
        </div>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>Draw 50 new samples</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fix(m.mean, 3)} label="mean μ" tone="cyan" />
          <DemoStat value={fix(m.variance, 3)} label="variance σ²" tone="cyan" />
          <DemoStat value={fix(m.sd, 3)} label="standard deviation σ" tone="cyan" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Sample variance divides by n − 1, which makes it an unbiased estimate of σ².</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
