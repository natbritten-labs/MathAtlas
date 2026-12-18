'use client';

import React from 'react';
import { Axes, FONT, PixelSvg, linear, niceTicks, pathThrough, tickText } from '@/components/CollatzConjecture/shared/chart';
import { INK } from './palette';

/**
 * Line charts, matrix heatmaps and small images for the Machine Learning demos. All draw in
 * real pixels at the container's width (PixelSvg), so text stays legible on a phone.
 */

export interface Series {
  points: readonly (readonly [number, number])[];
  colour: string;
  dashed?: boolean;
  width?: number;
  /** Draw dots at the points as well. */
  dots?: boolean;
}

export function LineChart({
  series,
  label,
  xLabel,
  yLabel,
  xDomain,
  yDomain,
  logY = false,
  height = 220,
  vLines = [],
  formatX = tickText,
  formatY,
  xTicks,
  children,
}: {
  series: readonly Series[];
  label: string;
  xLabel?: string;
  yLabel?: string;
  xDomain?: [number, number];
  yDomain?: [number, number];
  /** Plot log₁₀ of y (values ≤ 0 are skipped). */
  logY?: boolean;
  height?: number | ((w: number) => number);
  vLines?: readonly { x: number; colour: string; label?: string }[];
  formatX?: (v: number) => string;
  formatY?: (v: number) => string;
  /** Fixed x tick positions, e.g. for an axis plotted in log₁₀. */
  xTicks?: readonly number[];
  children?: (sx: (x: number) => number, sy: (y: number) => number, box: { left: number; right: number; top: number; bottom: number }) => React.ReactNode;
}) {
  const ty = (y: number) => (logY ? (y > 0 ? Math.log10(y) : NaN) : y);
  const all = series.flatMap((s) => s.points).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(ty(y)));
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => ty(p[1]));
  let [xa, xb] = xDomain ?? [Math.min(...xs, 0), Math.max(...xs, 1)];
  let [ya, yb] = yDomain ? [ty(yDomain[0]), ty(yDomain[1])] : [Math.min(...ys), Math.max(...ys)];
  if (!Number.isFinite(xa) || !Number.isFinite(xb) || xa === xb) [xa, xb] = [0, 1];
  if (!Number.isFinite(ya) || !Number.isFinite(yb)) [ya, yb] = [0, 1];
  if (ya === yb) [ya, yb] = [ya - 1, yb + 1];
  if (!yDomain && !logY) {
    const pad = (yb - ya) * 0.06;
    ya -= pad;
    yb += pad;
  }
  const fmtY = formatY ?? (logY ? (v: number) => (Number.isInteger(v) ? `10${v < 0 ? '⁻' : ''}${String(Math.abs(v)).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d])}` : '') : tickText);
  return (
    <PixelSvg height={height} label={label}>
      {(w, h) => {
        const box = { left: 46, right: w - 12, top: 16, bottom: h - (xLabel ? 38 : 22) };
        const sx = linear(xa, xb, box.left, box.right);
        const syRaw = linear(ya, yb, box.bottom, box.top);
        const clampY = (v: number) => Math.max(box.top - 4, Math.min(box.bottom + 4, syRaw(v)));
        const decades = Math.max(1, Math.ceil((Math.floor(yb) - Math.ceil(ya)) / 4));
        const yTicks = logY
          ? Array.from({ length: Math.floor((Math.floor(yb) - Math.ceil(ya)) / decades) + 1 }, (_, i) => Math.ceil(ya) + i * decades)
          : niceTicks(ya, yb, 4);
        return (
          <g>
            <Axes box={box} x={sx} y={syRaw} xTicks={xTicks ? [...xTicks] : niceTicks(xa, xb, Math.max(3, Math.floor(w / 90)))} yTicks={yTicks} xLabel={xLabel} yLabel={yLabel} formatX={formatX} formatY={fmtY} />
            {vLines.map((v, i) => (
              <g key={i}>
                <line x1={sx(v.x)} x2={sx(v.x)} y1={box.top} y2={box.bottom} stroke={v.colour} strokeDasharray="4 3" strokeWidth={1.5} />
                {v.label && (
                  <text x={Math.min(sx(v.x) + 4, box.right - 40)} y={box.top + 24} fontSize={FONT.tick} fill={v.colour}>
                    {v.label}
                  </text>
                )}
              </g>
            ))}
            {series.map((s, i) => {
              const pts = s.points.map(([x, y]) => [sx(x), clampY(ty(y))] as [number, number]);
              return (
                <g key={i}>
                  <path d={pathThrough(pts)} fill="none" stroke={s.colour} strokeWidth={s.width ?? 2} strokeDasharray={s.dashed ? '5 4' : undefined} />
                  {s.dots && pts.filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b)).map(([a, b], k) => <circle key={k} cx={a} cy={b} r={3} fill={s.colour} />)}
                </g>
              );
            })}
            {children?.(sx, clampY, box)}
          </g>
        );
      }}
    </PixelSvg>
  );
}

/** Colour for a value in [−1, 1]: rose for negative, emerald for positive, dark for zero. */
export function divergingColour(v: number): string {
  const t = Math.max(-1, Math.min(1, v));
  const a = Math.abs(t);
  const [r, g, b] = t >= 0 ? [52, 211, 153] : [251, 113, 133];
  return `rgb(${Math.round(17 + (r - 17) * a)}, ${Math.round(17 + (g - 17) * a)}, ${Math.round(42 + (b - 42) * a)})`;
}

/** Colour for a value in [0, 1] on a dark-to-emerald ramp. */
export function sequentialColour(v: number, rgb: readonly [number, number, number] = [52, 211, 153]): string {
  const a = Math.max(0, Math.min(1, v));
  return `rgb(${Math.round(17 + (rgb[0] - 17) * a)}, ${Math.round(17 + (rgb[1] - 17) * a)}, ${Math.round(42 + (rgb[2] - 42) * a)})`;
}

/**
 * A matrix drawn as coloured cells with optional row and column labels and printed values.
 * `colour` maps a cell value to a fill.
 */
export function MatrixGrid({
  values,
  colour,
  label,
  rowLabels,
  colLabels,
  format,
  highlightRow,
  maxCell = 44,
  onCell,
}: {
  values: readonly (readonly number[])[];
  colour: (v: number, r: number, c: number) => string;
  label: string;
  rowLabels?: readonly string[];
  colLabels?: readonly string[];
  /** Print each value in its cell (only when cells are big enough). */
  format?: (v: number) => string;
  highlightRow?: number;
  maxCell?: number;
  onCell?: (r: number, c: number) => void;
}) {
  const rows = values.length;
  const cols = values[0]?.length ?? 0;
  const left = rowLabels ? 8 + 7 * Math.max(...rowLabels.map((s) => s.length), 1) : 4;
  const top = colLabels ? 8 + 7 * Math.min(10, Math.max(...colLabels.map((s) => s.length), 1)) : 4;
  return (
    <PixelSvg
      height={(w) => {
        const cell = Math.max(6, Math.min(maxCell, (w - left - 6) / Math.max(1, cols)));
        return top + rows * cell + 6;
      }}
      label={label}
    >
      {(w) => {
        const cell = Math.max(6, Math.min(maxCell, (w - left - 6) / Math.max(1, cols)));
        const showText = format && cell >= 26;
        return (
          <g fontSize={FONT.tick}>
            {colLabels?.map((s, c) => (
              <text key={c} transform={`translate(${left + (c + 0.5) * cell + 4}, ${top - 4}) rotate(-60)`} fill={INK.dim}>
                {s}
              </text>
            ))}
            {rowLabels?.map((s, r) => (
              <text key={r} x={left - 5} y={top + (r + 0.5) * cell + 4} textAnchor="end" fill={r === highlightRow ? INK.pick : INK.dim}>
                {s}
              </text>
            ))}
            {values.map((row, r) =>
              row.map((v, c) => (
                <g key={`${r}-${c}`} onClick={onCell ? () => onCell(r, c) : undefined} style={onCell ? { cursor: 'pointer' } : undefined}>
                  <rect x={left + c * cell} y={top + r * cell} width={cell - 1} height={cell - 1} fill={colour(v, r, c)} />
                  {showText && (
                    <text x={left + (c + 0.5) * cell} y={top + (r + 0.5) * cell + 4} textAnchor="middle" fill={INK.text}>
                      {format(v)}
                    </text>
                  )}
                </g>
              )),
            )}
            {highlightRow !== undefined && highlightRow >= 0 && highlightRow < rows && (
              <rect x={left - 1} y={top + highlightRow * cell - 1} width={cols * cell + 1} height={cell + 1} fill="none" stroke={INK.pick} strokeWidth={2} />
            )}
          </g>
        );
      }}
    </PixelSvg>
  );
}

/** A small greyscale image (values in [0, 1], or signed with `signed`), drawn as square cells. */
export function PixelImage({
  data,
  width,
  height,
  size = 64,
  signed = false,
  label,
}: {
  data: ArrayLike<number>;
  width: number;
  height: number;
  size?: number;
  signed?: boolean;
  label: string;
}) {
  let scale = 1e-9;
  for (let i = 0; i < data.length; i++) scale = Math.max(scale, Math.abs(data[i]));
  const cell = size / width;
  return (
    <svg width={size} height={(size * height) / width} viewBox={`0 0 ${size} ${(size * height) / width}`} role="img" aria-label={label} style={{ display: 'block' }}>
      <rect width={size} height={(size * height) / width} fill={INK.background} />
      {Array.from({ length: width * height }, (_, i) => {
        const v = data[i];
        const fill = signed ? divergingColour(v / scale) : `rgb(${Math.round(255 * Math.max(0, Math.min(1, v)))}, ${Math.round(255 * Math.max(0, Math.min(1, v)))}, ${Math.round(255 * Math.max(0, Math.min(1, v)))})`;
        return <rect key={i} x={(i % width) * cell} y={Math.floor(i / width) * cell} width={cell + 0.3} height={cell + 0.3} fill={fill} />;
      })}
    </svg>
  );
}
