'use client';

import React, { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ruleConfiguration, shell, solveAtom } from '@/lib/quantum-mechanics/atoms';
import { ELEMENTS } from '@/lib/quantum-mechanics/data/elements';
import { HARTREE } from '@/lib/quantum-mechanics/units';
import { CanvasBox, DemoCallout, INK, Key, Legend, clamp, disc, drawAxes, fmt, label, line, makePlot, tick, useCanvas } from '../shared/kit';
import { useProgress } from './progress';

/** Move one 4s electron into 3d in each of nine metals and see whether the total energy falls. */

const FIRST = 21;
const COUNT = 9;
/** Real atoms with a single 4s electron in the ground state (NIST ASD). */
const SINGLE = [24, 29];
const found: number[] = [];
const compute = (i: number) => {
  const Z = FIRST + i;
  const d = Z - 20;
  const core = ruleConfiguration(18);
  const two = solveAtom(Z, [...core, shell(3, 2, d), shell(4, 0, 2)]);
  const one = solveAtom(Z, [...core, shell(3, 2, d + 1), shell(4, 0, 1)]);
  return (one.total - two.total) * HARTREE;
};

function Boxes({ s, d, best }: { s: number; d: number; best: boolean }) {
  const { up, down } = shell(3, 2, d);
  const cell = (u: boolean, v: boolean, k: number) => (
    <span key={k} className="inline-flex h-7 w-6 items-center align-top justify-center border border-current text-sm">
      {u ? '↑' : ''}
      {v ? '↓' : ''}
    </span>
  );
  return (
    <div className={`flex flex-wrap items-end gap-x-3 gap-y-1 rounded-lg border p-2 ${best ? 'border-module text-foreground' : 'border-transparent text-muted-foreground'}`}>
      <span className="text-xs">
        4s
        <br />
        {cell(s > 0, s > 1, 0)}
      </span>
      <span className="text-xs">
        3d
        <br />
        {Array.from({ length: 5 }, (_, k) => cell(k < up, k < down, k))}
      </span>
      <span className="pb-1 text-xs">{best ? 'the real atom' : 'the other arrangement'}</span>
    </div>
  );
}

export function ExceptionsDemo() {
  const box = useRef<HTMLDivElement>(null);
  const done = useProgress(found, COUNT, compute, box);
  const [Z, setZ] = useState(24);
  const i = Z - FIRST;
  const { name, symbol } = ELEMENTS[Z - 1];
  const value = i < done ? found[i] : NaN;
  const single = SINGLE.includes(Z);
  const right = Number.isFinite(value) && value < 0 === single;
  const missed = found.slice(0, done).flatMap((v, k) => (v < 0 === SINGLE.includes(FIRST + k) ? [] : [ELEMENTS[FIRST + k - 1].name.toLowerCase()]));
  const hits = found.slice(0, done).filter((v, k) => v < 0 === SINGLE.includes(FIRST + k)).length;

  const ref = useCanvas(
    (ctx, w, h) => {
      const p = makePlot(w, h, [FIRST - 0.6, FIRST + COUNT - 0.4], [-2.8, 1.6], { left: 50, right: 12, top: 14, bottom: 30 });
      drawAxes(ctx, p, [], [-2, -1, 0, 1], { yLabel: 'cost of the move (eV)', fmtY: tick });
      line(ctx, p.left, p.y(0), p.left + p.width, p.y(0), INK.axis, 1.4);
      for (let k = 0; k < COUNT; k++) {
        const z = FIRST + k;
        label(ctx, ELEMENTS[z - 1].symbol, p.x(z), p.top + p.height + 14, z === Z ? INK.text : INK.dim, 'center');
        if (k < done) {
          const y = p.y(clamp(found[k], -2.8, 1.6));
          ctx.fillStyle = z === Z ? INK.prob : 'rgba(52, 211, 153, 0.5)';
          ctx.fillRect(p.x(z - 0.32), Math.min(y, p.y(0)), p.x(z + 0.32) - p.x(z - 0.32), Math.abs(y - p.y(0)));
        }
        disc(ctx, p.x(z), p.y(SINGLE.includes(z) ? -2.6 : 1.4), 5, INK.data);
      }
    },
    [done, Z],
  );

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[270px] w-full" role="img" aria-label={`Energy to move one electron from 4s to 3d in nine metals; for ${name} it is ${Number.isFinite(value) ? fmt(value, 2) : 'not yet computed'} electronvolts`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <LabeledSlider label="Metal" value={Z} displayValue={`${name} (${symbol})`} min={FIRST} max={FIRST + COUNT - 1} onValueChange={setZ} />
        <div className="grid gap-2 sm:grid-cols-2">
          <Boxes s={2} d={Z - 20} best={!single} />
          <Boxes s={1} d={Z - 19} best={single} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={Number.isFinite(value) ? `${fmt(value, 2)} eV` : '…'} label="computed cost of moving one electron from 4s to 3d" />
          <DemoStat value={`${hits} of ${done}`} label="metals where the model picks the real arrangement" />
        </div>
        <DemoCallout>
          {!Number.isFinite(value) ? (
            <>Computing both arrangements of each metal…</>
          ) : single ? (
            <>
              Moving the electron lowers the energy, and real {name.toLowerCase()} has made the move. {Z === 24 ? 'Its six outer electrons all have the same spin, one to an orbital, which keeps them well apart.' : 'It completes the 3d shell, which by now lies deep and close to the nucleus.'}
            </>
          ) : right ? (
            <>The move costs energy, and real {name.toLowerCase()} keeps two electrons in 4s.</>
          ) : (
            <>Here the model is wrong. It says the move would lower the energy, and real {name.toLowerCase()} has not made it. The two arrangements differ by very little out of an energy of tens of thousands of electronvolts, and this approximation is known to favour d electrons.</>
          )}
        </DemoCallout>
        {done === COUNT && missed.length > 0 && (
          <p className="text-sm text-muted-foreground">The model gets these wrong: {missed.join(', ')}. The real atoms keep two electrons in 4s.</p>
        )}
        <Legend>
          <Key colour={INK.prob}>computed; below zero, the move is favoured</Key>
          <Key colour={INK.data} dot>the real atom: at the top, two in 4s; at the foot, one</Key>
        </Legend>
        <DemoNote>Real arrangements: NIST Atomic Spectra Database. The model averages over the ways to arrange the d electrons, one reason it cannot settle such close contests.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
