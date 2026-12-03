'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { GATES, bitsAsFuel, gateAccount } from '@/lib/thermo/demon';
import { SMALL } from '../SecondLaw/shared';
import { line } from '../Gas/shared';
import { INK, MONO, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/** Which logic gates throw information away, and what each throws. */

const OPTIONS = GATES.map((g) => ({ value: g.id, label: g.name }));

export function GatesPanel() {
  const [id, setId] = useState('and');
  const [p, setP] = useState(0.5);
  const gate = GATES.find((g) => g.id === id) ?? GATES[0];
  const account = gateAccount(gate, p);
  const before = account.before / Math.LN2;
  const after = account.after / Math.LN2;
  const lost = Math.max(0, before - after);
  const outputs = [...new Set(account.states.map((s) => s.output.join(' ')))].sort();

  const ref = useCanvas(
    (ctx, w, h) => {
      const rows = account.states.length;
      const top = 44;
      const span = h - top - 16;
      const inY = (i: number) => top + ((i + 0.5) / rows) * span;
      const outY = (j: number) => top + ((j + 0.5) / outputs.length) * span;
      const left = w * 0.3;
      const right = w * 0.7;
      const barMax = Math.min(w * 0.18, w - right - 62);
      label(ctx, `in: ${gate.inputs.join(', ')}`, left, 20, INK.text, 'right');
      label(ctx, `out: ${gate.outputs.join(', ')}`, right, 20, INK.text, 'left');
      const totals = new Map<string, { share: number; arrivals: number }>();
      account.states.forEach((s) => {
        const key = s.output.join(' ');
        const t = totals.get(key) ?? { share: 0, arrivals: 0 };
        t.share += s.probability;
        t.arrivals++;
        totals.set(key, t);
      });
      account.states.forEach((s, i) => {
        const key = s.output.join(' ');
        const j = outputs.indexOf(key);
        const shared = (totals.get(key)?.arrivals ?? 1) > 1;
        ctx.globalAlpha = 0.25 + 0.75 * Math.sqrt(s.probability);
        line(ctx, left + 8, inY(i), right - 8, outY(j), shared ? INK.hot : INK.exact, 1 + 5 * s.probability);
        ctx.globalAlpha = 1;
        ctx.fillStyle = INK.entropySoft;
        const bar = Math.max(1, s.probability * barMax);
        ctx.fillRect(left - 52 - bar, inY(i) - 6, bar, 12);
        label(ctx, s.input.join(' '), left, inY(i), INK.text, 'right', MONO);
      });
      outputs.forEach((key, j) => {
        const bar = Math.max(1, (totals.get(key)?.share ?? 0) * barMax);
        ctx.fillStyle = INK.entropySoft;
        ctx.fillRect(right + 52, outY(j) - 6, bar, 12);
        label(ctx, key, right, outY(j), INK.text, 'left', MONO);
      });
      label(ctx, 'how often', 8, 36, INK.dim, 'left', SMALL);
      label(ctx, 'how often', w - 8, 36, INK.dim, 'right', SMALL);
    },
    [id, p],
  );

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas ref={ref} className="h-[320px] w-full" role="img" aria-label={`${gate.name}: ${account.states.map((s) => `${s.input.join('')} gives ${s.output.join('')}`).join(', ')}`} />
      </div>
      <DemoControls>
        <OptionGroup options={OPTIONS} value={id} onValueChange={setId} aria-label="Which gate" />
        <LabeledSlider label="Chance that each input bit is 1" value={p} displayValue={`${fixed(100 * p, 0)}%`} min={0} max={1} step={0.01} onValueChange={setP} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(before, 3)} bit`} label="entropy of the inputs" tone="violet" />
          <DemoStat value={`${fixed(after, 3)} bit`} label="entropy of the outputs" tone="violet" />
          <DemoStat value={`${fixed(lost, 3)} bit`} label="thrown away" tone="rose" />
          <DemoStat value={lost < 1e-9 ? '0 J' : `${sig(bitsAsFuel(lost, 300), 3)} J`} label={`least heat at 300 K, ${fixed(lost * Math.LN2, 3)} kT`} tone="amber" />
        </div>
        <DemoCallout>
          {account.reversible
            ? id === 'copy'
              ? 'Copying onto a blank is free. From the two outputs you can always get back to the input, so nothing has been lost. What costs is having a blank to copy onto.'
              : 'No two inputs share an output, so the gate can be run backwards. Nothing is thrown away, and there is no least heat.'
            : lost < 1e-9
              ? 'Lines meet, but with these inputs only one of them is ever used. Nothing is lost if there was nothing to know.'
              : 'Where two lines meet, the output no longer says which way it came. Whatever told the two apart has to go somewhere else, into the motion of the surroundings, and it goes as heat.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact}>an output with one way in</Key>
          <Key colour={INK.hot}>an output with several ways in</Key>
        </Legend>
        <DemoNote>
          Inputs are independent; a blank is always 0. The bars show how often each occurs. This counts what the gate by itself must throw away if its inputs are not kept elsewhere. A COPY whose second bit is not blank is
          a CNOT. The Toffoli gate with c = 0 works out a AND b without losing anything, at the price of keeping a and b.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
