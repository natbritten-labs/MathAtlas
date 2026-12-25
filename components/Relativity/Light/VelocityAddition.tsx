'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { addVelocities } from '@/lib/relativity/minkowski';
import { launchChain } from '@/lib/relativity/trips';
import { arrow, Callout, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const MAX = 9;
/** Ships that launch ships that launch ships, and the ruler on which their speeds really do add. */
export function VelocityAddition() {
  const box = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0.5);
  const [n, setN] = useState(4);
  const [ride, setRide] = useState(0);
  const [t, setT] = useState(0.9);
  const [running] = useRunning();
  useSimLoop((dt) => setT((v) => (v > 1.35 ? 0 : v + 0.28 * dt)), running, box);
  const chain = launchChain(step, n);
  const speeds = [0, ...chain.einstein];
  // Everything as measured by whoever rides at rapidity `ride`.
  const from = Math.tanh(ride);
  const seen = speeds.map((v) => addVelocities(v, -from));
  const last = seen[n];
  const reach = (n + 0.6) * Math.atanh(step);
  const riding = speeds.findIndex((v) => Math.abs(Math.atanh(v) - ride) < 0.03);
  const name = (k: number) => (k === 0 ? 'the ground' : `ship ${k}`);

  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="Ships racing a flash of light, with speeds before and after relativity"
          height={() => 380}
          draw={(ctx, w, h) => {
            const mid = w * 0.5;
            const half = w * 0.5 - 18;
            // The race: a flash left when the ships did.
            const y0 = 34;
            const lane = Math.min(17, 140 / (n + 1));
            const X = (v: number) => mid + v * t * half * 0.74;
            const yEnd = y0 + (n + 0.5) * lane;
            for (const s of [-1, 1]) {
              const x = X(s);
              if (x > 0 && x < w) {
                ctx.fillStyle = INK.lightSoft;
                ctx.fillRect(x - 5, y0 - 10, 10, yEnd - y0 + 12);
                line(ctx, x, y0 - 10, x, yEnd + 2, INK.light, 2);
              }
            }
            label(ctx, 'light', clamp(X(1), 24, w - 24), y0 - 20, INK.light, 'center', SMALL);
            seen.forEach((v, k) => {
              const y = y0 + k * lane;
              const x = X(v);
              const colour = k === 0 ? INK.home : INK.mover;
              line(ctx, mid, y, x, y, k === 0 ? INK.homeSoft : INK.moverSoft, 4);
              if (k === 0) disc(ctx, x, y, 5, colour);
              else {
                ctx.fillStyle = colour;
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x - 15, y - 5);
                ctx.lineTo(x - 15, y + 5);
                ctx.fill();
              }
            });
            // Speeds: slate where plain addition would put them.
            const sy = 224;
            const S = (v: number) => mid + clamp(v, -2.6, 2.6) * half * 0.38;
            line(ctx, S(-2.6), sy, S(2.6), sy, INK.axis, 1.5);
            for (const v of [-2, -1, 0, 1, 2]) {
              line(ctx, S(v), sy - 5, S(v), sy + 5, INK.axis, 1.5);
              label(ctx, v === 0 ? '0' : `${v < 0 ? '−' : ''}${Math.abs(v) === 1 ? '' : Math.abs(v)}c`, S(v), sy + 17, Math.abs(v) === 1 ? INK.light : INK.dim, 'center', SMALL);
            }
            ctx.fillStyle = 'rgba(253,224,71,0.07)';
            ctx.fillRect(S(1), sy - 28, S(2.6) - S(1), 34);
            [0, ...chain.galileo].forEach((v) => {
              const d = v - from;
              if (Math.abs(d) <= 2.6) disc(ctx, S(d), sy - 18, 4, INK.old);
            });
            seen.forEach((v, k) => disc(ctx, S(v), sy, 5, k === 0 ? INK.home : INK.mover));
            label(ctx, 'speed', 8, sy - 40, INK.dim, 'left', SMALL);
            // Rapidity: equal steps.
            const ry = 312;
            label(ctx, 'rapidity: drag to change who is at rest', 8, ry - 30, INK.dim, 'left', SMALL);
            const R = (q: number) => 26 + (q / reach) * (w - 52);
            line(ctx, R(0), ry, R(reach), ry, INK.axis, 1.5);
            speeds.forEach((v, k) => {
              const x = R(Math.atanh(v));
              line(ctx, x, ry - 7, x, ry + 7, k === 0 ? INK.home : INK.mover, 3);
              label(ctx, k === 0 ? 'ground' : String(k), x, ry + 19, k === 0 ? INK.home : INK.mover, k === 0 ? 'left' : 'center', SMALL);
            });
            arrow(ctx, R(ride), h - 8, R(ride), ry + 9, INK.event, 2);
          }}
          pointer={{
            start: (x, y, w) => {
              if (y < 262) return null;
              setRide(clamp(((x - 26) / (w - 52)) * reach, 0, reach));
              return true;
            },
            move: (x, _y, _s, w) => {
              const q = clamp(((x - 26) / (w - 52)) * reach, 0, reach);
              const near = speeds.map((v) => Math.atanh(v)).find((v) => Math.abs(v - q) < reach * 0.02);
              setRide(near ?? q);
            },
          }}
          onKeyDown={(e) => {
            const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (!d) return;
            e.preventDefault();
            setRide((q) => clamp(q + (d * Math.atanh(step)) / 5, 0, reach));
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.light}>a flash of light</Key>
          <Key colour={INK.mover}>ships, as Einstein adds speeds</Key>
          <Key colour={INK.old} dot>the same, added as Newton would</Key>
        </Legend>
        <LabeledSlider label="Each ship launches the next at" value={step} min={0.05} max={0.95} step={0.01} displayValue={`${step.toFixed(2)} c`} onValueChange={(v) => { setStep(v); setRide(0); }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={n >= MAX} onClick={() => setN(Math.min(MAX, n + 1))}>Launch another</ActionButton>
          <ActionButton disabled={n <= 1} onClick={() => { setN(n - 1); setRide(0); }}>Take one away</ActionButton>
          {[0, Math.ceil(n / 2), n].filter((v, i, a) => a.indexOf(v) === i).map((k) => (
            <ActionButton key={k} onClick={() => setRide(Math.atanh(speeds[k]))}>Ride with {name(k)}</ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(last, last > 0.999 ? 6 : 3)} c`} label={`ship ${n}, as you measure it`} />
          <DemoStat value={`${fmt(chain.galileo[n - 1] - from, 2)} c`} label="by plain addition" />
          <DemoStat value={`${fmt(seen[0], 3)} c`} label="the ground, as you measure it" />
        </div>
        <Callout>
          {ride < 0.01 ? (
            <>
              From the ground, ship {n} does {fmt(chain.einstein[n - 1], 4)} of the speed of light, though {n} launches at {fmt(step, 2)} c add up to {fmt(chain.galileo[n - 1], 2)} c. Now ride with one of the ships.
            </>
          ) : riding > 0 ? (
            <>
              You are aboard ship {riding}. {riding < n ? <>The next ship leaves you at {fmt(step, 2)} c, exactly as each launch does for its own launcher</> : <>The ship that launched you drops behind at {fmt(step, 2)} c</>}, and the flash of light still outruns you by a full c in both directions.
            </>
          ) : (
            <>Every speed on the middle scale has changed except one: light. On the rapidity scale nothing has changed but the place you call zero.</>
          )}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
