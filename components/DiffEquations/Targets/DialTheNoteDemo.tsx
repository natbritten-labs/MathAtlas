'use client';

import { useMemo, useRef, useState } from 'react';
import { CurvePad, sample } from '@/components/PartialDifferentialEquations/shared/CurvePad';
import { playPartials } from '@/components/Fourier/shared/audio';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { useDemoSound } from '@/components/WavesAndOptics/shared/kit';
import { crossings, notes, pluck } from '@/lib/diff-equations/target';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, Row, Stage, Stats, trace } from '../shared/kit';

const N = 121;
const BASE = 220;
const SHAPES = [
  { name: 'Even', f: () => 1 },
  { name: 'Thick at one end', f: (x: number) => 0.4 + 2.2 * x },
  { name: 'A bead in the middle', f: (x: number) => 0.8 + 2 * Math.exp(-(((x - 0.5) / 0.06) ** 2)) },
  { name: 'Thin in the middle', f: (x: number) => 0.5 + 6 * (x - 0.5) ** 2 },
];
/** Turn the dial until the far end of the string comes out at zero: only certain notes fit. */
export function DialTheNoteDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [rho, setRho] = useState(() => sample(SHAPES[1].f, N));
  const [dial, setDial] = useState(1.6);
  const sound = useDemoSound(box);
  // Pitch 1 is the ground tone of an even string of weight 1: λ = π².
  const lambda = (Math.PI * dial) ** 2;
  const y = useMemo(() => pluck(rho, lambda), [rho, lambda]);
  const own = useMemo(() => notes(rho, 5).map((l) => Math.sqrt(l) / Math.PI), [rho]);
  const top = Math.max(...Array.from(y, Math.abs), 1e-9);
  const end = y[y.length - 1] / top;
  const near = own.map((v, k) => ({ k, v, off: Math.abs(v - dial) })).sort((a, b) => a.off - b.off)[0];
  const fits = near.off < 0.006;
  const inside = crossings(y);
  const ends = useMemo(() => trace((d) => { const p = pluck(rho, (Math.PI * d) ** 2, 120); return p[p.length - 1] / Math.max(...Array.from(p, Math.abs)); }, 0.2, 5, 160), [rho]);
  const spread = own.slice(1, 4).map((v) => v / own[0]);
  return (
    <DemoFrame>
      <div ref={box}>
        <CurvePad
          label="Weight of the string along its length. Draw it."
          values={rho}
          onChange={(v) => setRho(v.map((q) => clamp(q, 0.15, 3)))}
          axes={{ x: [0, 1], y: [0, 3], xTicks: [0, 0.5, 1], yTicks: [0, 1, 2, 3], yName: 'draw how heavy the string is along its length', left: 30, bottom: 24 }}
          height={() => 150}
        />
        <Stage
          label="The string started at one end with the chosen note"
          height={(w) => clamp(w * 0.36, 220, 290)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0, 1], y: [-1.15, 1.15], xTicks: [0, 0.5, 1], yTicks: [0], xName: 'along the string', yName: 'swing', left: 30, bottom: 36 });
            c.level(0, INK.axis, []);
            // Thick where the string is heavy.
            c.inside(() => {
              ctx.strokeStyle = fits ? INK.good : INK.path;
              ctx.lineCap = 'round';
              for (let i = 1; i < y.length; i++) {
                ctx.lineWidth = 1.2 + 2.6 * Math.sqrt(rho[Math.min(N - 1, Math.round((i / (y.length - 1)) * (N - 1)))]);
                ctx.beginPath();
                ctx.moveTo(c.X((i - 1) / (y.length - 1)), c.Y(y[i - 1] / top));
                ctx.lineTo(c.X(i / (y.length - 1)), c.Y(y[i] / top));
                ctx.stroke();
              }
              ctx.lineCap = 'butt';
            });
            c.dot(0, 0, INK.start, 6);
            c.dot(1, 0, INK.exact, 5);
            c.dot(1, end, fits ? INK.good : INK.warn, 6);
          }}
        />
        <Stage
          label="Where the far end comes out, for every setting of the dial"
          height={() => 150}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0.2, 5], y: [-1.1, 1.1], xTicks: [1, 2, 3, 4, 5], yTicks: [0], xName: 'dial', yName: 'where the far end comes out', left: 30, bottom: 34 });
            c.level(0, INK.axis, []);
            c.curve(ends, INK.wall, 2);
            for (const v of own) if (v <= 5) c.dot(v, 0, INK.good, 5);
            c.upright(dial, INK.path, []);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.start}>weight of the string</Key>
          <Key colour={INK.path}>the string at this note</Key>
          <Key colour={INK.warn} dot>misses the far end</Key>
          <Key colour={INK.good} dot>notes that fit</Key>
        </Legend>
        <LabeledSlider label="Dial: pitch of the note" value={dial} min={0.2} max={5} step={0.002} displayValue={`${fmt(dial, 2)} (${fmt(BASE * dial, 0)} Hz)`} onValueChange={setDial} />
        <Row>
          {own.slice(0, 4).map((v, k) => <ActionButton key={k} onClick={() => setDial(clamp(v, 0.2, 5))} disabled={v > 5}>Note {k + 1}</ActionButton>)}
          {SHAPES.map((s) => <ActionButton key={s.name} onClick={() => setRho(sample(s.f, N))}>{s.name}</ActionButton>)}
        </Row>
        <SoundControls playing={sound.playing} supported={sound.supported} onPlay={() => sound.play((ctx, out) => playPartials(ctx, out, own.slice(0, 4).map((v, k) => ({ freq: BASE * v, amp: 0.35 / (k + 1) }))))} onStop={sound.stop} playLabel="Hear its first four notes together" />
        <Stats>
          <DemoStat value={fits ? 'fits' : `${end > 0 ? '+' : '−'}${fmt(Math.abs(end), 2)}`} label="far end, should be 0" />
          <DemoStat value={String(inside)} label="crossings between the ends" />
          <DemoStat value={spread.map((v) => fmt(v, 2)).join(' ')} label="notes 2 to 4 over note 1. Even string: 2 3 4" />
        </Stats>
        <Callout>
          {fits
            ? `This is note ${near.k + 1}. The far end comes out at zero, so the string can be tied down there. Between its ends it crosses the middle line ${near.k === 0 ? 'nowhere' : near.k === 1 ? 'once' : `${near.k} times`}, and that is so for every string, however you draw it.`
            : `The string starts at zero on one end and obeys its law, but at this pitch the other end misses. Turn the dial. ${dial < own[0] ? 'You are below the lowest note.' : `You are ${dial > own[4] ? 'above note 5' : `between notes ${own.filter((v) => v < dial).length} and ${own.filter((v) => v < dial).length + 1}`}.`}`}
        </Callout>
        <DemoNote>y″ = −λ ρ(x) y with y = 0 at both ends. The pitch goes with the square root of λ, and the dial shows 1 at the lowest note of an even string. The string is shot from one end, just like a throw, and the dial plays the part of the angle.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
