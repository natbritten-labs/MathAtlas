'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { getLanglandsPageInfo } from '@/lib/langlands-program-config';
import {
  EDGE_PHRASE,
  FRONTIER_EDGES,
  FRONTIER_NODES,
  MAP_COLUMNS,
  MAP_COLUMN_HEADS,
  MAP_ROWS,
  SETTINGS,
  SETTING_LABEL,
  STATUSES,
  STATUS_LABEL,
  decadeOf,
  getNode,
  neighbours,
  type FrontierNode,
  type Setting,
  type Status,
} from '@/lib/langlands/frontier';
import { INK } from '../shared/canvas';
import { SETTING_SHORT, STATUS_INK, STATUS_SHORT, StatusSwatch } from './format';

/**
 * The Langlands program as a map of statements. Colour is status, an edge
 * means "is a case of" or "feeds into", and selecting a statement opens a
 * card with what it says, who proved it and when, and where its source is.
 * On a wide screen the statements are laid out as a graph; on a narrow one
 * they become a list grouped by setting.
 */

const COL_W = 172;
const ROW_H = 64;
const BOX_W = 156;
const BOX_H = 52;
const HEAD_H = 34;
const WIDTH = MAP_COLUMNS * COL_W;
const HEIGHT = HEAD_H + MAP_ROWS * ROW_H + 6;

type Era = 'all' | 'early' | 1990 | 2000 | 2010 | 2020;

const ERA_OPTIONS: { value: Era; label: string }[] = [
  { value: 'all', label: 'Any time' },
  { value: 'early', label: 'Before 1990' },
  { value: 1990, label: '1990s' },
  { value: 2000, label: '2000s' },
  { value: 2010, label: '2010s' },
  { value: 2020, label: '2020s' },
];

function inEra(node: FrontierNode, era: Era): boolean {
  if (era === 'all') return true;
  if (node.year === null) return false;
  if (era === 'early') return node.year < 1990;
  return decadeOf(node.year) === era;
}

function centre(node: FrontierNode): [number, number] {
  return [node.col * COL_W + COL_W / 2, HEAD_H + node.row * ROW_H + ROW_H / 2];
}

/** Break a short title into at most three lines that fit a box. */
function wrap(text: string, perLine = 25): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    if (line && (line + ' ' + word).length > perLine) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

/** Where the segment from the centre of a box towards (tx, ty) leaves the box. */
function boxExit(cx: number, cy: number, tx: number, ty: number, pad = 3): [number, number] {
  const dx = tx - cx;
  const dy = ty - cy;
  if (dx === 0 && dy === 0) return [cx, cy];
  const sx = dx === 0 ? Infinity : (BOX_W / 2 + pad) / Math.abs(dx);
  const sy = dy === 0 ? Infinity : (BOX_H / 2 + pad) / Math.abs(dy);
  const s = Math.min(sx, sy, 1);
  return [cx + dx * s, cy + dy * s];
}

function NodeCard({ node, onSelect }: { node: FrontierNode; onSelect: (id: string) => void }) {
  const ink = STATUS_INK[node.status];
  const around = neighbours(node.id);
  return (
    <div className="space-y-3 rounded-lg border bg-muted/30 p-4 text-sm" aria-live="polite">
      <div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className={`inline-flex items-center gap-1.5 font-semibold ${ink.text}`}>
            <StatusSwatch status={node.status} />
            {STATUS_LABEL[node.status]}
          </span>
          <span className="text-muted-foreground">{SETTING_LABEL[node.setting]}</span>
          {node.context && <span className="text-muted-foreground">Outside the program, leaning on it</span>}
          {node.year !== null && <span className="font-mono text-muted-foreground">{node.year}</span>}
        </div>
        <h4 className="mt-1 text-base font-semibold text-foreground">{node.title}</h4>
        <p className="text-xs text-muted-foreground">{node.people}</p>
      </div>
      <p className="text-foreground">
        <MathText>{node.plain}</MathText>
      </p>
      <dl className="space-y-2 text-[13px] leading-relaxed text-card-foreground/85">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Precisely</dt>
          <dd>
            <MathText>{node.precise}</MathText>
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {node.status === 'open' ? 'What is known' : 'What it rests on'}
          </dt>
          <dd>
            <MathText>{node.restsOn}</MathText>
          </dd>
        </div>
        {node.note && (
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Status</dt>
            <dd>
              <MathText>{node.note}</MathText>
            </dd>
          </div>
        )}
      </dl>
      {around.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {around.map(({ node: other, kind, direction }) => (
            <button
              key={`${kind}-${other.id}`}
              type="button"
              onClick={() => onSelect(other.id)}
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-left hover:border-primary/50 hover:bg-primary/10"
            >
              <span className="text-muted-foreground">
                {direction === 'out' ? EDGE_PHRASE[kind].forward : EDGE_PHRASE[kind].backward}
              </span>
              <StatusSwatch status={other.status} size={10} />
              <span className="text-foreground">{other.short}</span>
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        {node.lessons.length > 0 && (
          <span>
            <span className="text-muted-foreground">Computed in this module: </span>
            {node.lessons.map((slug, i) => (
              <React.Fragment key={slug}>
                {i > 0 && ', '}
                <Link href={`/langlands-program/${slug}`} className="text-module underline underline-offset-2">
                  {getLanglandsPageInfo(slug)?.title ?? slug}
                </Link>
              </React.Fragment>
            ))}
          </span>
        )}
        <span>
          <span className="text-muted-foreground">Source: </span>
          <a href={node.source} target="_blank" rel="noopener noreferrer" className="text-module underline underline-offset-2">
            {node.sourceLabel}
          </a>
        </span>
      </div>
    </div>
  );
}

export function StatusMap() {
  const [selected, setSelected] = useState('modularity-q');
  const [statuses, setStatuses] = useState<ReadonlySet<Status>>(new Set(STATUSES));
  const [settings, setSettings] = useState<ReadonlySet<Setting>>(new Set(SETTINGS));
  const [era, setEra] = useState<Era>('all');

  const shown = useMemo(
    () => new Set(FRONTIER_NODES.filter((n) => statuses.has(n.status) && settings.has(n.setting) && inEra(n, era)).map((n) => n.id)),
    [statuses, settings, era],
  );
  const node = getNode(selected);
  const linked = useMemo(() => new Set(neighbours(selected).map((n) => n.node.id)), [selected]);

  const toggle = <T,>(set: ReadonlySet<T>, value: T, update: (next: ReadonlySet<T>) => void) => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    update(next);
  };

  const tally = (status: Status) => FRONTIER_NODES.filter((n) => n.status === status && shown.has(n.id)).length;

  return (
    <DemoFrame>
      {/* The graph, on screens wide enough to read it */}
      <div className="hidden md:block" style={{ background: INK.background }}>
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="block h-auto w-full"
          role="group"
          aria-label="A map of statements in the Langlands program, coloured by whether each is proved, partly proved or open, with lines between related statements"
        >
          <defs>
            <marker id="frontier-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill={INK.muted} />
            </marker>
            <marker id="frontier-arrow-on" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill={INK.truth} />
            </marker>
          </defs>
          {MAP_COLUMN_HEADS.map((head) => (
            <g key={head.label}>
              <rect
                x={head.from * COL_W + 3}
                y={4}
                width={(head.to - head.from + 1) * COL_W - 6}
                height={HEIGHT - 8}
                rx={10}
                fill="rgba(30, 27, 75, 0.28)"
              />
              <text
                x={((head.from + head.to + 1) * COL_W) / 2}
                y={22}
                textAnchor="middle"
                fontSize={12}
                fontWeight={600}
                fill={INK.dim}
              >
                {head.label}
              </text>
            </g>
          ))}

          {FRONTIER_EDGES.map((edge) => {
            const from = getNode(edge.from);
            const to = getNode(edge.to);
            const [ax, ay] = centre(from);
            const [bx, by] = centre(to);
            const [x1, y1] = boxExit(ax, ay, bx, by);
            const [x2, y2] = boxExit(bx, by, ax, ay, 5);
            const active = edge.from === selected || edge.to === selected;
            const visible = shown.has(edge.from) && shown.has(edge.to);
            return (
              <line
                key={`${edge.from}-${edge.to}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={active ? INK.truth : INK.muted}
                strokeWidth={active ? 2 : 1}
                strokeOpacity={active ? 0.95 : visible ? 0.3 : 0.08}
                strokeDasharray={edge.kind === 'case-of' ? '5 4' : edge.kind === 'analogue-of' ? '1.5 4' : undefined}
                strokeLinecap="round"
                markerEnd={active ? 'url(#frontier-arrow-on)' : visible ? 'url(#frontier-arrow)' : undefined}
              />
            );
          })}

          {FRONTIER_NODES.map((n) => {
            const [cx, cy] = centre(n);
            const ink = STATUS_INK[n.status];
            const isSelected = n.id === selected;
            const dim = !shown.has(n.id);
            const lines = wrap(n.short);
            return (
              <g
                key={n.id}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`${n.title}. ${STATUS_LABEL[n.status]}.`}
                onClick={() => setSelected(n.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelected(n.id);
                  }
                }}
                opacity={dim ? 0.16 : 1}
                className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-[3]"
              >
                <rect
                  x={cx - BOX_W / 2}
                  y={cy - BOX_H / 2}
                  width={BOX_W}
                  height={BOX_H}
                  rx={n.context ? BOX_H / 2 : 8}
                  fill={INK.background}
                />
                <rect
                  x={cx - BOX_W / 2}
                  y={cy - BOX_H / 2}
                  width={BOX_W}
                  height={BOX_H}
                  rx={n.context ? BOX_H / 2 : 8}
                  fill={ink.fill}
                  stroke={ink.stroke}
                  strokeWidth={isSelected ? 2.5 : linked.has(n.id) ? 2 : 1.3}
                  strokeDasharray={ink.dash}
                />
                {isSelected && (
                  <rect
                    x={cx - BOX_W / 2 - 4}
                    y={cy - BOX_H / 2 - 4}
                    width={BOX_W + 8}
                    height={BOX_H + 8}
                    rx={n.context ? BOX_H / 2 + 4 : 11}
                    fill="none"
                    stroke={INK.truth}
                    strokeWidth={1.5}
                  />
                )}
                <text x={cx} textAnchor="middle" fontSize={11} fill={INK.text}>
                  {lines.map((line, i) => (
                    <tspan key={i} x={cx} y={cy + 4 + (i - (lines.length - 1) / 2) * 13}>
                      {line}
                    </tspan>
                  ))}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* The same statements as a list, on narrow screens */}
      <div className="space-y-4 p-3 md:hidden">
        {SETTINGS.map((setting) => {
          const nodes = FRONTIER_NODES.filter((n) => n.setting === setting && shown.has(n.id)).sort(
            (a, b) => (a.year ?? 9999) - (b.year ?? 9999),
          );
          if (nodes.length === 0) return null;
          return (
            <div key={setting}>
              <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {SETTING_LABEL[setting]}
              </h4>
              <ul className="space-y-1.5">
                {nodes.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => setSelected(n.id)}
                      aria-expanded={n.id === selected}
                      className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm ${
                        n.id === selected ? 'border-primary/60 bg-primary/10' : 'hover:bg-muted/40'
                      }`}
                    >
                      <StatusSwatch status={n.status} />
                      <span className="min-w-0 flex-1 text-foreground">{n.short}</span>
                      <span className="shrink-0 font-mono text-xs text-muted-foreground">{n.year ?? 'open'}</span>
                    </button>
                    {n.id === selected && (
                      <div className="mt-1.5">
                        <NodeCard node={n} onSelect={setSelected} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
        {shown.size === 0 && <p className="text-sm text-muted-foreground">No statement matches these filters.</p>}
      </div>

      <DemoControls>
        <div className="hidden md:block">
          <NodeCard node={node} onSelect={setSelected} />
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-xs text-muted-foreground">Status</span>
          {STATUSES.map((status) => (
            <ToggleButton
              key={status}
              pressed={statuses.has(status)}
              onPressedChange={() => toggle(statuses, status, setStatuses)}
              aria-label={`Show statements that are: ${STATUS_LABEL[status]}`}
            >
              <StatusSwatch status={status} />
              {STATUS_SHORT[status]}
            </ToggleButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-xs text-muted-foreground">Setting</span>
          {SETTINGS.map((setting) => (
            <ToggleButton
              key={setting}
              pressed={settings.has(setting)}
              onPressedChange={() => toggle(settings, setting, setSettings)}
              aria-label={`Show statements about: ${SETTING_LABEL[setting]}`}
            >
              {SETTING_SHORT[setting]}
            </ToggleButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-xs text-muted-foreground">Settled in</span>
          <OptionGroup<Era> aria-label="Decade in which the statement reached its present status" value={era} onValueChange={setEra} options={ERA_OPTIONS} />
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
          <DemoStat tone="emerald" value={tally('proved')} label="proved and published" />
          <DemoStat tone="emerald" value={tally('preprint')} label="proved, in preprints or in Lean, not yet refereed" />
          <DemoStat value={tally('partial')} label="partial: special cases, one direction, or conditional" />
          <div>
            <div className="truncate font-mono text-lg font-bold tabular-nums text-slate-400">{tally('open')}</div>
            <div className="text-[10px] leading-tight text-muted-foreground">open</div>
          </div>
        </div>

        <DemoNote>
          Solid emerald: proved, with the proof published or accepted. Dashed emerald outline: a complete proof has
          been posted, as papers or as Lean code, but is not yet through peer review as far as its sources show. Violet: partial. Dotted grey:
          open. Rounded boxes are famous problems outside the program that lean on it. A solid line means one
          statement feeds into the proof of another, a dashed line means “is a case of”, and a dotted line marks an
          analogue; the lines of the selected statement are bright. Years are when a statement reached its present
          status, so a filter by decade hides the open problems. The map is a selection of {FRONTIER_NODES.length}{' '}
          statements, not a census, and every status was checked against its source in November 2026, with the Lean proofs of December added on the 23rd.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
