'use client';

import React, { useState } from 'react';
import { abs, add, arg, cx, formatComplex, formatReal, mul, powInt, type Complex } from '@/lib/complex/arithmetic';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, Legend } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** Multiply a whole shape by w, once or many times over. */

const VIEW = { re: 0, im: 0, half: 3.2 };
/** A flag: no symmetry, so a turn cannot be mistaken for a flip. */
const FLAG = [cx(0, -0.35), cx(0, 0.45), cx(0.55, 0.25), cx(0, 0.05)];

export function TurnAndStretch() {
  const [w, setW] = useState(cx(0.5, 1.2));
  const [p, setP] = useState(cx(1.5, -0.6));
  const [times, setTimes] = useState(1);
  const flag = FLAG.map((d) => add(p, d));
  const image = (k: number): Complex[] => {
    const f = powInt(w, k);
    return flag.map((z) => mul(f, z));
  };
  const size = abs(w);
  const turn = (arg(w) * 180) / Math.PI;
  const isI = abs(add(w, cx(0, -1))) < 1e-9;
  const total = powInt(w, times);

  let message: string;
  if (isI && times === 1) message = 'Multiplying by i is a quarter turn and nothing else: no stretch. Now apply it twice.';
  else if (isI && times === 2) message = 'Two quarter turns make a half turn, and a half turn takes every point z to −z. That is all i² = −1 says.';
  else if (isI) message = `${times} quarter turns: iⁿ goes round the four directions i, −1, −i, 1 and starts again.`;
  else if (Math.abs(w.im) < 0.02 && w.re < 0) message = 'A negative number is a half turn with a stretch. That is why minus times minus is plus: two half turns bring you back.';
  else if (Math.abs(w.im) < 0.02) message = 'On the positive real axis w only stretches. Pull it off the axis and it begins to turn.';
  else message = `Multiplying by w stretches by ${formatReal(size)} and turns by ${formatReal(turn, 0)}°${times > 1 ? `. Done ${times} times, that is a stretch of ${formatReal(size)}${'⁰¹²³⁴⁵⁶⁷⁸⁹'[times] ?? ''} = ${formatReal(abs(total))} and a turn of ${formatReal(turn * times, 0)}°` : ', whatever shape it is given and wherever the shape stands'}.`;

  return (
    <DemoFrame>
      <div className="mx-auto max-w-xl p-3 sm:p-4">
        <Plane
          view={VIEW}
          label="The complex plane with a flag and its image after multiplication by w"
          handles={[
            { id: 'w', label: 'The multiplier w', z: w, onMove: setW, colour: INK.output, tag: 'w' },
            { id: 'z', label: 'The flag z', z: p, onMove: setP, tag: 'z' },
          ]}
          overlay={(pen) => {
            pen.line(Array.from({ length: 73 }, (_, k) => cx(Math.cos((k * Math.PI) / 36), Math.sin((k * Math.PI) / 36))), INK.dim, { width: 1, dash: [3, 4] });
            pen.arrow(cx(0), w, INK.output, 2);
            for (let k = 1; k < times; k++) pen.line(image(k), INK.output, { width: 1.5, closed: true, fill: 'rgba(56, 189, 248, 0.08)' });
            pen.line([cx(0), p], INK.input, { width: 1, dash: [4, 4] });
            const end = mul(total, p);
            pen.line([cx(0), end], INK.output, { width: 1, dash: [4, 4] });
            pen.line(flag, INK.input, { closed: true, fill: 'rgba(251, 146, 60, 0.3)' });
            pen.line(image(times), INK.output, { closed: true, fill: 'rgba(56, 189, 248, 0.35)' });
            pen.dot(end, INK.output, 4);
            pen.text(end, times === 1 ? 'wz' : times === 2 ? 'w²z' : `w${[...String(times)].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]).join('')}z`, INK.output, { dy: 18 });
          }}
        />
      </div>
      <DemoControls>
        <Legend items={[[INK.input, 'the flag, planted at z'], [INK.output, 'the flag after multiplying by w'], [INK.dim, 'the unit circle']]} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={formatComplex(w)} label="w" />
          <DemoStat value={`× ${formatReal(size)}`} label="stretch, |w|" />
          <DemoStat value={`${formatReal(turn, 0)}°`} label="turn, arg w" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <LabeledSlider label="times applied" value={times} min={1} max={9} onValueChange={setTimes} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (setW(cx(0, 1)), setTimes(1))}>w = i</ActionButton>
          <ActionButton onClick={() => (setW(cx(-1)), setTimes(1))}>w = −1</ActionButton>
          <ActionButton onClick={() => (setW(cx(0.5, Math.sqrt(3) / 2)), setTimes(6))}>a sixth of a turn, six times</ActionButton>
        </div>
      </DemoControls>
    </DemoFrame>
  );
}
