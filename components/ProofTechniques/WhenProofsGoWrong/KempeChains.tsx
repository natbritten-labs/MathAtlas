'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import {
  COLOUR_NAMES,
  ERRERA_EDGES,
  KEMPE_COLOURING,
  KEMPE_RING,
  KEMPE_V,
  POSITIONS,
  conflicts,
  edgePath,
  freeColours,
  kempeChain,
  runKempe,
  shortestRepair,
  swapOn,
} from '@/lib/proofs/kempe';
import { INK, colourOf } from '../shared/palette';

/**
 * Kempe's 1879 argument for a vertex of degree five, run step by step on Errera's graph with a
 * colouring on which it fails, and a free mode where the reader makes Kempe swaps one at a
 * time. Every chain is computed live from the current colouring.
 */

type Mode = 'argument' | 'free';
type Order = 'together' | 'sequential';
const MODES = [
  { value: 'argument' as Mode, label: 'Kempe’s argument' },
  { value: 'free' as Mode, label: 'Swap chains yourself' },
];
const ORDERS = [
  { value: 'together' as Order, label: 'Both swaps at once (Kempe)' },
  { value: 'sequential' as Order, label: 'One swap, then the next' },
];
const PAIRS: [number, number][] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [1, 3],
  [2, 3],
];
const PAIR_OPTIONS = PAIRS.map((p, i) => ({ value: i, label: `${COLOUR_NAMES[p[0]]}–${COLOUR_NAMES[p[1]]}` }));
const COLOUR_WORDS = ['teal', 'sky', 'amber', 'violet'];
const SUB = ['₁', '₂', '₃', '₄', '₅'];
const LAST_STEP = 5;
const ringLabel = (u: number) => {
  const i = KEMPE_RING.indexOf(u as (typeof KEMPE_RING)[number]);
  return i >= 0 ? `v${SUB[i]}` : '';
};

export function KempeChains() {
  const [mode, setMode] = useState<Mode>('argument');
  const [order, setOrder] = useState<Order>('together');
  const [step, setStep] = useState(0);
  const [colours, setColours] = useState<number[]>([...KEMPE_COLOURING]);
  const [selected, setSelected] = useState<number>(KEMPE_RING[0]);
  const [pairIndex, setPairIndex] = useState(0);
  const [swaps, setSwaps] = useState(0);
  const run = useMemo(() => runKempe(KEMPE_COLOURING), []);
  const repair = useMemo(() => shortestRepair(colours), [colours]);

  // What to draw: a colouring and a highlighted chain.
  let shown: readonly number[] = KEMPE_COLOURING;
  let chain = new Set<number>();
  let chainName = '';
  if (mode === 'argument') {
    if (step === 1) [chain, chainName] = [run.chainAC, 'A–C chain from v₁'];
    if (step === 2) [chain, chainName] = [run.chainAD, 'A–D chain from v₁'];
    if (step === 3) {
      [chain, chainName] = [run.chainBD, 'B–D chain from v₂'];
      if (order === 'sequential') shown = run.afterFirst;
    }
    if (step === 4) {
      if (order === 'together') [chain, chainName] = [run.chainBC, 'B–C chain from v₅, found in the starting colouring'];
      else [shown, chain, chainName] = [run.afterFirst, run.chainBCAfter, 'B–C chain from v₅, found after the first swap'];
    }
    if (step === 5) shown = order === 'together' ? run.together : run.sequential;
  } else {
    shown = colours;
    const [c1, c2] = PAIRS[pairIndex];
    chain = kempeChain(colours, selected, c1, c2);
    chainName = `${COLOUR_NAMES[c1]}–${COLOUR_NAMES[c2]} chain through the selected vertex`;
  }
  const clashes = conflicts(shown);
  const clashSet = new Set(clashes.map(([a, b]) => `${a}-${b}`));
  const free = freeColours(shown);

  const chooseMode = (m: Mode) => {
    setMode(m);
    setStep(0);
  };
  const doSwap = () => {
    const [c1, c2] = PAIRS[pairIndex];
    const ch = kempeChain(colours, selected, c1, c2);
    if (!ch.size) return;
    setColours(swapOn(colours, ch, c1, c2));
    setSwaps((s) => s + 1);
  };
  const applyFix = () => {
    if (!repair || !repair.length) return;
    const m = repair[0];
    setSelected(m.vertex);
    setPairIndex(PAIRS.findIndex((p) => p[0] === m.pair[0] && p[1] === m.pair[1]));
    setColours(swapOn(colours, kempeChain(colours, m.vertex, m.pair[0], m.pair[1]), m.pair[0], m.pair[1]));
    setSwaps((s) => s + 1);
  };
  const reset = () => {
    setColours([...KEMPE_COLOURING]);
    setSwaps(0);
  };

  const pathD = (a: number, b: number) =>
    edgePath(a, b)
      .map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`)
      .join(' ');

  const selectedColour = shown[selected];
  const [pc1, pc2] = PAIRS[pairIndex];

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox="0 0 400 392" width="100%" role="img" aria-label={`Errera’s graph, 4-coloured except the centre vertex v. ${chainName ? `Highlighted: ${chainName}.` : ''} ${clashes.length} clashing edge${clashes.length === 1 ? '' : 's'}.`}>
          {ERRERA_EDGES.map(([a, b]) => {
            const inChain = chain.has(a) && chain.has(b);
            const clash = clashSet.has(`${a}-${b}`);
            const toV = a === KEMPE_V || b === KEMPE_V;
            return (
              <path
                key={`${a}-${b}`}
                d={pathD(a, b)}
                fill="none"
                stroke={clash ? INK.fails : inChain ? INK.highlight : toV ? INK.muted : INK.grid.replace('0.14', '0.45')}
                strokeWidth={clash ? 4 : inChain ? 3.5 : 1.3}
                strokeDasharray={toV ? '3 3' : undefined}
              />
            );
          })}
          {POSITIONS.map(([x, y], u) => {
            const c = shown[u];
            const isV = u === KEMPE_V;
            const label = isV ? 'v' : ringLabel(u);
            return (
              <g
                key={u}
                role={mode === 'free' && !isV ? 'button' : undefined}
                tabIndex={mode === 'free' && !isV ? 0 : undefined}
                aria-label={isV ? 'v, uncoloured' : `${label || `vertex ${u}`}, colour ${COLOUR_NAMES[c]}`}
                onClick={() => mode === 'free' && !isV && setSelected(u)}
                onKeyDown={(e) => {
                  if (mode === 'free' && !isV && (e.key === 'Enter' || e.key === ' ')) setSelected(u);
                }}
                style={{ cursor: mode === 'free' && !isV ? 'pointer' : undefined }}
              >
                <circle
                  cx={x}
                  cy={y}
                  r={isV ? 13 : 11}
                  fill={isV ? (step === LAST_STEP && mode === 'argument' && free.length ? colourOf(free[0]) : INK.background) : colourOf(c)}
                  stroke={chain.has(u) ? INK.highlight : mode === 'free' && u === selected ? INK.text : isV ? INK.text : INK.background}
                  strokeWidth={chain.has(u) || (mode === 'free' && u === selected) ? 3 : 1.5}
                  strokeDasharray={isV ? '3 2' : undefined}
                />
                <text x={x} y={y + 3.5} fontSize={10} textAnchor="middle" fill={isV ? INK.text : INK.background} fontWeight={700}>
                  {isV ? 'v' : COLOUR_NAMES[c]}
                </text>
                {label && !isV && (
                  <text x={x} y={y - 14} fontSize={9} textAnchor="middle" fill={INK.text}>
                    {label}
                  </text>
                )}
              </g>
            );
          })}
          <text x={8} y={382} fontSize={9} fill={INK.dim}>
            A teal · B sky · C amber · D violet · yellow: the chain · rose: an edge whose ends now match
          </text>
        </svg>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Mode" options={MODES} value={mode} onValueChange={chooseMode} />
        {mode === 'argument' ? (
          <>
            <OptionGroup aria-label="Order of the swaps" options={ORDERS} value={order} onValueChange={setOrder} />
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
                Back
              </ActionButton>
              <ActionButton primary onClick={() => setStep((s) => Math.min(LAST_STEP, s + 1))} disabled={step === LAST_STEP}>
                Next step
              </ActionButton>
              <ActionButton onClick={() => setStep(0)}>Start again</ActionButton>
            </div>
          </>
        ) : (
          <>
            <OptionGroup aria-label="Colour pair" options={PAIR_OPTIONS} value={pairIndex} onValueChange={setPairIndex} />
            <div className="flex flex-wrap gap-2">
              <ActionButton primary onClick={doSwap} disabled={selectedColour !== pc1 && selectedColour !== pc2}>
                Swap this chain
              </ActionButton>
              <ActionButton onClick={applyFix} disabled={!repair || repair.length === 0}>
                Next swap of a shortest fix
              </ActionButton>
              <ActionButton onClick={reset}>Reset colouring</ActionButton>
            </div>
          </>
        )}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={mode === 'argument' ? `${step} / ${LAST_STEP}` : swaps} label={mode === 'argument' ? 'Step' : 'Swaps made'} />
          <DemoStat value={clashes.length} label="Edges with matching ends" alarming={clashes.length > 0} />
          <DemoStat value={free.length ? free.map((c) => COLOUR_NAMES[c]).join(', ') : 'none'} label="Colours free for v" tone={free.length && !clashes.length ? 'emerald' : undefined} />
        </div>
        <DemoCallout tone={clashes.length || (mode === 'argument' && step === LAST_STEP && !free.length) ? 'rose' : free.length ? 'emerald' : undefined}>
          {mode === 'argument' ? (
            step === 0 ? (
              <>
                The centre vertex v has degree five. The rest of the graph is properly coloured, and v’s neighbours v₁ … v₅ use A, B, C, D, B: all four colours, so v has none left.
                Kempe’s plan is to free colour B with two swaps.
              </>
            ) : step === 1 ? (
              <>
                The A–C chain from v₁ {run.acReaches ? 'reaches' : 'does not reach'} v₃. Together with v it makes a closed loop, which separates v₂ from v₄ in the plane. So the B–D chain
                from v₂ cannot reach v₄.
              </>
            ) : step === 2 ? (
              <>The A–D chain from v₁ {run.adReaches ? 'reaches' : 'does not reach'} v₄, closing a loop that separates v₅ from v₃. So the B–C chain from v₅ cannot reach v₃.</>
            ) : step === 3 ? (
              <>
                Swap B and D on the B–D chain through v₂. It cannot touch v₄, so v₂ becomes D and v₄ stays D. {order === 'sequential' ? 'The swap is made now.' : 'Kempe marks this swap and the next, then makes both.'}
              </>
            ) : step === 4 ? (
              order === 'together' ? (
                <>Swap B and C on the B–C chain through v₅, found in the starting colouring. On its own this swap is safe too, and v₅ would become C.</>
              ) : (
                <>
                  After the first swap the A–D loop through v₁ and v₄ is gone: some of its D vertices became B. The B–C chain from v₅ is computed again and now{' '}
                  {run.chainBCAfter.has(KEMPE_RING[2]) ? 'reaches v₃' : 'misses v₃'}, so swapping it turns v₃ from C to B while v₅ becomes C.
                </>
              )
            ) : order === 'together' ? (
              <>
                Both swaps at once give the rose edge: two vertices joined by an edge, one recoloured by each swap, now share colour {COLOUR_NAMES[shown[clashes[0]?.[0] ?? 0]] ?? 'B'}. Each swap was
                safe alone; together they are not. This is the gap Heawood found in 1890: Kempe argued about the two chains separately and never checked that they could not interfere.
              </>
            ) : (
              <>
                Done one after the other, the colouring stays proper, but v’s neighbours still use all four colours: no colour is free. The second step relied on a loop that the first
                step destroyed. Either way, Kempe’s argument does not prove what it claims.
              </>
            )
          ) : free.length && !clashes.length ? (
            <>
              Colour {free.map((c) => `${COLOUR_NAMES[c]} (${COLOUR_WORDS[c]})`).join(' and ')} is free for v after {swaps} swap{swaps === 1 ? '' : 's'}. On this graph a different sequence works,
              and the theorem is true; what failed was Kempe’s general argument, which has to work on every graph at once.
            </>
          ) : selectedColour !== pc1 && selectedColour !== pc2 ? (
            <>The selected vertex is {COLOUR_NAMES[selectedColour]}, so it has no {COLOUR_NAMES[pc1]}–{COLOUR_NAMES[pc2]} chain. Pick a pair that includes its colour.</>
          ) : (
            <>
              The yellow chain is every vertex reachable from the selected one through {COLOUR_NAMES[pc1]} and {COLOUR_NAMES[pc2]} vertices. Swapping those two colours on it keeps the
              colouring proper, because no vertex outside the chain touches it in either colour. Click a vertex and try to free a colour for v.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Errera’s graph (1921), 17 vertices and 45 edges, with v at the centre. The colouring was found by a computer search for this page; every chain, swap and clash shown is
          computed from it as you go. “Next swap of a shortest fix” follows a breadth-first search over single swaps{repair ? ` (${repair.length} swap${repair.length === 1 ? '' : 's'} from here)` : ''}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
