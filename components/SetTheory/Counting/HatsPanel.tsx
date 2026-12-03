'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { freshSeed, seededRng, type Rng } from '@/lib/crypto/random';
import { derangements, factorial, formatBig } from '@/lib/set-theory/counting';
import { allDerangements, fixedPoints, randomPermutation, simulateNights } from '@/lib/set-theory/bijective';
import { ArrowDiagram } from '../shared/ArrowDiagram';
import { INK, useAnimationLoop } from '../shared/canvas';

/**
 * The hat-check problem: n people, their n hats handed back at random. The shuffle is drawn as
 * arrows from people to hats, with anyone who got their own hat (a fixed point) in rose. Simulate
 * many nights and watch the share of nights with no fixed point settle near 1/e. For n ≤ 6 every
 * derangement is listed.
 */

const NIGHTS_PER_CLICK = 1000;
const NIGHTS_PER_FRAME = 50;
const INV_E = Math.exp(-1);
const LIST_MAX = 6;

interface Tally {
  nights: number;
  hits: number;
  /** (nights, proportion) after every block of NIGHTS_PER_FRAME nights. */
  series: [number, number][];
}

const EMPTY: Tally = { nights: 0, hits: 0, series: [] };

export function HatsPanel({ n, setN }: { n: number; setN: (n: number) => void }) {
  const [perm, setPerm] = useState<number[]>(() => randomPermutation(seededRng(41 + n), n));
  const [tally, setTally] = useState<Tally>(EMPTY);
  const [pending, setPending] = useState(0);
  const rng = useRef<Rng | null>(null);

  useEffect(() => {
    setPerm(randomPermutation(seededRng(41 + n), n));
    setTally(EMPTY);
    setPending(0);
  }, [n]);

  useAnimationLoop(() => {
    const r = rng.current;
    if (!r) return;
    const batch = Math.min(NIGHTS_PER_FRAME, pending);
    const hits = simulateNights(r, n, batch);
    setTally((t) => {
      const nights = t.nights + batch;
      const all = t.hits + hits;
      return { nights, hits: all, series: [...t.series, [nights, all / nights]] };
    });
    setPending((p) => Math.max(0, p - batch));
  }, pending > 0);

  const simulate = () => {
    rng.current = seededRng(freshSeed());
    setPending((p) => p + NIGHTS_PER_CLICK);
  };

  const fixed = fixedPoints(perm);
  const exact = useMemo(() => Number(derangements(n)) / Number(factorial(n)), [n]);
  const list = useMemo(() => (n <= LIST_MAX ? allDerangements(n) : []), [n]);
  const names = Array.from({ length: n }, (_, i) => String(i + 1));
  const colours = perm.map((h, i) => (h === i ? INK.bad : INK.good));
  const share = tally.nights > 0 ? tally.hits / tally.nights : null;

  return (
    <>
      <div className="grid gap-4 p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:p-4">
        <div className="space-y-2">
          <ArrowDiagram
            n={n}
            m={n}
            value={perm}
            readOnly
            highlight={{ collision: null, missed: [] }}
            arrowColours={colours}
            domainLabel="People"
            codomainLabel="Hats"
            domainNames={names}
            codomainNames={names}
            functionLabel="hat"
            ariaLabel={`Person to hat: ${perm.map((h, i) => `${i + 1} gets hat ${h + 1}`).join(', ')}`}
          />
          <DemoCallout tone={fixed.length ? 'rose' : 'emerald'}>
            {fixed.length === 0
              ? 'A derangement: nobody got their own hat.'
              : `${fixed.length === 1 ? 'Person' : 'People'} ${fixed.map((i) => i + 1).join(', ')} got ${fixed.length === 1 ? 'their own hat' : 'their own hats'}: ${fixed.length === 1 ? 'a fixed point' : `${fixed.length} fixed points`}, so this shuffle is not a derangement.`}
          </DemoCallout>
        </div>

        <div className="space-y-3">
          <ProportionChart series={tally.series} exact={exact} />
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={formatBig(tally.nights)} label="nights simulated" />
            <DemoStat value={share === null ? '—' : share.toFixed(4)} label="share with nobody given their own hat" />
            <DemoStat value={`${formatBig(derangements(n))}/${formatBig(factorial(n))}`} label={`exactly: !${n}/${n}! = ${exact.toFixed(4)}`} />
            <DemoStat value={INV_E.toFixed(4)} label="1/e" />
          </div>
          {n <= LIST_MAX ? (
            <div>
              <div className="mb-1 text-xs text-muted-foreground">
                All {list.length} derangements of {n} (hat given to person 1, 2, …); press one to show it
              </div>
              <div className="max-h-32 overflow-y-auto rounded-lg border p-2">
                {list.length === 0 ? (
                  <p className="text-xs text-muted-foreground">None: with one person, the only hat is their own.</p>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {list.map((p) => {
                      const key = p.join(' ');
                      const current = key === perm.join(' ');
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setPerm(p)}
                          aria-current={current}
                          aria-label={`Derangement ${p.map((h) => h + 1).join(', ')}`}
                          className="rounded border px-1.5 py-0.5 font-mono text-xs"
                          style={{ borderColor: current ? INK.result : INK.grid, background: current ? INK.resultSoft : 'transparent' }}
                        >
                          {p.map((h) => h + 1).join(' ') || 'the empty shuffle'}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : null}
          {n > LIST_MAX && <p className="text-xs text-muted-foreground">{formatBig(derangements(n))} derangements of {n}: too many to list.</p>}
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="People n" value={n} min={1} max={12} onValueChange={setN} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPerm(randomPermutation(seededRng(freshSeed()), n))}>
            Hand the hats back
          </ActionButton>
          <ActionButton onClick={simulate}>Simulate 1000 nights</ActionButton>
          <ActionButton onClick={() => {
            setTally(EMPTY);
            setPending(0);
          }}>Clear the tally</ActionButton>
        </div>
        <DemoNote>
          Each arrow goes from a person to the hat they were handed. Emerald arrows went to someone else’s hat; a rose arrow is a person who got their own (a fixed
          point). In the chart the blue line is the running share of nights with no fixed point, the dashed yellow line is 1/e and the emerald line the exact !n/n!.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function ProportionChart({ series, exact }: { series: [number, number][]; exact: number }) {
  const W = 320;
  const H = 150;
  const L = 34;
  const R = 8;
  const T = 10;
  const B = 22;
  const maxX = Math.max(NIGHTS_PER_CLICK, series.length ? series[series.length - 1][0] : 0);
  const X = (x: number) => L + (x / maxX) * (W - L - R);
  const Y = (y: number) => T + (1 - y / 0.7) * (H - T - B);
  const clampY = (y: number) => Math.min(0.7, Math.max(0, y));
  const d = series.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)},${Y(clampY(y)).toFixed(1)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full rounded-xl" style={{ background: INK.background }} role="img" aria-label={`Running share of nights with no fixed point, over ${series.length ? series[series.length - 1][0] : 0} nights`}>
      {[0, 0.2, 0.4, 0.6].map((y) => (
        <g key={y}>
          <line x1={L} x2={W - R} y1={Y(y)} y2={Y(y)} stroke={INK.grid} />
          <text x={L - 4} y={Y(y) + 3} fontSize={9} textAnchor="end" fill={INK.dim}>
            {y.toFixed(1)}
          </text>
        </g>
      ))}
      <text x={W - R} y={H - 6} fontSize={9} textAnchor="end" fill={INK.dim}>
        {formatBig(maxX)} nights
      </text>
      <text x={L} y={H - 6} fontSize={9} fill={INK.dim}>
        0
      </text>
      <line x1={L} x2={W - R} y1={Y(clampY(exact))} y2={Y(clampY(exact))} stroke={INK.good} strokeWidth={1.5} />
      <line x1={L} x2={W - R} y1={Y(INV_E)} y2={Y(INV_E)} stroke={INK.diagonal} strokeWidth={1.5} strokeDasharray="5 4" />
      {d && <path d={d} fill="none" stroke={INK.result} strokeWidth={2} />}
      {!d && (
        <text x={(L + W - R) / 2} y={Y(0.55)} fontSize={11} textAnchor="middle" fill={INK.dim}>
          press Simulate 1000 nights
        </text>
      )}
    </svg>
  );
}
