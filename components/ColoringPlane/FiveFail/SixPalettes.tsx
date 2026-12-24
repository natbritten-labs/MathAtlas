'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { checkWord, paletteOf, surveyWords } from '@/lib/coloring-plane/palettes';
import { Board, PaintKey, Plane, whole } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

/** Six directions, sixty degrees apart, each with a pair of colors. Two rules, and no way to meet both. */
export function SixPalettes() {
  const [word, setWord] = useState<number[]>([0, 1, 2, 3, 2, 1]);
  const { neighbors, opposites } = checkWord(word);
  const survey = useMemo(() => surveyWords(), []);
  const broken = neighbors.length + opposites.length;
  const spot = (i: number, r = 1): [number, number] => [r * Math.cos((i * Math.PI) / 3), r * Math.sin((i * Math.PI) / 3)];
  const turn = (i: number) => setWord((w) => w.map((p, j) => (j === i ? (p + 1) % 5 : p)));
  return (
    <DemoFrame>
      <Board>
        <Plane height={340} span={[2.9, 2.75]} label={`Six pairs of colors around a circle: ${word.map((p) => paletteOf(p).map((c) => c + 1).join(' and ')).join('; ')}`}>
          {(v) => (
            <g>
              <circle cx={v.x(0)} cy={v.y(0)} r={v.unit} fill="none" stroke={INK.faint} strokeWidth={1.5} />
              {[0, 1, 2, 3, 4, 5].map((i) => {
                const [a, b] = [spot(i), spot((i + 1) % 6)];
                const bad = neighbors.includes(i);
                return <line key={i} x1={v.x(a[0])} y1={v.y(a[1])} x2={v.x(b[0])} y2={v.y(b[1])} stroke={bad ? INK.bad : INK.good} strokeWidth={bad ? 5 : 2.5} />;
              })}
              {[0, 1, 2].map((i) => {
                const [a, b] = [spot(i, 0.78), spot(i + 3, 0.78)];
                const bad = opposites.includes(i);
                return <line key={`o${i}`} x1={v.x(a[0])} y1={v.y(a[1])} x2={v.x(b[0])} y2={v.y(b[1])} stroke={bad ? INK.bad : INK.good} strokeWidth={bad ? 5 : 2.5} strokeDasharray="7 6" />;
              })}
              {word.map((p, i) => {
                const [x, y] = spot(i);
                return (
                  <g key={i} transform={`translate(${v.x(x)} ${v.y(y)})`} role="button" tabIndex={0} aria-label={`Direction ${i + 1}: colors ${paletteOf(p).map((c) => c + 1).join(' and ')}. Press for the next pair`} onClick={() => turn(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turn(i); } }} style={{ cursor: 'pointer' }}>
                    <rect x={-31} y={-19} width={62} height={38} rx={8} fill={INK.background} stroke={INK.slate} strokeWidth={1.5} />
                    {paletteOf(p).map((c, j) => (
                      <g key={j} transform={`translate(${j ? 14 : -14} 0)`}>
                        <circle r={12} fill={PAINTS[c]} />
                        <text textAnchor="middle" dy="0.36em" fontSize={13} fontWeight={700} fill={INK.background}>{c + 1}</text>
                      </g>
                    ))}
                  </g>
                );
              })}
            </g>
          )}
        </Plane>
        <PaintKey count={5} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {[0, 1, 2, 3, 4, 5].map((i) => <ActionButton key={i} onClick={() => turn(i)}>Change pair {i + 1}</ActionButton>)}
          <ActionButton onClick={() => setWord([0, 1, 2, 3, 2, 1])}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={neighbors.length} label="neighbors that share a color (solid lines; should be 0)" alarming={neighbors.length > 0} />
          <DemoStat value={opposites.length} label="opposites that share none (dashed lines; should be 0)" alarming={opposites.length > 0} />
        </div>
        <DemoCallout tone={broken === 1 ? 'amber' : 'rose'}>
          {broken === 1 ? 'One rule broken: nobody can do better. ' : `${broken} lines are rose. `}
          Neighboring directions are one unit apart on the circle, so their pairs may share no color. Opposite directions must share one. Of all {whole(survey.total)} ways to fill in the six pairs, {survey.neighborsFine} obey the first rule and {survey.perfect ? survey.perfect : 'none'} obeys both.
        </DemoCallout>
        <DemoNote>Direction 1 points right, and the rest follow counterclockwise. The five pairs are 1 and 3, 2 and 4, 3 and 5, 4 and 1, 5 and 2: the only ones that can turn up when five borders meet in a ring. That opposite directions must share a color comes from the geometry of the borders, in section 8.2 of the manuscript.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
