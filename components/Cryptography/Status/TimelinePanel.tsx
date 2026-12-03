'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import {
  type MigrationCategory,
  DATE_OF_RECORD,
  DEADLINES,
  MIGRATION_CATEGORIES,
  decimalYear,
  formatDate,
  milestonesUpTo,
} from '@/lib/crypto/status';
import { INK, disc, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { CATEGORY_COLOUR, Dark, SMALL, Source, shortMonth, useHorizontalDrag } from './shared';

/**
 * The migration from 2016 to the deadlines of 2035: one lane per kind of milestone, the date of
 * record as a line, and the government deadlines ahead of it. Drag the cursor (or press Play) to
 * move through the years; the cards below list what had happened by then.
 */

const X0 = 2016;
const X1 = 2036;
const TODAY = decimalYear(DATE_OF_RECORD);
const MARGIN = { left: 92, right: 14, top: 18, bottom: 28 };
const ALL = MIGRATION_CATEGORIES.map((c) => c.id);
const DEADLINE_COLOUR = INK.measured;

export function TimelinePanel() {
  const [cursor, setCursor] = useState(TODAY);
  const [running, setRunning] = useState(false);
  const [shown, setShown] = useState<MigrationCategory[]>(ALL);

  useAnimationLoop((dt) => {
    const next = cursor + dt * 1.5;
    if (next >= X1) {
      setCursor(X1);
      setRunning(false);
    } else setCursor(next);
  }, running);

  const lanes = MIGRATION_CATEGORIES.filter((c) => shown.includes(c.id));
  const plotFor = (w: number, h: number) => makePlot(w, h, [X0, X1], [0, lanes.length + 1], MARGIN);

  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      const n = lanes.length + 1;
      const laneY = (i: number) => plot.top + ((i + 0.5) / n) * plot.height;
      // Future, beyond the date of record.
      ctx.fillStyle = 'rgba(148, 163, 184, 0.06)';
      ctx.fillRect(plot.x(TODAY), plot.top, plot.left + plot.width - plot.x(TODAY), plot.height);
      for (let y = X0; y <= X1; y += 2) {
        const px = plot.x(y);
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(px, plot.top);
        ctx.lineTo(px, plot.top + plot.height);
        ctx.stroke();
        if (w > 480 || y % 4 === 0) label(ctx, String(y), px, plot.top + plot.height + 12, INK.dim, 'center', SMALL);
      }
      // Today.
      ctx.strokeStyle = INK.text;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(plot.x(TODAY), plot.top - 4);
      ctx.lineTo(plot.x(TODAY), plot.top + plot.height);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, 'Nov 2026', plot.x(TODAY) + 4, plot.top - 8, INK.text, 'left', SMALL);
      lanes.forEach((c, i) => {
        const y = laneY(i);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.beginPath();
        ctx.moveTo(plot.left, y);
        ctx.lineTo(plot.left + plot.width, y);
        ctx.stroke();
        label(ctx, c.label, plot.left - 6, y, CATEGORY_COLOUR[c.id], 'right', SMALL);
        for (const m of milestonesUpTo(X1, [c.id])) {
          const t = decimalYear(m.date);
          disc(ctx, plot.x(t), y, 4, t <= cursor ? CATEGORY_COLOUR[c.id] : 'rgba(148, 163, 184, 0.3)');
        }
      });
      // Deadlines ahead.
      const dy = laneY(lanes.length);
      label(ctx, 'deadlines', plot.left - 6, dy, DEADLINE_COLOUR, 'right', SMALL);
      const years = Array.from(new Set(DEADLINES.map((d) => d.year)));
      for (const yr of years) {
        const x = plot.x(yr + 1); // "by 2030" is read as the end of 2030
        const hit = yr + 1 <= cursor;
        ctx.fillStyle = hit ? DEADLINE_COLOUR : 'rgba(203, 213, 225, 0.35)';
        ctx.beginPath();
        ctx.moveTo(x, dy - 6);
        ctx.lineTo(x + 5, dy);
        ctx.lineTo(x, dy + 6);
        ctx.lineTo(x - 5, dy);
        ctx.closePath();
        ctx.fill();
        if (w > 420) label(ctx, String(yr), x, dy - 12, INK.dim, 'center', SMALL);
      }
      // The cursor.
      const cx = plot.x(cursor);
      ctx.strokeStyle = INK.handle;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, plot.top);
      ctx.lineTo(cx, plot.top + plot.height);
      ctx.stroke();
      ctx.lineWidth = 1;
      disc(ctx, cx, plot.top + plot.height, 6, INK.handle);
    },
    [cursor, shown],
  );

  const drag = useHorizontalDrag(
    (px, width) => Math.min(X1, Math.max(X0, plotFor(width, 200).xInv(px))),
    (v) => {
      setRunning(false);
      setCursor(v);
    },
  );

  const seen = useMemo(() => milestonesUpTo(cursor, shown), [cursor, shown]);
  const total = useMemo(() => milestonesUpTo(X1, shown).length, [shown]);
  const due = DEADLINES.filter((d) => d.year + 1 <= cursor);
  const nextDeadline = DEADLINES.find((d) => d.year + 1 > Math.max(cursor, TODAY));
  const future = cursor > TODAY + 0.01;

  return (
    <>
      <Dark>
        <canvas ref={ref} className="h-[250px] w-full touch-none rounded-md" aria-label="Migration milestones by category and year, with deadlines ahead; drag to move the cursor" {...drag} />
        <div className="flex flex-wrap gap-2">
          {MIGRATION_CATEGORIES.map((c) => (
            <ToggleButton
              key={c.id}
              pressed={shown.includes(c.id)}
              onPressedChange={(on) => setShown((s) => (on ? ALL.filter((id) => id === c.id || s.includes(id)) : s.filter((id) => id !== c.id)))}
            >
              <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: CATEGORY_COLOUR[c.id] }} />
              {c.label}
            </ToggleButton>
          ))}
        </div>
        <ol className="space-y-2">
          {seen.slice(0, 5).map((m) => (
            <li key={m.date + m.title} className="rounded-md border border-slate-800 bg-slate-900/60 p-2 text-xs text-slate-300">
              <span className="font-semibold" style={{ color: CATEGORY_COLOUR[m.category] }}>
                {formatDate(m.date)} · {m.title}.
              </span>{' '}
              {m.detail} <Source url={m.url} />
            </li>
          ))}
          {seen.length === 0 && <li className="text-xs text-slate-400">{shown.length ? 'Nothing yet in these categories by this date.' : 'Choose at least one category.'}</li>}
          {seen.length > 5 && <li className="text-xs text-slate-500">…and {seen.length - 5} earlier.</li>}
        </ol>
      </Dark>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && cursor >= X1) setCursor(X0);
            setRunning((r) => !r);
          }}
          onStep={() => setCursor((c) => Math.min(X1, Math.floor(c) + 1))}
          onReset={() => {
            setRunning(false);
            setCursor(TODAY);
          }}
          resetLabel="Back to today"
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={shortMonth(cursor)} label={future ? 'the cursor: in the future' : 'the cursor'} />
          <DemoStat value={`${seen.length} / ${total}`} label="milestones reached (shown categories)" />
          <DemoStat value={due.length} label={`of ${DEADLINES.length} government deadlines passed`} tone={due.length ? 'amber' : undefined} />
        </div>
        <DemoCallout>
          {future
            ? `Beyond November 2026 only the deadlines are known. By ${shortMonth(cursor)}: ${
                due.length ? due.map((d) => `${d.who} (${d.year}): ${d.what}`).join('; ') : 'no deadline has fallen due yet'
              }.`
            : `As of ${shortMonth(cursor)}. The next deadline: ${nextDeadline ? `${nextDeadline.who}, ${nextDeadline.year}: ${nextDeadline.what}` : 'none'}. Drag past the dashed line to step into the deadlines.`}
          {future && (
            <>
              {' '}
              <Source url={(due[due.length - 1] ?? DEADLINES[0]).url}>latest deadline’s source</Source>
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Each dot is a dated milestone with a source; the dashed line is the date of record, 29 November 2026, and the diamonds are deadlines (“by 2030” is drawn at
          the end of 2030). NCSC is the UK’s National Cyber Security Centre, CNSA 2.0 the NSA’s suite for US national security systems.
        </DemoNote>
      </DemoControls>
    </>
  );
}
