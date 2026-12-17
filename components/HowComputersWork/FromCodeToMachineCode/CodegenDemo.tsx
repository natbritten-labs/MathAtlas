'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { CodeField } from '@/components/TheoryOfComputation/shared/CodeField';
import { compile } from '@/lib/computers/compiler';
import { INK, seriesColour } from '../shared/palette';
import { PRESETS, presetById } from './presets';

/**
 * Code generation, statement by statement. Each source line and the assembly it became share a
 * colour; tap a line on either side to pick it out. The table shows where the naive register
 * allocator put each variable.
 */

export function CodegenDemo() {
  const [preset, setPreset] = useState('sum');
  const [source, setSource] = useState(presetById('sum').source);
  const [line, setLine] = useState<number | null>(4);
  const compiled = useMemo(() => compile(source), [source]);
  const lines = source.split('\n');
  const colourOf = (l: number | null) => (l === null ? INK.dim : seriesColour(l - 1));
  const asm = compiled.asm;
  const instructions = asm.filter((a) => !a.text.endsWith(':'));
  const forLine = line === null ? [] : instructions.filter((a) => a.line === line);
  const stmtText = line !== null ? (lines[line - 1] ?? '').trim() : '';
  const error = compiled.errors[0];

  let callout: React.ReactNode;
  if (error)
    callout = (
      <>
        Line {error.line}: {error.message}.
      </>
    );
  else if (line === null || !forLine.length)
    callout = (
      <>
        {instructions.length} instructions for {lines.filter((l) => l.trim()).length} lines of source. Tap a line on either side to see which instructions it became. Lines with
        only a brace produce nothing.
      </>
    );
  else {
    const loads = forLine.filter((a) => /^(li|mv) t\d, /.test(a.text)).length;
    const branch = forLine.find((a) => /^(beq|bne|blt|bge|beqz|bnez|j) /.test(a.text));
    callout = (
      <>
        <code>{stmtText}</code> became <strong>{forLine.length}</strong> instruction{forLine.length === 1 ? '' : 's'}. {loads} of them only copy a variable or a constant into a
        temporary register, because this compiler evaluates every expression into t0, t1, … as if they were a stack.
        {branch && (
          <>
            {' '}
            The condition becomes a branch on the opposite test (<code>{branch.text.split(',')[0]}</code>…): jump past the body when the condition is false.
          </>
        )}
        {forLine.some((a) => a.text === 'call __mul') && <> RV32I has no multiply instruction, so * calls a shift-and-add routine appended to the program.</>}
      </>
    );
  }

  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 md:grid-cols-2" style={{ background: INK.background }}>
        <div>
          <p className="mb-1 text-xs" style={{ color: INK.dim }}>
            Source
          </p>
          <div className="overflow-x-auto rounded-md p-2 font-mono text-xs leading-relaxed" style={{ background: INK.panel }} role="listbox" aria-label="Source lines">
            {lines.map((text, i) => (
              <button
                key={i}
                type="button"
                role="option"
                aria-selected={line === i + 1}
                onClick={() => setLine(line === i + 1 ? null : i + 1)}
                className="flex w-full gap-2 rounded px-1 text-left"
                style={{
                  background: line === i + 1 ? 'rgba(192, 132, 252, 0.22)' : undefined,
                }}
              >
                <span style={{ color: INK.dim }}>{String(i + 1).padStart(2, ' ')}</span>
                <span className="whitespace-pre" style={{ color: colourOf(i + 1) }}>
                  {text || ' '}
                </span>
              </button>
            ))}
          </div>
          <p className="mb-1 mt-3 text-xs" style={{ color: INK.dim }}>
            Variables and their registers
          </p>
          <div className="flex flex-wrap gap-2 font-mono text-xs">
            {[...compiled.registers.entries()].map(([v, r]) => (
              <span key={v} className="rounded border px-2 py-0.5" style={{ borderColor: INK.machineDim, color: INK.text }}>
                {v} → <span style={{ color: INK.good }}>{r}</span>
              </span>
            ))}
            {!compiled.registers.size && <span style={{ color: INK.dim }}>none</span>}
          </div>
        </div>
        <div>
          <p className="mb-1 text-xs" style={{ color: INK.dim }}>
            Generated RISC-V
          </p>
          <div className="max-h-[420px] overflow-y-auto rounded-md p-2 font-mono text-xs leading-snug" style={{ background: INK.panel }} aria-label="Generated assembly">
            {asm.map((a, i) => {
              const isLabel = a.text.endsWith(':');
              const on = line !== null && a.line === line;
              return (
                <div
                  key={i}
                  onClick={a.line !== null ? () => setLine(a.line) : undefined}
                  className={`whitespace-pre rounded px-1 ${a.line !== null ? 'cursor-pointer' : ''}`}
                  style={{
                    background: on ? 'rgba(192, 132, 252, 0.22)' : undefined,
                    color: isLabel ? INK.machine : colourOf(a.line),
                    opacity: line !== null && !on && !isLabel ? 0.55 : 1,
                  }}
                >
                  {isLabel ? a.text : `    ${a.text}`}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup<string>
          aria-label="Example program"
          value={preset}
          onValueChange={(id) => {
            setPreset(id);
            setSource(presetById(id).source);
            setLine(null);
          }}
          options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
        />
        <CodeField label="Program" value={source} onChange={setSource} error={error ? `line ${error.line}: ${error.message}` : null} rows={6} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={instructions.length} label="instructions generated" />
          <DemoStat value={compiled.registers.size} label="variables (s1–s11)" />
          <DemoStat value={line === null ? '—' : forLine.length} label="from the chosen line" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>This is the unoptimised output. Grey instructions at the end belong to no statement: the exit call and, if needed, the multiply routine.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
