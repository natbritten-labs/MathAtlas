'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { grow, mainChannel, startBolt, type Bolt } from '@/lib/electromagnetism/breakdown';
import { mulberry } from '@/lib/electromagnetism/random';
import { DemoCallout, Grips, INK, Key, Legend, PlayButtons, clamp, fmt, label, paintGrid, useCanvas, useLatest, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';

/** A bolt that feels its way to the ground, one cell at a time, and a rod that catches it. */

const NY = 64;
type Hit = 'rod' | 'building' | 'soil';

/** Heights in cells of everything that stands on the ground: a house, a church, a tree. */
function skyline(nx: number, rodAt: number, rod: number): { heights: number[]; what: Hit[] } {
  const heights = Array.from({ length: nx }, () => 2);
  const what: Hit[] = heights.map(() => 'soil');
  const put = (centre: number, width: number, top: (d: number) => number) => {
    for (let i = Math.max(0, Math.round(centre - width)); i <= Math.min(nx - 1, centre + width); i++) {
      heights[i] = Math.max(heights[i], Math.round(top(Math.abs(i - centre))));
      what[i] = 'building';
    }
  };
  put(nx * 0.17, 5, (d) => 9 - d * 0.7);
  put(nx * 0.82, 3, (d) => 15 - d * 3);
  put(nx * 0.82 - 6, 4, () => 7);
  put(nx * 0.4, 3, (d) => 8 - d);
  const r = Math.round(clamp(rodAt, 0.02, 0.98) * (nx - 1));
  // A rod shorter than the roof it is on is only part of the building.
  if (2 + rod > heights[r]) {
    heights[r] = 2 + rod;
    what[r] = 'rod';
  }
  return { heights, what };
}

export function LightningDemo() {
  const [rod, setRod] = useState(16);
  const [rodAt, setRodAt] = useState(0.6);
  const [eta, setEta] = useState(2);
  const [cloud, setCloud] = useState(0.45);
  const [running, setRunning] = useRunning();
  const [left, setLeft] = useState(0);
  const [scene, setScene] = useState(0);
  const [box, w, h] = useOverlay();
  const [now, redraw] = useRedraw();
  const nx = Math.max(24, Math.round((w / Math.max(1, h)) * NY));
  const town = useMemo(() => skyline(nx, rodAt, rod), [nx, rodAt, rod]);
  const random = useRef(mulberry(11));
  const bolt = useRef<Bolt | null>(null);
  const flash = useRef(0);
  const tally = useRef<{ hits: Record<Hit, number>; where: number[] }>({ hits: { rod: 0, building: 0, soil: 0 }, where: [] });
  const live = useLatest({ town, nx, eta, cloud });

  const fresh = () => {
    const { town: t, nx: n, eta: e, cloud: c } = live.current;
    return startBolt(n, NY, t.heights, clamp(c, 0.04, 0.96) * n, e, random.current);
  };
  const score = (b: Bolt) => {
    if (b.struck === null) return;
    const i = b.struck % b.sheet.nx;
    tally.current.hits[live.current.town.what[i]]++;
    tally.current.where.push(i);
  };
  // Any change of the scene starts the count again.
  useEffect(() => {
    if (!w) return;
    tally.current = { hits: { rod: 0, building: 0, soil: 0 }, where: [] };
    random.current = mulberry(11);
    bolt.current = fresh();
    flash.current = 0;
    // While paused, one whole bolt is shown for each new scene.
    setLeft(running ? 0 : 1);
    setScene((k) => k + 1);
    redraw();
    // Runs for a change of scene only, not when playing is toggled.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [town, eta, cloud, w > 0]);

  useSimLoop(
    (dt) => {
      const b = bolt.current;
      if (!b) return;
      if (b.struck === null) {
        const before = b.path.length;
        grow(b, 2);
        // Boxed in with nowhere to grow: begin again.
        if (b.path.length === before) bolt.current = fresh();
        else if (b.struck !== null) {
          score(b);
          flash.current = 1.6;
        }
      } else {
        flash.current -= dt;
        if (flash.current <= 0) bolt.current = fresh();
      }
      redraw();
    },
    running && left === 0,
    box,
  );
  // A batch runs in slices of a few milliseconds, so that the page stays alive.
  useEffect(() => {
    if (left <= 0) return;
    const b = bolt.current && bolt.current.struck === null && bolt.current.path.length === 1 ? bolt.current : fresh();
    bolt.current = b;
    let id = 0;
    const slice = () => {
      const start = performance.now();
      let before = 0;
      while (b.struck === null && b.path.length > before && performance.now() - start < 10) {
        before = b.path.length;
        grow(b, 2);
      }
      redraw();
      if (b.struck === null && b.path.length > before) {
        id = window.setTimeout(slice, 0);
        return;
      }
      score(b);
      flash.current = 1.2;
      setLeft(left - 1);
    };
    id = window.setTimeout(slice, 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, scene]);

  const cell = h / NY;
  const ref = useCanvas(
    (ctx, cw, ch) => {
      if (!w) return;
      const b = bolt.current;
      if (!b || b.sheet.nx !== nx) return;
      const { V } = b.sheet;
      const struck = b.struck !== null;
      const light = struck ? clamp(flash.current / 1.6, 0, 1) : 0;
      paintGrid(ctx, nx, NY, { x: 0, y: 0, w: cw, h: ch }, (k, c) => {
        const v = clamp(V[k], 0, 1);
        // Closer bands where the potential changes fast.
        const band = 0.5 + 0.5 * Math.cos(v * 2 * Math.PI * 12);
        c[0] = 12 + 40 * v + 8 * band + 60 * light;
        c[1] = 12 + 22 * v + 9 * band + 60 * light;
        c[2] = 30 + 74 * v + 16 * band + 80 * light;
      });
      const g = ctx.createLinearGradient(0, 0, 0, 5 * cell);
      g.addColorStop(0, 'rgba(148, 163, 184, 0.85)');
      g.addColorStop(1, 'rgba(148, 163, 184, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, cw, 5 * cell);
      const P = (c: number): [number, number] => [((c % nx) + 0.5) * cell, (Math.floor(c / nx) + 0.5) * cell];
      ctx.lineCap = 'round';
      ctx.strokeStyle = struck ? 'rgba(196, 181, 253, 0.55)' : 'rgba(221, 214, 254, 0.95)';
      ctx.lineWidth = struck ? 1.2 : 1.8;
      ctx.beginPath();
      for (const p of b.path) {
        ctx.moveTo(...P(p.from));
        ctx.lineTo(...P(p.cell));
      }
      ctx.stroke();
      if (struck) {
        const main = mainChannel(b);
        for (const [width, colour] of [[14, `rgba(167, 139, 250, ${(0.35 * light + 0.05).toFixed(3)})`], [6, `rgba(221, 214, 254, ${(0.6 * light + 0.1).toFixed(3)})`], [2.6, '#ffffff']] as const) {
          ctx.lineWidth = width;
          ctx.strokeStyle = colour;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          main.forEach((c, i) => (i ? ctx.lineTo(...P(c)) : ctx.moveTo(...P(c))));
          ctx.stroke();
        }
      }
      for (let i = 0; i < nx; i++) {
        const t = town.heights[i];
        const rodHere = town.what[i] === 'rod';
        ctx.fillStyle = town.what[i] === 'soil' ? '#1f2937' : '#334155';
        ctx.fillRect(i * cell - 0.3, ch - Math.min(t, rodHere ? 2 : t) * cell, cell + 0.6, ch);
        if (rodHere) {
          ctx.fillStyle = INK.measured;
          ctx.fillRect(i * cell + cell / 2 - 1.5, ch - t * cell, 3, t * cell);
        }
      }
      // Where the bolts so far came down.
      const counts = new Map<number, number>();
      for (const i of tally.current.where) counts.set(i, (counts.get(i) ?? 0) + 1);
      const most = Math.max(1, ...counts.values());
      for (const [i, n] of counts) {
        ctx.fillStyle = town.what[i] === 'rod' ? INK.measured : INK.power;
        ctx.fillRect(i * cell + 0.5, ch - (n / most) * 2 * cell, Math.max(2, cell - 1), (n / most) * 2 * cell);
      }
      if (rod > 0) label(ctx, 'rod', clamp((Math.round(rodAt * (nx - 1)) + 0.5) * cell + 14, 4, cw - 26), ch - (rod + 1) * cell, INK.measured);
    },
    [now, town, nx, cell],
  );

  const { hits } = tally.current;
  const n = hits.rod + hits.building + hits.soil;
  const share = (k: Hit) => (n ? `${hits[k]} of ${n}` : '—');
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[400px] w-full overflow-hidden sm:h-[500px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`Lightning growing from a cloud towards a town with a rod. ${n} strikes so far.`} />
        {w > 0 && (
          <Grips
            grips={[
              { x: (Math.round(rodAt * (nx - 1)) + 0.5) * cell, y: h - (2 + rod) * cell, name: 'Top of the rod', value: `${rod} metres tall`, colour: INK.measured },
              { x: clamp(cloud, 0.04, 0.96) * w, y: 20, name: 'Where the bolt starts', value: `${Math.round(cloud * 100)}% across`, colour: INK.force },
            ]}
            onMove={(i, x, y) => {
              if (i === 1) return setCloud(clamp(x / w, 0.04, 0.96));
              setRodAt(clamp(x / w, 0.02, 0.98));
              setRod(clamp(Math.round((h - y) / cell - 2), 0, 30));
            }}
          />
        )}
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Height of the rod" value={rod} displayValue={rod ? `${rod} m` : 'no rod'} min={0} max={30} onValueChange={setRod} />
          <LabeledSlider label="How closely growth follows the field" value={eta} displayValue={`η = ${fmt(eta, 1)}`} min={0.5} max={4} step={0.5} onValueChange={setEta} />
        </div>
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton primary onClick={() => setLeft(40)} disabled={left > 0}>{left > 0 ? `${left} to go` : '40 bolts at once'}</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={share('rod')} label="struck the rod" />
          <DemoStat value={share('building')} label="struck a building or tree" />
          <DemoStat value={share('soil')} label="struck the ground" />
        </div>
        <DemoCallout>
          {n < 10 ? (
            <>The bolt grows a cell at a time, most often where the field is strongest: at its own tips, and across the gap to anything tall. Let a few fall, or run forty.</>
          ) : rod === 0 ? (
            <>With no rod, {hits.building} of {n} hit something people built or a tree. Raise the rod and try again.</>
          ) : hits.rod > 0.6 * n ? (
            <>The rod took {hits.rod} of {n}. Its tip concentrates the field, and the bolt is drawn to it from some way off.</>
          ) : (
            <>The rod took only {hits.rod} of {n}. {rod < 12 ? 'It is too short to stand out.' : 'It is too far from where the bolts begin, or growth is too random to be led.'}</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour="#ddd6fe">the bolt, and the path that carries the current (white)</Key>
          <Key colour={INK.measured}>the rod and strikes on it</Key>
          <Key colour={INK.power}>strikes elsewhere</Key>
          <Key colour="#4a4f86">bands of equal potential</Key>
        </Legend>
        <DemoNote>
          The breakdown model of Niemeyer, Pietronero and Wiesmann (1984). The bolt is a conductor joined to the cloud. After every step the potential around it is solved again, and the next cell is chosen with a chance proportional to its field to the power η. It is a flat model with cells about a metre across, and the bolt starts just above the town. It shows why tall points are struck. It is not a guide to
          protecting a building or staying safe: in a storm, be indoors or in a closed car.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
