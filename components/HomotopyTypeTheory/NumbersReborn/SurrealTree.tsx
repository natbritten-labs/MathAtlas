'use client';

import React, { useMemo, useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

const W = 720;
const H = 340;
const AXIS_Y = 300;
const PAD = 26;
const MAX_DAY = 5;

interface SNode {
  value: number;
  day: number;
  /** Greatest earlier-born number below (null = empty left set) */
  cutL: number | null;
  /** Least earlier-born number above (null = empty right set) */
  cutR: number | null;
}

interface OmegaItem {
  id: string;
  label: string;
  cut: string;
  note: string;
}

const OMEGA_ITEMS: OmegaItem[] = [
  {
    id: 'omega',
    label: 'ω',
    cut: '{ 0, 1, 2, 3, … |  }',
    note: 'born on day ω with every natural number on its left and nothing on its right — bigger than every integer, the first infinite ordinal',
  },
  {
    id: 'omega-minus-1',
    label: 'ω−1',
    cut: '{ 0, 1, 2, 3, … | ω }',
    note: 'squeezed between all the naturals and ω itself: an infinite number one step below ω, something no ordinal arithmetic allows',
  },
  {
    id: 'omega-half',
    label: 'ω/2',
    cut: '{ 0, 1, 2, 3, … | ω, ω−1, ω−2, … }',
    note: 'halfway to infinity — above every integer, yet below ω−n for every n, and it really does satisfy ω/2 + ω/2 = ω',
  },
  {
    id: 'one-over-omega',
    label: '1/ω',
    cut: '{ 0 | 1, 1/2, 1/4, 1/8, … }',
    note: 'positive, yet smaller than every 1/2ⁿ: a genuine infinitesimal, and the reciprocal of ω',
  },
];

/** All surreal numbers born on days 0..maxDay, with their canonical cuts. */
function buildNodes(maxDay: number): SNode[] {
  const nodes: SNode[] = [{ value: 0, day: 0, cutL: null, cutR: null }];
  for (let d = 1; d <= maxDay; d++) {
    const sorted = [...nodes].sort((a, b) => a.value - b.value);
    const born: SNode[] = [];
    born.push({ value: sorted[0].value - 1, day: d, cutL: null, cutR: sorted[0].value });
    for (let i = 0; i < sorted.length - 1; i++) {
      born.push({
        value: (sorted[i].value + sorted[i + 1].value) / 2,
        day: d,
        cutL: sorted[i].value,
        cutR: sorted[i + 1].value,
      });
    }
    const last = sorted[sorted.length - 1];
    born.push({ value: last.value + 1, day: d, cutL: last.value, cutR: null });
    nodes.push(...born);
  }
  return nodes;
}

function fmt(v: number): string {
  if (Number.isInteger(v)) return String(v);
  let num = v;
  let den = 1;
  while (!Number.isInteger(num)) {
    num *= 2;
    den *= 2;
  }
  return `${num}/${den}`;
}

function fmtCut(n: SNode): string {
  const l = n.cutL === null ? ' ' : ` ${fmt(n.cutL)} `;
  const r = n.cutR === null ? ' ' : ` ${fmt(n.cutR)} `;
  return `{${l}|${r}}`;
}

/**
 * The birthday explorer: Conway's surreal numbers as a binary tree of cuts.
 * Scrub through finite days to watch integers and dyadic fractions being
 * born, then jump to day ω, where ω, ω−1, ω/2, and the infinitesimal 1/ω
 * arrive — the reals and the ordinals inside one number system.
 */
export function SurrealTree({ className = '' }: { className?: string }) {
  const [day, setDay] = useState(2);
  const [omegaMode, setOmegaMode] = useState(false);
  const [pinned, setPinned] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [omegaSel, setOmegaSel] = useState<string>('omega');

  const allNodes = useMemo(() => buildNodes(MAX_DAY), []);
  const visible = useMemo(
    () => allNodes.filter((n) => n.day <= day),
    [allNodes, day]
  );
  const byValue = useMemo(() => {
    const m = new Map<number, SNode>();
    for (const n of allNodes) m.set(n.value, n);
    return m;
  }, [allNodes]);

  const half = Math.max(1.5, day + 0.8);
  const sx = (v: number) => PAD + ((v + half) / (2 * half)) * (W - 2 * PAD);
  const sy = (d: number) => 34 + d * ((AXIS_Y - 74) / MAX_DAY);

  /** Tree parent: the later-born of the two cut neighbours. */
  const parentOf = (n: SNode): SNode | null => {
    if (n.day === 0) return null;
    const l = n.cutL !== null ? byValue.get(n.cutL) ?? null : null;
    const r = n.cutR !== null ? byValue.get(n.cutR) ?? null : null;
    if (l && r) return l.day >= r.day ? l : r;
    return l ?? r;
  };

  const shownValue = hovered ?? pinned;
  const shown =
    !omegaMode && shownValue !== null ? byValue.get(shownValue) ?? null : null;
  const omegaItem = OMEGA_ITEMS.find((o) => o.id === omegaSel) ?? OMEGA_ITEMS[0];

  const pickDay = (d: number) => {
    setOmegaMode(false);
    setDay(d);
    setPinned(null);
    setHovered(null);
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Day scrubber */}
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-sm text-foreground/80">Day:</span>
        {Array.from({ length: MAX_DAY + 1 }, (_, d) => (
          <ToggleButton
            pressed={!omegaMode && day === d}
            onPressedChange={() => pickDay(d)}
            size="default"
            key={d}
            className="font-mono"
          >
            {d}
          </ToggleButton>
        ))}
        <span className="w-px h-6 bg-gray-300 dark:bg-gray-600 mx-1" />
        <ToggleButton
          pressed={omegaMode}
          onPressedChange={() => setOmegaMode(true)}
          size="default"
          className="font-mono font-semibold"
        >
          Day ω
        </ToggleButton>
        {!omegaMode && (
          <span className="text-xs text-muted-foreground ml-auto">
            {visible.length} number{visible.length === 1 ? '' : 's'} born so far
          </span>
        )}
      </div>

      <div className="rounded-lg border border-border bg-gray-950 p-2 overflow-x-auto">
        {!omegaMode ? (
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="min-w-[680px] w-full h-auto"
            role="img"
            aria-label="Surreal number birthday tree"
          >
            {/* Axis */}
            <line x1={0} y1={AXIS_Y} x2={W} y2={AXIS_Y} stroke="#374151" strokeWidth={1.5} />
            {Array.from({ length: 2 * Math.ceil(half) + 1 }, (_, i) => {
              const v = i - Math.ceil(half);
              if (Math.abs(v) > half) return null;
              return (
                <g key={v}>
                  <line
                    x1={sx(v)}
                    y1={AXIS_Y - 4}
                    x2={sx(v)}
                    y2={AXIS_Y + 4}
                    stroke="#4b5563"
                  />
                  <text
                    x={sx(v)}
                    y={AXIS_Y + 18}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#6b7280"
                    fontFamily="ui-monospace, monospace"
                  >
                    {v}
                  </text>
                </g>
              );
            })}

            {/* Tree edges */}
            {visible.map((n) => {
              const p = parentOf(n);
              if (!p || p.day > day) return null;
              return (
                <line
                  key={`e${n.value}`}
                  x1={sx(p.value)}
                  y1={sy(p.day)}
                  x2={sx(n.value)}
                  y2={sy(n.day)}
                  stroke={n.day === day ? '#6d28d9' : '#312e5e'}
                  strokeWidth={1.2}
                />
              );
            })}

            {/* Drop line for the selected number */}
            {shown && (
              <g>
                <line
                  x1={sx(shown.value)}
                  y1={sy(shown.day)}
                  x2={sx(shown.value)}
                  y2={AXIS_Y}
                  stroke="#fbbf24"
                  strokeWidth={1}
                  strokeDasharray="3 4"
                />
                <circle cx={sx(shown.value)} cy={AXIS_Y} r={3.5} fill="#fbbf24" />
              </g>
            )}

            {/* Nodes */}
            {visible.map((n) => {
              const newborn = n.day === day;
              const isShown = shown?.value === n.value;
              const r = Math.max(3, 7 - n.day);
              return (
                <g
                  key={`n${n.value}`}
                  onMouseEnter={() => setHovered(n.value)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => setPinned(pinned === n.value ? null : n.value)}
                  style={{ cursor: 'pointer' }}
                >
                  <circle cx={sx(n.value)} cy={sy(n.day)} r={Math.max(r + 4, 8)} fill="transparent" />
                  <circle
                    cx={sx(n.value)}
                    cy={sy(n.day)}
                    r={isShown ? r + 1.5 : r}
                    fill={newborn ? '#c4b5fd' : '#6d28d9'}
                    stroke={isShown ? '#fbbf24' : newborn ? '#ede9fe' : 'none'}
                    strokeWidth={isShown ? 2 : 1}
                  />
                  {(n.day <= 2 || (newborn && day <= 3)) && (
                    <text
                      x={sx(n.value)}
                      y={sy(n.day) - r - 5}
                      textAnchor="middle"
                      fontSize="10"
                      fill={newborn ? '#ddd6fe' : '#8b83b8'}
                      fontFamily="ui-monospace, monospace"
                    >
                      {fmt(n.value)}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Day labels down the left */}
            {Array.from({ length: day + 1 }, (_, d) => (
              <text
                key={`d${d}`}
                x={6}
                y={sy(d) + 3}
                fontSize="9"
                fill="#4b5563"
                fontFamily="ui-monospace, monospace"
              >
                d{d}
              </text>
            ))}
          </svg>
        ) : (
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="min-w-[680px] w-full h-auto"
            role="img"
            aria-label="Day omega: infinite and infinitesimal surreal numbers"
          >
            {/* Main axis with a break */}
            <line x1={30} y1={110} x2={288} y2={110} stroke="#374151" strokeWidth={1.5} />
            <line x1={312} y1={110} x2={418} y2={110} stroke="#374151" strokeWidth={1.5} />
            <line x1={442} y1={110} x2={694} y2={110} stroke="#374151" strokeWidth={1.5} />
            {/* Break squiggles */}
            {[296, 428].map((x) => (
              <g key={x} stroke="#4b5563" strokeWidth={1.5}>
                <line x1={x - 3} y1={118} x2={x + 3} y2={102} />
                <line x1={x + 4} y1={118} x2={x + 10} y2={102} />
              </g>
            ))}

            {/* Finite ticks 0..4 then dots */}
            {[0, 1, 2, 3, 4].map((v) => (
              <g key={v}>
                <line x1={44 + v * 44} y1={106} x2={44 + v * 44} y2={114} stroke="#4b5563" />
                <text
                  x={44 + v * 44}
                  y={130}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#6b7280"
                  fontFamily="ui-monospace, monospace"
                >
                  {v}
                </text>
              </g>
            ))}
            <text x={252} y={114} fontSize="12" fill="#6b7280">
              ⋯
            </text>
            <text x={598} y={114} fontSize="12" fill="#6b7280" textAnchor="middle">
              ⋯
            </text>

            {/* The four stars of day omega on the main axis */}
            {[
              { id: 'omega-half', x: 365, label: 'ω/2' },
              { id: 'omega-minus-1', x: 566, label: 'ω−1' },
              { id: 'omega', x: 652, label: 'ω' },
            ].map((p) => (
              <g
                key={p.id}
                onClick={() => setOmegaSel(p.id)}
                style={{ cursor: 'pointer' }}
              >
                <circle cx={p.x} cy={110} r={14} fill="transparent" />
                <circle
                  cx={p.x}
                  cy={110}
                  r={6}
                  fill={omegaSel === p.id ? '#c4b5fd' : '#6d28d9'}
                  stroke={omegaSel === p.id ? '#fbbf24' : '#a78bfa'}
                  strokeWidth={omegaSel === p.id ? 2 : 1}
                />
                <text
                  x={p.x}
                  y={92}
                  textAnchor="middle"
                  fontSize="13"
                  fill={omegaSel === p.id ? '#ddd6fe' : '#8b83b8'}
                  fontFamily="ui-monospace, monospace"
                >
                  {p.label}
                </text>
              </g>
            ))}

            <text x={44} y={60} fontSize="11" fill="#6b7280">
              every natural number, then the leap:
            </text>

            {/* Magnifier lens from [0, ~1/2] down to the inset */}
            <line x1={44} y1={116} x2={70} y2={192} stroke="#4c1d95" strokeDasharray="3 4" />
            <line x1={68} y1={116} x2={430} y2={192} stroke="#4c1d95" strokeDasharray="3 4" />
            <rect
              x={60}
              y={192}
              width={380}
              height={110}
              rx={8}
              fill="#0b0920"
              stroke="#4c1d95"
            />
            <text x={76} y={214} fontSize="10" fill="#8b83b8">
              magnified: between 0 and every 1/2ⁿ
            </text>
            <line x1={76} y1={262} x2={424} y2={262} stroke="#374151" strokeWidth={1.5} />
            {[
              { x: 84, label: '0' },
              { x: 250, label: '1/16' },
              { x: 290, label: '1/8' },
              { x: 340, label: '1/4' },
              { x: 410, label: '1/2' },
            ].map((t) => (
              <g key={t.label}>
                <line x1={t.x} y1={258} x2={t.x} y2={266} stroke="#4b5563" />
                <text
                  x={t.x}
                  y={280}
                  textAnchor="middle"
                  fontSize="9"
                  fill="#6b7280"
                  fontFamily="ui-monospace, monospace"
                >
                  {t.label}
                </text>
              </g>
            ))}
            <text x={190} y={266} fontSize="11" fill="#6b7280">
              ⋯
            </text>
            {/* 1/omega, wedged between 0 and everything positive */}
            <g onClick={() => setOmegaSel('one-over-omega')} style={{ cursor: 'pointer' }}>
              <circle cx={116} cy={262} r={14} fill="transparent" />
              <circle
                cx={116}
                cy={262}
                r={6}
                fill={omegaSel === 'one-over-omega' ? '#c4b5fd' : '#6d28d9'}
                stroke={omegaSel === 'one-over-omega' ? '#fbbf24' : '#a78bfa'}
                strokeWidth={omegaSel === 'one-over-omega' ? 2 : 1}
              />
              <text
                x={116}
                y={244}
                textAnchor="middle"
                fontSize="12"
                fill={omegaSel === 'one-over-omega' ? '#ddd6fe' : '#8b83b8'}
                fontFamily="ui-monospace, monospace"
              >
                1/ω
              </text>
            </g>

            <text x={460} y={230} fontSize="11" fill="#8b83b8">
              after all the finite days,
            </text>
            <text x={460} y={246} fontSize="11" fill="#8b83b8">
              day ω births numbers past
            </text>
            <text x={460} y={262} fontSize="11" fill="#8b83b8">
              every integer — and inside
            </text>
            <text x={460} y={278} fontSize="11" fill="#8b83b8">
              every gap.
            </text>
          </svg>
        )}
      </div>

      {/* Cut readout */}
      <div className="rounded-md border border-border bg-muted/50 px-4 py-3 text-sm text-foreground/80">
        {!omegaMode ? (
          shown ? (
            <>
              <span className="font-mono text-module font-semibold">
                {fmt(shown.value)} = {fmtCut(shown)}
              </span>{' '}
              — born on day {shown.day}
              {shown.day === 0
                ? ': the empty cut, the very first number.'
                : ', the simplest number fitting strictly between its left and right options.'}
            </>
          ) : (
            <>
              Hover or click a number to see its defining cut {'{ L | R }'}. Every surreal number
              is nothing but a cut between two sets of earlier-born numbers — day 0 births 0 from
              the empty cut, and each new day fills every gap and extends both ends.
            </>
          )
        ) : (
          <>
            <span className="font-mono text-module font-semibold">
              {omegaItem.label} = {omegaItem.cut}
            </span>{' '}
            — {omegaItem.note}.
          </>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        One construction, one number system: the dyadic fractions arrive on finite days, every
        real number arrives by day ω, and the infinite ordinals keep going after that — the reals
        and the ordinals living side by side, with ω − 1 and 1/ω in the gaps between them.
      </p>
    </div>
  );
}
