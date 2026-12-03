'use client';

import React, { useMemo, useState } from 'react';
import {
  RAMSEY_VALUES,
  ERDOS_SZEKERES_BASE,
  ERDOS_LOWER_BASE,
} from '@/lib/ramsey/constants';
import { edgeCount } from '@/lib/ramsey/colouring';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * The distance between "this number exists" and "this number is 43".
 *
 * Ramsey's theorem is a pure existence statement. It tells you the search
 * terminates; it does not tell you where. Everything here is computed in log10,
 * because the quantity that measures the cost of settling the question by brute
 * force passes the number of atoms in the universe at k = 5.
 */

const MIN_K = 3;
const MAX_K = 20;

const LOG10_2 = Math.log10(2);
const LOG10_LOWER = Math.log10(ERDOS_LOWER_BASE);
const LOG10_UPPER = Math.log10(ERDOS_SZEKERES_BASE);

/** Atoms in the observable universe, as an exponent. */
const ATOMS_LOG10 = 80;
/** Every computer on Earth, running since the Big Bang: a generous 10^38 steps. */
const COMPUTE_LOG10 = 38;

function Magnitude({ log10 }: { log10: number }) {
  if (!Number.isFinite(log10)) return <>∞</>;
  if (log10 < 6) return <><MathText>{Math.round(10 ** log10).toLocaleString()}</MathText></>;
  if (log10 < 1e5) {
    const exponent = Math.floor(log10);
    const mantissa = 10 ** (log10 - exponent);
    return (
      <>
        <MathText>{mantissa.toFixed(2)}</MathText> × 10<sup>{exponent}</sup>
      </>
    );
  }
  // The exponent is itself too large to write out, so nest one more level.
  const outer = Math.log10(log10);
  const exponent = Math.floor(outer);
  const mantissa = 10 ** (outer - exponent);
  return (
    <>
      10<sup>
        <MathText>{mantissa.toFixed(2)}</MathText> × 10<sup>{exponent}</sup>
      </sup>
    </>
  );
}

const AXIS_TICKS = [0, 2, 4, 6, 8, 10, 12];
const AXIS_MAX = MAX_K * LOG10_UPPER;

function percent(log10: number): number {
  return Math.max(0, Math.min(100, (log10 / AXIS_MAX) * 100));
}

export function ExistenceVersusValue() {
  const [k, setK] = useState(5);
  const [priceAt, setPriceAt] = useState<'known' | 'upper'>('known');

  const record = useMemo(
    () => RAMSEY_VALUES.find((r) => r.s === k && r.t === k) ?? null,
    [k],
  );

  const lowerLog = k * LOG10_LOWER;
  const upperLog = k * LOG10_UPPER;

  // The size we would have to search. Below the Ramsey number a witness might
  // still exist, so the honest brute-force target is the best known lower bound.
  const searchN = priceAt === 'known' && record ? record.lower - 1 : Math.round(10 ** lowerLog);
  const edges = searchN < 100000 ? edgeCount(searchN) : (searchN * (searchN - 1)) / 2;
  const colouringsLog = edges * LOG10_2;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="flex items-center gap-3">
        <label className="text-xs text-muted-foreground shrink-0">Clique size k</label>
        <RangeInput
          min={MIN_K}
          max={MAX_K}
          value={k}
          onChange={(e) => setK(parseInt(e.target.value, 10))}
          className="flex-1"
          aria-label="Clique size k"
        />
        <span className="text-xs font-mono text-muted-foreground w-8 text-right">
          {k}
        </span>
      </div>

      <div className="space-y-2.5">
        <Row label="Ramsey guarantees a finite value">
          <div className="absolute inset-y-0 left-0 right-0 rounded bg-gray-100 dark:bg-gray-700/60" />
          <span className="absolute inset-0 flex items-center justify-center text-[10px] text-muted-foreground">
            somewhere in here
          </span>
        </Row>

        <Row label="Provable band: 2^(k/2) up to 4ᵏ">
          <div
            className="absolute inset-y-0 rounded bg-primary/10"
            style={{
              left: `${percent(lowerLog)}%`,
              width: `${percent(upperLog) - percent(lowerLog)}%`,
            }}
          />
        </Row>

        <Row label={record ? 'Known to lie in' : 'Nothing tabulated at this k'}>
          {record ? (
            <div
              className="absolute inset-y-0 rounded bg-rose-600 dark:bg-rose-400"
              style={{
                left: `${percent(Math.log10(record.lower))}%`,
                width: `${Math.max(0.8, percent(Math.log10(record.upper)) - percent(Math.log10(record.lower)))}%`,
              }}
            />
          ) : (
            <div className="absolute inset-y-0 left-0 right-0 rounded border border-dashed border-border" />
          )}
        </Row>

        <div className="relative h-4 ml-[8.5rem]">
          {AXIS_TICKS.map((tick) => (
            <span
              key={tick}
              className="absolute text-[9px] font-mono text-muted-foreground -translate-x-1/2"
              style={{ left: `${percent(tick)}%` }}
            >
              10<sup>{tick}</sup>
            </span>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-2">
        <Figure
          tone="muted"
          label="Erdős lower bound"
          value={<Magnitude log10={lowerLog} />}
          detail={`2^(${k}/2), from a random colouring`}
        />
        <Figure
          tone="strong"
          label="Actually known"
          value={
            record
              ? record.known
                ? String(record.lower)
                : `${record.lower} – ${record.upper}`
              : '—'
          }
          detail={record?.note ?? 'No bound in the reference table'}
        />
        <Figure
          tone="muted"
          label="Erdős–Szekeres upper bound"
          value={<Magnitude log10={upperLog} />}
          detail={`4^${k}, from the induction`}
        />
      </div>

      <div className="rounded-lg bg-primary/10 p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-foreground">
            Settling it by checking every colouring
          </span>
          <div className="flex rounded-md overflow-hidden border border-primary/30">
            <ToggleButton
              pressed={priceAt === 'known'}
              onPressedChange={() => setPriceAt('known')}
              disabled={!record}
            >
              at the largest known witness
            </ToggleButton>
            <ToggleButton pressed={priceAt === 'upper'} onPressedChange={() => setPriceAt('upper')}>
              at the smallest possible n
            </ToggleButton>
          </div>
        </div>

        <div className="font-mono text-xs text-foreground space-y-1">
          <div>
            n = <MathText>{searchN.toLocaleString()}</MathText> vertices, <MathText>{edges.toLocaleString()}</MathText> edges
          </div>
          <div className="text-module text-sm">
            2<sup><MathText>{edges.toLocaleString()}</MathText></sup> ≈ <Magnitude log10={colouringsLog} /> colourings
          </div>
        </div>

        <div className="space-y-1">
          <Comparison
            label="Atoms in the observable universe"
            valueLog={ATOMS_LOG10}
            targetLog={colouringsLog}
          />
          <Comparison
            label="Every computer on Earth, running since the Big Bang"
            valueLog={COMPUTE_LOG10}
            targetLog={colouringsLog}
          />
        </div>

        <p className="text-[11px] text-foreground/80">
          Ramsey&rsquo;s theorem promises this search halts. That is genuinely all it promises,
          and the promise is worth less than it sounds: the search is finite in the same sense
          that counting to <Magnitude log10={colouringsLog} /> is finite. Quotienting by
          symmetry does not rescue it either — there are only about n! relabellings to divide
          out, a rounding error against 2 raised to the edge count.
        </p>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-[8rem] shrink-0 text-[10px] text-muted-foreground leading-tight text-right">
        <MathText>{label}</MathText>
      </span>
      <div className="relative flex-1 h-5">{children}</div>
    </div>
  );
}

function Figure({
  tone,
  label,
  value,
  detail,
}: {
  tone: 'muted' | 'strong';
  label: string;
  value: React.ReactNode;
  detail: string;
}) {
  return (
    <div
      className={`rounded-lg p-2.5 ${
        tone === 'strong'
          ? 'bg-primary/10'
          : 'bg-muted/50'
      }`}
    >
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
        <MathText>{label}</MathText>
      </div>
      <div
        className={`font-mono text-sm mt-0.5 ${
          tone === 'strong'
            ? 'text-rose-700 dark:text-rose-200 font-semibold'
            : 'text-foreground'
        }`}
      >
        {value}
      </div>
      <div className="text-[10px] text-muted-foreground mt-1 leading-snug">
        <MathText>{detail}</MathText>
      </div>
    </div>
  );
}

function Comparison({
  label,
  valueLog,
  targetLog,
}: {
  label: string;
  valueLog: number;
  targetLog: number;
}) {
  const ratioLog = targetLog - valueLog;
  return (
    <div className="flex items-baseline justify-between gap-3 text-[11px]">
      <span className="text-foreground/80"><MathText>{label}</MathText></span>
      <span className="font-mono text-muted-foreground shrink-0">
        {ratioLog <= 0 ? (
          <>within reach</>
        ) : (
          <>
            smaller by a factor of <Magnitude log10={ratioLog} />
          </>
        )}
      </span>
    </div>
  );
}
