'use client';

import React, { useMemo, useRef, useState } from 'react';
import { growCrystal, newCrystal, type Neighbourhood } from '@/lib/cellular-automata/board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, INK, OptionGroup, PlayButtons, ToggleButton, count, useCanvas, useStepper, useStill, useTick } from '../shared/Kit';

const REACH = 65;
const LAST = 64;
const MOST: Record<Neighbourhood, number> = { four: 4, six: 6, eight: 8 };
const hue = (k: number) => `hsl(${(38 + k * 5.2) % 360} 88% ${62 - 14 * Math.cos((k * Math.PI) / 8)}%)`;

export function GrowthShapes() {
  const [kind, setKind] = useState<Neighbourhood>('six');
  const [list, setList] = useState(0b10);
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const start = () => {
    const c = newCrystal(kind, REACH);
    while (c.step < (still ? 32 : 10)) growCrystal(c, list);
    return c;
  };
  const fresh = useMemo(start, [kind, list, still]);  
  const held = useRef({ from: fresh, c: fresh });
  if (held.current.from !== fresh) held.current = { from: fresh, c: fresh };
  const c = held.current.c;
  const step = () => {
    if (c.step < LAST) growCrystal(c, list);
  };
  useStepper(9, running && c.step < LAST, box, step, redraw, 1);
  const again = () => {
    held.current.c = newCrystal(kind, REACH);
    setRunning(!still);
    redraw();
  };
  const ref = useCanvas(
    (ctx, w, h) => {
      const n = 2 * REACH + 1;
      const wide = Math.max(9, c.step + 1);
      const u = Math.min(w, h) / (2 * wide) / (kind === 'six' ? 1 : 1);
      const s = Math.max(1, u * 0.94);
      for (let j = -Math.min(REACH, c.step); j <= Math.min(REACH, c.step); j++) {
        for (let i = -Math.min(REACH, c.step); i <= Math.min(REACH, c.step); i++) {
          const t = c.since[(j + REACH) * n + i + REACH];
          if (!t) continue;
          ctx.fillStyle = hue(t);
          if (kind === 'six') {
            const x = w / 2 + (i + j / 2) * u;
            const y = h / 2 + j * u * 0.866;
            ctx.beginPath();
            for (let k = 0; k < 6; k++) ctx.lineTo(x + s * 0.56 * Math.sin((k * Math.PI) / 3), y + s * 0.56 * Math.cos((k * Math.PI) / 3));
            ctx.fill();
          } else ctx.fillRect(w / 2 + (i - 0.5) * u, h / 2 + (j - 0.5) * u, s, s);
        }
      }
    },
    [tick, fresh],
  );
  const lone = list === 0b10;
  const pow = Math.log2(c.step);
  const whole = Number.isInteger(pow);
  return (
    <DemoFrame>
      <div ref={box} style={{ background: INK.background }}>
        <canvas ref={ref} role="img" aria-label={`A shape of ${c.cells} cells after ${c.step} steps`} className="mx-auto block w-full max-w-[600px]" style={{ aspectRatio: '1' }} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Neighbours" value={kind} onValueChange={(k) => { setKind(k); setList(list & ((2 << MOST[k]) - 2) || 2); setRunning(true); }} options={[{ value: 'four', label: 'Four neighbours' }, { value: 'six', label: 'Six' }, { value: 'eight', label: 'Eight' }]} />
        <div>
          <div className="mb-1 text-xs text-muted-foreground">An empty cell switches on for good when this many neighbours are on</div>
          <div className="flex flex-wrap gap-1">
            {Array.from({ length: MOST[kind] }, (_, i) => i + 1).map((n) => (
              <ToggleButton key={n} pressed={!!((list >> n) & 1)} onPressedChange={() => { setList(list ^ (1 << n)); setRunning(true); }} aria-label={`Switches on with ${n}`}>{n}</ToggleButton>
            ))}
          </div>
        </div>
        <PlayButtons running={running && c.step < LAST} onToggle={() => (c.step >= LAST ? again() : setRunning(!running))}>
          <ActionButton onClick={() => { step(); redraw(); }} disabled={c.step >= LAST}>One step</ActionButton>
          <ActionButton onClick={again}>Start again</ActionButton>
        </PlayButtons>
        <DemoCallout>
          Generation <strong>{c.step}</strong>: {count(c.cells)} {c.cells === 1 ? 'cell' : 'cells'}, and the colours show which came on together.{' '}
          {!(list & 2)
            ? 'One cell has at most one neighbour that is on, and this rule wants more, so nothing ever starts.'
            : lone && kind === 'four'
              ? whole
                ? `The generation is a power of two, and the count is exactly (4 × ${c.step}² − 1) ÷ 3 = ${count((4 * c.step ** 2 - 1) / 3)}.`
                : 'At generations 1, 2, 4, 8, 16 and so on the count follows a formula. Stop at one of them to see it.'
              : lone && kind === 'six'
                ? 'Only cells with a single neighbour switch on, so branches keep a gap between them, much like the arms of a snowflake.'
                : lone
                  ? 'Only cells with a single neighbour switch on, so corners shoot out and the sides fill in later.'
                  : 'With more ways to switch on, the gaps start to close.'}
        </DemoCallout>
        <DemoNote>Stanisław Ulam grew shapes like these on computers at Los Alamos around 1960. A real snowflake also depends on temperature, humidity and diffusing vapour, which this rule leaves out.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
