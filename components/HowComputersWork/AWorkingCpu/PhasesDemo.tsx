'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { WordField } from '@/components/TheoryOfComputation/shared/CodeField';
import { SETUP_REGISTERS, instructionPhases, runSingle, type PhaseId } from '@/lib/computers/phases';
import { DatapathDiagram } from '../shared/DatapathDiagram';
import { EncodedWord } from '../shared/machine';
import { INK } from '../shared/palette';

/**
 * One instruction, slowed down: fetch, decode, execute, memory, write-back and the PC update,
 * each with its register-transfer description and only its own wires lit. The instruction runs
 * on the real single-cycle machine with a few registers set up first.
 */

const PRESETS = ['add a0, t1, t2', 'addi a0, t1, -3', 'lw a0, 4(t0)', 'sw t2, 8(t0)', 'beq t1, t2, 16', 'jal ra, 12'];

export function PhasesDemo() {
  const [text, setText] = useState('lw a0, 4(t0)');
  const [phase, setPhase] = useState<PhaseId>('fetch');
  const { record, error } = useMemo(() => runSingle(text), [text]);
  const phases = useMemo(() => instructionPhases(record), [record]);
  const k = Math.max(0, phases.findIndex((p) => p.id === phase));
  const p = phases[k];

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <DatapathDiagram record={record} wires={p ? p.wires : new Set()} label={p ? `The datapath during ${p.title.toLowerCase()}` : 'The datapath'} />
        {p && (
          <div className="space-y-1">
            <p className="text-sm font-semibold" style={{ color: p.active ? INK.machine : INK.dim }}>
              {k + 1}. {p.title}
              {p.active ? '' : ' (nothing to do)'}
            </p>
            {p.rtl.map((line) => (
              <p key={line} className="font-mono text-sm" style={{ color: p.active ? INK.text : INK.dim }}>
                {line}
              </p>
            ))}
            {p.id === 'decode' && record && <EncodedWord word={record.word} />}
          </div>
        )}
      </div>
      <DemoControls>
        <WordField label="One instruction" value={text} onChange={setText} error={error} />
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((s) => (
            <ActionButton key={s} onClick={() => setText(s)}>
              <span className="font-mono">{s}</span>
            </ActionButton>
          ))}
        </div>
        {phases.length > 0 && (
          <>
            <OptionGroup<PhaseId> aria-label="Phase" value={phase} onValueChange={setPhase} options={phases.map((x) => ({ value: x.id, label: x.title }))} />
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={() => setPhase(phases[Math.max(0, k - 1)].id)} disabled={k === 0}>
                Previous phase
              </ActionButton>
              <ActionButton primary onClick={() => setPhase(phases[Math.min(phases.length - 1, k + 1)].id)} disabled={k === phases.length - 1}>
                Next phase
              </ActionButton>
            </div>
          </>
        )}
        <DemoCallout>{p ? p.detail : 'Type an instruction, such as add a0, t1, t2, or pick one of the buttons.'}</DemoCallout>
        <DemoNote>
          Before the instruction runs:{' '}
          {Object.entries(SETUP_REGISTERS)
            .map(([name, v]) => `${name} = ${name === 't0' ? `0x${v.toString(16)}` : v}`)
            .join(', ')}
          , and memory at 0x2000 holds the words 40, 41, 42, 43. In the real circuit all six phases happen within one clock cycle, as the signals flow through.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
