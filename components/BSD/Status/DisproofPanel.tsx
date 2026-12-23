'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoStat } from '@/components/shared/DemoControls';
import { CATALOGUE } from '@/lib/bsd/catalogue';
import { bsdTerms } from '@/lib/bsd/formula';
import { getEvent, hypotheticalCurve, formatDate, type DisproofVerdict } from '@/lib/bsd/status';
import { INK, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { useAfterMount } from '../LFunction/shared';

/**
 * What a disproof would look like: a board of (rank, order of vanishing) from 0 to 5. The catalogue
 * curves, their order of vanishing computed live, all sit on the diagonal. Every square off it is
 * shaded by what theorems already say about a curve there; the reader drags a hypothetical curve
 * (hollow, clearly not a real one) around and reads why published theorems exclude that square or not. Squares that only the
 * December 2026 Lean proof excludes are outlined in violet.
 */

const MAX = 5;
const VERDICT_FILL: Record<DisproofVerdict, string> = {
  agrees: 'rgba(52, 211, 153, 0.16)',
  excluded: 'rgba(100, 116, 139, 0.30)',
  'excluded-if-sha-finite': 'rgba(248, 113, 113, 0.14)',
  open: 'rgba(248, 113, 113, 0.42)',
};
const VERDICT_TEXT: Record<DisproofVerdict, string> = {
  agrees: 'no contradiction',
  excluded: 'ruled out by a published theorem',
  'excluded-if-sha-finite': 'possible only with an infinite Sha',
  open: 'not ruled out by any published theorem',
};

interface Geometry {
  left: number;
  top: number;
  size: number;
}

function geometry(w: number, h: number): Geometry {
  const size = Math.max(20, Math.min((w - 70) / (MAX + 1), (h - 56) / (MAX + 1)));
  return { left: 52 + Math.max(0, (w - 70 - size * (MAX + 1)) / 2), top: 12, size };
}

export function DisproofPanel() {
  const computed = useAfterMount(() => CATALOGUE.map((e) => ({ label: e.label, rank: e.rank, analytic: bsdTerms(e).analyticRank })), 'catalogue');
  const [ghost, setGhost] = useState<{ rank: number; analytic: number }>({ rank: 0, analytic: 2 });
  const dragging = useRef(false);

  const verdict = hypotheticalCurve(ghost.rank, ghost.analytic)!;
  const offDiagonal = computed ? computed.filter((c) => c.rank !== c.analytic).length : null;
  const openSquares = (() => {
    let k = 0;
    for (let r = 0; r <= MAX; r++) for (let a = 0; a <= MAX; a++) if (hypotheticalCurve(r, a)!.verdict === 'open') k++;
    return k;
  })();

  const ref = useCanvas(
    (ctx, w, h) => {
      const g = geometry(w, h);
      const cx = (r: number) => g.left + (r + 0.5) * g.size;
      const cy = (a: number) => g.top + (MAX - a + 0.5) * g.size;
      for (let r = 0; r <= MAX; r++) {
        for (let a = 0; a <= MAX; a++) {
          const { verdict: v, leanExcludes } = hypotheticalCurve(r, a)!;
          ctx.fillStyle = VERDICT_FILL[v];
          ctx.fillRect(g.left + r * g.size + 1, g.top + (MAX - a) * g.size + 1, g.size - 2, g.size - 2);
          if (leanExcludes) {
            ctx.strokeStyle = INK.torsion;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(g.left + r * g.size + 2.5, g.top + (MAX - a) * g.size + 2.5, g.size - 5, g.size - 5);
          }
        }
      }
      ctx.strokeStyle = INK.generator;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(g.left, g.top + (MAX + 1) * g.size);
      ctx.lineTo(g.left + (MAX + 1) * g.size, g.top);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let k = 0; k <= MAX; k++) {
        label(ctx, String(k), cx(k), g.top + (MAX + 1) * g.size + 14, INK.muted, 'center');
        label(ctx, String(k), g.left - 10, cy(k) + 4, INK.muted, 'right');
      }
      label(ctx, 'rank (points and descent) →', g.left + ((MAX + 1) * g.size) / 2, g.top + (MAX + 1) * g.size + 32, INK.generator, 'center');
      ctx.save();
      ctx.translate(14, g.top + ((MAX + 1) * g.size) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = INK.analytic;
      ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('order of vanishing of L at s = 1 →', 0, 0);
      ctx.restore();

      if (computed) {
        for (let k = 0; k <= MAX; k++) {
          const here = computed.filter((c) => c.rank === k && c.analytic === k);
          here.forEach((c, i) => {
            const angle = (2 * Math.PI * i) / Math.max(1, here.length);
            const rad = here.length > 1 ? g.size * 0.28 : 0;
            ctx.beginPath();
            ctx.arc(cx(k) + rad * Math.cos(angle), cy(k) + rad * Math.sin(angle), Math.max(2.5, g.size * 0.06), 0, 2 * Math.PI);
            ctx.fillStyle = INK.point;
            ctx.fill();
          });
          if (here.length) label(ctx, `${here.length}`, cx(k) + g.size * 0.36, cy(k) - g.size * 0.3, INK.point, 'center');
        }
        computed
          .filter((c) => c.rank !== c.analytic)
          .forEach((c) => {
            ctx.beginPath();
            ctx.arc(cx(Math.min(MAX, c.rank)), cy(Math.min(MAX, c.analytic)), 6, 0, 2 * Math.PI);
            ctx.fillStyle = INK.sha;
            ctx.fill();
          });
      } else {
        label(ctx, 'computing the catalogue…', g.left + ((MAX + 1) * g.size) / 2, g.top + 16, INK.dim, 'center');
      }

      ctx.beginPath();
      ctx.arc(cx(ghost.rank), cy(ghost.analytic), Math.max(7, g.size * 0.2), 0, 2 * Math.PI);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, '?', cx(ghost.rank), cy(ghost.analytic) + 4, '#ffffff', 'center');
    },
    [computed, ghost],
  );

  const moveTo = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const r = e.currentTarget.getBoundingClientRect();
    const g = geometry(r.width, r.height);
    const rank = Math.floor((px - g.left) / g.size);
    const analytic = MAX - Math.floor((py - g.top) / g.size);
    if (rank >= 0 && rank <= MAX && analytic >= 0 && analytic <= MAX) setGhost({ rank, analytic });
  };

  const nudge = (dr: number, da: number) =>
    setGhost((g) => ({ rank: Math.max(0, Math.min(MAX, g.rank + dr)), analytic: Math.max(0, Math.min(MAX, g.analytic + da)) }));

  return (
    <div className="space-y-4">
      <canvas
        ref={ref}
        className="h-[380px] w-full touch-none rounded-lg"
        tabIndex={0}
        aria-label={`Board of rank against order of vanishing. Hypothetical curve at rank ${ghost.rank}, order of vanishing ${ghost.analytic}: ${VERDICT_TEXT[verdict.verdict]}. Arrow keys move it.`}
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          moveTo(e);
        }}
        onPointerMove={(e) => {
          if (dragging.current) moveTo(e);
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onKeyDown={(e) => {
          const moves: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
          const m = moves[e.key];
          if (m) {
            e.preventDefault();
            nudge(m[0], m[1]);
          }
        }}
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <DemoStat value={computed ? `${computed.length - (offDiagonal ?? 0)} / ${computed.length}` : '—'} label="catalogue curves on the diagonal" tone="emerald" />
        <DemoStat value={offDiagonal ?? '—'} label="curves off it (a counterexample)" tone="rose" />
        <DemoStat value={`(${ghost.rank}, ${ghost.analytic})`} label="hypothetical curve: (rank, order)" />
        <DemoStat value={openSquares} label="squares on this board no published theorem rules out" tone="rose" />
      </div>
      <DemoCallout tone={verdict.verdict === 'open' ? 'rose' : verdict.verdict === 'agrees' ? 'emerald' : undefined}>
        <strong>
          A curve of rank {ghost.rank} whose L-function vanishes to order {ghost.analytic}: {VERDICT_TEXT[verdict.verdict]}.
        </strong>{' '}
        {verdict.why}
        {verdict.leanExcludes && ' The Lean proof of December 2026 rules it out, with every other square off the diagonal.'}
        {verdict.eventIds.length > 0 && (
          <span className="mt-1 block text-xs text-muted-foreground">
            {verdict.eventIds
              .map((id) => getEvent(id))
              .map((ev) => `${ev.who.split(';')[0]} (${formatDate(ev.date, 'year')})`)
              .join('; ')}
          </span>
        )}
      </DemoCallout>
      <Legend>
        <Key colour={INK.point}>catalogue curves (order computed live)</Key>
        <Key colour="#94a3b8">ruled out by a published theorem</Key>
        <Key colour={INK.sha} dashed>
          would also need an infinite Sha
        </Key>
        <Key colour={INK.sha}>no published theorem rules it out</Key>
        <Key colour={INK.torsion}>outlined: ruled out by the Lean proof</Key>
      </Legend>
    </div>
  );
}
