'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { boost, gamma, measuredIn, type Event2 } from '@/lib/relativity/minkowski';
import { BOLD, Callout, clamp, disc, drawEvent, drawPlane, drawWorldline, fmt, Grip, INK, Keep, Key, label, LabeledSlider, Legend, line, makePlane, PlayButtons, Stage, useRunning, useSimLoop } from '../shared/kit';

const L = 2;
const LIMIT = 1.6;

/** Measuring a rod that will not stop: two paint marks on the platform, and the moments they are made. */
export function LengthContractionDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [beta, setBeta] = useState(0.6);
  const [rear, setRear] = useState(-0.5);
  const [front, setFront] = useState(0.5);
  const [now, setNow] = useState(0.1);
  const [running, setRunning] = useRunning();
  useSimLoop((dt) => setNow((v) => (v > 2.2 ? -2 : v + 0.5 * dt)), running, box);
  const g = gamma(beta);
  const half = L / 2 / g;
  const end = (s: -1 | 1, t: number): Event2 => ({ x: s * half + beta * t, t });
  const A = end(-1, rear);
  const B = end(1, front);
  const measured = B.x - A.x;
  const gapHome = front - rear;
  const gapRod = boost(B, beta).t - boost(A, beta).t;
  const fair = Math.abs(gapHome) < 0.015;
  const fairForRod = Math.abs(gapRod) < 0.03;
  const setEnd = (s: -1 | 1, t: number) => (s < 0 ? setRear : setFront)(clamp(Math.round(t * 100) / 100, -LIMIT, LIMIT));
  const plane = (w: number, h: number) => makePlane(w, h, Math.min(w / 6.4, h / 4.1), w / 2, h / 2);

  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="A rod flying over a platform, and two paint marks"
          height={() => 150}
          draw={(ctx, w) => {
            const u = plane(w, 400).unit;
            const X = (x: number) => w / 2 + x * u;
            const floor = 104;
            line(ctx, 0, floor, w, floor, INK.home, 2);
            for (let k = -30; k <= 30; k++) line(ctx, X(k / 5), floor, X(k / 5), floor + (k % 5 ? 5 : 11), INK.home, 1.4);
            const l = X(measuredIn(0, now, -half, beta).x);
            const r = X(measuredIn(0, now, half, beta).x);
            ctx.fillStyle = INK.moverSoft;
            ctx.fillRect(l, floor - 48, r - l, 22);
            line(ctx, l, floor - 37, r, floor - 37, INK.mover, 6);
            label(ctx, 'rod', (l + r) / 2, floor - 60, INK.mover, 'center', BOLD);
            ([[A, 'A'], [B, 'B']] as const).forEach(([e, n]) => {
              const since = now - e.t;
              if (since >= 0) {
                disc(ctx, X(e.x), floor, 5, INK.event);
                if (since < 0.3) line(ctx, X(e.x), floor - 37, X(e.x), floor, INK.event, 3);
              } else line(ctx, X(e.x), floor - 30, X(e.x), floor, 'rgba(248,250,252,0.35)', 1, [2, 3]);
              label(ctx, n, X(e.x), floor + 24, INK.event, 'center', BOLD);
            });
            label(ctx, `platform clocks: ${fmt(now, 2)} s`, 8, 14, INK.text, 'left');
          }}
        />
        <Stage
          label="Spacetime diagram of the rod, with the two marking events on its ends"
          height={(w) => (w < 560 ? 300 : 380)}
          draw={(ctx, w, h) => {
            const p = plane(w, h);
            drawPlane(ctx, p);
            const R = 5;
            ctx.fillStyle = 'rgba(232,121,249,0.13)';
            ctx.beginPath();
            ctx.moveTo(p.px(end(-1, -R).x), p.py(-R));
            ctx.lineTo(p.px(end(1, -R).x), p.py(-R));
            ctx.lineTo(p.px(end(1, R).x), p.py(R));
            ctx.lineTo(p.px(end(-1, R).x), p.py(R));
            ctx.fill();
            for (const s of [-1, 1] as const) drawWorldline(ctx, p, [end(s, -R), end(s, R)], INK.mover, 2.5);
            // The rod now, for each side.
            drawWorldline(ctx, p, [end(-1, now), end(1, now)], INK.home, 5);
            const m = { x: beta * now, t: now };
            const k = (beta * half) / (1 - beta * beta);
            drawWorldline(ctx, p, [end(-1, m.t - k), end(1, m.t + k)], INK.mover, 5);
            // Marks stay where they were painted.
            for (const e of [A, B]) drawWorldline(ctx, p, [e, { x: e.x, t: R }], 'rgba(248,250,252,0.6)', 1.4, [3, 4]);
            drawEvent(ctx, p.px(A.x), p.py(A.t), 'A', INK.event, 'left');
            drawEvent(ctx, p.px(B.x), p.py(B.t), 'B');
          }}
          overlay={(w, h) => {
            const p = plane(w, h);
            return ([[-1, A, 'Mark A, at the rear of the rod'], [1, B, 'Mark B, at the front of the rod']] as const).map(([s, e, name]) => (
              <Grip key={s} x={p.px(e.x)} y={p.py(e.t)} colour={INK.event} size={18} name={name} value={`${fmt(e.t, 2)} seconds`} onMove={(_x, y) => setEnd(s, p.at(0, y).t)} onNudge={(dx, dy) => setEnd(s, e.t + (dx + dy) * 0.05)} />
            ));
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.mover}>the rod, 2 light-seconds long to those riding it</Key>
          <Key colour={INK.home}>the rod now, by platform clocks</Key>
          <Key colour={INK.event} dot>your paint marks</Key>
        </Legend>
        <LabeledSlider label="Speed of the rod" value={beta} min={0} max={0.9} step={0.01} displayValue={`${beta.toFixed(2)} c`} onValueChange={setBeta} />
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={() => { setRear(0); setFront(0); }}>Mark both ends at once</ActionButton>
          <ActionButton
            onClick={() => {
              const k = clamp((beta * half) / (1 - beta * beta), 0, LIMIT);
              setRear(-k);
              setFront(k);
            }}
            disabled={(beta * half) / (1 - beta * beta) > LIMIT}
          >
            At once for the rod’s riders
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(measured, 2)} label="between your marks, light-seconds" alarming={!fair} />
          <DemoStat value={fmt(L / g, 2)} label="length of the moving rod, 2/γ" />
          <DemoStat value={`${fmt(gapHome, 2)} s`} label="B after A, by platform clocks" />
          <DemoStat value={`${fmt(gapRod, 2)} s`} label="B after A, by the riders’ clocks" />
        </div>
        <Callout>
          {beta < 0.005 ? (
            <>The rod is at rest, so it does not matter when you mark its ends: 2 light-seconds every time. Set it moving and it matters a great deal.</>
          ) : fair ? (
            <>
              Both marks at the same moment, so {fmt(measured, 2)} light-seconds is the length of the moving rod. The riders object: by their clocks you marked the front {fmt(Math.abs(gapRod), 2)} s before the rear, and the rear moved up in between. Both accounts are right, and nothing was squeezed.
            </>
          ) : fairForRod ? (
            <>
              These marks are simultaneous for the riders, and lie {fmt(measured, 2)} light-seconds apart on the platform: longer than the rod itself. To the riders your platform is the thing that is short, so more of it fits beside them.
            </>
          ) : (
            <>
              You marked {gapHome > 0 ? 'the rear first' : 'the front first'}, and the rod flew on for {fmt(Math.abs(gapHome), 2)} s before the second mark. {fmt(measured, 2)} is not the length of anything{measured < 0 ? '; the marks are even the wrong way round' : ''}. Drag A and B to the same height.
            </>
          )}
        </Callout>
      </DemoControls>
      <Keep name="rear" value={rear} min={-LIMIT} max={LIMIT} onRestore={setRear} />
      <Keep name="front" value={front} min={-LIMIT} max={LIMIT} onRestore={setFront} />
    </DemoFrame>
  );
}
