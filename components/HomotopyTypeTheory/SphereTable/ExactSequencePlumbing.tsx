'use client';

import React, { useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

/**
 * The long exact sequence of a fibration as plumbing, preset to the Hopf
 * fibration S¹ → S³ → S². A staircase of tanks πₖ(fiber) → πₖ(total) →
 * πₖ(base) → πₖ₋₁(fiber) → … for k = 3 down to 0. The user fills the knowns
 * step by step and watches exactness squeeze π₂(S²) = ℤ into existence and
 * clamp π₃(S²) ≅ π₃(S³). The propagation is scripted, not a general solver.
 */

type Role = 'fiber' | 'total' | 'base';
type Value = '0' | 'Z';

interface Tank {
  id: number;
  label: string;
  role: Role;
  row: number;
  col: number;
  value: Value;
  /** the step (1-based) at which this tank's value becomes known */
  fillStep: number;
}

const TANKS: Tank[] = [
  { id: 0, label: 'π₃(S¹)', role: 'fiber', row: 0, col: 0, value: '0', fillStep: 1 },
  { id: 1, label: 'π₃(S³)', role: 'total', row: 0, col: 1, value: 'Z', fillStep: 2 },
  { id: 2, label: 'π₃(S²)', role: 'base', row: 0, col: 2, value: 'Z', fillStep: 5 },
  { id: 3, label: 'π₂(S¹)', role: 'fiber', row: 1, col: 0, value: '0', fillStep: 1 },
  { id: 4, label: 'π₂(S³)', role: 'total', row: 1, col: 1, value: '0', fillStep: 2 },
  { id: 5, label: 'π₂(S²)', role: 'base', row: 1, col: 2, value: 'Z', fillStep: 4 },
  { id: 6, label: 'π₁(S¹)', role: 'fiber', row: 2, col: 0, value: 'Z', fillStep: 1 },
  { id: 7, label: 'π₁(S³)', role: 'total', row: 2, col: 1, value: '0', fillStep: 2 },
  { id: 8, label: 'π₁(S²)', role: 'base', row: 2, col: 2, value: '0', fillStep: 3 },
  { id: 9, label: 'π₀(S¹)', role: 'fiber', row: 2, col: 3, value: '0', fillStep: 1 },
];

const TOTAL_STEPS = 5;

const BUTTON_LABELS = [
  'Fill the knowns: the circle fiber',
  'Fill the knowns: the 3-sphere',
  'Apply exactness at π₁(S²)',
  'Squeeze π₂(S²) into existence',
  'Clamp π₃(S²) ≅ π₃(S³)',
];

const CAPTIONS = [
  'The circle pours in everything it knows: πₖ(S¹) = 0 for k ≥ 2 — its universal cover is a line, so higher loops all contract — and π₁(S¹) = ℤ, the winding number. π₀(S¹) = 0 because the circle is connected.',
  'The 3-sphere fills its column from the table: below the diagonal everything vanishes (π₁ = π₂ = 0), and on the diagonal π₃(S³) = ℤ, counted by degree.',
  'Exactness at π₁(S²): the pipe 0 → π₁(S²) → 0 has zero tanks on both sides. Nothing flows in and everything must drain into nothing — so π₁(S²) = 0.',
  'Exactness along 0 → π₂(S²) → π₁(S¹) → 0: the zero on the left makes the middle map injective, and the zero on the right makes it surjective. The circle’s ℤ is caught, whole, at π₂(S²) = ℤ.',
  'Exactness along 0 → π₃(S³) → π₃(S²) → 0: zeros on both sides force the middle map to be an isomorphism. So π₃(S²) ≅ π₃(S³) = ℤ.',
];

/** tanks highlighted after applying step s (1-based) */
const HIGHLIGHTS: Record<number, number[]> = {
  3: [7, 8, 9],
  4: [4, 5, 6, 7],
  5: [0, 1, 2, 3],
};

const TW = 88; // tank width
const TH = 72; // tank height
const COL_X = [52, 200, 348, 496];
const ROW_Y = [36, 158, 280];
const WIDTH = 620;
const HEIGHT = 400;

const ROLE_COLOR: Record<Role, string> = {
  fiber: '#67e8f9',
  total: '#c4b5fd',
  base: '#fda4af',
};

const VALUE_STYLE: Record<Value, { label: string; level: number; fill: string; text: string }> = {
  '0': { label: '0', level: 0.14, fill: '#475569', text: '#cbd5e1' },
  Z: { label: 'ℤ', level: 0.78, fill: '#7c3aed', text: '#f5f3ff' },
};

function TankShape({ tank, step, highlighted }: { tank: Tank; step: number; highlighted: boolean }) {
  const x = COL_X[tank.col];
  const y = ROW_Y[tank.row];
  const known = step >= tank.fillStep;
  const style = VALUE_STYLE[tank.value];
  const liquidH = (TH - 8) * style.level;
  return (
    <g>
      <text
        x={x + TW / 2}
        y={y - 8}
        textAnchor="middle"
        fontSize="13"
        fontFamily="monospace"
        fill={ROLE_COLOR[tank.role]}
      >
        {tank.label}
      </text>
      <rect
        x={x}
        y={y}
        width={TW}
        height={TH}
        rx={8}
        fill="#12162a"
        stroke={highlighted ? '#fbbf24' : known ? '#3f4665' : '#b45309'}
        strokeWidth={highlighted ? 2.5 : 1.5}
        strokeDasharray={known ? undefined : '5 4'}
      />
      {/* liquid — scaleY animates the pour */}
      <rect
        x={x + 4}
        y={y + TH - 4 - liquidH}
        width={TW - 8}
        height={liquidH}
        rx={4}
        fill={style.fill}
        style={{
          transformBox: 'fill-box',
          transformOrigin: 'bottom',
          transform: known ? 'scaleY(1)' : 'scaleY(0)',
          transition: 'transform 700ms ease-out',
        }}
      />
      <text
        x={x + TW / 2}
        y={y + TH / 2 + 6}
        textAnchor="middle"
        fontSize="17"
        fontFamily="monospace"
        fill={known ? style.text : '#f59e0b'}
        style={{ pointerEvents: 'none' }}
      >
        {known ? style.label : '?'}
      </text>
    </g>
  );
}

function RowArrow({
  fromCol,
  row,
  highlighted,
}: {
  fromCol: number;
  row: number;
  highlighted: boolean;
}) {
  const x1 = COL_X[fromCol] + TW + 4;
  const x2 = COL_X[fromCol + 1] - 8;
  const y = ROW_Y[row] + TH / 2;
  return (
    <line
      x1={x1}
      y1={y}
      x2={x2}
      y2={y}
      stroke={highlighted ? '#fbbf24' : '#3f4665'}
      strokeWidth={highlighted ? 2.5 : 1.5}
      markerEnd={highlighted ? 'url(#les-arrow-hi)' : 'url(#les-arrow)'}
    />
  );
}

function BoundaryElbow({ fromRow, highlighted }: { fromRow: number; highlighted: boolean }) {
  const fromX = COL_X[2] + TW + 4;
  const fromY = ROW_Y[fromRow] + TH / 2;
  const midY = (ROW_Y[fromRow] + TH + ROW_Y[fromRow + 1]) / 2 - 4;
  const toX = COL_X[0] - 8;
  const toY = ROW_Y[fromRow + 1] + TH / 2;
  const d = `M ${fromX} ${fromY} H 592 V ${midY} H 26 V ${toY} H ${toX}`;
  return (
    <g>
      <path
        d={d}
        fill="none"
        stroke={highlighted ? '#fbbf24' : '#3f4665'}
        strokeWidth={highlighted ? 2.5 : 1.5}
        strokeLinejoin="round"
        markerEnd={highlighted ? 'url(#les-arrow-hi)' : 'url(#les-arrow)'}
      />
      <text x={309} y={midY - 6} textAnchor="middle" fontSize="12" fontFamily="monospace" fill="#818cf8">
        ∂ — the connecting map, down one dimension
      </text>
    </g>
  );
}

export function ExactSequencePlumbing({ className = '' }: { className?: string }) {
  const [step, setStep] = useState(0);

  const done = step >= TOTAL_STEPS;
  const highlight = new Set(HIGHLIGHTS[step] ?? []);
  const highlightArrow = (ids: number[]) => ids.every((id) => highlight.has(id));

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        <ActionButton
          primary
          size="default"
          onClick={() => setStep((s) => (s >= TOTAL_STEPS ? 0 : s + 1))}
        >
          {done ? 'Reset' : BUTTON_LABELS[step]}
        </ActionButton>
        {step > 0 && !done && (
          <ActionButton onClick={() => setStep(0)} size="default">
            Reset
          </ActionButton>
        )}
        <span className="text-xs text-muted-foreground">
          Step {step} of {TOTAL_STEPS}
        </span>
      </div>

      <div className="rounded-lg border border-border overflow-hidden bg-[#0a0a1a] p-3">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="w-full h-auto"
          role="img"
          aria-label="Long exact sequence of the Hopf fibration drawn as a staircase of tanks"
        >
          <defs>
            <marker id="les-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#3f4665" />
            </marker>
            <marker id="les-arrow-hi" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#fbbf24" />
            </marker>
          </defs>

          {/* Arrows within rows */}
          <RowArrow fromCol={0} row={0} highlighted={highlightArrow([0, 1])} />
          <RowArrow fromCol={1} row={0} highlighted={highlightArrow([1, 2])} />
          <RowArrow fromCol={0} row={1} highlighted={highlightArrow([3, 4])} />
          <RowArrow fromCol={1} row={1} highlighted={highlightArrow([4, 5])} />
          <RowArrow fromCol={0} row={2} highlighted={highlightArrow([6, 7])} />
          <RowArrow fromCol={1} row={2} highlighted={highlightArrow([7, 8])} />
          <RowArrow fromCol={2} row={2} highlighted={highlightArrow([8, 9])} />

          {/* Boundary maps wrapping to the next row */}
          <BoundaryElbow fromRow={0} highlighted={highlightArrow([2, 3])} />
          <BoundaryElbow fromRow={1} highlighted={highlightArrow([5, 6])} />

          {/* Tanks */}
          {TANKS.map((t) => (
            <TankShape key={t.id} tank={t} step={step} highlighted={highlight.has(t.id)} />
          ))}

          <text x={COL_X[0]} y={HEIGHT - 12} fontSize="11" fill="#64748b">
            Exactness: at every tank, what flows in (the image) is exactly what the next pipe drains (the kernel).
          </text>
        </svg>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-full" style={{ background: ROLE_COLOR.fiber }} />
          fiber S¹
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-full" style={{ background: ROLE_COLOR.total }} />
          total space S³
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-full" style={{ background: ROLE_COLOR.base }} />
          base S²
        </span>
      </div>

      {/* Step caption */}
      <div className="min-h-[3rem]">
        {step > 0 && (
          <p className="text-sm text-foreground/80">
            <strong className="text-module">Step {step}.</strong>{' '}
            {CAPTIONS[step - 1]}
          </p>
        )}
        {step === 0 && (
          <p className="text-sm text-muted-foreground">
            Ten tanks, one sequence: πₖ(fiber) → πₖ(total) → πₖ(base) → πₖ₋₁(fiber) → … for the
            Hopf fibration S¹ → S³ → S². Fill the knowns and let exactness do the rest.
          </p>
        )}
      </div>

      {/* End banner */}
      {done && (
        <div className="rounded-md p-4 border bg-primary/10 border-violet-200 dark:border-violet-900">
          <div className="text-sm font-semibold text-module mb-1">
            π₃(S²) = ℤ
          </div>
          <p className="text-sm text-foreground/80">
            A 2-sphere holds three-dimensional loops — infinitely many essentially different ones,
            generated by the Hopf map. The plumbing needed nothing but π₁(S¹) = ℤ, the vanishing
            below the diagonal, and exactness.
          </p>
        </div>
      )}
    </div>
  );
}
