'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, plusMinus } from '@/components/QFT/Vacuum/plot';
import { makeRng } from '@/lib/mechanics/numerics';
import { meanWithError } from '@/lib/thermo/brownian';
import { KT, PULLS, beadPlace, equilibriumForce, movePull, pullDeltaF, pullForce, startPull, type PullKind, type PullRun } from '@/lib/thermo/free-energy';
import { grip } from '../Boltzmann/shared';
import { line, useVisible } from '../Gas/shared';
import { useRedraw } from '../SecondLaw/shared';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { KINDS } from './pullKinds';

/** Pull a molecule with your own hand, and read the work. */

const BEAD = INK.energy;
/** Molecule's own units of time per second of film. */
const PACE: Record<PullKind, number> = { spring: 3, hairpin: 2 };
const POINTS = 900;

function make(kind: PullKind, seed: number) {
  const rng = makeRng(seed);
  return {
    kind,
    seed,
    rng,
    run: startPull(kind, PULLS[kind].from, rng) as PullRun,
    target: PULLS[kind].from,
    trace: [] as [number, number][],
    time: 0,
    begun: false,
    done: false,
    /** An automatic pull: how long it should take, in seconds; 0 when by hand. */
    auto: 0,
  };
}

export function HandPanel() {
  const [kind, setKind] = useState<PullKind>('hairpin');
  const [works, setWorks] = useState<{ work: number; time: number }[]>([]);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const sim = useRef<ReturnType<typeof make> | null>(null);
  sim.current ??= make('hairpin', 4);
  const s = sim.current;
  const { from, to } = PULLS[kind];
  const dF = pullDeltaF(kind);

  useAnimationLoop((frame) => {
    const { run } = s;
    const dt = frame;
    const slices = 12;
    if (s.auto > 0 && s.begun && !s.done) s.target = Math.min(to, s.target + ((to - from) * dt) / s.auto);
    const start = run.at;
    for (let k = 1; k <= slices; k++) {
      const at = s.done ? run.at : start + ((s.target - start) * k) / slices;
      movePull(run, at, (dt * PACE[kind]) / slices, s.rng);
      if (s.begun && !s.done) s.trace.push([run.at, pullForce(kind, run.x, run.at)]);
    }
    if (s.trace.length > POINTS) s.trace = s.trace.filter((_, i) => i % 2 === 0);
    if (s.begun && !s.done) {
      s.time += dt;
      if (run.at >= to - 1e-6) {
        s.done = true;
        setWorks((list) => [...list.slice(-59), { work: run.work, time: s.time }]);
      }
    }
    redraw();
  }, visible);

  const again = (next = kind, auto = 0) => {
    sim.current = make(next, s.seed + 1);
    sim.current.auto = auto;
    sim.current.begun = auto > 0;
    redraw();
  };

  const layout = (w: number) => {
    // Room for the springy molecule's bead to be jostled back past where it is slack.
    const [lo, hi] = kind === 'spring' ? [-24, to + 4] : [-5, to + 3];
    const scale = (w - 50) / (hi - lo);
    return { x0: 24 - lo * scale, scale };
  };
  const pictureRef = useCanvas(
    (ctx, w, h) => {
      const { x0, scale } = layout(w);
      const { run } = s;
      const y = h / 2;
      const X = (v: number) => x0 + v * scale;
      const bead = beadPlace(kind, run.x);
      const wall = 16;
      line(ctx, wall, y - 44, wall, y + 44, INK.axis, 6);
      // The molecule.
      if (kind === 'spring') {
        ctx.strokeStyle = INK.entropy;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wall, y);
        for (let i = 0; i <= 60; i++) ctx.lineTo(wall + ((X(bead) - wall) * i) / 60, y + 9 * Math.sin((i / 60) * 14 * Math.PI) * (i > 1 && i < 59 ? 1 : 0));
        ctx.stroke();
      } else {
        ctx.strokeStyle = INK.entropy;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(wall, y);
        if (run.x > 0) {
          // Open: a loose line from the wall to the bead.
          for (let i = 1; i <= 40; i++) ctx.lineTo(wall + ((X(bead) - wall) * i) / 40, y + 3.5 * Math.sin(i * 1.3 + tick * 0.2) * Math.sin((i / 40) * Math.PI));
        } else {
          const mid = (wall + X(bead)) / 2;
          ctx.lineTo(mid - 5, y);
          ctx.lineTo(mid - 5, y - 46);
          ctx.arc(mid, y - 50, 8, 2.4, 0.74, false);
          ctx.lineTo(mid + 5, y);
          ctx.lineTo(X(bead), y);
        }
        ctx.stroke();
        if (run.x === 0) for (let i = 0; i < 6; i++) line(ctx, (wall + X(bead)) / 2 - 5, y - 6 - 7 * i, (wall + X(bead)) / 2 + 5, y - 6 - 7 * i, INK.energy, 2.5);
        label(ctx, run.x > 0 ? 'open' : 'shut', 12, 16, INK.text);
      }
      disc(ctx, X(bead), y, 9, BEAD);
      // The trap, joined to the bead by its own stretch.
      line(ctx, X(bead), y, X(run.at), y, INK.work, 1.5, [3, 3]);
      ctx.strokeStyle = INK.work;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(X(run.at), y, 15, 0, 2 * Math.PI);
      ctx.stroke();
      grip(ctx, X(run.at), y, INK.work, s.begun && !s.done && s.auto === 0);
      // Start and finish.
      for (const [v, name] of [
        [from, 'start'],
        [to, 'finish'],
      ] as const) {
        line(ctx, X(v), y + 46, X(v), y + 58, INK.text, 2);
        label(ctx, name, X(v), y + 68, INK.dim, 'center');
      }
      line(ctx, X(from), y + 52, X(to), y + 52, INK.grid, 2);
      const f = pullForce(kind, run.x, run.at);
      const side = kind === 'spring' ? -1 : 1;
      if (Math.abs(f) > 0.1) arrow(ctx, X(bead), y + side * 22, clamp(f * (kind === 'spring' ? 24 : 7), -80, 80), 0, INK.pressure, 3);
      label(ctx, `${fixed(f, 1)} pN`, X(bead), y + side * 36, INK.pressure, 'center');
      label(ctx, s.done ? 'done' : s.begun ? `work so far ${fixed(run.work, 1)} kT` : 'drag the ring to the finish', w / 2, 16, INK.work, 'center');
    },
    [tick, kind],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const top = kind === 'spring' ? 3 : 10;
      const bottom = kind === 'spring' ? -0.6 : -1;
      const plot = makePlot(w, h, [from, to], [bottom, top], { left: 46, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, kind === 'spring' ? [0, 20, 40, 60] : [20, 25, 30, 35, 40], kind === 'spring' ? [0, 1, 2, 3] : [0, 2, 4, 6, 8, 10], { xLabel: 'where the trap is, nm', yLabel: 'force, pN' });
      // The area under the trace is the work.
      if (s.trace.length > 1) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(plot.left, plot.top, plot.width, plot.height);
        ctx.clip();
        ctx.fillStyle = INK.workSoft;
        ctx.beginPath();
        ctx.moveTo(plot.x(s.trace[0][0]), plot.y(0));
        for (const [x, y] of s.trace) ctx.lineTo(plot.x(x), plot.y(y));
        ctx.lineTo(plot.x(s.trace[s.trace.length - 1][0]), plot.y(0));
        ctx.fill();
        ctx.restore();
        drawCurve(ctx, plot, s.trace, INK.work, 1.5);
      }
      drawCurve(ctx, plot, Array.from({ length: 121 }, (_, i) => {
        const at = from + ((to - from) * i) / 120;
        return [at, equilibriumForce(kind, at)];
      }), INK.exact, 2, [6, 4]);
    },
    [tick, kind],
  );

  const lineRef = useCanvas(
    (ctx, w, h) => {
      const values = works.map((v) => v.work);
      const lo = Math.min(dF - 8, ...values) - 1;
      const hi = Math.max(dF + 16, ...values) + 1;
      const plot = makePlot(w, h, [lo, hi], [0, 1], { left: 14, right: 14, top: 24, bottom: 38 });
      const ticks = Array.from({ length: 60 }, (_, i) => i * 5 - 50).filter((v) => v > lo && v < hi);
      drawAxes(ctx, plot, ticks, [], { xLabel: 'work of each pull, kT' });
      line(ctx, plot.x(dF), plot.top, plot.x(dF), plot.top + plot.height, INK.free, 2.5);
      label(ctx, `ΔF = ${fixed(dF, 1)}`, plot.x(dF), 13, INK.free, 'center');
      works.forEach((v, i) => disc(ctx, plot.x(v.work), plot.top + plot.height - 8 - ((i * 17) % 40) * ((plot.height - 16) / 40), i === works.length - 1 ? 6 : 4, i === works.length - 1 ? INK.accent : v.work < dF ? INK.other : INK.measured));
      if (values.length > 1) {
        const [mean] = meanWithError(values);
        line(ctx, plot.x(mean), plot.top, plot.x(mean), plot.top + plot.height, INK.work, 2, [2, 3]);
      }
    },
    [works, kind],
  );

  const summary = useMemo(() => meanWithError(works.map((v) => v.work)), [works]);
  const below = works.filter((v) => v.work < dF).length;
  const last = works[works.length - 1];

  const aim = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x0, scale } = layout(e.currentTarget.clientWidth);
    s.target = clamp((pointerPos(e)[0] - x0) / scale, from, to);
  };
  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas
          ref={pictureRef}
          className="h-[190px] w-full cursor-grab touch-none"
          role="img"
          aria-label="A molecule fixed to a wall, with a bead on its end held by a trap. Drag the trap to the finish."
          onPointerDown={(e) => {
            if (s.done) again();
            const now = sim.current!;
            if (now.auto > 0) return;
            const { x0, scale } = layout(e.currentTarget.clientWidth);
            if (Math.abs(pointerPos(e)[0] - (x0 + now.run.at * scale)) > 34) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            now.begun = true;
          }}
          onPointerMove={(e) => {
            if (s.begun && s.auto === 0 && e.buttons > 0) aim(e);
          }}
        />
        <div className="grid md:grid-cols-2">
          <canvas ref={chartRef} className="h-[240px] w-full" role="img" aria-label="Force against the place of the trap: this pull, and the slow one." />
          <canvas ref={lineRef} className="h-[200px] w-full md:h-[240px]" role="img" aria-label={`Work of each of ${works.length} pulls, beside the free energy difference.`} />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={KINDS}
            value={kind}
            onValueChange={(k) => {
              setKind(k);
              setWorks([]);
              again(k);
            }}
            aria-label="What to pull"
          />
          <ActionButton onClick={() => again()}>Back to the start</ActionButton>
          <ActionButton onClick={() => again(kind, 8)} primary>
            Pull it slowly
          </ActionButton>
          <ActionButton onClick={() => again(kind, 0.4)}>Yank it</ActionButton>
          <ActionButton onClick={() => setWorks([])} disabled={works.length === 0}>
            Forget the pulls
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={last ? `${fixed(last.work, 1)} kT` : '—'} label={last ? `work of the last pull, which took ${fixed(last.time, 1)} s of film` : 'work of the last pull'} tone="amber" />
          <DemoStat value={works.length ? `${plusMinus(summary[0], summary[1], 1)} kT` : '—'} label={`average of ${works.length} ${works.length === 1 ? 'pull' : 'pulls'}`} tone="amber" />
          <DemoStat value={`${fixed(dF, 1)} kT`} label={`free energy difference, finish less start (${fixed(dF * KT, 0)} pN nm)`} tone="emerald" />
          <DemoStat value={works.length ? `${below} of ${works.length}` : '—'} label="pulls that cost less than that" />
        </div>
        <DemoCallout>
          {!last
            ? kind === 'hairpin'
              ? 'Drag the ring to the finish. The hairpin holds, and holds, and then lets go: the force drops when it opens.'
              : 'Drag the ring to the finish. The bead follows, late and unsteady, and the further behind it falls the harder you pull.'
            : last.work < dF
              ? 'That pull cost less than the free energy it put in. The molecules around it happened to help. It is not a mistake, and it will not happen often if you hurry.'
              : 'Pull it again at another pace. The same journey never costs quite the same: hurry and it costs more, and even a careful pull has luck in it. Slow ones gather about ΔF.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.work}>the trap, this pull, and its work as an area</Key>
          <Key colour={INK.exact} dashed>
            the force if pulled endlessly slowly; area ΔF
          </Key>
          <Key colour={INK.free}>ΔF</Key>
          <Key colour={INK.other}>pulls that cost less</Key>
        </Legend>
        <DemoNote>
          At 25 °C, where kT is {fixed(KT, 2)} pN nm. The springy molecule (0.02 pN/nm) and its trap (0.05 pN/nm) are perfect springs, and the bead has no inertia; one second of film is {PACE.spring} of the bead’s relaxation times. The hairpin is either shut or open, 12 nm longer when open, in
          a trap of 0.3 pN/nm, and one second is {PACE.hairpin} of the times it takes to hop when balanced. Work is the force times the distance the trap moves, added up.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
