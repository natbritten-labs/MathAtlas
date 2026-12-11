'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { INK } from '@/components/Topology/shared/palette';
import { CANTOR_MAX_DEPTH, cantorFunction, cantorIntervals, cantorLength, rationalInCantor, ternaryDigits, ternaryOfRational } from '@/lib/topology/cantor';
import { svgPoint } from '@/components/Topology/WindingNumbers/svgPointer';

/**
 * Build the Cantor set step by step, zoom in to see the same picture again, and read the ternary
 * expansion of a point: it survives exactly when it can be written with the digits 0 and 2 alone.
 */

const W = 600;
const ROW = 16;
const GAP = 8;
const RATIONALS: { value: string; label: string; p: number; q: number }[] = [
  { value: '1/4', label: '¼', p: 1, q: 4 },
  { value: '3/4', label: '¾', p: 3, q: 4 },
  { value: '1/10', label: '1/10', p: 1, q: 10 },
  { value: '1/3', label: '⅓', p: 1, q: 3 },
  { value: '1/2', label: '½', p: 1, q: 2 },
  { value: '5/9', label: '5/9', p: 5, q: 9 },
];

const digitsText = (prefix: number[], period: number[]) => `0.${prefix.join('')}${period.length ? `(${period.join('')}) repeating` : ''}`;

export function CantorSet() {
  const [depth, setDepth] = useState(5);
  const [zoom, setZoom] = useState(0);
  const [picked, setPicked] = useState<number>(0.25);
  const [rational, setRational] = useState<string>('1/4');
  const [showStair, setShowStair] = useState(false);

  const view = Math.pow(3, -zoom);
  const levels = useMemo(() => Array.from({ length: depth + 1 }, (_, k) => cantorIntervals(k)), [depth]);
  const H = (depth + 1) * (ROW + GAP) + 30;
  const sx = (x: number) => 10 + (x / view) * (W - 20);

  const rat = RATIONALS.find((r) => r.value === rational);
  const exact = rat ? ternaryOfRational(rat.p, rat.q) : null;
  const member = rat ? rationalInCantor(rat.p, rat.q) : null;
  const { digits, removedAt } = ternaryDigits(picked, 14);

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const [px] = svgPoint(e, W, H);
    if (!Number.isFinite(px)) return;
    const x = ((px - 10) / (W - 20)) * view;
    if (x >= 0 && x <= view) {
      setPicked(x);
      setRational('');
    }
  };

  const stair = useMemo(() => {
    const pts: string[] = [];
    for (let k = 0; k <= 600; k++) {
      const x = (k / 600) * view;
      pts.push(`${k ? 'L' : 'M'}${(10 + (k / 600) * (W - 20)).toFixed(1)},${(190 - 170 * Math.pow(2, zoom) * cantorFunction(x, depth + 8)).toFixed(1)}`);
    }
    return pts.join('');
  }, [view, depth, zoom]);

  const pickedX = rat ? rat.p / rat.q : picked;
  let message: string;
  if (rat && exact) {
    const ones = exact.prefix.includes(1) || exact.period.includes(1);
    const verdict = !member
      ? 'It needs the digit 1, so it lies in a removed middle third.'
      : ones
        ? 'Its final digit 1 can be rewritten as 0222…, so it can be written with 0s and 2s alone: it is in the Cantor set, at the end of a removed gap.'
        : exact.period.length
          ? 'Only 0s and 2s, repeating for ever: it is in the Cantor set, but it is not the end of any removed gap. The Cantor set holds far more than the endpoints.'
          : 'Only 0s and 2s: it is in the Cantor set.';
    message = `${rat.value} in base 3 is ${digitsText(exact.prefix, exact.period)}. ${verdict}`;
  } else
    message =
      removedAt === null
        ? `This point’s first 14 ternary digits avoid 1, so it survives the first 14 steps.`
        : `This point’s ternary digit ${removedAt} is a 1 (with more digits after it), so it falls in a middle third removed at step ${removedAt}.`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="block touch-none rounded" style={{ background: INK.background }} role="img" aria-label="The steps of the Cantor set as rows of violet bars, with the picked point marked in yellow" onPointerDown={onDown}>
          {levels.map((ivs, k) => {
            const y = 10 + k * (ROW + GAP);
            const d = ivs
              .filter(([a, b]) => b >= 0 && a <= view)
              .map(([a, b]) => `M${sx(a).toFixed(2)},${y}h${Math.max(0.6, sx(b) - sx(a)).toFixed(2)}v${ROW}h${(-Math.max(0.6, sx(b) - sx(a))).toFixed(2)}Z`)
              .join('');
            return <path key={k} d={d} fill={INK.space} fillOpacity={0.35 + (0.65 * k) / Math.max(1, depth)} />;
          })}
          {pickedX <= view && <line x1={sx(pickedX)} x2={sx(pickedX)} y1={4} y2={H - 22} stroke={INK.highlight} strokeWidth={1.5} />}
          <text x={10} y={H - 6} fontSize={11} fill={INK.dim}>
            0
          </text>
          <text x={W - 10} y={H - 6} fontSize={11} textAnchor="end" fill={INK.dim}>
            {zoom === 0 ? '1' : `1/${3 ** zoom}`}
          </text>
        </svg>
        {showStair && (
          <svg viewBox={`0 0 ${W} 200`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The Cantor function, a staircase in amber climbing from 0 to 1">
            <path d={stair} fill="none" stroke={INK.image} strokeWidth={1.8} />
            <text x={14} y={16} fontSize={11} fill={INK.dim}>
              Cantor function: flat on every removed gap, yet climbing from 0 to {zoom === 0 ? '1' : `1/${2 ** zoom}`} (drawn to full height)
            </text>
          </svg>
        )}
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={(2 ** depth).toLocaleString()} label="intervals left" />
          <DemoStat value={cantorLength(depth).toPrecision(4)} label="total length (2/3)ⁿ" />
          <DemoStat value={rat && exact ? digitsText(exact.prefix, exact.period).replace(' repeating', '…') : `0.${digits.join('')}…`} label={`${rat ? rat.value : picked.toFixed(6)} in base 3`} />
        </div>
        <DemoCallout tone={rat ? (member ? 'emerald' : 'rose') : removedAt === null ? 'emerald' : 'rose'}>{message}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="steps" value={depth} min={0} max={CANTOR_MAX_DEPTH} onValueChange={setDepth} />
          <LabeledSlider label="zoom into the left end (×3 each)" value={zoom} min={0} max={4} onValueChange={setZoom} displayValue={`×${3 ** zoom}`} />
        </div>
        <OptionGroup aria-label="Exact point" options={RATIONALS.map(({ value, label }) => ({ value, label }))} value={rational} onValueChange={setRational} />
        <ToggleButton pressed={showStair} onPressedChange={setShowStair}>
          Show the Cantor function
        </ToggleButton>
        <DemoNote>
          Click the bars to pick any point (its digits are computed in floating point), or choose an exact fraction (computed by long division in base 3).
          Zoomed in by 3 the left third looks exactly like the whole: the set is made of two copies of itself at a third of the size.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
