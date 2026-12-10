'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, ToggleButton } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { IMPLICATIONS, NODES, type NodeId, STATUS_LABELS, consequences, strongerThan } from '@/lib/kakeya/status';
import { INK } from '../shared/canvas';

/**
 * Conjectures around Kakeya and the implications between them. Click a statement to assume it; every
 * statement it implies lights up, by reachability in the graph from lib/kakeya/status.ts.
 */

const POS: Record<NodeId, { x: number; y: number; lines: string[] }> = {
  'local-smoothing': { x: 330, y: 40, lines: ['Local smoothing'] },
  'bochner-riesz': { x: 160, y: 130, lines: ['Bochner–Riesz'] },
  restriction: { x: 500, y: 130, lines: ['Restriction'] },
  'kakeya-maximal': { x: 560, y: 230, lines: ['Kakeya', 'maximal'] },
  'kakeya-set': { x: 330, y: 230, lines: ['Kakeya set', '(Hausdorff)'] },
  'kakeya-minkowski': { x: 190, y: 320, lines: ['Kakeya set', '(Minkowski)'] },
  nikodym: { x: 470, y: 320, lines: ['Nikodym'] },
};
const W = 130;
const H = 40;

/** Where the segment from the centre of a box to (tx, ty) leaves the box. */
function exitPoint(cx: number, cy: number, tx: number, ty: number): [number, number] {
  const dx = tx - cx;
  const dy = ty - cy;
  const s = Math.min(Math.abs(dx) > 1e-9 ? W / 2 / Math.abs(dx) : Infinity, Math.abs(dy) > 1e-9 ? H / 2 / Math.abs(dy) : Infinity);
  return [cx + dx * s, cy + dy * s];
}

export function ImplicationWeb() {
  const [assumed, setAssumed] = useState<Set<NodeId>>(new Set());
  const [claimed, setClaimed] = useState(true);
  const [focus, setFocus] = useState<NodeId>('kakeya-set');
  const reached = useMemo(() => consequences(assumed, claimed), [assumed, claimed]);
  const toggle = (id: NodeId) => {
    setFocus(id);
    const next = new Set(assumed);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setAssumed(next);
  };
  const node = NODES.find((n) => n.id === focus)!;
  const implies = strongerThan(focus, claimed);

  return (
    <DemoFrame>
      <div className="p-4">
        <svg viewBox="0 0 660 360" className="h-auto w-full rounded" style={{ background: INK.background }} role="group" aria-label="A graph of conjectures with arrows for implications; assumed statements and their consequences are highlighted">
          <defs>
            {['std', 'on', 'claim'].map((id) => (
              <marker key={id} id={`kk-arrow-${id}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill={id === 'on' ? INK.proved : id === 'claim' ? INK.open : INK.muted} />
              </marker>
            ))}
          </defs>
          {IMPLICATIONS.map((e, i) => {
            if (e.basis === 'claimed' && !claimed) return null;
            const a = POS[e.from];
            const b = POS[e.to];
            const [x1, y1] = exitPoint(a.x, a.y, b.x, b.y);
            const [x2, y2] = exitPoint(b.x, b.y, a.x, a.y);
            const live = reached.has(e.from) && assumed.size > 0;
            const colour = live ? INK.proved : e.basis === 'claimed' ? INK.open : INK.muted;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={colour}
                strokeWidth={live ? 2.5 : 1.5}
                strokeDasharray={e.basis === 'claimed' ? '6 4' : undefined}
                markerEnd={`url(#kk-arrow-${live ? 'on' : e.basis === 'claimed' ? 'claim' : 'std'})`}
              >
                <title>{e.source}</title>
              </line>
            );
          })}
          {NODES.map((n) => {
            const p = POS[n.id];
            const isAssumed = assumed.has(n.id);
            const isReached = reached.has(n.id);
            const stroke = isReached ? INK.proved : INK.open;
            const fill = isAssumed ? 'rgba(52, 211, 153, 0.35)' : isReached ? 'rgba(52, 211, 153, 0.14)' : 'rgba(167, 139, 250, 0.08)';
            return (
              <g
                key={n.id}
                onClick={() => toggle(n.id)}
                onKeyDown={(ev) => {
                  if (ev.key === 'Enter' || ev.key === ' ') {
                    ev.preventDefault();
                    toggle(n.id);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-pressed={isAssumed}
                aria-label={`${n.label}: ${isAssumed ? 'assumed' : isReached ? 'follows' : STATUS_LABELS[n.status]}`}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={p.x - W / 2}
                  y={p.y - H / 2}
                  width={W}
                  height={H}
                  rx={8}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={focus === n.id ? 2.5 : 1.5}
                  strokeDasharray={n.status === 'unverified' && !isReached ? '4 3' : undefined}
                />
                {p.lines.map((t, i) => (
                  <text
                    key={i}
                    x={p.x}
                    y={p.y + (i - (p.lines.length - 1) / 2) * 15 + 4}
                    textAnchor="middle"
                    fontSize={13}
                    fill={isReached ? INK.proved : INK.text}
                    style={{ pointerEvents: 'none' }}
                  >
                    {t}
                  </text>
                ))}
              </g>
            );
          })}
        </svg>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setAssumed(new Set(['local-smoothing']))}>
            Assume the local smoothing claim
          </ActionButton>
          <ToggleButton pressed={claimed} onPressedChange={setClaimed}>
            Include the implication stated only in the manuscript
          </ToggleButton>
          <ActionButton onClick={() => setAssumed(new Set())} disabled={!assumed.size}>
            Clear
          </ActionButton>
        </div>
        <div className="rounded-lg border p-3 text-sm">
          <div className="font-semibold">{node.label}</div>
          <div className="text-xs text-muted-foreground">
            In general dimension: {STATUS_LABELS[node.status].toLowerCase()}. {node.note}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            Implied by: {implies.size ? [...implies].map((id) => NODES.find((x) => x.id === id)!.label).join(', ') : 'nothing on this graph'}.
          </div>
        </div>
        <Legend>
          <Key colour={INK.muted}>standard implication</Key>
          <Key colour={INK.open} dashed>
            stated only in the October 2026 manuscript
          </Key>
          <Key colour={INK.proved}>assumed, or follows</Key>
        </Legend>
        <WebCallout assumed={assumed} reached={reached} claimed={claimed} />
        <DemoNote>
          Click a statement to assume it, or to drop it. Hover over an arrow for its source. Implications standard in the literature are drawn solid. The arrow
          from local smoothing to the Kakeya maximal conjecture is dashed: the OpenAI manuscript of 25 October 2026 derives both, but this module knows no
          standard reduction between them. Statuses are for general dimension n: several of these are proved for n = 2, and the Kakeya set conjecture also for
          n = 3.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function WebCallout({ assumed, reached, claimed }: { assumed: Set<NodeId>; reached: Set<NodeId>; claimed: boolean }) {
  if (!assumed.size)
    return (
      <DemoCallout>
        The arrows run down from the Fourier-analytic conjectures to the Kakeya set conjecture, and on to weaker statements. Proving any statement above
        Kakeya would prove it. Click one to assume it.
      </DemoCallout>
    );
  const names = (ids: Iterable<NodeId>) => [...ids].map((id) => NODES.find((n) => n.id === id)!.label);
  const extra = [...reached].filter((id) => !assumed.has(id));
  const onlyLS = assumed.size === 1 && assumed.has('local-smoothing');
  return (
    <DemoCallout tone={onlyLS ? 'violet' : 'emerald'}>
      Assuming {names(assumed).join(' and ')}, {extra.length ? `${extra.length} more follow: ${names(extra).join(', ')}.` : 'nothing else on this graph follows.'}{' '}
      {onlyLS
        ? `This is what the October 2026 manuscript would give if it is correct${claimed ? '' : ' (without the dashed arrow, the Kakeya maximal conjecture is not reached)'}; it is unverified, so on the board these statements stay open.`
        : reached.has('kakeya-maximal')
          ? ''
          : 'Note that the Kakeya maximal conjecture is not reached: no solid arrow leads into it.'}
    </DemoCallout>
  );
}
