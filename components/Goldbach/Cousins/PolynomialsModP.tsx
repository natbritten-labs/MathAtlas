'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { polyGoldbach, polySplits, polynomialText } from '@/lib/goldbach/cousins';
import { digits } from '@/lib/twin-primes/function-field';
import { Board, Caption, Key, PixelSvg, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const LARGEST: Record<number, number> = { 2: 9, 3: 6, 5: 4, 7: 3 };

/** Goldbach for polynomials with coefficients mod q: exact counts for each target. */
export function PolynomialsModP() {
  const [q, setQ] = useState(3);
  const [degree, setDegree] = useState(5);
  const [pick, setPick] = useState(100);
  const d = Math.min(degree, LARGEST[q]);
  const size = q ** d;
  const A = pick % size;
  const setting = useMemo(() => polyGoldbach(q, d), [q, d]);
  // Counts for up to 120 targets spread evenly over all of them, and for the chosen one.
  const sample = useMemo(() => {
    const k = Math.min(120, size);
    return Array.from({ length: k }, (_, i) => Math.floor((i * size) / k)).map((a) => ({ a, count: polySplits(setting, a).length }));
  }, [setting, size]);
  const splits = useMemo(() => polySplits(setting, A), [setting, A]);
  const top = Math.max(...sample.map((s) => s.count), splits.length, 1);
  const zeros = sample.filter((s) => s.count === 0).length;
  const target = [...digits(A, q, d), 1];
  // Mod 2, both parts must be odd at 0 and at 1 (once their degree passes 1), so the target must vanish at both.
  const at1 = target.reduce((s, c) => s + c, 0) % q;
  const twoEven = q === 2 && target[0] === 0 && at1 === 0;
  const show = splits[Math.floor(splits.length / 2)];

  return (
    <DemoFrame>
      <Board>
        <p className="text-base font-semibold [overflow-wrap:anywhere]" style={{ color: INK.sum }}><MathText>{polynomialText(target, 'T')}</MathText></p>
        <p className="[overflow-wrap:anywhere]" style={{ color: INK.prime }}>
          {show ? <><MathText>{`= (${polynomialText([...digits(show[0], q, d), 1], 'T')})`}</MathText> <MathText>{`+ (${polynomialText([...digits(show[2], q, d - 1), 1].map((c) => (c * show[1]) % q), 'T')})`}</MathText></> : 'no split of this kind'}
        </p>
        <Caption>{sample.length === size ? 'Splits for every target' : `Splits for ${sample.length} targets out of ${whole(size)}`} of degree {d}, mod {q}</Caption>
        <PixelSvg height={170} label={`Split counts across targets, from ${Math.min(...sample.map((s) => s.count))} to ${top}. Your target has ${splits.length}.`}>
          {(w, h) => {
            const step = (w - 8) / sample.length;
            const y = (v: number) => h - 6 - (v / top) * (h - 26);
            return (
              <>
                {sample.map((s, i) => <rect key={s.a} x={4 + i * step} width={Math.max(1, step - 1)} y={s.count ? y(s.count) : h - 9} height={s.count ? h - 6 - y(s.count) : 3} fill={s.count ? INK.sum : INK.bad} onClick={() => setPick(s.a)} />)}
                <line x1={4} x2={w - 4} y1={y(splits.length)} y2={y(splits.length)} stroke={INK.picked} strokeWidth={2} strokeDasharray="5 4" />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.sum, 'one target and its number of splits'], [INK.bad, 'no split'], [INK.picked, 'your target']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Coefficients mod" value={q} onValueChange={setQ} options={[2, 3, 5, 7].map((v) => ({ value: v, label: `mod ${v}` }))} />
        <LabeledSlider label="Degree" value={d} min={3} max={LARGEST[q]} onValueChange={setDegree} />
        <LabeledSlider label="Target" value={A} displayValue={`${whole(A + 1)} of ${whole(size)}`} min={0} max={size - 1} onValueChange={setPick} />
        <ActionButton onClick={() => setPick((A * 31 + 17) % size)}>Another target</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={whole(splits.length)} label={splits.length === 1 ? 'split for your target' : 'splits for your target'} />
          <DemoStat value={zeros ? `${zeros} of ${sample.length}` : 'none'} label="targets shown with no split" tone="rose" />
        </div>
        <DemoCallout>
          {q === 2
            ? twoEven
              ? `Mod 2 there is a rule like “even”: the target must be 0 at T = 0 and at T = 1. ${splits.length ? 'This one passes, and it splits.' : 'This one passes, and still it has no split at this small degree.'}`
              : `Mod 2 this target is ${target[0] ? 'not 0 at T = 0' : 'not 0 at T = 1'}. Irreducible polynomials of degree 2 or more are never 0 at either place, so two of them always add to something that is. This target is “odd”, and it has no split.`
            : zeros === 0 && splits.length === 0
              ? 'Every bar shown has a split, but your target has none. Exceptions like this are found only at small degrees here.'
              : zeros === 0
              ? `Every target shown splits. ${splits.length ? `Yours does so in ${whole(splits.length)} ${splits.length === 1 ? 'way' : 'ways'}.` : ''} No rule like “even” is needed once there are more than two coefficients to choose from.`
              : 'At this small degree some targets have no split. Raise the degree and the red marks go away.'}
        </DemoCallout>
        <DemoNote>A split here is an irreducible of the target’s degree with leading coefficient 1, plus an irreducible of one degree less. Every count is exact.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
