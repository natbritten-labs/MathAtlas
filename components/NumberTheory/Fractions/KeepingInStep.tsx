'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { misses } from '@/lib/number-theory/unfold';
import { gcd } from '@/lib/number-theory/divisibility';
import { Board, Caption, Key, Reading, Readings, Stage, clamp, count, dot, niceTicks, segment, text } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

interface Rhythm {
  id: string; label: string; rate: number; most: number; first: number;
  cycle: string; extra: string; unit: string; caption: string;
  named: Record<number, string>;
  say: (c: number, l: number, miss: number) => string;
  note: string;
}
const YEAR = 365.24219;
const MONTH = 29.530589;
const YEAR_OF_SATURN = 77708431 / 2640858;
const RHYTHMS: Rhythm[] = [
  {
    id: 'leap', label: 'Leap years', rate: YEAR - 365, most: 420, first: 33, cycle: 'Years in a cycle', extra: 'Leap years in it', unit: 'days',
    caption: 'Days out of step after one cycle, with the best number of leap years', named: { 4: 'Julian', 33: '33 years', 128: '128 years', 400: 'Gregorian' },
    say: (c, l, miss) => `${l} leap ${l === 1 ? 'year' : 'years'} in every ${c}. The calendar slips one day against the seasons in about ${count(Math.round(c / Math.abs(miss)))} years.${c === 4 ? ' This is Julius Caesar’s calendar of 46 BC.' : c === 400 ? ' This is the calendar of Pope Gregory XIII, from 1582.' : c === 33 ? ' The Persian calendar comes close to this rule.' : ''}`,
    note: 'Uses a year of 365.24219 days, the mean tropical year for the year 2000. Its length changes slowly, so slips over many thousands of years are only a guide.',
  },
  {
    id: 'moon', label: 'Moon and Sun', rate: YEAR / MONTH - 12, most: 120, first: 19, cycle: 'Years in a cycle', extra: 'Years with a 13th month', unit: 'months',
    caption: 'Months out of step after one cycle, with the best number of 13-month years', named: { 8: '8 years', 19: 'Meton' },
    say: (c, l, miss) => `Add a thirteenth month in ${l} of every ${c} years, and Moon and Sun come back together to within ${(Math.abs(miss) * MONTH).toFixed(2)} days.${c === 19 ? ' Babylonian and Greek astronomers knew this cycle, named after Meton of Athens. The Hebrew calendar still uses it.' : ''}`,
    note: 'Uses a month of 29.530589 days from new moon to new moon, and a year of 365.24219 days.',
  },
  {
    id: 'music', label: 'Notes in an octave', rate: Math.log2(1.5), most: 120, first: 12, cycle: 'Equal steps in an octave', extra: 'Steps in a fifth', unit: 'steps',
    caption: 'How far a pure fifth lies from the nearest step, in steps', named: { 5: '5', 12: 'piano', 41: '41', 53: '53' },
    say: (c, l, miss) => `Divide the octave into ${c} equal ${c === 1 ? 'step' : 'steps'} and ${l} of them ${l === 1 ? 'makes' : 'make'} a fifth that is ${miss > 0 ? 'sharp' : 'flat'} by ${((Math.abs(miss) / c) * 1200).toFixed(2)} cents, hundredths of a piano semitone.${c === 12 ? ' That is close enough for the piano.' : ''}`,
    note: 'A pure fifth has the frequency ratio 3 : 2, so it takes up log₂(3 ⁄ 2) = 0.58496… of an octave.',
  },
  {
    id: 'saturn', label: 'Gears for Saturn', rate: YEAR_OF_SATURN, most: 60, first: 7, cycle: 'Teeth on the small gear', extra: 'Teeth on the large gear', unit: 'teeth',
    caption: 'Teeth out of step after one turn of the small gear’s count', named: { 7: 'Huygens' },
    say: (c, l) => `Gears of ${l} and ${c} teeth turn a model Saturn once in ${(l / c).toFixed(4)} years. After a hundred years it is ${(Math.abs(100 / (l / c) - 100 / YEAR_OF_SATURN) * 360).toFixed(2)}° from its place.${c === 7 ? ' Christiaan Huygens chose this pair for his planetarium in the 1680s, using continued fractions.' : ''}`,
    note: 'Uses Huygens’s own ratio, 77,708,431 : 2,640,858. A gear with that many teeth cannot be cut.',
  },
];

/** Which short cycle keeps two rhythms together best? Records are the cuts of a continued fraction. */
export function KeepingInStep() {
  const [id, setId] = useState('leap');
  const [reach, setReach] = useState(140);
  const [c, setC] = useState(33);
  const r = RHYTHMS.find((x) => x.id === id)!;
  const most = Math.min(reach, r.most);
  const all = useMemo(() => misses(r.rate, r.most), [r]);
  const here = all[clamp(c, 1, most) - 1];
  const records = all.slice(0, most).filter((m) => m.record);
  const next = records.find((m) => m.c > here.c);
  const g = gcd(here.l, here.c);
  const frame = (w: number, h: number) => ({ left: 38, right: w - 12, top: 22, bottom: h - 34 });
  return (
    <DemoFrame>
      <Board>
        <Caption>{r.caption}. Drag to choose a cycle.</Caption>
        <Stage
          height="clamp(300px, 50vw, 420px)"
          label={`Cycles up to ${most}. At ${here.c} the best count is ${here.l}, out by ${here.miss.toFixed(4)} ${r.unit}.`}
          deps={[r, most, here.c]}
          onDrag={(e) => { const b = frame(e.w, e.h); setC(clamp(Math.round(((e.x - b.left) / (b.right - b.left)) * most), 1, most)); }}
          onNudge={(right, up) => setC(clamp(here.c + right + 10 * up, 1, most))}
          draw={(ctx, w, h) => {
            const b = frame(w, h);
            const X = (v: number) => b.left + (v / most) * (b.right - b.left);
            const Y = (v: number) => (b.top + b.bottom) / 2 - v * (b.bottom - b.top);
            for (const v of [-0.5, -0.25, 0.25, 0.5]) { segment(ctx, b.left, Y(v), b.right, Y(v), INK.grid); text(ctx, v < 0 ? `−${-v}` : String(v), b.left - 6, Y(v), { size: 11, align: 'right', colour: INK.dim }); }
            for (const v of niceTicks(0, most, w < 480 ? 4 : 8)) if (v) text(ctx, String(v), X(v), b.bottom + 13, { size: 11, colour: INK.dim });
            text(ctx, r.cycle.toLowerCase(), (b.left + b.right) / 2, h - 7, { size: 11, colour: INK.dim });
            text(ctx, r.unit, b.left, 9, { size: 11, align: 'left', colour: INK.dim });
            segment(ctx, b.left, Y(0), b.right, Y(0), INK.good, 2);
            const thin = clamp((b.right - b.left) / most / 2.2, 1.2, 5);
            for (const m of all.slice(0, most)) {
              if (!m.record) segment(ctx, X(m.c), Y(0), X(m.c), Y(m.miss), alpha(INK.other, 0.28), 1);
              dot(ctx, X(m.c), Y(m.miss), m.record ? 6 : thin, m.record ? INK.prime : alpha(INK.other, 0.75), m.record ? INK.background : undefined);
            }
            const used: number[] = [];
            for (const [key, name] of Object.entries(r.named)) {
              const m = all[Number(key) - 1];
              if (!name || m.c > most) continue;
              const x = clamp(X(m.c), b.left + 4, b.right - 28);
              if (used.some((u) => Math.abs(u - x) < 58)) continue;
              used.push(x);
              segment(ctx, X(m.c), Y(m.miss) - 7, X(m.c), Y(0.33), INK.faint, 1);
              text(ctx, name, x, Y(0.36), { size: 12, halo: true });
            }
            segment(ctx, X(here.c), b.top, X(here.c), b.bottom, INK.white, 1, [4, 4]);
            dot(ctx, X(here.c), Y(here.miss), 8, INK.white, INK.background);
          }}
        />
        <Key items={[[INK.prime, 'closer than any shorter cycle'], [INK.other, 'the rest'], [INK.good, 'perfectly in step']]} />
        <Readings>
          <Reading name={r.cycle}>{here.c}</Reading>
          <Reading name={r.extra} colour={INK.prime}>{here.l}</Reading>
          <Reading name={`Out by, in ${r.unit}`}>{here.miss < 0 ? '−' : '+'}{Math.abs(here.miss).toFixed(4)}</Reading>
          <Reading name="A record?" colour={here.record ? INK.good : INK.text}>{here.record ? 'yes' : 'no'}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="What to keep in step" value={id} options={RHYTHMS.map((x) => ({ value: x.id, label: x.label }))} onValueChange={(v) => { const n = RHYTHMS.find((x) => x.id === v)!; setId(v); setC(n.first); setReach(Math.min(140, n.most)); }} />
        <LabeledSlider label="Longest cycle to consider" value={most} min={20} max={r.most} step={5} onValueChange={(v) => { setReach(v); setC((x) => Math.min(x, v)); }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setC((next ?? records[0]).c)}>{next ? 'Next record' : 'First record'}</ActionButton>
        </div>
        <DemoCallout tone={here.record ? 'emerald' : undefined}>
          {r.say(here.c, here.l, here.miss)}{g > 1 ? ` The same rule as ${here.l / g} in ${here.c / g}, repeated.` : ''}
        </DemoCallout>
        <DemoNote>{r.note} The records at {records.slice(0, 7).map((m) => m.c).join(', ')}{records.length > 7 ? ', …' : ''} come from cutting a continued fraction.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
