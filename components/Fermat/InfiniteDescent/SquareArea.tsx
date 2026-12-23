'use client';

import React, { useCallback, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { triangleFactors } from '@/lib/fermat/descent';
import { num } from '@/lib/fermat/text';
import { CellGrid } from '../shared/CellGrid';
import { Board, Ink, Key, PixelSvg } from '../shared/Kit';
import { INK } from '../shared/palette';

const SIZE = 50;
const SHADES = ['rgba(148,163,184,0.16)', 'rgba(56,189,248,0.35)', 'rgba(56,189,248,0.8)', INK.data, INK.z];

/** Right triangles from Euclid's formula, coloured by how many of the four coprime factors of the area are squares. */
export function SquareArea() {
  const [pick, setPick] = useState({ x: 25, y: 24 });
  const t = triangleFactors(pick.x, pick.y);
  const colour = useCallback((m: number, n: number) => {
    const f = triangleFactors(m, n);
    return f ? SHADES[f.squares] : null;
  }, []);

  const callout = t
    ? `The area is ${t.factors.map((f) => f.value).join(' × ')} = ${num(t.area)}. No two of these factors share a prime, so the area is a square only if all four are. ${
        t.squares === 3 ? 'Three are. That is as close as any triangle gets.' : `Here ${['none is', 'one is', 'two are'][t.squares] ?? 'all four are'}.`
      }`
    : pick.x <= pick.y
      ? 'Euclid’s formula needs m larger than n.'
      : 'This pair gives a triangle whose sides share a factor. Scale it down and it appears elsewhere in the grid.';

  return (
    <DemoFrame>
      <Board>
        <div className="grid gap-4 md:grid-cols-2">
          <CellGrid count={SIZE} colour={colour} picked={pick} onPick={(x, y) => setPick({ x, y })} label={`Pairs m, n up to ${SIZE}, coloured by the number of square factors in the area of their right triangle.`} max={340} axes={['m', 'n']} />
          <PixelSvg height={(w) => (t ? Math.min(300, 64 + Math.max(24, ((w - 90) * t.legs[0]) / t.legs[1])) : 100)} label={t ? `Right triangle with legs ${t.legs[0]} and ${t.legs[1]}.` : 'No triangle for this pair.'}>
            {(w, h) => {
              if (!t) return <text x={w / 2} y={h / 2} textAnchor="middle" fontSize={12} fill={INK.dim}>no primitive triangle here</text>;
              const [A, B] = t.legs;
              const s = Math.min((w - 90) / B, (h - 60) / A);
              const [bw, bh] = [Math.max(3, B * s), Math.max(3, A * s)];
              const x0 = (w - bw) / 2 + 20;
              const y0 = (h + bh) / 2 - 8;
              return (
                <>
                  <path d={`M${x0},${y0}h${bw}L${x0},${y0 - bh}Z`} fill={t.squares === 4 ? INK.z : 'rgba(56,189,248,0.25)'} stroke={INK.x} strokeWidth={2} />
                  <text x={x0 + bw / 2} y={y0 + 18} textAnchor="middle" fontSize={12} fill={INK.text}>{num(B)}</text>
                  <text x={x0 - 6} y={y0 - bh / 2 + 4} textAnchor="end" fontSize={12} fill={INK.text}>{num(A)}</text>
                  <text x={w / 2} y={14} textAnchor="middle" fontSize={12} fill={INK.z}>hypotenuse {num(t.hypotenuse)}</text>
                </>
              );
            }}
          </PixelSvg>
        </div>
        <Key items={[[SHADES[0], 'no square factor'], [SHADES[1], 'one'], [SHADES[2], 'two'], [SHADES[3], 'three'], [SHADES[4], 'four: never']]} />
        {t && (
          <p className="flex flex-wrap justify-center gap-x-5 gap-y-1 font-serif text-base">
            {t.factors.map((f) => (
              <span key={f.name}>
                {f.name} = <Ink c={f.square ? INK.z : INK.fails}>{f.value}{f.square ? ` = ${Math.sqrt(f.value)}²` : ''}</Ink>
              </span>
            ))}
          </p>
        )}
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="m (across)" value={pick.x} min={2} max={SIZE} onValueChange={(x) => setPick((p) => ({ ...p, x }))} />
          <LabeledSlider label="n (up)" value={pick.y} min={1} max={SIZE} onValueChange={(y) => setPick((p) => ({ ...p, y }))} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={t ? num(t.area) : '—'} label="area" tone="cyan" />
          <DemoStat value={t ? Math.sqrt(t.area).toFixed(4) : '—'} label="its square root" tone="amber" />
        </div>
        <DemoCallout tone={t?.squares === 3 ? 'amber' : 'emerald'}>{callout}</DemoCallout>
        <DemoNote>The grid shows m and n up to {SIZE}. That there is no green cell anywhere, however far the grid runs, is Fermat’s theorem and not something the grid can show.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
