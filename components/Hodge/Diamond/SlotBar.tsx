'use client';

import React from 'react';
import { INK } from '../shared/canvas';
import { num } from './format';

/**
 * The cohomology group H^k drawn as a bar of b_k slots, grouped by type (k, 0), (k − 1, 1), …, (0, k).
 * Slots of type (p, p) are outlined gold; the first `filled` of them are filled gold (classes known to be
 * Hodge classes). When there are too many slots to draw one by one, each type becomes a block whose
 * width is proportional to its size, with the count written in it.
 */

export interface SlotGroup {
  p: number;
  q: number;
  count: number;
}

const MAX_SLOTS = 48;

function typeColour(p: number, q: number) {
  if (p === q) return INK.hodge;
  if (q === 0) return INK.holomorphic;
  if (p === 0) return INK.antiholomorphic;
  return 'rgba(148, 163, 184, 0.7)';
}

export function SlotBar({
  groups,
  filled = 0,
  onPickSlot,
  ariaLabel,
  height = 64,
}: {
  groups: SlotGroup[];
  filled?: number;
  /** Called with how many middle slots should be filled when the reader taps one (slot index + 1). */
  onPickSlot?: (count: number) => void;
  ariaLabel: string;
  height?: number;
}) {
  const total = groups.reduce((s, g) => s + g.count, 0);
  const W = 420;
  const barY = 8;
  const barH = height - 30;
  if (total === 0) {
    return (
      <svg viewBox={`0 0 ${W} ${height}`} className="block h-auto w-full" role="img" aria-label={ariaLabel}>
        <rect x={0} y={0} width={W} height={height} fill={INK.background} />
        <text x={W / 2} y={height / 2} textAnchor="middle" dominantBaseline="central" fill={INK.muted} fontSize={16}>
          This group is zero: no slots at all
        </text>
      </svg>
    );
  }
  const individual = total <= MAX_SLOTS;
  const nonEmpty = groups.filter((g) => g.count > 0);
  const gap = 10;
  const usable = W - gap * (nonEmpty.length - 1);
  // In block mode give every type a readable minimum width.
  const minBlock = individual ? 0 : 56;
  const spare = usable - minBlock * nonEmpty.length;
  let x = 0;
  const items: React.ReactNode[] = [];
  nonEmpty.forEach((g, index) => {
    const w = individual ? (usable * g.count) / total : minBlock + (spare * g.count) / total;
    const colour = typeColour(g.p, g.q);
    const middle = g.p === g.q;
    if (individual) {
      const slotW = w / g.count;
      for (let i = 0; i < g.count; i++) {
        const isFilled = middle && i < filled;
        items.push(
          <rect
            key={`${g.p}-${g.q}-${i}`}
            x={x + i * slotW + 1.5}
            y={barY}
            width={Math.max(1, slotW - 3)}
            height={barH}
            rx={2}
            fill={isFilled ? INK.hodge : 'rgba(30, 27, 75, 0.5)'}
            stroke={colour}
            strokeWidth={2}
            style={{ cursor: middle && onPickSlot ? 'pointer' : undefined }}
            onClick={middle && onPickSlot ? () => onPickSlot(i + 1) : undefined}
          />,
        );
      }
    } else {
      const fillW = middle ? (w * Math.min(filled, g.count)) / g.count : 0;
      items.push(
        <g key={`${g.p}-${g.q}`}>
          <rect x={x} y={barY} width={w} height={barH} rx={3} fill="rgba(30, 27, 75, 0.5)" stroke={colour} strokeWidth={2} />
          {fillW > 0 && <rect x={x} y={barY} width={Math.max(3, fillW)} height={barH} rx={3} fill={INK.hodge} />}
          <text
            x={x + w / 2}
            y={barY + barH / 2}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={15}
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fill={INK.text}
          >
            {num(g.count)}
          </text>
        </g>,
      );
    }
    // Narrow groups at the ends still get a label, anchored to the end of the bar.
    const first = index === 0;
    const last = index === nonEmpty.length - 1;
    const roomy = w > 34;
    const anchor = roomy ? 'middle' : first ? 'start' : last ? 'end' : 'middle';
    const lx = anchor === 'middle' ? x + w / 2 : anchor === 'start' ? x : x + w;
    items.push(
      <text
        key={`label-${g.p}-${g.q}`}
        x={lx}
        y={barY + barH + 15}
        textAnchor={anchor}
        fontSize={13}
        fill={colour}
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
      >
        {roomy || first || last ? `(${g.p},${g.q})${individual && w > 70 ? ` ×${g.count}` : ''}` : ''}
      </text>,
    );
    x += w + gap;
  });
  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="block h-auto w-full" role="img" aria-label={ariaLabel}>
      <rect x={0} y={0} width={W} height={height} fill={INK.background} />
      {items}
    </svg>
  );
}

/** The slot groups of degree k in a diamond, in the order (k, 0), …, (0, k). */
export function rowGroups(h: number[][], k: number): SlotGroup[] {
  const n = h.length - 1;
  const groups: SlotGroup[] = [];
  for (let p = Math.min(k, n); p >= 0 && k - p <= n; p--) groups.push({ p, q: k - p, count: h[p][k - p] });
  return groups;
}
