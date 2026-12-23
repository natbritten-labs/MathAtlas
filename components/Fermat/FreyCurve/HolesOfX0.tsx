'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { glueSurface } from '@/lib/fermat/gluing';
import { Board, Key, PixelSvg } from '../shared/Kit';
import { INK, SERIES } from '../shared/palette';

const MAX = 60;

/** Glue the modular curve X₀(N) from its pieces and count its holes, which is the number of forms of level N. */
export function HolesOfX0() {
  const [N, setN] = useState(11);
  const g = useMemo(() => glueSurface(N), [N]);
  const genera = useMemo(() => [...Array(MAX)].map((_, i) => glueSurface(i + 1).genus), []);
  const cusps = useMemo(() => [...g.cusps].sort((a, b) => b.length - a.length), [g]);

  return (
    <DemoFrame>
      <Board>
        <PixelSvg
          height={(w) => {
            const unit = Math.min(1, w / 640);
            return cusps.length <= 4 ? 170 * unit + 40 : 2 * 120 * unit + 50;
          }}
          label={`The ${g.pieces} pieces of the surface at level ${N}, arranged around ${g.cusps.length} cusps.`}
        >
          {(w, h) => {
            const rows = cusps.length <= 4 ? 1 : 2;
            const per = Math.ceil(cusps.length / rows);
            const cw = w / per;
            const ch = h / rows;
            const biggest = Math.sqrt(cusps[0].length);
            const R = Math.min(cw, ch) / 2 - 6;
            return cusps.map((orbit, i) => {
              const cx = cw * ((i % per) + 0.5);
              const cy = ch * (Math.floor(i / per) + 0.5);
              const r = Math.max(9, (R * Math.sqrt(orbit.length)) / biggest);
              const n = orbit.length;
              return (
                <g key={i}>
                  {n === 1 ? (
                    <circle cx={cx} cy={cy} r={r} fill={SERIES[i % SERIES.length]} opacity={0.8} />
                  ) : (
                    orbit.map((piece, j) => {
                      const at = (t: number) => [cx + r * Math.sin((2 * Math.PI * t) / n), cy - r * Math.cos((2 * Math.PI * t) / n)];
                      const [x1, y1] = at(j);
                      const [x2, y2] = at(j + 1);
                      return <path key={piece} d={`M${cx},${cy}L${x1},${y1}A${r},${r} 0 ${n === 1 ? 1 : 0} 1 ${x2},${y2}Z`} fill={SERIES[i % SERIES.length]} opacity={j % 2 ? 0.55 : 0.85} stroke={INK.background} strokeWidth={0.8} />;
                    })
                  )}
                </g>
              );
            });
          }}
        </PixelSvg>
        <p className="text-center font-mono text-xs">
          {g.corners} corners + {g.edges} edge points − {g.pieces} pieces + {g.cusps.length} cusps = {g.euler} = 2 − 2 × <span style={{ color: g.genus ? INK.z : INK.fails }}>{g.genus}</span>
        </p>
        <PixelSvg height={130} label={`Number of holes for each level from 1 to ${MAX}.`}>
          {(w, h) => {
            const step = (w - 8) / MAX;
            const top = Math.max(...genera);
            return genera.map((v, i) => (
              <g key={i} onClick={() => setN(i + 1)} style={{ cursor: 'pointer' }}>
                <rect x={4 + i * step} y={0} width={step} height={h} fill="transparent" />
                <rect x={4 + i * step + step * 0.12} width={step * 0.76} y={v ? h - 22 - ((h - 34) * v) / top : h - 25} height={v ? ((h - 34) * v) / top : 3} fill={i + 1 === N ? INK.picked : v ? INK.z : INK.fails} />
                {(i + 1 === 2 || i + 1 === 11 || (i + 1) % 20 === 0) && <text x={4 + (i + 0.5) * step} y={h - 6} textAnchor="middle" fontSize={11} fill={i + 1 === N ? INK.picked : INK.dim}>{i + 1}</text>}
              </g>
            ));
          }}
        </PixelSvg>
        <Key items={[[INK.z, 'levels with forms: height is how many'], [INK.fails, 'levels with none'], [INK.picked, 'your level']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Level N" value={N} min={1} max={MAX} onValueChange={setN} />
        <div className="flex flex-wrap gap-2">
          {[2, 11, 23, 37, 50].map((v) => (
            <ActionButton key={v} onClick={() => setN(v)}>
              N = {v}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={g.pieces} label="pieces to glue" />
          <DemoStat value={g.cusps.length} label="cusps" tone="cyan" />
          <DemoStat value={g.genus} label="holes = independent forms" alarming={g.genus === 0} />
        </div>
        <DemoCallout tone={g.genus ? 'emerald' : 'rose'}>
          {N === 2
            ? 'Three pieces close up into a sphere. A sphere has no holes, so there is no form of weight 2 and level 2. This small count is the wall that a solution of Fermat’s equation runs into.'
            : N === 11
              ? 'Level 11 is the first with a hole, and so with a form. It is the one that matches the curve y² + y = x³ − x².'
              : g.genus === 0
                ? `Level ${N} is another sphere, with no forms.`
                : `At level ${N} the surface has ${g.genus} hole${g.genus > 1 ? 's' : ''}, so there ${g.genus > 1 ? `are ${g.genus} independent forms` : 'is one form'}. Some of them may come from a smaller level that divides ${N}.`}
        </DemoCallout>
        <DemoNote>Each wheel is one cusp with the pieces that meet there; wider cusps have more. The gluing rules are the actions of two matrices on the pieces, and holes follow from Euler’s formula. There are as many independent cusp forms of weight 2 as there are holes.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
