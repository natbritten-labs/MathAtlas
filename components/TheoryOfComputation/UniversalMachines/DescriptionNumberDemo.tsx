'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { bbToText, parseTM, TM_PRESETS, TmError, TmRun } from '@/lib/computation/turing';
import { decodeDescription, descriptionNumber, standardDescription, TURING_FIRST_DN, TURING_FIRST_MACHINE } from '@/lib/computation/universal';
import { CodeField } from '../shared/CodeField';
import { TapeView } from '../shared/TapeView';
import { INK } from '../shared/palette';

/**
 * Machines as numbers, both ways. Encode a machine's rule table in Turing's 1936 scheme (its
 * standard description, then its description number), or type a number and decode it into a
 * machine, which then runs.
 */

const PRESETS = [
  { id: 'turing', label: 'Turing’s first machine', text: TURING_FIRST_MACHINE },
  { id: 'increment', label: 'Binary increment', text: TM_PRESETS[0].text },
  { id: 'bb2', label: 'BB(2) champion', text: bbToText('1RB1LB_1LA1RZ') },
] as const;

const RUN_STEPS = 40;

function describe(text: string) {
  try {
    const m = parseTM(text);
    const sd = standardDescription(m);
    return { sd, dn: descriptionNumber(sd), error: null };
  } catch (e) {
    return { sd: null, dn: null, error: e instanceof TmError ? `line ${e.line}: ${e.message}` : 'could not encode this machine' };
  }
}

function decode(dn: string) {
  try {
    const text = decodeDescription(dn);
    const run = new TmRun(parseTM(text));
    run.run(RUN_STEPS);
    return { text, run, error: null };
  } catch (e) {
    return { text: null, run: null, error: e instanceof TmError ? e.message : 'not a description number' };
  }
}

/** Show a long digit string in groups, one instruction (ending in 7) per group. */
const groups = (dn: string) => dn.split(/(?<=7)/);

/** Printed symbols with spaces between, so a long run of 0s and 1s stays readable. */
const spaced = (s: string) => s.replace(/[_\s]/g, '').split('').join(' ');

export function DescriptionNumberDemo() {
  const [id, setId] = useState<string>('turing');
  const [text, setText] = useState<string>(TURING_FIRST_MACHINE);
  const [dnText, setDnText] = useState<string>(TURING_FIRST_DN);
  const enc = useMemo(() => describe(text), [text]);
  const dec = useMemo(() => decode(dnText), [dnText]);
  const snap = dec.run?.snapshot(25);
  const matches = enc.dn !== null && enc.dn === dnText.replace(/[\s,]/g, '');

  let callout: string;
  let tone: 'teal' | 'emerald' | 'rose' = 'teal';
  if (enc.error) {
    callout = `This machine cannot be encoded as written: ${enc.error}.`;
    tone = 'rose';
  } else if (dec.error) {
    callout = `That number does not describe a machine: ${dec.error}. Most numbers do not; the description numbers are a sparse, decidable set, and every machine has infinitely many of them (reorder its instructions, or add useless states).`;
    tone = 'rose';
  } else if (matches) {
    tone = 'emerald';
    callout = `${id === 'turing' && text === TURING_FIRST_MACHINE ? 'This is the number Turing printed in 1936 for his first machine. ' : ''}The machine is the number ${enc.dn!.length > 40 ? `${enc.dn!.slice(0, 20)}…, ${enc.dn!.length} digits long` : enc.dn}, and decoding it gives back the same rules, renamed q1, q2, … . Run for ${RUN_STEPS} steps, it writes ${snap ? `“${spaced(dec.run!.output()) || 'nothing'}”` : ''}.`;
  } else {
    callout = `The number on the right decodes to a different machine from the rules on the left. Run for ${RUN_STEPS} steps it writes “${spaced(dec.run!.output()) || 'nothing'}”. Change a digit and see what machine you get, or press a preset to put the two back in step.`;
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        {enc.sd && (
          <div className="space-y-1">
            <div className="text-xs" style={{ color: INK.dim }}>
              standard description (A, C, D, L, R, N and ;)
            </div>
            <div className="rounded p-2 font-mono text-xs break-all" style={{ background: INK.panel, color: INK.machine }}>
              {enc.sd}
            </div>
            <div className="text-xs" style={{ color: INK.dim }}>
              description number (A→1, C→2, D→3, L→4, R→5, N→6, ;→7), one instruction per colour
            </div>
            <div className="rounded p-2 font-mono text-sm break-all" style={{ background: INK.panel }}>
              {groups(enc.dn!).map((g, k) => (
                <span key={k} style={{ color: k % 2 ? INK.symbol : INK.data }}>
                  {g}
                </span>
              ))}
            </div>
          </div>
        )}
        {snap && <TapeView cells={snap.windows[0].cells} from={snap.windows[0].from} head={snap.heads[0]} state={snap.state} blank={dec.run!.machine.blank} label={`The decoded machine's tape after ${RUN_STEPS} steps.`} />}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Machine" options={PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={id} onValueChange={(v) => { const p = PRESETS.find((q) => q.id === v)!; setId(v); setText(p.text); const d = describe(p.text); if (d.dn) setDnText(d.dn); }} />
        <div className="grid gap-3 md:grid-cols-2">
          <CodeField label="Machine (rules)" value={text} onChange={(t) => { setText(t); const d = describe(t); if (d.dn) setDnText(d.dn); }} error={enc.error} rows={7} />
          <div className="space-y-2">
            <CodeField label="Description number to decode" value={dnText} onChange={setDnText} error={dec.error} rows={3} />
            {dec.text && (
              <pre className="max-h-40 overflow-auto rounded p-2 text-xs" style={{ background: INK.panel, color: INK.machine }}>
                {dec.text}
              </pre>
            )}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={enc.dn ? enc.dn.length : '–'} label="Digits" />
          <DemoStat value={enc.dn ? groups(enc.dn).length : '–'} label="Instructions" />
          <DemoStat value={matches ? 'yes' : 'no'} label="Number gives back the rules" tone={matches ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          States are numbered from the start state; symbols are S0 = blank, then 0, then 1, then any others. Decoded symbols are written _, 0, 1, x, y, … . Wildcard rules must be
          written out one symbol at a time before they can be encoded.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
