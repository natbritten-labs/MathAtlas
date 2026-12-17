'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { CodeField } from '@/components/TheoryOfComputation/shared/CodeField';
import { compileAndRun, type ToolchainResult } from '@/lib/computers/toolchain';
import { INK } from '../shared/palette';
import { PRESETS, presetById } from './presets';

/**
 * Compile, assemble and run on the same single-cycle machine as the assembly lessons, and check
 * the machine prints what the interpreter prints. The optimise switch turns on constant folding
 * and immediate operands; both versions are run so their costs can be compared.
 */

const MAX_STEPS = 100_000;

interface Both {
  source: string;
  plain: ToolchainResult;
  opt: ToolchainResult;
}

const build = (source: string): Both => ({
  source,
  plain: compileAndRun(source, false, MAX_STEPS),
  opt: compileAndRun(source, true, MAX_STEPS),
});

const IMMEDIATE = /^\s*(addi|andi|ori|xori|slli|srai) t\d/;
const countLines = (asm: string, re: RegExp) => asm.split('\n').filter((l) => re.test(l)).length;

export function CompileRunDemo() {
  const [preset, setPreset] = useState('constants');
  const [source, setSource] = useState(presetById('constants').source);
  const [optimise, setOptimise] = useState(true);
  const [both, setBoth] = useState<Both>(() => build(presetById('constants').source));
  const shown = optimise ? both.opt : both.plain;
  const stale = source !== both.source;
  const fmt = (n: number) => n.toLocaleString('en-US');
  const out = (s: string) => (s ? s.trim().split('\n').join(', ') : 'nothing');

  let callout: React.ReactNode;
  if (shown.errors.length)
    callout = (
      <>
        Line {shown.errors[0].line}: {shown.errors[0].message}.
      </>
    );
  else if (!shown.machineFinished && !shown.machineError)
    callout = (
      <>
        Still running after {fmt(MAX_STEPS)} instructions, so the run was stopped. The interpreter {shown.interpreterFinished ? 'finished' : 'did not finish either'}: if a program
        loops forever, the compiled code loops forever too.
      </>
    );
  else if (shown.machineError) callout = <>The machine stopped with an error: {shown.machineError}.</>;
  else if (!shown.agree)
    callout = (
      <>
        The machine printed {out(shown.machineOutput)} but the interpreter printed {out(shown.interpreterOutput)}. That would be a compiler bug.
      </>
    );
  else {
    const folded = countLines(both.plain.asm, /^\s*li t\d/) - countLines(both.opt.asm, /^\s*li t\d/);
    const imm = countLines(both.opt.asm, IMMEDIATE) - countLines(both.plain.asm, IMMEDIATE);
    const saved = both.plain.executed - both.opt.executed;
    callout = (
      <>
        The machine printed <strong style={{ color: INK.good }}>{out(shown.machineOutput)}</strong>, the same as the interpreter. {optimise ? 'Optimised' : 'Unoptimised'}, the
        program is {shown.size} instructions and ran {fmt(shown.executed)} of them.{' '}
        {saved > 0 ? (
          <>
            Optimising removed {folded > 0 ? `${folded} constant load${folded === 1 ? '' : 's'}` : 'no constant loads'}
            {imm > 0 ? ` and used ${imm} immediate operand${imm === 1 ? '' : 's'}` : ''}, so {fmt(saved)} fewer instructions ran (
            {Math.round((100 * saved) / Math.max(1, both.plain.executed))}%).
          </>
        ) : (
          <>Here optimising changes nothing that runs: there were no constants to fold.</>
        )}
      </>
    );
  }

  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 md:grid-cols-2" style={{ background: INK.background }}>
        <div className="space-y-2">
          <p className="text-xs" style={{ color: INK.dim }}>
            Output, side by side
          </p>
          <div className="grid grid-cols-2 gap-2 font-mono text-xs">
            <div className="rounded-md p-2" style={{ background: INK.panel }}>
              <div style={{ color: INK.dim }}>Interpreter</div>
              <pre className="whitespace-pre-wrap" style={{ color: INK.text }}>
                {shown.interpreterOutput || '—'}
              </pre>
            </div>
            <div
              className="rounded-md p-2"
              style={{
                background: INK.panel,
                outline: shown.agree ? `1px solid ${INK.good}` : undefined,
              }}
            >
              <div style={{ color: INK.dim }}>RISC-V machine</div>
              <pre className="whitespace-pre-wrap" style={{ color: shown.agree ? INK.good : INK.text }}>
                {shown.machineOutput || '—'}
              </pre>
            </div>
          </div>
          <table className="w-full font-mono text-xs" style={{ color: INK.text }}>
            <thead>
              <tr style={{ color: INK.dim }}>
                <th className="text-left font-normal" />
                <th className="text-right font-normal">size</th>
                <th className="text-right font-normal">executed</th>
              </tr>
            </thead>
            <tbody>
              {(['plain', 'opt'] as const).map((k) => (
                <tr
                  key={k}
                  style={{
                    color: (k === 'opt') === optimise ? INK.machine : INK.dim,
                  }}
                >
                  <td>{k === 'opt' ? 'optimised' : 'unoptimised'}</td>
                  <td className="text-right">{both[k].size}</td>
                  <td className="text-right">{fmt(both[k].executed)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div>
          <p className="mb-1 text-xs" style={{ color: INK.dim }}>
            Generated RISC-V {optimise ? '(optimised)' : '(unoptimised)'}
          </p>
          <pre
            className="max-h-[360px] overflow-auto rounded-md p-2 font-mono text-xs leading-snug"
            style={{ background: INK.panel, color: INK.text }}
            aria-label="Generated assembly"
          >
            {shown.asm.split('\n').map((l, i) => (
              <div
                key={i}
                style={{
                  color: l.endsWith(':') ? INK.machine : optimise && IMMEDIATE.test(l) ? INK.data : undefined,
                }}
              >
                {l || ' '}
              </div>
            ))}
          </pre>
        </div>
      </div>
      <DemoControls>
        <OptionGroup<string>
          aria-label="Example program"
          value={preset}
          onValueChange={(id) => {
            setPreset(id);
            setSource(presetById(id).source);
            setBoth(build(presetById(id).source));
          }}
          options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
        />
        <CodeField label="Program" value={source} onChange={setSource} rows={6} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setBoth(build(source))}>
            Compile and run
          </ActionButton>
          <ToggleButton pressed={optimise} onPressedChange={setOptimise}>
            Optimise
          </ToggleButton>
          {stale && <span className="text-xs text-muted-foreground">The program has changed since the last run.</span>}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={shown.size} label="instructions in the program" />
          <DemoStat value={fmt(shown.executed)} label="instructions executed" />
          <DemoStat value={shown.agree ? 'agree' : shown.errors.length ? 'error' : 'differ'} label="machine vs interpreter" alarming={!shown.agree} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Amber lines use an immediate operand instead of loading a constant. Runs stop after {fmt(MAX_STEPS)} instructions.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
