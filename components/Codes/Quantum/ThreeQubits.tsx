'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fidelity, measureSyndrome, partialFlip, threeQubitState } from '@/lib/codes/qubits';
import { makeRng } from '@/lib/codes/random';
import { Board, Caption, Key, Panels, PixelSvg, percent } from '../shared/Kit';
import { INK } from '../shared/palette';

const NAMES = Array.from({ length: 8 }, (_, i) => i.toString(2).padStart(3, '0'));
const rad = (d: number) => (d * Math.PI) / 180;

function Amplitudes({ state, sent, label }: { state: readonly number[]; sent: readonly number[]; label: string }) {
  return (
    <PixelSvg height={140} label={`${label} ${state.map((v, i) => `${NAMES[i]} ${v.toFixed(2)}`).join(', ')}.`}>
      {(w, h) => {
        const cell = w / 8;
        const mid = h - 18;
        return (
          <>
            <line x1={0} x2={w} y1={mid} y2={mid} stroke={INK.axis} />
            {state.map((v, i) => (
              <g key={i}>
                <rect x={i * cell + 4} width={cell - 8} y={v > 0 ? mid - v * (mid - 16) : mid} height={Math.abs(v) * (mid - 16)} fill={sent[i] ? INK.data : INK.hit} />
                {Math.abs(v) > 0.005 && <text x={(i + 0.5) * cell} y={v > 0 ? mid - v * (mid - 16) - 4 : mid - v * (mid - 16) + 13} textAnchor="middle" fontSize={11} fill={INK.text}>{v.toFixed(2)}</text>}
                <text x={(i + 0.5) * cell} y={h - 3} textAnchor="middle" fontSize={12} fontFamily="monospace" fill={INK.dim}>{NAMES[i]}</text>
              </g>
            ))}
          </>
        );
      }}
    </PixelSvg>
  );
}

/** The three-qubit bit-flip code as an exact state vector: asking about parity turns a small drift into a flip or nothing. */
export function ThreeQubits() {
  const [angle, setAngle] = useState(35);
  const [first, setFirst] = useState(40);
  const [second, setSecond] = useState(0);
  const [stage, setStage] = useState<'drift' | 'ask' | 'repair'>('drift');
  const [asked, setAsked] = useState({ outcome: 0, tries: 0, fresh: false });
  const sent = useMemo(() => threeQubitState(Math.cos(rad(angle)), Math.sin(rad(angle))), [angle]);
  const drifted = useMemo(() => partialFlip(partialFlip(sent, 0, rad(first)), 1, rad(second)), [first, second, sent]);
  const branches = useMemo(() => measureSyndrome(drifted), [drifted]);
  const branch = branches[asked.outcome];
  const quality = branches.map((b) => (b.chance > 1e-12 ? fidelity(b.repaired, sent) : 1));
  const average = branches.reduce((s, b, i) => s + b.chance * quality[i], 0);
  const ask = () => {
    let u = makeRng(asked.tries * 7919 + 3)();
    let outcome = branches.findIndex((b) => (u -= b.chance) < 0);
    if (outcome < 0) outcome = branches.reduce((best, b, i) => (b.chance > branches[best].chance ? i : best), 0);
    setAsked({ outcome, tries: asked.tries + 1, fresh: true });
    setStage('ask');
  };
  const change = (set: (v: number) => void) => (v: number) => {
    set(v);
    // The old answer belongs to a different state.
    setAsked((a) => ({ ...a, fresh: false }));
    setStage('drift');
  };
  const shown = stage === 'drift' ? drifted : stage === 'ask' ? branch.state : branch.repaired;
  const good = quality[asked.outcome] > 0.999;
  const agree = (x: number) => (x ? 'differ' : 'agree');

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div>
            <Caption>First picture: the state that was stored</Caption>
            <Amplitudes state={sent} sent={sent} label="Stored state." />
          </div>
          <div>
            <Caption>Second picture: {stage === 'drift' ? 'after the drift' : stage === 'ask' ? 'after asking whether neighbours agree' : 'after the repair'}</Caption>
            <Amplitudes state={shown} sent={sent} label="State now." />
          </div>
        </Panels>
        <Key items={[[INK.data, 'patterns that belong to the code'], [INK.hit, 'patterns that do not']]} />
        <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          {branches.map((b, i) => (
            <div key={i} className="rounded border p-2" style={{ background: INK.panel, borderColor: stage !== 'drift' && asked.outcome === i ? INK.picked : 'transparent' }}>
              <div>1 and 2 {agree(b.syndrome[0])}, 2 and 3 {agree(b.syndrome[1])}</div>
              <div style={{ color: INK.dim }}>{percent(b.chance)}: {b.fix === null ? 'do nothing' : `flip qubit ${b.fix + 1}`}</div>
            </div>
          ))}
        </div>
      </Board>
      <DemoControls>
        <LabeledSlider label="State to protect: the mixture of 0 and 1" value={angle} displayValue={`${percent(Math.cos(rad(angle)) ** 2)} chance of 0`} min={0} max={90} onValueChange={change(setAngle)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Drift of qubit 1" value={first} displayValue={`${percent(Math.sin(rad(first)) ** 2)} of a flip`} min={0} max={90} onValueChange={change(setFirst)} />
          <LabeledSlider label="Drift of qubit 2" value={second} displayValue={`${percent(Math.sin(rad(second)) ** 2)} of a flip`} min={0} max={90} onValueChange={change(setSecond)} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={ask}>Ask whether neighbours agree</ActionButton>
          <ActionButton disabled={stage !== 'ask'} onClick={() => setStage('repair')}>Make the repair</ActionButton>
        </div>
        <OptionGroup aria-label="Moment shown" value={stage} onValueChange={setStage} options={[{ value: 'drift', label: 'After the drift' }, { value: 'ask', label: 'After asking', disabled: !asked.fresh }, { value: 'repair', label: 'After the repair', disabled: !asked.fresh }]} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={percent(fidelity(shown, sent))} label="match with the stored state now" />
          <DemoStat value={percent(average)} label="average match after repair, over all outcomes" tone="emerald" />
        </div>
        <DemoCallout tone={stage === 'repair' ? (good ? 'emerald' : 'rose') : undefined}>
          {stage === 'drift'
            ? first === 0 && second === 0
              ? 'Nothing has drifted. Move one of the drift sliders.'
              : 'The qubits have drifted part of the way to a flip. That is an error of a continuous amount, which no ordinary code would know how to handle. Ask the question.'
            : stage === 'ask'
              ? branch.fix === null
                ? 'The neighbours agree. The state now holds only patterns with no disagreement: asking the question has pushed any small drift back.'
                : `Now the disagreement is complete. The drift has become exactly one pattern of flips, and the answer points to qubit ${branch.fix + 1}. The question was only about agreement, so it revealed nothing about the stored state.`
              : good
                ? 'The stored state is back, exactly, though nobody ever looked at it.'
                : 'This time two qubits had flipped. The repair flipped the third to match, and the 0 and 1 parts of the state have been exchanged. Two flips are beyond this code.'}
        </DemoCallout>
        <DemoNote>Heights are amplitudes. Their squares are chances. This is an exact calculation with all eight amplitudes, drawn without the complex phase that a real drift would add, which makes no difference to the outcomes here.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
