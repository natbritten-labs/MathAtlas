'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { getEntry } from '@/lib/bsd/catalogue';
import { badPrimes, multiply, samePoint, type RPoint } from '@/lib/bsd/curve';
import { tamagawaNumbers } from '@/lib/bsd/formula';
import { componentGroup, gridPoints, reducePoint, reductionPicture, signedComponents } from '@/lib/bsd/local';
import { formatQ } from '@/lib/bsd/rational';
import { torsionPoints } from '@/lib/bsd/torsion';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { CycleCanvas, GridCanvas, type LabelledPoint } from './BadPrimeCanvases';

/**
 * At a bad prime: the curve mod p on the 𝔽_p grid with its singular point and the tangent
 * directions there (split or not), and the Néron model's special fibre, a cycle of n = v_p(Δ)
 * lines with the ones carrying points over 𝔽_p lit. Rational points land on components; walking
 * through the multiples of a point shows the component map is a homomorphism onto ℤ/n.
 */

const CURVES = ['11a1', '11a3', '14a1', '15a1', '37b1', '37a1', '389a1', '571a1', '210e8', '234446a1'] as const;
type CurveId = (typeof CURVES)[number];

const WALK_LENGTH = 10;
const NAMES = ['P', 'Q', 'R', 'S'];
const SUBSCRIPTS = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];

export function AtABadPrime() {
  const [id, setId] = useState<CurveId>('11a1');
  const primes = useMemo(() => badPrimes(getEntry(id).curve), [id]);
  const [chosenPrime, setChosenPrime] = useState<number>(11);
  const p = primes.includes(chosenPrime) ? chosenPrime : primes[primes.length - 1];
  const entry = getEntry(id);
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup aria-label="Curve" options={CURVES.map((c) => ({ value: c, label: c }))} value={id} onValueChange={setId} />
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Bad prime:</span>
          <OptionGroup aria-label="Bad prime" options={primes.map((q) => ({ value: q, label: `p = ${q}` }))} value={p} onValueChange={setChosenPrime} />
        </div>
        <div className="text-xs text-muted-foreground">
          {entry.equation}, conductor {entry.conductor}.
        </div>
      </DemoControls>
      <PrimePanel key={`${id}-${p}`} id={id} p={p} />
    </DemoFrame>
  );
}

interface Walker {
  name: string;
  base: RPoint;
  length: number;
  colour: string;
}

function PrimePanel({ id, p }: { id: CurveId; p: number }) {
  const entry = getEntry(id);
  const E = entry.curve;
  const picture = useMemo(() => reductionPicture(E, p), [E, p]);
  const group = useMemo(() => componentGroup(E, p), [E, p]);
  const formulaCp = useMemo(() => tamagawaNumbers(entry).find((t) => t.p === p)?.c ?? null, [entry, p]);

  // The rational points to place: the torsion points (as multiples of one of largest order), then small multiples of the generators.
  const { points, walkers } = useMemo(() => {
    const torsion = torsionPoints(E);
    const list: LabelledPoint[] = [{ name: 'O', point: null, kind: 'O' }];
    const walkerList: Walker[] = [];
    const biggest = torsion.reduce((best, t) => (t.order > best.order ? t : best), torsion[0]);
    if (biggest && biggest.order > 1) {
      const T = biggest.point;
      const seen: RPoint[] = [null];
      for (let k = 1; k < biggest.order; k++) {
        const kT = multiply(E, k, T);
        seen.push(kT);
        list.push({ name: k === 1 ? 'T' : `${k}T`, point: kT, kind: 'torsion' });
      }
      let extra = 0;
      torsion.forEach((t) => {
        if (t.point === null || seen.some((s) => samePoint(s, t.point))) return;
        extra++;
        list.push({ name: `U${SUBSCRIPTS[extra] ?? extra}`, point: t.point, kind: 'torsion' });
      });
      walkerList.push({ name: 'T', base: T, length: biggest.order, colour: INK.torsion });
    }
    entry.generators.forEach((G, g) => {
      const name = NAMES[g] ?? `G${g + 1}`;
      const ks = g === 0 ? [1, 2, 3, -1, -2] : [1, -1];
      ks.forEach((k) => list.push({ name: k === 1 ? name : k === -1 ? `−${name}` : `${k < 0 ? '−' : ''}${Math.abs(k)}${name}`, point: multiply(E, k, G), kind: 'generator' }));
      walkerList.push({ name, base: G, length: WALK_LENGTH, colour: INK.generator });
    });
    return { points: list, walkers: walkerList };
  }, [E, entry]);

  const [walkerIndex, setWalkerIndex] = useState(0);
  const walker = walkers[walkerIndex] ?? null;
  const walk = useMemo(() => (walker ? Array.from({ length: walker.length + 1 }, (_, k) => multiply(E, k, walker.base)) : []), [E, walker]);
  const components = useMemo(() => signedComponents(E, [...points.map((q) => q.point), ...walk], p), [E, points, walk, p]);
  const pointComponents = components ? components.slice(0, points.length) : null;
  const walkComponents = components ? components.slice(points.length) : null;

  const grid = useMemo(() => (picture ? gridPoints(E, p, picture.singular, 20) : []), [E, p, picture]);
  const [k, setK] = useState(walker ? 1 : 0);
  const [running, setRunning] = useState(false);
  const [clock, setClock] = useState(0);
  useAnimationLoop((dt) => {
    const next = clock + dt;
    if (next < 0.9) {
      setClock(next);
      return;
    }
    setClock(0);
    const target = k + 1;
    if (!walker || target > walker.length) {
      setRunning(false);
      return;
    }
    setK(target);
    if (target >= walker.length) setRunning(false);
  }, running);

  if (!picture || !group) {
    return <div className="p-4 text-sm text-muted-foreground">This prime does not have multiplicative reduction, so there is no cycle of components to draw.</div>;
  }

  const current = walker ? walk[Math.min(k, walk.length - 1)] : null;
  const currentReduction = walker ? reducePoint(current, p) : null;
  const currentComponent = walkComponents ? walkComponents[Math.min(k, walk.length - 1)] : null;
  const currentName = walker ? (k === 0 ? 'O' : k === 1 ? walker.name : `${k}${walker.name}`) : '';
  const split = picture.kind === 'split';
  const n = group.n;
  const landed = pointComponents ? new Set(pointComponents).size : 0;
  const expectedSmooth = split ? p - 1 : p + 1;

  return (
    <>
      <div className="grid gap-3 p-4 lg:grid-cols-2">
        <GridCanvas
          E={E}
          p={p}
          picture={picture}
          grid={grid}
          highlight={walker ? { name: currentName, at: currentReduction } : null}
        />
        <CycleCanvas
          n={n}
          lit={group.lit}
          points={points}
          components={pointComponents ?? []}
          highlight={walker && currentComponent !== null ? { name: currentName, component: currentComponent } : null}
        />
      </div>
      <DemoControls>
        {walkers.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Walk through the multiples of</span>
            <OptionGroup
              aria-label="Point to walk"
              options={walkers.map((w, i) => ({ value: i, label: w.name }))}
              value={walkerIndex}
              onValueChange={(i) => {
                setWalkerIndex(i);
                setK(1);
                setRunning(false);
              }}
            />
            <SimButtons
              running={running}
              onToggle={() => {
                if (walker && k >= walker.length) setK(0);
                setRunning((r) => !r);
              }}
              onStep={() => setK((v) => (walker ? (v >= walker.length ? 0 : v + 1) : 0))}
              onReset={() => {
                setRunning(false);
                setK(0);
                setClock(0);
              }}
            />
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">This curve has no rational points except O, so only O is placed.</p>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={picture.discriminantValuation} label={`v_p(Δ): ${p} divides Δ this many times`} />
          <DemoStat value={`I_${n}, ${split ? 'split' : 'non-split'}`} label="Kodaira type, from the tangent directions" tone="emerald" />
          <DemoStat value={picture.ap === 1 ? '+1' : picture.ap === -1 ? '−1' : picture.ap} label="a_p = p + 1 − #E(𝔽_p), counted" tone="teal" />
          <DemoStat value={`${picture.smoothPoints} = p ${split ? '−' : '+'} 1`} label="smooth points mod p, O included" tone="teal" alarming={picture.smoothPoints !== expectedSmooth} />
          <DemoStat value={group.cp} label="c_p: lit components in the cycle" tone="emerald" />
          <DemoStat value={formulaCp ?? '—'} label="c_p the full formula uses (from a_p)" alarming={formulaCp !== null && formulaCp !== group.cp} />
          <DemoStat value={`${landed} of ${group.cp}`} label="lit components reached by the points placed" />
          <DemoStat
            value={walker ? (currentReduction ? `(${currentReduction.x}, ${currentReduction.y})` : 'O') : '—'}
            label={walker ? `${currentName} mod ${p}${currentComponent !== null ? `, component ${currentComponent}` : ''}` : 'no point to walk'}
          />
        </div>
        <DemoCallout tone="emerald">
          {split ? (
            <>
              The two tangent lines at the singular point have slopes {picture.slopes?.join(' and ')} in 𝔽<sub>{p}</sub>, so the reduction is split. Frobenius then
              fixes every line of the cycle, all {n} carry points defined over 𝔽<sub>{p}</sub>, and c<sub>{p}</sub> = {n}.
            </>
          ) : (
            <>
              The tangent slopes solve m² + a<sub>1</sub>m − (3x<sub>0</sub> + a<sub>2</sub>) = 0, which has no root in 𝔽<sub>{p}</sub>
              {p !== 2 ? ` (its discriminant ${picture.slopeDiscriminant} is not a square mod ${p})` : ''}: the two directions are swapped by Frobenius and live
              only over 𝔽<sub>{p}²</sub>. So the reduction is non-split, Frobenius turns the cycle over, and only the{' '}
              {n % 2 === 0 ? (
                <>
                  two lines it fixes, 0 and {n / 2}, carry points: c<sub>{p}</sub> = 2
                </>
              ) : (
                <>
                  identity line is fixed: c<sub>{p}</sub> = 1
                </>
              )}
              .
            </>
          )}{' '}
          {id === '11a1' && p === 11
            ? 'Here the five torsion points O, T, 2T, 3T, 4T land on five different lines: only O reduces to a smooth point, and kT sits on line k.'
            : ''}
        </DemoCallout>
        <PointTable points={points} components={pointComponents} p={p} />
        <Legend>
          <Key colour={INK.modp}>points of the curve mod p</Key>
          <Key colour={INK.tamagawa}>the singular point, its tangent lines, lit components</Key>
          <Key colour={INK.torsion}>torsion points</Key>
          <Key colour={INK.generator}>multiples of generators</Key>
          <Key colour={INK.sum}>the point being walked</Key>
        </Legend>
        <DemoNote>
          {p > 61
            ? `The grid shows a 41 × 41 window of 𝔽_${p} × 𝔽_${p} centred on the singular point; the counts are over all of 𝔽_${p}. `
            : ''}
          A component index is found from v<sub>p</sub>(2y + a<sub>1</sub>x + a<sub>3</sub>) of the rational point and its sign from adding a reference point, since the component of a point
          is a homomorphism onto ℤ/n. The Kodaira type here is decided by the tangent slopes; the formula’s c<sub>p</sub> is decided by a<sub>p</sub> from the point count.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function PointTable({ points, components, p }: { points: LabelledPoint[]; components: number[] | null; p: number }) {
  return (
    <div className="relative max-h-56 overflow-auto rounded-lg border">
      <table className="w-full min-w-[420px] text-xs tabular-nums">
        <thead className="sticky top-0 bg-card">
          <tr className="text-left text-muted-foreground">
            <th className="px-2 py-1 font-normal">point</th>
            <th className="px-2 py-1 font-normal">coordinates</th>
            <th className="px-2 py-1 font-normal">mod {p}</th>
            <th className="px-2 py-1 text-right font-normal">component</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {points.map((q, i) => {
            const r = reducePoint(q.point, p);
            const colour = q.kind === 'torsion' ? INK.torsion : q.kind === 'generator' ? INK.generator : INK.text;
            return (
              <tr key={`${q.name}-${i}`} className="border-t border-border/50">
                <td className="px-2 py-0.5" style={{ color: colour }}>
                  {q.name}
                </td>
                <td className="break-all px-2 py-0.5">{q.point ? `(${formatQ(q.point.x, 18)}, ${formatQ(q.point.y, 18)})` : 'the point at infinity'}</td>
                <td className="px-2 py-0.5">{r ? `(${r.x}, ${r.y})` : 'O'}</td>
                <td className="px-2 py-0.5 text-right">{components ? components[i] : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
