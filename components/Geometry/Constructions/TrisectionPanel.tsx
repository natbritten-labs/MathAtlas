'use client';

import React, { useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { type Vec, DEG, add, heading, polar, toDegrees, vec } from '@/lib/geometry/core';
import { bisectionTrisection, rulerAt, solveNeusis } from '@/lib/geometry/constructible';
import { type Board, type View, useBoard } from '../shared/board';
import { INK, SERIES } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';

/**
 * Trisecting an angle: bisect-and-add comes ever closer but never arrives;
 * Archimedes' marked ruler gets there exactly, by a move Euclid does not allow.
 */

type Mode = 'bisect' | 'ruler';
const MODES: { value: Mode; label: string }[] = [
  { value: 'bisect', label: 'Bisect and add' },
  { value: 'ruler', label: 'Archimedes’ marked ruler' },
];

export function TrisectionPanel() {
  const [mode, setMode] = useState<Mode>('bisect');
  return (
    <>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={MODES} value={mode} onValueChange={setMode} aria-label="Method" className="justify-start" />
      </DemoControls>
      {mode === 'bisect' ? <BisectAndAdd /> : <MarkedRuler />}
    </>
  );
}

/* ------------------------------------------------------------------ */

const BV: View = { xMin: -4.6, xMax: 4.6, yMin: -2.7, yMax: 2.5 };
const BO = vec(0, -2.1);
const BR = 3.9;

function BisectAndAdd() {
  const [terms, setTerms] = useState(2);
  const { ref, points, bind } = useBoard<'B'>({
    view: BV,
    initial: { B: add(BO, polar(BR, 60 * DEG)) },
    constrain: (_id, p) => add(BO, polar(BR, clamp(heading(BO, p), 10 * DEG, 170 * DEG))),
    draw: (b, pts) => {
      const theta = clamp(heading(BO, pts.B), 10 * DEG, 170 * DEG);
      const approx = bisectionTrisection(theta, terms);
      const A = add(BO, polar(BR, 0));
      b.ray(BO, A, { colour: INK.measured, width: 2 });
      b.ray(BO, pts.B, { colour: INK.measured, width: 2 });
      // The pieces θ/4, θ/16, … laid end to end, each a smaller arc.
      let from = 0;
      approx.pieces.forEach((piece, j) => {
        const r = BR * (0.82 - 0.09 * j);
        if (r <= 0.3) return;
        b.arc(BO, r, from, from + piece, { colour: SERIES[j % SERIES.length], width: 3 });
        b.segment(add(BO, polar(r - 0.12, from + piece)), add(BO, polar(r + 0.12, from + piece)), { colour: SERIES[j % SERIES.length], width: 2 });
        from += piece;
      });
      b.ray(BO, add(BO, polar(1, theta / 3)), { colour: INK.exact, width: 1.75, dash: [7, 5] });
      if (approx.angle > 0) b.ray(BO, add(BO, polar(1, approx.angle)), { colour: INK.result, width: 2.25 });
      b.arc(BO, 0.7, 0, theta, { colour: INK.angle, width: 1.5 });
      b.text(add(BO, polar(0.95, theta / 2)), 'θ', { colour: INK.angle, align: 'center' });
      b.point(BO, INK.text, 3.5);
      b.text(BO, 'O', { colour: INK.text, dx: -14, dy: 4 });
      b.handle(pts.B, 'B');
    },
    deps: [terms],
  });

  const theta = clamp(heading(BO, points.B), 10 * DEG, 170 * DEG);
  const approx = bisectionTrisection(theta, terms);
  const thetaDeg = toDegrees(theta);
  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[340px] w-full touch-none"
        aria-label="An angle at O. Drag the blue point B round the arc to change the angle, or focus the board and use the arrow keys."
      />
      <DemoControls>
        <LabeledSlider
          label="Terms of ¼ + ¹⁄₁₆ + ¹⁄₆₄ + …"
          aria-label="Number of terms"
          value={terms}
          min={0}
          max={8}
          step={1}
          displayValue={`${terms} (${approx.bisections} bisections)`}
          onValueChange={(v) => setTerms(Math.round(v))}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(thetaDeg, 2)}°`} label="the angle θ" tone="violet" />
          <DemoStat value={`${fixed(toDegrees(approx.angle), 4)}°`} label="bisect and add" tone="emerald" />
          <DemoStat value={`${fixed(thetaDeg / 3, 4)}°`} label="θ ÷ 3, exact" tone="teal" />
          <DemoStat value={`${sig(toDegrees(approx.error), 3)}°`} label="still missing" alarming />
        </div>
        <DemoCallout>
          A third is ¼ + ¹⁄₁₆ + ¹⁄₆₄ + …, and each quarter is two bisections, so the ruler and compass can creep up on θ/3:
          every two more bisections leave a quarter of the gap. After {terms} {terms === 1 ? 'term' : 'terms'} the gap is (θ/3) ÷ 4<sup>{terms}</sup>, and no finite number of steps closes it.
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact} dashed>
            the true third, θ/3
          </Key>
          <Key colour={INK.result}>the sum of the pieces so far</Key>
          <Key colour={SERIES[0]}>θ/4</Key>
          <Key colour={SERIES[1]}>θ/16</Key>
          <Key colour={SERIES[2]}>θ/64 …</Key>
        </Legend>
        <DemoNote>Angles are in degrees. The “still missing” readout is θ/3 minus the sum, computed by adding the pieces one at a time.</DemoNote>
      </DemoControls>
    </>
  );
}

/* ------------------------------------------------------------------ */

const R = 1.6;
const RV: View = { xMin: -5.4, xMax: 2.4, yMin: -2.2, yMax: 2.8 };
const SNAP = 0.04 * R;

type RulerPts = Record<'B' | 'P', Vec>;

function MarkedRuler() {
  const { ref, points, setPoints, bind } = useBoard<'B' | 'P'>({
    view: RV,
    initial: { B: polar(R, 75 * DEG), P: vec(-2.7 * R, 0) },
    constrain: (id, p, all) => {
      if (id === 'B') return polar(R, clamp(Math.atan2(p.y, p.x), 5 * DEG, 175 * DEG));
      const x = clamp(p.x, -3 * R, -R * 1.002);
      // Snap when the second mark comes within a hair of the circle.
      const theta = Math.atan2(all.B.y, all.B.x);
      const pos = rulerAt(-x, theta, R);
      if (pos.gap !== null && Math.abs(pos.gap) < SNAP) {
        const exact = solveNeusis(theta, R);
        if (exact !== null) return vec(-exact, 0);
      }
      return vec(x, 0);
    },
    draw: (b, pts) => drawRuler(b, pts),
  });

  const theta = Math.atan2(points.B.y, points.B.x);
  const pos = rulerAt(-points.P.x, theta, R);
  const exact = solveNeusis(theta, R);
  const closed = pos.gap !== null && Math.abs(pos.gap) < 1e-9 * R;
  const snap = () => {
    if (exact !== null) setPoints((old) => ({ ...old, P: vec(-exact, 0) }));
  };

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[360px] w-full touch-none"
        aria-label="Archimedes’ trisection. Drag P along the line to slide the ruler, and B round the circle to change the angle; or focus the board, use the arrow keys, and Space to switch points."
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={snap} primary={!closed}>
            Slide the ruler into place
          </ActionButton>
          <ActionButton onClick={() => setPoints({ B: polar(R, 75 * DEG), P: vec(-2.7 * R, 0) })}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(toDegrees(theta), 2)}°`} label="the angle θ = ∠AOB" tone="violet" />
          <DemoStat value={`${fixed(toDegrees(pos.angleAtP), 2)}°`} label="∠BPO, measured" />
          <DemoStat value={`${fixed(toDegrees(theta) / 3, 2)}°`} label="θ ÷ 3" tone="teal" />
          <DemoStat
            value={pos.gap === null ? '—' : `${fixed(Math.abs(pos.gap), 3)} units`}
            label="second mark’s distance from the circle"
            tone={closed ? 'emerald' : 'amber'}
          />
        </div>
        <DemoCallout tone={closed ? 'emerald' : undefined}>
          {closed
            ? 'Both marks are in place: one on the line, one on the circle, and the ruler through B. Now ∠BPO is exactly a third of θ.'
            : 'Slide P along the line. The ruler always passes through B; its two marks are one radius apart. When the second mark lands on the circle (it snaps there when close), the angle at P is θ/3.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.handle}>drag P and B</Key>
          <Key colour={INK.tangent}>the marked ruler</Key>
          <Key colour={INK.angle}>θ and the angle at P</Key>
          <Key colour={INK.result}>the marks in place</Key>
        </Legend>
        <DemoNote>
          The circle has radius {fixed(R, 1)} units, so the marks are {fixed(R, 1)} units apart. The angle at P is measured from
          the drawing. Sliding a marked ruler until two points line up (a neusis) is not one of Euclid’s moves, which is why
          this does not contradict the impossibility of trisection.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function drawRuler(b: Board, pts: RulerPts) {
  b.grid(1);
  const O = vec(0, 0);
  const A = vec(R, 0);
  const theta = Math.atan2(pts.B.y, pts.B.x);
  const pos = rulerAt(-pts.P.x, theta, R);
  const closed = pos.gap !== null && Math.abs(pos.gap) < 1e-9 * R;
  b.line(vec(-1, 0), vec(1, 0), { colour: INK.construct, width: 1.25 });
  b.circle(O, R, { colour: INK.measured, width: 1.75 });
  b.segment(O, A, { colour: INK.measured, width: 2 });
  b.segment(O, pts.B, { colour: INK.measured, width: 2 });
  b.arc(O, 0.45, 0, theta, { colour: INK.angle, width: 1.75 });
  b.text(polar(0.7, theta / 2), 'θ', { colour: INK.angle, align: 'center', dy: 4 });

  // The ruler: a translucent strip from P through B, with its two marks.
  const d = { x: pts.B.x - pts.P.x, y: pts.B.y - pts.P.y };
  const len = Math.hypot(d.x, d.y);
  if (len > 1e-9) {
    const u = { x: d.x / len, y: d.y / len };
    const far = add(pts.P, { x: u.x * (len + 0.9), y: u.y * (len + 0.9) });
    const back = add(pts.P, { x: -u.x * 0.3, y: -u.y * 0.3 });
    b.segment(back, far, { colour: 'rgba(251, 191, 36, 0.22)', width: 14 });
    b.segment(back, far, { colour: INK.tangent, width: 1.5 });
    const markColour = closed ? INK.result : INK.tangent;
    for (const m of [pts.P, pos.mark]) {
      const n = { x: -u.y * 0.22, y: u.x * 0.22 };
      b.segment(add(m, n), { x: m.x - n.x, y: m.y - n.y }, { colour: markColour, width: 3 });
    }
  }
  if (pos.Q) {
    b.point(pos.Q, closed ? INK.result : INK.measured, 4);
    b.text(pos.Q, 'Q', { colour: INK.text, dx: 6, dy: -10 });
    if (closed) {
      b.segment(O, pos.Q, { colour: INK.result, width: 1.5, dash: [5, 4] });
      b.ticks(pts.P, pos.Q, 1, INK.result);
      b.ticks(O, pos.Q, 1, INK.result);
    }
  }
  b.angle(pts.P, O, pts.B, { colour: INK.angle, radiusPx: 34, fill: closed });
  b.point(O, INK.text, 3.5);
  b.text(O, 'O', { colour: INK.text, dx: -6, dy: 18 });
  b.text(A, 'A', { colour: INK.text, dx: 6, dy: 16 });
  b.handle(pts.B, 'B');
  b.handle(pts.P, 'P');
}
