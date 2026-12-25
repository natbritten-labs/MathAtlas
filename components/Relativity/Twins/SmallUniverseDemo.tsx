'use client';

import { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { flashesRound, roundTheWorld } from '@/lib/relativity/trips';
import { gamma } from '@/lib/relativity/minkowski';
import { Callout, clamp, disc, fmt, INK, Key, label, Legend, line, PlayButtons, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const L = 4;
const T = 8;

/** Twins on a cylinder: a universe so small that coasting straight on brings you home. */
export function SmallUniverseDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [beta, setBeta] = useState(0.6);
  const [now, setNow] = useState(6.67);
  const [turn, setTurn] = useState(0.6);
  const [flash, setFlash] = useState(true);
  const [running, setRunning] = useRunning(false);
  useSimLoop((dt) => setNow((v) => (v >= T ? 0 : v + 0.9 * dt)), running, box);
  const moving = Math.abs(beta) > 0.004;
  const lap = moving ? roundTheWorld(L, beta) : null;
  const f = flashesRound(L, beta);
  const g = gamma(beta);

  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="Two world lines wound on a cylinder whose way round is all of space"
          height={() => 470}
          draw={(ctx, w, h) => {
            const R = Math.min(w * 0.36, 190);
            const cy = h / 2;
            const H = h - 110;
            const tilt = 0.24;
            const P = (x: number, t: number): [number, number, number] => {
              const a = turn + (2 * Math.PI * x) / L;
              return [w / 2 + R * Math.sin(a), cy + H / 2 - (H * t) / T + R * tilt * Math.cos(a), Math.cos(a)];
            };
            const winding = (v: number, t0: number, t1: number, colour: string, width: number, dash: number[], front: boolean) => {
              const n = 160;
              for (let i = 0; i < n; i++) {
                const a = P(v * (t0 + ((t1 - t0) * i) / n), t0 + ((t1 - t0) * i) / n);
                const b = P(v * (t0 + ((t1 - t0) * (i + 1)) / n), t0 + ((t1 - t0) * (i + 1)) / n);
                if (a[2] + b[2] > 0 !== front) continue;
                if (dash.length && i % 4 > 1) continue;
                ctx.globalAlpha = front ? 1 : 0.35;
                line(ctx, a[0], a[1], b[0], b[1], colour, width);
              }
              ctx.globalAlpha = 1;
            };
            const ring = (t: number, front: boolean, colour: string, width = 1) => {
              for (let i = 0; i < 72; i++) {
                const a = P((L * i) / 72, t);
                const b = P((L * (i + 1)) / 72, t);
                if (a[2] + b[2] > 0 !== front) continue;
                line(ctx, a[0], a[1], b[0], b[1], colour, width);
              }
            };
            const half = (front: boolean) => {
              for (let t = 0; t <= T; t++) ring(t, front, front ? 'rgba(148,163,184,0.4)' : 'rgba(148,163,184,0.16)');
              if (flash) for (const v of [1, -1]) winding(v, 0, Math.min(now, 1.0001 * (L / (1 - v * beta))), INK.light, 1.8, [1], front);
              winding(0, 0, now, INK.home, 3.5, [], front);
              winding(beta, 0, now, INK.mover, 3.5, [], front);
              for (let k = 1; k <= now; k++) {
                const p = P(0, k);
                if (p[2] > 0 === front) disc(ctx, p[0], p[1], 4.5, INK.home);
              }
              for (let k = 1; k * g <= now; k++) {
                const p = P(beta * k * g, k * g);
                if (p[2] > 0 === front) disc(ctx, p[0], p[1], 4.5, INK.mover);
              }
            };
            half(false);
            ctx.fillStyle = 'rgba(148,163,184,0.07)';
            ctx.fillRect(w / 2 - R, cy - H / 2, 2 * R, H);
            line(ctx, w / 2 - R, cy - H / 2, w / 2 - R, cy + H / 2, INK.axis);
            line(ctx, w / 2 + R, cy - H / 2, w / 2 + R, cy + H / 2, INK.axis);
            half(true);
            ring(now, true, INK.event, 1.6);
            if (lap && lap.home <= now + 0.02) {
              const p = P(0, lap.home);
              disc(ctx, p[0], p[1], 7, INK.event);
            }
            label(ctx, 'time ↑', 8, 14, INK.dim, 'left', SMALL);
            label(ctx, 'once round is all of space', w / 2, h - 12, INK.dim, 'center', SMALL);
          }}
          pointer={{ start: (x) => ({ x, turn }), move: (x, _y, s) => setTurn(s.turn + (x - s.x) * 0.009) }}
          onKeyDown={(e) => {
            const d = { ArrowRight: 0.15, ArrowLeft: -0.15 }[e.key];
            if (!d) return;
            e.preventDefault();
            setTurn((v) => v + d);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.home} dot>stays put</Key>
          <Key colour={INK.mover} dot>coasts, and never turns</Key>
          {flash && <Key colour={INK.light} dashed>the traveller’s flashes, sent both ways round</Key>}
          <Key colour={INK.event} dot>first reunion</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Coasting speed" value={beta} min={-0.95} max={0.95} step={0.01} displayValue={`${fmt(beta, 2)} c`} onValueChange={setBeta} />
          <LabeledSlider label="Time at home" value={clamp(now, 0, T)} min={0} max={T} step={0.01} displayValue={`${fmt(now, 1)} years`} onValueChange={(v) => { setNow(v); setRunning(false); }} />
        </div>
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ToggleButton aria-label="Show the traveller's flashes of light" pressed={flash} onPressedChange={setFlash}>Flashes both ways</ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={lap ? `${fmt(lap.home, 2)} y` : 'never'} label="home waits for a reunion" />
          <DemoStat value={lap ? `${fmt(lap.traveller, 2)} y` : 'never'} label="the coaster ages meanwhile" tone="fuchsia" />
          <DemoStat value={`${fmt(f.ahead, 2)} y`} label="flash sent ahead is back after" />
          <DemoStat value={`${fmt(f.behind, 2)} y`} label="flash sent behind is back after" />
        </div>
        <Callout>
          {!moving ? (
            <>At rest, both flashes go once round and return together, after {L} years. Now coast.</>
          ) : (
            <>
              Neither twin ever fires an engine, yet they meet again and the coaster is {fmt(lap!.home - lap!.traveller, 2)} years younger. What breaks the tie is the shape of space. The coaster’s two flashes come back {fmt(Math.abs(f.ahead - f.behind), 2)} years apart, and home’s come back together: in a
              closed universe there is one frame that is really at rest with respect to the whole.
            </>
          )}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
