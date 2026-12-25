'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { isPrime } from '@/lib/number-theory/primes';
import { isPrimitiveRoot, multiplierCycles } from '@/lib/number-theory/orbits';
import { Board, Reading, Readings, Stage, dot, plural, text, useLoop, useStill } from '../shared/Kit';
import { INK, alpha, piece } from '../shared/palette';

/** Multiply by g for ever: every number runs round a loop, and all the loops are the same length. */
export function PowerOrbits() {
  const box = useRef<HTMLDivElement>(null);
  const still = useStill();
  const [m, setM] = useState(31);
  const [g, setG] = useState(2);
  const [time, setTime] = useState(0);
  const [running, setRunning] = useState(true);
  const [step, setStep] = useState(0);
  useLoop(box, running && !still, (dt) => setTime((t) => t + dt * 1.1));
  const cycles = useMemo(() => multiplierCycles(g, m), [g, m]);
  const loops = cycles ?? [];
  const size = loops[0]?.length ?? 0;
  const total = loops.length * size;
  const prime = isPrime(m);
  const roots = useMemo(() => (prime ? Array.from({ length: m - 1 }, (_, i) => i + 1).filter((x) => isPrimitiveRoot(x, m)) : []), [m, prime]);
  const now = still ? step : time;
  const nextRoot = () => { const later = roots.find((r) => r > g) ?? roots[0]; if (later) { setG(later); setTime(0); setStep(0); } };
  const change = (nm: number, ng: number) => { setM(nm); setG(Math.max(1, Math.min(ng, nm - 1))); setTime(0); setStep(0); };
  return (
    <DemoFrame>
      <Board boardRef={box}>
        <Stage
          height="clamp(320px, 60vw, 500px)"
          label={cycles ? `Multiplying by ${g} modulo ${m}: ${loops.length} loops of ${size}.` : `${g} shares a factor with ${m}.`}
          deps={[loops, now, m]}
          draw={(ctx, w, h) => {
            if (!loops.length) { text(ctx, `${g} shares a factor with ${m}: no loops`, w / 2, h / 2, { size: 15, colour: INK.bad }); return; }
            // Lay the loops out in a grid that wastes the least room.
            let best = { cols: 1, r: 0 };
            for (let c = 1; c <= loops.length; c++) { const r = Math.min(w / c, h / Math.ceil(loops.length / c)) / 2; if (r > best.r) best = { cols: c, r }; }
            const rows = Math.ceil(loops.length / best.cols);
            loops.forEach((loop, i) => {
              const inRow = Math.floor(i / best.cols) === rows - 1 ? loops.length - (rows - 1) * best.cols : best.cols;
              const [cx, cy] = [w / 2 + ((i % best.cols) - (inRow - 1) / 2) * (w / best.cols), h / 2 + (Math.floor(i / best.cols) - (rows - 1) / 2) * (h / rows)];
              const pip = Math.max(2, Math.min(17, best.r * 0.3, (best.r * 2.5) / size));
              const R = size === 1 ? 0 : Math.max(0, best.r - pip - 7);
              const c = piece(i);
              const at = (k: number) => [cx + R * Math.sin((k / size) * 2 * Math.PI), cy - R * Math.cos((k / size) * 2 * Math.PI)] as const;
              if (size > 1) {
                ctx.beginPath();
                ctx.arc(cx, cy, R, 0, 7);
                ctx.strokeStyle = alpha(c, 0.45);
                ctx.lineWidth = 2;
                ctx.stroke();
              }
              const done = Math.floor(now) % size;
              const part = now % 1;
              const ease = part * part * (3 - 2 * part);
              const head = (done + ease) / size;
              ctx.beginPath();
              ctx.arc(cx, cy, R, -Math.PI / 2 + (head - 0.12) * 2 * Math.PI, -Math.PI / 2 + head * 2 * Math.PI);
              ctx.strokeStyle = c;
              ctx.lineWidth = 5;
              ctx.stroke();
              loop.forEach((x, k) => {
                const on = k === (still ? done : Math.round(now) % size);
                dot(ctx, ...at(k), on ? pip * 1.12 : pip, on ? c : INK.background, c);
                if (pip >= 7) text(ctx, String(x), ...at(k), { size: Math.min(15, pip * 1.05), colour: on ? INK.background : INK.text, mono: true });
              });
            });
          }}
        />
        <Readings>
          <Reading name={`Length of each loop, the order of ${g}`} colour={INK.prime}>{size || '—'}</Reading>
          <Reading name="Number of loops">{loops.length || '—'}</Reading>
          <Reading name={`Numbers coprime to ${m}`}>{total || '—'}</Reading>
          <Reading name="Primitive roots">{prime ? roots.length : 'try a prime'}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Hours on the clock" value={m} min={3} max={101} onValueChange={(v) => change(v, g)} />
          <LabeledSlider label="Multiply by" value={g} min={1} max={m - 1} onValueChange={(v) => change(m, v)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (still ? setStep((s) => s + 1) : setRunning((r) => !r))}>{still ? 'Multiply once more' : running ? 'Pause' : 'Keep multiplying'}</ActionButton>
          <ActionButton onClick={nextRoot} disabled={!prime}>Next primitive root</ActionButton>
        </div>
        <DemoCallout tone={!cycles ? 'rose' : prime && size === m - 1 ? 'emerald' : undefined}>
          {!cycles
            ? `Because ${g} and ${m} share a factor, multiplying by ${g} sends different numbers to the same place. Nothing ever comes back to 1.`
            : prime && size === m - 1
              ? `One loop holds all ${m - 1} numbers, so every one of them is a power of ${g}. That makes ${g} a primitive root of ${m}.`
              : `${plural(loops.length, 'loop')} of ${size} make ${total}. So ${size} divides ${total}, and ${g} to the power ${total} is 1 on this clock.${prime ? ` With ${m} prime that is Fermat’s little theorem.` : ' That is Euler’s theorem.'}`}
        </DemoCallout>
        <DemoNote>Each step multiplies every lit number by {g}. Numbers that share a factor with {m} are left out.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
