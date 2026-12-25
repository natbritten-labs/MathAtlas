'use client';

import React, { useMemo, useState } from 'react';
import { zeroSet } from '@/lib/schanuel/functions';
import { Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, OptionGroup, Plot, Stat, Verdict, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const W = Math.exp(-1);
/** For each c, is there an x? `f` is 0 on the curve; `ends` are the exact places where the shadow starts or stops. */
const SETS = [
  { id: 'line', label: 'e^x = c·x', tame: true, f: (c: number, x: number) => Math.exp(x) - c * x, inside: (c: number) => c < 0 || c >= Math.E, ends: () => [0, Math.E], pieces: 2 },
  { id: 'lambert', label: 'x·e^x = c', tame: true, f: (c: number, x: number) => x * Math.exp(x) - c, inside: (c: number) => c >= -W, ends: () => [-W], pieces: 1 },
  { id: 'gap', label: 'x^2 = e^c − 5c', tame: true, f: (c: number, x: number) => x * x - Math.exp(c) + 5 * c, inside: (c: number) => Math.exp(c) >= 5 * c, ends: () => [0.2591711018190738, 2.5426413577735265], pieces: 2 },
  { id: 'sine', label: 'x^2 = sin c', tame: false, f: (c: number, x: number) => x * x - Math.sin(c), inside: (c: number) => Math.sin(c) >= 0, ends: (h: number) => Array.from({ length: 2 * Math.ceil(h / Math.PI) + 1 }, (_, k) => (k - Math.ceil(h / Math.PI)) * Math.PI), pieces: Infinity },
] as const;

/** Project a curve onto a line. With exponentials the shadow has finitely many pieces; with sine it may not. */
export function TameAndWild() {
  const [id, setId] = useState<(typeof SETS)[number]['id']>('gap');
  const [half, setHalf] = useState(8);
  const set = SETS.find((s) => s.id === id)!;
  const height = id === 'sine' ? 2.2 : 8;
  const segments = useMemo(() => zeroSet(set.f, [-half, half], [-height, height], Math.max(160, Math.min(900, Math.round(half * 14))), 120), [set, half, height]);
  const cuts = [-half, ...set.ends(half).filter((v) => v > -half && v < half), half];
  const pieces = cuts.slice(1).map((b, i) => [cuts[i], b] as const).filter(([a, b]) => set.inside((a + b) / 2));
  return (
    <DemoFrame>
      <Board>
        <Plot height={330} left={34} label={`The curve ${set.label} and its shadow on the c axis, in ${pieces.length} pieces`} x={[-half, half]} y={[-height * 1.32, height]} yTicks={id === 'sine' ? [-2, -1, 0, 1, 2] : [-8, -4, 0, 4, 8]} xLabel="c" yLabel="x">
          {(s) => (
            <g>
              {pieces.map(([a, b]) => <rect key={a} x={s.x(a)} width={Math.max(1, s.x(b) - s.x(a))} y={s.y(height)} height={s.y(-height * 1.06) - s.y(height)} fill={INK.input} opacity={0.12} />)}
              <path d={segments.map(([a, b, c, d]) => `M${s.x(a).toFixed(1)} ${s.y(b).toFixed(1)}L${s.x(c).toFixed(1)} ${s.y(d).toFixed(1)}`).join('')} stroke={INK.path} strokeWidth={2.4} fill="none" />
              <rect x={s.box.left} width={s.box.right - s.box.left} y={s.y(-height * 1.1)} height={s.y(-height * 1.26) - s.y(-height * 1.1)} fill={INK.faint} />
              {pieces.map(([a, b]) => <rect key={a} x={s.x(a)} width={Math.max(1.5, s.x(b) - s.x(a))} y={s.y(-height * 1.1)} height={s.y(-height * 1.26) - s.y(-height * 1.1)} fill={INK.input} />)}
            </g>
          )}
        </Plot>
        <Key items={[[INK.path, <React.Fragment key="c">{withMath(set.label)}</React.Fragment>], [INK.input, 'its shadow: every c for which some x exists']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Curve" value={id} onValueChange={setId} options={SETS.map((s) => ({ value: s.id, label: withMath(s.label) }))} />
        <LabeledSlider label="Show c up to" value={half} min={3} max={60} step={1} onValueChange={setHalf} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={`${pieces.length}`} label="pieces of shadow in view" />
          <Stat value={set.tame ? `${set.pieces}` : 'no limit'} label="pieces in all" />
        </div>
        <DemoCallout>
          {set.tame ? (
            <><Verdict good>Tame.</Verdict> However far you zoom out, no more pieces appear. Alex Wilkie’s theorem of 1996 says that this holds for every shadow of every set you can define with polynomials and the real exponential.</>
          ) : (
            <><Verdict good={false}>Wild.</Verdict> Zoom out and the pieces keep coming. Such a set lets you define the whole numbers, and then questions about it include all of arithmetic, which no computer program can decide.</>
          )}
        </DemoCallout>
        <DemoNote>“Is there an x with …” is the same as asking for a shadow. The ends of the pieces shown here come from exact formulas or were worked out to full precision, not read off from the picture.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
