'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { combine } from '@/lib/number-theory/remainders';
import { gcd } from '@/lib/number-theory/divisibility';
import { Board, Caption, Panels, Reading, Readings, Stage, clamp, count, dot, segment, text, useLoop, useStill } from '../shared/Kit';
import { INK, alpha, wheel } from '../shared/palette';

/** One thread wound on a doughnut: counting on two clocks at once. */
export function ChineseRemainderDemo() {
  const box = useRef<HTMLDivElement>(null);
  const still = useStill();
  const [a, setA] = useState(7);
  const [b, setB] = useState(12);
  const [t, setT] = useState(30);
  const [running, setRunning] = useState(false);
  const [turn, setTurn] = useState(0.4);
  const [tilt, setTilt] = useState(0.95);
  const g = gcd(a, b);
  const l = (a * b) / g;
  useLoop(box, !still, (dt) => {
    if (running) setT((v) => { if (v + dt * Math.max(6, l / 9) >= l) { setRunning(false); return l; } return v + dt * Math.max(6, l / 9); });
    setTurn((v) => v + dt * 0.12);
  });
  const n = Math.min(l - 1, Math.floor(t));
  const here: [number, number] = [n % a, n % b];
  const seat = (i: number, j: number) => { const c = combine([{ r: BigInt(i), m: BigInt(a) }, { r: BigInt(j), m: BigInt(b) }]); return 'clash' in c ? null : Number(c.value); };
  const change = (na: number, nb: number) => { setA(na); setB(nb); setRunning(false); setT(Math.min(30, (na * nb) / gcd(na, nb) - 1)); };

  const point = (u: number, v: number, w: number, h: number, puff = 1) => {
    // The first clock goes the short way round, the second the long way.
    const [R, r] = [1, 0.43 * puff];
    const [cu, su] = [Math.cos(u * 2 * Math.PI), Math.sin(u * 2 * Math.PI)];
    const at = v * 2 * Math.PI + turn;
    const [x, y, z] = [(R + r * cu) * Math.cos(at), r * su, (R + r * cu) * Math.sin(at)];
    const [Y, Z] = [y * Math.cos(tilt) - z * Math.sin(tilt), y * Math.sin(tilt) + z * Math.cos(tilt)];
    // Outward normal, turned the same way: positive depth faces the reader.
    const [nx, ny, nz] = [cu * Math.cos(at), su, cu * Math.sin(at)];
    const s = Math.min(w / 3.05, h / 2.95);
    const depth = 1 / (1 - Z * 0.12);
    return { x: w / 2 + x * s * depth, y: h / 2 - Y * s * depth, z: Z, face: ny * Math.sin(tilt) + nz * Math.cos(tilt), light: clamp(0.35 + 0.65 * (0.35 * nx + 0.6 * (ny * Math.cos(tilt) - nz * Math.sin(tilt)) + 0.6 * (ny * Math.sin(tilt) + nz * Math.cos(tilt))), 0.08, 1) };
  };

  return (
    <DemoFrame>
      <Board boardRef={box}>
        <Panels>
          <div>
            <Caption>Two clocks at once make a doughnut</Caption>
            <Stage
              height="clamp(260px, 40vw, 370px)"
              label={`A thread wound on a torus, at ${n}.`}
              cursor="grab"
              deps={[a, b, t, turn, tilt]}
              onDrag={(p) => { setTurn((v) => v + p.dx * 0.01); setTilt((v) => clamp(v + p.dy * 0.008, 0.1, 1.5)); }}
              onNudge={(r, u) => { setTurn((v) => v + 0.15 * r); setTilt((v) => clamp(v + 0.1 * u, 0.1, 1.5)); }}
              draw={(ctx, w, h) => {
                const [nu, nv] = [22, 60];
                const quads: { z: number; d: () => void }[] = [];
                for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
                  const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([p, q]) => point(p / nu, q / nv, w, h));
                  const z = c.reduce((s, p) => s + p.z, 0) / 4;
                  const mid = point((i + 0.5) / nu, (j + 0.5) / nv, w, h);
                  if (mid.face < -0.15) continue;
                  quads.push({ z, d: () => {
                    ctx.beginPath();
                    c.forEach((p) => ctx.lineTo(p.x, p.y));
                    ctx.closePath();
                    ctx.fillStyle = ctx.strokeStyle = `rgb(${18 + 34 * mid.light}, ${24 + 46 * mid.light}, ${52 + 72 * mid.light})`;
                    ctx.fill();
                    ctx.stroke();
                  } });
                }
                const steps = Math.min(2600, Math.max(60, Math.ceil(t * 14)));
                let was = point(0, 0, w, h, 1.03);
                for (let k = 1; k <= steps; k++) {
                  const s = (k / steps) * t;
                  const p = point(s / a, s / b, w, h, 1.03);
                  const q = was;
                  was = p;
                  if (p.face < -0.05) continue;
                  quads.push({ z: p.z + 0.02, d: () => segment(ctx, q.x, q.y, p.x, p.y, wheel(s / l), 2.4) });
                }
                for (let k = 0; k <= n; k++) {
                  const p = point(k / a, k / b, w, h, 1.04);
                  if (p.face > -0.05) quads.push({ z: p.z + 0.05, d: () => dot(ctx, p.x, p.y, k === n ? 8 : 3, k === n ? INK.white : wheel(k / l), INK.background) });
                }
                quads.sort((p, q) => p.z - q.z).forEach((q) => q.d());
              }}
            />
          </div>
          <div>
            <Caption>The same doughnut cut open: {a} rows, {b} columns</Caption>
            <Stage
              height="clamp(230px, 40vw, 370px)"
              label={`A grid of ${a} rows and ${b} columns, filled up to ${n}.`}
              deps={[a, b, t]}
              onDrag={(p) => { const s = Math.min((p.w - 24) / b, (p.h - 24) / a); const [j, i] = [Math.floor((p.x - 22) / s), Math.floor((p.y - 22) / s)]; if (i >= 0 && i < a && j >= 0 && j < b) { const v = seat(i, j); if (v !== null) { setRunning(false); setT(v + 0.5); } } }}
              onNudge={(r) => { setRunning(false); setT(clamp(n + r, 0, l - 1) + 0.5); }}
              draw={(ctx, w, h) => {
                const s = Math.min((w - 24) / b, (h - 24) / a);
                for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) {
                  const v = seat(i, j);
                  const on = v !== null && v <= n;
                  ctx.fillStyle = v === n ? INK.white : on ? wheel(v / l, 42) : v === null ? alpha(INK.bad, 0.12) : INK.panel;
                  ctx.fillRect(22 + j * s + 0.75, 22 + i * s + 0.75, s - 1.5, s - 1.5);
                  if (on && s >= 15) text(ctx, String(v), 22 + (j + 0.5) * s, 22 + (i + 0.5) * s, { size: clamp(s * 0.4, 9, 15), colour: v === n ? INK.background : INK.white, mono: true });
                }
                const every = s < 15 ? 5 : 1;
                for (let j = 0; j < b; j += every) text(ctx, String(j), 22 + (j + 0.5) * s, 12, { size: 11, colour: j === here[1] ? INK.other : INK.dim });
                for (let i = 0; i < a; i += every) text(ctx, String(i), 11, 22 + (i + 0.5) * s, { size: 11, colour: i === here[0] ? INK.prime : INK.dim });
              }}
            />
          </div>
        </Panels>
        <Readings>
          <Reading name="Number">{n}</Reading>
          <Reading name={`Remainder by ${a}`} colour={INK.prime}>{here[0]}</Reading>
          <Reading name={`Remainder by ${b}`} colour={INK.other}>{here[1]}</Reading>
          <Reading name="Cells the thread visits">{count(l)} of {count(a * b)}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="First clock" value={a} min={2} max={20} onValueChange={(v) => change(v, b)} />
          <LabeledSlider label="Second clock" value={b} min={2} max={24} tone="blue" onValueChange={(v) => change(a, v)} />
          <LabeledSlider label="Count up to" value={n} min={0} max={l - 1} onValueChange={(v) => { setRunning(false); setT(v + 0.5); }} />
        </div>
        <ActionButton primary onClick={() => { if (still) setT(l - 0.5); else { if (t >= l - 1) setT(0); setRunning((r) => !r); } }}>{running ? 'Pause' : 'Wind the thread'}</ActionButton>
        <DemoCallout tone={g === 1 ? 'emerald' : 'rose'}>
          {g === 1
            ? `${a} and ${b} share no factor, so the thread passes through every cell once before it closes. Each pair of remainders belongs to exactly one number below ${a * b}: remainders ${here[0]} and ${here[1]} mean ${n}.`
            : `${a} and ${b} share the factor ${g}, so the thread closes early, after ${l} steps, and misses the cells in red. Remainders there contradict each other: both should agree when divided by ${g}.`}
        </DemoCallout>
        <DemoNote>Touch a cell of the grid to jump to the number that lives there.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
