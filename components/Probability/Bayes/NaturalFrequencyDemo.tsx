'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { posteriorAfterPositives, testCounts } from '@/lib/probability/bayes';
import { mulberry32 } from '@/lib/probability/random';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * A medical test as natural frequencies. A thousand people are drawn as dots: those with the
 * condition in green, the rest grey, and everyone who tests positive ringed. The chance that a
 * positive result means the condition is the green share of the ringed dots. With a rare
 * condition, most positives come from the large healthy group.
 */

const PEOPLE = 1000;

/** Prevalence on a log slider: position 0..100 maps to 0.1%..50%. */
const prevalenceAt = (pos: number) => 0.001 * Math.pow(500, pos / 100);
const positionOf = (p: number) => (100 * Math.log(p / 0.001)) / Math.log(500);

export function NaturalFrequencyDemo() {
  const [pos, setPos] = useState(positionOf(0.01));
  const [sens, setSens] = useState(0.9);
  const [spec, setSpec] = useState(0.91);
  const [seed, setSeed] = useState(1);
  const [retest, setRetest] = useState(false);
  const prevalence = prevalenceAt(pos);
  const c = testCounts(PEOPLE, prevalence, sens, spec);
  const ppv = retest ? posteriorAfterPositives(prevalence, sens, spec, 2) : c.ppv;

  // One random population of 1000: who is ill, and who tests positive.
  const people = useMemo(() => {
    const rng = mulberry32(seed * 53);
    return Array.from({ length: PEOPLE }, () => {
      const ill = rng() < prevalence;
      const positive = rng() < (ill ? sens : 1 - spec);
      return { ill, positive };
    }).sort((a, b) => Number(b.ill) - Number(a.ill) || Number(b.positive) - Number(a.positive));
  }, [seed, prevalence, sens, spec]);
  const tp = people.filter((p) => p.ill && p.positive).length;
  const fp = people.filter((p) => !p.ill && p.positive).length;

  let callout = `Out of ${int(PEOPLE)} people, about ${c.truePositives.toFixed(1)} have the condition and test positive, and about ${c.falsePositives.toFixed(1)} are healthy but test positive anyway. So a positive result means the condition with probability ${c.truePositives.toFixed(1)} / ${(c.truePositives + c.falsePositives).toFixed(1)} = ${pct(c.ppv)}.`;
  if (c.ppv < 0.5) callout += ` Most positives are false, though the test is ${pct(sens, 0)} sensitive and ${pct(spec, 0)} specific: the healthy group is so much bigger that its ${pct(1 - spec, 0)} error rate swamps the true cases.`;
  if (retest) callout += ` A second, independent positive raises it to ${pct(ppv)}: the first positive becomes the new base rate.`;
  callout += ` In the random population drawn, ${tp} of ${tp + fp} positives were real (${tp + fp ? pct(tp / (tp + fp)) : '—'}).`;

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.round((w - 8) * 0.4) + 8} label={`${int(PEOPLE)} people: ${tp} true positives and ${fp} false positives.`}>
          {(w) => {
            const cols = 50;
            const cell = (w - 8) / cols;
            return (
              <>
                {people.map((p, i) => {
                  const x = 4 + (i % cols) * cell + cell / 2;
                  const y = 4 + Math.floor(i / cols) * cell + cell / 2;
                  return (
                    <g key={i}>
                      <circle cx={x} cy={y} r={cell * 0.3} fill={p.ill ? INK.event : 'rgba(148,163,184,0.35)'} />
                      {p.positive && <circle cx={x} cy={y} r={cell * 0.44} fill="none" stroke={p.ill ? INK.event : INK.fail} strokeWidth={Math.max(1, cell * 0.1)} />}
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <p className="mt-2 text-xs" style={{ color: INK.dim }}>
          Green dots have the condition. Rings mark positive tests: green rings are true positives, rose rings false positives.
        </p>
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Base rate (prevalence)" value={pos} min={0} max={100} step={0.5} displayValue={pct(prevalence, prevalence < 0.01 ? 2 : 1)} onValueChange={setPos} />
          <LabeledSlider label="Sensitivity: P(positive | ill)" value={sens} min={0.5} max={0.999} step={0.001} displayValue={pct(sens)} onValueChange={setSens} />
          <LabeledSlider label="Specificity: P(negative | well)" value={spec} min={0.5} max={0.999} step={0.001} displayValue={pct(spec)} onValueChange={setSpec} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={retest} onPressedChange={setRetest}>
            Positive twice
          </ToggleButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Draw another population</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pct(ppv)} label={retest ? 'P(ill | two positives)' : 'P(ill | positive)'} tone="emerald" />
          <DemoStat value={c.falsePositives.toFixed(1)} label="expected false positives per 1,000" alarming />
          <DemoStat value={pct(c.npv, 2)} label="P(well | negative)" tone="cyan" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The defaults, 1% prevalence, 90% sensitivity and a 9% false-positive rate, are the figures of the screening problem Gerd Gigerenzer and colleagues put to
          gynaecologists (2007). They are an illustration, not the figures for any particular test.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
