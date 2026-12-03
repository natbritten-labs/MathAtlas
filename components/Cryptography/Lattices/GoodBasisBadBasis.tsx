'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { useBoard, type Board } from '@/components/Geometry/shared/board';
import type { Vec } from '@/lib/geometry/core';
import {
  applyMatrix,
  babaiNearestPlane,
  babaiRound,
  basisLengths,
  closestVector2,
  det2,
  gaussReduce,
  latticePointsInWindow,
  orthogonalityDefect,
  scrambleBasis,
  unimodularBetween,
  type Basis2,
  type Mat2,
  type Vec2,
} from '@/lib/crypto/lattices';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { Dark, signed } from './shared';

/**
 * Demo 1: one 2D lattice, two bases. The reader drags the short basis g₁, g₂ (snapped to whole
 * numbers) and the target t; "Scramble" swaps the basis in use for a long, skewed one of the same
 * lattice (b = U·g with det U = ±1), and "Reduce" runs Lagrange–Gauss reduction step by step back to a
 * short basis. Babai's method is run with both bases and compared with the true nearest point.
 */

const VIEW = { xMin: -13, xMax: 13, yMin: -9, yMax: 9 };
const MAX_COORD = 7;
const INITIAL_GOOD: Basis2 = [
  [3, 1],
  [-1, 2],
];
const IDENTITY: Mat2 = [
  [1, 0],
  [0, 1],
];
const INITIAL_SEED = 2;

type Method = 'round' | 'plane';
type Points = Record<'G1' | 'G2' | 'T', Vec>;

const toVec = (v: Vec2): Vec => ({ x: v[0], y: v[1] });
const toPair = (v: Vec): Vec2 => [v.x, v.y];
const sameBasis = (a: Basis2, b: Basis2) => a[0][0] === b[0][0] && a[0][1] === b[0][1] && a[1][0] === b[1][0] && a[1][1] === b[1][1];
const fmtVec = (v: Vec2) => `(${signed(v[0])}, ${signed(v[1])})`;
const fmt = (x: number | null, digits = 2) => (x === null || !Number.isFinite(x) ? '—' : x.toFixed(digits));

/** Scramble lengths suited to the size of the short basis. */
function scrambleFor(good: Basis2, seed: number) {
  const longest = Math.max(...basisLengths(good));
  const min = Math.max(12, 3.5 * longest);
  return scrambleBasis(good, seededRng(seed), min, min + 14, 6);
}

const INITIAL_U: Mat2 = scrambleFor(INITIAL_GOOD, INITIAL_SEED)?.U ?? IDENTITY;

export function GoodBasisBadBasis() {
  const [U, setU] = useState<Mat2>(INITIAL_U);
  const [method, setMethod] = useState<Method>('round');
  const [reduce, setReduce] = useState<{ bases: Basis2[]; ops: string[]; index: number } | null>(null);
  const [running, setRunning] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const clock = useRef(0);

  const { ref, points, bind } = useBoard<'G1' | 'G2' | 'T'>({
    view: VIEW,
    initial: { G1: toVec(INITIAL_GOOD[0]), G2: toVec(INITIAL_GOOD[1]), T: { x: 5.4, y: 4.4 } },
    constrain: (id, p, all) => {
      if (id === 'T') return { x: Math.min(VIEW.xMax - 0.5, Math.max(VIEW.xMin + 0.5, p.x)), y: Math.min(VIEW.yMax - 0.5, Math.max(VIEW.yMin + 0.5, p.y)) };
      const snapped = { x: Math.round(p.x), y: Math.round(p.y) };
      if (Math.abs(snapped.x) > MAX_COORD || Math.abs(snapped.y) > MAX_COORD) return all[id];
      if (snapped.x === 0 && snapped.y === 0) return all[id];
      const other = id === 'G1' ? all.G2 : all.G1;
      // Two vectors on one line do not make a lattice: keep the old position.
      if (snapped.x * other.y - snapped.y * other.x === 0) return all[id];
      if (snapped.x !== all[id].x || snapped.y !== all[id].y) {
        setReduce(null);
        setRunning(false);
      }
      return snapped;
    },
    draw: (b, pts) => drawFigure(b, pts),
    deps: [U, method, reduce],
  });

  const good: Basis2 = [toPair(points.G1), toPair(points.G2)];
  const current: Basis2 = reduce ? reduce.bases[reduce.index] : applyMatrix(U, good);
  const target = toPair(points.T);
  const scrambled = !sameBasis(current, good);

  const babai = method === 'round' ? babaiRound : babaiNearestPlane;
  const answers = useMemo(() => {
    const viaGood = babai(good, target);
    const viaCurrent = babai(current, target);
    const nearest = closestVector2(good, target);
    const dist = (p: [number, number] | undefined) => (p ? Math.hypot(p[0] - target[0], p[1] - target[1]) : null);
    return { viaGood, viaCurrent, nearest, dGood: dist(viaGood?.point), dCurrent: dist(viaCurrent?.point) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [good[0][0], good[0][1], good[1][0], good[1][1], current[0][0], current[0][1], current[1][0], current[1][1], target[0], target[1], method]);

  function drawFigure(b: Board, pts: Points) {
    const g: Basis2 = [toPair(pts.G1), toPair(pts.G2)];
    const cur: Basis2 = reduce ? reduce.bases[reduce.index] : applyMatrix(U, g);
    const t = toPair(pts.T);
    const isScrambled = !sameBasis(cur, g);
    const origin = { x: 0, y: 0 };
    b.axes(undefined, 'rgba(148, 163, 184, 0.18)');
    // The cell of the basis in use that contains t: rounding picks one of its corners.
    const c = cur;
    const d = det2(c);
    if (d !== 0) {
      const c0 = Math.floor((t[0] * c[1][1] - t[1] * c[1][0]) / d);
      const c1 = Math.floor((c[0][0] * t[1] - c[0][1] * t[0]) / d);
      const corner = (i: number, j: number) => ({ x: i * c[0][0] + j * c[1][0], y: i * c[0][1] + j * c[1][1] });
      b.polygon([corner(c0, c1), corner(c0 + 1, c1), corner(c0 + 1, c1 + 1), corner(c0, c1 + 1)], {
        colour: isScrambled ? INK.public : INK.secret,
        width: 1,
        dash: [4, 4],
        fill: isScrambled ? 'rgba(52, 211, 153, 0.07)' : 'rgba(251, 146, 60, 0.08)',
      });
    }
    // The short basis's cell at the origin.
    b.polygon([origin, toVec(g[0]), { x: g[0][0] + g[1][0], y: g[0][1] + g[1][1] }, toVec(g[1])], { colour: 'rgba(251, 146, 60, 0.5)', width: 1, fill: INK.secretSoft });
    for (const p of latticePointsInWindow(g, b.visible)) b.point({ x: p[0], y: p[1] }, INK.lattice, 3);
    // The answers.
    const nearest = closestVector2(g, t);
    const viaCur = (method === 'round' ? babaiRound : babaiNearestPlane)(cur, t);
    const viaGood = (method === 'round' ? babaiRound : babaiNearestPlane)(g, t);
    if (nearest) b.circle(toVec(nearest.point), 13 / b.scale, { colour: INK.measured, width: 1.5, dash: [3, 3] });
    if (isScrambled && viaCur) {
      b.segment(pts.T, toVec(viaCur.point), { colour: INK.public, width: 1.5, dash: [5, 4] });
      b.circle(toVec(viaCur.point), 7 / b.scale, { colour: INK.public, width: 2.5 });
    }
    if (viaGood) {
      b.segment(pts.T, toVec(viaGood.point), { colour: INK.secret, width: 1.5 });
      b.point(toVec(viaGood.point), INK.secret, 5);
    }
    // Basis vectors.
    if (isScrambled) {
      b.arrow(origin, toVec(cur[0]), INK.public, 2.5);
      b.arrow(origin, toVec(cur[1]), INK.public, 2.5);
      b.text({ x: cur[0][0] * 0.35, y: cur[0][1] * 0.35 }, 'b_1', { colour: INK.public, dx: 10, dy: -10 });
      b.text({ x: cur[1][0] * 0.35, y: cur[1][1] * 0.35 }, 'b_2', { colour: INK.public, dx: 10, dy: -10 });
    }
    b.arrow(origin, pts.G1, INK.secret, 2.5);
    b.arrow(origin, pts.G2, INK.secret, 2.5);
    b.handle(pts.G1, isScrambled ? 'g_1' : 'g_1 = b_1', INK.secret);
    b.handle(pts.G2, isScrambled ? 'g_2' : 'g_2 = b_2', INK.secret);
    b.handle(pts.T, 't', INK.measured);
  }

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.9) return;
    clock.current = 0;
    advance();
  }, running && reduce !== null && reduce.index < reduce.bases.length - 1);

  function startReduce(): { bases: Basis2[]; ops: string[]; index: number } | null {
    const steps = gaussReduce(current);
    if (!steps) return null;
    const bases: Basis2[] = [current, ...steps.map((s) => s.basis)];
    const ops = ['Start from the basis in use.', ...steps.map((s) => (s.op === 'swap' ? 'Swap: put the shorter vector first.' : s.op === 'reduce' ? `Subtract ${signed(s.m)} × b₁ from b₂.` : 'Done: no whole multiple of b₁ makes b₂ shorter.'))];
    return { bases, ops, index: 0 };
  }

  function advance() {
    if (!reduce || reduce.index >= reduce.bases.length - 1) return;
    const index = reduce.index + 1;
    setReduce({ ...reduce, index });
    if (index >= reduce.bases.length - 1) {
      setRunning(false);
      const u = unimodularBetween(good, reduce.bases[index]);
      if (u) setU(u);
    }
  }

  const scramble = (seed: number) => {
    const s = scrambleFor(good, seed);
    setReduce(null);
    setRunning(false);
    if (!s) {
      setNote('Could not find a skewed basis within the size limits for this lattice; try another short basis.');
      return;
    }
    setNote(null);
    setU(s.U);
  };

  const shownU = reduce ? unimodularBetween(good, current) : U;
  const [l1, l2] = basisLengths(current);
  const defect = orthogonalityDefect(current);
  const area = Math.abs(det2(good));
  const nearestD = answers.nearest?.distance ?? null;
  const goodHits = answers.dGood !== null && nearestD !== null && Math.abs(answers.dGood - nearestD) < 1e-9;
  const curHits = answers.dCurrent !== null && nearestD !== null && Math.abs(answers.dCurrent - nearestD) < 1e-9;
  const methodName = method === 'round' ? 'rounding' : 'nearest plane';
  const reduceDone = reduce !== null && reduce.index >= reduce.bases.length - 1;

  let callout: string;
  if (reduce && !reduceDone) callout = `Step ${reduce.index} of ${reduce.bases.length - 1}: ${reduce.ops[reduce.index]}`;
  else if (!scrambled)
    callout = `The basis in use is the short one. Babai’s ${methodName} lands ${goodHits ? 'on the nearest lattice point' : `${fmt(answers.dGood)} away, against ${fmt(nearestD)} for the nearest point`}. Press Scramble to hide the same lattice behind a long, skewed basis.`;
  else
    callout = curHits
      ? `This time the skewed basis got lucky and found the nearest point too. Drag t around: in most places its answer (the green ring) is far from the dashed circle, while the short basis stays on it.`
      : `Same lattice, same target, different basis. With the skewed basis, Babai’s ${methodName} lands ${fmt(answers.dCurrent)} from t; with the short basis it lands ${fmt(answers.dGood)} away, and the nearest point is ${fmt(nearestD)} away. Press Reduce to recover a short basis.`;

  return (
    <DemoFrame>
      <Dark>
        <canvas ref={ref} {...bind} className="h-[380px] w-full touch-none rounded-md outline-none" aria-label="A two-dimensional lattice with draggable short basis vectors g1 and g2 and a draggable target point t" />
        <Legend>
          <Key colour={INK.lattice}>lattice points</Key>
          <Key colour={INK.secret}>short basis g (drag the tips) and its answer</Key>
          <Key colour={INK.public}>skewed basis b in use and its answer</Key>
          <Key colour={INK.measured} dashed>
            the true nearest point to t
          </Key>
        </Legend>
        <div className="flex flex-wrap items-start gap-x-6 gap-y-2 font-mono text-xs text-slate-300">
          <div>
            <span style={{ color: INK.secret }}>g₁ = {fmtVec(good[0])}</span>, <span style={{ color: INK.secret }}>g₂ = {fmtVec(good[1])}</span>
          </div>
          <div>
            <span style={{ color: INK.public }}>b₁ = {fmtVec(current[0])}</span>, <span style={{ color: INK.public }}>b₂ = {fmtVec(current[1])}</span>
          </div>
          {shownU && (
            <div className="flex items-center gap-2">
              <span>b = U·g, U =</span>
              <span className="inline-grid grid-cols-2 gap-x-2 border-x border-slate-500 px-1.5 text-right">
                <span>{signed(shownU[0][0])}</span>
                <span>{signed(shownU[0][1])}</span>
                <span>{signed(shownU[1][0])}</span>
                <span>{signed(shownU[1][1])}</span>
              </span>
              <span>det U = {signed(shownU[0][0] * shownU[1][1] - shownU[0][1] * shownU[1][0])}</span>
            </div>
          )}
        </div>
      </Dark>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary={!scrambled} onClick={() => scramble(freshSeed())}>
            Scramble the basis
          </ActionButton>
          <ActionButton
            onClick={() => {
              setReduce(null);
              setRunning(false);
              setU(IDENTITY);
            }}
            disabled={!scrambled && !reduce}
          >
            Use the short basis
          </ActionButton>
          <OptionGroup<Method>
            aria-label="Babai’s method"
            options={[
              { value: 'round', label: 'Babai: rounding' },
              { value: 'plane', label: 'Babai: nearest plane' },
            ]}
            value={method}
            onValueChange={setMethod}
          />
        </div>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!reduce || reduceDone) {
              const r = startReduce();
              setReduce(r);
              setRunning(r !== null && r.bases.length > 1);
            } else setRunning((v) => !v);
          }}
          onStep={() => {
            if (!reduce || reduceDone) setReduce(startReduce());
            else advance();
          }}
          onReset={() => {
            setRunning(false);
            setReduce(null);
          }}
          resetLabel="Stop reducing"
        >
          <span className="text-xs text-muted-foreground">Reduce (Gauss):</span>
        </SimButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(l1)}, ${fmt(l2)}`} label="lengths |b_1|, |b_2| of the basis in use" tone="emerald" />
          <DemoStat value={fmt(defect)} label="orthogonality defect (1 = square corners)" tone="emerald" />
          <DemoStat value={`${area}`} label="|det|: area of a cell, the same for every basis" />
          <DemoStat value={fmt(nearestD)} label="distance from t to the nearest point" />
          <DemoStat value={fmt(answers.dGood)} label={`Babai with the short basis${goodHits ? ' (nearest)' : ''}`} tone="orange" />
          <DemoStat value={scrambled ? fmt(answers.dCurrent) : '—'} label={`Babai with the skewed basis${scrambled && curHits ? ' (nearest)' : ''}`} tone="emerald" alarming={scrambled && !curHits} />
        </div>
        <DemoCallout>{note ?? callout}</DemoCallout>
        <DemoNote>
          Drag the orange tips to change the short basis (they snap to whole numbers) and the white point t anywhere. The dashed box is the cell of the basis in use
          that contains t; Babai’s rounding picks one of its corners, which is why a long, thin cell can send it far astray. In two dimensions Gauss’s reduction
          always recovers a shortest basis in a few steps; in the hundreds of dimensions used by real schemes no efficient method is known.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
