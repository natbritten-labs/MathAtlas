'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Axes, PixelSvg, linear, niceTicks } from '@/components/CollatzConjecture/shared/chart';
import { settleCurve, type SettlePoint } from '@/lib/computers/adders';
import { INK } from '../shared/palette';

/**
 * Ripple carry against carry lookahead, measured. Both adders are built gate by gate for each
 * width from 2 to 64 bits and simulated; the settle time after the operands change is plotted
 * against the width on a doubling scale. Ripple grows by two gate delays per bit; the
 * parallel-prefix (Kogge–Stone) lookahead adder by a constant per doubling, at the price of
 * more gates.
 */

const WIDTHS = [2, 4, 8, 16, 32, 64];
const RIPPLE = '#fbbf24';
const LOOK = '#38bdf8';

type Measure = 'worst' | 'typical' | 'gates';

export function LookaheadDemo() {
  const [measure, setMeasure] = useState<Measure>('worst');
  const [k, setK] = useState(4);
  const data = useMemo(() => ({ ripple: settleCurve('ripple', WIDTHS, 6), look: settleCurve('lookahead', WIDTHS, 6) }), []);
  const pick = (p: SettlePoint) => (measure === 'gates' ? p.gates : measure === 'worst' ? p.worst : p.typical);
  const r = data.ripple[k];
  const l = data.look[k];
  const n = WIDTHS[k];
  const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));

  let callout: React.ReactNode;
  if (measure === 'gates')
    callout = (
      <>
        Speed costs hardware. At {n} bits the ripple adder uses {r.gates} gates, five per bit, while the lookahead adder uses {l.gates}, about{' '}
        {(l.gates / r.gates).toFixed(1)} times as many, because every round of the prefix tree adds gates across the whole width. Its gate count grows like n log n.
      </>
    );
  else
    callout = (
      <>
        At {n} bits the ripple adder takes <strong style={{ color: RIPPLE }}>{fmt(pick(r))}</strong> gate delays {measure === 'worst' ? 'in the worst case' : 'on average for random operands'}, and the
        lookahead adder <strong style={{ color: LOOK }}>{fmt(pick(l))}</strong>.{' '}
        {measure === 'worst'
          ? `Doubling the width from ${WIDTHS[Math.max(1, k) - 1]} to ${WIDTHS[Math.max(1, k)]} bits adds ${data.ripple[Math.max(1, k)].worst - data.ripple[Math.max(1, k) - 1].worst} delays to ripple but only ${data.look[Math.max(1, k)].worst - data.look[Math.max(1, k) - 1].worst} to lookahead: one more round of combining carries.`
          : 'Random sums rarely carry all the way, so the ripple adder usually finishes sooner than its worst case; but the clock has to allow for the worst case every time.'}
      </>
    );

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <PixelSvg height={280} label={`Settle time against adder width for ripple-carry and carry-lookahead adders`}>
          {(w, h) => {
            const box = { left: 48, right: w - 14, top: 16, bottom: h - 40 };
            const ymax = Math.max(...data.ripple.map(pick), ...data.look.map(pick)) * 1.08;
            const x = linear(0, WIDTHS.length - 1, box.left + 10, box.right - 10);
            const y = linear(0, ymax, box.bottom, box.top);
            const path = (ps: SettlePoint[]) => ps.map((p, i) => `${i ? 'L' : 'M'} ${x(i).toFixed(1)} ${y(pick(p)).toFixed(1)}`).join(' ');
            return (
              <g>
                <Axes
                  box={box}
                  x={x}
                  y={y}
                  xTicks={WIDTHS.map((_, i) => i)}
                  yTicks={niceTicks(0, ymax, 5)}
                  formatX={(i) => String(WIDTHS[i] ?? '')}
                  xLabel="adder width in bits (each step doubles)"
                  yLabel={measure === 'gates' ? 'gates' : 'gate delays'}
                />
                <line x1={x(k)} x2={x(k)} y1={box.top} y2={box.bottom} stroke={INK.machine} strokeDasharray="4 3" />
                <path d={path(data.ripple)} fill="none" stroke={RIPPLE} strokeWidth={2.4} />
                <path d={path(data.look)} fill="none" stroke={LOOK} strokeWidth={2.4} />
                {data.ripple.map((p, i) => (
                  <circle key={`r${i}`} cx={x(i)} cy={y(pick(p))} r={i === k ? 5.5 : 3.5} fill={RIPPLE} />
                ))}
                {data.look.map((p, i) => (
                  <circle key={`l${i}`} cx={x(i)} cy={y(pick(p))} r={i === k ? 5.5 : 3.5} fill={LOOK} />
                ))}
                <g fontSize={12} fontFamily="ui-monospace, monospace">
                  <rect x={box.left + 10} y={box.top + 18} width={10} height={10} fill={RIPPLE} />
                  <text x={box.left + 26} y={box.top + 27} fill={INK.text}>
                    ripple carry
                  </text>
                  <rect x={box.left + 10} y={box.top + 36} width={10} height={10} fill={LOOK} />
                  <text x={box.left + 26} y={box.top + 45} fill={INK.text}>
                    carry lookahead
                  </text>
                </g>
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup<Measure>
          aria-label="Measure"
          value={measure}
          onValueChange={setMeasure}
          options={[
            { value: 'worst', label: 'Worst-case delay' },
            { value: 'typical', label: 'Average delay' },
            { value: 'gates', label: 'Gate count' },
          ]}
        />
        <LabeledSlider label="Width" value={k} min={0} max={WIDTHS.length - 1} displayValue={`${n} bits`} onValueChange={(v) => setK(Math.round(v))} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={r.worst} label="ripple, worst delay" />
          <DemoStat value={l.worst} label="lookahead, worst delay" />
          <DemoStat value={r.gates} label="ripple gates" />
          <DemoStat value={l.gates} label="lookahead gates" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Every point is a gate-level simulation with one time unit per gate. Worst case: A all ones, B zero, carry in rising. Average: six changes between seeded random operand
          pairs.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
