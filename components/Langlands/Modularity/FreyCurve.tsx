'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { gcd } from '@/lib/langlands/arith';
import { fermatRatioLowerBound, freyCubic, freyData, genusTerms, isFreyPair } from '@/lib/langlands/modularity';
import { FONT, INK, label, pointerPos, useCanvas } from '../shared/canvas';
import { factorString, formatCount, formatFixed, primePower } from './format';

/**
 * Panel 1: the Frey curve y² = x(x − A)(x + B) of a sum A + B = C, with its
 * discriminant, the odd part of its conductor, and the ratio of their
 * logarithms. Panel 2: the dimension of the space of weight 2 cusp forms of
 * each level, which is zero at level 2, where Ribet's theorem would send the
 * curve of a Fermat solution.
 */

const GRAPH_HEIGHT = 250;
const CHART_HEIGHT = 210;
const MAX_VALUE = 30000000;
const MAX_LEVEL = 60;
const GAUGE_MAX = 28;

const PRESETS: Array<{ id: string; A: number; B: number; label: string }> = [
  { id: 'a', A: 1, B: 8, label: '1 + 8 = 9' },
  { id: 'b', A: 5, B: 27, label: '5 + 27 = 32' },
  { id: 'c', A: 1, B: 80, label: '1 + 80 = 81' },
  { id: 'd', A: 3, B: 125, label: '3 + 125 = 128' },
  { id: 'e', A: 1, B: 2400, label: '1 + 2400 = 2401' },
  { id: 'f', A: 2, B: 3 ** 10 * 109, label: '2 + 3¹⁰·109 = 23⁵' },
];

const EXPONENTS = [5, 7, 11, 13] as const;

function clamp(v: number): number {
  if (!Number.isFinite(v)) return 1;
  return Math.max(1, Math.min(MAX_VALUE, Math.floor(v)));
}

/** The next value in the given direction that is coprime to `other`. */
function stepCoprime(value: number, other: number, direction: 1 | -1): number {
  for (let v = value + direction; v >= 1 && v <= MAX_VALUE; v += direction) if (gcd(v, other) === 1) return v;
  return value;
}

function NumberField({
  name,
  value,
  other,
  onChange,
}: {
  name: string;
  value: number;
  other: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="font-mono text-sm text-muted-foreground">{name} =</span>
      <ActionButton onClick={() => onChange(stepCoprime(value, other, -1))} aria-label={`Decrease ${name}`} disabled={value <= 1}>
        −
      </ActionButton>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={MAX_VALUE}
        value={value}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
        aria-label={name}
        className="h-8 w-28 rounded-md border bg-background px-2 font-mono text-sm text-foreground"
      />
      <ActionButton onClick={() => onChange(stepCoprime(value, other, 1))} aria-label={`Increase ${name}`}>
        +
      </ActionButton>
    </div>
  );
}

export function FreyCurve() {
  const [A, setA] = useState(5);
  const [B, setB] = useState(27);
  const [fermat, setFermat] = useState(false);
  const [n, setN] = useState<number>(5);
  const [level, setLevel] = useState(2);

  const valid = isFreyPair(A, B) && A + B <= 2 * MAX_VALUE;
  const data = useMemo(() => (valid ? freyData(A, B) : null), [A, B, valid]);
  const levels = useMemo(() => Array.from({ length: MAX_LEVEL }, (_, i) => genusTerms(i + 1)), []);
  const maxGenus = useMemo(() => Math.max(...levels.map((t) => t.genus)), [levels]);
  const chosen = levels[level - 1];
  const preset = PRESETS.find((q) => q.A === A && q.B === B);
  const ratio = data?.oddSzpiroRatio ?? null;
  const bound = fermatRatioLowerBound(n);

  const graphRef = useCanvas(
    (ctx, width, height) => {
      const C = A + B;
      const xMin = -B - 0.18 * C;
      const xMax = A + 0.45 * C;
      const samples = 400;
      let yMax = 0;
      for (let i = 0; i <= samples; i++) {
        const x = xMin + ((xMax - xMin) * i) / samples;
        const v = freyCubic(A, B, x);
        if (v > 0) yMax = Math.max(yMax, Math.sqrt(v));
      }
      yMax = yMax * 1.08 || 1;
      const padX = 14;
      const top = 14;
      const bottom = height - 30;
      const mid = (top + bottom) / 2;
      const px = (x: number) => padX + ((x - xMin) / (xMax - xMin)) * (width - 2 * padX);
      const py = (y: number) => mid - (y / yMax) * ((bottom - top) / 2);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, mid);
      ctx.lineTo(width - padX, mid);
      ctx.stroke();

      const colour = fermat ? INK.open : INK.galois;
      ctx.strokeStyle = colour;
      ctx.lineWidth = 2;
      ctx.setLineDash(fermat ? [6, 5] : []);
      // The closed oval over [−B, 0], then the open branch from A, each traced out and back.
      const oval: Array<[number, number]> = [];
      for (let i = 0; i <= samples; i++) {
        // cosine spacing keeps the vertical tangents at the roots smooth
        const x = -B * (0.5 + 0.5 * Math.cos((Math.PI * i) / samples));
        oval.push([x, Math.sqrt(Math.max(0, freyCubic(A, B, x)))]);
      }
      ctx.beginPath();
      oval.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(px(x), py(y)) : ctx.lineTo(px(x), py(y))));
      for (let i = oval.length - 1; i >= 0; i--) ctx.lineTo(px(oval[i][0]), py(-oval[i][1]));
      ctx.closePath();
      ctx.stroke();
      // open branch: from the far right down to A and back
      ctx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const x = A + (xMax - A) * (1 - t) * (1 - t);
        const y = Math.sqrt(Math.max(0, freyCubic(A, B, x)));
        if (i === 0) ctx.moveTo(px(x), py(y));
        else ctx.lineTo(px(x), py(y));
      }
      for (let i = samples; i >= 0; i--) {
        const t = i / samples;
        const x = A + (xMax - A) * (1 - t) * (1 - t);
        ctx.lineTo(px(x), py(-Math.sqrt(Math.max(0, freyCubic(A, B, x)))));
      }
      ctx.stroke();
      ctx.setLineDash([]);

      const roots: Array<[number, string]> = fermat
        ? [
            [-B, '−bⁿ'],
            [0, '0'],
            [A, 'aⁿ'],
          ]
        : [
            [-B, `−${formatCount(B)}`],
            [0, '0'],
            [A, formatCount(A)],
          ];
      let lastLabel = -Infinity;
      roots.forEach(([x, text]) => {
        const cx = px(x);
        ctx.fillStyle = INK.background;
        ctx.strokeStyle = fermat ? INK.open : INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, mid, 4, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
        // stagger labels when two roots sit almost on top of each other
        const low = cx - lastLabel < 34;
        label(ctx, text, cx, mid + (low ? 30 : 15), INK.text, 'center');
        if (!low) lastLabel = cx;
      });
      label(
        ctx,
        fermat ? 'hypothetical: y² = x(x − aⁿ)(x + bⁿ)' : `y² = x(x − ${formatCount(A)})(x + ${formatCount(B)})`,
        padX,
        height - 10,
        fermat ? INK.open : INK.galois,
        'left',
        FONT,
      );
    },
    [A, B, fermat],
  );

  const chartLayout = (width: number, height: number) => {
    const left = 30;
    const right = 8;
    const top = 26;
    const bottom = 24;
    const slot = (width - left - right) / MAX_LEVEL;
    return { left, right, top, bottom, slot, base: height - bottom, unit: (height - top - bottom) / maxGenus };
  };

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const g = chartLayout(width, height);
      ctx.font = FONT;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'right';
      for (let v = 0; v <= maxGenus; v++) {
        const y = g.base - v * g.unit;
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(g.left, y);
        ctx.lineTo(width - g.right, y);
        ctx.stroke();
        if (v % 2 === 0 || maxGenus <= 5) {
          ctx.fillStyle = INK.dim;
          ctx.fillText(String(v), g.left - 6, y);
        }
      }
      // level 2: an empty column
      ctx.fillStyle = INK.badSoft;
      ctx.fillRect(g.left + g.slot, g.top - 6, g.slot, g.base - g.top + 6);
      for (const t of levels) {
        const x = g.left + (t.level - 1) * g.slot;
        const w = Math.max(1.5, g.slot - 1.5);
        if (t.genus === 0) {
          ctx.fillStyle = t.level === 2 ? INK.bad : INK.muted;
          ctx.fillRect(x + (g.slot - w) / 2, g.base - 1.5, w, 3);
        } else {
          ctx.fillStyle = t.level === 11 ? INK.automorphic : 'rgba(56, 189, 248, 0.42)';
          ctx.fillRect(x + (g.slot - w) / 2, g.base - t.genus * g.unit, w, t.genus * g.unit);
        }
        if (t.level === level) {
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2;
          const h = Math.max(8, t.genus * g.unit);
          ctx.strokeRect(x - 0.5, g.base - h - 1, g.slot + 1, h + 3);
          ctx.lineWidth = 1;
        }
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = INK.dim;
      for (const tick of [1, 10, 20, 30, 40, 50, 60]) ctx.fillText(String(tick), g.left + (tick - 0.5) * g.slot, g.base + 6);
      label(ctx, 'N = 2: no forms at all', g.left + 2.4 * g.slot, g.top - 14, INK.bad, 'left');
      const x11 = g.left + 10.5 * g.slot;
      label(ctx, 'N = 11', x11 + 6, g.base - 1.6 * g.unit, INK.automorphic, 'left');
    },
    [levels, level, maxGenus],
  );

  const pickLevel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x] = pointerPos(e);
    const g = chartLayout(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    setLevel(Math.max(1, Math.min(MAX_LEVEL, Math.floor((x - g.left) / g.slot) + 1)));
  };

  const gaugePercent = (v: number) => `${Math.max(0, Math.min(100, (100 * v) / GAUGE_MAX))}%`;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 gap-3 p-3 sm:p-4 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: fermat ? INK.open : INK.galois }}>
            {fermat ? 'The Frey curve of a Fermat solution' : 'The Frey curve of A + B = C'}
          </div>
          <canvas
            ref={graphRef}
            className="mt-2 block w-full"
            style={{ height: GRAPH_HEIGHT }}
            aria-label={
              fermat
                ? 'A dashed sketch of the hypothetical curve y squared equals x times x minus a to the n times x plus b to the n.'
                : `The real points of y squared equals x times (x minus ${A}) times (x plus ${B}): an oval between minus ${B} and 0, and a branch starting at ${A}.`
            }
          />
        </div>

        <div className="min-w-0 space-y-2 rounded-lg border p-3 text-sm" style={{ borderColor: INK.galoisSoft }}>
          {fermat ? (
            <>
              <div className="font-mono">
                a<sup>{n}</sup> + b<sup>{n}</sup> = c<sup>{n}</sup>
                <span style={{ color: INK.dim }}> (supposed)</span>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider" style={{ color: INK.dim }}>
                  Discriminant
                </div>
                <div className="font-mono" style={{ color: INK.galois }}>
                  Δ = 16 (abc)<sup>{2 * n}</sup>
                </div>
                <div className="text-xs" style={{ color: INK.dim }}>
                  apart from the 16, a perfect {2 * n}th power
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider" style={{ color: INK.dim }}>
                  Odd part of the conductor
                </div>
                <div className="font-mono" style={{ color: INK.galois }}>
                  each odd prime dividing abc, once
                </div>
                <div className="text-xs" style={{ color: INK.dim }}>
                  at most abc itself, however large n is
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider" style={{ color: INK.dim }}>
                  Every odd prime p dividing abc
                </div>
                <div className="font-mono text-xs">
                  exponent in Δ is a multiple of {2 * n}, so {n} divides it:{' '}
                  <span style={{ color: INK.match }}>Ribet removes p</span>
                </div>
              </div>
            </>
          ) : data ? (
            <>
              <div className="overflow-x-auto whitespace-nowrap font-mono">
                {factorString(data.factorsA)} + {factorString(data.factorsB)} = {factorString(data.factorsC)}
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider" style={{ color: INK.dim }}>
                  Discriminant Δ = 16 (ABC)²
                </div>
                <div className="overflow-x-auto whitespace-nowrap font-mono" style={{ color: INK.galois }}>
                  {factorString(data.discriminantFactors)}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider" style={{ color: INK.dim }}>
                  Odd part of the conductor
                </div>
                <div className="overflow-x-auto whitespace-nowrap font-mono" style={{ color: INK.galois }}>
                  {data.oddPrimes.length === 0
                    ? '1 (no odd prime divides ABC)'
                    : `${data.oddPrimes.map((q) => q.p).join(' · ')}${data.oddPrimes.length > 1 ? ` = ${formatCount(data.oddConductor)}` : ''}`}
                </div>
              </div>
              {data.oddPrimes.length > 0 && (
                <div>
                  <div className="text-[11px] uppercase tracking-wider" style={{ color: INK.dim }}>
                    Odd primes: power in Δ, shape modulo p, and whether {n} divides the power
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {data.oddPrimes.map((q) => {
                      const removable = q.exponent % n === 0;
                      return (
                        <span
                          key={q.p}
                          className="rounded border px-1.5 py-0.5 font-mono text-xs"
                          style={{ borderColor: removable ? INK.match : INK.galoisSoft, color: removable ? INK.match : INK.text }}
                        >
                          {primePower(q.p, q.exponent)}: {q.multiplicative ? 'node' : 'not a node'}, {removable ? `${n} divides ${q.exponent}` : `${n} does not divide ${q.exponent}`}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div style={{ color: INK.bad }}>
              {A} and {B} share the factor {gcd(A, B)}. Divide it out: the construction needs A and B with no common
              factor.
            </div>
          )}
        </div>

        {/* the gauge */}
        <div className="min-w-0 md:col-span-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-xs" style={{ color: INK.dim }}>
            <span>
              Ratio: log (odd part of Δ) ÷ log (odd part of the conductor)
            </span>
            <span className="font-mono text-sm font-bold" style={{ color: fermat ? INK.bad : INK.galois }}>
              {fermat ? `at least ${bound}` : ratio === null ? 'not defined' : formatFixed(ratio, 2)}
            </span>
          </div>
          <div className="relative mt-1.5 h-5 overflow-hidden rounded" style={{ background: 'rgba(148, 163, 184, 0.12)' }}>
            {fermat ? (
              <>
                <div className="absolute inset-y-0 left-0" style={{ width: gaugePercent(bound), background: INK.bad }} />
                <div
                  className="absolute inset-y-0"
                  style={{
                    left: gaugePercent(bound),
                    right: 0,
                    background: `repeating-linear-gradient(135deg, ${INK.badSoft} 0 6px, transparent 6px 12px)`,
                  }}
                />
              </>
            ) : (
              ratio !== null && <div className="absolute inset-y-0 left-0" style={{ width: gaugePercent(ratio), background: INK.galois }} />
            )}
          </div>
          <div className="relative mt-0.5 h-4 font-mono text-[10px]" style={{ color: INK.muted }}>
            {[0, 4, 8, 12, 16, 20, 24, 28].map((v) => (
              <span key={v} className="absolute -translate-x-1/2" style={{ left: gaugePercent(v) }}>
                {v === 0 || v === GAUGE_MAX ? '' : v}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* panel 2 */}
      <div className="border-t p-3 sm:p-4" style={{ background: INK.background, color: INK.text }}>
        <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: INK.automorphic }}>
          How many weight 2 cusp forms of level N are there?
        </div>
        <canvas
          ref={chartRef}
          className="mt-2 block w-full cursor-pointer touch-pan-y"
          style={{ height: CHART_HEIGHT }}
          onPointerDown={pickLevel}
          onPointerMove={pickLevel}
          aria-label={`Bar chart of the dimension of the space of weight 2 cusp forms of level N for N from 1 to ${MAX_LEVEL}. Level ${level} is selected, with dimension ${chosen.genus}.`}
        />
        <div className="mt-2 overflow-x-auto whitespace-nowrap font-mono text-xs" aria-live="polite">
          <span style={{ color: INK.accent }}>N = {chosen.level}</span>: μ = {chosen.mu}, ν₂ = {chosen.nu2}, ν₃ = {chosen.nu3},
          ν<sub>∞</sub> = {chosen.nuInf}, so dimension = 1 + {chosen.mu}/12 − {chosen.nu2}/4 − {chosen.nu3}/3 − {chosen.nuInf}/2 ={' '}
          <span style={{ color: chosen.genus === 0 ? INK.bad : INK.automorphic, fontWeight: 700 }}>{chosen.genus}</span>
        </div>
      </div>

      <DemoControls>
        <OptionGroup
          aria-label="Example sums"
          value={preset?.id ?? ''}
          onValueChange={(id) => {
            const next = PRESETS.find((q) => q.id === id);
            if (!next) return;
            setFermat(false);
            setA(next.A);
            setB(next.B);
          }}
          options={PRESETS.map((q) => ({ value: q.id, label: q.label }))}
        />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <NumberField
            name="A"
            value={A}
            other={B}
            onChange={(v) => {
              setFermat(false);
              setA(v);
            }}
          />
          <NumberField
            name="B"
            value={B}
            other={A}
            onChange={(v) => {
              setFermat(false);
              setB(v);
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton pressed={fermat} onPressedChange={setFermat} tone="rose">
            Fermat: suppose aⁿ + bⁿ = cⁿ
          </ToggleButton>
          <span className="text-xs text-muted-foreground">with n =</span>
          <OptionGroup
            aria-label="The prime exponent n"
            value={n}
            onValueChange={setN}
            options={EXPONENTS.map((v) => ({ value: v, label: String(v) }))}
          />
          <ActionButton onClick={() => setLevel(2)}>Show level 2</ActionButton>
          <ActionButton onClick={() => setLevel(11)}>Show level 11</ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={fermat ? `16 (abc)^${2 * n}` : data ? `≈ 10^${formatFixed(data.logDiscriminant / Math.LN10, 1)}` : '—'}
            label="size of the discriminant Δ"
            tone="amber"
          />
          <DemoStat
            value={fermat ? '≤ abc' : data ? formatCount(data.oddConductor) : '—'}
            label="odd part of the conductor: each odd prime once"
            tone="amber"
          />
          <DemoStat
            value={fermat ? `≥ ${bound}` : ratio === null ? '—' : formatFixed(ratio, 2)}
            label="ratio of the two logarithms"
            alarming={fermat}
            tone="amber"
          />
          <DemoStat value={String(chosen.genus)} label={`weight 2 cusp forms of level ${chosen.level} (dimension)`} tone="cyan" alarming={chosen.genus === 0} />
        </div>

        {fermat ? (
          <DemoCallout tone="rose">
            A solution of a<sup>{n}</sup> + b<sup>{n}</sup> = c<sup>{n}</sup> would give a curve whose discriminant is a{' '}
            {2 * n}th power while its conductor contains each prime only once. Modularity gives that curve a weight 2
            form; Ribet’s theorem then removes every odd prime from the level, leaving level 2. The chart shows what
            is there: nothing. No form, so no curve, so no solution.
          </DemoCallout>
        ) : data ? (
          <DemoCallout tone="amber">
            {formatCount(A)} + {formatCount(B)} = {formatCount(data.C)}: the discriminant has {String(data.discriminant).length}{' '}
            digits, but each odd prime enters the conductor only once
            {data.oddPrimes.length > 0 ? `, giving ${formatCount(data.oddConductor)}` : ''}.
            {ratio !== null && ` The ratio is ${formatFixed(ratio, 2)}.`} High powers in A, B and C push the ratio up;
            a Fermat solution would push it past {bound}. Press the Fermat switch to see.
          </DemoCallout>
        ) : (
          <DemoCallout tone="rose">Choose A and B with no common factor.</DemoCallout>
        )}
        <DemoNote>
          Amber is the curve and its arithmetic; sky is the supply of modular forms. A chip turns emerald when the
          power of that prime in Δ is a multiple of n, the condition under which Ribet’s theorem can remove the prime
          from the level. The prime 2 is left out of the conductor and of the ratio: its contribution depends on how A
          and B sit modulo powers of 2. Drag across the chart to read the formula for any level.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
