'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { plain } from '@/lib/galois/exact';
import { degreeM, readMany, reduceSymmetric, showM, valuesOf } from '@/lib/galois/symmetric';
import { Callout, clamp, disc, Examples, fade, INK, Key, label, LabeledSlider, Legend, line, ring, Row, Rows, SMALL, Stage, tags, TextField } from '../shared/kit';

const PRESETS = ['a^3 + b^3 + c^3', 'a^4 + b^4 + c^4', '(a-b)^2(b-c)^2(c-a)^2', 'a^2b + ab^2 + b^2c + bc^2 + a^2c + ac^2', 'a^5 + b^5 + c^5', 'a^2b^2 + b^2c^2 + a^2c^2'];
const NAMES = ['p', 'q', 'r'];
export function SymmetricReducer() {
  const [text, setText] = useState(PRESETS[1]);
  const [good, setGood] = useState(PRESETS[1]);
  const [step, setStep] = useState(1);
  const read = readMany(text, 3);
  const m = useMemo(() => (readMany(good, 3) as { m: Map<string, number> }).m, [good]);
  const many = useMemo(() => valuesOf(m, 3).length, [m]);
  const { steps, result } = useMemo(() => (many === 1 ? reduceSymmetric(m, 3) : { steps: [], result: new Map<string, number>() }), [m, many]);
  const at = Math.min(step, steps.length);
  const left = at ? steps[at - 1].left : m;
  const next = steps[at];
  const set = (v: string) => { setText(v); if ('m' in readMany(v, 3)) { setGood(v); setStep(0); } };
  const block = (take: readonly number[], factor: number) => `${factor < 0 ? '−' : ''}${Math.abs(factor) === 1 && take.some((e) => e) ? '' : Math.abs(factor)}${take.map((e, i) => (e ? (e > 1 ? `${NAMES[i]}^{${e}}` : NAMES[i]) : '')).join('')}`;
  const d = Math.max(2, degreeM(m));
  return (
    <DemoFrame>
      <Stage height={(w) => Math.min(440, w * 0.95)} label={`What is left: ${plain(showM(left))}`} draw={(ctx, w, h) => {
        const side = Math.min(w - 90, (h - 90) / 0.866);
        const at = ([a, b, c]: readonly number[]): [number, number] => { const s = Math.max(1, a + b + c); const k = s / d; return [w / 2 + ((c - b) / s) * (side / 2) * k, 46 + side * 0.866 * (2 / 3) - (a / s - 1 / 3) * side * 0.866 * k]; };
        const corner = [at([d, 0, 0]), at([0, d, 0]), at([0, 0, d])];
        corner.forEach((p, i) => line(ctx, ...p, ...corner[(i + 1) % 3], INK.axis, 1.2));
        // Every place that a product of this degree can take.
        for (let a = 0; a <= d; a++) for (let b = 0; a + b <= d; b++) disc(ctx, ...at([a, b, d - a - b]), 2.2, 'rgba(148, 163, 184, 0.35)');
        const gone = next ? new Map<string, number>() : null;
        if (next && gone) for (const [k, v] of left) { const after = next.left.get(k) ?? 0; if (after !== v) gone.set(k, after); }
        const top = Math.max(1, ...[...m.values()].map(Math.abs), ...[...left.values()].map(Math.abs));
        const tag = tags(ctx, w);
        for (const [k, v] of left) {
          const [x, y] = at(k.split(',').map(Number));
          const r = 6 + 15 * Math.sqrt(Math.abs(v) / top);
          disc(ctx, x, y, r, fade(v > 0 ? INK.one : INK.bad, 0.85));
          if (gone?.has(k)) ring(ctx, x, y, r + 4, INK.exact, 1.6);
          ctx.save();
          ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif';
          ctx.fillStyle = '#0a0a1a';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(v).replace('-', '−'), x, y + 0.5);
          ctx.restore();
          tag(plain(showM(new Map([[k, 1]]))), x, y + r + 11, INK.dim, 'center', SMALL);
        }
        if (!left.size) label(ctx, 'nothing left', w / 2, h / 2, INK.good, 'center', '600 20px ui-sans-serif, system-ui, sans-serif');
        ['a', 'b', 'c'].forEach((n, i) => label(ctx, `only ${n}`, corner[i][0], corner[i][1] + (i ? 30 : -24), INK.dim, 'center', SMALL));
      }} />
      <Legend>
        <Key dot colour={INK.one}>a term with a plus sign and its factor</Key>
        <Key dot colour={INK.bad}>with a minus sign</Key>
        <Key colour={INK.exact}>white rings: changed by the next step</Key>
      </Legend>
      <DemoControls>
        <TextField label="An expression in a, b, c that no shuffle changes" value={text} onChange={set} problem={'error' in read ? read.error : null} mono max={70} />
        <Examples items={PRESETS} onPick={set} />
        {many === 1 ? (
          <>
            {steps.length ? <LabeledSlider label="Steps done" value={at} displayValue={`${at} of ${steps.length}`} min={0} max={steps.length} onValueChange={setStep} /> : null}
            <div className="flex flex-wrap gap-2">
              <ActionButton primary disabled={!next} onClick={() => setStep(at + 1)}>{next ? `Take away ${plain(block(next.take, next.factor))}` : 'Done'}</ActionButton>
              <ActionButton onClick={() => setStep(0)}>Start again</ActionButton>
            </div>
            <Callout>
              {left.size ? <><strong>{next ? `The leading term is ${showM(new Map([[next.lead, 1]]))}.` : ''}</strong> {next ? `${block(next.take, 1)} has the same leading term, so taking away ${block(next.take, next.factor)} removes it.` : ''}</> : <><strong>Nothing is left.</strong> The expression is {showM(result, NAMES) || '0'}.</>}
            </Callout>
            <Rows>
              <Row name="Taken so far">{at ? steps.slice(0, at).map((s) => block(s.take, s.factor)).join('  and  ') : 'nothing yet'}</Row>
              <Row name="p, q, r">p = a + b + c, q = ab + ac + bc, r = abc: up to signs, the coefficients of the cubic with the roots a, b, c</Row>
            </Rows>
          </>
        ) : <Callout><strong>This one takes {many} different values under the shuffles of a, b, c.</strong> So it cannot be made from the coefficients alone. {clamp(many, 2, 6) === 2 ? 'With two values, its square may be.' : 'Add up all its shuffled versions, and the sum will do.'}</Callout>}
        <DemoNote>Every dot is a product such as a<sup>2</sup>bc, placed by how much of a, b and c it holds. The leading term is the one with the most a, then the most b.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
