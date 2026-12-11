'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { UnionAreaJob } from '@/lib/kakeya/geometry';
import { type Circle, type CentreRule, AnnulusSearch, AnnulusUnionJob, annulusSum, circlesFor, radiiFor } from '@/lib/kakeya/cousins';
import { planarFamily } from '@/lib/kakeya/maximal';
import { INK, disc, drawAxes, drawCurve, label, makePlot, makeView, niceTicks, tracePolygon, useCanvas, useChunkedLoop } from '../shared/canvas';
import { fixed, grouped, percent } from '../shared/format';

/**
 * N = 2ᵏ annuli of width δ = 2⁻ᵏ with radii spread over [1, 2], against N δ-tubes in spread
 * directions packed into a Perron tree. The fraction of the total area that survives in the union
 * stays bounded below for the annuli, however their centres are chosen, and falls for the tubes.
 */

const RULES: { value: CentreRule; label: string }[] = [
  { value: 'random', label: 'Random centres' },
  { value: 'tangent', label: 'All tangent at one point' },
  { value: 'concentric', label: 'Concentric' },
  { value: 'search', label: 'Search for overlap' },
];
const DEPTHS = [3, 4, 5, 6, 7];

type Task =
  | { kind: 'search'; key: string; k: number; job: AnnulusSearch }
  | { kind: 'annuli'; key: string; k: number; circles: Circle[]; job: AnnulusUnionJob }
  | { kind: 'tubes'; k: number; job: UnionAreaJob };

interface Store {
  seed: number;
  circles: Map<string, Circle[]>;
  annuli: Map<string, number>;
  tubes: Map<number, number>;
  task: Task | null;
}

const keyOf = (rule: CentreRule, k: number) => `${rule}:${k}`;

export function CirclesCannotHide() {
  const [rule, setRule] = useState<CentreRule>('random');
  const [k, setK] = useState(5);
  const [seed, setSeed] = useState(1);
  const [, setTick] = useState(0);
  const store = useRef<Store>({ seed: 1, circles: new Map(), annuli: new Map(), tubes: new Map(), task: null });
  if (store.current.seed !== seed) store.current = { seed, circles: new Map(), annuli: new Map(), tubes: store.current.tubes, task: null };
  const st = store.current;
  const order = [k, ...DEPTHS.filter((d) => d !== k)];
  const pending = order.some((d) => !st.annuli.has(keyOf(rule, d)) || !st.tubes.has(d));

  useChunkedLoop(
    (ms) => {
      const s = store.current;
      if (!s.task) {
        for (const d of order) {
          const key = keyOf(rule, d);
          if (!s.annuli.has(key)) {
            const radii = radiiFor(2 ** d);
            const known = s.circles.get(key);
            if (known) s.task = { kind: 'annuli', key, k: d, circles: known, job: new AnnulusUnionJob(known, 2 ** -d) };
            else if (rule === 'search') s.task = { kind: 'search', key, k: d, job: new AnnulusSearch(radii, 2 ** -d, 24, s.seed) };
            else {
              const c = circlesFor(rule, radii, s.seed);
              s.circles.set(key, c);
              s.task = { kind: 'annuli', key, k: d, circles: c, job: new AnnulusUnionJob(c, 2 ** -d) };
            }
            break;
          }
          if (!s.tubes.has(d)) {
            s.task = { kind: 'tubes', k: d, job: new UnionAreaJob(planarFamily('perron', d).polygons) };
            break;
          }
        }
        if (!s.task) {
          setTick((t) => (t + 1) % 1_000_000);
          return false;
        }
      }
      const task = s.task;
      task.job.step(ms);
      if (task.job.done) {
        if (task.kind === 'search') {
          s.circles.set(task.key, task.job.circles);
          s.task = { kind: 'annuli', key: task.key, k: task.k, circles: task.job.circles, job: new AnnulusUnionJob(task.job.circles, 2 ** -task.k) };
        } else if (task.kind === 'annuli') {
          s.annuli.set(task.key, task.job.area / annulusSum(task.circles, 2 ** -task.k));
          s.task = null;
        } else {
          s.tubes.set(task.k, task.job.area);
          s.task = null;
        }
        setTick((t) => (t + 1) % 1_000_000);
      }
      return true;
    },
    pending,
    { budgetMs: 12 }
  );

  const circles = st.circles.get(keyOf(rule, k)) ?? (st.task?.kind === 'search' && st.task.key === keyOf(rule, k) ? st.task.job.circles : []);
  const tubes = useMemo(() => planarFamily('perron', k).polygons, [k]);
  const delta = 2 ** -k;

  const refAnnuli = useCanvas(
    (ctx, width, height) => {
      const view = makeView(width, height, [-3.3, 3.3], [-3.3, 3.3], 8);
      ctx.save();
      ctx.strokeStyle = INK.area;
      ctx.globalAlpha = Math.max(0.25, Math.min(0.8, 8 / Math.max(1, circles.length)));
      ctx.lineWidth = Math.max(0.6, delta * view.scale);
      for (const c of circles) {
        ctx.beginPath();
        ctx.arc(view.x(c.cx), view.y(c.cy), c.r * view.scale, 0, 2 * Math.PI);
        ctx.stroke();
      }
      ctx.restore();
      label(ctx, `${grouped(circles.length)} annuli, radii 1 to 2`, 8, 12, INK.area);
    },
    [circles, delta]
  );

  const refTubes = useCanvas(
    (ctx, width, height) => {
      let x0 = Infinity;
      let x1 = -Infinity;
      for (const p of tubes) for (const [x] of p) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
      }
      const view = makeView(width, height, [x0, x1], [-0.05, 1.05], 8);
      ctx.save();
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = INK.tube;
      ctx.beginPath();
      for (const p of tubes) {
        p.forEach(([x, y], i) => (i ? ctx.lineTo(view.x(x), view.y(y)) : ctx.moveTo(view.x(x), view.y(y))));
        ctx.closePath();
      }
      ctx.fill('nonzero');
      ctx.restore();
      if (tubes.length <= 16) {
        ctx.strokeStyle = INK.background;
        for (const p of tubes) {
          tracePolygon(ctx, view, p);
          ctx.stroke();
        }
      }
      label(ctx, `${grouped(tubes.length)} tubes in a Perron tree`, 8, 12, INK.tube);
    },
    [tubes]
  );

  const refChart = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [2.6, 7.4], [0, 1.05], { left: 60, right: 12, top: 12, bottom: 36 });
      drawAxes(ctx, plot, DEPTHS, niceTicks(0, 1, 5), { xLabel: 'δ = 2⁻ᵏ: k', yLabel: '|union| / Σ areas', fmtY: (v) => `${Math.round(v * 100)}%` });
      const a: [number, number][] = DEPTHS.filter((d) => st.annuli.has(keyOf(rule, d))).map((d) => [d, st.annuli.get(keyOf(rule, d)) as number]);
      const t: [number, number][] = DEPTHS.filter((d) => st.tubes.has(d)).map((d) => [d, st.tubes.get(d) as number]);
      drawCurve(ctx, plot, a, INK.area, 2);
      drawCurve(ctx, plot, t, INK.tube, 2);
      for (const [x, y] of a) disc(ctx, plot.x(x), plot.y(y), x === k ? 5 : 3, INK.area);
      for (const [x, y] of t) disc(ctx, plot.x(x), plot.y(y), x === k ? 5 : 3, INK.tube);
    },
    [st.annuli.size, st.tubes.size, rule, k, seed]
  );

  const aFrac = st.annuli.get(keyOf(rule, k));
  const tFrac = st.tubes.get(k);
  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <div className="grid gap-4 md:grid-cols-3">
          <canvas ref={refAnnuli} className="h-[240px] w-full rounded" role="img" aria-label="Annuli of width delta with radii from 1 to 2, in sky blue" />
          <canvas ref={refTubes} className="h-[240px] w-full rounded" role="img" aria-label="Tubes of width delta packed into a Perron tree, in amber" />
          <canvas
            ref={refChart}
            className="h-[240px] w-full rounded"
            role="img"
            aria-label="The fraction of the total area left in the union, against k, for the annuli in sky blue and the Perron tubes in amber"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(2 ** k)} label={`annuli and tubes, width δ = 1/${2 ** k}`} />
          <DemoStat value={aFrac !== undefined ? percent(aFrac) : '…'} label="annuli: union / total" tone="cyan" />
          <DemoStat value={tFrac !== undefined ? percent(tFrac) : '…'} label="tubes: union / total" tone="amber" />
          <DemoStat value={fixed(annulusSum(circles, delta), 3)} label="total annulus area Σ 2πrδ" />
        </div>
      </div>
      <DemoControls>
        <OptionGroup options={RULES} value={rule} onValueChange={setRule} aria-label="How the centres of the circles are chosen" />
        <LabeledSlider label="Width δ = 2⁻ᵏ" min={3} max={7} value={k} displayValue={`1/${2 ** k}`} onValueChange={setK} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed((s) => s + 1)} disabled={rule === 'concentric' || rule === 'tangent'}>
            {rule === 'search' ? 'Search again' : 'New random centres'}
          </ActionButton>
        </div>
        <Legend>
          <Key colour={INK.area}>δ-annuli, one per radius</Key>
          <Key colour={INK.tube}>δ-tubes, one per direction</Key>
        </Legend>
        <CirclesCallout rule={rule} k={k} aFrac={aFrac} tFrac={tFrac} />
        <DemoNote>
          There are N = 2ᵏ of each: annuli of width δ = 1/N around circles of radii 1 + (i + ½)/N, and tubes of width 1/N in the directions of a Perron tree&rsquo;s
          slivers, so Σ|T| = 1. Annulus unions are measured by horizontal scanlines (exact along each line, lines δ/4 apart); tube unions are exact polygon unions.
          The search places the radii one at a time, each at whichever of 24 random centres (or the centres already used) adds the fewest new pixels.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function CirclesCallout({ rule, k, aFrac, tFrac }: { rule: CentreRule; k: number; aFrac?: number; tFrac?: number }) {
  if (aFrac === undefined || tFrac === undefined) return <DemoCallout>Measuring the unions…</DemoCallout>;
  if (rule === 'concentric') {
    return (
      <DemoCallout>
        Concentric annuli of different radii are disjoint, so nothing is lost: {percent(aFrac)} of the total survives. Try the search, which tries to make them
        overlap as much as it can.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone={k >= 6 ? 'cyan' : undefined}>
      At δ = 1/{2 ** k}, {rule === 'search' ? 'even after the search' : rule === 'tangent' ? 'with every circle tangent at one point' : 'with random centres'} the
      annuli keep {percent(aFrac)} of their total area, while the Perron tubes keep {percent(tFrac)} of theirs. Shrink δ: the tubes keep compressing (towards zero,
      slowly), and the annuli level off. Two circles of different radii cross at an angle or touch at a point, so their annuli share only a small patch where they
      cross or a short stretch where they touch, and there is no way to slide them over one another the way a Perron tree slides its slivers. A set containing a circle of every radius between 1
      and 2 has positive area.
    </DemoCallout>
  );
}
