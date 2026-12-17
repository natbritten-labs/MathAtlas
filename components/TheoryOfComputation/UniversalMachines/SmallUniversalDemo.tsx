'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { FONT, linear, PixelSvg, useWidth } from '@/components/CollatzConjecture/shared/chart';
import { parseTM, TmRun } from '@/lib/computation/turing';
import { WOLFRAM_2_3 } from '@/lib/computation/universal';
import { NOT_UNIVERSAL, SMALL_UTMS, type SmallUtm } from '@/lib/computation/data/small-universal-machines';
import { INK } from '../shared/palette';

/**
 * How small can a universal machine be? Every published small universal machine, plotted by
 * states and symbols (tap one for its source), with the pairs known not to allow one. Below,
 * Wolfram's 2-state 3-symbol machine runs live from a blank tape, one row per step.
 */

const X_MAX = 25;
const Y_MAX = 19;
const SYMBOL_COLOURS = ['', INK.symbol, INK.open];

function wolframRows(steps: number) {
  const run = new TmRun(parseTM(WOLFRAM_2_3));
  const rows: { from: number; cells: string[]; head: number }[] = [];
  const snap = () => {
    const t = run.tapes[0];
    rows.push({ from: -t.origin, cells: [...t.cells], head: t.head });
  };
  snap();
  for (let i = 0; i < steps; i++) {
    run.step();
    snap();
  }
  return rows;
}

function SpaceTime({ steps }: { steps: number }) {
  const rows = useMemo(() => wolframRows(steps), [steps]);
  const [ref, width] = useWidth<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const lo = Math.min(...rows.map((r) => Math.min(r.from, r.head)));
  const hi = Math.max(...rows.map((r) => Math.max(r.from + r.cells.length - 1, r.head)));
  const cols = hi - lo + 1;
  const cell = Math.max(1, Math.min(8, (width - 4) / cols, 520 / rows.length));
  const height = Math.ceil(rows.length * cell) + 4;
  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, width, height);
    const x0 = (width - cols * cell) / 2;
    rows.forEach((r, k) => {
      r.cells.forEach((s, j) => {
        if (s === '0') return;
        ctx.fillStyle = SYMBOL_COLOURS[Number(s)] ?? INK.text;
        ctx.fillRect(x0 + (r.from + j - lo) * cell, 2 + k * cell, cell, cell);
      });
      ctx.fillStyle = INK.current;
      ctx.fillRect(x0 + (r.head - lo) * cell + cell * 0.25, 2 + k * cell + cell * 0.25, Math.max(1, cell * 0.5), Math.max(1, cell * 0.5));
    });
  }, [rows, width, height, cell, cols, lo]);
  return (
    <div ref={ref} style={{ width: '100%' }}>
      <canvas ref={canvas} style={{ width: '100%', height, display: 'block' }} role="img" aria-label={`Wolfram's 2,3 machine from a blank tape, ${steps} steps, one row per step: symbol 1 sky blue, symbol 2 orange, the head yellow.`} />
    </div>
  );
}

export function SmallUniversalDemo() {
  const [picked, setPicked] = useState<SmallUtm>(SMALL_UTMS[0]);
  const [steps, setSteps] = useState(300);

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(380, Math.max(300, w * 0.6))} label="Small universal Turing machines by number of states and symbols. Amber: standard machines; violet: weakly universal; rose squares: pairs known to allow no universal machine.">
          {(w, h) => {
            const box = { left: 40, right: w - 10, top: 26, bottom: h - 34 };
            const x = linear(0.5, X_MAX + 0.5, box.left, box.right);
            const y = linear(1.5, Y_MAX + 0.5, box.bottom, box.top);
            const cw = (box.right - box.left) / X_MAX;
            const ch = (box.bottom - box.top) / (Y_MAX - 1);
            const xt = [1, 5, 10, 15, 20, 25];
            const yt = [2, 6, 10, 14, 18];
            return (
              <g>
                {xt.map((t) => (
                  <g key={`x${t}`}>
                    <line x1={x(t)} x2={x(t)} y1={box.top} y2={box.bottom} stroke={INK.grid} />
                    <text x={x(t)} y={box.bottom + 14} fontSize={FONT.tick} fill={INK.dim} textAnchor="middle">
                      {t}
                    </text>
                  </g>
                ))}
                {yt.map((t) => (
                  <g key={`y${t}`}>
                    <line x1={box.left} x2={box.right} y1={y(t)} y2={y(t)} stroke={INK.grid} />
                    <text x={box.left - 5} y={y(t) + 4} fontSize={FONT.tick} fill={INK.dim} textAnchor="end">
                      {t}
                    </text>
                  </g>
                ))}
                <text x={(box.left + box.right) / 2} y={h - 4} fontSize={FONT.label} fill={INK.text} textAnchor="middle">
                  states
                </text>
                <text x={box.left + 4} y={14} fontSize={FONT.label} fill={INK.text}>
                  symbols
                </text>
                {/* One state: never universal (Hermann 1968). */}
                <rect x={x(1) - cw / 2} y={box.top} width={cw} height={box.bottom - box.top} fill={INK.reject} opacity={0.16} />
                {NOT_UNIVERSAL.map((p) => (
                  <rect key={`${p.states},${p.symbols}`} x={x(p.states) - cw / 2} y={y(p.symbols) - ch / 2} width={cw} height={ch} fill={INK.reject} opacity={0.35} />
                ))}
                {SMALL_UTMS.map((m, k) => {
                  const on = m === picked;
                  const r = Math.max(6, Math.min(9, cw * 0.45));
                  return (
                    <g key={k} onClick={() => setPicked(m)} style={{ cursor: 'pointer' }}>
                      <circle cx={x(m.states)} cy={y(m.symbols)} r={r + 6} fill="transparent" />
                      <circle cx={x(m.states)} cy={y(m.symbols)} r={r} fill={m.kind === 'standard' ? INK.data : INK.stack} opacity={0.85} stroke={on ? INK.current : 'none'} strokeWidth={2.5} />
                    </g>
                  );
                })}
              </g>
            );
          }}
        </PixelSvg>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose a machine">
          {SMALL_UTMS.map((m, k) => (
            <button
              key={k}
              type="button"
              onClick={() => setPicked(m)}
              className="rounded border px-1.5 py-0.5 font-mono text-xs"
              style={{ borderColor: m === picked ? INK.current : INK.grid, color: m.kind === 'standard' ? INK.data : INK.stack }}
              aria-pressed={m === picked}
            >
              ({m.states},{m.symbols})
            </button>
          ))}
        </div>
        <div className="text-xs" style={{ color: INK.dim }}>
          Wolfram’s 2,3 machine from a blank tape, one row per step: 1 sky blue, 2 orange, the head yellow
        </div>
        <SpaceTime steps={steps} />
      </div>
      <DemoControls>
        <LabeledSlider label="Steps of Wolfram’s 2,3 machine" value={steps} min={20} max={1500} step={10} onValueChange={(v) => setSteps(Math.round(v))} />
        <DemoCallout tone={picked.kind === 'standard' ? 'amber' : 'violet'}>
          {picked.kind === 'standard'
            ? `${picked.who} (${picked.year}): a universal machine with ${picked.states} states and ${picked.symbols} symbols, ${picked.states * picked.symbols} entries in its table at most. It starts from a finite input on a blank tape and halts when its simulation does. ${picked.who === 'Minsky' ? 'Minsky built it by simulating tag systems, which he and John Cocke had shown universal.' : ''}`
            : picked.states === 2 && picked.symbols === 3
              ? 'Wolfram’s 2,3 machine, the run below. Stephen Wolfram offered $25,000 in May 2007 for a proof that it is universal or is not; Alex Smith, then an undergraduate at Birmingham, was awarded it on 24 October 2007. His construction starts the machine on an infinite tape that is not periodic, prepared by a simpler, non-universal process, and the machine never halts. Vaughan Pratt objected that the same kind of starting tape would let a linear bounded automaton, a machine known not to be universal, pass as universal; Smith replied that his machine restarts its computation automatically, with no outside help. The proof was published in Complex Systems in 2020.'
              : `${picked.who} (${picked.year}): weakly universal with ${picked.states} states and ${picked.symbols} symbols. “Weakly” means the tape outside the input holds a fixed pattern repeated for ever, rather than blanks; these machines simulate the cellular automaton Rule 110.`}
        </DemoCallout>
        <DemoNote>
          Data: T. Neary and D. Woods, “The complexity of small universal Turing machines: a survey” (arXiv:1110.2230, 2011), and the papers it cites; Wolfram’s rule table from
          wolframscience.com. The shaded column and squares are proved non-universal, with one table entry reserved for halting.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
