'use client';

import React, { useRef, useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

const W = 720;
const H = 560;

const LADDER_TOP = 24;
const ROW_H = 68;

interface Rung {
  n: number;
  name: string;
}

/** Rendered top-to-bottom; the ladder starts at minus two at the bottom. */
const RUNGS: Rung[] = [
  { n: 2, name: '2-groupoid' },
  { n: 1, name: 'groupoid' },
  { n: 0, name: 'set' },
  { n: -1, name: 'proposition' },
  { n: -2, name: 'contractible' },
];

interface Chip {
  id: string;
  label: string;
  rung: number;
  why: string;
}

const CHIPS: Chip[] = [
  {
    id: 'unit',
    label: 'Unit',
    rung: -2,
    why: 'Unit is contractible: a single point, and every self-equality is refl. Rung minus two.',
  },
  {
    id: 'empty',
    label: 'Empty',
    rung: -1,
    why: 'Empty is a mere proposition: any two of its elements are equal (there are none to disagree), but it is not contractible. Rung minus one.',
  },
  {
    id: 'bool',
    label: 'Bool',
    rung: 0,
    why: 'Bool has two distinct points, so it is not a proposition — but every equality of booleans is a plain yes or no. Bool is a set.',
  },
  {
    id: 'nat',
    label: 'ℕ',
    rung: 0,
    why: 'Equality of naturals is decidable, so by Hedberg’s theorem the path structure collapses: ℕ is a set.',
  },
  {
    id: 'universe',
    label: 'Universe',
    rung: 1,
    why: 'Via univalence the swap equivalence gives a path Bool = Bool distinct from refl — two different proofs of one equality — so the universe is not a set. Its lowest possible home here is the groupoid rung (and with richer contents it keeps climbing).',
  },
  {
    id: 's1',
    label: 'S¹',
    rung: 1,
    why: 'The circle has a nontrivial loop, so it is not a set — but no structure above dimension one: a groupoid.',
  },
  {
    id: 's2',
    label: 'S²',
    rung: 2,
    why: 'The sphere has no interesting loops, but it carries nontrivial two-dimensional structure, so it is a 2-groupoid and nothing lower.',
  },
];

const CHIP_W = 96;
const CHIP_H = 32;

function rungRowIndex(n: number): number {
  return RUNGS.findIndex((r) => r.n === n);
}

function rowCenterY(row: number): number {
  return LADDER_TOP + row * ROW_H + ROW_H / 2;
}

function homePosition(chipIndex: number): { x: number; y: number } {
  const col = chipIndex % 4;
  const row = Math.floor(chipIndex / 4);
  return { x: 44 + col * 168, y: 428 + row * 56 };
}

/** Tiny pictogram for each rung, centered at (cx, cy). */
function Pictogram({ n, cx, cy }: { n: number; cx: number; cy: number }) {
  const dot = '#c4b5fd';
  const line = '#8b5cf6';
  switch (n) {
    case -2:
      // A single point up to wiggle
      return (
        <g>
          <circle cx={cx} cy={cy} r={8} fill={dot} opacity={0.15} />
          <circle cx={cx} cy={cy} r={4} fill={dot} />
        </g>
      );
    case -1:
      // Empty or a single dot: a pure truth value
      return (
        <g>
          <circle cx={cx} cy={cy} r={10} fill="none" stroke={line} strokeWidth={1.2} strokeDasharray="3 3" opacity={0.8} />
          <circle cx={cx} cy={cy} r={3.5} fill={dot} opacity={0.5} />
        </g>
      );
    case 0:
      // Scattered dots, equalities are yes/no
      return (
        <g fill={dot}>
          <circle cx={cx - 10} cy={cy - 6} r={3.5} />
          <circle cx={cx + 9} cy={cy - 3} r={3.5} />
          <circle cx={cx - 2} cy={cy + 8} r={3.5} />
        </g>
      );
    case 1:
      // A dot with a nontrivial loop
      return (
        <g>
          <circle cx={cx + 4} cy={cy} r={10} fill="none" stroke={line} strokeWidth={1.6} />
          <circle cx={cx - 6} cy={cy} r={4} fill={dot} />
        </g>
      );
    case 2:
      // A dot with a loop and a membrane
      return (
        <g>
          <circle cx={cx + 4} cy={cy} r={10} fill={line} fillOpacity={0.3} stroke={line} strokeWidth={1.6} />
          <circle cx={cx - 6} cy={cy} r={4} fill={dot} />
        </g>
      );
    default:
      return null;
  }
}

interface DragState {
  id: string;
  x: number;
  y: number;
}

/**
 * The n-type ladder as a drag-and-drop sorting game: rungs from minus two up
 * to two, cumulative bands showing that every rung contains the one below,
 * and a tray of famous types to file onto their lowest possible rung.
 */
export function TypeLadder({ className = '' }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [placed, setPlaced] = useState<Record<string, boolean>>({});
  const [drag, setDrag] = useState<DragState | null>(null);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const toSvg = (e: React.PointerEvent): { x: number; y: number } => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * W) / rect.width,
      y: ((e.clientY - rect.top) * H) / rect.height,
    };
  };

  const slotPosition = (chip: Chip): { x: number; y: number } => {
    const sameRung = CHIPS.filter((c) => placed[c.id] && c.rung === chip.rung);
    const slot = sameRung.findIndex((c) => c.id === chip.id);
    const row = rungRowIndex(chip.rung);
    return { x: 330 + Math.max(slot, 0) * 108, y: rowCenterY(row) - CHIP_H / 2 };
  };

  const chipPosition = (chip: Chip, index: number): { x: number; y: number } => {
    if (drag && drag.id === chip.id) return { x: drag.x - CHIP_W / 2, y: drag.y - CHIP_H / 2 };
    if (placed[chip.id]) return slotPosition(chip);
    return homePosition(index);
  };

  const handleDown = (chip: Chip) => (e: React.PointerEvent) => {
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const { x, y } = toSvg(e);
    setDrag({ id: chip.id, x, y });
    if (placed[chip.id]) setPlaced((p) => ({ ...p, [chip.id]: false }));
  };

  const handleMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const { x, y } = toSvg(e);
    setDrag((d) => (d ? { ...d, x, y } : d));
  };

  const handleUp = (chip: Chip) => () => {
    if (!drag) return;
    const y = drag.y;
    setDrag(null);
    const row = Math.floor((y - LADDER_TOP) / ROW_H);
    if (row < 0 || row >= RUNGS.length) {
      // Dropped back in the tray
      return;
    }
    const target = RUNGS[row];
    if (target.n === chip.rung) {
      setPlaced((p) => ({ ...p, [chip.id]: true }));
      setMessage({ text: chip.why, ok: true });
    } else {
      setMessage({
        text: `${chip.label} bounces off the ${target.name} rung. ${chip.why}`,
        ok: false,
      });
    }
  };

  const placedCount = CHIPS.filter((c) => placed[c.id]).length;
  const done = placedCount === CHIPS.length;

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Drag each type from the tray onto its <strong>lowest</strong> rung. Wrong rungs bounce.
        </p>
        <ActionButton
          onClick={() => {
            setPlaced({});
            setMessage(null);
          }}
        >
          Reset
        </ActionButton>
      </div>

      <div className="rounded-lg border border-border bg-gray-950 p-2 overflow-x-auto">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          width="100%"
          className="min-w-[640px] select-none"
          style={{ touchAction: 'none' }}
        >
          {/* Cumulative nesting: the band for rung n covers everything below it */}
          {RUNGS.map((r, row) => (
            <rect
              key={`band-${r.n}`}
              x={16}
              y={LADDER_TOP + row * ROW_H + 3}
              width={W - 32}
              height={(RUNGS.length - row) * ROW_H - 6}
              rx={10}
              fill="#8b5cf6"
              fillOpacity={0.05}
              stroke="#8b5cf6"
              strokeOpacity={0.22}
              strokeWidth={1}
            />
          ))}

          {/* Rung rows */}
          {RUNGS.map((r, row) => {
            const cy = rowCenterY(row);
            return (
              <g key={r.n}>
                <text x={34} y={cy + 4} fontSize={13} fill="#a78bfa" className="font-mono">
                  n = {r.n < 0 ? `−${-r.n}` : r.n}
                </text>
                <text x={112} y={cy + 4} fontSize={13} fill="#e5e7eb">
                  {r.name}
                </text>
                <Pictogram n={r.n} cx={262} cy={cy} />
                <line
                  x1={300}
                  y1={cy}
                  x2={318}
                  y2={cy}
                  stroke="#374151"
                  strokeWidth={1}
                  strokeDasharray="2 3"
                />
              </g>
            );
          })}

          {/* Tray */}
          <rect
            x={16}
            y={404}
            width={W - 32}
            height={H - 416}
            rx={10}
            fill="#111827"
            stroke="#374151"
            strokeWidth={1}
            strokeDasharray="4 4"
          />
          <text x={28} y={421} fontSize={11} fill="#6b7280">
            {done ? 'Ladder complete — every type filed on its lowest rung.' : 'the tray'}
          </text>

          {/* Chips */}
          {CHIPS.map((chip, i) => {
            const pos = chipPosition(chip, i);
            const dragging = drag?.id === chip.id;
            return (
              <g
                key={chip.id}
                style={{
                  transform: `translate(${pos.x}px, ${pos.y}px)`,
                  transition: dragging ? 'none' : 'transform 350ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                  cursor: 'grab',
                }}
                onPointerDown={handleDown(chip)}
                onPointerMove={handleMove}
                onPointerUp={handleUp(chip)}
              >
                <rect
                  width={CHIP_W}
                  height={CHIP_H}
                  rx={8}
                  fill={placed[chip.id] ? '#4c1d95' : '#1f2937'}
                  stroke={dragging ? '#c4b5fd' : placed[chip.id] ? '#8b5cf6' : '#4b5563'}
                  strokeWidth={1.5}
                />
                <text
                  x={CHIP_W / 2}
                  y={CHIP_H / 2 + 4}
                  textAnchor="middle"
                  fontSize={13}
                  fill={placed[chip.id] ? '#ddd6fe' : '#d1d5db'}
                  className="font-mono"
                  style={{ pointerEvents: 'none' }}
                >
                  {chip.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="bg-muted/50 rounded-md p-4 min-h-[72px]">
        {message ? (
          <p
            className={`text-sm ${
              message.ok
                ? 'text-module'
                : 'text-amber-700 dark:text-amber-300'
            }`}
          >
            {message.ok ? 'Snap. ' : ''}
            {message.text}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            The translucent bands show the ladder is cumulative: every rung contains the one below
            it. A set is also a groupoid; a proposition is also a set. Sort all seven types to see
            the whole hierarchy filled in.
          </p>
        )}
      </div>
    </div>
  );
}
