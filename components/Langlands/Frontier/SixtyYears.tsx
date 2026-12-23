'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import {
  FRONTIER_NODES,
  MAP_COLUMNS,
  MAP_ROWS,
  SETTING_LABEL,
  STATUS_LABEL,
  TIMELINE,
  TIMELINE_END,
  TIMELINE_START,
  getNode,
  settledBy,
  type Setting,
  type TimelineEntry,
  type TimelineKind,
} from '@/lib/langlands/frontier';
import { FONT, INK, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { STATUS_INK, StatusSwatch } from './format';

/**
 * A timeline from Gauss to the present on four lanes, with a scrubber. As
 * the year moves, a small copy of the status map lights up the statements
 * settled by then.
 */

type Zoom = 'all' | 1967 | 2000;

const HEIGHT = 340;
const LANES: readonly Setting[] = ['number', 'local', 'function', 'geometric'];
const PAD = 10;
const AXIS_H = 26;
/** In the full view the years before this are squeezed into a narrow strip. */
const BREAK_YEAR = 1940;
const BREAK_SHARE = 0.16;

const KIND_LABEL: Record<TimelineKind, string> = {
  theorem: 'Theorem',
  conjecture: 'Conjecture',
  idea: 'Idea',
  prize: 'Prize',
  programme: 'Programme',
};

interface Axis {
  from: number;
  x: (year: number) => number;
  inv: (px: number) => number;
  ticks: number[];
  breakAt: number | null;
}

function makeAxis(zoom: Zoom, width: number): Axis {
  const left = PAD + 4;
  const span = Math.max(1, width - 2 * PAD - 8);
  const end = TIMELINE_END + 1.5;
  if (zoom !== 'all') {
    const from = zoom - 2;
    const ticks: number[] = [];
    for (let y = Math.ceil(zoom / 10) * 10; y <= TIMELINE_END; y += 10) ticks.push(y);
    return {
      from,
      x: (year) => left + ((year - from) / (end - from)) * span,
      inv: (px) => from + ((px - left) / span) * (end - from),
      ticks,
      breakAt: null,
    };
  }
  const knee = left + BREAK_SHARE * span;
  return {
    from: TIMELINE_START,
    x: (year) =>
      year <= BREAK_YEAR
        ? left + ((year - TIMELINE_START) / (BREAK_YEAR - TIMELINE_START)) * (knee - left)
        : knee + ((year - BREAK_YEAR) / (end - BREAK_YEAR)) * (left + span - knee),
    inv: (px) =>
      px <= knee
        ? TIMELINE_START + ((px - left) / (knee - left)) * (BREAK_YEAR - TIMELINE_START)
        : BREAK_YEAR + ((px - knee) / (left + span - knee)) * (end - BREAK_YEAR),
    ticks: [1800, 1960, 1980, 2000, 2020],
    breakAt: knee,
  };
}

interface Placed {
  entry: TimelineEntry;
  x: number;
  y: number;
}

/** Positions of the entries in view: lanes by track, staggered so that neighbours do not collide. */
function place(axis: Axis, width: number, height: number): Placed[] {
  const laneH = (height - AXIS_H - PAD) / LANES.length;
  const out: Placed[] = [];
  LANES.forEach((track, lane) => {
    const top = PAD + lane * laneH;
    const lastX = [-Infinity, -Infinity, -Infinity];
    let lastPrize = -Infinity;
    for (const entry of TIMELINE) {
      if (entry.track !== track || entry.year < axis.from) continue;
      let x = axis.x(entry.year + 0.5);
      if (entry.kind === 'prize') {
        if (x - lastPrize < 13) x = lastPrize + 13;
        lastPrize = x;
        out.push({ entry, x, y: top + 14 });
        continue;
      }
      let row = lastX.findIndex((v) => x - v >= 15);
      if (row < 0) row = lastX.indexOf(Math.min(...lastX));
      lastX[row] = x;
      out.push({ entry, x, y: top + 30 + row * ((laneH - 38) / 2) });
    }
  });
  return out.filter((p) => p.x <= width);
}

function glyph(ctx: CanvasRenderingContext2D, kind: TimelineKind, x: number, y: number, r: number) {
  ctx.beginPath();
  if (kind === 'theorem') {
    ctx.arc(x, y, r, 0, 2 * Math.PI);
  } else if (kind === 'conjecture') {
    ctx.moveTo(x, y - r - 1);
    ctx.lineTo(x + r + 1, y);
    ctx.lineTo(x, y + r + 1);
    ctx.lineTo(x - r - 1, y);
    ctx.closePath();
  } else if (kind === 'idea') {
    ctx.rect(x - r, y - r, 2 * r, 2 * r);
  } else if (kind === 'programme') {
    ctx.moveTo(x, y - r - 1);
    ctx.lineTo(x + r + 1, y + r);
    ctx.lineTo(x - r - 1, y + r);
    ctx.closePath();
  } else {
    for (let i = 0; i < 10; i++) {
      const radius = i % 2 === 0 ? r + 2 : (r + 2) * 0.45;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      if (i === 0) ctx.moveTo(x + radius * Math.cos(a), y + radius * Math.sin(a));
      else ctx.lineTo(x + radius * Math.cos(a), y + radius * Math.sin(a));
    }
    ctx.closePath();
  }
}

function MiniMap({ year }: { year: number }) {
  const lit = useMemo(() => new Set(settledBy(year).map((n) => n.id)), [year]);
  const cw = 34;
  const ch = 15;
  return (
    <svg
      viewBox={`0 0 ${MAP_COLUMNS * cw + 4} ${MAP_ROWS * ch + 4}`}
      className="block h-auto w-full max-w-[220px]"
      role="img"
      aria-label={`The status map in ${year}: ${lit.size} of ${FRONTIER_NODES.length} statements settled`}
    >
      <rect width={MAP_COLUMNS * cw + 4} height={MAP_ROWS * ch + 4} rx={6} fill={INK.background} />
      {FRONTIER_NODES.map((n) => {
        const on = lit.has(n.id);
        const ink = STATUS_INK[on ? n.status : 'open'];
        return (
          <rect
            key={n.id}
            x={2 + n.col * cw + 3}
            y={2 + n.row * ch + 2.5}
            width={cw - 6}
            height={ch - 5}
            rx={n.context ? (ch - 5) / 2 : 2.5}
            fill={on ? ink.stroke : 'none'}
            fillOpacity={on ? (n.status === 'preprint' ? 0.35 : 0.85) : 0}
            stroke={on ? ink.stroke : 'rgba(148, 163, 184, 0.35)'}
            strokeWidth={1}
            strokeDasharray={on ? undefined : '2 2'}
          >
            <title>{n.short}</title>
          </rect>
        );
      })}
    </svg>
  );
}

export function SixtyYears() {
  const [zoom, setZoom] = useState<Zoom>('all');
  const [scrub, setScrub] = useState(2000);
  const [selectedId, setSelectedId] = useState('langlands-letter');
  const [playing, setPlaying] = useState(false);
  const dragging = useRef(false);

  const year = Math.max(TIMELINE_START, Math.min(TIMELINE_END, Math.floor(scrub)));
  const selected = TIMELINE.find((e) => e.id === selectedId) ?? TIMELINE[0];
  const selectedIndex = TIMELINE.indexOf(selected);

  // Play moves the scrubber at an even pace across the axis in view, so the squeezed years pass quickly.
  const widthRef = useRef(600);
  useAnimationLoop((dt) => {
    const axis = makeAxis(zoom, widthRef.current);
    const px = axis.x(scrub) + (dt * (widthRef.current - 2 * PAD)) / 16;
    const next = axis.inv(px);
    if (next >= TIMELINE_END) {
      setScrub(TIMELINE_END);
      setPlaying(false);
    } else {
      setScrub(next);
    }
  }, playing);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      widthRef.current = width;
      const axis = makeAxis(zoom, width);
      const laneH = (height - AXIS_H - PAD) / LANES.length;
      const bottom = height - AXIS_H;

      // lanes
      LANES.forEach((track, lane) => {
        const top = PAD + lane * laneH;
        ctx.fillStyle = lane % 2 === 0 ? 'rgba(30, 27, 75, 0.32)' : 'rgba(30, 27, 75, 0.14)';
        ctx.fillRect(PAD, top, width - 2 * PAD, laneH);
        label(ctx, SETTING_LABEL[track], PAD + 6, top + 11, INK.muted);
      });

      // year ticks
      ctx.font = FONT;
      for (const t of axis.ticks) {
        const px = axis.x(t);
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, PAD);
        ctx.lineTo(px, bottom);
        ctx.stroke();
        label(ctx, String(t), px, bottom + 12, INK.dim, 'center');
      }
      if (axis.breakAt !== null) {
        const bx = axis.breakAt;
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let y = PAD; y < bottom; y += 8) {
          ctx.moveTo(bx - 2, y);
          ctx.lineTo(bx + 2, y + 4);
          ctx.lineTo(bx - 2, y + 8);
        }
        ctx.stroke();
        label(ctx, '1940', bx, bottom + 12, INK.dim, 'center');
      }

      // the years still to come
      const sx = Math.max(PAD, Math.min(width - PAD, axis.x(scrub)));
      ctx.fillStyle = 'rgba(10, 10, 26, 0.62)';
      ctx.fillRect(sx, PAD, width - PAD - sx, bottom - PAD);

      // entries
      const placed = place(axis, width, height);
      const labelRight = new Map<number, number>();
      for (const { entry, x, y } of placed) {
        const reached = entry.year <= year;
        const ink = STATUS_INK[entry.status];
        ctx.globalAlpha = reached ? 1 : 0.28;
        glyph(ctx, entry.kind, x, y, 5);
        ctx.fillStyle = entry.status === 'preprint' ? INK.background : entry.kind === 'prize' ? INK.galois : ink.stroke;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = entry.kind === 'prize' ? INK.galois : ink.stroke;
        ctx.stroke();
        ctx.globalAlpha = 1;
        if (entry.id === selectedId) {
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, 10, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
      // names, where there is room on the entry's own row
      const rows = new Map<number, Placed[]>();
      for (const p of placed) {
        const key = Math.round(p.y);
        rows.set(key, [...(rows.get(key) ?? []), p]);
      }
      ctx.font = FONT;
      for (const [key, items] of rows) {
        items.sort((a, b) => a.x - b.x);
        items.forEach((p, i) => {
          if (p.entry.kind === 'prize' || p.entry.year > year) return;
          const nextX = i + 1 < items.length ? items[i + 1].x - 12 : width - PAD;
          const start = Math.max(p.x + 10, (labelRight.get(key) ?? -Infinity) + 8);
          const w = ctx.measureText(p.entry.title).width;
          if (start > p.x + 11 || start + w > nextX) return;
          label(ctx, p.entry.title, start, p.y, p.entry.id === selectedId ? INK.text : INK.dim);
          labelRight.set(key, start + w);
        });
      }

      // the scrubber
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, PAD - 4);
      ctx.lineTo(sx, bottom + 2);
      ctx.stroke();
      const flip = sx > width - 60;
      label(ctx, String(year), sx + (flip ? -6 : 6), bottom - 8, INK.accent, flip ? 'right' : 'left');
    },
    [zoom, scrub, selectedId, year],
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>, down: boolean) => {
    if (down) {
      dragging.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setPlaying(false);
    }
    if (!dragging.current) return;
    const [px, py] = pointerPos(e);
    const width = e.currentTarget.clientWidth;
    const axis = makeAxis(zoom, width);
    let target = Math.max(axis.from, Math.min(TIMELINE_END + 0.99, axis.inv(px)));
    if (down) {
      let best: Placed | null = null;
      let bestDistance = 16;
      for (const p of place(axis, width, HEIGHT)) {
        const d = Math.hypot(p.x - px, p.y - py);
        if (d < bestDistance) {
          bestDistance = d;
          best = p;
        }
      }
      if (best) {
        setSelectedId(best.entry.id);
        target = Math.max(target, best.entry.year + 0.5);
      }
    }
    setScrub(target);
  };

  const go = (delta: number) => {
    const next = TIMELINE[Math.max(0, Math.min(TIMELINE.length - 1, selectedIndex + delta))];
    setPlaying(false);
    setSelectedId(next.id);
    setScrub(next.year + 0.5);
    if (zoom !== 'all' && next.year < zoom) setZoom('all');
  };

  const settled = settledBy(year);
  const total = FRONTIER_NODES.filter((n) => n.status !== 'open').length;
  const sinceTwoThousand = settled.length - settledBy(2000).length;
  const open = FRONTIER_NODES.filter((n) => n.status === 'open');
  const selectedNode = selected.node ? getNode(selected.node) : null;
  const ink = STATUS_INK[selected.status];

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ew-resize touch-none"
        style={{ height: HEIGHT }}
        aria-label="A timeline of the Langlands program on four lanes: number fields, local fields, function fields and geometry. Drag to move the year; tap a mark to read about it."
        onPointerDown={(e) => onPointer(e, true)}
        onPointerMove={(e) => onPointer(e, false)}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && scrub >= TIMELINE_END) setScrub(makeAxis(zoom, widthRef.current).from);
              setPlaying(!playing);
            }}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => go(-1)} disabled={selectedIndex === 0}>
            ‹ Earlier entry
          </ActionButton>
          <ActionButton onClick={() => go(1)} disabled={selectedIndex === TIMELINE.length - 1}>
            Later entry ›
          </ActionButton>
          <OptionGroup<Zoom>
            aria-label="Span of years shown"
            value={zoom}
            onValueChange={(z) => {
              setZoom(z);
              if (z !== 'all' && scrub < z) setScrub(z);
            }}
            options={[
              { value: 'all', label: 'From 1800' },
              { value: 1967, label: 'From 1967' },
              { value: 2000, label: 'From 2000' },
            ]}
          />
        </div>
        <LabeledSlider
          label="Year"
          value={year}
          min={zoom === 'all' ? TIMELINE_START : zoom}
          max={TIMELINE_END}
          onValueChange={(v) => {
            setPlaying(false);
            setScrub(v + 0.5);
          }}
        />

        <div className="grid gap-4 sm:grid-cols-[200px_minmax(0,1fr)]">
          <div className="space-y-2">
            <MiniMap year={year} />
            <div className="grid grid-cols-2 gap-x-3">
              <DemoStat tone="emerald" value={`${settled.length} of ${total}`} label={`statements settled by ${year}`} />
              <DemoStat tone="emerald" value={Math.max(0, sinceTwoThousand)} label="of them after 2000" />
            </div>
          </div>
          <div className="space-y-2 rounded-lg border bg-muted/30 p-4 text-sm" aria-live="polite">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="font-mono text-foreground">{selected.yearLabel ?? selected.year}</span>
              <span className={`inline-flex items-center gap-1.5 font-semibold ${ink.text}`}>
                <StatusSwatch status={selected.status} />
                {KIND_LABEL[selected.kind]}
                {selected.status !== 'milestone' && `: ${STATUS_LABEL[selected.status].toLowerCase()}`}
              </span>
              <span className="text-muted-foreground">{SETTING_LABEL[selected.track]}</span>
            </div>
            <h4 className="text-base font-semibold text-foreground">{selected.title}</h4>
            <p className="text-xs text-muted-foreground">{selected.people}</p>
            <p className="text-card-foreground/90">
              <MathText>{`${selected.statement} ${selected.context}`}</MathText>
            </p>
            <p className="text-xs">
              {selectedNode && (
                <>
                  <span className="text-muted-foreground">On the map: </span>
                  <span className="text-foreground">{selectedNode.short}</span>
                  <span className="text-muted-foreground"> ({STATUS_LABEL[selectedNode.status].toLowerCase()}). </span>
                </>
              )}
              <span className="text-muted-foreground">Source: </span>
              <a
                href={selected.source}
                target="_blank"
                rel="noopener noreferrer"
                className="text-module underline underline-offset-2"
              >
                {selected.sourceLabel}
              </a>
            </p>
          </div>
        </div>

        <div>
          <div className="mb-1.5 text-xs text-muted-foreground">Still open, with no dates</div>
          <ul className="flex flex-wrap gap-1.5">
            {open.map((n) => (
              <li
                key={n.id}
                className="rounded-full border border-dashed border-slate-500/70 px-2.5 py-1 text-xs text-slate-300"
              >
                {n.short}
              </li>
            ))}
          </ul>
        </div>

        <DemoCallout tone="emerald">
          {year < 1967 ? (
            <>
              In {year} Langlands has not yet written to Weil. {settled.length === 0 ? 'None' : `Only ${settled.length}`}{' '}
              of the map’s {total} settled statements {settled.length <= 1 ? 'is' : 'are'} in place, and the
              conjectures that organise the rest do not exist.
            </>
          ) : year <= 2000 ? (
            <>
              By {year}, {settled.length} of the {total} statements that are settled today have reached their present
              status. Drag on past 2000 and watch the small map fill in.
            </>
          ) : (
            <>
              By {year}, {settled.length} of {total} are in place, and {sinceTwoThousand} of those date from after
              2000. Most of the surveyed territory is recent, and {open.length} statements on this map are still open.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Lanes are settings: number fields, local fields at a single prime, function fields of curves over finite
          fields, and geometry on Riemann surfaces. Circles are theorems, diamonds conjectures, squares ideas and
          letters, triangles programmes, and amber stars prizes. Colour is today’s status of the statement, as on the
          map: solid emerald proved, hollow emerald proved, not yet refereed, violet partial. The violet line is the year
          in hand, and the small grid is the map above with a cell lit once its statement reached its present status.
          In the view from 1800 the years before 1940 are squeezed into the strip left of the zigzag. Each entry
          sits at the year its text names, which for recent work is often the year a preprint was posted, not
          the year of publication.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
