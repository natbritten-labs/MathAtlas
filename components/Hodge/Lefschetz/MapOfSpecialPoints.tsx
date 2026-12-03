'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fitView, makeBoard, useBoard, type Board, type View } from '@/components/Geometry/shared/board';
import { vec, type Vec } from '@/lib/geometry/core';
import { cx, exactHomRank, SPECIAL_TAUS, type Quadratic } from '@/lib/hodge/lattice';
import { isogenousPoints, mobiusQuadratic, truncatedDomainArea, type SpecialPoint } from '@/lib/hodge/special-points';
import { INK, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fmt, fmtComplex, fmtMatrix } from './format';

/**
 * The fundamental domain for τ₂, with every point τ₂ whose curve is isogenous to E_τ₁ by an isogeny of
 * degree at most N (the images of τ₁ under the primitive Hermite forms, reduced and de-duplicated by
 * `isogenousPoints`). τ₁ is dragged on a small picture of the same domain. For the CM points i and
 * ρ = e^{2πi/3} each image is also computed exactly, and a gold ring marks the points where the exact
 * curve-class count on E₁ × E₂ is 4 rather than 3.
 */

type Id = 'T';
const TOP = 3;
const MAP_VIEW: View = { xMin: -0.62, xMax: 0.62, yMin: 0.72, yMax: TOP + 0.08 };
const PICK_VIEW: View = { xMin: -0.62, xMax: 0.62, yMin: 0.78, yMax: 2.25 };
const PICK_TOP = 2.2;
const RHO = vec(-0.5, Math.sqrt(3) / 2);
const I = vec(0, 1);
const GENERIC = vec(0.3, Math.PI / 3);
const SNAP = 0.03;
const EPSILONS = [0.01, 0.003, 0.001] as const;

/** Keep τ₁ in the fundamental domain (cut off at PICK_TOP), snapping onto i and ρ when near them. */
const constrainTau = (_id: Id, p: Vec): Vec => {
  for (const s of [I, RHO]) if (Math.hypot(p.x - s.x, p.y - s.y) < SNAP) return s;
  let x = Math.max(-0.5, Math.min(0.5, p.x));
  let y = Math.max(0.5, Math.min(PICK_TOP, p.y));
  if (x * x + y * y < 1) {
    const r = Math.hypot(x, y);
    x /= r;
    y /= r;
  }
  if (y < Math.sqrt(3) / 2) return x < 0 ? RHO : vec(0.5, Math.sqrt(3) / 2);
  return vec(x, y);
};

function domainOutline(b: Board, top: number) {
  const arc: Vec[] = [];
  for (let k = 0; k <= 60; k++) {
    const a = Math.PI / 3 + (k / 60) * (Math.PI / 3);
    arc.push(vec(Math.cos(a), Math.sin(a)));
  }
  b.polygon([vec(0.5, top), ...arc, vec(-0.5, top)], { colour: 'rgba(34, 211, 238, 0.6)', width: 1.5, fill: 'rgba(34, 211, 238, 0.05)' });
}

const exactPoint = (t: Vec): Quadratic | null => (t === I ? SPECIAL_TAUS.square : t === RHO ? SPECIAL_TAUS.hexagonal : null);

interface Marked extends SpecialPoint {
  /** the exact curve-class count when τ₁ is a CM point, else null */
  exactRank: number | null;
}

function pointRadius(degree: number) {
  return Math.max(1.6, 6 / Math.sqrt(degree));
}

export function MapOfSpecialPoints() {
  const [N, setN] = useState(12);
  const [playing, setPlaying] = useState(false);
  const [showEps, setShowEps] = useState(false);
  const [eps, setEps] = useState<number>(0.01);
  const [selected, setSelected] = useState<number | null>(null);
  const clock = useRef(0);

  const picker = useBoard<Id>({
    view: PICK_VIEW,
    initial: { T: GENERIC },
    constrain: constrainTau,
    draw: (b, pts) => {
      b.grid(0.5, 'rgba(148, 163, 184, 0.06)');
      domainOutline(b, PICK_TOP + 0.2);
      b.text(I, 'i', { colour: INK.muted, dx: 8, dy: 12 });
      b.text(RHO, 'ρ', { colour: INK.muted, dx: 8, dy: 12 });
      b.point(I, INK.muted, 2);
      b.point(RHO, INK.muted, 2);
      b.handle(pts.T, 'τ₁', INK.handle);
    },
  });
  const T = picker.points.T;
  const tau1 = useMemo(() => cx(T.x, T.y), [T]);
  const exact1 = exactPoint(T);

  const points: Marked[] = useMemo(() => {
    const pts = isogenousPoints(tau1, N);
    return pts.map((p) => {
      if (!exact1) return { ...p, exactRank: null };
      const q = mobiusQuadratic(p.matrix, exact1);
      return { ...p, exactRank: q ? 2 + exactHomRank(exact1, q) : null };
    });
  }, [tau1, N, exact1]);
  const shown = useMemo(() => points.map((p, k) => ({ p, k })).filter(({ p }) => p.tau.im <= TOP), [points]);
  const sel = selected !== null && selected < points.length ? points[selected] : null;

  // Grow N automatically: one step every 0.3 s, stopping at 40.
  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.3) return;
    clock.current = 0;
    setN((n) => {
      if (n >= 40) {
        setPlaying(false);
        return 40;
      }
      return n + 1;
    });
  }, playing);

  const viewRef = useRef<{ width: number; height: number } | null>(null);
  const ref = useCanvas(
    (ctx, width, height) => {
      viewRef.current = { width, height };
      const b = makeBoard(ctx, width, height, MAP_VIEW);
      for (const y of [1, 2, 3]) {
        b.segment(vec(-0.5, y), vec(0.5, y), { colour: 'rgba(148, 163, 184, 0.1)', width: 1 });
        b.text(vec(-0.5, y), `Im τ = ${y}`, { colour: INK.dim, dx: -6, align: 'right', font: '10px ui-sans-serif, system-ui' });
      }
      domainOutline(b, TOP + 0.08);
      b.text(vec(0, Math.sqrt(3) / 2 + 0.13), '|τ| = 1', { colour: 'rgba(34, 211, 238, 0.7)', align: 'center', font: '10px ui-sans-serif, system-ui' });
      // Larger degrees first, so the small-degree points sit on top.
      const order = [...shown].sort((u, v) => v.p.degree - u.p.degree);
      for (const { p } of order) {
        const c = vec(p.tau.re, p.tau.im);
        if (showEps) {
          b.point(c, 'rgba(148, 163, 184, 0.35)', 1);
          b.circle(c, eps, { colour: 'rgba(232, 121, 249, 0.85)', width: 1, fill: 'rgba(232, 121, 249, 0.35)' });
        } else b.point(c, p.degree === 1 ? INK.handle : INK.algebraic, pointRadius(p.degree));
        if (!showEps && p.exactRank === 4) b.circle(c, (pointRadius(p.degree) + 2.5) / b.scale, { colour: INK.hodge, width: 1.2 });
      }
      if (sel && sel.tau.im <= TOP) {
        const c = vec(sel.tau.re, sel.tau.im);
        b.circle(c, 9 / b.scale, { colour: INK.text, width: 1.5 });
      }
      const above = points.length - shown.length;
      if (above > 0) b.text(vec(0, TOP), `${above} more above Im τ = ${TOP}`, { colour: INK.muted, dy: -10, align: 'center', font: '10px ui-sans-serif, system-ui' });
    },
    [shown, points.length, showEps, eps, sel],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const v = viewRef.current;
    if (!v) return;
    const [x, y] = pointerPos(e);
    const { toScreen } = fitView(MAP_VIEW, v.width, v.height);
    let best: number | null = null;
    let bestD = e.pointerType === 'mouse' ? 14 : 24;
    for (const { p, k } of shown) {
      const [sx, sy] = toScreen(vec(p.tau.re, p.tau.im));
      const d = Math.hypot(sx - x, sy - y);
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    }
    if (best !== null || e.type === 'pointerdown') setSelected(best);
  };

  const area = truncatedDomainArea(TOP);
  const coverBound = (shown.length * Math.PI * eps * eps) / area;
  const isogenyRank = exact1 ? 4 : 3;

  return (
    <DemoFrame>
      <div className="grid gap-2 sm:grid-cols-[2fr_1fr]">
        <canvas
          ref={ref}
          onPointerMove={pick}
          onPointerDown={pick}
          className="h-[420px] w-full rounded-md"
          aria-label="The fundamental domain for τ₂, bounded by the arc |τ| = 1 and the lines Re τ = ±½. Fuchsia dots mark every τ₂ whose curve is isogenous to the curve of τ₁ by an isogeny of degree at most N, larger for smaller degree. Point at a dot to read its isogeny matrix."
        />
        <div>
          <canvas
            ref={picker.ref}
            {...picker.bind}
            className="h-[200px] w-full touch-none rounded-md"
            aria-label="A small copy of the fundamental domain with τ₁ as a draggable point; it snaps onto i and ρ. Focus it and use the arrow keys to move τ₁."
          />
          <p className="mt-1 text-center text-xs text-muted-foreground">drag τ₁ here</p>
          <div className="mt-2 rounded-lg border border-border/60 p-3 text-xs">
            {sel ? (
              <>
                <div className="text-muted-foreground">selected point</div>
                <div className="font-mono tabular-nums" style={{ color: INK.algebraic }}>
                  τ₂ ≈ {fmtComplex(sel.tau, 3)}
                </div>
                <div className="mt-1 font-mono tabular-nums">M = {fmtMatrix(sel.matrix)}</div>
                <div className="mt-1">
                  τ₂ = M·τ₁, isogeny of degree <span className="font-mono">{sel.degree}</span>
                  {sel.degree === 1 ? ' (the same curve as τ₁)' : ''}
                </div>
                <div className="mt-1">
                  curve classes on E₁ × E₂:{' '}
                  <span className="font-mono" style={{ color: sel.exactRank === 4 ? INK.hodge : INK.algebraic }}>
                    {sel.exactRank ?? 3}
                  </span>
                  {sel.exactRank !== null ? ' (exact)' : ' (if τ₁ has no complex multiplication)'}
                </div>
              </>
            ) : (
              <span className="text-muted-foreground">Point at or tap a dot to read its isogeny matrix and degree.</span>
            )}
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => picker.setPoints({ T: GENERIC })}>Generic τ₁</ActionButton>
          <ActionButton onClick={() => picker.setPoints({ T: I })}>τ₁ = i</ActionButton>
          <ActionButton onClick={() => picker.setPoints({ T: RHO })}><>
            τ₁ = ρ = e<sup>2πi/3</sup>
          </></ActionButton>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider
            className="min-w-[200px] flex-1"
            label="Largest isogeny degree N"
            value={N}
            min={1}
            max={40}
            step={1}
            displayValue={`${N}`}
            onValueChange={(v) => {
              setPlaying(false);
              setN(v);
            }}
            tone="fuchsia"
          />
          <ActionButton
            primary
            onClick={() => {
              if (!playing && N >= 40) setN(1);
              clock.current = 0;
              setPlaying(!playing);
            }}
          >
            {playing ? 'Pause' : 'Grow N'}
          </ActionButton>
          <ToggleButton pressed={showEps} onPressedChange={setShowEps} tone="fuchsia">
            Draw ε-discs
          </ToggleButton>
          {showEps && (
            <OptionGroup
              options={EPSILONS.map((e) => ({ value: e, label: `ε = ${e}` }))}
              value={eps}
              onValueChange={setEps}
              aria-label="Radius of the discs"
            />
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={points.length} label={`points isogenous to τ₁, degree ≤ ${N}`} tone="fuchsia" />
          <DemoStat value={shown.length} label={`drawn (Im τ ≤ ${TOP})`} />
          <DemoStat value={`≤ ${fmt(100 * coverBound, coverBound < 0.001 ? 3 : 1)}%`} label={`of the drawn domain within ε = ${eps} of them`} />
          <DemoStat value={isogenyRank} label={exact1 ? 'curve classes at every point (exact)' : 'curve classes at each point (no CM)'} tone={exact1 ? 'amber' : 'fuchsia'} />
        </div>
        <DemoCallout tone="fuchsia">
          {exact1
            ? `τ₁ is a CM point, and every point isogenous to it lies in the same imaginary quadratic field: exact arithmetic gives 4 curve classes at each of the ${points.length} points (gold rings). Everywhere else in the domain the count is 2.`
            : `At each of these ${points.length} points E₁ × E₂ has an extra curve class, the graph of an isogeny, and the count jumps from 2 to 3. Raise N and they spread through the whole domain, yet the discs round them cover a vanishing share as ε shrinks: dense, but thin.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.algebraic}>an isogenous τ₂ (bigger dot: smaller degree)</Key>
          <Key colour={INK.handle}>τ₁ itself (degree 1)</Key>
          <Key colour={INK.hodge}>exact count 4 (complex multiplication)</Key>
        </Legend>
        <DemoNote>
          The points are the images of τ₁ under the integer matrices [[a, b], [0, d]] with ad ≤ N, 0 ≤ b &lt; d and no common factor, moved
          into the domain and merged when they coincide; each keeps the smallest degree that reaches it. The disc share is an upper bound,
          (number of drawn points) × πε² ÷ (area of the drawn domain), so it ignores overlaps. The counts of 3 assume τ₁ has no complex
          multiplication, which a dragged 16-digit number cannot be shown to satisfy; for i and ρ the counts are exact.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
