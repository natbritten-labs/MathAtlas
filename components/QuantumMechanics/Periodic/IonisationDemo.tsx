'use client';

import React, { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ionisationEnergy } from '@/lib/quantum-mechanics/atoms';
import { ELEMENTS } from '@/lib/quantum-mechanics/data/elements';
import { HARTREE } from '@/lib/quantum-mechanics/units';
import { CanvasBox, DemoCallout, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, label, line, makePlot, useCanvas } from '../shared/kit';
import { useProgress } from './progress';

/** The energy to remove one electron, computed for each element in turn and set beside the measured one. */

const found: number[] = [];
const COUNT = ELEMENTS.length;

export function IonisationDemo() {
  const box = useRef<HTMLDivElement>(null);
  const done = useProgress(found, COUNT, (i) => ionisationEnergy(i + 1) * HARTREE, box);
  const [Z, setZ] = useState(11);
  const { name, symbol, ionisation } = ELEMENTS[Z - 1];
  const mine = Z <= done ? found[Z - 1] : NaN;
  const errors = found.slice(0, done).map((v, i) => Math.abs(v - ELEMENTS[i].ionisation));
  const mean = errors.reduce((a, b) => a + b, 0) / (errors.length || 1);
  const worst = errors.indexOf(Math.max(...errors));

  const ref = useCanvas(
    (ctx, w, h) => {
      const p = makePlot(w, h, [0, 37], [0, 27], { left: 46, right: 12, top: 16, bottom: 42 });
      drawAxes(ctx, p, [1, 10, 20, 30], [0, 5, 10, 15, 20, 25], { xLabel: 'number of protons', yLabel: 'energy to remove one (eV)' });
      line(ctx, p.x(Z), p.top, p.x(Z), p.top + p.height, INK.muted, 1, [4, 4]);
      drawCurve(ctx, p, ELEMENTS.map((e, i): [number, number] => [i + 1, e.ionisation]), INK.dataSoft, 1.4);
      drawCurve(ctx, p, found.slice(0, done).map((v, i): [number, number] => [i + 1, v]), INK.prob, 1.6);
      for (let i = 0; i < done; i++) {
        ctx.beginPath();
        ctx.arc(p.x(i + 1), p.y(found[i]), i === Z - 1 ? 6 : 4, 0, 2 * Math.PI);
        ctx.strokeStyle = INK.prob;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ELEMENTS.forEach((e, i) => {
        disc(ctx, p.x(i + 1), p.y(e.ionisation), i === Z - 1 ? 4 : 2.6, INK.data);
        if ([1, 9, 17, 35, 2, 10, 18].includes(i)) label(ctx, e.symbol, p.x(i + 1), p.y(e.ionisation) + ([2, 10, 18].includes(i) ? 17 : -16), INK.text, 'center');
      });
    },
    [done, Z],
  );

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[340px] w-full" role="img" aria-label={`Ionisation energies of ${COUNT} elements, measured, and computed for ${done} of them with a mean error of ${fmt(mean, 2)} electronvolts`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <LabeledSlider label="Element" value={Z} displayValue={`${name} (${symbol})`} min={1} max={COUNT} onValueChange={setZ} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={Number.isFinite(mine) ? `${fmt(mine, 2)} eV` : '…'} label={`computed for ${symbol}`} />
          <DemoStat value={`${fmt(ionisation, 2)} eV`} label="measured" tone="rose" />
          <DemoStat value={done > 0 ? `${fmt(mean, 2)} eV` : '…'} label={`average miss, ${done} ${done === 1 ? 'element' : 'elements'}`} />
        </div>
        <DemoCallout>
          {done < COUNT ? (
            <>Computing: {done} of {COUNT} elements done. Each needs the atom, and then the atom with one electron gone.</>
          ) : [2, 10, 18, 36].includes(Z) ? (
            <>{name} ends a row. Its shell is full, and its electrons are held harder than those of any neighbour.</>
          ) : [3, 11, 19].includes(Z) ? (
            <>{name} begins a row. Its outer electron is alone in a new shell and comes off for {fmt(ionisation, 1)} eV, about {fmt(ELEMENTS[Z - 2].ionisation / ionisation, 1)} times less than for {ELEMENTS[Z - 2].name.toLowerCase()} just before it.</>
          ) : [8, 16, 34].includes(Z) ? (
            <>A small dip after {ELEMENTS[Z - 2].name.toLowerCase()}. The three p electrons there had one spin and stayed out of each other’s way. The fourth has to pair up with one of them, and is easier to remove.</>
          ) : [5, 13, 31].includes(Z) ? (
            <>The s electrons are paired and full. The new one goes into p, a little farther out and better screened, and comes off more easily.</>
          ) : (
            <>
              The rows of the periodic table are in this curve: a climb as the shell fills and the nucleus gains charge, then a fall as a new shell begins. The computed curve misses worst at {ELEMENTS[worst].name.toLowerCase()}, by {fmt(errors[worst], 2)} eV.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.prob}>computed (rings)</Key>
          <Key colour={INK.data} dot>measured</Key>
        </Legend>
        <DemoNote>
          Measured values: NIST Atomic Spectra Database. The computed value is the difference between two total energies in the same model as above. Nothing in it is fitted to these data. The arrangements of electrons, for atoms and ions, are the observed ones.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
