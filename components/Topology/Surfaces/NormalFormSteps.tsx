'use client';

import React, { useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { runNormalForm, type StepKind } from '@/lib/topology/normalForm';
import { analyse, formatFaces, formatWord, parseFaces } from '@/lib/topology/surfaceWords';
import { PolygonWordView, letterColours } from '../GluingAndQuotients/PolygonWordView';

/**
 * The cut-and-paste proof of the classification, run on the reader's word. Each step shows the
 * polygon before, with the cut in yellow, and the polygon after gluing back along one letter.
 */

const PRESETS = [
  { value: 'abab⁻¹', label: 'abab⁻¹' },
  { value: 'abcabc', label: 'abcabc' },
  { value: 'abca⁻¹b⁻¹c⁻¹', label: 'abca⁻¹b⁻¹c⁻¹' },
  { value: 'aabcb⁻¹c⁻¹', label: 'aabcb⁻¹c⁻¹' },
  { value: 'abcdefa⁻¹b⁻¹c⁻¹d⁻¹e⁻¹f⁻¹', label: 'abcdef a⁻¹⋯f⁻¹' },
  { value: 'abc, aed⁻¹, bfe⁻¹, c⁻¹fd⁻¹', label: 'Tetrahedron' },
];

const KIND_NAME: Record<StepKind, string> = {
  join: 'Join faces',
  cancel: 'Cancel a fold',
  vertex: 'One point',
  crosscap: 'Collect a crosscap',
  handle: 'Collect a handle',
  convert: 'Handle + crosscap',
  relabel: 'Rename',
};

export function NormalFormSteps() {
  const [text, setText] = useState('abca⁻¹b⁻¹c⁻¹');
  const [step, setStep] = useState(0);
  const parsed = useMemo(() => parseFaces(text), [text]);
  const run = useMemo(() => (parsed.ok ? runNormalForm(parsed.faces) : null), [parsed]);
  const steps = useMemo(() => run?.steps ?? [], [run]);
  const k = Math.min(step, Math.max(steps.length - 1, 0));
  const current = steps[k];
  const colours = useMemo(() => {
    const labels = parsed.ok ? parsed.faces.flat().map((x) => x.label) : [];
    for (const s of steps) for (const x of [...s.before, ...s.after]) labels.push(x.label);
    return letterColours(labels);
  }, [parsed, steps]);
  const info = parsed.ok ? analyse(parsed.faces) : null;
  const choose = (v: string) => {
    setText(v);
    setStep(0);
  };

  let callout: string;
  if (!parsed.ok) callout = parsed.error;
  else if (run?.error) callout = run.error;
  else if (!steps.length) callout = `${formatFaces(parsed.faces)} is already in normal form.`;
  else if (k === steps.length - 1)
    callout = `Done in ${steps.length} step${steps.length === 1 ? '' : 's'}. ${
      run!.handles ? `${run!.handles} handle${run!.handles === 1 ? '' : 's'}` : run!.crosscaps ? `${run!.crosscaps} crosscap${run!.crosscaps === 1 ? '' : 's'}` : 'No handles or crosscaps'
    }: the ${info?.name}. Every step was a cut and a paste, so the surface never changed; only the polygon did.`;
  else callout = current.text;

  return (
    <DemoFrame>
      {current ? (
        <div className="grid grid-cols-2 gap-2 p-3">
          <div>
            <PolygonWordView word={current.before} colours={colours} cut={current.cut} highlight={current.glue} size={300} ariaLabel={`Before: ${formatWord(current.before)}${current.cut ? ', with the cut drawn in yellow' : ''}.`} />
            <p className="mt-1 break-all text-center font-mono text-xs text-muted-foreground">{formatWord(current.before)}</p>
          </div>
          <div>
            <PolygonWordView word={current.after} colours={colours} size={300} ariaLabel={`After: ${formatWord(current.after)}.`} />
            <p className="mt-1 break-all text-center font-mono text-xs text-muted-foreground">{formatWord(current.after)}</p>
          </div>
        </div>
      ) : (
        <div className="flex min-h-[220px] items-center justify-center p-6 text-center text-sm text-muted-foreground">
          {parsed.ok && !run?.error ? `Normal form: ${formatFaces(parsed.faces)}` : 'Type a closed surface word: every letter used twice.'}
        </div>
      )}
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={steps.length ? `${k + 1} / ${steps.length}` : '0'} label="Step" />
          <DemoStat value={current ? KIND_NAME[current.kind] : '—'} label="Kind of step" />
          <DemoStat value={current ? current.after.length : parsed.ok ? parsed.faces[0]?.length ?? 0 : '—'} label="Edges in the polygon" />
        </div>
        <OptionGroup aria-label="Word" options={PRESETS} value={PRESETS.find((p) => p.value === text)?.value ?? ''} onValueChange={choose} />
        <label className="flex items-center gap-2 text-sm">
          <span className="shrink-0 text-muted-foreground">Word</span>
          <Input aria-label="Surface word" value={text} onChange={(e) => choose(e.target.value)} className="font-mono" spellCheck={false} />
        </label>
        {steps.length > 1 && <LabeledSlider label="Step" value={k + 1} min={1} max={steps.length} onValueChange={(v) => setStep(v - 1)} />}
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setStep(Math.max(0, k - 1))} disabled={k === 0}>
            Back
          </ActionButton>
          <ActionButton primary onClick={() => setStep(Math.min(steps.length - 1, k + 1))} disabled={k >= steps.length - 1}>
            Next step
          </ActionButton>
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          A cut runs along the yellow diagonal and splits the polygon in two; the highlighted letter is the pair glued back together. The new diagonal takes over the freed
          letter’s name. Steps follow the order of the textbook proof: join faces, cancel folds, make every corner one point, then collect crosscaps and handles.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
