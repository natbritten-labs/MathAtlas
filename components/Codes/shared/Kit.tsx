'use client';

import React from 'react';
import { Axes as PlainAxes } from '@/components/CollatzConjecture/shared/chart';
import { INK } from './palette';

export { PixelSvg, WRAP_STAT, linear, pathThrough, superscript, useLoop, useWidth } from '@/components/CollatzConjecture/shared/chart';

/** The shared axes, with the name of the vertical axis above the plot, where no curve can cross it. Leave 26 pixels at the top. */
export function Axes({ yLabel, ...rest }: React.ComponentProps<typeof PlainAxes>) {
  return (
    <>
      <PlainAxes {...rest} />
      {yLabel && <text x={rest.box.left} y={rest.box.top - 10} fontSize={12} fill={INK.text}>{yLabel}</text>}
    </>
  );
}

/** The dark drawing surface at the top of a demo. */
export function Board({ children, className = '', boardRef }: { children: React.ReactNode; className?: string; boardRef?: React.Ref<HTMLDivElement> }) {
  return (
    <div ref={boardRef} className={`space-y-3 p-3 text-sm ${className}`} style={{ background: INK.background, color: INK.text }}>
      {children}
    </div>
  );
}

/** A small swatch and its meaning, for legends under a drawing. */
export function Key({ items }: { items: readonly (readonly [colour: string, meaning: React.ReactNode])[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs" style={{ color: INK.dim }}>
      {items.map(([colour, meaning], i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: colour }} />
          {meaning}
        </span>
      ))}
    </div>
  );
}

/** A coloured word in running text or a formula. */
export function Ink({ c, children }: { c: string; children: React.ReactNode }) {
  return <span style={{ color: c }}>{children}</span>;
}

/** A small heading inside a board. */
export function Caption({ children }: { children: React.ReactNode }) {
  return <p className="text-xs" style={{ color: INK.dim }}>{children}</p>;
}

/** Two or three panels side by side on a wide screen and stacked on a phone. */
export function Panels({ children, three = false }: { children: React.ReactNode; three?: boolean }) {
  return <div className={`grid gap-4 ${three ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>{children}</div>;
}

export interface CellSpec {
  text: React.ReactNode;
  /** Colour of the character and border. */
  colour?: string;
  /** Filled background, for a symbol that has been hit, repaired and so on. */
  fill?: string;
  /** Small text beneath the cell. */
  below?: React.ReactNode;
  /** What a screen reader says, including what pressing does. */
  label: string;
  dim?: boolean;
}

/** A row of symbols that wraps. With `onPick` each is a button. */
export function Cells({ cells, onPick, size = 32, columns, label }: { cells: readonly CellSpec[]; onPick?: (i: number) => void; size?: number; columns?: number; label: string }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={columns ? 'grid w-fit max-w-full gap-1' : 'flex flex-wrap gap-1'}
      style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, ${size}px))` } : undefined}
    >
      {cells.map((c, i) => {
        const style: React.CSSProperties = {
          width: columns ? '100%' : size,
          height: size,
          fontSize: Math.max(12, Math.min(16, size * 0.48)),
          color: c.fill ? '#0a0a1a' : (c.colour ?? INK.text),
          background: c.fill ?? INK.panel,
          border: `1px solid ${c.fill ?? c.colour ?? INK.faint}`,
          opacity: c.dim ? 0.45 : 1,
        };
        const cls = 'flex items-center justify-center rounded font-mono font-semibold tabular-nums leading-none';
        return (
          <div key={i} className="text-center">
            {onPick ? (
              <button type="button" className={`${cls} cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-yellow-300`} style={style} aria-label={c.label} onClick={() => onPick(i)}>
                {c.text}
              </button>
            ) : (
              <div className={cls} style={style} title={c.label}>
                {c.text}
              </div>
            )}
            {c.below !== undefined && <div className="mt-0.5 text-[11px] leading-tight" style={{ color: INK.dim }}>{c.below}</div>}
          </div>
        );
      })}
    </div>
  );
}

/** A labelled text box. Sixteen-pixel text on phones stops iOS zooming in. */
export function TextField({ label, value, onChange, error, maxLength, className = '', mono = true }: { label: string; value: string; onChange: (text: string) => void; error?: string | null; maxLength?: number; className?: string; mono?: boolean }) {
  return (
    <label className={`block text-xs text-muted-foreground ${className}`}>
      {label}
      <input
        type="text"
        className={`mt-1 w-full rounded-md border bg-background px-2 py-1.5 text-base text-foreground sm:text-sm ${mono ? 'font-mono' : ''}`}
        value={value}
        maxLength={maxLength}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="off"
        aria-label={label}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && <span className="mt-1 block text-xs text-rose-600 dark:text-rose-400">{error[0].toUpperCase() + error.slice(1)}.</span>}
    </label>
  );
}

/** "3.2%", with enough digits for small rates and a floor that never rounds a real rate to zero. */
export function percent(x: number): string {
  const p = 100 * x;
  if (p === 0) return '0%';
  // Within rounding error of one.
  if (p > 100 - 1e-7) return '100%';
  if (p >= 99.95) return `${p.toFixed(3)}%`;
  if (p >= 10) return `${p.toFixed(1)}%`;
  if (p >= 0.1) return `${p.toFixed(2)}%`;
  if (p >= 0.001) return `${p.toFixed(4)}%`;
  return scientific(x);
}

/** "3.1 × 10⁻⁷" */
export function scientific(x: number): string {
  if (x === 0) return '0';
  const [m, e] = x.toExponential(1).split('e');
  const digits = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const n = Number(e);
  return `${m} × 10${n < 0 ? '⁻' : ''}${String(Math.abs(n)).replace(/\d/g, (d) => digits[+d])}`;
}

export const plural = (n: number, one: string, many = `${one}s`): string => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
