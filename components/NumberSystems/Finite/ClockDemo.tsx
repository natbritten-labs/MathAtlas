'use client';

import { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { inverseOn, isPrime, zeroProduct } from '@/lib/number-systems/finite';
import { BOLD, Callout, clamp, disc, fade, INK, Key, LabeledSlider, Legend, line, Pair, Panel, PlayButtons, Row, Rows, SMALL, stamp, Stage, useSimLoop } from '../shared/kit';

export function ClockDemo() {
  const [n, setN] = useState(12);
  const [a, setA] = useState(5);
  const [t, setT] = useState(12);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLCanvasElement>(null);
  const by = clamp(a, 1, n - 1);
  const at = Math.min(t, n);
  useSimLoop((dt) => { const v = Math.min(n, at + dt * Math.max(3, n / 4)); setT(v); if (v >= n) setRunning(false); }, running, box);
  const back = inverseOn(by, n);
  const images = Array.from({ length: n }, (_, k) => (k * by) % n);
  const hit = new Set(images);
  const units = Array.from({ length: n - 1 }, (_, k) => k + 1).filter((k) => inverseOn(k, n) !== null);
  const zero = zeroProduct(n);
  const spot = (k: number, w: number, h: number, r: number): [number, number] => { const g = (2 * Math.PI * k) / n - Math.PI / 2; return [w / 2 + r * Math.cos(g), h / 2 + r * Math.sin(g)]; };
  return (
    <DemoFrame>
      <Pair>
        <Panel title={`Every hour k sends a line to ${by} × k`}>
          <Stage
            canvasRef={box}
            height={(w) => Math.min(360, w)}
            label={`A clock with ${n} hours. Multiplying by ${by} reaches ${hit.size} of them.`}
            draw={(ctx, w, h) => {
              const r = Math.min(w, h) / 2 - 26;
              ctx.beginPath();
              ctx.arc(w / 2, h / 2, r, 0, 2 * Math.PI);
              ctx.strokeStyle = INK.axis;
              ctx.lineWidth = 1.5;
              ctx.stroke();
              for (let k = 0; k < n; k++) {
                const part = clamp(at - k, 0, 1);
                if (!part || images[k] === k) continue;
                const [x, y] = spot(k, w, h, r);
                const [u, v] = spot(images[k], w, h, r);
                line(ctx, x, y, x + part * (u - x), y + part * (v - y), fade(images[k] === 1 ? INK.out : INK.one, images[k] === 1 ? 1 : 0.65), images[k] === 1 ? 3.5 : 1.8);
              }
              const size = clamp((2 * Math.PI * r) / n / 2.4, 7, 13);
              for (let k = 0; k < n; k++) { const [x, y] = spot(k, w, h, r); const on = hit.has(k); disc(ctx, x, y, size, k === 1 ? INK.out : on ? INK.two : '#475569'); stamp(ctx, String(k), x, y + 0.5, on || k === 1 ? '#0a0a1a' : INK.text, size > 10 ? BOLD : '600 10px ui-sans-serif, system-ui, sans-serif'); }
            }}
          />
        </Panel>
        <Panel title="The whole table of products">
          <Stage
            height={(w) => Math.min(360, w)}
            label={`Products on a clock with ${n} hours, with every 1 and every surprising 0 marked`}
            pointer={{ start: (_x, y, _w, h) => { setA(clamp(Math.floor((y / h) * n), 1, n - 1)); setT(n); return true; }, move: (_x, y, _s, _w, h) => setA(clamp(Math.floor((y / h) * n), 1, n - 1)) }}
            draw={(ctx, w, h) => {
              const s = (Math.min(w, h) - 8) / n;
              const [x0, y0] = [(w - s * n) / 2, 4];
              for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
                const v = (i * j) % n;
                const [x, y] = [x0 + s * j, y0 + s * i];
                ctx.fillStyle = v === 1 ? INK.out : v === 0 && i && j ? INK.bad : i && j ? fade(INK.one, 0.08 + (0.5 * v) / n) : '#1e293b';
                ctx.fillRect(x + 0.5, y + 0.5, s - 1, s - 1);
                if (s > 14) stamp(ctx, String(v), x + s / 2, y + s / 2 + 0.5, v === 1 || (v === 0 && i && j) ? '#0a0a1a' : INK.text, s > 20 ? SMALL : '10px ui-sans-serif, system-ui, sans-serif');
              }
              ctx.strokeStyle = INK.two;
              ctx.lineWidth = 2.5;
              ctx.strokeRect(x0, y0 + s * by, s * n, s);
            }}
          />
        </Panel>
      </Pair>
      <Legend>
        <Key colour={INK.two}>hours that {by} × k can reach, and the row of {by}</Key>
        <Key colour={INK.out}>1</Key>
        <Key colour={INK.bad}>0, though neither factor is 0</Key>
      </Legend>
      <DemoControls>
        <LabeledSlider label="Hours on the clock" value={n} min={2} max={30} onValueChange={(v) => { setN(v); setT(v); setRunning(false); }} />
        <LabeledSlider label="Multiply by" value={by} min={1} max={n - 1} onValueChange={(v) => { setA(v); setT(n); setRunning(false); }} />
        <PlayButtons running={running} onToggle={() => { if (at >= n) setT(0); setRunning(!running); }} onReset={() => { setRunning(false); setT(0); }} resetLabel="Clear the lines" />
        <Callout tone={isPrime(n) ? 'emerald' : back ? undefined : 'rose'}>
          {back ? <>{by} × {back} = {by * back}, which is 1 on this clock. So dividing by {by} is multiplying by {back}. </> : <><strong>You cannot divide by {by} here.</strong> Its lines never reach 1. They only reach {[...hit].sort((x, y) => x - y).slice(0, 8).join(', ')}{hit.size > 8 ? ', …' : ''}. </>}
          {isPrime(n) ? <strong>And with {n} hours that works for every number except 0. This clock is a field.</strong> : zero ? `This clock is no field, since ${zero[0]} × ${zero[1]} = 0 on it.` : ''}
        </Callout>
        <Rows>
          <Row name="you can divide by">{units.join(', ')}</Row>
          <Row name="how many">{units.length} of the {n - 1} hours other than 0</Row>
        </Rows>
        <DemoNote>The 12 of an ordinary clock is written 0 here. Tap a row of the table to multiply by its number.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
