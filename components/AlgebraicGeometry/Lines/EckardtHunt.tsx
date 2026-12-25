'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { affineCoefficients, eckardtPoints, PENTAGON, surfaceFromPoints, TRITANGENTS, concurrency, withPairs, type CubicSurface, type LineId } from '@/lib/algebraic-geometry/cubicSurface';
import { VIOLET_LOOK } from '@/lib/algebraic-geometry/shade';
import { DemoCallout, listing, useSimLoop } from '../shared/kit';
import { Plane } from '../shared/Plane';
import { SurfaceView } from '../shared/SurfaceView';
import { drawSix } from '../shared/sixPoints';
import { CUBIC_SHAPE, SIZE } from './TwentySevenLinesExplorer';
import { FAMILY, sceneLines, troubleText } from '../shared/cubicLines';

type P = [number, number][];
const START: P = [[0.35, 0.2], [0.1, 1.9], [1.75, 0.55], [1.1, -1.5], [-1.35, -1.45], [-1.7, 0.85]];
const SNAP = 4e-3;

const gaps = (s: CubicSurface) => TRITANGENTS.map((t) => ({ t, gap: concurrency(s.lines[t[0]], s.lines[t[1]], s.lines[t[2]]).gap })).sort((a, b) => a.gap - b.gap);

/** A pull under way: the three lines to bring together, the triple points to keep, and how far to try moving a point. */
interface Pull {
  triples: (readonly [LineId, LineId, LineId])[];
  step: number;
  value: number;
}
const costOf = (p: P, triples: Pull['triples']) => {
  const s = surfaceFromPoints(withPairs(p, 0), false);
  if (s.trouble.length) return Infinity;
  return triples.reduce((sum, t) => sum + concurrency(s.lines[t[0]], s.lines[t[1]], s.lines[t[2]]).gap, 0);
};
const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
/** One round: each point in turn takes the small step that helps most, if any does. */
function pullOnce(pts: P, pull: Pull): P {
  let best = pts;
  let better = false;
  for (let i = 0; i < 6; i++) {
    const from = best;
    for (const [dx, dy] of WAYS) {
      const next = from.map((q, k) => (k === i ? [q[0] + dx * pull.step, q[1] + dy * pull.step] : q)) as P;
      if (Math.abs(next[i][0]) > 2.6 || Math.abs(next[i][1]) > 2.6) continue;
      const c = costOf(next, pull.triples);
      if (c < pull.value) [best, pull.value, better] = [next, c, true];
    }
  }
  if (!better) pull.step /= 2;
  return best;
}

export function EckardtHunt() {
  const [pts, setPts] = useState<P>(START);
  const surface = useMemo(() => surfaceFromPoints(withPairs(pts, 0)), [pts]);
  const all = useMemo(() => gaps(surface), [surface]);
  const [pulling, setPulling] = useState(false);
  const pull = useRef<Pull | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const place = (p: P | ((p: P) => P)) => {
    setPulling(false);
    setPts(p);
  };
  useSimLoop(
    () => {
      const p = pull.current;
      if (!p || p.value < 1e-10 || p.step < 1e-12) {
        setPulling(false);
        return;
      }
      setPts(pullOnce(pts, p));
    },
    pulling,
    box,
  );
  const startPull = () => {
    const aim = all.find((g) => g.gap >= 1e-6);
    if (!aim || surface.trouble.length) return;
    const triples = [aim.t, ...all.filter((g) => g.gap < 1e-6).map((g) => g.t)];
    pull.current = { triples, step: 0.04, value: costOf(pts, triples) };
    setPulling(true);
  };
  const found = useMemo(() => eckardtPoints(surface, SNAP), [surface]);
  const near = all.find((g) => g.gap >= SNAP);
  const shown = useMemo(() => new Set<LineId>(found.length ? found.flatMap((f) => f.lines) : (near?.t ?? [])), [found, near]);
  const show = useMemo(() => (id: LineId) => shown.has(id), [shown]);
  const balls = useMemo(
    () => found.flatMap((f) => {
      const top = f.point.reduce((m, z) => (Math.hypot(z.re, z.im) > Math.hypot(m.re, m.im) ? z : m));
      const real = f.point.map((z) => (z.re * top.re + z.im * top.im) / (top.re ** 2 + top.im ** 2));
      return Math.abs(real[3]) > 1e-3 ? [{ at: [0, 1, 2].map((i) => (SIZE * real[i]) / real[3]) as [number, number, number], size: 0.07, ink: [1, 0.12, 0.2] as [number, number, number] }] : [];
    }),
    [found],
  );
  const scene = useMemo(() => ({ shape: CUBIC_SHAPE, coefficients: affineCoefficients(surface.coefficients, SIZE), radius: 2.3, look: VIOLET_LOOK, lines: sceneLines(surface, SIZE, show, null), balls }), [surface, show, balls]);
  const count = surface.trouble.length ? 0 : found.length;
  return (
    <DemoFrame>
      <div ref={box} className="grid md:grid-cols-[2fr_3fr]">
        <Plane
          window={{ cx: 0, cy: 0, span: 2.75 }}
          label="Six points to drag, with the lines and conics that are closest to meeting in one point."
          className="aspect-square md:aspect-auto md:h-full md:min-h-[420px]"
          grid={false}
          deps={[pts, show]}
          draw={(ctx, f) => drawSix(ctx, f, pts, show, null)}
          handles={pts.map(([x, y], i) => ({ id: String(i), x, y, label: `Point ${i + 1}`, tag: String(i + 1), colour: FAMILY.a.hex }))}
          onMove={(id, x, y) => place((p) => p.map((v, i) => (i === Number(id) ? [x, y] : v)))}
        />
        <SurfaceView scene={scene} label={`The cubic surface, with ${count} Eckardt points marked.`} className="aspect-square md:aspect-auto md:h-[440px]" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={surface.trouble.length > 0} onClick={() => (pulling ? setPulling(false) : startPull())}>{pulling ? 'Stop pulling' : 'Pull the nearest three together'}</ActionButton>
          <ActionButton onClick={() => place(PENTAGON)}>Regular pentagon and centre</ActionButton>
          <ActionButton onClick={() => place(START)}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={surface.trouble.length ? '—' : count} label="Eckardt points here" />
          <DemoStat value={surface.trouble.length || !near ? '—' : near.gap.toFixed(3)} label={near ? `gap for the next closest three: ${near.t.join(', ')}` : 'gap'} />
        </div>
        <DemoCallout>
          {surface.trouble.length ? (
            <p>{surface.trouble.slice(0, 2).map(troubleText).join(' ')}</p>
          ) : count === 0 ? (
            <p>No three lines pass through one point yet. The three that come closest are {near ? listing(near.t) : ''}. Drag a point to close the gap between them, or let the computer pull.</p>
          ) : count >= 10 ? (
            <p><strong>Ten at once.</strong> This is Clebsch’s surface of 1871. Among real surfaces with all 27 lines real, ten Eckardt points is the most there can be.</p>
          ) : (
            <p><strong>{count === 1 ? 'An Eckardt point.' : `${count} Eckardt points.`}</strong> {listing(found[0].lines)} pass through one point of the surface, marked in red{count > 1 ? ', and so do the other triples shown' : ''}. Franz Eckardt studied such points in 1876. {found[found.length - 1].gap > 1e-5 ? 'Strictly, these meet only to within the thickness of the drawing. A pull brings them exactly together.' : 'Can you make more?'}</p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
