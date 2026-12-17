'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { minimiseDFA, nthFromLastNFA, subsetConstruction } from '@/lib/computation/automata';
import { FONT, PixelSvg, useInView } from '@/components/CollatzConjecture/shared/chart';
import { INK } from '../shared/palette';

/**
 * The exponential price of determinism, measured: for "the n-th symbol from the end is 1" the NFA
 * has n + 1 states, the subset construction builds 2ⁿ, and minimising that DFA removes none of
 * them. Each n is computed for real, one per chunk, only while the demo is on screen.
 */

interface Row {
  n: number;
  nfa: number;
  dfa: number;
  minimal: number;
}

const MAX_N = 12;

function measure(n: number): Row {
  const nfa = nthFromLastNFA(n);
  const { dfa } = subsetConstruction(nfa, 2 ** MAX_N + 1);
  return { n, nfa: nfa.states, dfa: dfa.states, minimal: minimiseDFA(dfa).dfa.states };
}

export function BlowupDemo({ maxN = MAX_N }: { maxN?: number }) {
  const [target, setTarget] = useState(Math.min(8, maxN));
  const [rows, setRows] = useState<Row[]>([]);
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref);

  useEffect(() => {
    if (!visible || rows.length >= target) return;
    const timer = setTimeout(() => setRows((r) => (r.length < target ? [...r, measure(r.length + 1)] : r)), 0);
    return () => clearTimeout(timer);
  }, [rows, target, visible]);

  const shown = rows.slice(0, target);
  const last = shown[shown.length - 1];
  const measuring = shown.length < target;
  const exact = useMemo(() => shown.every((r) => r.dfa === 2 ** r.n && r.minimal === 2 ** r.n), [shown]);

  let callout: React.ReactNode;
  if (!last) callout = 'Measuring…';
  else if (measuring) callout = `Measured up to n = ${last.n} so far…`;
  else
    callout = (
      <>
        For n = {last.n} the NFA has {last.n + 1} states; the subset construction builds {last.dfa.toLocaleString('en-US')}, and minimisation leaves {last.minimal.toLocaleString('en-US')}.{' '}
        {exact ? `Every row is exactly 2ⁿ: no deterministic machine for this language is smaller.` : 'Some rows differ from 2ⁿ.'} Each extra symbol of lookback adds one NFA state and doubles
        the DFA.
      </>
    );

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-3" style={{ background: INK.background }}>
        <PixelSvg height={(w) => Math.min(300, Math.max(220, w * 0.5))} label={`States needed for the n-th symbol from the end, n = 1 to ${target}`}>
          {(w, h) => {
            const m = { left: 46, right: 10, top: 12, bottom: 34 };
            const plotW = w - m.left - m.right;
            const plotH = h - m.top - m.bottom;
            const yMax = MAX_N;
            const y = (v: number) => m.top + plotH - (Math.log2(Math.max(1, v)) / yMax) * plotH;
            const slot = plotW / target;
            const bar = Math.max(3, Math.min(18, slot * 0.36));
            const ticks = [0, 2, 4, 6, 8, 10, 12];
            return (
              <>
                {ticks.map((t) => (
                  <g key={t}>
                    <line x1={m.left} x2={w - m.right} y1={y(2 ** t)} y2={y(2 ** t)} stroke={INK.grid} />
                    <text x={m.left - 6} y={y(2 ** t) + 4} textAnchor="end" fontSize={FONT.tick} fill={INK.dim}>
                      {(2 ** t).toLocaleString('en-US')}
                    </text>
                  </g>
                ))}
                {Array.from({ length: target }, (_, i) => {
                  const n = i + 1;
                  const r = shown[i];
                  const cx = m.left + slot * (i + 0.5);
                  const showLabel = target <= 8 || n % 2 === 0 || n === 1;
                  return (
                    <g key={n}>
                      {r && (
                        <>
                          <rect x={cx - bar - 1} y={y(r.nfa)} width={bar} height={y(1) - y(r.nfa) + 1} fill={INK.machine} />
                          <rect x={cx + 1} y={y(r.dfa)} width={bar} height={y(1) - y(r.dfa) + 1} fill={INK.stack} />
                        </>
                      )}
                      {showLabel && (
                        <text x={cx} y={h - m.bottom + 15} textAnchor="middle" fontSize={FONT.tick} fill={INK.dim}>
                          {n}
                        </text>
                      )}
                    </g>
                  );
                })}
                <text x={m.left + plotW / 2} y={h - 4} textAnchor="middle" fontSize={FONT.label} fill={INK.dim}>
                  n (how far from the end)
                </text>
                <line x1={m.left} x2={m.left} y1={m.top} y2={m.top + plotH} stroke={INK.axis} />
              </>
            );
          }}
        </PixelSvg>
        <div className="flex flex-wrap gap-4 text-xs" style={{ color: INK.text }}>
          <span>
            <span className="mr-1 inline-block h-2.5 w-2.5" style={{ background: INK.machine }} /> NFA states (n + 1)
          </span>
          <span>
            <span className="mr-1 inline-block h-2.5 w-2.5" style={{ background: INK.stack }} /> DFA states from the subset construction
          </span>
          <span style={{ color: INK.dim }}>Vertical scale doubles at each line.</span>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Measure up to n" value={target} min={1} max={maxN} onValueChange={(v) => setTarget(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={last ? last.nfa : '…'} label={`NFA states, n = ${last?.n ?? '…'}`} />
          <DemoStat value={last ? last.dfa.toLocaleString('en-US') : '…'} label="DFA states built" />
          <DemoStat value={last ? last.minimal.toLocaleString('en-US') : '…'} label="after minimisation" tone={exact && !measuring ? 'emerald' : undefined} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <div className="overflow-x-auto">
          <table className="font-mono text-xs tabular-nums" aria-label="Measured state counts">
            <thead>
              <tr className="text-muted-foreground">
                <th className="px-2 text-right font-normal">n</th>
                <th className="px-2 text-right font-normal">NFA</th>
                <th className="px-2 text-right font-normal">DFA</th>
                <th className="px-2 text-right font-normal">minimal</th>
                <th className="px-2 text-right font-normal">2ⁿ</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.n}>
                  <td className="px-2 text-right">{r.n}</td>
                  <td className="px-2 text-right">{r.nfa}</td>
                  <td className="px-2 text-right">{r.dfa.toLocaleString('en-US')}</td>
                  <td className="px-2 text-right">{r.minimal.toLocaleString('en-US')}</td>
                  <td className="px-2 text-right">{(2 ** r.n).toLocaleString('en-US')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoNote>Each row runs the subset construction and Moore’s minimisation in your browser, one n at a time while the demo is on screen.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
