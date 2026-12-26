'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ballGate, BLOCK_RULES, GATE_EXITS, GATE_STEPS, gateReads, stepBlocks } from '@/lib/cellular-automata/blocks';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, GROUND, INK, LabeledSlider, PlayButtons, ToggleButton, disc, label, rgb, useStepper, useStill, type Rgb } from '../shared/Kit';

const N = 56;
const COLOURS: Rgb[] = [GROUND, rgb(INK.live), [58, 48, 28]];
const film = (a: boolean, b: boolean) => {
  const g = ballGate(a, b);
  const out = [g.cells.slice()];
  while (out.length <= GATE_STEPS) {
    stepBlocks(g, BLOCK_RULES.billiard);
    out.push(g.cells.slice());
  }
  return { frames: out, reads: gateReads(g) };
};
const CASES = [[false, false], [false, true], [true, false], [true, true]] as const;

export function BallGate() {
  const all = useMemo(() => CASES.map(([a, b]) => film(a, b)), []);
  const [a, setA] = useState(true);
  const [b, setB] = useState(true);
  const [step, setStep] = useState(20);
  const [way, setWay] = useState(1);
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const box = useRef<HTMLDivElement>(null);
  const live = useRef(step);
  live.current = step;
  const end = way > 0 ? GATE_STEPS : 0;
  useStepper(12, running && step !== end, box, () => { if (live.current !== end) live.current += way; }, () => setStep(live.current), 3);
  const now = all[(a ? 2 : 0) + (b ? 1 : 0)];
  const cells = useMemo(() => {
    // The track so far stays faintly visible.
    const out = new Uint8Array(N * N);
    for (let t = 0; t <= step; t++) now.frames[t].forEach((v, i) => { if (v) out[i] = 2; });
    now.frames[step].forEach((v, i) => { if (v) out[i] = 1; });
    return out;
  }, [now, step]);
  const arrived = step === GATE_STEPS;
  return (
    <DemoFrame>
      <div className="mx-auto w-full max-w-[520px]">
        <CellBoard width={N} height={N} read={() => cells} colours={COLOURS} redraw={cells} label="Two balls of two cells each on their way through a gate" boxRef={box} overlay={(ctx, cell, w) => {
          GATE_EXITS.forEach((e, i) => {
            const y = (e.cells[0][1] + e.cells[1][1] + 1) * 0.5 * cell;
            const on = arrived && now.reads[i];
            const x = w - 16;
            disc(ctx, x, y + (i === 1 ? cell * 7 : i === 2 ? -cell * 7 : 0), 7, on ? INK.live : '#334155');
            label(ctx, e.says, x - 13, y + (i === 1 ? cell * 7 : i === 2 ? -cell * 7 : 0), on ? '#fff' : INK.dim, 'right');
          });
          label(ctx, 'A', 6, cell * 3.2, a ? INK.live : INK.dim, 'left', '600 15px ui-sans-serif, system-ui, sans-serif');
          label(ctx, 'B', 6, cell * 53.6, b ? INK.live : INK.dim, 'left', '600 15px ui-sans-serif, system-ui, sans-serif');
        }} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={a} onPressedChange={setA}>{a ? 'A: a ball' : 'A: no ball'}</ToggleButton>
          <ToggleButton pressed={b} onPressedChange={setB}>{b ? 'B: a ball' : 'B: no ball'}</ToggleButton>
        </div>
        <LabeledSlider label="Step" min={0} max={GATE_STEPS} value={step} onValueChange={(v) => { setStep(v); setRunning(false); }} />
        <PlayButtons running={running && step !== end} onToggle={() => { if (step === end) setStep(way > 0 ? 0 : GATE_STEPS); setRunning(step === end || !running); }}>
          <ActionButton onClick={() => { setWay(-way); setRunning(true); }}>{way > 0 ? 'Run it backwards' : 'Run it forwards'}</ActionButton>
        </PlayButtons>
        <div className="overflow-x-auto">
          <table className="text-center text-sm">
            <thead><tr className="text-xs text-muted-foreground"><th className="px-3 py-1 font-normal">A</th><th className="px-3 font-normal">B</th><th className="px-3 font-normal">B and not A</th><th className="px-3 font-normal">A and B</th><th className="px-3 font-normal">A and not B</th></tr></thead>
            <tbody>
              {CASES.map(([p, q], i) => (
                <tr key={i} className={`border-t font-mono ${p === a && q === b ? 'text-amber-300' : ''}`}>
                  <td className="py-1">{+p}</td><td>{+q}</td><td>{+all[i].reads[0]}</td><td>{+all[i].reads[1]}</td><td>{+all[i].reads[3]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          {a && b ? 'Both balls come in, bounce off each other and leave on the inner tracks. A ball on an inner track means “A and B”.' : a || b ? `Only ${a ? 'A' : 'B'} comes in. With nothing to hit, the ball goes straight on and leaves on an outer track.` : 'No balls, no signal. Everything stays 0.'}
          {' '}From the balls that come out you can always tell which went in, so no information is lost.
        </DemoCallout>
        <DemoNote>This is Norman Margolus’s rule of 1984, run on every cell. The table is read from the finished runs. The two inner exits always agree. A ball is two cells, one behind the other.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
