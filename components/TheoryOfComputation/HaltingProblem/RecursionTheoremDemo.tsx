'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { CHECKERS, checkerVerdict, parseToy, selfReferential, startToy, ToyError, type CheckerId } from '@/lib/computation/toy';
import { CodeField } from '../shared/CodeField';
import { ToyCode } from './ToyCode';
import { INK } from '../shared/palette';

/**
 * Kleene's recursion theorem as a program transformer. Write a body that uses a variable `me`; the
 * page wraps it in two lines that set `me` to the text of the whole resulting program, by the
 * quine trick, and runs it. Any program may as well assume it has its own source code.
 */

const BODIES = [
  { id: 'print', label: 'Print me', body: 'print me' },
  { id: 'len', label: 'My length', body: 'print "I am " + len(me) + " characters long"' },
  { id: 'defy', label: 'Defy the checker', body: '# ask the checker about myself, then do the opposite\nif check(me, input) {\n  while 1 { }\n}' },
] as const;

const BUDGET = 200_000;

export function RecursionTheoremDemo() {
  const [id, setId] = useState<string>('len');
  const [body, setBody] = useState<string>(BODIES[1].body);
  const [checker, setChecker] = useState<CheckerId>('run');
  const opts = useMemo(() => ({ checker, checkLimit: 1000 }), [checker]);
  const program = selfReferential(body);
  const result = useMemo(() => {
    let compiled;
    try {
      parseToy(body);
      // The wrapped program is about twice the body's length, so it can pass the length limit alone.
      compiled = parseToy(program);
    } catch (e) {
      return { error: e instanceof ToyError ? `${e.message.startsWith('keep programs') ? 'the whole program is too long: ' : `line ${e.line}: `}${e.message}` : 'could not read the body', run: null, said: null };
    }
    const run = startToy(compiled, '', BUDGET, opts, true);
    while (run.step());
    const said = /\bcheck\(/.test(body) ? checkerVerdict(program, '', opts) : null;
    return { error: null, run, said };
  }, [body, program, opts]);
  const run = result.run;
  const me = run?.vars.get('me');
  const knows = me === program;

  let callout: string;
  let tone: 'teal' | 'emerald' | 'rose' | 'orange' = 'teal';
  if (!run) {
    callout = 'Fix the body to build the program.';
    tone = 'rose';
  } else if (result.said !== null && (run.status === 'halted' || run.status === 'loops')) {
    const halted = run.status === 'halted';
    tone = 'rose';
    callout = `The checker says this program ${result.said ? 'halts' : 'loops'}; run for real, it ${halted ? 'halts' : 'loops for ever (a configuration repeated)'}. It read its own text, asked about itself, and did the opposite. With the recursion theorem, the halting argument needs no diagonal input at all.`;
  } else if (run.status === 'halted') {
    tone = knows ? 'emerald' : 'orange';
    callout = `${knows ? `After its first two lines, the variable me holds the whole program, ${program.length} characters, exactly.` : 'The variable me does not hold the program text; edit the body without reassigning me or t.'} It printed: ${run.output.replace(/\n$/, '').slice(0, 160) || '(nothing)'}${run.output.length > 160 ? '…' : ''}`;
  } else if (run.status === 'loops') {
    tone = 'orange';
    callout = 'The program loops for ever: a configuration repeated.';
  } else {
    tone = 'orange';
    callout = run.status === 'error' ? `The program stopped with an error: ${run.error}.` : `Still running after ${BUDGET.toLocaleString('en-US')} steps.`;
  }

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background, color: INK.text }}>
        <ToyCode source={program} label="the program built from your body: lines 1 and 2 set me to this whole text" maxHeight={300} />
        {run && (
          <div className="rounded p-2 font-mono text-xs whitespace-pre-wrap break-all" style={{ background: INK.panel, color: INK.symbol }}>
            {run.output.replace(/\n$/, '').slice(0, 1200) || '(no output)'}
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Body" options={BODIES.map((b) => ({ value: b.id, label: b.label }))} value={id} onValueChange={(v) => { setId(v); setBody(BODIES.find((b) => b.id === v)!.body); }} />
        <CodeField label="Body (use the variable me for the program’s own text)" value={body} onChange={setBody} error={result.error} rows={5} />
        {/\bcheck\(/.test(body) && <OptionGroup aria-label="Halting checker" options={CHECKERS.map((c) => ({ value: c.id, label: c.label }))} value={checker} onValueChange={setChecker} />}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={program.length} label="Program length" />
          <DemoStat value={knows ? 'yes' : run ? 'no' : '–'} label="me = its own text" tone={knows ? 'emerald' : undefined} />
          <DemoStat value={run ? run.status : '–'} label="Status" />
        </div>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          Line 1 stores the rest of the program, t, as a string; line 2 sets me = &quot;t = &quot; + repr(t) + newline + t, which is the whole program. Your body follows. Runs stop at{' '}
          {BUDGET.toLocaleString('en-US')} steps or at a repeated configuration.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
