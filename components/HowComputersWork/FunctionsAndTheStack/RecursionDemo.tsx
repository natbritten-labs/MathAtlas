'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, PixelSvg, useLoop } from '@/components/CollatzConjecture/shared/chart';
import { STACK_TOP, assemble } from '@/lib/computers/assembler';
import { CallTracker, frameExtents, withArgument, type CallEvent } from '@/lib/computers/callstack';
import { createMachine, load, step, type Machine } from '@/lib/computers/cpu';
import { FACTORIAL_RECURSIVE, FIB_RECURSIVE } from '@/lib/computers/programs';
import { INK } from '../shared/palette';
import { num } from '../shared/format';

/**
 * Recursion on the real machine: each call pushes a frame (its return address and its n, and for
 * Fibonacci the caller's s0) and each return pops it. The frames are drawn from the top of memory
 * downward as the stack grows, with the depth traced over time underneath.
 */

type Which = 'fact' | 'fib';

const PROGRAMS: Record<
  Which,
  {
    label: string;
    source: string;
    fn: string;
    max: number;
    start: number;
    words: Record<number, string>;
  }
> = {
  fact: {
    label: 'Factorial',
    source: FACTORIAL_RECURSIVE.source,
    fn: 'fact',
    max: 10,
    start: 5,
    words: { 4: 'ra', 0: 'n' },
  },
  fib: {
    label: 'Fibonacci',
    source: FIB_RECURSIVE.source,
    fn: 'fib',
    max: 12,
    start: 5,
    words: { 8: 'ra', 4: 's0', 0: 'n' },
  },
};

const MAX_STEPS = 200_000;

interface Sim {
  m: Machine;
  tracker: CallTracker;
  last: CallEvent | null;
}

const hex = (a: number) => `0x${(a >>> 0).toString(16)}`;

export function RecursionDemo() {
  const [which, setWhich] = useState<Which>('fact');
  const [n, setN] = useState(PROGRAMS.fact.start);
  const [playing, setPlaying] = useState(false);
  const [, setVersion] = useState(0);
  const [epoch, setEpoch] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const spec = PROGRAMS[which];
  const program = useMemo(() => assemble(withArgument(spec.source, n)), [spec, n]);
  const labels = useMemo(() => new Map([...program.labels.entries()].map(([k, a]) => [a, k])), [program]);
  const sim = useMemo<Sim>(
    () => ({
      m: createMachine(program),
      tracker: new CallTracker(labels),
      last: null,
    }),
    // epoch is a deliberate dependency: bumping it resets the machine.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [program, labels, epoch],
  );
  const m = sim.m;

  const advance = (untilEvent: boolean, budget = 5000) => {
    for (let k = 0; k < budget && !m.halted && m.steps < MAX_STEPS; k++) {
      const r = step(m);
      const e = sim.tracker.observe(r, m.regs[2], m.regs[10]);
      if (e) sim.last = e;
      if (untilEvent && e) break;
    }
    if (m.halted) setPlaying(false);
    setVersion((v) => v + 1);
  };

  const acc = useRef(0);
  useLoop(ref, playing && !m.halted, (dt) => {
    acc.current += dt;
    if (acc.current < 0.35) return;
    acc.current = 0;
    advance(true);
  });

  const reset = () => {
    setPlaying(false);
    setEpoch((e) => e + 1);
  };

  const sp = m.regs[2];
  const frames = frameExtents(sim.tracker.frames, sp);
  const t = sim.tracker;
  const last = sim.last;
  const callName = (e: CallEvent) => `${spec.fn}(${e.frame.arg})`;

  let callout: React.ReactNode;
  if (m.halted)
    callout = (
      <>
        {spec.fn}({n}) = <strong style={{ color: INK.good }}>{num(m.regs[10])}</strong> after {m.steps.toLocaleString('en-US')} instructions and {t.calls} calls. The stack was never
        more than <strong>{t.maxDepth}</strong> frames deep ({t.maxDepth * (which === 'fact' ? 8 : 12)} bytes)
        {which === 'fib'
          ? `: the calls form a tree with ${t.calls} nodes, but only one path of it, at most ${t.maxDepth} long, is ever on the stack at once.`
          : ': one frame per pending multiplication.'}
      </>
    );
  else if (!last)
    callout = (
      <>
        Press Next call or return. Each call to {spec.fn} moves sp down by {which === 'fact' ? 8 : 12} bytes and stores {Object.values(spec.words).join(', ')} there, because the
        call it makes next will overwrite ra and a0 in the registers.
      </>
    );
  else if (last.kind === 'call')
    callout = (
      <>
        {callName(last)} called from {hex(last.pc)}. {t.frames.length} call
        {t.frames.length === 1 ? ' is' : 's are'} now waiting for answers, each with its own frame: the deeper frames hold the n values the multiplications{' '}
        {which === 'fib' ? 'and additions ' : ''}will need on the way back up.
      </>
    );
  else
    callout = (
      <>
        {callName(last)} returned <strong>{num(m.regs[10])}</strong> to {hex(last.target)} and its frame is gone: sp is back to {hex(sp)}. The caller finds its own n still on the stack,
        exactly where it left it.
      </>
    );

  const ROW = 24;
  const stackH = 34 + Math.max(1, spec.max) * ROW;
  const trace = t.depthTrace;

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-3" style={{ background: INK.background }}>
        <PixelSvg height={stackH} label="The stack, top of memory first, one box per active call">
          {(w) => (
            <g fontFamily="ui-monospace, monospace" fontSize={FONT.tick}>
              <text x={4} y={14} fill={INK.dim}>
                {hex(STACK_TOP)} top of memory{w < 440 ? ' ↓' : ' ↓ stack grows down'}
              </text>
              {frames.map((f, k) => {
                const y = 24 + k * ROW;
                const newest = k === frames.length - 1;
                const words: string[] = [];
                for (let a = f.low; a < f.high; a += 4) {
                  const name = spec.words[a - f.low];
                  const v = load(m.mem, a, 4, true);
                  if (name && v !== null) words.push(`${name}=${name === 'ra' ? hex(v) : v}`);
                }
                return (
                  <g key={k}>
                    <rect
                      x={2}
                      y={y}
                      width={w - 4}
                      height={ROW - 3}
                      rx={4}
                      fill={newest ? 'rgba(192, 132, 252, 0.28)' : INK.panelLight}
                      stroke={newest ? INK.machine : INK.machineDim}
                    />
                    <text x={10} y={y + 15} fill={INK.text} fontSize={FONT.label}>
                      {spec.fn}({f.frame.arg})
                    </text>
                    <text x={Math.min(110, w * 0.3)} y={y + 15} fill={INK.dim}>
                      {words.length ? words.join('  ') : f.high === f.low ? 'nothing pushed' : ''}
                    </text>
                    {w > 420 && (
                      <text x={w - 10} y={y + 15} fill={INK.dim} textAnchor="end">
                        {hex(f.low)}–{hex(f.high)}
                      </text>
                    )}
                  </g>
                );
              })}
              {!frames.length && (
                <text x={10} y={40} fill={INK.dim}>
                  {m.halted ? 'Every frame has been popped.' : 'No calls in progress.'}
                </text>
              )}
              <text x={w - 6} y={14} fill={INK.selected} textAnchor="end">
                sp = {hex(sp)}
              </text>
            </g>
          )}
        </PixelSvg>
        <PixelSvg height={70} label="Depth of the stack over time">
          {(w, h) => {
            const len = Math.max(trace.length, 1);
            const maxD = Math.max(spec.max, 1);
            const pts = trace.map((d, i) => `${(4 + (i / len) * (w - 8)).toFixed(1)},${(h - 14 - (d / maxD) * (h - 24)).toFixed(1)}`);
            return (
              <g>
                <text x={4} y={11} fontSize={FONT.tick} fill={INK.dim}>
                  depth over time ({trace.length.toLocaleString('en-US')} instructions
                  {trace.length >= 4000 ? ', first 4,000 shown' : ''})
                </text>
                <line x1={4} x2={w - 4} y1={h - 14} y2={h - 14} stroke={INK.axis} />
                {pts.length > 1 && <polyline points={pts.join(' ')} fill="none" stroke={INK.machine} strokeWidth={1.5} />}
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup<Which>
          aria-label="Function"
          value={which}
          onValueChange={(v) => {
            setWhich(v);
            setN(PROGRAMS[v].start);
            setPlaying(false);
          }}
          options={(Object.keys(PROGRAMS) as Which[]).map((k) => ({
            value: k,
            label: PROGRAMS[k].label,
          }))}
        />
        <LabeledSlider label={`n, the argument of ${spec.fn}`} value={n} min={1} max={spec.max} onValueChange={(v) => setN(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => advance(true)} disabled={m.halted}>
            Next call or return
          </ActionButton>
          <ActionButton onClick={() => advance(false, 1)} disabled={m.halted}>
            Step one instruction
          </ActionButton>
          <ActionButton onClick={() => setPlaying((p) => !p)} disabled={m.halted}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => advance(false, MAX_STEPS)} disabled={m.halted}>
            Run to the end
          </ActionButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-4 gap-3">
          <DemoStat value={t.frames.length} label="depth now" />
          <DemoStat value={t.maxDepth} label="deepest" />
          <DemoStat value={t.calls} label="calls" />
          <DemoStat value={m.steps.toLocaleString('en-US')} label="instructions" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The programs are the ones in the machine-code examples, with n written into their first line. RV32I has no multiply instruction, so factorial multiplies by adding.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
