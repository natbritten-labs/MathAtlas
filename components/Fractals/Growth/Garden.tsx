'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { L_PRESETS, drawWord, readRules, rewrite } from '@/lib/fractals/lsystem';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { CanvasBox, DemoCallout, useCanvas } from '../shared/kit';

const KINDS = ['bush', 'weed', 'twig'] as const;
type Kind = (typeof KINDS)[number] | 'mixed';
const GREENS = ['#4ade80', '#a3e635', '#2dd4bf', '#facc15', '#86efac'];

/** Many plants from one rule, each with its own small accidents. */
export function Garden() {
  const [kind, setKind] = useState<Kind>('mixed');
  const [wobble, setWobble] = useState(0.35);
  const [plants, setPlants] = useState(9);
  const [age, setAge] = useState(5);
  const [seed, setSeed] = useState(3);

  const garden = useMemo(() => {
    const rand = makeRandom(seed);
    return Array.from({ length: plants }, (_, k) => {
      const [pick, size, tint, own] = [rand(), rand(), rand(), Math.floor(rand() * 1e9)];
      const p = L_PRESETS.find((q) => q.id === (kind === 'mixed' ? KINDS[Math.floor(pick * KINDS.length)] : kind))!;
      const read = readRules(p.axiom, p.rules);
      if ('error' in read) throw new Error(read.error);
      const full = p.id === 'weed' ? 4 : 5;
      const { word } = rewrite(read.axiom, read.rules, Math.min(age, full));
      const grown = drawWord(word, p.angle, p.heading, wobble, own);
      // Scale each kind by the height of its undisturbed, full-grown plant, so that age shows.
      const whole = drawWord(rewrite(read.axiom, read.rules, full).word, p.angle, p.heading).box;
      return { drawing: grown, tall: whole.y1 - whole.y0, height: wobble ? 0.62 + 0.38 * size : 0.85, colour: GREENS[Math.floor(tint * GREENS.length)], at: (k + 0.5) / plants, row: k % 2 };
    }).sort((a, b) => b.row - a.row);
  }, [kind, wobble, plants, age, seed]);

  const ref = useCanvas((ctx, w, h) => {
    const ground = h - 34;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0a0a1a');
    sky.addColorStop(1, '#13263a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1b2a1f';
    ctx.fillRect(0, ground - 8, w, h);
    for (const p of garden) {
      const unit = ((ground - 26) * p.height * (w < 500 ? 0.75 : 0.95)) / p.tall;
      const [x0, y0] = [16 + p.at * (w - 32), ground + (p.row ? -6 : 12)];
      const { strokes, depth } = p.drawing;
      ctx.lineCap = 'round';
      for (let level = 0; level < 4; level++) {
        ctx.beginPath();
        for (let k = 0; k < depth.length; k++) {
          if (Math.min(3, depth[k]) !== level) continue;
          ctx.moveTo(x0 + unit * strokes[4 * k], y0 - unit * strokes[4 * k + 1]);
          ctx.lineTo(x0 + unit * strokes[4 * k + 2], y0 - unit * strokes[4 * k + 3]);
        }
        ctx.strokeStyle = level ? p.colour : '#b98a5e';
        ctx.globalAlpha = p.row ? 0.6 : 0.95;
        ctx.lineWidth = level ? 0.9 : 1.8;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }, [garden]);

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="block h-72 w-full sm:h-96" role="img" aria-label={`A garden of ${plants} plants`} />
      </CanvasBox>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup aria-label="Kind of plant" value={kind} onValueChange={setKind} options={[{ value: 'mixed', label: 'Mixed' }, ...KINDS.map((k) => ({ value: k as Kind, label: L_PRESETS.find((p) => p.id === k)!.name }))]} />
          <ActionButton primary onClick={() => setSeed((s) => s + 1)}>Plant a new garden</ActionButton>
        </div>
        <LabeledSlider label="Chance in every turn" displayValue={`±${Math.round(100 * wobble)}%`} value={wobble} min={0} max={1} step={0.05} onValueChange={setWobble} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Age, in rounds" value={age} min={1} max={5} onValueChange={setAge} />
          <LabeledSlider label="Plants" value={plants} min={1} max={16} onValueChange={setPlants} />
        </div>
        <DemoCallout>
          {wobble === 0
            ? 'With no chance in it, every plant of a kind is an exact copy of every other. It looks like a row of plastic plants.'
            : wobble > 0.75
              ? 'Turns this unreliable start to hide the rule. The family likeness is still there: the same order of branches, bent out of shape.'
              : 'All plants of one kind follow the same rule, and no two are alike. Each turn and each step is off by a random amount, and the differences add up along the stem.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
