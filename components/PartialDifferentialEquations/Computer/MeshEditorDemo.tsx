'use client';

import { useMemo, useState } from 'react';
import { cornerAnswer, inRoom, refine, ROOM, solveRoom, startPoints } from '@/lib/pdes/elements';
import type { P2 } from '@/lib/pdes/mesh';
import { colourAt, EMBER } from '../shared/colours';
import { paintMesh, plan, trace2 } from '../shared/ShapePad';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, Grip, INK, Key, Legend, OptionGroup, Pair, Panel, Row, Scale, sci, Stage, Stats, tens } from '../shared/kit';

const REACH = 1.12;
const CAP = 900;
const inner = ([x, y]: P2) => inRoom(x, y) && Math.abs(x) < 0.985 && Math.abs(y) < 0.985 && !(Math.abs(x) < 0.015 && y < 0.015) && !(Math.abs(y) < 0.015 && x > -0.015);
/** A mesh of triangles that the reader places by hand, on a room with an awkward corner. */
export function MeshEditorDemo() {
  const [points, setPoints] = useState<P2[]>(() => startPoints(3));
  const [chosen, setChosen] = useState(() => startPoints(3).findIndex(([x, y]) => Math.abs(x + 1 / 3) < 0.01 && Math.abs(y - 1 / 3) < 0.01));
  const [view, setView] = useState<'answer' | 'error'>('error');
  const [past, setPast] = useState<{ n: number; error: number; even: boolean }[]>([]);
  const solved = useMemo(() => solveRoom(points), [points]);
  const { mesh, u, error } = solved;
  // The truth for evenly spaced points, to compare with.
  const even = useMemo(() => [2, 3, 4, 6, 8, 11, 15].map((k) => ({ n: startPoints(k).length, error: solveRoom(startPoints(k)).error })), []);
  const change = (next: P2[], evenly = false) => {
    setPast([...past.slice(-24), { n: points.length, error, even: evenly }]);
    setPoints(next);
  };
  const moveTo = (x: number, y: number) => {
    const q: P2 = [x, y];
    if (chosen < 0 || !points[chosen] || !inner(points[chosen]) || !inner(q)) return;
    if (points.some((p, i) => i !== chosen && Math.hypot(p[0] - x, p[1] - y) < 0.02)) return;
    setPoints(points.map((p, i) => (i === chosen ? q : p)));
  };
  const tap = (x: number, y: number, unit: number) => {
    let [best, found] = [16 / unit, -1];
    points.forEach((p, i) => {
      const d = Math.hypot(p[0] - x, p[1] - y);
      if (d < best) [best, found] = [d, i];
    });
    if (found >= 0) return setChosen(inner(points[found]) ? found : -1);
    if (!inner([x, y]) || points.length >= CAP) return;
    change([...points, [x, y]]);
    setChosen(points.length);
  };
  const full = points.length > CAP * 0.8;
  const off = mesh.x.map((x, i) => Math.abs(u[i] - cornerAnswer(x, mesh.y[i])));
  // Within a triangle the error is largest between the corners, so it is measured in the middle.
  const inside = mesh.triangles.map((t) => {
    const at = (a: ArrayLike<number>) => (a[t[0]] + a[t[1]] + a[t[2]]) / 3;
    return Math.abs(at(u) - cornerAnswer(at(mesh.x), at(mesh.y)));
  });
  const worst = Math.max(...inside, ...off);
  const rival = even.reduce((b, e) => (Math.abs(Math.log(e.n / points.length)) < Math.abs(Math.log(b.n / points.length)) ? e : b));
  const grip = chosen >= 0 ? points[chosen] : null;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Tap to add a point, or drag the chosen one">
          <Stage
            label={`An L-shaped room cut into ${mesh.triangles.length} triangles`}
            height={(w) => Math.min(w, 420)}
            pointer={{ start: (x, y, w, h) => { const p = plan(w, h, REACH); tap(...p.at(x, y), p.unit); return null; }, move: () => {} }}
            draw={(ctx, w, h) => {
              const p = plan(w, h, REACH);
              if (view === 'answer') paintMesh(ctx, p, mesh, (i) => 1.6 * u[i] - 1, EMBER);
              else mesh.triangles.forEach((t, k) => {
                trace2(ctx, p, t.map((i) => [mesh.x[i], mesh.y[i]] as P2));
                ctx.fillStyle = `rgb(${colourAt(EMBER, Math.sqrt(inside[k] / 0.08)).join(',')})`;
                ctx.fill();
              });
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
              ctx.lineWidth = mesh.triangles.length > 600 ? 0.4 : 0.9;
              for (const t of mesh.triangles) {
                trace2(ctx, p, t.map((i) => [mesh.x[i], mesh.y[i]] as P2));
                ctx.stroke();
              }
              trace2(ctx, p, ROOM);
              ctx.strokeStyle = INK.wall;
              ctx.lineWidth = 3;
              ctx.stroke();
              if (points.length < 260) for (const [x, y] of points) disc(ctx, p.px(x), p.py(y), 2.6, INK.exact);
            }}
            overlay={(w, h) => {
              if (!grip) return null;
              const p = plan(w, h, REACH);
              return <Grip x={p.px(grip[0])} y={p.py(grip[1])} colour={INK.start} name="Chosen point" value={`${fmt(grip[0], 2)}, ${fmt(grip[1], 2)}`} onMove={(x, y) => moveTo(...p.at(x, y))} onNudge={(x, y) => moveTo(grip[0] + 0.03 * x, grip[1] + 0.03 * y)} />;
            }}
          />
        </Panel>
        <Panel title="Error against number of points">
          <Stage label="Error against number of points, on logarithmic scales" height={(w) => Math.min(w, 420)} draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [15, 1000], y: [2e-4, 0.05], logX: true, logY: true, xTicks: [20, 50, 100, 200, 500], yTicks: [0.001, 0.01], yText: tens, left: 48, xName: 'points', yName: 'average error' });
            c.curve(even.map((e) => [e.n, e.error] as const), INK.wall, 2, [6, 5]);
            for (const q of past) c.dot(q.n, q.error, INK.nowSoft, 4);
            c.curve([...past, { n: points.length, error }].map((q) => [q.n, q.error] as const), INK.now, 1.6);
            c.dot(points.length, error, INK.start, 6);
          }} />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Scale colours={EMBER} from={view === 'error' ? 'exact' : '0'} to={view === 'error' ? 'worst' : '1.25'} />
          <Key colour={INK.start} dot>your mesh</Key>
          <Key colour={INK.wall} dashed>even meshes</Key>
        </Legend>
        <Row>
          <ActionButton disabled={full} onClick={() => change(refine(solved, 0.12))}>Refine where in doubt</ActionButton>
          <ActionButton disabled={full} onClick={() => change(refine(solved, 1), true)}>Refine everywhere</ActionButton>
          <ActionButton onClick={() => { setPast([]); setPoints(startPoints(3)); setChosen(-1); }}>Start again</ActionButton>
          {grip && <ActionButton onClick={() => { change(points.filter((_, i) => i !== chosen)); setChosen(-1); }}>Remove the chosen point</ActionButton>}
          <OptionGroup aria-label="Colours show" options={[{ value: 'error', label: 'Error' }, { value: 'answer', label: 'Answer' }]} value={view} onValueChange={setView} />
        </Row>
        <Stats>
          <DemoStat value={String(points.length)} label="points" />
          <DemoStat value={sci(error, 1)} label="average error" />
          <DemoStat value={sci(worst, 1)} label="worst error found" />
          <DemoStat value={sci(rival.error, 1)} label={`average error of an even mesh with ${rival.n} points`} />
        </Stats>
        <Callout>
          {full
            ? 'That is enough points for this page. Compare your line with the dashed one: where the points sit matters as much as how many there are.'
            : clamp(error / rival.error, 0, 9) < 0.7 && points.length > 30
              ? `With ${points.length} points your mesh beats the even one of ${rival.n}. The points are where the answer bends hardest.`
              : 'The error glows round the corner that sticks into the room. Put more triangles there. The button “where in doubt” finds the spot without knowing the answer: it looks for triangles whose slopes do not fit their neighbours’.'}
        </Callout>
        <DemoNote>Laplace’s equation with straight pieces on triangles. The walls are held at r<sup>2/3</sup> sin(2θ/3), which is also the exact answer inside, so errors can be measured. Meshes stop near {CAP} points.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
