'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Model, type ModelConfig } from '@/lib/language-models/model';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Axes, Board, Caption, Key, PixelSvg, linear, pathThrough, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';
import { CHARS } from './charData';

const TINY: ModelConfig = { vocab: CHARS.size, context: 24, width: 16, layers: 1, heads: 2, hidden: 32 };
const SEQ = CHARS.encode('the cat sat on a mat.');
const GROUPS = [
  { value: 'wte', label: 'token vectors' },
  { value: 'h0.wq', label: 'attention queries' },
  { value: 'h0.w1', label: 'MLP' },
  { value: 'h0.ln2.g', label: 'normalisation' },
] as const;
type Group = (typeof GROUPS)[number]['value'];
const EXPONENTS = Array.from({ length: 21 }, (_, i) => -1 - i * 0.5);

interface Setup {
  m64: Model;
  m32: Model;
  g64: Float64Array;
  g32: Float32Array;
}

function setup(): Setup {
  const m64 = new Model(TINY, new Float64Array(new Model(TINY).data.length)).initialise(makeRandom(11));
  // Larger random weights than at the start of training, so the loss is not almost flat.
  for (let i = 0; i < m64.data.length; i++) m64.data[i] *= 8;
  const m32 = new Model(TINY, Float32Array.from(m64.data));
  const g64 = new Float64Array(m64.data.length);
  const g32 = new Float32Array(m32.data.length);
  m64.lossAndGradient([SEQ], g64);
  m32.lossAndGradient([SEQ], g32);
  return { m64, m32, g64, g32 };
}

function numeric(m: Model, index: number, h: number): number {
  const p = m.data;
  const keep = p[index];
  // The nudged values as actually stored, which in 32-bit arithmetic are rounded.
  p[index] = keep + h;
  const a = p[index];
  const up = m.loss([SEQ]);
  p[index] = keep - h;
  const b = p[index];
  const down = m.loss([SEQ]);
  p[index] = keep;
  return a === b ? 0 : (up - down) / (a - b);
}

const relErr = (a: number, b: number) => Math.abs(a - b) / Math.max(1e-300, Math.abs(a) + Math.abs(b));

/**
 * Backpropagation's answer for one number's gradient against the slope measured directly, by nudging that number up
 * and down by h. The check is how the model in these demos was tested; the curve shows why h must be neither too big
 * nor too small.
 */
export function GradientCheck() {
  const s = useMemo(setup, []);
  const [group, setGroup] = useState<Group>('h0.wq');
  const [draw, setDraw] = useState(0);
  const [exp, setExp] = useState(-5);
  const index = useMemo(() => {
    const v = s.m64.view(group);
    const off = v.byteOffset / 8 - s.m64.data.byteOffset / 8;
    const r = makeRandom(1000 + draw * 7 + group.length);
    for (let k = 0; k < 500; k++) {
      const i = off + Math.floor(r() * v.length);
      if (Math.abs(s.g64[i]) > 1e-4) return i;
    }
    return off;
  }, [s, group, draw]);
  const back = s.g64[index];
  const curves = useMemo(
    () => ({
      d64: EXPONENTS.map((e) => [e, Math.log10(Math.max(1e-16, relErr(back, numeric(s.m64, index, 10 ** e))))] as const),
      d32: EXPONENTS.map((e) => [e, Math.log10(Math.max(1e-16, relErr(s.g32[index], numeric(s.m32, index, 10 ** e))))] as const),
    }),
    [s, index, back],
  );
  const h = 10 ** exp;
  const num = numeric(s.m64, index, h);
  const err = relErr(back, num);
  const best = curves.d64.reduce((a, b) => (b[1] < a[1] ? b : a));
  const best32 = curves.d32.reduce((a, b) => (b[1] < a[1] ? b : a));
  const hText = (e: number) => (Number.isInteger(e) ? `10${superscript(e)}` : `${(10 ** e).toPrecision(2)}`);

  return (
    <DemoFrame>
      <Board>
        <Caption>Disagreement between backpropagation and the measured slope, for every step size h. Lower is better agreement; the yellow line is your h.</Caption>
        <PixelSvg height={230} label={`At h = ${hText(exp)} the relative difference is ${err.toExponential(1)}.`}>
          {(w, hh) => {
            const b = { left: 46, right: w - 12, top: 24, bottom: hh - 32 };
            const x = linear(-1, -11, b.left, b.right);
            const y = linear(-16, 0, b.bottom, b.top);
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={[-1, -3, -5, -7, -9, -11]} yTicks={[-15, -12, -9, -6, -3, 0]} xLabel="step size h" yLabel="relative difference" formatX={(v) => `10${superscript(v)}`} formatY={(v) => `10${superscript(v)}`} />
                <path d={pathThrough(curves.d32.map(([e, v]) => [x(e), y(v)]))} fill="none" stroke={INK.loss} strokeWidth={2} />
                <path d={pathThrough(curves.d64.map(([e, v]) => [x(e), y(v)]))} fill="none" stroke={INK.predict} strokeWidth={2.5} />
                <line x1={x(exp)} x2={x(exp)} y1={b.top} y2={b.bottom} stroke={INK.picked} strokeWidth={1.5} />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.predict, 'arithmetic with 16 significant digits (64-bit)'], [INK.loss, 'with 7 digits (32-bit, as the demos run)'], [INK.picked, 'your h']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Which numbers" value={group} onValueChange={setGroup} options={GROUPS.map((g) => ({ value: g.value, label: g.label }))} />
        <LabeledSlider label="Step size h (power of ten)" value={exp} min={-11} max={-1} step={0.5} onValueChange={setExp} displayValue={hText(exp)} />
        <ActionButton onClick={() => setDraw((d) => d + 1)}>Pick another number</ActionButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={back.toPrecision(8)} label="slope by backpropagation" tone="cyan" />
          <DemoStat value={num.toPrecision(8)} label={`slope measured with h = ${hText(exp)}`} />
          <DemoStat value={err.toExponential(1)} label="relative difference" alarming={err > 1e-3} />
        </div>
        <DemoCallout>
          {`Number ${index.toLocaleString('en-US')} of ${s.m64.data.length.toLocaleString('en-US')}. ${
            exp > best[0] + 1
              ? `With h = ${hText(exp)} the nudge is so big that the loss curves noticeably within it, and the measured slope is off.`
              : exp < best[0] - 1
                ? `With h = ${hText(exp)} the nudge is so small that rounding in the last digits of the loss swamps the difference.`
                : `Around h = ${hText(exp)} the two answers agree to about ${Math.max(0, Math.floor(-Math.log10(Math.max(err, 1e-16))))} significant digits, which is strong evidence that the backward pass is right.`
          } In 64-bit arithmetic the best h is near ${hText(best[0])}; with the 32-bit numbers the demos use it is near ${hText(best32[0])}, and agreement is far looser.`}
        </DemoCallout>
        <DemoNote>
          The measured slope is (loss at θ + h − loss at θ − h) ÷ 2h, which costs two passes of the model for each number; backpropagation finds all {s.m64.data.length.toLocaleString('en-US')} slopes in about the cost of one pass
          forward and one back. That difference is why networks are trained with backpropagation. The tests for this module run the same check on every kind of number in the model.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
