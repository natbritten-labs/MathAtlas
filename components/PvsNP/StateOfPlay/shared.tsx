'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { STATUS_LABEL, lessonHref, lessonTitle, type Lane, type Status } from '@/lib/pnp/state-of-play';
import { INK, SERIES } from '../shared/canvas';

/**
 * Shared pieces for The State of Play: the status glyphs (one shape per
 * status, the same on the timeline, in lists and in tables), lane colours,
 * source and lesson links, and a width hook for responsive SVG.
 */

const STATUS_INK: Record<Status, string> = {
  proved: INK.yes,
  'lean-checked': INK.yes,
  preprint: INK.yes,
  'not-accepted': INK.hard,
  conjecture: INK.open,
  belief: INK.open,
  milestone: INK.text,
};

export const LANE_INK: Record<Lane, string> = {
  question: INK.text,
  barriers: SERIES[2],
  'lower-bounds': INK.hard,
  power: INK.easy,
  meta: SERIES[5],
  claims: INK.witness,
};

/**
 * The glyph for a status, as SVG shapes centred on (cx, cy):
 * proved a filled disc, Lean-checked a ring with a dot, preprint a ring, not
 * accepted a cross, conjecture and belief a hollow diamond, milestone a filled square.
 */
export function statusShape(status: Status, cx: number, cy: number, r: number, key?: string): React.ReactNode {
  const color = STATUS_INK[status];
  switch (status) {
    case 'proved':
      return <circle key={key} cx={cx} cy={cy} r={r} fill={color} />;
    case 'preprint':
      return <circle key={key} cx={cx} cy={cy} r={r - 1} fill={INK.background} stroke={color} strokeWidth={2} />;
    case 'lean-checked':
      return (
        <g key={key}>
          <circle cx={cx} cy={cy} r={r - 0.5} fill={INK.background} stroke={color} strokeWidth={1.6} />
          <circle cx={cx} cy={cy} r={r * 0.42} fill={color} />
        </g>
      );
    case 'not-accepted':
      return (
        <g key={key} stroke={color} strokeWidth={2.2} strokeLinecap="round">
          <line x1={cx - r + 1} y1={cy - r + 1} x2={cx + r - 1} y2={cy + r - 1} />
          <line x1={cx - r + 1} y1={cy + r - 1} x2={cx + r - 1} y2={cy - r + 1} />
        </g>
      );
    case 'conjecture':
    case 'belief':
      return (
        <path
          key={key}
          d={`M ${cx} ${cy - r} L ${cx + r} ${cy} L ${cx} ${cy + r} L ${cx - r} ${cy} Z`}
          fill={INK.background}
          stroke={color}
          strokeWidth={1.8}
          strokeDasharray={status === 'belief' ? '2 2' : undefined}
        />
      );
    case 'milestone':
      return <rect key={key} x={cx - r + 1} y={cy - r + 1} width={2 * r - 2} height={2 * r - 2} fill={color} />;
  }
}

export function StatusGlyph({ status, size = 14 }: { status: Status; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" className="inline-block shrink-0 align-[-2px]" role="img" aria-label={STATUS_LABEL[status]}>
      {statusShape(status, 7, 7, 5.5)}
    </svg>
  );
}

export function StatusTag({ status }: { status: Status }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: STATUS_INK[status] }}>
      <StatusGlyph status={status} />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function SourceLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="underline decoration-dotted underline-offset-2" style={{ color: INK.easy }}>
      {children}
    </a>
  );
}

export function LessonLink({ lesson, prefix = 'Run it in' }: { lesson: string; prefix?: string }) {
  return (
    <span>
      {prefix}{' '}
      <Link href={lessonHref(lesson)} className="underline underline-offset-2" style={{ color: INK.accent }}>
        {lessonTitle(lesson)}
      </Link>
    </span>
  );
}

/** The rendered width of an element, for SVG drawn in pixel coordinates. */
export function useWidth<T extends HTMLElement>(initial = 640): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setWidth(Math.max(240, Math.round(el.clientWidth)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

/** 1234567 as 1,234,567. */
export const grouped = (value: number) => Math.round(value).toLocaleString('en-GB');

/** 2ⁿ written out: exactly while it fits, then as a power of ten. */
export function powerOfTwo(n: number): string {
  if (n <= 40) return grouped(2 ** n);
  const log = n * Math.log10(2);
  const exponent = Math.floor(log);
  return `${(10 ** (log - exponent)).toFixed(1)} × 10^${exponent}`;
}

export const PANEL_STYLE: React.CSSProperties = { background: INK.panel };
