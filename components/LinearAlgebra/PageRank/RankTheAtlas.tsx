'use client';

import React, { useMemo, useRef, useState } from 'react';
import { INK, arrow, label, pointerPos, useAnimationLoop, useCanvas } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend, SimButtons } from '@/components/LinearAlgebra/shared/ui';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fmt } from '@/lib/linear-algebra/dense';
import { atlasGraph, googleMatrix, outLinks, runToConvergence, surferStep, uniform } from '@/lib/linear-algebra/markov';
import { seededRng } from '@/lib/crypto/random';
import { small } from './format';
import { forceLayout } from './layout';
import { hexAlpha } from './weather';

/**
 * Rank the atlas. Every module of MathAtlas is a node and every "See also" link between modules is a
 * directed edge. Power iteration on the Google matrix runs step by step from equal shares, the node
 * sizes and the top-ten list updating, until the change per step falls below 10⁻¹⁰. The damping slider
 * runs from d = 0 (pure random jumps: every module equal) to 0.99 (almost pure link-following: the
 * ranking concentrates and convergence slows). A random surfer can be set loose on the graph, and a
 * tap on a module shows its links in and out.
 */

const TOL = 1e-10;
const MAX_STEPS = 6000;
/** Seconds per playback beat; each beat advances more steps as the run goes on. */
const BEAT = 0.14;
const LABELLED = 8;
const PAD_X = 30;
const PAD_Y = 26;
const IN_INK = INK.e1;
const OUT_INK = INK.e2;
const SURFER_SEED = 1998;

type SurferMode = 'off' | 'watch' | 'fast';

interface Surfer {
  at: number;
  from: number;
  jumped: boolean;
  /** Progress of the current move, 0 to 1. */
  f: number;
  hops: number;
  visits: number[];
}

export interface AtlasModule {
  id: string;
  title: string;
}

export function RankTheAtlas({ modules, links }: { modules: readonly AtlasModule[]; links: readonly { source: string; target: string }[] }) {
  const graph = useMemo(() => atlasGraph(modules, links), [modules, links]);
  const n = graph.n;
  const pos = useMemo(() => forceLayout(n, graph.edges), [n, graph.edges]);
  const outs = useMemo(() => outLinks(n, graph.edges), [n, graph.edges]);
  const ins = useMemo(() => {
    const list: number[][] = Array.from({ length: n }, () => []);
    graph.edges.forEach((e) => list[e.to].push(e.from));
    return list;
  }, [n, graph.edges]);

  const [d, setD] = useState(0.85);
  const run = useMemo(() => runToConvergence(googleMatrix(n, graph.edges, d), uniform(n), TOL, MAX_STEPS), [n, graph.edges, d]);
  const last = run.vectors.length - 1;

  // Playback: `follow` pins the view to the converged end of the run.
  const [kRaw, setKRaw] = useState(0);
  const [follow, setFollow] = useState(true);
  const [running, setRunning] = useState(false);
  const clock = useRef(0);
  const k = follow ? last : Math.min(kRaw, last);

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < BEAT) return;
    clock.current = 0;
    const next = k + Math.max(1, Math.round(k * 0.12));
    if (next >= last) {
      setFollow(true);
      setRunning(false);
    } else setKRaw(next);
  }, running);

  const [selected, setSelected] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);

  // The random surfer.
  const [surferMode, setSurferMode] = useState<SurferMode>('off');
  const rngRef = useRef(seededRng(SURFER_SEED));
  const freshSurfer = (): Surfer => ({ at: 0, from: 0, jumped: false, f: 1, hops: 0, visits: new Array<number>(n).fill(0) });
  const [surfer, setSurfer] = useState<Surfer>(freshSurfer);

  useAnimationLoop(
    (dt) => {
      const rng = rngRef.current;
      if (surferMode === 'fast') {
        const visits = surfer.visits.slice();
        let at = surfer.at;
        let from = at;
        let jumped = false;
        const hops = Math.max(1, Math.round(dt * 400));
        for (let h = 0; h < hops; h++) {
          from = at;
          const move = surferStep(outs, d, at, rng);
          at = move.next;
          jumped = move.jumped;
          visits[at]++;
        }
        setSurfer({ at, from, jumped, f: 1, hops: surfer.hops + hops, visits });
        return;
      }
      const f = surfer.f + dt / 0.5;
      if (f < 1) {
        setSurfer({ ...surfer, f });
        return;
      }
      const move = surferStep(outs, d, surfer.at, rng);
      const visits = surfer.visits.slice();
      visits[move.next]++;
      setSurfer({ at: move.next, from: surfer.at, jumped: move.jumped, f: 0, hops: surfer.hops + 1, visits });
    },
    surferMode !== 'off' && n > 0,
  );

  const p = run.vectors[k];
  const order = useMemo(
    () =>
      Array.from({ length: n }, (_, i) => i).sort((a, b) => p[b] - p[a] || graph.labels[a].localeCompare(graph.labels[b])),
    [p, n, graph.labels],
  );
  const rankOf = useMemo(() => {
    const r = new Array<number>(n);
    order.forEach((node, i) => (r[node] = i + 1));
    return r;
  }, [order, n]);
  const pMax = p.length ? Math.max(...p) : 1;

  const toPx = (i: number, w: number, h: number) => ({ x: PAD_X + pos[i].x * (w - 2 * PAD_X), y: PAD_Y + pos[i].y * (h - 2 * PAD_Y) });
  const radius = (x: number) => 2 + 40 * Math.sqrt(Math.max(0, x));

  const ref = useCanvas(
    (ctx, w, h) => {
      if (n === 0) {
        label(ctx, 'No modules to rank.', w / 2, h / 2, INK.dim, 'center');
        return;
      }
      const focus = selected ?? hover;
      // Edges.
      for (const e of graph.edges) {
        const a = toPx(e.from, w, h);
        const b = toPx(e.to, w, h);
        let colour = 'rgba(129, 140, 248, 0.16)';
        let width = 1;
        if (focus !== null) {
          if (e.to === focus) {
            colour = IN_INK;
            width = 1.6;
          } else if (e.from === focus) {
            colour = OUT_INK;
            width = 1.6;
          } else colour = 'rgba(129, 140, 248, 0.07)';
        }
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const ra = radius(p[e.from]) + 1;
        const rb = radius(p[e.to]) + 2;
        if (len <= ra + rb + 2) continue;
        arrow(ctx, a.x + (dx / len) * ra, a.y + (dy / len) * ra, (dx / len) * (len - ra - rb), (dy / len) * (len - ra - rb), colour, width);
      }
      // The surfer’s move.
      if (surferMode !== 'off' && surfer.hops > 0) {
        const a = toPx(surfer.from, w, h);
        const b = toPx(surfer.at, w, h);
        const t = surferMode === 'fast' ? 1 : Math.min(1, surfer.f);
        if (surfer.jumped && surferMode === 'watch') {
          ctx.save();
          ctx.setLineDash([4, 5]);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          ctx.restore();
        }
        const sx = a.x + (b.x - a.x) * t;
        const sy = a.y + (b.y - a.y) * t;
        ctx.save();
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, sy, 5, 0, 2 * Math.PI);
        ctx.fill();
        ctx.restore();
      }
      // Nodes, smallest first so big ones sit on top.
      const byScore = order.slice().reverse();
      for (const i of byScore) {
        const c = toPx(i, w, h);
        const r = radius(p[i]);
        const share = pMax > 0 ? p[i] / pMax : 0;
        ctx.fillStyle = hexAlpha(INK.eigen, 0.25 + 0.7 * share);
        ctx.beginPath();
        ctx.arc(c.x, c.y, r, 0, 2 * Math.PI);
        ctx.fill();
        ctx.lineWidth = i === focus ? 2.5 : 1;
        ctx.strokeStyle = i === focus ? INK.text : hexAlpha(INK.eigen, 0.9);
        ctx.stroke();
      }
      // Labels: the current top few, and the module in focus.
      const labelled = new Set(order.slice(0, LABELLED));
      if (focus !== null) labelled.add(focus);
      for (const i of labelled) {
        const c = toPx(i, w, h);
        const r = radius(p[i]);
        const right = c.x < w * 0.7;
        label(ctx, graph.labels[i], c.x + (right ? r + 4 : -r - 4), c.y, i === focus ? INK.text : INK.eigen, right ? 'left' : 'right');
      }
      label(ctx, k === 0 ? 'step 0: equal shares' : `step ${k}`, 10, 14, INK.dim);
    },
    [graph, pos, p, order, pMax, selected, hover, surfer, surferMode, k, n],
  );

  const nearest = (x: number, y: number, w: number, h: number): number | null => {
    let best: number | null = null;
    let bestD = 18;
    for (let i = 0; i < n; i++) {
      const c = toPx(i, w, h);
      const dd = Math.hypot(c.x - x, c.y - y) - radius(p[i]);
      if (dd < bestD) {
        bestD = dd;
        best = i;
      }
    }
    return best;
  };

  const surferTop = useMemo(() => {
    if (surfer.hops === 0) return [];
    return Array.from({ length: n }, (_, i) => i)
      .sort((a, b) => surfer.visits[b] - surfer.visits[a] || graph.labels[a].localeCompare(graph.labels[b]))
      .slice(0, 5);
  }, [surfer, n, graph.labels]);

  const change = k > 0 ? run.changes[k - 1] : NaN;
  const focusNode = selected;

  const resetSurfer = () => {
    rngRef.current = seededRng(SURFER_SEED);
    setSurfer(freshSurfer());
  };

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        className="h-[480px] w-full cursor-pointer bg-[#0a0a1a]"
        aria-label="The atlas as a graph: every module is a dot sized by its PageRank, with thin arrows for See also links. Tap a dot to see its links."
        onPointerMove={(e) => {
          const [x, y] = pointerPos(e);
          const r = e.currentTarget.getBoundingClientRect();
          setHover(nearest(x, y, r.width, r.height));
        }}
        onPointerLeave={() => setHover(null)}
        onClick={(e) => {
          const [x, y] = pointerPos(e);
          const r = e.currentTarget.getBoundingClientRect();
          const hit = nearest(x, y, r.width, r.height);
          setSelected(hit === selected ? null : hit);
        }}
      />
      <DemoControls>
        <SimButtons
          running={running}
          resetLabel="Equal shares"
          onToggle={() => {
            if (running) {
              setRunning(false);
              return;
            }
            if (follow || k >= last) {
              setFollow(false);
              setKRaw(0);
            }
            clock.current = BEAT;
            setRunning(true);
          }}
          onStep={() => {
            if (follow || k >= last) {
              setFollow(false);
              setKRaw(k >= last ? 0 : k + 1);
              return;
            }
            if (k + 1 >= last) setFollow(true);
            else setKRaw(k + 1);
          }}
          onReset={() => {
            setRunning(false);
            setFollow(false);
            setKRaw(0);
          }}
        >
          <span className="mr-1 font-mono text-sm tabular-nums text-slate-300">
            step {k} of {last}
          </span>
        </SimButtons>
        <LabeledSlider
          label="damping d: the chance the surfer follows a link"
          value={d}
          displayValue={fmt(d, 2)}
          min={0}
          max={0.99}
          step={0.01}
          onValueChange={(v) => {
            setD(v);
            setRunning(false);
            setFollow(true);
          }}
        />
        <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
          <div>
            <div className="mb-2 text-xs text-muted-foreground">Top ten after step {k}</div>
            <ol className="space-y-1">
              {order.slice(0, 10).map((i, r) => (
                <li key={graph.labels[i]} className="flex items-center gap-2 text-sm">
                  <span className="w-5 text-right font-mono text-xs tabular-nums text-muted-foreground">{r + 1}</span>
                  <button
                    type="button"
                    className={`min-w-0 flex-1 truncate text-left hover:underline ${selected === i ? 'text-foreground' : 'text-slate-300'}`}
                    onClick={() => setSelected(selected === i ? null : i)}
                  >
                    {graph.labels[i]}
                  </button>
                  <span className="hidden h-2 w-24 overflow-hidden rounded bg-slate-800 sm:block" aria-hidden>
                    <span className="block h-full rounded bg-yellow-400/80" style={{ width: `${(100 * p[i]) / pMax}%` }} />
                  </span>
                  <span className="w-14 text-right font-mono text-xs tabular-nums text-slate-300">{fmt(p[i], 4)}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <DemoStat label="modules" value={n} />
              <DemoStat label="See also links" value={graph.edges.length} />
              <DemoStat label={k === 0 ? 'change per step' : `change at step ${k}, |pₖ − pₖ₋₁|₁`} value={k === 0 ? '—' : small(change)} />
              <DemoStat label="steps to reach a change below 10⁻¹⁰" value={run.converged ? last : `over ${MAX_STEPS}`} tone="amber" />
            </div>
            <label className="block text-xs text-muted-foreground">
              Inspect a module
              <select
                className="mt-1 block w-full rounded-md border border-border bg-background px-2 py-1.5 text-sm text-foreground"
                value={selected ?? ''}
                onChange={(e) => setSelected(e.target.value === '' ? null : Number(e.target.value))}
              >
                <option value="">None</option>
                {order
                  .slice()
                  .sort((a, b) => graph.labels[a].localeCompare(graph.labels[b]))
                  .map((i) => (
                    <option key={i} value={i}>
                      {graph.labels[i]}
                    </option>
                  ))}
              </select>
            </label>
          </div>
        </div>
        {focusNode !== null && (
          <div className="rounded-lg border border-border/60 p-3 text-sm">
            <div className="mb-2 font-semibold text-foreground">
              {graph.labels[focusNode]}: rank {rankOf[focusNode]} of {n}, score {fmt(p[focusNode], 4)}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1 text-xs" style={{ color: IN_INK }}>
                  Linked from ({ins[focusNode].length})
                </div>
                <p className="text-xs text-slate-300">{ins[focusNode].length ? ins[focusNode].map((i) => graph.labels[i]).join(', ') : 'No module links here; only random jumps arrive.'}</p>
              </div>
              <div>
                <div className="mb-1 text-xs" style={{ color: OUT_INK }}>
                  Links to ({outs[focusNode].length}), each passing on {outs[focusNode].length ? fmt(d / outs[focusNode].length, 3) : '—'} of its score per step
                </div>
                <p className="text-xs text-slate-300">{outs[focusNode].length ? outs[focusNode].map((i) => graph.labels[i]).join(', ') : 'No links out: the surfer always jumps from here.'}</p>
              </div>
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Random surfer:</span>
          <OptionGroup<SurferMode>
            aria-label="Random surfer"
            options={[
              { value: 'off', label: 'Off' },
              { value: 'watch', label: 'Watch' },
              { value: 'fast', label: 'Fast' },
            ]}
            value={surferMode}
            onValueChange={(mode) => {
              if (mode === 'off') resetSurfer();
              setSurferMode(mode);
            }}
          />
        </div>
        {surferMode !== 'off' && (
          <DemoCallout>
            {surfer.hops === 0
              ? 'The surfer starts on the first module. Each move follows a random link with probability d, or jumps anywhere.'
              : `After ${surfer.hops.toLocaleString('en-GB')} moves the surfer’s most visited modules are ${surferTop
                  .map((i) => `${graph.labels[i]} (${fmt(surfer.visits[i] / surfer.hops, 3)})`)
                  .join(', ')}. The fractions of time spent on each module approach the PageRank scores.`}
          </DemoCallout>
        )}
        <DemoCallout tone={d >= 0.95 ? 'amber' : undefined}>
          {d === 0
            ? 'd = 0: the surfer never follows a link, so every module gets exactly 1/n and the links make no difference.'
            : d >= 0.95
              ? `d = ${fmt(d, 2)}: almost every move follows a link, so the scores pile up on the most linked-to modules. The error is only guaranteed to shrink by the factor d each step, and the run takes ${run.converged ? `${last} steps` : `more than ${MAX_STEPS} steps`}.`
              : `d = ${fmt(d, 2)}: each step shrinks the error by at least the factor d (in practice faster, because the atlas is well connected), and the run settles in ${last} steps.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.eigen}>module: size and brightness show its score</Key>
          <Key colour={IN_INK}>links into the chosen module</Key>
          <Key colour={OUT_INK}>links out of it</Key>
          {surferMode !== 'off' && <Key colour="#ffffff">the surfer (dashed: a random jump)</Key>}
        </Legend>
        <DemoNote>
          The links are the See also links between this site’s modules. Power iteration starts from equal shares, 1/n each, and multiplies by the Google matrix G =
          dS + (1 − d)/n·J once per step; the scores always add up to 1. Hover or tap a module to see its links, or pick one from the list.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
