'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { getEntry } from '@/lib/bsd/catalogue';
import { INK, MONO, disc, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { SelectedPoint, latticeData, type LatticeData } from './LatticeParts';
import { PlaneLattice } from './PlaneLattice';
import { ProjectedLattice } from './ProjectedLattice';
import { fixed, pointText, useAfterMount } from './shared';

/**
 * The lattice of points: E(ℚ) modulo torsion drawn as a lattice whose squared lengths are
 * canonical heights. Rank 1 (37a1) is a row of evenly spaced dots; rank 2 (389a1) a plane
 * lattice whose basis the reader changes and reduces; ranks 3 and 4 (5077a1, 234446a1) the height
 * matrix with its determinant and a turning projection.
 */

const TABS = [
  { id: '37a1', rank: 1 },
  { id: '389a1', rank: 2 },
  { id: '5077a1', rank: 3 },
  { id: '234446a1', rank: 4 },
] as const;
type TabId = (typeof TABS)[number]['id'];

export function TheLatticeOfPoints() {
  const [tab, setTab] = useState<TabId>('389a1');
  const data = useAfterMount(() => latticeData(tab, tab === '37a1' ? ['P'] : tab === '389a1' ? ['P', 'Q'] : undefined), tab);
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup aria-label="Curve" options={TABS.map((t) => ({ value: t.id, label: `rank ${t.rank}: ${t.id}` }))} value={tab} onValueChange={setTab} />
        <div className="text-xs text-muted-foreground">{getEntry(tab).equation}</div>
      </DemoControls>
      {data === null ? (
        <div className="p-4 text-sm text-muted-foreground">computing the height matrix…</div>
      ) : data.V === null ? (
        <div className="p-4 text-sm text-muted-foreground">The height matrix came out not positive definite, so it cannot be drawn as a lattice.</div>
      ) : tab === '37a1' ? (
        <LinePanel key={tab} data={data} />
      ) : tab === '389a1' ? (
        <PlaneLattice key={tab} data={data} />
      ) : (
        <ProjectedLattice key={tab} data={data} />
      )}
    </DemoFrame>
  );
}

// ---------------------------------------------------------------------------
// Rank 1: a row of points
// ---------------------------------------------------------------------------

const SPREAD = 7;

function LinePanel({ data }: { data: LatticeData }) {
  const [flip, setFlip] = useState(false);
  const [selected, setSelected] = useState<number[] | null>([2]);
  const entry = getEntry(data.label);
  const h = data.M[0][0];
  const ref = entry.ref?.regulator;
  const generator = flip ? '−P' : 'P';

  return (
    <>
      <div className="space-y-3 p-4">
        <LineCanvas data={data} flip={flip} selected={selected} onSelect={setSelected} />
        <SelectedPoint
          data={data}
          n={selected}
          extra={selected === null ? null : <div className="text-muted-foreground">its squared length is {selected[0]}² · ĥ(P)</div>}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={flip} onPressedChange={setFlip}>
            Use −P as the generator
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={pointText(entry.generators[0])} label="the generator P" tone="emerald" />
          <DemoStat value={fixed(Math.sqrt(h), 6)} label="spacing √ĥ(P)" tone="emerald" />
          <DemoStat value={fixed(h, 9)} label="R = ĥ(P): a 1 × 1 determinant" tone="amber" />
          <DemoStat value={ref === undefined ? '—' : fixed(ref, 9)} label="LMFDB regulator, for comparison" />
        </div>
        <DemoCallout tone="amber">
          {`Rank 1: every rational point of ${data.label} is nP for a whole number n, and the dots sit evenly along a line, √ĥ(P) = ${fixed(Math.sqrt(h), 4)} apart, because ĥ(nP) = n²ĥ(P). The cell is the segment from O to ${generator}; its squared length, ĥ(P) = ${fixed(h, 6)}, is the regulator. The only other generator is ${flip ? 'P' : '−P'}, with the same cell length.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.point}>the points nP</Key>
          <Key colour={INK.accent}>the cell, from O to the generator</Key>
        </Legend>
        <DemoNote>Positions are n√ĥ(P), so a dot’s squared distance from O is its canonical height; tap a dot to see the point and its height computed from it.</DemoNote>
      </DemoControls>
    </>
  );
}

function LineCanvas({
  data,
  flip,
  selected,
  onSelect,
}: {
  data: LatticeData;
  flip: boolean;
  selected: number[] | null;
  onSelect: (n: number[] | null) => void;
}) {
  const s = Math.sqrt(data.M[0][0]);
  const layout = (width: number) => {
    const scale = (width - 40) / (2 * SPREAD * s);
    return { scale, cx: width / 2 };
  };
  const ref = useCanvas(
    (ctx, width, height) => {
      const { scale, cx } = layout(width);
      const cy = height / 2 + 6;
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(12, cy);
      ctx.lineTo(width - 12, cy);
      ctx.stroke();
      // The cell from O to the generator.
      const g = flip ? -1 : 1;
      ctx.fillStyle = INK.accentSoft;
      ctx.fillRect(Math.min(cx, cx + g * s * scale), cy - 10, s * scale, 20);
      ctx.strokeStyle = INK.accent;
      ctx.strokeRect(Math.min(cx, cx + g * s * scale), cy - 10, s * scale, 20);
      const every = scale * s < 34 ? 2 : 1;
      for (let n = -SPREAD; n <= SPREAD; n++) {
        const x = cx + n * s * scale;
        disc(ctx, x, cy, n === 0 ? 6 : 4.5, n === 0 ? INK.measured : INK.point);
        if (n % every === 0) {
          const k = flip ? -n : n;
          const name = n === 0 ? 'O' : `${k === 1 ? '' : k === -1 ? '−' : String(k).replace('-', '−')}${flip ? '(−P)' : 'P'}`;
          label(ctx, name, x, cy + 28, n === 0 ? INK.measured : INK.point, 'center', MONO);
        }
        if (selected !== null && selected[0] === n) {
          ctx.strokeStyle = INK.sum;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(x, cy, 10, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
      label(ctx, `${data.label} as a lattice: dots √ĥ(P) apart`, 8, 16, INK.dim);
    },
    [data, flip, selected],
  );
  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const r = e.currentTarget.getBoundingClientRect();
    const { scale, cx } = layout(r.width);
    const n = Math.round((px - cx) / (s * scale));
    if (Math.abs(n) <= SPREAD) onSelect([n]);
  };
  return (
    <canvas
      ref={ref}
      onPointerDown={pick}
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse') pick(e);
      }}
      className="h-[140px] w-full cursor-crosshair rounded-lg"
      aria-label="The multiples of the generator of 37a1 as evenly spaced dots on a line, spaced by the square root of its canonical height."
    />
  );
}
