'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useBoard, type Board, type View } from '@/components/Geometry/shared/board';
import { vec, type Vec } from '@/lib/geometry/core';
import { cx, type Complex } from '@/lib/hodge/lattice';
import {
  classResidual,
  DIAGONAL,
  exactRankAtCM,
  findDips,
  GRAPH_OF_I,
  nearestExtraRelation,
  nearestPathParameter,
  pathPoint,
  PRESET_PATHS,
  samplePath,
  smallCMPoints,
  type Dip,
  type TauPath,
} from '@/lib/hodge/hodge-loci';
import { INK, MONO, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { fmtComplex, fmtQuadratic, fmtTauEquation, sci } from './format';

/**
 * E_τ × E_τ with τ moving along a path. Two integer classes are tracked: the diagonal (a Hodge class for
 * every τ) and the graph of multiplication by i (a Hodge class only at τ = i). A scan of the smallest
 * residual over all small classes independent of the diagonal finds every CM point the path crosses,
 * each refined to rounding level and identified exactly.
 */

type Mode = 'vertical' | 'arc' | 'free';
type Id = 'S' | 'E';

const VIEW: View = { xMin: -1.15, xMax: 1.15, yMin: 0.3, yMax: 2.55 };
const BOUND = 4;
const SAMPLES = 240;
const SPEED = 0.06;
const HOLD = 0.9;
const FLOOR = -16;
const CM_POINTS = smallCMPoints(BOUND, 1.15, 2.55);
const SNAP = 0.045;
const FREE_START = vec(-0.5, Math.sqrt(3) / 2);
const FREE_END = vec(0.5, Math.sqrt(3) / 2);

/** Keep an end of the free path in the picture, snapping onto the small CM points when near one. */
const constrainEnd = (_id: Id, p: Vec): Vec => {
  for (const c of CM_POINTS) if (Math.hypot(p.x - c.tau.re, p.y - c.tau.im) < SNAP) return vec(c.tau.re, c.tau.im);
  return vec(Math.max(-1.1, Math.min(1.1, p.x)), Math.max(0.35, Math.min(2.5, p.y)));
};

const toVec = (z: Complex) => vec(z.re, z.im);
const log10 = (x: number) => (x > 0 ? Math.max(FLOOR, Math.log10(x)) : FLOOR);

function drawDomain(b: Board) {
  const arc: Vec[] = [];
  for (let k = 0; k <= 48; k++) {
    const a = Math.PI / 3 + (k / 48) * (Math.PI / 3);
    arc.push(vec(Math.cos(a), Math.sin(a)));
  }
  b.polygon([vec(0.5, 2.55), ...arc, vec(-0.5, 2.55)], { colour: 'rgba(34, 211, 238, 0.25)', width: 1, fill: 'rgba(34, 211, 238, 0.03)', closed: false });
}

export function AClassTriesToStay() {
  const [mode, setMode] = useState<Mode>('vertical');
  const [t, setT] = useState(0.5);
  const [playing, setPlaying] = useState(false);
  const tRef = useRef(t);
  tRef.current = t;
  const hold = useRef(0);

  const board = useBoard<Id>({
    view: VIEW,
    initial: { S: FREE_START, E: FREE_END },
    constrain: constrainEnd,
    draggable: () => mode === 'free',
    onTap: (p) => setT(nearestPathParameter(pathRef.current, cx(p.x, Math.max(0.01, p.y)))),
    deps: [mode, t],
    draw: (b, pts) => {
      b.grid(0.5, 'rgba(148, 163, 184, 0.06)');
      drawDomain(b);
      for (const y of [1, 2]) b.text(vec(-1.1, y), `Im τ = ${y}`, { colour: INK.dim, dy: -8, font: '10px ui-sans-serif, system-ui' });
      b.text(vec(0, 0.3), 'Re τ = 0', { colour: INK.dim, dy: -8, align: 'center', font: '10px ui-sans-serif, system-ui' });
      for (const c of CM_POINTS) b.point(toVec(c.tau), 'rgba(250, 204, 21, 0.35)', 1.6);
      const p = pathRef.current;
      const line: Vec[] = [];
      for (let k = 0; k <= 80; k++) line.push(toVec(pathPoint(p, k / 80)));
      b.path(line, { colour: INK.accent, width: 2.5 });
      for (const d of dipsRef.current) {
        b.point(toVec(d.tau), INK.hodge, 4.5);
      }
      const here = toVec(pathPoint(p, tRef.current));
      b.circle(here, 9 / b.scale, { colour: INK.text, width: 1.5 });
      b.point(here, INK.text, 3.5);
      b.text(here, 'τ', { colour: INK.text, dx: 10, dy: -10 });
      if (mode === 'free') {
        b.handle(pts.S, 'start', INK.handle);
        b.handle(pts.E, 'end', INK.handle);
      }
    },
  });

  const S = board.points.S;
  const E = board.points.E;
  const path: TauPath = useMemo(() => {
    if (mode === 'vertical') return PRESET_PATHS.vertical;
    if (mode === 'arc') return PRESET_PATHS.arc;
    return { kind: 'segment', from: cx(S.x, S.y), to: cx(E.x, E.y) };
  }, [mode, S, E]);
  const pathRef = useRef(path);
  pathRef.current = path;
  const degenerate = mode === 'free' && Math.hypot(S.x - E.x, S.y - E.y) < 1e-9;

  const samples = useMemo(() => samplePath(path, [DIAGONAL, GRAPH_OF_I], SAMPLES, BOUND), [path]);
  const dips: Dip[] = useMemo(() => (degenerate ? [] : findDips(path, samples, BOUND)), [path, samples, degenerate]);
  const dipsRef = useRef(dips);
  dipsRef.current = dips;

  const tau = useMemo(() => pathPoint(path, t), [path, t]);
  const atDip = dips.find((d) => Math.abs(d.t - t) < 1e-9) ?? null;
  const nearest = useMemo(() => nearestExtraRelation(tau, BOUND), [tau]);
  const graphResidual = classResidual(GRAPH_OF_I, tau, tau);

  const nextDip = (from: number) => dips.find((d) => d.t > from + 1e-9) ?? null;

  useAnimationLoop((dt) => {
    if (hold.current > 0) {
      hold.current -= dt;
      return;
    }
    const now = tRef.current;
    const target = now + SPEED * dt;
    const d = nextDip(now);
    if (d && d.t <= target) {
      setT(d.t);
      hold.current = HOLD;
      return;
    }
    if (target >= 1) {
      setT(1);
      setPlaying(false);
      return;
    }
    setT(target);
  }, playing && !degenerate);

  const chooseMode = (m: Mode) => {
    setMode(m);
    setPlaying(false);
    setT(0.5);
  };

  // ---------------------------------------------------------------- the residual plot
  const plotRef = useRef<{ x0: number; w: number } | null>(null);
  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, 1], [FLOOR - 0.5, 0.5], { left: 46, right: 12, top: 26, bottom: 34 });
      plotRef.current = { x0: plot.left, w: plot.width };
      drawAxes(ctx, plot, [0, 0.25, 0.5, 0.75, 1], [-16, -12, -8, -4, 0], {
        xLabel: degenerate ? 'the path is a single point' : 'position along the path',
        fmtY: (v) => (v === 0 ? '1' : `10^{${v}}`.replace('-', '−')),
      });
      // Merge the refined dips into each curve so the dips reach their true depth.
      const merge = (pts: [number, number][], atDips: (d: Dip) => number): [number, number][] =>
        [...pts, ...dips.map((d): [number, number] => [d.t, log10(atDips(d))])].sort((a, b) => a[0] - b[0]);
      drawCurve(ctx, plot, merge(samples.map((s) => [s.t, log10(s.nearest)]), (d) => d.residual), INK.measured, 1.5);
      drawCurve(ctx, plot, merge(samples.map((s) => [s.t, log10(s.classes[1])]), (d) => classResidual(GRAPH_OF_I, d.tau, d.tau) ?? NaN), INK.exact, 2);
      // The diagonal: exactly zero everywhere, drawn on the floor.
      drawCurve(ctx, plot, [
        [0, FLOOR],
        [1, FLOOR],
      ], INK.algebraic, 3);
      label(ctx, 'diagonal Δ: exactly 0 for every τ', plot.left + 6, plot.y(FLOOR) - 9, INK.algebraic, 'left', '10px ui-sans-serif, system-ui');
      // Dips, labelled with the relation found, alternating heights; skipped where they would collide.
      let lastX = -Infinity;
      let row = 0;
      for (const d of dips) {
        const x = plot.x(d.t);
        ctx.fillStyle = INK.hodge;
        ctx.beginPath();
        ctx.arc(x, plot.y(log10(d.residual)), 3.5, 0, 2 * Math.PI);
        ctx.fill();
        if (x - lastX < 34 && row === 1) continue;
        row = x - lastX < 70 ? 1 - row : 0;
        lastX = x;
        label(ctx, fmtTauEquation(d.coefficients), x, plot.top - 14 + row * 12 + 2, INK.hodge, 'center', '10px ui-sans-serif, system-ui');
      }
      // The current position.
      const x = plot.x(t);
      ctx.strokeStyle = INK.text;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(x, plot.top);
      ctx.lineTo(x, plot.top + plot.height);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, `log₁₀ residual`, plot.left + plot.width - 4, plot.top + 10, INK.dim, 'right', MONO);
    },
    [samples, dips, t, degenerate],
  );

  const scrub = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0) return;
    const p = plotRef.current;
    if (!p) return;
    const [x] = pointerPos(e);
    setPlaying(false);
    setT(Math.max(0, Math.min(1, (x - p.x0) / p.w)));
  };

  const rank = atDip ? exactRankAtCM(atDip.exact) : 3;

  return (
    <DemoFrame>
      <div className="grid gap-2 p-2 md:grid-cols-[2fr_3fr]">
        <div>
          <canvas
            ref={board.ref}
            {...board.bind}
            className={`h-[300px] w-full rounded-md ${mode === 'free' ? 'touch-none' : ''}`}
            aria-label="The upper half-plane of τ, with the chosen path in cyan, faint gold dots at the CM points with small equations, bright gold dots where the path crosses one, and the current τ ringed in white. Tap the picture to move τ to the nearest point of the path. In the free mode, drag the start and end of the path."
          />
          <p className="mt-1 text-center text-xs text-muted-foreground">{mode === 'free' ? 'drag the start and end; tap to move τ' : 'tap to move τ along the path'}</p>
        </div>
        <canvas
          ref={ref}
          onPointerDown={scrub}
          onPointerMove={scrub}
          className="h-[320px] w-full touch-none rounded-md"
          aria-label="Residuals along the path on a logarithmic scale: the diagonal class on the floor at exactly zero, the class 1 + τ₁τ₂ in sky blue, which dips only at τ = i, and the smallest residual over all small classes in white, which dips to rounding level at every CM point the path crosses, each labelled with its equation. Drag across the plot to move τ."
        />
      </div>
      <DemoControls>
        <OptionGroup
          options={[
            { value: 'vertical' as Mode, label: 'Re τ = 0, from 0.6i to 2.4i' },
            { value: 'arc' as Mode, label: <>Unit circle, i to e<sup>2πi/3</sup></> },
            { value: 'free' as Mode, label: 'Free path' },
          ]}
          value={mode}
          onValueChange={chooseMode}
          aria-label="Path of τ"
        />
        <div className="flex flex-wrap items-end gap-3">
          <SimButtons
            running={playing}
            onToggle={() => {
              if (!playing && t >= 1) setT(0);
              hold.current = 0;
              setPlaying(!playing);
            }}
            onStep={() => {
              const d = nextDip(t);
              setT(d ? d.t : 1);
            }}
            onReset={() => {
              setPlaying(false);
              hold.current = 0;
              setT(0);
            }}
          />
          <LabeledSlider
            className="min-w-[180px] flex-1"
            label="Position along the path"
            value={t}
            min={0}
            max={1}
            step={0.001}
            displayValue={t.toFixed(3)}
            onValueChange={(v) => {
              setPlaying(false);
              setT(v);
            }}
          />
        </div>
        {dips.length > 0 && (
          <div className="flex flex-wrap gap-1.5" aria-label="Special points on the path">
            {dips.map((d) => (
              <ActionButton
                key={d.t}
                tone="amber"
                primary={atDip === d}
                onClick={() => {
                  setPlaying(false);
                  setT(d.t);
                }}
              >
                τ = {fmtQuadratic(d.exact)}
              </ActionButton>
            ))}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={atDip ? fmtQuadratic(atDip.exact) : fmtComplex(tau, 3)} label={atDip ? 'τ, exactly (a CM point)' : 'τ'} />
          <DemoStat value="0" label="residual of the diagonal Δ (exact)" tone="fuchsia" />
          <DemoStat value={sci(graphResidual)} label="residual of 1 + τ₁τ₂ (graph of i)" tone="blue" />
          <DemoStat value={rank} label={atDip ? 'curve classes on E × E (exact)' : 'curve classes (no extra one with entries ≤ 4 found)'} tone={atDip ? 'amber' : 'fuchsia'} />
        </div>
        <DemoCallout tone={atDip ? 'amber' : 'fuchsia'}>
          {degenerate
            ? 'The start and end coincide, so the path is a single point. Drag one end away.'
            : atDip
              ? `Here ${fmtTauEquation(atDip.coefficients)}: the smallest residual is ${sci(atDip.residual)}, and the class (${atDip.coefficients.join(', ').replace(/-/g, '−')}) is a Hodge class. In the quadratic field of τ the count is exactly ${rank}: the two fibres, the diagonal, and this one. Move off this point and it stops being a Hodge class at once.`
              : `The diagonal stays a Hodge class along the whole path: its relation τ₂ − τ₁ = 0 holds for every τ. Every other class fails here; the nearest, ${fmtTauEquation(nearest.coefficients)}, misses by ${sci(nearest.residual)}.${dips.length === 0 ? ' This path crosses no CM point with a small equation.' : ' Press Play or Step to visit the gold points where one more class survives.'}`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.algebraic}>diagonal Δ, relation τ₂ − τ₁ = 0</Key>
          <Key colour={INK.exact}>graph of i, relation 1 + τ₁τ₂ = 0</Key>
          <Key colour={INK.measured}>smallest residual over other classes (entries ≤ 4)</Key>
          <Key colour={INK.hodge}>a CM point on the path: one more Hodge class</Key>
        </Legend>
        <DemoNote>
          Residual means |n₀₀ + n₀₁τ₂ + n₁₀τ₁ + n₁₁τ₁τ₂| ÷ |n| with τ₁ = τ₂ = τ, so a class is a Hodge class exactly when its residual is 0.
          The white curve is sampled at {SAMPLES + 1} points; each dip is then refined by a golden-section search and identified as the root of
          an integer quadratic, so the gold points and the count of 4 there are exact. Away from them the count of 3 is a search result: τ
          could still satisfy an equation with larger coefficients. In the free mode the ends snap onto CM points with small equations.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
