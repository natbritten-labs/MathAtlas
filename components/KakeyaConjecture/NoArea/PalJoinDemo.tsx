'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import type { Point } from '@/lib/kakeya/geometry';
import { type PalJoinPlan, palJoin, phaseTimes, poseAt, sectorPolygon } from '@/lib/kakeya/joins';
import { INK, disc, polygonOnCanvas, drawAxes, drawCurve, label, makePlot, makeView, segment, superscript, tracePolygon, useAnimationLoop, useCanvas, type View } from '../shared/canvas';
import { fixed, num } from '../shared/format';

/**
 * A Pál join. The needle lies on the lower line and has to end up on the upper one, a distance d
 * away, pointing the same way. Turn it by θ about its tail, slide it along the new line until its
 * head reaches the upper line, turn it back by θ about its head, and slide it into place. The two
 * thin sectors are all the area it sweeps: θ in total, with sin θ = d/L.
 */

const START: Point = [0, 0];

export function PalJoinDemo() {
  const [d, setD] = useState(0.6);
  const [logL, setLogL] = useState(1); // L = 10^logL
  const [time, setTime] = useState(1);
  const [playing, setPlaying] = useState(false);
  const timeRef = useRef(time);
  timeRef.current = time;

  const L = 10 ** logL;
  const join = useMemo(() => palJoin(0, START, [L + 0.5, d], L), [d, L]);
  const times = useMemo(() => phaseTimes(join.phases, 1.2, 1.5), [join]);
  const { pose, phase } = poseAt(join.phases, times, time);

  useAnimationLoop((dt) => {
    const next = Math.min(1, timeRef.current + dt / 7);
    setTime(next);
    if (next >= 1) setPlaying(false);
  }, playing);

  // Which sectors the needle has finished sweeping so far.
  const swept = phase > 2 || time >= 1 ? 2 : phase >= 1 ? 1 : 0;
  const partial = phase === 0 || phase === 2 ? (phase === 0 ? 0 : 1) : -1;

  const drawScene = (ctx: CanvasRenderingContext2D, view: View, w: number, showLabels: boolean) => {
    const xs = [START[0] - 1, join.Q[0] + 1.5, L + 1.5];
    segment(ctx, view, [Math.min(...xs) - 50, 0], [Math.max(...xs) + 50, 0], INK.grid, 1.5);
    segment(ctx, view, [Math.min(...xs) - 50, d], [Math.max(...xs) + 50, d], INK.grid, 1.5);
    // The excursion line m.
    segment(ctx, view, join.P, join.Q, INK.dim, 1, [4, 4]);
    join.sectors.forEach((s, i) => {
      if (i >= swept && i !== partial) return;
      let sec = s;
      if (i === partial) {
        const t0 = i === 0 ? 0 : times[1];
        const t1 = times[i === 0 ? 0 : 2];
        const f = Math.max(0, Math.min(1, (time - t0) / Math.max(1e-9, t1 - t0)));
        sec = { ...s, to: s.from + f * (s.to - s.from) };
      }
      const poly = sectorPolygon(sec, 40);
      // Skip sectors that lie wholly off this canvas: in a close-up the other end of a long
      // excursion is millions of pixels away, and drawing it there is slow for no visible gain.
      if (!polygonOnCanvas(ctx, view, poly)) return;
      tracePolygon(ctx, view, poly);
      ctx.fillStyle = INK.areaSoft;
      ctx.fill();
      ctx.strokeStyle = INK.area;
      ctx.lineWidth = 1;
      ctx.stroke();
    });
    // Draw the needle at least 6 px long so it stays visible when zoomed far out.
    const [a, b] = pose;
    const pxLen = Math.hypot(view.x(b[0]) - view.x(a[0]), view.y(b[1]) - view.y(a[1]));
    if (pxLen < 6) {
      const mx = (view.x(a[0]) + view.x(b[0])) / 2;
      const my = (view.y(a[1]) + view.y(b[1])) / 2;
      disc(ctx, mx, my, 4, INK.needle);
    } else segment(ctx, view, a, b, INK.needle, 3);
    if (showLabels) {
      label(ctx, 'ℓ₁', 8, view.y(0) - 9, INK.dim);
      label(ctx, 'ℓ₂', 8, view.y(d) - 9, INK.dim);
      label(ctx, 'P', view.x(join.P[0]) + 4, view.y(join.P[1]) + 10, INK.dim);
      label(ctx, 'Q', Math.min(w - 12, view.x(join.Q[0]) + 4), view.y(join.Q[1]) - 10, INK.dim);
    }
  };

  const overview = useCanvas(
    (ctx, w, h) => {
      const x0 = -1.2;
      const x1 = Math.max(join.Q[0], L + 0.5) + 1.2;
      // Equal scales on both axes: far excursions make the picture long and flat, which is the point.
      const view = makeView(w, h, [x0, x1], [-1.1, d + 1.1], 10);
      drawScene(ctx, view, w, true);
      label(ctx, `whole motion, L = ${num(L, 3)}`, 8, 12, INK.dim);
    },
    [join, pose, time, d, L]
  );

  const zoomP = useCanvas(
    (ctx, w, h) => {
      const view = makeView(w, h, [-0.4, 1.4], [-0.5, 0.5 + Math.min(d, 1)], 8);
      drawScene(ctx, view, w, false);
      label(ctx, 'close-up at P', 8, 12, INK.dim);
    },
    [join, pose, time, d]
  );

  const zoomQ = useCanvas(
    (ctx, w, h) => {
      const [qx, qy] = join.Q;
      const view = makeView(w, h, [qx - 1.4, qx + 0.4], [qy - 0.5 - Math.min(d, 1), qy + 0.5], 8);
      drawScene(ctx, view, w, false);
      label(ctx, 'close-up at Q', 8, 12, INK.dim);
    },
    [join, pose, time, d]
  );

  const chart = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, 4], [0, Math.PI / 2], { left: 44, right: 12, top: 10, bottom: 36 });
      drawAxes(ctx, plot, [0, 1, 2, 3, 4], [0, 0.5, 1, 1.5], { xLabel: 'excursion L (log scale)', fmtX: (v) => (v === 0 ? '1' : `10${superscript(v)}`), fmtY: (v) => v.toFixed(1) });
      const curve: [number, number][] = [];
      for (let i = 0; i <= 200; i++) {
        const lx = (4 * i) / 200;
        const Lx = 10 ** lx;
        curve.push([lx, Lx < d ? NaN : Math.asin(Math.min(1, d / Math.max(1, Lx)))]);
      }
      drawCurve(ctx, plot, curve, INK.area, 2);
      disc(ctx, plot.x(logL), plot.y(join.area), 5, INK.needle);
    },
    [d, logL, join]
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas ref={overview} className="h-[150px] w-full rounded" role="img" aria-label="The whole Pál join: two parallel lines, the long excursion line, and the needle" />
        <div className="grid grid-cols-2 gap-3">
          <canvas ref={zoomP} className="h-[170px] w-full rounded" role="img" aria-label="Close-up of the first turn, about the tail at P, sweeping a thin blue sector" />
          <canvas ref={zoomQ} className="h-[170px] w-full rounded" role="img" aria-label="Close-up of the second turn, about the head at Q, sweeping a thin blue sector" />
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <canvas ref={chart} className="h-[170px] w-full rounded" role="img" aria-label="Area swept against the excursion length on a log scale: it falls like d over L" />
          <div className="grid grid-cols-2 content-start gap-3">
            <DemoStat value={fixed(join.theta * (180 / Math.PI), 3) + '°'} label="turning angle θ" />
            <DemoStat value={fixed(join.area, 5)} label="area swept (= θ, two sectors of θ/2)" tone="cyan" />
            <DemoStat value={num(join.travel, 4)} label="distance travelled by the tail" />
            <DemoStat value={fixed(d / join.L, 5)} label="d / L, which θ approaches" />
          </div>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Gap d between the lines" min={0.05} max={1.5} step={0.05} value={d} displayValue={fixed(d, 2)} onValueChange={setD} />
        <LabeledSlider
          label="Excursion length L"
          min={0}
          max={4}
          step={0.05}
          value={logL}
          displayValue={num(L, 3)}
          onValueChange={setLogL}
        />
        <LabeledSlider label="Time" min={0} max={1} step={0.002} value={time} displayValue={phaseName(join, phase, time)} onValueChange={setTime} />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setTime(0);
              setPlaying(true);
            }}
          >
            Play the join
          </ActionButton>
          <ActionButton onClick={() => setPlaying(false)} disabled={!playing}>
            Pause
          </ActionButton>
        </div>
        <Legend>
          <Key colour={INK.needle}>the needle</Key>
          <Key colour={INK.area}>area swept (two sectors)</Key>
          <Key colour={INK.dim} dashed>
            the excursion line from P to Q
          </Key>
        </Legend>
        <JoinCallout join={join} d={d} />
        <DemoNote>
          Sliding a needle along its own line sweeps no area, so only the two turns count. Each is a sector of radius 1 and angle θ, area θ/2, and they lie on opposite
          sides of the excursion line, so they never overlap: the area is exactly θ = arcsin(d/L). The animation gives each turn a fixed share of the time, so even a
          tiny turn is visible, and compresses the long slide.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function phaseName(join: PalJoinPlan, phase: number, time: number): string {
  if (time >= 1) return 'done';
  if (join.phases.length === 1) return 'slide';
  return ['turn about the tail', 'slide out', 'turn about the head', 'slide back'][phase] ?? '';
}

function JoinCallout({ join, d }: { join: PalJoinPlan; d: number }) {
  if (join.L <= Math.max(1, d) + 1e-9) {
    return (
      <DemoCallout>
        With the shortest excursion the needle has to turn by {fixed((join.theta * 180) / Math.PI, 1)}°, sweeping area {fixed(join.area, 4)}. Lengthen the excursion and
        watch both the angle and the area shrink.
      </DemoCallout>
    );
  }
  if (join.area > 0.01) {
    return (
      <DemoCallout>
        Going out a distance {num(join.L, 3)} lets the needle cross the gap of {fixed(d, 2)} with a turn of only {fixed((join.theta * 180) / Math.PI, 2)}°: area{' '}
        {fixed(join.area, 4)}. Ten times further, a tenth of the area.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      Area {num(join.area, 3)} to move the needle sideways by {fixed(d, 2)}, at the price of a trip of length {num(join.travel, 3)}. There is no lower limit: any area
      you name, however small, is achieved by going far enough. The cost has moved from area into distance.
    </DemoCallout>
  );
}
