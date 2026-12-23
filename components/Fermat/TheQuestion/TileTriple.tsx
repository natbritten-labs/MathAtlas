'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { euclid } from '@/lib/fermat/triples';
import { gcdNumber } from '@/lib/abc/bigint';
import { Board, Ink, Key, PixelSvg } from '../shared/Kit';
import { INK } from '../shared/palette';

/**
 * a² + b² = c² in tiles, for every triple of Euclid's formula. Take an a × a square out of a c × c one.
 * The L that is left is c − a = 2n² wide; straightened out it is a 2n² by 2m² strip, which cuts into mn
 * blocks of 2n by 2m, and those restack into a square of side b = 2mn.
 */
type Stage = 'l' | 'strip' | 'square';

export function TileTriple() {
  const [m, setM] = useState(3);
  const [nWanted, setN] = useState(2);
  const [stage, setStage] = useState<Stage>('l');
  const n = Math.min(nWanted, m - 1);
  const { a, b, c, primitive } = euclid(m, n);
  const g = gcdNumber(m, n);

  const callout =
    stage === 'l'
      ? `The big square has ${c} × ${c} = ${c * c} tiles. Take out the blue ${a} × ${a} square and ${c * c - a * a} tiles are left, in an orange L that is ${c - a} wide. Is that a square number? Straighten it and see.`
      : stage === 'strip'
        ? `Straightened out, the L is a strip ${2 * n * n} high and ${2 * m * m} long. It cuts exactly into ${n} × ${m} blocks, each ${2 * n} by ${2 * m}. Because both cuts come out whole, the blocks can be restacked.`
        : `The same ${m * n} blocks stack into a ${b} × ${b} square, so ${a}² + ${b}² = ${c}² with no tile left over. ${
            primitive
              ? 'Every triple without a common factor comes from some m and n in this way, so there are infinitely many and we have a formula for all of them.'
              : `Here all three numbers share a factor${g > 1 ? `, because m and n do` : ' of 2, because m and n are both odd'}. It is a smaller triple scaled up.`
          }`;

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={(w) => Math.min(340, w * 0.86)} label={`${a} squared plus ${b} squared equals ${c} squared, as tiles.`}>
          {(w, h) => {
            const span = Math.max(c, 2 * m * m);
            const u = Math.min((w - 8) / (stage === 'strip' ? span : c), (h - 8) / c);
            const x0 = (w - (stage === 'strip' ? 2 * m * m : stage === 'l' ? c : b) * u) / 2;
            const y0 = (h - (stage === 'strip' ? 2 * n * n : stage === 'l' ? c : b) * u) / 2;
            const grid = (gx: number, gy: number, cols: number, rows: number) =>
              u < 3 ? null : (
                <path
                  d={[...Array(cols + 1)].map((_, i) => `M${gx + i * u},${gy}v${rows * u}`).join('') + [...Array(rows + 1)].map((_, i) => `M${gx},${gy + i * u}h${cols * u}`).join('')}
                  stroke={INK.background}
                  strokeWidth={u < 6 ? 0.5 : 1}
                />
              );
            if (stage === 'l')
              return (
                <>
                  <rect x={x0} y={y0} width={c * u} height={c * u} fill={INK.y} opacity={0.85} />
                  <rect x={x0} y={y0 + (c - a) * u} width={a * u} height={a * u} fill={INK.x} />
                  {grid(x0, y0, c, c)}
                  <text x={x0 + (a * u) / 2} y={y0 + (c - a) * u + (a * u) / 2 + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill={INK.background}>
                    {a}²
                  </text>
                </>
              );
            // Block (i, j): column i of the strip, row j. The square takes the blocks n to a row.
            return [...Array(m * n)].map((_, k) => {
              const i = k % m;
              const j = Math.floor(k / m);
              const across = stage === 'strip' ? i : j;
              const down = stage === 'strip' ? j : i;
              const [bx, by] = [x0 + across * 2 * m * u, y0 + down * 2 * n * u];
              return (
                <g key={k}>
                  <rect x={bx} y={by} width={2 * m * u} height={2 * n * u} fill={INK.y} opacity={0.5 + (0.5 * (i + 1)) / m} />
                  {grid(bx, by, 2 * m, 2 * n)}
                  <rect x={bx} y={by} width={2 * m * u} height={2 * n * u} fill="none" stroke={INK.text} strokeWidth={1.2} />
                </g>
              );
            });
          }}
        </PixelSvg>
        <p className="text-center font-serif text-lg">
          <Ink c={INK.x}>{a}²</Ink> + <Ink c={INK.y}>{b}²</Ink> = <Ink c={INK.z}>{c}²</Ink>
        </p>
        <Key items={[[INK.x, `a = m² − n² = ${a}`], [INK.y, `b = 2mn = ${b}`], [INK.z, `c = m² + n² = ${c}`]]} />
      </Board>
      <DemoControls>
        <OptionGroup
          aria-label="Stage of the rearrangement"
          options={[
            { value: 'l', label: 'Take a² out of c²' },
            { value: 'strip', label: 'Straighten the L' },
            { value: 'square', label: 'Restack as b²' },
          ]}
          value={stage}
          onValueChange={setStage}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="m" value={m} min={2} max={7} onValueChange={setM} />
          <LabeledSlider label="n (less than m)" value={n} min={1} max={6} onValueChange={(v) => setN(Math.min(v, m - 1))} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={a * a} label="tiles in a²" tone="cyan" />
          <DemoStat value={b * b} label="tiles in b²" tone="orange" />
          <DemoStat value={c * c} label="tiles in c²" />
        </div>
        <DemoCallout tone={stage === 'square' ? 'emerald' : 'orange'}>{callout}</DemoCallout>
        <DemoNote>The restacking works for every m and n, so the picture is a proof of the formula and not only a check of one case. Each block keeps its shade as it moves.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
