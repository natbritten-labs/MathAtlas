'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import {
  type Family, POINT_NAMES, countContinuous, discrete, familyOf, firstDiscontinuity, has, indiscrete, isHomeomorphism, nested, preimage, setName, setsOf,
} from '@/lib/topology/finiteSpaces';
import { INK } from '../shared/palette';

/**
 * Continuity on finite spaces: pick two small spaces and a map, and check that the preimage of
 * every open set is open. The first open set whose preimage is not open is shown.
 */

interface Space {
  id: string;
  label: string;
  n: number;
  family: Family;
}

const SPACES: Space[] = [
  { id: 'disc2', label: 'Discrete, 2 points', n: 2, family: discrete(2) },
  { id: 'sier', label: 'Sierpiński: {a} open', n: 2, family: nested(2) },
  { id: 'ind2', label: 'Indiscrete, 2 points', n: 2, family: indiscrete(2) },
  { id: 'disc3', label: 'Discrete, 3 points', n: 3, family: discrete(3) },
  { id: 'nest3', label: 'Nested: {a} ⊂ {a, b}', n: 3, family: nested(3) },
  { id: 'vee3', label: '{a}, {b} and {a, b}', n: 3, family: familyOf([0, 0b001, 0b010, 0b011, 0b111]) },
  { id: 'ind3', label: 'Indiscrete, 3 points', n: 3, family: indiscrete(3) },
];

const find = (id: string) => SPACES.find((s) => s.id === id)!;

function Column({ space, x, highlight, ring, label }: { space: Space; x: number; highlight: number; ring: number; label: string }) {
  return (
    <g>
      <text x={x} y={18} textAnchor="middle" fontSize={11} fill={INK.dim}>
        {label}
      </text>
      {Array.from({ length: space.n }, (_, i) => {
        const y = 50 + i * 60;
        return (
          <g key={i}>
            {(ring >> i) & 1 ? <circle cx={x} cy={y} r={20} fill="none" stroke={INK.closed} strokeWidth={2.5} /> : null}
            <circle cx={x} cy={y} r={13} fill={(highlight >> i) & 1 ? INK.image : INK.panel} stroke={INK.space} strokeWidth={2} />
            <text x={x} y={y + 4} textAnchor="middle" fontSize={12} fontFamily="monospace" fill={(highlight >> i) & 1 ? INK.background : INK.text}>
              {POINT_NAMES[i]}
            </text>
          </g>
        );
      })}
    </g>
  );
}

export function FiniteContinuity() {
  const [xId, setXId] = useState('sier');
  const [yId, setYId] = useState('sier');
  const X = find(xId);
  const Y = find(yId);
  const [mapRaw, setMap] = useState<number[]>([1, 0, 0]);
  const f = Array.from({ length: X.n }, (_, i) => Math.min(Y.n - 1, mapRaw[i] ?? 0));
  const bad = firstDiscontinuity(f, X.family, Y.family, Y.n);
  const continuous = bad === null;
  const homeo = isHomeomorphism(f, X.family, X.n, Y.family, Y.n);
  const bijective = X.n === Y.n && new Set(f).size === X.n;
  const counts = useMemo(() => countContinuous(X.family, X.n, Y.family, Y.n), [X, Y]);
  const pre = bad !== null ? preimage(f, bad) : 0;
  const inverseBad = bijective && continuous && !homeo;
  const inv = bijective ? f.reduce<number[]>((acc, y, x) => ((acc[y] = x), acc), []) : [];
  const badInverse = inverseBad ? firstDiscontinuity(inv, Y.family, X.family, X.n) : null;

  const cycle = (i: number) => setMap(() => f.map((y, k) => (k === i ? (y + 1) % Y.n : y)));
  const xs = 70;
  const ys = 290;
  const svgH = 50 + Math.max(X.n, Y.n) * 60;

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[1fr_15rem]">
        <div className="p-2" style={{ background: INK.background }}>
          <svg viewBox={`0 0 360 ${svgH}`} width="100%" style={{ maxHeight: 280 }} role="img" aria-label={`A map from ${X.label} to ${Y.label}: ${f.map((y, x) => `${POINT_NAMES[x]} to ${POINT_NAMES[y]}`).join(', ')}. ${continuous ? 'Continuous.' : `Not continuous: the preimage of ${setName(bad!, Y.n)} is not open.`}`}>
            {f.map((y, x) => (
              <line key={x} x1={xs + 15} y1={50 + x * 60} x2={ys - 17} y2={50 + y * 60} stroke={(pre >> x) & 1 ? INK.image : INK.path} strokeWidth={2} markerEnd="url(#arrow)" />
            ))}
            <defs>
              <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0 0 L10 5 L0 10 z" fill={INK.path} />
              </marker>
            </defs>
            <Column space={X} x={xs} highlight={pre} ring={0} label="X" />
            <Column space={Y} x={ys} highlight={0} ring={bad ?? 0} label="Y" />
            {f.map((_, x) => (
              <rect key={x} x={xs - 20} y={30 + x * 60} width={40} height={40} fill="transparent" role="button" aria-label={`Change where ${POINT_NAMES[x]} goes`} className="cursor-pointer" onClick={() => cycle(x)} />
            ))}
          </svg>
        </div>
        <div className="space-y-3 p-4">
          <div>
            <div className="text-[10px] text-muted-foreground">Open sets of X</div>
            <div className="font-mono text-xs">{setsOf(X.family, X.n).map((m) => setName(m, X.n)).join('  ')}</div>
          </div>
          <div>
            <div className="text-[10px] text-muted-foreground">Open sets of Y</div>
            <div className="font-mono text-xs">{setsOf(Y.family, Y.n).map((m) => setName(m, Y.n)).join('  ')}</div>
          </div>
          <DemoStat value={continuous ? 'yes' : 'no'} label="Continuous?" tone={continuous ? 'emerald' : undefined} alarming={!continuous} />
          <DemoStat value={homeo ? 'yes' : 'no'} label="Homeomorphism?" tone={homeo ? 'emerald' : undefined} />
          <DemoStat value={`${counts.continuous} of ${counts.total}`} label="Maps X → Y that are continuous" />
        </div>
      </div>
      <DemoControls>
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <div className="mb-1 text-xs text-muted-foreground">X</div>
            <OptionGroup aria-label="Space X" options={SPACES.map((s) => ({ value: s.id, label: s.label }))} value={xId} onValueChange={setXId} />
          </div>
          <div>
            <div className="mb-1 text-xs text-muted-foreground">Y</div>
            <OptionGroup aria-label="Space Y" options={SPACES.map((s) => ({ value: s.id, label: s.label }))} value={yId} onValueChange={setYId} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {f.map((y, x) => (
            <ActionButton key={x} onClick={() => cycle(x)}>
              {POINT_NAMES[x]} ↦ {POINT_NAMES[y]}
            </ActionButton>
          ))}
        </div>
        <DemoCallout tone={continuous ? 'emerald' : 'rose'}>
          {!continuous ? (
            <>
              Not continuous. {setName(bad!, Y.n)} is open in Y (ringed in rose), but the points of X that land in it, {setName(pre, X.n)} (amber), do not form an open set
              of X. Change where a point goes, or give X more open sets.
            </>
          ) : homeo ? (
            <>A homeomorphism: a bijection that carries the open sets of X exactly onto the open sets of Y. As topological spaces, X and Y are the same.</>
          ) : inverseBad ? (
            <>
              Continuous and a bijection, but not a homeomorphism: the inverse map fails, because {setName(badInverse!, X.n)} is open in X but its image is not open in Y. X
              has more open sets than Y, so the map cannot be reversed continuously.
            </>
          ) : (
            <>
              Continuous: the preimage of every open set of Y is open in X. {has(X.family, (1 << X.n) - 1) && setsOf(X.family, X.n).length === 1 << X.n ? 'X is discrete, so every map out of it is continuous.' : ''}
              {setsOf(Y.family, Y.n).length === 2 ? ' Y is indiscrete, so every map into it is continuous.' : ''}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Click a point of X, or its button, to send it to the next point of Y. The count tests all |Y|<sup>|X|</sup> maps. On finite spaces the continuous maps are
          exactly those that preserve the specialisation order: if every open set around x contains x′, the same must hold for their images.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
