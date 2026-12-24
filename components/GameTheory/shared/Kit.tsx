'use client';

import React, { useState } from 'react';
import { useWidth } from '@/components/CollatzConjecture/shared/chart';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { parsePayoff, q, type Q } from '@/lib/game-theory/exact';
import type { Bimatrix } from '@/lib/game-theory/bimatrix';
import { INK } from './palette';

export { Axes, Board, Caption, Ink, Key, Panels, PixelSvg, linear, pathThrough, percent, plural, useLoop } from '@/components/Codes/shared/Kit';
export { useSimulation } from '@/components/Codes/shared/simulation';

/** "+1.25", "−0.5", "0": a number that says which way it goes. */
export function signed(x: number, digits = 2): string {
  const r = Number(x.toFixed(digits));
  return r === 0 ? '0' : `${r > 0 ? '+' : '−'}${Math.abs(r)}`;
}

/** A plain number with a real minus sign and no trailing zeros. */
export const plain = (x: number, digits = 2): string => String(Number(x.toFixed(digits)) || 0).replace('-', '−');

export const list = (names: readonly React.ReactNode[], word = 'and'): string =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${word} ${names[names.length - 1]}`;

interface Entry { text: string; value: Q }
const entry = (n: number | string): Entry => {
  const text = String(n);
  return { text, value: parsePayoff(text) ?? q(0) };
};

export interface TypedGame {
  a: Entry[][];
  b: Entry[][];
  game: Bimatrix;
  /** Whether some entry is not a number; the results then use the last number it held. */
  invalid: boolean;
  type: (who: 'a' | 'b', i: number, j: number, text: string) => void;
  load: (a: readonly (readonly (number | string)[])[], b: readonly (readonly (number | string)[])[]) => void;
}

/** A two-player game whose payoffs the reader types. */
export function useTypedGame(a0: readonly (readonly (number | string)[])[], b0: readonly (readonly (number | string)[])[]): TypedGame {
  const build = (m: readonly (readonly (number | string)[])[]) => m.map((r) => r.map(entry));
  const [state, setState] = useState(() => ({ a: build(a0), b: build(b0) }));
  return {
    ...state,
    game: { a: state.a.map((r) => r.map((e) => e.value)), b: state.b.map((r) => r.map((e) => e.value)) },
    invalid: [...state.a, ...state.b].flat().some((e) => parsePayoff(e.text) === null),
    type: (who, i, j, text) => setState((s) => ({ ...s, [who]: s[who].map((r, k) => (k === i ? r.map((e, l) => (l === j ? { text, value: parsePayoff(text) ?? e.value } : e)) : r)) })),
    load: (a, b) => setState({ a: build(a), b: build(b) }),
  };
}

export function PayoffInput({ value, onChange, colour, label }: { value: string; onChange: (text: string) => void; colour: string; label: string }) {
  const bad = parsePayoff(value) === null;
  return (
    <input
      type="text"
      value={value}
      maxLength={7}
      autoComplete="off"
      spellCheck={false}
      aria-label={label}
      aria-invalid={bad || undefined}
      onFocus={(e) => e.target.select()}
      onChange={(e) => onChange(e.target.value)}
      className="w-full min-w-0 rounded bg-black/30 px-0.5 py-0.5 text-center font-mono text-base font-semibold sm:text-sm"
      style={{ color: colour, border: `1px solid ${bad ? INK.bad : INK.faint}` }}
    />
  );
}

export interface CellLook { fill?: string; dim?: boolean; note?: React.ReactNode; aBest?: boolean; bBest?: boolean }

/** The payoff table. The row player's number comes first, in sky; the column player's second, in orange. A best reply has a filled dot. */
export function PayoffTable({ typed, rows, cols, look, zeroSum = false, names = ['You', 'Other player'] }: {
  typed: TypedGame;
  rows: readonly React.ReactNode[];
  cols: readonly React.ReactNode[];
  look?: (i: number, j: number) => CellLook;
  /** Show only the row player's payoffs. */
  zeroSum?: boolean;
  names?: readonly [string, string];
}) {
  const dot = (on: boolean | undefined, colour: string) => <span aria-hidden className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: on ? colour : 'transparent' }} />;
  return (
    <div className="space-y-1">
      <table className="w-full table-fixed border-separate" style={{ borderSpacing: 3 }}>
        <colgroup><col style={{ width: cols.length > 3 ? '18%' : '24%' }} />{cols.map((_, j) => <col key={j} />)}</colgroup>
        <thead>
          <tr>
            <td className="align-bottom text-[11px] leading-tight" style={{ color: INK.dim }}>
              <span style={{ color: INK.you }}>{names[0]} ↓</span><br /><span style={{ color: INK.other }}>{names[1]} →</span>
            </td>
            {cols.map((c, j) => <th key={j} scope="col" className="break-words px-0.5 text-center text-xs font-semibold" style={{ color: INK.other }}>{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <th scope="row" className="break-words pr-1 text-left text-xs font-semibold" style={{ color: INK.you }}>{r}</th>
              {cols.map((_, j) => {
                const l = look?.(i, j) ?? {};
                return (
                  <td key={j} className="rounded p-1 align-top" style={{ background: l.fill ?? INK.panel, opacity: l.dim ? 0.3 : 1 }}>
                    <div className="flex items-center gap-1">{dot(l.aBest, INK.you)}<PayoffInput value={typed.a[i][j].text} onChange={(t) => typed.type('a', i, j, t)} colour={INK.you} label={`${names[0]}: payoff in row ${i + 1}, column ${j + 1}`} /></div>
                    {!zeroSum && <div className="mt-1 flex items-center gap-1">{dot(l.bBest, INK.other)}<PayoffInput value={typed.b[i][j].text} onChange={(t) => typed.type('b', i, j, t)} colour={INK.other} label={`${names[1]}: payoff in row ${i + 1}, column ${j + 1}`} /></div>}
                    {l.note && <div className="mt-0.5 text-center text-[11px] leading-tight" style={{ color: INK.dim }}>{l.note}</div>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {typed.invalid && <p className="text-xs" style={{ color: INK.bad }}>An outlined payoff is not a number I can read. Use something like 3, −2, 1.5 or 2/3, below 1,000. Until then its last value counts.</p>}
    </div>
  );
}

/** A row of labelled bars that share one scale from 0 to `top`. */
export function Bars({ rows, top = 1, format }: { rows: readonly { name: React.ReactNode; value: number; colour: string; mark?: number; text?: string }[]; top?: number; format: (v: number) => string }) {
  return (
    <div className="space-y-1.5">
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,34%)_1fr_3.6rem] items-center gap-2 text-xs">
          <span className="leading-tight">{r.name}</span>
          <span className="relative h-3.5 rounded" style={{ background: INK.panel }}>
            <span className="absolute inset-y-0 left-0 rounded" style={{ width: `${Math.min(100, Math.max(0, (100 * r.value) / (top || 1)))}%`, background: r.colour }} />
            {r.mark !== undefined && <span className="absolute -inset-y-0.5 w-0.5" style={{ left: `calc(${Math.min(100, Math.max(0, (100 * r.mark) / (top || 1)))}% - 1px)`, background: INK.solved }} />}
          </span>
          <span className="text-right font-mono tabular-nums">{r.text ?? format(r.value)}</span>
        </div>
      ))}
    </div>
  );
}

export interface Triangle { point: (x: readonly number[]) => [number, number]; read: (px: number, py: number) => number[]; corners: [number, number][] }

/** A triangle whose points are mixes of three things: each corner is one of them alone. */
export function makeTriangle(w: number, h: number, pad = { x: 26, top: 24, bottom: 26 }): Triangle {
  const side = Math.min(w - 2 * pad.x, (h - pad.top - pad.bottom) / (Math.sqrt(3) / 2));
  const tall = (side * Math.sqrt(3)) / 2;
  const left = (w - side) / 2;
  const corners: [number, number][] = [[w / 2, pad.top], [left, pad.top + tall], [left + side, pad.top + tall]];
  return {
    corners,
    point: (x) => [0, 1].map((k) => corners.reduce((s, c, i) => s + c[k] * x[i], 0)) as [number, number],
    read: (px, py) => {
      const top = Math.min(1, Math.max(0, 1 - (py - pad.top) / tall));
      const along = (px - left) / side - top / 2;
      const right = Math.min(1 - top, Math.max(0, along));
      return [top, 1 - top - right, right];
    },
  };
}

export function TriangleFrame({ t, names, colours }: { t: Triangle; names: readonly string[]; colours: readonly string[] }) {
  const [a, b, c] = t.corners;
  return (
    <>
      <path d={`M${a}L${b}L${c}Z`} fill={INK.panel} stroke={INK.axis} />
      <text x={a[0]} y={a[1] - 8} fontSize={12} textAnchor="middle" fill={colours[0]}>{names[0]}</text>
      <text x={b[0] - 8} y={b[1] + 18} fontSize={12} textAnchor="start" fill={colours[1]}>{names[1]}</text>
      <text x={c[0] + 8} y={c[1] + 18} fontSize={12} textAnchor="end" fill={colours[2]}>{names[2]}</text>
    </>
  );
}

/** A button drawn as a playing card or a tile. */
export function Tile({ children, colour, onClick, disabled, label, className = '', selected = false }: { children: React.ReactNode; colour: string; onClick?: () => void; disabled?: boolean; label?: string; className?: string; selected?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected || undefined}
      disabled={disabled}
      onClick={onClick}
      className={`min-h-11 rounded-md px-3 py-2 text-sm font-semibold transition-opacity focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-yellow-300 disabled:opacity-40 ${className}`}
      style={{ color: selected ? INK.background : colour, background: selected ? colour : INK.panel, border: `1px solid ${colour}` }}
    >
      {children}
    </button>
  );
}

/** A drawing the reader drags on. Arrow keys do the same job, and two fingers still zoom the page. */
export function DragSvg({ height, label, onDrag, onNudge, children }: {
  height: number | ((width: number) => number);
  label: string;
  /** Pointer position in pixels, with the size of the drawing. */
  onDrag: (px: number, py: number, w: number, h: number) => void;
  /** Steps right and up, from the arrow keys. */
  onNudge: (right: number, up: number) => void;
  children: (width: number, height: number) => React.ReactNode;
}) {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const w = Math.max(240, measured);
  const h = Math.round(typeof height === 'function' ? height(w) : height);
  const send = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    if (box.width > 0) onDrag(((e.clientX - box.left) / box.width) * w, ((e.clientY - box.top) / box.height) * h, w, h);
  };
  const drag = useSinglePointerDrag<true, SVGSVGElement>({ onStart: (e) => { send(e); return true; }, onMove: send });
  return (
    <div ref={ref} style={{ width: '100%' }}>
      <svg
        width="100%"
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        tabIndex={0}
        role="application"
        aria-label={`${label} Drag, or use the arrow keys.`}
        data-keyboard-scope
        className="cursor-crosshair rounded focus-visible:outline-2 focus-visible:outline-yellow-300"
        style={{ display: 'block', touchAction: 'pinch-zoom' }}
        onKeyDown={(e) => {
          const by = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
          if (!by) return;
          e.preventDefault();
          onNudge(by[0], by[1]);
        }}
        {...drag}
      >
        {children(w, h)}
      </svg>
    </div>
  );
}

/** A small payoff table to look at, not to edit. */
export function ReadTable({ a, b, rows, cols, look, onPick, format = plain }: {
  a: readonly (readonly number[])[];
  b?: readonly (readonly number[])[];
  rows: readonly React.ReactNode[];
  cols: readonly React.ReactNode[];
  look?: (i: number, j: number) => CellLook;
  onPick?: (i: number, j: number) => void;
  format?: (v: number) => string;
}) {
  const body = (i: number, j: number, l: CellLook) => (
    <>
      <span style={{ color: INK.you }}>{format(a[i][j])}</span>
      {b && <><span style={{ color: INK.dim }}>, </span><span style={{ color: INK.other }}>{format(b[i][j])}</span></>}
      {l.note && <span className="block text-[11px] font-normal leading-tight" style={{ color: INK.dim }}>{l.note}</span>}
    </>
  );
  return (
    <table className="w-full table-fixed border-separate text-sm" style={{ borderSpacing: 3 }}>
      <thead>
        <tr>
          <td />
          {cols.map((c, j) => <th key={j} scope="col" className="break-words text-center text-xs font-semibold" style={{ color: INK.other }}>{c}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            <th scope="row" className="break-words pr-1 text-left text-xs font-semibold" style={{ color: INK.you }}>{r}</th>
            {cols.map((_, j) => {
              const l = look?.(i, j) ?? {};
              const style = { background: l.fill ?? INK.panel, opacity: l.dim ? 0.3 : 1 };
              return (
                <td key={j} className="rounded p-0 text-center font-mono font-semibold tabular-nums" style={style}>
                  {onPick ? <button type="button" className="min-h-11 w-full rounded px-0.5 py-1 focus-visible:outline-2 focus-visible:outline-yellow-300" onClick={() => onPick(i, j)}>{body(i, j, l)}</button> : <div className="px-0.5 py-2">{body(i, j, l)}</div>}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Tints for table cells. */
export const TINT = { solved: 'rgba(253, 224, 71, 0.24)', good: 'rgba(52, 211, 153, 0.22)', bad: 'rgba(251, 113, 133, 0.22)' } as const;
