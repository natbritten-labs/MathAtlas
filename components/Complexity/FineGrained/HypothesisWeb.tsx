'use client';

import React, { useMemo, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  EQUIVALENCE_EDGES,
  HYPOTHESES,
  type HypothesisId,
  type WebNode,
  WEB_EDGES,
  WEB_NODES,
  WEB_VIEWBOX,
  descendants,
  lostBounds,
  nodeById,
} from '@/lib/complexity/hypotheses';
import { INK } from '../shared/canvas';
import { MathText } from '@/components/shared/MathText';

/**
 * The fine-grained landscape as a clickable web. Three hypotheses at the top,
 * not known to imply one another; arrows run to the problems whose lower
 * bounds they support. Assume a hypothesis false and its dependents lose their
 * lower bounds — but no algorithm gets any faster.
 */

const HYP_W = 130;
const HYP_H = 44;
const PROB_W = 124;
const PROB_H = 48;

const HYP_NAME: Record<HypothesisId, string> = { seth: 'SETH', threesum: '3SUM', apsp: 'APSP' };

const size = (n: WebNode) => (n.kind === 'hypothesis' ? [HYP_W, HYP_H] : [PROB_W, PROB_H]);

/** Ancestors of a node, following edges backwards. */
function ancestors(id: string): Set<string> {
  const out = new Set<string>();
  const stack = [id];
  while (stack.length) {
    const cur = stack.pop()!;
    for (const [a, b] of WEB_EDGES) {
      if (b === cur && !out.has(a)) {
        out.add(a);
        stack.push(a);
      }
    }
  }
  return out;
}

export function HypothesisWeb() {
  const [selected, setSelected] = useState<string>('seth');
  const [assumedFalse, setAssumedFalse] = useState<Set<HypothesisId>>(new Set());
  const [keepOV, setKeepOV] = useState(false);

  const sethFalse = assumedFalse.has('seth');
  const ovStandsAlone = sethFalse && keepOV;
  const lost = useMemo(() => lostBounds(assumedFalse, keepOV), [assumedFalse, keepOV]);
  const lit = useMemo(() => {
    const s = new Set<string>([selected]);
    const node = nodeById(selected);
    if (node?.kind === 'hypothesis') for (const d of descendants(selected)) s.add(d);
    else for (const a of ancestors(selected)) s.add(a);
    return s;
  }, [selected]);

  const node = nodeById(selected)!;
  const problems = WEB_NODES.filter((n) => n.kind === 'problem');
  const standing = problems.filter((p) => !lost.has(p.id)).length;

  const toggle = (h: HypothesisId) => {
    setAssumedFalse((prev) => {
      const next = new Set(prev);
      if (next.has(h)) next.delete(h);
      else next.add(h);
      return next;
    });
    setSelected(h);
  };

  const nodeIsDown = (id: string) => lost.has(id) || assumedFalse.has(id as HypothesisId);

  let status: React.ReactNode;
  if (node.kind === 'hypothesis') {
    const h = node.id as HypothesisId;
    status = assumedFalse.has(h) ? (
      <>
        Assumed false. {descendants(h).size} lower bound{descendants(h).size > 1 ? 's' : ''} below it{' '}
        {h === 'seth' && keepOV
          ? 'now rest on the OV hypothesis alone, which is not known to fall with SETH.'
          : 'lose their foundation. The algorithms themselves are untouched.'}
      </>
    ) : (
      <>
        Supports {descendants(h).size} of the lower bounds shown. It is not known to imply, or follow from, either of
        the other two hypotheses.
      </>
    );
  } else if (lost.has(node.id)) {
    status = (
      <>
        Lower bound lost: it rested on a hypothesis you assumed false. The best known algorithm is unchanged — there is
        simply no longer a reason to believe it cannot be beaten.
      </>
    );
  } else if (ovStandsAlone && (node.id === 'ov' || descendants('ov').has(node.id))) {
    status = <>SETH is assumed false, but this bound survives if the OV hypothesis holds on its own.</>;
  } else {
    status = <>Lower bound standing: beating it would refute the hypothesis it rests on.</>;
  }

  return (
    <DemoFrame>
      <div className="overflow-x-auto" style={{ background: INK.background }}>
        <svg
          viewBox={`0 0 ${WEB_VIEWBOX.width} ${WEB_VIEWBOX.height}`}
          className="block w-full min-w-[640px] select-none"
          role="img"
          aria-label="A web of three hypotheses — SETH, 3SUM and APSP — with arrows to the problems whose lower bounds depend on them"
        >
          <defs>
            {['lit', 'dim', 'lost'].map((k) => (
              <marker
                key={k}
                id={`fg-arrow-${k}`}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M0,0 L10,5 L0,10 z" fill={k === 'lit' ? INK.accent : k === 'lost' ? INK.no : INK.axis} />
              </marker>
            ))}
          </defs>

          {/* column labels */}
          <text x={250} y={20} fill={INK.dim} fontSize={13} textAnchor="middle">
            quadratic, from k-SAT
          </text>
          <text x={610} y={20} fill={INK.dim} fontSize={13} textAnchor="middle">
            quadratic, from 3SUM
          </text>
          <text x={845} y={20} fill={INK.dim} fontSize={13} textAnchor="middle">
            cubic, from shortest paths
          </text>
          <line x1={530} y1={30} x2={530} y2={500} stroke={INK.grid} strokeDasharray="4 6" />
          <line x1={690} y1={30} x2={690} y2={500} stroke={INK.grid} strokeDasharray="4 6" />

          {/* edges */}
          {WEB_EDGES.map(([a, b]) => {
            const na = nodeById(a)!;
            const nb = nodeById(b)!;
            const [, ha] = size(na);
            const [, hb] = size(nb);
            const isLit = lit.has(a) && lit.has(b);
            const isLost = lost.has(b);
            const eq = EQUIVALENCE_EDGES.has(`${a}-${b}`);
            const kind = isLost ? 'lost' : isLit ? 'lit' : 'dim';
            const y1 = na.y + ha / 2;
            const y2 = nb.y - hb / 2 - 2;
            const sethToOvKept = a === 'seth' && ovStandsAlone;
            return (
              <g key={`${a}-${b}`}>
                <line
                  x1={na.x}
                  y1={y1}
                  x2={nb.x}
                  y2={y2}
                  stroke={sethToOvKept ? INK.no : isLost ? INK.no : isLit ? INK.accent : INK.axis}
                  strokeOpacity={isLost || sethToOvKept ? 0.5 : 1}
                  strokeWidth={isLit ? 2.2 : 1.4}
                  strokeDasharray={isLost || sethToOvKept ? '5 5' : undefined}
                  markerEnd={`url(#fg-arrow-${sethToOvKept ? 'lost' : kind})`}
                  markerStart={eq ? `url(#fg-arrow-${kind})` : undefined}
                />
              </g>
            );
          })}

          {/* nodes */}
          {WEB_NODES.map((n) => {
            const [w, h] = size(n);
            const isHyp = n.kind === 'hypothesis';
            const down = nodeIsDown(n.id);
            const isLit = lit.has(n.id);
            const isSel = n.id === selected;
            const ovAsHyp = n.id === 'ov' && ovStandsAlone;
            const stroke = down ? INK.no : isSel ? INK.accent : ovAsHyp ? INK.warm : isLit ? INK.accent : isHyp ? INK.accentSoft : INK.axis;
            const fill = down
              ? 'rgba(148,163,184,0.05)'
              : isHyp
                ? isLit
                  ? 'rgba(232,121,249,0.28)'
                  : 'rgba(232,121,249,0.12)'
                : isLit
                  ? 'rgba(232,121,249,0.14)'
                  : INK.panel;
            const textFill = down ? INK.muted : INK.text;
            const lines = ovAsHyp ? ['OV hypothesis', '(stands alone)'] : n.lines;
            return (
              <g
                key={n.id}
                role="button"
                tabIndex={0}
                aria-label={n.name}
                className="cursor-pointer outline-none"
                onClick={() => setSelected(n.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setSelected(n.id);
                }}
              >
                <rect
                  x={n.x - w / 2}
                  y={n.y - h / 2}
                  width={w}
                  height={h}
                  rx={isHyp ? 22 : 8}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSel ? 3 : 1.6}
                  strokeDasharray={lost.has(n.id) ? '5 4' : undefined}
                />
                {lines.map((line, i) => (
                  <text
                    key={i}
                    x={n.x}
                    y={n.y + (i - (lines.length - 1) / 2) * 17 + 5}
                    fill={textFill}
                    fontSize={isHyp ? 18 : 14}
                    fontWeight={isHyp ? 700 : 500}
                    textAnchor="middle"
                    textDecoration={assumedFalse.has(n.id as HypothesisId) ? 'line-through' : undefined}
                  >
                    {line}
                  </text>
                ))}
                {lost.has(n.id) && (
                  <text x={n.x + w / 2 - 6} y={n.y - h / 2 + 13} fill={INK.no} fontSize={12} textAnchor="end">
                    no bound
                  </text>
                )}
              </g>
            );
          })}

          {/* the 2026 proofs against SETH */}
          <text x={322} y={56} fill={INK.claim} fontSize={12}>
            ◆ Lean proof against it
          </text>
          <text x={322} y={72} fill={INK.claim} fontSize={12}>
            Oct 2026, not yet refereed
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="rounded-lg border p-3 text-sm">
          <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-semibold text-module">{node.name}</span>
            <span className="text-xs text-muted-foreground">{node.kind === 'hypothesis' ? 'hypothesis' : 'problem'}</span>
          </div>
          <p className="mb-2 text-muted-foreground">
            <MathText>{node.statement}</MathText>
          </p>
          <dl className="grid gap-x-3 gap-y-1 text-xs sm:grid-cols-[auto_1fr]">
            <dt className="text-muted-foreground">Best known</dt>
            <dd className="text-amber-400">
              <MathText>{node.best}</MathText>
            </dd>
            <dt className="text-muted-foreground">{node.kind === 'hypothesis' ? 'Conjecture' : 'Lower bound'}</dt>
            <dd className={nodeIsDown(node.id) ? 'text-rose-400 line-through' : 'text-foreground'}>
              <MathText>{node.lower}</MathText>
            </dd>
            <dt className="text-muted-foreground">Reference</dt>
            <dd>{node.reference}</dd>
          </dl>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {HYPOTHESES.map((h) => (
            <ToggleButton
              key={h}
              pressed={assumedFalse.has(h)}
              onPressedChange={() => toggle(h)}
              tone={assumedFalse.has(h) ? 'rose' : undefined}
            >
              Assume {HYP_NAME[h]} false
            </ToggleButton>
          ))}
          {sethFalse && (
            <ToggleButton pressed={keepOV} onPressedChange={setKeepOV} tone={keepOV ? 'amber' : undefined}>
              …but the OV hypothesis survives
            </ToggleButton>
          )}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${standing} / ${problems.length}`} label="lower bounds standing" alarming={standing < problems.length} />
          <DemoStat value={assumedFalse.size} label="hypotheses assumed false" />
          <DemoStat value="0" label="algorithms made faster" tone="emerald" />
        </div>
        <DemoCallout tone={nodeIsDown(node.id) ? 'rose' : undefined}>{status}</DemoCallout>
        <DemoNote>
          Click any box for its card. Clicking a hypothesis lights up everything resting on it; clicking a problem lights
          its chain back to a hypothesis. An arrow means a fast algorithm for the lower problem would refute the one
          above; double-headed arrows are subcubic equivalences, where a truly subcubic algorithm for either side gives
          one for the other. Struck-through hypotheses are assumed false and their dependents turn grey — they lose
          their lower bounds, but their best known running times (amber in the card) do not move.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
