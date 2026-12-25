'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { gcd } from '@/lib/number-theory/divisibility';
import { primeFactorization } from '@/lib/number-theory/primes';
import { Board, Factors, Reading, Readings, Stage, count, dot, text, useLoop, useStill } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

/** The outline of a gear with n teeth and pitch radius r, turned by `turn`; a tooth sits at angle 0 when turn is 0. */
function gear(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, n: number, turn: number, tall: number) {
  ctx.beginPath();
  const step = (2 * Math.PI) / n;
  for (let k = 0; k < n; k++) {
    const at = turn + k * step;
    for (const [da, dr] of [[-0.29, -tall], [-0.15, tall], [0.15, tall], [0.29, -tall]]) {
      const angle = at + da * step;
      ctx.lineTo(x + (r + dr) * Math.cos(angle), y + (r + dr) * Math.sin(angle));
    }
  }
  ctx.closePath();
}

/** Two meshing gears whose marked teeth meet again after lcm(a, b) teeth. */
export function GCDLCMRelationship() {
  const box = useRef<HTMLDivElement>(null);
  const still = useStill();
  const [a, setA] = useState(12);
  const [b, setB] = useState(18);
  const [passed, setPassed] = useState(7);
  const [running, setRunning] = useState(false);
  const g = gcd(a, b);
  const l = (a * b) / g;
  useLoop(box, running, (dt) => setPassed((p) => {
    const next = p + dt * Math.max(8, l / 7);
    if (next >= l) { setRunning(false); return l; }
    return next;
  }));
  const reset = () => { setPassed(0); setRunning(false); };
  const met = passed === l || passed === 0;
  const f = (n: number) => primeFactorization(n).factors.map((v) => ({ p: v.prime, e: v.exponent }));
  // Which teeth of the second gear the marked tooth of the first ever meets: one in every gcd.
  const visited = new Set(Array.from({ length: Math.floor(passed / a) + 1 }, (_, k) => (k * a) % b));
  return (
    <DemoFrame>
      <Board boardRef={box}>
        <Stage
          height="clamp(230px, 46vw, 380px)"
          label={`Gears with ${a} and ${b} teeth after ${Math.floor(passed)} teeth have passed.`}
          cursor="grab"
          deps={[a, b, passed]}
          onDrag={(p, first) => { if (first) { setRunning(false); return; } setPassed((v) => Math.min(l, Math.max(0, v + (p.dx + p.dy) * 0.12))); }}
          onNudge={(r, u) => { setRunning(false); setPassed((v) => Math.min(l, Math.max(0, Math.round(v) + r + u))); }}
          draw={(ctx, w, h) => {
            const unit = Math.min((w - 30) / (2 * (a + b)), (h - 40) / (2 * Math.max(a, b)));
            const [ra, rb] = [a * unit, b * unit];
            const tall = Math.min(unit * 0.9, 9);
            const x0 = (w - 2 * (ra + rb)) / 2 + ra;
            const x1 = x0 + ra + rb;
            const y = h / 2;
            const ta = (passed / a) * 2 * Math.PI;
            // The gap between two teeth of the second gear faces the marked tooth of the first.
            const tb = Math.PI - (passed / b) * 2 * Math.PI + Math.PI / b;
            const paint = (x: number, r: number, n: number, turn: number, colour: string) => {
              gear(ctx, x, y, r, n, turn, tall);
              ctx.fillStyle = alpha(colour, 0.22);
              ctx.fill();
              ctx.strokeStyle = colour;
              ctx.lineWidth = 2;
              ctx.stroke();
              dot(ctx, x, y, Math.max(4, r * 0.1), INK.background, colour);
            };
            paint(x0, ra, a, ta, INK.prime);
            paint(x1, rb, b, tb, INK.other);
            dot(ctx, x0 + (ra - tall) * Math.cos(ta), y + (ra - tall) * Math.sin(ta), Math.max(5, unit * 0.5), INK.prime, INK.white);
            for (const k of visited) {
              const at = Math.PI - (passed / b) * 2 * Math.PI + (k / b) * 2 * Math.PI;
              const r = rb - 3 * tall;
              dot(ctx, x1 + r * Math.cos(at), y + r * Math.sin(at), k === 0 ? Math.max(5, unit * 0.5) : Math.max(3, unit * 0.32), k === 0 ? INK.other : alpha(INK.other, 0.65), k === 0 ? INK.white : undefined);
            }
            text(ctx, `${a} teeth`, x0, y + ra * 0.45, { colour: INK.prime, size: 13, halo: true });
            text(ctx, `${b} teeth`, x1, y + rb * 0.4, { colour: INK.other, size: 13, halo: true });
          }}
        />
        <Readings>
          <Reading name="Teeth gone by">{Math.floor(passed)} of {count(l)}</Reading>
          <Reading name="Turns so far">{(passed / a).toFixed(1)} and {(passed / b).toFixed(1)}</Reading>
          <Reading name="Marks meet again after" colour={INK.good}><Factors of={f(l)} colour={INK.good} /> = {count(l)}</Reading>
          <Reading name="Largest common divisor">{g > 1 ? <><Factors of={f(g)} /> = {g}</> : 1}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Teeth on the first gear" value={a} min={6} max={40} onValueChange={(v) => { setA(v); reset(); }} />
          <LabeledSlider label="Teeth on the second gear" value={b} min={6} max={40} onValueChange={(v) => { setB(v); reset(); }} tone="blue" />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { if (passed >= l) setPassed(0); if (still) setPassed(l); else setRunning((r) => !r); }}>{running ? 'Pause' : 'Turn until the marks meet'}</ActionButton>
          <ActionButton onClick={reset}>Back to the start</ActionButton>
        </div>
        <DemoCallout tone={met && passed > 0 ? 'emerald' : undefined}>
          {met && passed > 0 ? `They meet after ${count(l)} teeth: ${l / a} turns of the first gear and ${l / b} of the second. ` : `The marked tooth of the first gear reaches a new place on the second each time round. `}
          {g === 1
            ? `${a} and ${b} share no factor, so it visits all ${b} places and wear is spread evenly. Engineers pick tooth counts like this on purpose.`
            : `${a} and ${b} share the factor ${g}, so it only ever visits one place in ${g}, ${b / g} in all, and the wait is ${a} × ${b} / ${g}.`}
        </DemoCallout>
        <DemoNote>The blue dots mark every place on the second gear that the amber mark has met so far.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
