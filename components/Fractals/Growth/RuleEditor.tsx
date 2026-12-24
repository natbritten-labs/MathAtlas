'use client';

import React, { useId, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { L_PRESETS, MAX_WORD, TURTLE, drawWord, readRules, rewrite, wordLengths } from '@/lib/fractals/lsystem';
import { CanvasBox, DemoCallout, INK, count, fitBox, useCanvas } from '../shared/kit';

const FIELD = 'w-full rounded-md border border-white/15 bg-background px-3 py-2 font-mono text-base sm:text-sm';
/** Brown wood at the bottom, green at the tips; plain curves are teal. */
const BARK = ['#b98a5e', '#a3a35a', '#86c05f', '#6ee07a', '#8ff29a'];
const DEEPEST = 12;

/** Write the rule of a plant, and a turtle draws it. */
export function RuleEditor() {
  const [preset, setPreset] = useState('bush');
  const [axiom, setAxiom] = useState(L_PRESETS[0].axiom);
  const [rules, setRules] = useState(L_PRESETS[0].rules);
  const [angle, setAngle] = useState(L_PRESETS[0].angle);
  const [heading, setHeading] = useState(L_PRESETS[0].heading ?? 0);
  const [rounds, setRounds] = useState(L_PRESETS[0].rounds);
  const id = useId();

  const read = useMemo(() => readRules(axiom, rules), [axiom, rules]);
  const made = useMemo(() => {
    if ('error' in read) return null;
    const lengths = wordLengths(read.axiom, read.rules, rounds);
    const result = rewrite(read.axiom, read.rules, rounds);
    const early = Array.from({ length: Math.min(3, rounds + 1) }, (_, k) => rewrite(read.axiom, read.rules, k).word);
    return { lengths, early, reached: result.rounds, letters: result.word.length, drawing: drawWord(result.word, angle, heading) };
  }, [read, rounds, angle, heading]);

  const ref = useCanvas((ctx, w, h) => {
    if (!made) return;
    const { strokes, depth, box } = made.drawing;
    const f = fitBox(box, w, h, 14);
    const branching = depth.some((d) => d > 0);
    for (let level = 0; level <= (branching ? 8 : 0); level++) {
      ctx.beginPath();
      for (let k = 0; k < depth.length; k++) {
        if (Math.min(8, depth[k]) !== level) continue;
        ctx.moveTo(f.x(strokes[4 * k]), f.y(strokes[4 * k + 1]));
        ctx.lineTo(f.x(strokes[4 * k + 2]), f.y(strokes[4 * k + 3]));
      }
      ctx.strokeStyle = branching ? BARK[Math.min(BARK.length - 1, level)] : INK.shape;
      ctx.lineWidth = branching ? Math.max(0.7, 2.4 - 0.5 * level) : f.unit > 6 ? 1.75 : 1;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }, [made]);

  const wanted = made?.lengths[made.lengths.length - 1] ?? 0;
  const factor = made && made.lengths.length > 1 && made.lengths[made.lengths.length - 2] ? wanted / made.lengths[made.lengths.length - 2] : null;
  const capped = !!made && made.reached < rounds;
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="block h-80 w-full sm:h-[28rem]" role="img" aria-label="The drawing made by the rules" />
      </CanvasBox>
      <DemoControls>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Examples">
          {L_PRESETS.map((p) => (
            <ActionButton
              key={p.id}
              primary={preset === p.id}
              onClick={() => {
                setPreset(p.id);
                setAxiom(p.axiom);
                setRules(p.rules);
                setAngle(p.angle);
                setHeading(p.heading ?? 0);
                setRounds(p.rounds);
              }}
            >
              {p.name}
            </ActionButton>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
          <div>
            <label htmlFor={`${id}a`} className="mb-1 block text-xs text-muted-foreground">Starting word</label>
            <input id={`${id}a`} value={axiom} maxLength={120} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" onChange={(e) => (setAxiom(e.target.value), setPreset(''))} className={FIELD} />
          </div>
          <div>
            <label htmlFor={`${id}r`} className="mb-1 block text-xs text-muted-foreground">Rules, one to a line</label>
            <textarea id={`${id}r`} value={rules} rows={2} maxLength={1000} spellCheck={false} autoCapitalize="off" autoCorrect="off" onChange={(e) => (setRules(e.target.value), setPreset(''))} className={`${FIELD} resize-y`} aria-describedby={`${id}h`} />
          </div>
        </div>
        <p id={`${id}h`} className="text-xs leading-relaxed text-muted-foreground">{TURTLE}</p>
        <LabeledSlider label="Rounds of rewriting" value={rounds} min={0} max={DEEPEST} onValueChange={setRounds} />
        <LabeledSlider label="Angle of a turn" displayValue={`${angle.toFixed(1)}°`} value={angle} min={0} max={120} step={0.5} onValueChange={(v) => (setAngle(v), setPreset(''))} />
        {'error' in read ? (
          <p role="alert" className="rounded-lg border border-rose-400/40 bg-rose-400/10 p-3 text-sm text-rose-200">{read.error}</p>
        ) : (
          <>
            <ol className="space-y-1 font-mono text-xs text-muted-foreground" aria-label="The first words">
              {made!.early.map((word, k) => (
                <li key={k} className="truncate"><span className="text-foreground/70">{k}: </span>{word}</li>
              ))}
            </ol>
            <div className="grid grid-cols-2 gap-3">
              <DemoStat value={count(made!.letters)} label="letters in the word drawn" />
              <DemoStat value={factor ? `×${factor.toFixed(2)}` : '—'} label="growth in the last round" />
            </div>
            <DemoCallout>
              {capped
                ? `Round ${rounds} would need ${count(wanted)} letters. This demo stops at ${count(MAX_WORD)}, so it has drawn round ${made!.reached}.`
                : made!.drawing.depth.length === 0
                  ? 'There is nothing to draw: the word has no F or G in it.'
                  : rounds === 0
                    ? 'The starting word, before any rewriting.'
                    : made!.drawing.depth.some((d) => d > 0)
                      ? `The rules hold ${count(axiom.length + rules.replace(/\s/g, '').length)} letters and signs. The word they grew into holds ${count(made!.letters)}. Brackets make the branches: the turtle remembers where it stood, draws a twig, and goes back.`
                      : 'With no brackets the turtle never goes back, so the drawing is one unbroken line. The same machinery makes plants and curves.'}
            </DemoCallout>
          </>
        )}
        <DemoNote>Notation and plant rules in the style of Prusinkiewicz and Lindenmayer, The Algorithmic Beauty of Plants, 1990.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
