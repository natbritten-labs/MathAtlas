'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { parseToy, QUINE, reproduces, runToy, ToyError } from '@/lib/computation/toy';
import { CodeField } from '../shared/CodeField';
import { ToyCode } from './ToyCode';
import { INK } from '../shared/palette';

/**
 * A program that prints its own text. The page runs whatever is in the editor and compares the
 * output with the source, character by character, marking the first difference.
 */

const PRESETS = [
  { id: 'quine', label: 'A quine', source: QUINE },
  { id: 'echo', label: 'Print a copy of the text?', source: 'print "print \\"hello\\""' },
  { id: 'near', label: 'A near miss', source: `s = "print \\"s = \\" + s\\nprint s"\nprint "s = " + s\nprint s` },
  { id: 'two', label: 'With a comment', source: `# a quine must print its comments too\nc = "# a quine must print its comments too"\ns = "print c\\nprint \\"c = \\" + repr(c)\\nprint \\"s = \\" + repr(s)\\nprint s"\nprint c\nprint "c = " + repr(c)\nprint "s = " + repr(s)\nprint s` },
] as const;

function firstDifference(a: string, b: string): { line: number; col: number } | null {
  const n = Math.max(a.length, b.length);
  let line = 1;
  let col = 1;
  for (let i = 0; i < n; i++) {
    if (a[i] !== b[i]) return { line, col };
    if (a[i] === '\n') {
      line++;
      col = 1;
    } else col++;
  }
  return null;
}

export function QuineDemo() {
  const [id, setId] = useState<string>('quine');
  const [source, setSource] = useState<string>(QUINE);
  const result = useMemo(() => {
    try {
      parseToy(source);
    } catch (e) {
      return { error: e instanceof ToyError ? `line ${e.line}: ${e.message}` : 'could not read the program', run: null };
    }
    return { error: null, run: runToy(source, '', 50_000) };
  }, [source]);
  const out = result.run?.output ?? '';
  const ok = result.run !== null && reproduces(source, out);
  const diff = result.run && !ok ? firstDifference(out.replace(/\n$/, ''), source.replace(/\n$/, '')) : null;

  let callout: string;
  let tone: 'teal' | 'emerald' | 'rose' | 'orange' = 'rose';
  if (result.error) callout = 'Fix the program to run it.';
  else if (ok) {
    tone = 'emerald';
    callout = `The output is the program, all ${source.replace(/\n$/, '').length} characters. The trick: the string s holds the second half of the program, and the program prints s twice, once quoted (with repr) to rebuild line 1 and once as it is. No program can read its own file here; it has to contain a description of itself.`;
  } else if (result.run?.status !== 'halted') {
    tone = 'orange';
    callout = `The program ${result.run?.status === 'budget' ? 'did not finish within 50,000 steps' : `stopped with an error: ${result.run?.error}`}.`;
  } else {
    callout = `Not a quine: the output first differs from the program at line ${diff?.line}, character ${diff?.col}. ${id === 'echo' && source === PRESETS[1].source ? 'Printing a quoted copy of the text only pushes the problem back: the copy would have to contain a copy of itself, for ever. The way out is to print one string twice.' : id === 'near' && source === PRESETS[2].source ? 'Close: printing s without quoting it loses the quotes and the backslashes. Quote it with repr(s) on the second line.' : 'Make the output match the text exactly, comments and spaces included.'}`;
  }

  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <ToyCode source={source} label="the program" line={diff?.line ?? null} />
        <div>
          <div className="mb-1 text-xs" style={{ color: INK.dim }}>
            what it printed
          </div>
          <div className="max-h-64 overflow-auto rounded py-1 font-mono text-xs leading-5" style={{ background: INK.panel }}>
            {(out.replace(/\n$/, '') || ' ').split('\n').map((l, k) => (
              <div key={k} className="flex whitespace-pre" style={{ background: diff?.line === k + 1 ? 'rgba(251, 113, 133, 0.16)' : undefined }}>
                <span className="w-7 shrink-0 pr-2 text-right" style={{ color: INK.dim }}>
                  {k + 1}
                </span>
                <span style={{ color: ok ? INK.accept : INK.symbol }}>{l}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Program" options={PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={id} onValueChange={(v) => { setId(v); setSource(PRESETS.find((p) => p.id === v)!.source); }} />
        <CodeField label="Program (edit it; it runs as you type)" value={source} onChange={setSource} error={result.error} rows={6} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={result.run ? result.run.steps : '–'} label="Steps" />
          <DemoStat value={source.replace(/\n$/, '').length} label="Characters" />
          <DemoStat value={ok ? 'yes' : 'no'} label="Prints itself" tone={ok ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>{'repr(s) is s written as a string literal: in quotes, with \\" for a quote, \\\\ for a backslash and \\n for a new line. print adds a new line after each value.'}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
