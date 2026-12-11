'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { POINT_NAMES, boundary as fBoundary, closure as fClosure, interior as fInterior, setName, setsOf, subsetsBySize, topologyClasses } from '@/lib/topology/finiteSpaces';
import { type Interval, type RealSet, boundary, closure, contains, describe, describeSet, interior, isClosed, isOpen } from '@/lib/topology/realSets';
import { INK } from '../shared/palette';
import { SubsetChip } from './SubsetChip';

/**
 * Interior, closure and boundary of a set the reader chooses, in a finite space (any of the 33
 * kinds of topology on four points) or on the real line (unions of intervals and points, or the
 * rationals in an interval).
 */

type Mode = 'finite' | 'line';
type LinePreset = 'half-open' | 'punctured' | 'with-point' | 'rationals' | 'custom';

const N = 4;
const POINTS: [number, number][] = [
  [60, 50],
  [180, 50],
  [60, 140],
  [180, 140],
];

function FiniteView() {
  const classes = useMemo(() => topologyClasses(N), []);
  const [k, setK] = useState(() => Math.max(0, classes.findIndex((c) => setsOf(c.representative, N).length === 5)));
  const [a, setA] = useState(0b0011);
  const family = classes[Math.min(k, classes.length - 1)].representative;
  const int = fInterior(family, N, a);
  const cl = fClosure(family, N, a);
  const bd = fBoundary(family, N, a);
  const opens = setsOf(family, N);
  const isOpenA = int === a;
  const isClosedA = cl === a;

  return (
    <>
      <div className="grid gap-0 md:grid-cols-[1fr_1fr]">
        <div className="p-3" style={{ background: INK.background }}>
          <svg viewBox="0 0 240 190" width="100%" style={{ maxHeight: 240 }} role="img" aria-label={`Four points. A is ${setName(a, N)}, interior ${setName(int, N)}, closure ${setName(cl, N)}, boundary ${setName(bd, N)}. Click a point to add it to A or remove it.`}>
            {POINTS.map(([x, y], i) => {
              const inA = (a >> i) & 1;
              const inInt = (int >> i) & 1;
              const inCl = (cl >> i) & 1;
              const inBd = (bd >> i) & 1;
              return (
                <g key={i} role="button" aria-label={`Point ${POINT_NAMES[i]}${inA ? ', in A' : ''}`} onClick={() => setA((s) => s ^ (1 << i))} className="cursor-pointer">
                  <circle cx={x} cy={y} r={30} fill={inInt ? 'rgba(52, 211, 153, 0.25)' : 'transparent'} stroke={inCl ? INK.closed : INK.grid} strokeWidth={2} strokeDasharray={inCl ? undefined : '3 3'} />
                  {inBd ? <circle cx={x} cy={y} r={22} fill="none" stroke={INK.path} strokeWidth={3} /> : null}
                  <circle cx={x} cy={y} r={11} fill={inA ? INK.space : INK.panel} stroke={INK.space} strokeWidth={2} />
                  <text x={x} y={y + 4} textAnchor="middle" fontSize={12} fill={inA ? INK.background : INK.text} fontFamily="monospace">
                    {POINT_NAMES[i]}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        <div className="space-y-2 p-4">
          <div className="text-xs text-muted-foreground">Open sets of this topology</div>
          <div className="flex flex-wrap gap-1.5">
            {subsetsBySize(N)
              .filter((m) => opens.includes(m))
              .map((m) => (
                <SubsetChip key={m} set={m} n={N} on />
              ))}
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <DemoStat value={setName(int, N)} label="Interior (green)" tone="emerald" />
            <DemoStat value={setName(cl, N)} label="Closure (rose ring)" tone="rose" />
            <DemoStat value={setName(bd, N)} label="Boundary (sky ring)" tone="cyan" />
            <DemoStat value={isOpenA && isClosedA ? 'open and closed' : isOpenA ? 'open' : isClosedA ? 'closed' : 'neither'} label="A is" />
          </div>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Topology on four points (kind)" value={k + 1} min={1} max={classes.length} displayValue={`${k + 1} of ${classes.length}`} onValueChange={(v) => setK(v - 1)} />
        <DemoCallout>
          A = {setName(a, N)}. Its interior {setName(int, N)} is the union of the open sets inside it; its closure {setName(cl, N)} is everything that every open set
          around it would touch, the complement of the interior of the complement.{' '}
          {isOpenA && isClosedA
            ? a === 0 || a === 15
              ? '∅ and the whole space are always both open and closed.'
              : 'A is both open and closed, so the space falls into two pieces: it is not connected.'
            : bd === 0
              ? ''
              : `Its boundary ${setName(bd, N)} is what the closure adds to the interior.`}{' '}
          {opens.length === 2 ? 'In the indiscrete topology every nonempty proper set has empty interior and the whole space as closure.' : ''}
        </DemoCallout>
      </DemoControls>
    </>
  );
}

const PRESETS: { value: LinePreset; label: string; set: RealSet | null }[] = [
  { value: 'half-open', label: '[0, 1)', set: { kind: 'intervals', parts: [{ lo: 0, hi: 1, loClosed: true, hiClosed: false }] } },
  {
    value: 'punctured',
    label: '(0, 1) ∪ (1, 2)',
    set: {
      kind: 'intervals',
      parts: [
        { lo: 0, hi: 1, loClosed: false, hiClosed: false },
        { lo: 1, hi: 2, loClosed: false, hiClosed: false },
      ],
    },
  },
  {
    value: 'with-point',
    label: '[0, 1] ∪ {2}',
    set: {
      kind: 'intervals',
      parts: [
        { lo: 0, hi: 1, loClosed: true, hiClosed: true },
        { lo: 2, hi: 2, loClosed: true, hiClosed: true },
      ],
    },
  },
  { value: 'rationals', label: 'Rationals in [0, 2]', set: { kind: 'rationals', lo: 0, hi: 2 } },
  { value: 'custom', label: 'Your own', set: null },
];

/** Rationals p/q in [0, 2] with q ≤ 12, a sample of a dense set, with their least denominators. */
const RATIONAL_TICKS: [number, number][] = (() => {
  const seen = new Map<number, number>();
  for (let q = 1; q <= 12; q++) for (let p = 0; p <= 2 * q; p++) if (!seen.has(p / q)) seen.set(p / q, q);
  return [...seen];
})();

const X0 = -0.5;
const X1 = 3;
const sx = (x: number) => 20 + ((x - X0) / (X1 - X0)) * 440;

function Track({ parts, y, colour, label, dashed }: { parts: Interval[]; y: number; colour: string; label: string; dashed?: boolean }) {
  return (
    <g>
      <text x={14} y={y - 8} fontSize={10} fill={INK.dim}>
        {label}
      </text>
      <line x1={sx(X0)} x2={sx(X1)} y1={y} y2={y} stroke={INK.grid} strokeWidth={1} />
      {parts.map((p, i) =>
        p.lo === p.hi ? (
          <circle key={i} cx={sx(p.lo)} cy={y} r={4.5} fill={colour} />
        ) : (
          <g key={i}>
            <line x1={sx(p.lo)} x2={sx(p.hi)} y1={y} y2={y} stroke={colour} strokeWidth={5} strokeDasharray={dashed ? '2 4' : undefined} />
            <circle cx={sx(p.lo)} cy={y} r={4.5} fill={p.loClosed ? colour : INK.background} stroke={colour} strokeWidth={2} />
            <circle cx={sx(p.hi)} cy={y} r={4.5} fill={p.hiClosed ? colour : INK.background} stroke={colour} strokeWidth={2} />
          </g>
        ),
      )}
    </g>
  );
}

function LineView() {
  const [preset, setPreset] = useState<LinePreset>('half-open');
  const [lo1, setLo1] = useState(0);
  const [hi1, setHi1] = useState(1);
  const [lo2, setLo2] = useState(1.5);
  const [hi2, setHi2] = useState(2.5);
  const [closedEnds, setClosedEnds] = useState([true, false, false, true]);
  const custom: RealSet = {
    kind: 'intervals',
    parts: [
      { lo: Math.min(lo1, hi1), hi: Math.max(lo1, hi1), loClosed: closedEnds[0], hiClosed: closedEnds[1] },
      { lo: Math.min(lo2, hi2), hi: Math.max(lo2, hi2), loClosed: closedEnds[2], hiClosed: closedEnds[3] },
    ],
  };
  const set = PRESETS.find((p) => p.value === preset)!.set ?? custom;
  const int = interior(set);
  const cl = closure(set);
  const bd = boundary(set);
  const open = isOpen(set);
  const closed = isClosed(set);
  const ticks = [0, 1, 2, 3];
  const toggleEnd = (i: number) => setClosedEnds((c) => c.map((v, k) => (k === i ? !v : v)));

  return (
    <>
      <div className="p-3" style={{ background: INK.background }}>
        <svg viewBox="0 0 480 230" width="100%" role="img" aria-label={`A = ${describeSet(set)}; interior ${describe(int) || '∅'}; closure ${describe(cl)}; boundary ${describe(bd)}.`}>
          {set.kind === 'rationals' ? (
            <g>
              <text x={14} y={30} fontSize={10} fill={INK.dim}>
                A
              </text>
              {RATIONAL_TICKS.map(([x, q]) => (
                <line key={`${x}`} x1={sx(x)} x2={sx(x)} y1={40 - 12 / Math.sqrt(q)} y2={40 + 12 / Math.sqrt(q)} stroke={INK.space} strokeWidth={1} />
              ))}
            </g>
          ) : (
            <Track parts={set.parts} y={40} colour={INK.space} label="A" />
          )}
          <Track parts={int} y={90} colour={INK.open} label="interior" />
          <Track parts={cl} y={140} colour={INK.closed} label="closure" />
          <Track parts={bd} y={190} colour={INK.path} label="boundary" />
          {ticks.map((t) => (
            <text key={t} x={sx(t)} y={222} fontSize={10} fill={INK.muted} textAnchor="middle">
              {t}
            </text>
          ))}
        </svg>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Set" options={PRESETS.map((p) => ({ value: p.value, label: p.label }))} value={preset} onValueChange={setPreset} />
        {preset === 'custom' && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <LabeledSlider label="First interval, left end" value={lo1} min={-0.5} max={3} step={0.25} onValueChange={setLo1} />
              <LabeledSlider label="First interval, right end" value={hi1} min={-0.5} max={3} step={0.25} onValueChange={setHi1} />
              <LabeledSlider label="Second interval, left end" value={lo2} min={-0.5} max={3} step={0.25} onValueChange={setLo2} />
              <LabeledSlider label="Second interval, right end" value={hi2} min={-0.5} max={3} step={0.25} onValueChange={setHi2} />
            </div>
            <div className="flex flex-wrap gap-2">
              {['First: left end included', 'First: right end included', 'Second: left end included', 'Second: right end included'].map((label, i) => (
                <ToggleButton key={label} pressed={closedEnds[i]} onPressedChange={() => toggleEnd(i)}>
                  {label}
                </ToggleButton>
              ))}
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={describeSet(set)} label="A" />
          <DemoStat value={describe(int)} label="Interior" tone="emerald" />
          <DemoStat value={describe(cl)} label="Closure" tone="rose" />
          <DemoStat value={set.kind === 'rationals' ? describe(cl) : describe(bd)} label="Boundary" tone="cyan" />
        </div>
        <DemoCallout>
          {set.kind === 'rationals' ? (
            <>
              The rationals have no interior, since every interval, however short, contains irrational numbers, and their closure is all of [0, 2], since every real number
              is a limit of rationals. So the boundary is the whole interval: every point is at the edge of A.
            </>
          ) : open && closed ? (
            <>The set is both open and closed. On the line only ∅ and ℝ are; anything else would split the line into two pieces.</>
          ) : open ? (
            <>
              A is open: it equals its interior. {bd.length ? `Its boundary ${describe(bd)} lies entirely outside it.` : ''}{' '}
              {contains(bd, 1) && preset === 'punctured' ? 'The missing point 1 is in the closure, because points of A crowd in on it from both sides.' : ''}
            </>
          ) : closed ? (
            <>
              A is closed: it contains all its boundary points.{' '}
              {set.parts.some((p) => p.lo === p.hi) ? 'An isolated point is its own boundary: every interval around it leaves A at once.' : ''}
            </>
          ) : (
            <>A is neither open nor closed: it contains some of its boundary points ({describe(bd.filter((b) => contains(set.parts, b.lo)))}) but not others. Most sets are like this.</>
          )}
        </DemoCallout>
      </DemoControls>
    </>
  );
}

export function ClosureLab() {
  const [mode, setMode] = useState<Mode>('finite');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Space"
          options={[
            { value: 'finite', label: 'Four points' },
            { value: 'line', label: 'The real line' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
      </div>
      {mode === 'finite' ? <FiniteView /> : <LineView />}
      <div className="px-4 pb-4">
        <DemoNote>
          {mode === 'finite'
            ? 'Click points to put them in A (violet). Green fill: the interior. Rose ring: the closure. Sky ring: the boundary. The slider runs through all 33 kinds of topology on four points.'
            : 'Hollow ends are left out, filled ends are included. On the line the topology is the usual one: a set is open when it contains a small interval around each of its points.'}
        </DemoNote>
      </div>
    </DemoFrame>
  );
}
