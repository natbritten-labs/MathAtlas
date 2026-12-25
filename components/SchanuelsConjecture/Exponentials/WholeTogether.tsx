'use client';

import React, { useMemo, useState } from 'react';
import { ratioOfLogs, togetherWhole } from '@/lib/schanuel/exponentials';
import { Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Dots, Key, LabeledSlider, OptionGroup, Plot, powerTick, small, Stat, ToggleButton, Verdict, whole, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const PAIRS = [[2, 3], [2, 10], [4, 9], [4, 8], [2, 4], [6, 35]] as const;
/** Pick t so that the first power is whole. How close to whole is the other? */
export function WholeTogether() {
  const [pair, setPair] = useState(0);
  const [third, setThird] = useState(false);
  const [size, setSize] = useState(4);
  const [a, b] = PAIRS[pair];
  const others = useMemo(() => (third ? [b, 5] : [b]), [third, b]);
  const most = Math.round(10 ** size);
  const all = useMemo(() => togetherWhole(a, others, most), [a, others, most]);
  const hits = all.filter((x) => x.hit);
  const misses = all.filter((x) => !x.hit);
  const best = misses.reduce<(typeof all)[number] | null>((m, x) => (!m || x.off < m.off ? x : m), null);
  const tied = !!ratioOfLogs(b, a);
  // 2, 5 and 10 are tied together too, so the theorem about three independent bases says nothing.
  const linked = third && a * 5 === b;
  const FLOOR = -6;
  const dots = useMemo(() => {
    // A fair sample of the misses, with every close one kept.
    const step = Math.max(1, Math.ceil(misses.length / 1500));
    return misses.filter((x, i) => i % step === 0 || x.off < 0.012);
  }, [misses]);
  const names = [`${a}^t`, `${b}^t`, ...(third ? ['5^t'] : [])];
  return (
    <DemoFrame>
      <Board>
        <Plot height={310} label="Each whole value of the first power against the distance of the others from a whole number" x={[0, size]} y={[FLOOR - 0.6, 0]} xTicks={Array.from({ length: Math.floor(size) + 1 }, (_, k) => k)} yTicks={[-6, -4, -2, 0]} formatX={powerTick} formatY={(v) => (v === FLOOR ? 'exact' : powerTick(v))} xLabel={`value of the first power`} yLabel="distance from a whole number">
          {(s) => (
            <g>
              <Dots at={dots.map((x) => [s.x(Math.log10(x.n)), s.y(Math.max(FLOOR + 0.3, Math.log10(x.off)))])} r={1.8} color={INK.slate} opacity={0.65} />
              {best && <circle cx={s.x(Math.log10(best.n))} cy={s.y(Math.max(FLOOR + 0.3, Math.log10(best.off)))} r={6} fill={INK.bad} />}
              {hits.filter((_, i) => i < 60 || i % Math.ceil(hits.length / 300) === 0).map((x) => <circle key={x.n} cx={s.x(Math.log10(x.n))} cy={s.y(FLOOR)} r={4.5} fill={INK.good} />)}
            </g>
          )}
        </Plot>
        <Key items={[[INK.good, 'all whole at once'], [INK.bad, 'the nearest miss'], [INK.slate, 'other misses']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="The two bases" value={pair} onValueChange={setPair} options={PAIRS.map(([p, q], i) => ({ value: i, label: `${p} and ${q}` }))} />
        <ToggleButton pressed={third} onPressedChange={setThird}><span>Ask 5<sup>t</sup> to be whole as well</span></ToggleButton>
        <LabeledSlider label="Search up to a first power of" value={size} min={1.5} max={5} step={0.5} onValueChange={setSize} displayValue={whole(most)} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={whole(hits.length)} label={`values of t that make ${third ? 'all three' : 'both'} whole`} />
          {best && <Stat value={withMath(small(best.off))} label={`nearest miss, at t ≈ ${best.t.toFixed(4)}`} />}
        </div>
        <DemoCallout>
          {tied ? (
            <><Verdict good={null}>{b} and {a} are powers of one number.</Verdict> {third ? <>So {withMath(names[0])} and {withMath(names[1])} are tied together, and 5<sup>t</sup> decides. {hits.length ? 'All the hits found are at whole values of t.' : 'There is no hit in this range.'}</> : 'So the two powers are tied together, and there are many hits at values of t that are not even fractions.'}</>
          ) : linked ? (
            <><Verdict good={null}>The third base adds nothing.</Verdict> 5<sup>t</sup> is 10<sup>t</sup> ÷ 2<sup>t</sup>, so it is a fraction as soon as the other two are whole. The six exponentials theorem needs three bases with no such link. This is still the harder question about two bases.</>
          ) : third ? (
            <><Verdict good>Settled in the 1960s.</Verdict> No product of powers of these three bases is 1. For such bases the six exponentials theorem says that t must be a fraction whenever {withMath(names.join(', '))} are all whole.</>
          ) : (
            <><Verdict good={null}>Two bases are harder.</Verdict> Every hit found here has {a === 4 ? 't a whole number or a half' : 't a whole number'}. That no others exist is a case of the four exponentials conjecture, which follows from Schanuel’s conjecture. The misses keep getting closer as you search further.</>
          )}
        </DemoCallout>
        <DemoNote>The demo sets {withMath(names[0])} = 2, 3, 4 and so on, which fixes t, and then looks at the other {third ? 'powers' : 'power'}. The exact hits are found by factoring. Only the closest misses are drawn in full when there are many.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
