'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { type ProcessKind, NIST_PROCESS, decimalYear, formatDate } from '@/lib/crypto/status';
import { INK, disc, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { Dark, SMALL, Source, shortMonth, useHorizontalDrag } from './shared';

/**
 * Ten years of the NIST process on one line: rounds, selections, standards and the two candidates
 * broken along the way (plus a withdrawal in the extra-signatures round). Drag the cursor, or press
 * Play, and each event lights up as it is reached.
 */

const X0 = 2016.5;
const X1 = 2027;
const MARGIN = { left: 74, right: 14, top: 14, bottom: 30 };
const EVENTS = NIST_PROCESS.map((e) => ({ ...e, t: decimalYear(e.date) }));

const LANES: { kind: ProcessKind[]; name: string; colour: string }[] = [
  { kind: ['standard'], name: 'standards', colour: INK.accent },
  { kind: ['selection'], name: 'selections', colour: INK.key },
  { kind: ['milestone'], name: 'rounds', colour: INK.plain },
  { kind: ['broken'], name: 'broken', colour: INK.attack },
];
const laneOf = (k: ProcessKind) => LANES.findIndex((l) => l.kind.includes(k));

/** The last event at or before the cursor, or null. */
function latest(cursor: number) {
  let found: (typeof EVENTS)[number] | null = null;
  for (const e of EVENTS) if (e.t <= cursor) found = e;
  return found;
}

export function ProcessPanel() {
  const [cursor, setCursor] = useState(2022.6);
  const [running, setRunning] = useState(false);

  useAnimationLoop((dt) => {
    const next = cursor + dt * 0.9;
    if (next >= X1) {
      setCursor(X1);
      setRunning(false);
    } else setCursor(next);
  }, running);

  const plotFor = (w: number, h: number) => makePlot(w, h, [X0, X1], [0, LANES.length], MARGIN);
  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      const laneY = (i: number) => plot.top + ((i + 0.5) / LANES.length) * plot.height;
      for (let y = 2017; y <= 2026; y++) {
        const px = plot.x(y);
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(px, plot.top);
        ctx.lineTo(px, plot.top + plot.height);
        ctx.stroke();
        if (w > 480 || y % 2 === 0) label(ctx, String(y), px, plot.top + plot.height + 12, INK.dim, 'center', SMALL);
      }
      LANES.forEach((l, i) => {
        const y = laneY(i);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
        ctx.beginPath();
        ctx.moveTo(plot.left, y);
        ctx.lineTo(plot.left + plot.width, y);
        ctx.stroke();
        label(ctx, l.name, plot.left - 8, y, l.colour, 'right', SMALL);
      });
      // Shade what has happened up to the cursor.
      const cx = plot.x(Math.min(X1, Math.max(X0, cursor)));
      ctx.fillStyle = 'rgba(52, 211, 153, 0.06)';
      ctx.fillRect(plot.left, plot.top, cx - plot.left, plot.height);
      const cur = latest(cursor);
      for (const e of EVENTS) {
        const lane = laneOf(e.kind);
        const x = plot.x(e.t);
        const y = laneY(lane);
        const reached = e.t <= cursor;
        const colour = LANES[lane].colour;
        if (e.kind === 'broken') {
          ctx.strokeStyle = reached ? colour : 'rgba(248, 113, 113, 0.3)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(x - 5, y - 5);
          ctx.lineTo(x + 5, y + 5);
          ctx.moveTo(x + 5, y - 5);
          ctx.lineTo(x - 5, y + 5);
          ctx.stroke();
          ctx.lineWidth = 1;
        } else {
          disc(ctx, x, y, e === cur ? 7 : 5, reached ? colour : 'rgba(148, 163, 184, 0.3)');
        }
        if (e === cur) {
          ctx.strokeStyle = INK.text;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x, y, 10, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.lineWidth = 1;
        }
      }
      // The cursor.
      ctx.strokeStyle = INK.handle;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, plot.top - 4);
      ctx.lineTo(cx, plot.top + plot.height);
      ctx.stroke();
      ctx.lineWidth = 1;
      disc(ctx, cx, plot.top + plot.height, 6, INK.handle);
      label(ctx, shortMonth(cursor), cx, plot.top + 2, INK.handle, cx > plot.left + plot.width - 40 ? 'right' : 'left', SMALL);
    },
    [cursor],
  );

  const drag = useHorizontalDrag(
    (px, width) => {
      const plot = plotFor(width, 200);
      return Math.min(X1, Math.max(X0, plot.xInv(px)));
    },
    (v) => {
      setRunning(false);
      setCursor(v);
    },
  );

  const cur = latest(cursor);
  const reached = EVENTS.filter((e) => e.t <= cursor);
  const step = () => {
    const next = EVENTS.find((e) => e.t > cursor + 1e-6);
    setCursor(next ? next.t : X1);
  };

  return (
    <>
      <Dark>
        <canvas ref={ref} className="h-[210px] w-full touch-none rounded-md" aria-label="Timeline of the NIST post-quantum process, drag to move through it" {...drag} />
        <Legend>
          <Key colour={INK.accent}>standards published</Key>
          <Key colour={INK.key}>algorithms selected</Key>
          <Key colour={INK.plain}>rounds and drafts</Key>
          <Key colour={INK.attack}>broken or withdrawn (×)</Key>
        </Legend>
      </Dark>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && cursor >= X1) setCursor(X0);
            setRunning((r) => !r);
          }}
          onStep={step}
          onReset={() => {
            setRunning(false);
            setCursor(X0);
          }}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={reached.length} label={`of ${EVENTS.length} events reached`} />
          <DemoStat value={reached.filter((e) => e.kind === 'standard').length} label="standards and plans published" tone="emerald" />
          <DemoStat value={reached.filter((e) => e.kind === 'broken').length} label="candidates broken or withdrawn" tone="rose" />
        </div>
        <DemoCallout tone={cur?.kind === 'broken' ? 'rose' : undefined}>
          {cur ? (
            <>
              <strong>
                {formatDate(cur.date)}: {cur.title}.
              </strong>{' '}
              {cur.detail} <Source url={cur.url} />
            </>
          ) : (
            'Before December 2016: no post-quantum standards process yet. Press Play or drag the cursor.'
          )}
        </DemoCallout>
        <DemoNote>
          Drag along the timeline or press Step to jump to the next event. Rainbow and SIKE were broken by classical computers, on a laptop and a single core,
          not by quantum ones: a reminder that new problems need years of attack before they are trusted.
        </DemoNote>
      </DemoControls>
    </>
  );
}
