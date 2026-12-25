'use client';

import React, { useMemo, useRef, useState } from 'react';
import type { Reals } from '@/lib/schanuel/ball';
import { type LocalStar, polyText, starsNear } from '@/lib/schanuel/sky';
import { ActionButton, Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, OptionGroup, PixelSvg, Stat, useLoop, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const TARGETS = [
  { id: 'e', label: 'e', at: (R: Reals) => R.exp(R.int(1)), digits: '2.718281828…', lands: false, why: 'Hermite proved in 1873 that no depth and no degree will ever put a star on e.' },
  { id: 'pi', label: 'π', at: (R: Reals) => R.pi(), digits: '3.141592653…', lands: false, why: 'Lindemann proved in 1882 that no depth and no degree will ever put a star on π.' },
  { id: 'roots', label: '√2 + √3', at: (R: Reals) => R.add(R.sqrt(R.int(2)), R.sqrt(R.int(3))), digits: '3.146264369…', lands: true, why: '' },
  { id: 'golden', label: 'golden ratio', at: (R: Reals) => R.div(R.add(R.int(1), R.sqrt(R.int(5))), R.int(2)), digits: '1.618033988…', lands: true, why: '' },
  { id: 'power', label: '2^(√2)', at: (R: Reals) => R.exp(R.mul(R.sqrt(R.int(2)), R.log(R.int(2)))), digits: '2.665144142…', lands: false, why: 'Rodion Kuzmin proved in 1930 that this number is transcendental, so no star will ever land on it.' },
] as const;
const ROWS = 9;
const DEEPEST = 100;
/** The simplest few, so that the space round the target stays visible. */
const SHOWN = 22;
const memo = new Map<string, LocalStar[]>();

/** Nested windows on the number line, each ten times narrower than the one above. */
export function DiveForAStar() {
  const [id, setId] = useState<(typeof TARGETS)[number]['id']>('e');
  const [degree, setDegree] = useState(3);
  const [depth, setDepth] = useState(1);
  const [diving, setDiving] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const clock = useRef(0);
  const target = TARGETS.find((t) => t.id === id)!;
  const rows = useMemo(() => Array.from({ length: ROWS }, (_, k) => {
    const d = depth + k;
    const key = `${id}/${degree}/${d}`;
    let stars = memo.get(key);
    if (!stars) memo.set(key, (stars = starsNear((R) => R.complex(target.at(R)), degree, d)));
    return { d, stars: stars.filter((s) => Math.abs(s.x) <= 1).slice(0, SHOWN) };
  }), [id, degree, depth, target]);
  useLoop(box, diving, (dt) => {
    clock.current += dt;
    if (clock.current < 0.16) return;
    clock.current = 0;
    if (depth >= DEEPEST) setDiving(false);
    else setDepth(depth + 1);
  });
  const hit = rows.flatMap((r) => r.stars).find((s) => s.lands);
  const last = rows[ROWS - 1];
  const nearest = last.stars.filter((s) => !s.lands).sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0];
  const change = (f: () => void) => {
    setDiving(false);
    f();
  };
  return (
    <DemoFrame>
      <Board boardRef={box}>
        <PixelSvg height={ROWS * 38 + 26} label={`Nine windows round ${target.label}, from one in 10 to the ${depth} down to one in 10 to the ${depth + ROWS - 1}. ${hit ? 'A star lies exactly on the target.' : 'No star lies on the target.'}`}>
          {(w) => {
            const [left, right] = [54, w - 10];
            const x = (v: number) => (left + right) / 2 + (v * (right - left)) / 2;
            return (
              <g>
                {rows.map((r, k) => {
                  const y = 32 + k * 38;
                  return (
                    <g key={r.d}>
                      {k < ROWS - 1 && <path d={`M${x(-0.1)},${y + 9}L${x(-1)},${y + 29}M${x(0.1)},${y + 9}L${x(1)},${y + 29}`} stroke={INK.faint} strokeWidth={1} fill="none" />}
                      <rect x={left} y={y - 9} width={right - left} height={18} rx={4} fill={INK.panel} />
                      <text x={left - 6} y={y + 4} textAnchor="end" fontSize={11} fill={INK.dim}>10<tspan dy={-4} fontSize={10}>−{r.d}</tspan></text>
                      {r.stars.map((s, i) => !s.lands && <circle key={i} cx={x(s.x)} cy={y} r={Math.max(2, 6 - 0.2 * i)} fill={INK.algebraic} opacity={0.85} />)}
                      {r.stars.some((s) => s.lands) && <circle cx={x(0)} cy={y} r={7} fill={INK.good} />}
                    </g>
                  );
                })}
                <line x1={x(0)} x2={x(0)} y1={18} y2={ROWS * 38 + 14} stroke={hit ? INK.good : INK.free} strokeWidth={1.4} strokeDasharray="3 4" />
                <text x={x(0)} y={12} textAnchor="middle" fontSize={12} fill={hit ? INK.good : INK.free}>{target.digits}</text>
              </g>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.algebraic, 'algebraic numbers near by'], [INK.free, 'the target'], [INK.good, 'a star exactly on it']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Dive towards" value={id} onValueChange={(v) => change(() => { setId(v); setDepth(1); })} options={TARGETS.map((t) => ({ value: t.id, label: t.label }))} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Depth of the first window" value={depth} displayValue={`10^−${depth}`} min={1} max={DEEPEST} onValueChange={(v) => change(() => setDepth(v))} />
          <LabeledSlider label="Highest degree of polynomial" value={degree} min={1} max={6} onValueChange={(v) => change(() => setDegree(v))} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { if (depth >= DEEPEST) setDepth(1); setDiving(!diving); }}>{diving ? 'Stop' : 'Dive'}</ActionButton>
          <ActionButton onClick={() => change(() => setDepth(1))}>Back to the surface</ActionButton>
        </div>
        <Stat value={hit ? withMath(polyText(hit.poly)) : nearest ? `${nearest.digits} digits` : 'none found'} label={hit ? 'the polynomial of the star on the target' : 'in the coefficients of the nearest star in the last window'} />
        <DemoCallout tone={hit ? 'emerald' : undefined}>
          {hit ? (
            <>A star sits in the middle of every window from here on. The target is a root of {withMath(polyText(hit.poly))}, exactly, so it is algebraic.</>
          ) : target.lands ? (
            <>No star on the target yet. {id === 'roots' && degree < 4 ? 'Its polynomial has degree 4, so allow a higher degree.' : id === 'golden' && degree < 2 ? 'Its polynomial has degree 2, so allow a higher degree.' : 'Dive deeper.'}</>
          ) : (
            <>There are stars in every window, but each step down needs polynomials with larger coefficients. This dive can never prove that a star will not turn up later. A theorem can: {withMath(target.why)}</>
          )}
        </DemoCallout>
        <DemoNote>Each window shows the simplest roots a lattice reduction finds there, not every algebraic number in it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
