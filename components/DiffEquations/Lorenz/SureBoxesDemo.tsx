'use client';

import { useMemo, useRef, useState } from 'react';
import { hull, lorenzStep, nextHit, skewFrom, skewStep, sureStep, type Box3, type Skew, type V3 } from '@/lib/diff-equations/lorenz';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, Grip, INK, KeepPair, Key, LabeledSlider, layout, Legend, OptionGroup, Pair, Panel, PlayButtons, sci, Stage, Stats, tens, useRunning, useSimLoop, type Axes } from '../shared/kit';

const R = 28;
const H = 0.01;
/** A place on the attractor, and the wings themselves. */
const START: V3 = (() => {
  let s: V3 = [1, 1, 20];
  for (let i = 0; i < 6000; i++) s = lorenzStep(R, s, H);
  return s;
})();
const WINGS = (() => {
  const out: [number, number][] = [];
  let s = START;
  for (let i = 0; i < 5000; i++) {
    s = lorenzStep(R, s, H);
    out.push([s[0], s[2]]);
  }
  return out;
})();
const CROSS = (() => {
  const out: number[] = [];
  let p = nextHit(R, START[0], START[1], 0.01)!;
  for (let i = 0; i < 700; i++) {
    p = nextHit(R, p.x, p.y, 0.01) ?? p;
    out.push(p.x, p.y);
  }
  return out;
})();
const LIMIT = 12;
interface Chase {
  t: number;
  plain: Box3 | null;
  turned: Skew | null;
  point: V3;
  boxes: { t: number; b: Box3; corners: [number, number][] | null }[];
  plainWidth: [number, number][];
  turnedWidth: [number, number][];
  plainEnd: number | null;
  turnedEnd: number | null;
}
const widest = (b: Box3) => Math.max(...b.map((c) => c[1] - c[0]));
const begin = (size: number): Chase => {
  const q = START.map((v) => [v - size / 2, v + size / 2] as const) as unknown as Box3;
  return { t: 0, plain: q, turned: skewFrom(q), point: START, boxes: [], plainWidth: [[0, size]], turnedWidth: [[0, size]], plainEnd: null, turnedEnd: null };
};
/** The outline of a skew box seen from the side (x against z). */
function outline(k: Skew): [number, number][] {
  const pts: [number, number][] = [];
  for (let c = 0; c < 8; c++) {
    const v = [0, 1, 2].map((j) => k.size[j][(c >> j) & 1]);
    pts.push([k.middle[0] + k.turn[0].reduce((s, a, j) => s + a * v[j], 0), k.middle[2] + k.turn[2].reduce((s, a, j) => s + a * v[j], 0)]);
  }
  // Convex hull.
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: [number, number][]) => {
    const out: [number, number][] = [];
    for (const p of list) {
      while (out.length > 1) {
        const [a, b] = [out[out.length - 2], out[out.length - 1]];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(pts), ...half([...pts].reverse())];
}
function step(c: Chase) {
  c.t += H;
  c.point = lorenzStep(R, c.point, H);
  if (c.plain) {
    c.plain = sureStep(c.plain, H, R);
    if (c.plain && widest(c.plain) > 60) c.plain = null;
    if (c.plain) c.plainWidth.push([c.t, widest(c.plain)]);
    else c.plainEnd = c.t;
  }
  if (c.turned) {
    c.turned = skewStep(c.turned, H, R);
    if (c.turned && widest(hull(c.turned)) > 40) c.turned = null;
    if (c.turned) {
      const b = hull(c.turned);
      c.turnedWidth.push([c.t, widest(b)]);
      if (Math.round(c.t / H) % 4 === 0) c.boxes.push({ t: c.t, b, corners: outline(c.turned) });
    } else c.turnedEnd = c.t;
  }
}
const over = (c: Chase) => (!c.plain && !c.turned) || c.t >= LIMIT;
const SHEET: Axes = { x: [-18, 18], y: [-24, 24], xTicks: [-10, 0, 10], yTicks: [-20, -10, 0, 10, 20], xName: 'x', yName: 'y, on the sheet z = 27', left: 32, right: 10, top: 22, bottom: 36 };
/** Boxes that are certain to hold the truth: how a computer that rounds can still prove a theorem about chaos. */
export function SureBoxesDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'box' | 'sheet'>('box');
  const [size, setSize] = useState(-2.5);
  const [at, setAt] = useState<[number, number]>([3.6, 0.6]);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const chase = useRef<Chase | null>(null);
  if (!chase.current) {
    chase.current = begin(10 ** -2.5);
    for (let i = 0; i < 170; i++) step(chase.current);
  }
  const c = chase.current;
  useSimLoop((dt) => {
    if (mode !== 'box' || over(c) || dt <= 0) return;
    step(c);
    tick((v) => v + 1);
  }, running, box);
  const again = (s: number) => {
    chase.current = begin(10 ** s);
    tick((v) => v + 1);
  };
  const [px, py] = at;
  const patch = useMemo(() => {
    const n = 34;
    const half = 1;
    const rows: { from: [number, number]; to: [number, number] | null; hue: string }[] = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const [u, v] = [(i + 0.5) / n, (j + 0.5) / n];
      const p: [number, number] = [px + (2 * u - 1) * half, py + (2 * v - 1) * half];
      const q = nextHit(R, p[0], p[1], 0.01);
      rows.push({ from: p, to: q ? [q.x, q.y] : null, hue: `hsl(${Math.round(20 + 300 * u)}, 85%, ${Math.round(45 + 25 * v)}%)` });
    }
    const to = rows.flatMap((p) => (p.to ? [p.to] : []));
    const torn = to.some((p) => p[0] > 2) && to.some((p) => p[0] < -2);
    // Slopes of the return map at the middle, by small differences.
    const e = 1e-4;
    const [a, b, g, d] = [nextHit(R, px + e, py), nextHit(R, px - e, py), nextHit(R, px, py + e), nextHit(R, px, py - e)];
    let long: number | null = null;
    if (a && b && g && d) {
      const M = [(a.x - b.x) / (2 * e), (g.x - d.x) / (2 * e), (a.y - b.y) / (2 * e), (g.y - d.y) / (2 * e)];
      const s = M.reduce((t, v) => t + v * v, 0);
      const det = M[0] * M[3] - M[1] * M[2];
      long = Math.sqrt((s + Math.sqrt(Math.max(0, s * s - 4 * det * det))) / 2);
    }
    return { rows, torn, long };
  }, [px, py]);
  const put = (a: number, b: number) => setAt([clamp(a, -16, 16), clamp(b, -22, 22)]);
  const shown = over(c);
  return (
    <DemoFrame>
      <div ref={box}>
        {mode === 'box' ? (
          <Pair>
            <Panel title="Boxes sure to hold the true path">
              <Stage
                label="Boxes following the path along the wings of the attractor"
                height={(w) => clamp(w * 0.9, 290, 400)}
                draw={(ctx, w, h) => {
                  const p = chart(ctx, w, h, { x: [-22, 22], y: [0, 50], xTicks: [-20, -10, 0, 10, 20], yTicks: [0, 20, 40], xName: 'x', yName: 'z', left: 30, bottom: 36 });
                  p.curve(WINGS, 'rgba(125, 150, 200, 0.22)', 0.9);
                  p.inside(() => {
                    c.boxes.forEach(({ corners }, i) => {
                      if (!corners) return;
                      const newest = i === c.boxes.length - 1;
                      ctx.beginPath();
                      corners.forEach(([a, b], k) => (k ? ctx.lineTo(p.X(a), p.Y(b)) : ctx.moveTo(p.X(a), p.Y(b))));
                      ctx.closePath();
                      ctx.fillStyle = newest ? 'rgba(34, 211, 238, 0.5)' : 'rgba(34, 211, 238, 0.2)';
                      ctx.strokeStyle = INK.path;
                      ctx.lineWidth = newest ? 2.4 : 1.2;
                      ctx.fill();
                      ctx.stroke();
                      // A box too small to be seen still gets a mark.
                      disc(ctx, p.X(corners[0][0]), p.Y(corners[0][1]), newest ? 4.5 : 1.8, INK.path);
                    });
                    if (c.plain) {
                      ctx.strokeStyle = INK.warn;
                      ctx.lineWidth = 2;
                      const [a, , b] = c.plain;
                      ctx.strokeRect(p.X(a[0]), p.Y(b[1]), p.X(a[1]) - p.X(a[0]), p.Y(b[0]) - p.Y(b[1]));
                    }
                  });
                  p.dot(START[0], START[2], INK.start, 5);
                }}
              />
            </Panel>
            <Panel title="Width of the box through time">
              <Stage
                label="Width of both kinds of box against time, logarithmic"
                height={(w) => clamp(w * 0.9, 290, 400)}
                draw={(ctx, w, h) => {
                  const p = chart(ctx, w, h, { x: [0, LIMIT], y: [1e-7, 100], logY: true, xTicks: [0, 3, 6, 9, 12], yTicks: [1e-6, 1e-4, 1e-2, 1, 100], yText: tens, xName: 'time', yName: 'widest side', left: 42, bottom: 36 });
                  p.level(40, INK.wall, [4, 4]);
                  p.curve(c.plainWidth, INK.warn, 2.4);
                  p.curve(c.turnedWidth, INK.path, 2.6);
                }}
              />
            </Panel>
          </Pair>
        ) : (
          <Stage
            label="A square patch on the sheet and the place where the flow brings it back"
            height={(w) => clamp(w * 0.8, 320, 500)}
            pointer={{ start: (a, b, w, h) => { const l = layout(w, h, SHEET); put(l.atX(a), l.atY(b)); return {}; }, move: (a, b, _s, w, h) => { const l = layout(w, h, SHEET); put(l.atX(a), l.atY(b)); } }}
            draw={(ctx, w, h) => {
              const p = chart(ctx, w, h, SHEET);
              p.dust(CROSS, 'rgba(226, 232, 240, 0.75)', 1.6);
              p.inside(() => {
                for (const q of patch.rows) {
                  ctx.fillStyle = q.hue;
                  ctx.fillRect(p.X(q.from[0]) - 1.2, p.Y(q.from[1]) - 1.2, 2.4, 2.4);
                  if (q.to) ctx.fillRect(p.X(q.to[0]) - 1.2, p.Y(q.to[1]) - 1.2, 2.4, 2.4);
                }
                ctx.strokeStyle = INK.start;
                ctx.lineWidth = 2;
                ctx.strokeRect(p.X(px - 1), p.Y(py + 1), p.X(2) - p.X(0), p.Y(0) - p.Y(2));
              });
            }}
            overlay={(w, h) => {
              const l = layout(w, h, SHEET);
              return <Grip x={l.X(px)} y={l.Y(py)} colour={INK.start} name="Patch" value={`x ${fmt(px, 1)}, y ${fmt(py, 1)}`} onMove={(a, b) => put(l.atX(a), l.atY(b))} onNudge={(a, b) => put(px + 0.3 * a, py + 0.3 * b)} />;
            }}
          />
        )}
      </div>
      <DemoControls>
        <Legend>
          {mode === 'box' ? (
            <>
              <Key colour={INK.path}>boxes that turn with the flow</Key>
              <Key colour={INK.warn}>boxes that stay upright</Key>
              <Key colour={INK.start} dot>start</Key>
            </>
          ) : (
            <>
              <Key colour={INK.start}>the patch</Key>
              <Key colour={INK.exact} dot>where one long path comes through</Key>
              <Key colour={INK.other} dot>coloured specks: before and after one trip</Key>
            </>
          )}
        </Legend>
        <OptionGroup aria-label="View" options={[{ value: 'box', label: 'Follow one box' }, { value: 'sheet', label: 'Send a patch round' }]} value={mode} onValueChange={setMode} />
        {mode === 'box' && <LabeledSlider label="Size of the first box" value={size} min={-6} max={-1} step={0.5} displayValue={sci(10 ** size)} onValueChange={(v) => { setSize(v); again(v); }} />}
        <KeepPair name="patch" x={[-16, 16]} y={[-22, 22]} value={at} onRestore={setAt} />
        {mode === 'box' && (
          <PlayButtons running={running} onToggle={() => setRunning(!running)}>
            <ActionButton primary onClick={() => again(size)}>Start again</ActionButton>
          </PlayButtons>
        )}
        <Stats>
          {mode === 'box' ? (
            <>
              <DemoStat value={c.plainEnd ? fmt(c.plainEnd, 2) : `${fmt(c.t, 2)} so far`} label="upright boxes last" />
              <DemoStat value={c.turnedEnd ? fmt(c.turnedEnd, 2) : `${fmt(c.t, 2)} so far`} label="turning boxes last" />
              <DemoStat value={sci(c.turnedWidth.at(-1)![1])} label="last width of the turning box" />
            </>
          ) : (
            <DemoStat value={patch.long === null || patch.long > 1e3 ? '—' : `${fmt(patch.long, 2)}×`} label="strongest stretch at the middle of the patch" />
          )}
        </Stats>
        <Callout>
          {mode === 'box'
            ? shown
              ? c.turnedEnd
                ? `Every box here is certain: all rounding is pushed outwards. The upright boxes blew up after ${c.plainEnd ? fmt(c.plainEnd, 2) : fmt(c.t, 2)} units of time, the turning ones after ${fmt(c.turnedEnd, 2)}. After that the computer can promise nothing about this path.`
                : `Every box here is certain: all rounding is pushed outwards. The turning boxes still hold the path after ${LIMIT} units of time.`
              : 'Each box is certain to hold every path that began in the first one, whatever the computer rounds away. The upright ones waste room at every turn and soon burst.'
            : patch.torn
              ? 'This patch lies across the line of starts that run into the still state at the origin. The flow tears it: one part comes back on one side, the rest on the other.'
              : patch.long !== null && patch.long < 1.4
                ? 'After one trip the patch has become a thin thread, squeezed hard one way but hardly stretched the other. So one trip alone does not prove chaos. The stretching has to be added up over several trips.'
                : 'After one trip the patch has become a thin thread. Stretched one way and squeezed the other: that is the pattern Warwick Tucker had to confirm for every patch of the strip, with boxes for the strip in place of points.'}
        </Callout>
        <DemoNote>
          {mode === 'box'
            ? 'Heating r = 28. A box counts as burst once it is as wide as the wings. The method is Rudolf Lohner’s, with ten terms of the Taylor series and a bound for the rest.'
            : 'The specks are ordinary computed points, not boxes, so this view only illustrates. The stretch is the largest factor by which a tiny step grows in one trip.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
