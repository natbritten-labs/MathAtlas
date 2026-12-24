'use client';

import React, { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { sigmaFor } from '@/lib/codes/channel';
import { receivePicture, type Reception } from '@/lib/codes/hadamard';
import { MARS, MARS_HEIGHT, MARS_WIDTH } from '@/lib/codes/mars';
import { makeRng } from '@/lib/codes/random';
import { Board, Caption, Panels, percent } from '../shared/Kit';
import { PaintGrid } from '../shared/PaintGrid';

const GREYS = Array.from({ length: 64 }, (_, v) => `rgb(${[v, v, v].map((x) => Math.round((x * 255) / 63)).join()})`);
const NAMES: Record<Reception, string> = { plain: 'No code', hard: 'Coded, bits rounded first', soft: 'Coded, voltages kept' };

/** A photograph of Mars sent through Gaussian noise with the same energy per bit, with and without Mariner's code. */
export function MarsPicture() {
  const [tenths, setTenths] = useState(30);
  const [how, setHow] = useState<Reception>('plain');
  const [seed, setSeed] = useState(1);
  const slow = useDeferredValue(tenths);
  const all = useMemo(() => {
    const db = slow / 10;
    return Object.fromEntries((['plain', 'hard', 'soft'] as const).map((h, i) => {
      const picture = receivePicture(MARS, sigmaFor(db, h === 'plain' ? 1 : 6 / 32), h, makeRng(10 * seed + i));
      return [h, { picture, wrong: picture.reduce((n, v, k) => n + (v !== MARS[k] ? 1 : 0), 0) }];
    })) as Record<Reception, { picture: number[]; wrong: number }>;
  }, [seed, slow]);
  const mine = all[how];
  const sent = useCallback((i: number) => GREYS[MARS[i]], []);
  const got = useCallback((i: number) => GREYS[mine.picture[i]], [mine]);
  const share = (h: Reception) => all[h].wrong / MARS.length;

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div className="space-y-1">
            <Caption>First picture: what the camera saw</Caption>
            <PaintGrid cols={MARS_WIDTH} rows={MARS_HEIGHT} max={440} smooth colour={sent} label="Volcanic craters at the summit of Ascraeus Mons on Mars, photographed by Mariner 9." />
          </div>
          <div className="space-y-1">
            <Caption>Second picture: what the ground receives. {NAMES[how]}.</Caption>
            <PaintGrid cols={MARS_WIDTH} rows={MARS_HEIGHT} max={440} smooth colour={got} label={`The same picture with ${percent(share(how))} of its dots wrong.`} />
          </div>
        </Panels>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="How the picture is sent" value={how} onValueChange={setHow} options={(Object.keys(NAMES) as Reception[]).map((v) => ({ value: v, label: NAMES[v] }))} />
        <LabeledSlider label="Energy spent on each bit of picture, compared with the noise" value={tenths} displayValue={`${(tenths / 10).toFixed(1)} dB`} min={-20} max={100} onValueChange={setTenths} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>Fresh noise</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          {(['plain', 'hard', 'soft'] as const).map((h) => <DemoStat key={h} value={all[h].wrong === 0 ? 'none' : percent(share(h))} label={`dots wrong: ${NAMES[h].toLowerCase()}`} tone={h === 'soft' ? 'emerald' : h === 'hard' ? 'amber' : 'rose'} />)}
        </div>
        <DemoCallout tone={how === 'soft' ? 'emerald' : undefined}>
          {how === 'plain'
            ? `Each dot is six bits, and one wrong bit can turn black into grey or white. ${all.plain.wrong ? percent(share('plain')) : 'None'} of the dots are wrong. Now send the same picture, with the same total energy, using the code.`
            : how === 'hard'
              ? `The code spreads six bits over 32 weak pulses. Rounding each pulse to 0 or 1 before decoding throws away how sure we were of it, ${all.hard.wrong ? `and ${percent(share('hard'))} of the dots are still wrong.` : 'though at this energy no dot is wrong.'}`
              : all.soft.wrong + all.plain.wrong === 0
                ? 'With this much energy the picture arrives whole even without a code. Lower the energy to see what the code is for.'
                : share('soft') < share('plain')
                ? `Each of the 32 pulses is so weak that many are read wrongly, yet the decoder weighs them all together. ${all.soft.wrong ? percent(share('soft')) : 'None'} of the dots are wrong, against ${percent(share('plain'))} with no code and the same energy.`
                : `Below a certain energy the code does no better than nothing: here ${percent(share('soft'))} against ${percent(share('plain'))}. Every code has such a point.`}
        </DemoCallout>
        <DemoNote>
          The comparison is fair on energy, not on bandwidth: the coded picture uses over five times as many pulses, each correspondingly weaker. A decibel scale: 3 dB more is twice the energy. Picture: the summit of Ascraeus Mons, Mariner 9,{' '}
          <a href="https://science.nasa.gov/photojournal/mariner-9-views-ascraeus-mons-standing-above-the-martian-dust-storm" className="text-module hover:underline">NASA/JPL PIA02999</a>, cropped and reduced to {MARS_WIDTH} × {MARS_HEIGHT} dots of 64 greys.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
