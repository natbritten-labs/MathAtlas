'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { defaultAlpha, twoTreeCover } from '@/lib/kakeya/besicovitch';
import { motionPolygons, phaseTimes, poseAt, sectorPolygon, treeMotion } from '@/lib/kakeya/joins';
import { INK, disc, label, polygonOnCanvas, makeView, segment, tracePolygon, useAnimationLoop, useCanvas } from '../shared/canvas';
import { degrees, fixed, num, percent } from '../shared/format';
import { useUnionArea } from '../Besicovitch/useUnionArea';

/**
 * Turning the needle around inside two Perron trees. In each sliver the needle turns about the
 * apex, which keeps it inside the sliver; between slivers a Pál join carries it across to the next
 * apex. The area swept is at most the trees' area plus the joins', and the joins can be made as
 * cheap as you like by travelling further.
 */

type ViewMode = 'trees' | 'all';

export function TreeTurn() {
  const [k, setK] = useState(3);
  const [logL, setLogL] = useState(1.5);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<ViewMode>('trees');
  const timeRef = useRef(time);
  timeRef.current = time;

  const L = 10 ** logL;
  const cover = useMemo(() => twoTreeCover(k, defaultAlpha(k), [-0.2, 0.15]), [k]);
  const motion = useMemo(() => treeMotion(cover, L), [cover, L]);
  const times = useMemo(() => phaseTimes(motion.phases, 1, 0.6), [motion]);
  const polys = useMemo(() => motionPolygons(motion, 6), [motion]);
  const swept = useUnionArea(polys);
  const trees = useUnionArea(cover.triangles);
  const { pose, phase } = poseAt(motion.phases, times, time);

  useAnimationLoop((dt) => {
    // About 1.2 s per sliver, so deep trees take longer.
    const duration = Math.max(8, 1.2 * cover.triangles.length);
    const next = Math.min(1, timeRef.current + dt / duration);
    setTime(next);
    if (next >= 1) setPlaying(false);
  }, playing);

  // Where each turn inside a sliver, and each join, sits in the list of phases.
  const marks = useMemo(() => {
    const turnAt: number[] = [];
    const joinEnd: number[] = [];
    let i = 0;
    motion.turnSectors.forEach((_, s) => {
      turnAt.push(i);
      i++;
      if (s < motion.joins.length) {
        i += motion.joins[s].phases.length;
        joinEnd.push(i - 1);
      }
    });
    return { turnAt, joinEnd };
  }, [motion]);
  const finished = time >= 1 ? Infinity : phase;
  const turnsDone = marks.turnAt.filter((t) => t < finished).length;
  const joinsDone = marks.joinEnd.filter((t) => t < finished).length;

  const ref = useCanvas(
    (ctx, w, h) => {
      let box: [number, number, number, number];
      if (mode === 'all') box = motion.box;
      else {
        let x0 = Infinity;
        let y0 = Infinity;
        let x1 = -Infinity;
        let y1 = -Infinity;
        for (const t of cover.triangles)
          for (const [x, y] of t) {
            x0 = Math.min(x0, x);
            y0 = Math.min(y0, y);
            x1 = Math.max(x1, x);
            y1 = Math.max(y1, y);
          }
        box = [x0 - 0.1, y0 - 0.1, x1 + 0.1, y1 + 0.1];
      }
      const view = makeView(w, h, [box[0], box[2]], [box[1], box[3]], 10);
      ctx.fillStyle = 'rgba(226, 232, 240, 0.08)';
      for (const t of cover.triangles) {
        tracePolygon(ctx, view, t);
        ctx.fill();
      }
      // Swept so far: the completed turns inside the slivers, and the joins' sectors.
      ctx.fillStyle = INK.areaSoft;
      motion.turnSectors.slice(0, turnsDone).forEach((s) => {
        tracePolygon(ctx, view, sectorPolygon(s, 6));
        ctx.fill();
      });
      motion.joins.slice(0, joinsDone).forEach((j) =>
        j.sectors.forEach((s) => {
          // The far end of a long join is off this canvas in the trees view; skip it.
          const poly = sectorPolygon(s, 12);
          if (!polygonOnCanvas(ctx, view, poly)) return;
          tracePolygon(ctx, view, poly);
          ctx.fill();
        })
      );
      const [a, b] = pose;
      const pxLen = Math.hypot(view.x(b[0]) - view.x(a[0]), view.y(b[1]) - view.y(a[1]));
      if (pxLen < 6) disc(ctx, (view.x(a[0]) + view.x(b[0])) / 2, (view.y(a[1]) + view.y(b[1])) / 2, 4, INK.needle);
      else segment(ctx, view, a, b, INK.needle, 3);
      const offscreen = [a, b].every(([x, y]) => x < box[0] || x > box[2] || y < box[1] || y > box[3]);
      if (offscreen) label(ctx, 'the needle is out on a Pál join', 8, 12, INK.needle);
    },
    [cover, motion, pose, turnsDone, joinsDone, mode]
  );

  const angleNow = Math.atan2(pose[1][1] - pose[0][1], pose[1][0] - pose[0][0]);
  const turnedSoFar = (((angleNow - Math.PI / 4) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const bound = trees.area + motion.joinArea;

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas
          ref={ref}
          className="h-[320px] w-full rounded"
          role="img"
          aria-label="Two Perron trees in faint white; the needle in fuchsia turns inside each sliver and jumps between slivers by Pál joins, shading the area swept in blue"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={swept.done ? fixed(swept.area, 4) : `${percent(swept.progress, 0)}…`} label="exact area swept by the whole motion" tone="cyan" />
          <DemoStat value={trees.done ? fixed(trees.area, 4) : '…'} label="area of the two trees" />
          <DemoStat value={num(motion.joinArea, 3)} label={`area of the ${motion.joins.length} joins`} />
          <DemoStat value={num(motion.diameter, 3)} label="size of the region the motion needs" tone="rose" />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider
          label="Depth of each tree"
          min={1}
          max={6}
          value={k}
          onValueChange={(v) => {
            setK(v);
            setTime(0);
            setPlaying(false);
          }}
        />
        <LabeledSlider
          label="Excursion length L for every join"
          min={0.5}
          max={4}
          step={0.05}
          value={logL}
          displayValue={num(L, 3)}
          onValueChange={setLogL}
        />
        <LabeledSlider label="Time" min={0} max={1} step={0.001} value={time} displayValue={degrees(time >= 1 ? Math.PI : Math.min(Math.PI, turnedSoFar), 0) + ' turned'} onValueChange={setTime} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (time >= 1) setTime(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : time > 0 && time < 1 ? 'Resume' : 'Turn the needle'}
          </ActionButton>
          <OptionGroup
            aria-label="View"
            value={mode}
            onValueChange={setMode}
            options={[
              { value: 'trees', label: 'Trees' },
              { value: 'all', label: 'Whole motion' },
            ]}
          />
        </div>
        <Legend>
          <Key colour={INK.needle}>the needle</Key>
          <Key colour={INK.area}>area swept so far</Key>
          <Key colour={INK.dim}>the two Perron trees</Key>
        </Legend>
        <TurnCallout swept={swept.area} done={swept.done && trees.done} trees={trees.area} joins={motion.joinArea} diameter={motion.diameter} bound={bound} k={k} />
        <DemoNote>
          The needle has its head at a sliver’s apex and turns from one edge direction of the sliver to the other; a unit segment from the apex at any angle in that
          range stays inside the sliver, because the sliver has height 1. Consecutive slivers share an edge direction, so a Pál join (turn by θ, slide out a
          distance L, turn back) carries the needle to the next apex. The whole turn is 180°. The swept area is the exact area of the union of every sector swept,
          each traced as a convex polygon; the region size is the diagonal of the box the motion stays in.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function TurnCallout({
  swept,
  done,
  trees,
  joins,
  diameter,
  bound,
  k,
}: {
  swept: number;
  done: boolean;
  trees: number;
  joins: number;
  diameter: number;
  bound: number;
  k: number;
}) {
  if (!done) return <DemoCallout>Computing the exact areas…</DemoCallout>;
  if (joins > 0.1) {
    return (
      <DemoCallout>
        The joins cost {fixed(joins, 3)} between them, a large share of the {fixed(swept, 3)} swept. Push the excursion length up: each join’s area falls like 1/L.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      The needle turns all the way round sweeping {fixed(swept, 4)}, within the bound of trees plus joins, {fixed(trees, 4)} + {num(joins, 3)} = {fixed(bound, 4)}.
      Deeper trees shrink the first term and longer excursions the second, so the area can be made as small as you like. The price is room: this motion needs a region
      about {num(diameter, 3)} across{k < 6 ? '.' : ', and it grows without bound as the area shrinks.'}
    </DemoCallout>
  );
}
