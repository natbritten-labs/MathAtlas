'use client';

import React, { useMemo, useState } from 'react';
import { Plane } from '@/components/ComplexAnalysis/shared/Plane';
import { cx, exp, formatComplex } from '@/lib/complex/arithmetic';
import { bent, gap, spiral, sumAlong } from '@/lib/schanuel/periods';
import { Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, Panels, small, Stat, Verdict, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Any number z is the integral of du/u along a path from 1 to e^z. */
export function WalkAroundZero() {
  const [z, setZ] = useState(cx(0.6, 2));
  const [turns, setTurns] = useState(1);
  const [bend, setBend] = useState(0);
  const [chords, setChords] = useState(40);
  const path = useMemo(() => bent(spiral(z, turns), bend), [z, turns, bend]);
  const total = cx(z.re, z.im + 2 * Math.PI * turns);
  const sum = sumAlong(path, chords);
  const smooth = Array.from({ length: 361 }, (_, k) => path(k / 360));
  const steps = Array.from({ length: chords + 1 }, (_, k) => path(k / chords));
  const far = Math.max(1.3, ...smooth.map((u) => Math.hypot(u.re, u.im)));
  const end = exp(z);
  const clamp = (v: number, m: number) => Number(Math.max(-m, Math.min(m, v)).toFixed(2));
  // The view covers all z that the handle can reach, with the turns added on.
  return (
    <DemoFrame>
      <Board>
        <Panels>
          <Plane
            view={{ re: 0, im: 0, half: 3.4 }}
            label="The plane of z, with a handle"
            caption="First picture: the number z. Drag it."
            handles={[{ id: 'z', label: 'z', z, colour: INK.input, tag: 'z', onMove: (w) => setZ(cx(clamp(w.re, 1.3), clamp(w.im, 3.1))) }]}
            overlay={(pen) => pen.line([cx(0), z], INK.input, { width: 2, dash: [5, 4] })}
          />
          <Plane
            view={{ re: 0, im: 0, half: far * 1.15 }}
            label="The path from 1 to e to the z in the plane of u"
            caption={<>Second picture: a path from 1 to e<sup>z</sup></>}
            overlay={(pen) => {
              pen.line(smooth, INK.path, { width: 3, halo: true });
              if (chords <= 60) pen.line(steps, INK.other, { width: 1.5 });
              pen.cross(cx(0), INK.bad, 7);
              pen.dot(cx(1), INK.white, 6);
              pen.dot(end, INK.input, 7);
            }}
          />
        </Panels>
        <Key items={[[INK.path, 'the path'], [INK.other, 'straight steps'], [INK.white, 'start, u = 1'], [INK.input, 'end, u = e^z'], [INK.bad, 'u = 0, never touched']].map(([c, t]) => [c, withMath(t)] as [string, React.ReactNode])} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Extra turns around 0" value={turns} min={-2} max={3} step={1} onValueChange={setTurns} displayValue={String(turns).replace('-', '−')} />
        <LabeledSlider label="Bend the path" value={bend} min={-1} max={1} step={0.05} onValueChange={setBend} displayValue={bend.toFixed(2).replace('-', '−')} />
        <LabeledSlider label="Steps in the sum" value={chords} min={8} max={400} step={4} onValueChange={setChords} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={formatComplex(sum, 4)} label="sum of (step in u) / u" />
          <Stat value={formatComplex(total, 4)} label={turns ? `z ${turns > 0 ? '+' : '−'} ${Math.abs(turns) === 1 ? '' : `${Math.abs(turns)} · `}2πi` : 'z itself'} />
        </div>
        <DemoCallout>
          {gap(sum, total) > 0.5 && chords < 60 ? (
            <><Verdict good={null}>The steps are too coarse.</Verdict> With {chords} steps the straight pieces cut across too much of the path. Take more.</>
          ) : (
            <><Verdict good>The sum closes in on {turns ? 'z plus whole turns' : 'z'}.</Verdict> It is off by {withMath(small(gap(sum, total)))}. Bending the path changes nothing in the limit. {turns ? <>Each turn around 0 adds 2πi, and nothing else can.</> : 'Going around 0 would.'}</>
          )}
        </DemoCallout>
        <DemoNote>So z, e<sup>z</sup> and 2πi all belong to one picture: a start, an end, and a hole to go around. The proof that OpenAI released in December 2026, not yet refereed, begins with exactly this formula.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
