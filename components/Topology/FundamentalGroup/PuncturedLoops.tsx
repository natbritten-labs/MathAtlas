'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { LETTERS, exponentSums, formatF, freeReduce, lassoLoop, loopWord, parseF, reductionSteps, sameWord, type FWord } from '@/lib/topology/freeGroup';
import type { Pt } from '@/lib/topology/plane-curves';
import { INK } from '../shared/palette';

/**
 * Draw two loops in a plane with holes. Each loop's word is read from its crossings of the rays
 * above the holes, reduced one cancellation at a time, and the two reduced words are compared.
 */

export const GEN_COLOURS = ['#34d399', '#f472b6', '#fb923c'];
const BASE: Pt = [0.05, -0.85];
const LAYOUTS: Record<number, Pt[]> = {
  1: [[0, 0.05]],
  2: [
    [-0.38, 0],
    [0.38, 0.05],
  ],
  3: [
    [-0.55, 0],
    [0, 0.1],
    [0.55, 0],
  ],
};
const MAX_POINTS = 700;

const EXAMPLES: { label: string; a: string; b: string; n: number }[] = [
  { label: 'ab and ba', a: 'ab', b: 'ba', n: 2 },
  { label: 'aba⁻¹b⁻¹ and nothing', a: 'aba⁻¹b⁻¹', b: '', n: 2 },
  { label: 'abb⁻¹a⁻¹ and nothing', a: 'abb⁻¹a⁻¹', b: '', n: 2 },
  { label: 'a² and a', a: 'aa', b: 'a', n: 1 },
  { label: 'bcb⁻¹ and c', a: 'bcb⁻¹', b: 'c', n: 3 },
];

function Reduction({ word, colour, name }: { word: FWord; colour: string; name: string }) {
  const steps = reductionSteps(word, 40);
  const shown = steps.length > 6 ? [...steps.slice(0, 3), null, ...steps.slice(-2)] : steps;
  return (
    <div className="min-w-0 space-y-0.5 font-mono text-xs">
      <div className="font-sans text-[11px] text-muted-foreground">
        Loop <span style={{ color: colour }}>{name}</span>
      </div>
      {shown.map((s, i) =>
        s === null ? (
          <div key={i} className="text-muted-foreground">
            …
          </div>
        ) : (
          <div key={i} className="break-all">
            {s.word.length === 0
              ? 'e'
              : s.word.map((x, k) => (
                  <span key={k} style={{ color: GEN_COLOURS[x.g], textDecoration: k === s.cancelAt || k === s.cancelAt + 1 ? 'line-through' : undefined, opacity: k === s.cancelAt || k === s.cancelAt + 1 ? 0.6 : 1 }}>
                    {LETTERS[x.g]}
                    {x.e === -1 ? '⁻¹' : ''}
                  </span>
                ))}
          </div>
        ),
      )}
    </div>
  );
}

export function PuncturedLoops() {
  const [n, setN] = useState(2);
  const [loops, setLoops] = useState<[Pt[], Pt[]]>(() => {
    const P = LAYOUTS[2];
    return [lassoLoop(parseF('ab')!, P, BASE), lassoLoop(parseF('ba')!, P, BASE)];
  });
  const [active, setActive] = useState<0 | 1>(0);
  const [stroke, setStroke] = useState<Pt[] | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const P = LAYOUTS[n];

  const read = useMemo(() => loops.map((l) => (l.length > 1 ? loopWord(l, P) : { word: [] as FWord, crossings: [] })), [loops, P]);
  const reduced = read.map((r) => freeReduce(r.word));
  const same = sameWord(reduced[0], reduced[1]);
  const sumsA = exponentSums(reduced[0], n);
  const sumsB = exponentSums(reduced[1], n);
  const sameSums = sumsA.every((x, i) => x === sumsB[i]);

  const toWorld = (e: React.PointerEvent<SVGSVGElement>): Pt | null => {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box || !box.width) return null;
    const x = ((e.clientX - box.left) / box.width) * 2.2 - 1.1;
    const y = -(((e.clientY - box.top) / box.height) * 2.2 - 1.1);
    return Number.isFinite(x) && Number.isFinite(y) ? [Math.max(-1.05, Math.min(1.05, x)), Math.max(-1.05, Math.min(1.05, y))] : null;
  };
  const down = (e: React.PointerEvent<SVGSVGElement>) => {
    const p = toWorld(e);
    if (!p) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setStroke([BASE, p]);
  };
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!stroke || e.buttons === 0) return;
    const p = toWorld(e);
    if (!p) return;
    const last = stroke[stroke.length - 1];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) > 0.02 && stroke.length < MAX_POINTS) setStroke([...stroke, p]);
  };
  const up = () => {
    if (stroke && stroke.length > 2) {
      const closed = [...stroke, BASE];
      setLoops((l) => (active === 0 ? [closed, l[1]] : [l[0], closed]));
    }
    setStroke(null);
  };

  const example = (k: number) => {
    const ex = EXAMPLES[k];
    const Pn = LAYOUTS[ex.n];
    setN(ex.n);
    setLoops([lassoLoop(parseF(ex.a)!, Pn, BASE), ex.b ? lassoLoop(parseF(ex.b)!, Pn, BASE) : [BASE]]);
  };

  const line = (l: Pt[]) => l.map((q) => `${q[0]},${-q[1]}`).join(' ');
  const wordStr = (w: FWord) => formatF(w);

  let callout: string;
  if (same)
    callout = `Both loops reduce to ${wordStr(reduced[0])}, so they are homotopic: one can be deformed into the other without crossing a hole.${reduced[0].length === 0 ? ' The empty word e means the loop can be shrunk to the base point.' : ''}`;
  else if (sameSums)
    callout = `The reduced words ${wordStr(reduced[0])} and ${wordStr(reduced[1])} differ, so the loops are not homotopic, even though each goes round every hole the same net number of times (${sumsA.map((x, i) => `${LETTERS[i]}: ${x}`).join(', ')}). Order matters: the fundamental group is not commutative.`;
  else callout = `The reduced words ${wordStr(reduced[0])} and ${wordStr(reduced[1])} differ, so no deformation takes one loop to the other.`;

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[1fr_16rem]">
        <div className="p-3">
          <svg
            ref={svgRef}
            viewBox="-1.1 -1.1 2.2 2.2"
            width="100%"
            style={{ maxWidth: 420, display: 'block', margin: '0 auto', touchAction: 'none' }}
            role="img"
            aria-label={`A plane with ${n} hole${n === 1 ? '' : 's'}, the rays above them, and two loops from the base point. Drag to draw a loop.`}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
          >
            <rect x={-1.1} y={-1.1} width={2.2} height={2.2} fill={INK.background} rx={0.04} />
            {P.map((p, g) => (
              <line key={g} x1={p[0]} y1={-p[1]} x2={p[0]} y2={-1.1} stroke={GEN_COLOURS[g]} strokeWidth={0.012} strokeDasharray="0.04 0.03" strokeOpacity={0.8} />
            ))}
            {[1, 0].map((k) => (
              <polyline key={k} points={line(loops[k])} fill="none" stroke={k === 0 ? INK.path : INK.image} strokeWidth={0.018} strokeOpacity={active === k ? 1 : 0.55} strokeLinejoin="round" />
            ))}
            {stroke && <polyline points={line(stroke)} fill="none" stroke={active === 0 ? INK.path : INK.image} strokeWidth={0.02} strokeDasharray="0.03 0.02" />}
            {read[active].crossings.map((c, i) => (
              <circle key={i} cx={c.at[0]} cy={-c.at[1]} r={0.022} fill={GEN_COLOURS[c.gen.g]} />
            ))}
            {P.map((p, g) => (
              <g key={g}>
                <circle cx={p[0]} cy={-p[1]} r={0.045} fill={INK.background} stroke={GEN_COLOURS[g]} strokeWidth={0.02} />
                <text x={p[0] + 0.07} y={-p[1] + 0.04} fontSize={0.1} fill={GEN_COLOURS[g]} fontStyle="italic">
                  {LETTERS[g]}
                </text>
              </g>
            ))}
            <circle cx={BASE[0]} cy={-BASE[1]} r={0.04} fill={INK.highlight} />
          </svg>
        </div>
        <div className="space-y-3 p-4">
          <Reduction word={read[0].word} colour={INK.path} name="1 (sky)" />
          <Reduction word={read[1].word} colour={INK.image} name="2 (amber)" />
          <DemoStat value={same ? 'homotopic' : 'not homotopic'} label="Compare the reduced words" tone={same ? 'emerald' : 'rose'} />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup aria-label="Holes" options={[1, 2, 3].map((k) => ({ value: k, label: `${k} hole${k === 1 ? '' : 's'}` }))} value={n} onValueChange={setN} />
          <OptionGroup
            aria-label="Loop to draw"
            options={[
              { value: 0, label: 'Draw loop 1' },
              { value: 1, label: 'Draw loop 2' },
            ]}
            value={active}
            onValueChange={(v) => setActive(v as 0 | 1)}
          />
          <ActionButton onClick={() => setLoops((l) => (active === 0 ? [[BASE], l[1]] : [l[0], [BASE]]))}>Clear this loop</ActionButton>
        </div>
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((ex, k) => (
            <ActionButton key={k} onClick={() => example(k)}>
              {ex.label}
            </ActionButton>
          ))}
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Drag anywhere to draw; the loop starts and ends at the yellow base point. Crossing the dashed ray above a hole from right to left writes its letter, left to right its
          inverse. Struck-through pairs cancel.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
