'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, ToggleButton } from '@/components/shared/DemoControls';
import { TIMELINE, type StatusKind } from '@/lib/skolem/status';
import { INK, disc, label, pointerPos, useCanvas } from '../shared/canvas';
import { KIND_STYLE } from './StatusBoard';

/**
 * Ninety-two years of the Skolem problem on one axis, from Skolem’s theorem of 1934 to the Lean
 * proof of December 2026. Each dot is a dated, sourced event, coloured by what kind of result it is.
 */

const Y0 = 1930;
const Y1 = 2028;
const KINDS = Object.keys(KIND_STYLE) as StatusKind[];

export function Timeline() {
  const [shown, setShown] = useState<Record<StatusKind, boolean>>({ decidable: true, proved: true, conditional: true, open: true, checked: true });
  const [index, setIndex] = useState(TIMELINE.length - 1);
  const events = TIMELINE.map((e, i) => ({ ...e, i })).filter((e) => shown[e.kind]);
  const current = TIMELINE[index];
  const visible = shown[current.kind];
  const pos = (year: number) => ((year - Y0) / (Y1 - Y0)) * 100;

  // Stack events that share a year.
  const lane = new Map<number, number>();
  const placed = events.map((e) => {
    const k = lane.get(e.year) ?? 0;
    lane.set(e.year, k + 1);
    return { ...e, lane: k };
  });

  const geometry = (width: number) => {
    const left = 12;
    const w = width - 24;
    return { x: (year: number) => left + (pos(year) / 100) * w, y: (laneIdx: number) => 104 - laneIdx * 16 };
  };

  const ref = useCanvas(
    (ctx, width) => {
      const g = geometry(width);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(12, 116);
      ctx.lineTo(width - 12, 116);
      ctx.stroke();
      for (const y of [1940, 1960, 1980, 2000, 2020]) {
        ctx.beginPath();
        ctx.moveTo(g.x(y), 112);
        ctx.lineTo(g.x(y), 120);
        ctx.stroke();
        label(ctx, String(y), g.x(y), 134, INK.dim, 'center');
      }
      for (const e of placed) {
        const sel = e.i === index;
        disc(ctx, g.x(e.year), g.y(e.lane), sel ? 7 : 5, KIND_STYLE[e.kind].colour);
        if (sel) {
          ctx.strokeStyle = INK.text;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(g.x(e.year), g.y(e.lane), 9, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
    },
    [placed.map((e) => `${e.i}:${e.lane}`).join(','), index]
  );

  const pick = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(ev);
    const g = geometry(ev.currentTarget.clientWidth);
    let best: number | null = null;
    let bestD = 20;
    for (const e of placed) {
      const d = Math.hypot(g.x(e.year) - px, g.y(e.lane) - py);
      if (d < bestD) {
        bestD = d;
        best = e.i;
      }
    }
    if (best !== null) setIndex(best);
  };

  const step = (d: number) => {
    const order = events.map((e) => e.i);
    if (!order.length) return;
    const at = order.indexOf(index);
    const next = at < 0 ? order[0] : order[(at + d + order.length) % order.length];
    setIndex(next);
  };

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas
          ref={ref}
          onPointerDown={pick}
          className="h-[150px] w-full cursor-pointer touch-none rounded"
          role="img"
          aria-label="Timeline of the Skolem problem from 1934 to 2026, one dot per event"
        />
        {visible ? (
          <div className="rounded-lg border p-3 text-sm">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-mono text-foreground">{current.date ?? current.year}</span>
              <span className="inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold text-slate-950" style={{ backgroundColor: KIND_STYLE[current.kind].colour }}>
                {KIND_STYLE[current.kind].label}
              </span>
              <span className="font-semibold text-foreground">{current.who}</span>
            </div>
            <p className="mt-1 text-foreground/80">{current.what}</p>
            <p className="mt-1 text-xs text-muted-foreground">Source: {current.source}</p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">That kind is hidden: switch it back on, or step to another event.</p>
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <ToggleButton key={k} pressed={shown[k]} onPressedChange={(p) => setShown((prev) => ({ ...prev, [k]: p }))}>
              <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: KIND_STYLE[k].colour }} />
              {KIND_STYLE[k].label}
            </ToggleButton>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => step(-1)}>Earlier</ActionButton>
          <ActionButton onClick={() => step(1)}>Later</ActionButton>
        </div>
        <TimelineCallout kind={visible ? current.kind : null} year={current.year} />
        <DemoNote>
          Dates are years of publication (or of the arXiv posting or announcement, where given). Tap a dot, or step through with the buttons; hidden kinds are
          skipped. Events in the same year are stacked.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function TimelineCallout({ kind, year }: { kind: StatusKind | null; year: number }) {
  if (!kind) return <DemoCallout>Switch a kind back on to see its events.</DemoCallout>;
  if (kind === 'checked') {
    return (
      <DemoCallout tone="fuchsia">
        The most recent event is a proof written in Lean, where a computer checks every step. An independent check confirmed that Lean accepts it. It has not
        been refereed yet, and the arguments still have to be read and understood by people.
      </DemoCallout>
    );
  }
  if (year < 1960) {
    return (
      <DemoCallout tone="cyan">
        The theorem came first: the zeros are finite apart from progressions (1934–53). The proof gives no way to find the last zero, and that gap is the Skolem
        problem.
      </DemoCallout>
    );
  }
  if (year < 2010) {
    return (
      <DemoCallout tone="emerald">
        Baker’s theorem on linear forms in logarithms (1966 on) made orders 3 and 4 decidable in the 1980s. The published methods still stop there.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="teal">
      Since 2014 the advances have come from new angles: positivity, certificates, conjectures that make the problem decidable, complexity at low orders. No published
      method reaches order 5; the Lean proof of December 2026 does, if it stands.
    </DemoCallout>
  );
}
