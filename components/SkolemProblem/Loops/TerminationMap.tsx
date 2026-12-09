'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { escapeSteps, realEigenDirections2 } from '@/lib/skolem/loops';
import { INK, label, pointerPos, useCanvas } from '../shared/canvas';
import { LOOP_PRESETS, presetById } from './presets';

/**
 * Colour every starting point in a square by the number of iterations of while (c·x > 0) x = A·x
 * before it exits. The loop is homogeneous: scaling x by t > 0 scales every c·xₙ by t, so the map is
 * made of rays from the origin, and the rays that never exit are the interesting ones.
 */

const GRID = 121;

/** A ramp from the background to the term colour (amber), by iterations as a fraction of the cap. */
function stepColour(t: number): string {
  const a = 0.08 + 0.92 * Math.sqrt(t);
  return `rgba(251, 191, 36, ${a.toFixed(3)})`;
}

export function TerminationMap() {
  const [id, setId] = useState('fibonacci');
  const [cap, setCap] = useState(40);
  const [hover, setHover] = useState<{ x: number; y: number; steps: number | null } | null>(null);
  const p = presetById(id);
  const cells = useMemo(() => {
    const out = new Int16Array(GRID * GRID);
    for (let i = 0; i < GRID; i++) {
      for (let j = 0; j < GRID; j++) {
        const x = -1 + (2 * i) / (GRID - 1);
        const y = 1 - (2 * j) / (GRID - 1);
        const s = escapeSteps(p.A, p.c, [x, y], cap);
        out[j * GRID + i] = s === null ? -1 : s;
      }
    }
    return out;
  }, [p, cap]);
  const stats = useMemo(() => {
    let never = 0;
    let longest = 0;
    let inside = 0;
    for (const v of cells) {
      if (v < 0) never++;
      else {
        longest = Math.max(longest, v);
        if (v > 0) inside++;
      }
    }
    return { never, longest, inside };
  }, [cells]);
  const eig = useMemo(() => realEigenDirections2(p.A), [p]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const size = Math.min(width, height) - 8;
      const ox = (width - size) / 2;
      const oy = (height - size) / 2;
      const cell = size / GRID;
      for (let j = 0; j < GRID; j++) {
        for (let i = 0; i < GRID; i++) {
          const v = cells[j * GRID + i];
          if (v === 0) continue;
          ctx.fillStyle = v < 0 ? INK.open : stepColour(v / cap);
          ctx.fillRect(ox + i * cell, oy + j * cell, cell + 0.5, cell + 0.5);
        }
      }
      const cx = ox + size / 2;
      const cy = oy + size / 2;
      ctx.strokeStyle = INK.grid;
      ctx.strokeRect(ox, oy, size, size);
      for (const e of eig) {
        ctx.strokeStyle = INK.dominant;
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx - e.dir[0] * size, cy + e.dir[1] * size);
        ctx.lineTo(cx + e.dir[0] * size, cy - e.dir[1] * size);
        ctx.stroke();
        ctx.setLineDash([]);
        const lx = cx + e.dir[0] * size * 0.42;
        const ly = cy - e.dir[1] * size * 0.42;
        label(ctx, `λ = ${e.lambda.toFixed(3).replace('-', '−')}`, lx, ly - 10, INK.dominant, 'center');
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox, oy, size, size);
      ctx.clip();
      const [c1, c2] = p.c;
      const n = Math.hypot(c1, c2) || 1;
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - (c2 / n) * size, cy - (c1 / n) * size);
      ctx.lineTo(cx + (c2 / n) * size, cy + (c1 / n) * size);
      ctx.stroke();
      ctx.restore();
    },
    [cells, cap, eig, p]
  );

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const r = e.currentTarget.getBoundingClientRect();
    const size = Math.min(r.width, r.height) - 8;
    const ox = (r.width - size) / 2;
    const oy = (r.height - size) / 2;
    const x = -1 + (2 * (px - ox)) / size;
    const y = 1 - (2 * (py - oy)) / size;
    if (Math.abs(x) > 1 || Math.abs(y) > 1) return setHover(null);
    setHover({ x, y, steps: escapeSteps(p.A, p.c, [x, y], cap) });
  };

  const total = GRID * GRID;

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,230px)]">
        <canvas
          ref={ref}
          className="h-[320px] w-full touch-none rounded"
          role="img"
          aria-label="Starting points coloured by how many iterations the loop runs before exiting"
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={`${((100 * stats.never) / total).toFixed(1)}%`} label={`starts still looping after ${cap} steps`} tone="violet" />
          <DemoStat value={stats.longest} label="most iterations before an exit" tone="amber" />
          <DemoStat value={`${((100 * (total - stats.never - stats.inside)) / total).toFixed(0)}%`} label="never enter the loop (c·x ≤ 0)" />
          <DemoStat
            value={hover ? (hover.steps === null ? `> ${cap}` : hover.steps) : '–'}
            label={hover ? `iterations from (${hover.x.toFixed(2)}, ${hover.y.toFixed(2)})`.replace(/-/g, '−') : 'point at the map'}
          />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Loop" value={id} onValueChange={setId} options={LOOP_PRESETS.map((q) => ({ value: q.id, label: q.label }))} />
        <LabeledSlider label="cap on iterations" min={5} max={200} step={5} value={cap} onValueChange={setCap} />
        <p className="font-mono text-xs text-foreground/80">
          A = [{p.A.map((r) => r.join(' ')).join('; ').replace(/-/g, '−')}], c = ({p.c.join(', ').replace(/-/g, '−')})
        </p>
        <Legend>
          <Key colour="rgba(251, 191, 36, 0.35)">few iterations</Key>
          <Key colour={INK.term}>many iterations</Key>
          <Key colour={INK.open}>still looping at the cap</Key>
          <Key colour={INK.dominant} dashed>
            real eigenvectors of A
          </Key>
          <Key colour={INK.text}>the line c·x = 0</Key>
        </Legend>
        <MapCallout id={id} never={stats.never} cap={cap} />
        <DemoNote>
          {GRID} × {GRID} starting points in [−1, 1]², each run in double precision with the state rescaled every step (the loop is homogeneous, so rescaling does
          not change any sign). A point counts as looping if it is still inside after the cap; which of those truly run forever is the question the eigenvalue test
          answers.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function MapCallout({ id, never, cap }: { id: string; never: number; cap: number }) {
  if (id === 'golden') {
    return (
      <DemoCallout tone="violet">
        The map is made of rays, and the long-running starts cluster around the eigenvector of 1/φ ≈ 0.618, where c·x stays positive. Only that one ray runs
        forever, because every nearby start picks up a little of the −φ direction, which grows and alternates. In floating point, even points on the ray drift off
        it.
      </DemoCallout>
    );
  }
  if (never === 0) {
    return (
      <DemoCallout tone="emerald">
        Every start exits within {cap} iterations. The map is made of rays from the origin, because scaling a start by t &gt; 0 scales every c·xₙ by t; the brightest
        rays are the slowest to leave.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="violet">
      Some starts are still looping after {cap} iterations. Each runs forever exactly when c·Aⁿx stays positive for every n, and here a positive eigenvalue that c
      can see makes that possible. Raise the cap: the region that survives is the set of starts that never exit, up to the resolution of the picture.
    </DemoCallout>
  );
}
