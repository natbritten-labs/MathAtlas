'use client';

import React, { useMemo, useRef, useState } from 'react';
import { vec, type Vec } from '@/lib/geometry/core';
import { useBoard, type Board } from '@/components/Geometry/shared/board';
import {
  FACE_MAPS,
  REGULAR,
  analyseGluing,
  assess,
  blochWigner,
  cabs,
  cuspLogs,
  dihedralAngles,
  edgeResidual,
  newtonStep,
  residualNorm,
  type Complex,
} from '@/lib/poincare/ideal';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { GluingScene, type SceneView } from './GluingScene';
import { EdgeWheels, ResidualHistory } from './EdgeWheels';
import { PAIR_LETTERS, TET_COLOURS, fmt, fmtComplex, fmtDeg, fmtSci } from './kit';

/**
 * Demo 1: the figure-eight knot complement from two ideal tetrahedra. Drag the shapes z and w in the
 * complex plane (each drawn as the triangle 0, 1, z: the tetrahedron seen from its corner at ∞);
 * the edge equation, the cusp holonomies and D(z) + D(w) update live, and Newton's method walks the
 * shapes to the complete structure z = w = e^{iπ/3} one step at a time.
 */

const SCENE_HEIGHT = 300;
const VIEW = { xMin: -0.9, xMax: 1.9, yMin: -0.7, yMax: 1.9 };
const START: Record<'Z' | 'W', Vec> = { Z: vec(0.2, 0.42), W: vec(1.05, 1.4) };
const STEP_SECONDS = 0.6;
const MAX_STEPS = 40;
const DONE = 1e-13;

const toC = (p: Vec): Complex => [p.x, p.y];
const toV = (z: Complex): Vec => vec(z[0], z[1]);

type Outcome = 'running' | 'converged' | 'stuck' | 'diverged';

function drawTriangle(b: Board, z: Vec, colour: string) {
  const flipped = z.y < 0;
  b.polygon([vec(0, 0), vec(1, 0), z], { colour, width: 2, fill: flipped ? INK.badSoft : `${colour}22` });
  if (Math.abs(z.y) > 0.04) {
    b.angle(vec(0, 0), vec(1, 0), z, { colour, radiusPx: 18 });
    b.angle(vec(1, 0), vec(0, 0), z, { colour, radiusPx: 18 });
    b.angle(z, vec(0, 0), vec(1, 0), { colour, radiusPx: 18 });
  }
}

export function TwoTetrahedra() {
  const [view, setView] = useState<SceneView>('tetrahedra');
  const [pair, setPair] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [history, setHistory] = useState<number[]>(() => [residualNorm(toC(START.Z), toC(START.W), null)]);
  const [outcome, setOutcome] = useState<Outcome>('running');
  const clock = useRef(0);
  const analysis = useMemo(() => analyseGluing(), []);

  const { ref, points, setPoints, bind } = useBoard<'Z' | 'W'>({
    view: VIEW,
    initial: START,
    constrain: (_id, p) => {
      const q = vec(Math.max(VIEW.xMin + 0.02, Math.min(VIEW.xMax - 0.02, p.x)), Math.max(VIEW.yMin + 0.02, Math.min(VIEW.yMax - 0.02, p.y)));
      // A shape exactly at 0 or 1 is not a tetrahedron at all: keep a hair's breadth away.
      for (const c of [0, 1]) if (Math.hypot(q.x - c, q.y) < 0.01) return vec(q.x, q.y >= 0 ? 0.01 : -0.01);
      return q;
    },
    draw: (b, pts) => {
      b.grid(0.5);
      b.axes(0.5);
      // The two circles |z| = 1 and |1 − z| = 1 cross at e^{iπ/3}, the regular shape.
      b.circle(vec(0, 0), 1, { colour: INK.grid, dash: [4, 4] });
      b.circle(vec(1, 0), 1, { colour: INK.grid, dash: [4, 4] });
      b.point(toV(REGULAR), INK.good, 4);
      b.text(toV(REGULAR), 'e^{iπ/3}', { colour: INK.good, dx: 8, dy: -10 });
      b.segment(vec(VIEW.xMin, 0), vec(VIEW.xMax, 0), { colour: INK.bad, width: 1.5 });
      b.text(vec(VIEW.xMin, 0), 'flat (real axis)', { colour: INK.bad, dx: 4, dy: 12 });
      drawTriangle(b, pts.Z, TET_COLOURS[0]);
      drawTriangle(b, pts.W, TET_COLOURS[1]);
      b.point(vec(0, 0), INK.text, 3);
      b.point(vec(1, 0), INK.text, 3);
      b.text(vec(0, 0), '0', { colour: INK.text, dx: -10, dy: 12 });
      b.text(vec(1, 0), '1', { colour: INK.text, dx: 6, dy: 12 });
      b.handle(pts.Z, 'z', TET_COLOURS[0]);
      b.handle(pts.W, 'w', TET_COLOURS[1]);
    },
    onDragEnd: (_id, pts) => {
      setHistory([residualNorm(toC(pts.Z), toC(pts.W), null)]);
      setOutcome('running');
    },
  });

  const z = toC(points.Z);
  const w = toC(points.W);
  const residual = residualNorm(z, w, null);
  const edge = edgeResidual(z, w);
  const cusp = cuspLogs(z, w);
  const now = assess(z, w, null);
  const dSum = blochWigner(z) + blochWigner(w);
  const anglesZ = dihedralAngles(z);
  const anglesW = dihedralAngles(w);
  const modulus = cabs([z[0] * (1 - z[0]) + z[1] * z[1], z[1] * (1 - 2 * z[0])]) * cabs([w[0] * (1 - w[0]) + w[1] * w[1], w[1] * (1 - 2 * w[0])]);

  const stepOnce = (): boolean => {
    const r0 = residualNorm(z, w, null);
    if (r0 < DONE) {
      setOutcome('converged');
      return false;
    }
    if (history.length > MAX_STEPS) {
      setOutcome('stuck');
      return false;
    }
    const next = newtonStep(z, w, null);
    if (!next) {
      setOutcome('stuck');
      return false;
    }
    const r = residualNorm(next.z, next.w, null);
    const inView = cabs(next.z) < 8 && cabs(next.w) < 8;
    if (!Number.isFinite(r) || !inView) {
      setOutcome('diverged');
      return false;
    }
    setPoints({ Z: toV(next.z), W: toV(next.w) });
    setHistory((h) => [...h, r]);
    if (r < DONE) {
      setOutcome('converged');
      return false;
    }
    return true;
  };

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < STEP_SECONDS) return;
    clock.current = 0;
    if (!stepOnce()) setRunning(false);
  }, running);

  const reset = () => {
    setRunning(false);
    setPoints(START);
    setHistory([residualNorm(toC(START.Z), toC(START.W), null)]);
    setOutcome('running');
  };

  const steps = history.length - 1;
  let message: string;
  if (now.status === 'geometric') {
    message = `Solved in ${steps} Newton step${steps === 1 ? '' : 's'}: z = w = e^{iπ/3}, two regular ideal tetrahedra with every dihedral angle 60°. Both edges close up at exactly 360°, both holonomies are 0, and the volume D(z) + D(w) = ${fmt(now.volume ?? NaN, 10)}.`;
  } else if (now.status === 'non-geometric') {
    message = 'Newton found a solution of the equations, but with a tetrahedron turned inside out (a shape below the real axis, drawn in red). That is not a hyperbolic structure: drag both shapes above the axis and solve again.';
  } else if (now.status === 'degenerate') {
    message = 'The equations hold, but a tetrahedron has gone flat (its shape is on the real axis). Drag the shapes up and solve again.';
  } else if (outcome === 'diverged') {
    message = 'Newton’s method ran off to infinity from here. Start it closer: drag z and w nearer the green point.';
  } else if (outcome === 'stuck') {
    message = 'Newton’s method is not settling from here. Drag the shapes somewhere else and try again.';
  } else {
    message = `Not glued yet: the angles round edge 1 total ${fmtDeg(Math.PI * 2 + edge[1])} instead of 360°, and the cusp is not complete (log H(m) ≠ 0). Press Play to let Newton’s method fix both.`;
  }

  const selectedText =
    pair === null
      ? null
      : (() => {
          const m = FACE_MAPS[pair];
          const from = [0, 1, 2, 3].filter((k) => k !== pair);
          return `Face ${PAIR_LETTERS[pair]}: corners ${from.join(', ')} of the first tetrahedron are glued to corners ${from.map((k) => m[k]).join(', ')} of the second.`;
        })();

  return (
    <DemoFrame>
      <GluingScene view={view} pair={pair} height={SCENE_HEIGHT} />
      <div className="grid gap-px border-t bg-border md:grid-cols-2">
        <div className="bg-card">
          <canvas ref={ref} {...bind} aria-label="Complex plane: drag the shapes z and w" className="h-[340px] w-full touch-none" />
        </div>
        <div className="bg-card">
          <EdgeWheels z={z} w={w} analysis={analysis} />
          <ResidualHistory history={history} />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <OptionGroup
            aria-label="What the 3D view shows"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'knot', label: 'The knot' },
              { value: 'tetrahedra', label: 'Its complement: two tetrahedra' },
            ]}
          />
          {view === 'tetrahedra' && (
            <OptionGroup<string>
              aria-label="Highlight a face pairing"
              value={pair === null ? 'all' : String(pair)}
              onValueChange={(v) => setPair(v === 'all' ? null : Number(v))}
              options={[{ value: 'all', label: 'All faces' }, ...PAIR_LETTERS.map((l, i) => ({ value: String(i), label: `Face ${l}` }))]}
            />
          )}
        </div>
        <SimButtons
          running={running}
          onToggle={() => {
            if (running) setRunning(false);
            else if (residual < DONE) setOutcome('converged');
            else {
              clock.current = STEP_SECONDS;
              setRunning(true);
            }
          }}
          onStep={() => {
            stepOnce();
          }}
          onReset={reset}
          resetLabel="Reset shapes"
        />
        {selectedText && view === 'tetrahedra' && <DemoCallout tone="cyan">{selectedText}</DemoCallout>}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="edge equation residual |E|" value={fmtSci(cabs(edge))} />
          <DemoStat label="|z(1 − z) w(1 − w)| (must be 1)" value={fmt(modulus, 4)} />
          <DemoStat label="log H(m), meridian" value={fmtComplex(cusp.meridian, 3)} />
          <DemoStat label="log H(l), longitude" value={fmtComplex(cusp.longitude, 3)} />
          <DemoStat label={now.status === 'geometric' ? 'volume D(z) + D(w)' : 'D(z) + D(w), not yet a volume'} value={fmt(dSum, 10)} tone={now.status === 'geometric' ? 'emerald' : undefined} />
          <DemoStat label="angles of z" value={anglesZ.map((a) => fmtDeg(a, 0)).join(' ')} />
          <DemoStat label="angles of w" value={anglesW.map((a) => fmtDeg(a, 0)).join(' ')} />
          <DemoStat label="Newton steps" value={String(steps)} />
        </div>
        <DemoCallout tone={now.status === 'geometric' ? 'emerald' : now.status === 'failed' ? undefined : 'rose'}>{message}</DemoCallout>
        <Legend>
          <Key colour={TET_COLOURS[0]}>tetrahedron with shape z</Key>
          <Key colour={TET_COLOURS[1]}>tetrahedron with shape w</Key>
          <Key colour={INK.good}>
            the solution e<sup>iπ/3</sup>
          </Key>
          <Key colour={INK.bad}>flat or inside out</Key>
        </Legend>
        <DemoNote>
          Each shape is drawn as the triangle with corners 0, 1 and z: the tetrahedron seen from its fourth corner at infinity, so its three angles are the
          tetrahedron’s dihedral angles. The wheels add up the six angles that meet round each edge of the glued space; the gluing (computed from the face pairings
          above) has {analysis.edgeClasses.length} edges, {analysis.vertexClasses} cusp and H₁ = {analysis.homology}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
