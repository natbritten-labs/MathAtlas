'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { isPrime } from '@/lib/number-theory/primes';
import { parseExpression, residueCounts, valueMod } from '@/lib/number-theory/weave';
import { Board, Reading, Readings, Stage, TextField, clamp, text } from '../shared/Kit';
import { INK, wheel } from '../shared/palette';

const PRESETS = [
  { value: 'x*y', label: 'x · y' }, { value: 'x^2 + y^2', label: 'x² + y²' }, { value: 'x^2 - y^2', label: 'x² − y²' }, { value: 'x^2*y - y^3', label: 'x²y − y³' }, { value: 'x^3 + x*y^2', label: 'x³ + xy²' },
] as const;

/** Any formula in x and y, worked out on a clock and woven into a cloth. */
export function ModularMultiplicationTable() {
  const [typed, setTyped] = useState('x*y');
  const [m, setM] = useState(97);
  const [zeros, setZeros] = useState(false);
  const [at, setAt] = useState<[number, number]>([12, 31]);
  const parsed = useMemo(() => parseExpression(typed), [typed]);
  const [kept, setKept] = useState(parsed);
  if (!('error' in parsed) && kept !== parsed) setKept(parsed);
  const f = 'error' in kept ? null : kept;
  const table = useMemo(() => {
    const out = new Int32Array(m * m);
    if (f) for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) out[y * m + x] = valueMod(f.node, x, y, m);
    return out;
  }, [f, m]);
  const cloth = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = m;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
      const v = table[y * m + x];
      ctx.fillStyle = zeros ? (v === 0 ? INK.prime : '#141430') : wheel(v / m, 20 + 52 * Math.abs(1 - (2 * v) / m));
      ctx.fillRect(x, m - 1 - y, 1, 1);
    }
    return canvas;
  }, [table, m, zeros]);
  const counts = useMemo(() => (f ? residueCounts({ ...f, usesY: true }, m) : []), [f, m]);
  const x = Math.min(at[0], m - 1);
  const y = Math.min(at[1], m - 1);
  const v = table[y * m + x];
  const hit = counts.filter((c) => c > 0).length;
  const put = (a: number, b: number) => setAt([clamp(a, 0, m - 1), clamp(b, 0, m - 1)]);
  const product = typed.replace(/\s/g, '') === 'x*y';
  return (
    <DemoFrame>
      <Board>
        <div className="mx-auto max-w-[560px]">
          <Stage
            height="min(92vw, 540px)"
            label={`The formula ${typed} on a clock of ${m} hours. At x ${x}, y ${y} it gives ${v}.`}
            deps={[cloth, x, y, m]}
            onDrag={(p) => { const s = Math.min(p.w, p.h) / m; put(Math.floor((p.x - (p.w - s * m) / 2) / s), m - 1 - Math.floor((p.y - (p.h - s * m) / 2) / s)); }}
            onNudge={(r, u) => put(x + r, y + u)}
            draw={(ctx, w, h) => {
              const side = Math.min(w, h);
              const s = side / m;
              const [x0, y0] = [(w - side) / 2, (h - side) / 2];
              ctx.imageSmoothingEnabled = false;
              if (cloth) ctx.drawImage(cloth, x0, y0, side, side);
              if (s >= 19) for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) text(ctx, String(table[j * m + i]), x0 + (i + 0.5) * s, y0 + (m - 0.5 - j) * s, { size: clamp(s * 0.42, 10, 17), colour: zeros && table[j * m + i] === 0 ? INK.background : INK.white, mono: true });
              ctx.strokeStyle = INK.white;
              ctx.lineWidth = 2;
              ctx.strokeRect(x0 + x * s - 1, y0 + (m - 1 - y) * s - 1, Math.max(8, s + 2), Math.max(8, s + 2));
            }}
          />
        </div>
        <Readings>
          <Reading name="x and y">{x}, {y}</Reading>
          <Reading name="The formula gives" colour={INK.prime}>{v} (mod {m})</Reading>
          <Reading name="Results that occur">{hit} of {m}</Reading>
          <Reading name="Squares with result 0">{counts[0]} of {m * m}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-[14rem_1fr] sm:items-end">
          <TextField label="Formula in x and y" value={typed} maxLength={40} onChange={setTyped} error={'error' in parsed ? parsed.error : null} />
          <OptionGroup aria-label="Formulas to try" value={typed} options={PRESETS} onValueChange={(s) => setTyped(s)} />
        </div>
        <LabeledSlider label="Hours on the clock" value={m} min={2} max={240} onValueChange={setM} />
        <ToggleButton pressed={zeros} onPressedChange={setZeros} aria-label="Show only the zeros">Show only where it is 0</ToggleButton>
        <DemoCallout>
          {product
            ? isPrime(m)
              ? `${m} is prime. Apart from the edges, where x or y is 0, every row holds every number once and no product is 0. That is what lets you divide on this clock.`
              : `${m} is not prime, so some products come to 0 though neither number is. Those rows miss some results, and you cannot divide by their numbers.`
            : `${hit === m ? 'Every result occurs somewhere.' : `${m - hit} of the ${m} results never occur.`} An average result would turn up ${m} times; this formula gives 0 ${counts[0]} times.`}
        </DemoCallout>
        <DemoNote>x runs across and y upwards, both from 0. Colour stands for the result, going once round the clock. The rings and saddles are the ghosts of ordinary curves, repeated wherever the formula passes a multiple of {m}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
