'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Disc, type DiscHit, advanceDiscs, angleBetween, centreOfMass, totalMomentum } from '@/lib/mechanics/collisions';
import { type Vec2, add2, length2, scale2, sub2 } from '@/lib/mechanics/vec';
import { INK, arrow, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, useRedraw } from '../Newton/shared';
import { LIGHT_MOMENTUM, SLOW, tiny } from './shared';

/**
 * Two smooth pucks on an air table, 2 m by 1.25 m, with elastic cushions.
 * `advanceDiscs` finds each moment of contact exactly and applies the impulse
 * along the line of centres; between contacts the pucks move in straight
 * lines, so there is no integration error to speak of.
 */

const TABLE = { width: 2, height: 1.25 };
const STEP = 1 / 240;
const MAX_SPEED = 3;
const radius = (m: number): number => 0.07 * Math.sqrt(m / 0.3);

function snookerShot(mCue: number, mTarget: number): Disc[] {
  const rCue = radius(mCue);
  const rTarget = radius(mTarget);
  return [
    { m: mCue, r: rCue, p: { x: 0.4, y: 0.6 }, v: { x: 1.6, y: 0 } },
    { m: mTarget, r: rTarget, p: { x: 1.2, y: 0.6 + 0.6 * (rCue + rTarget) }, v: { x: 0, y: 0 } },
  ];
}

const kinetic = (discs: Disc[]): number => discs.reduce((sum, d) => sum + 0.5 * d.m * (d.v.x * d.v.x + d.v.y * d.v.y), 0);

export function PucksPanel() {
  const [mCue, setMCue] = useState(0.3);
  const [mTarget, setMTarget] = useState(0.3);
  const [e, setE] = useState(1);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [pauseOnHit, setPauseOnHit] = useState(true);
  const [tick, redraw] = useRedraw();

  const discs = useRef<Disc[]>(snookerShot(0.3, 0.3));
  const trails = useRef<Vec2[][]>([[], [], []]);
  const hit = useRef<(DiscHit & { energyBefore: number; energyAfter: number; targetAtRest: boolean }) | null>(null);
  const clock = useRef({ carry: 0, t: 0, pauseAt: Infinity });
  const drag = useRef<{ i: number; to: Vec2 } | null>(null);
  const ppmRef = useRef(200);

  const clear = () => {
    trails.current = [[], [], []];
    hit.current = null;
    clock.current = { carry: 0, t: 0, pauseAt: Infinity };
  };

  const advance = (dt: number) => {
    const c = clock.current;
    c.carry += dt * (slow ? SLOW : 1);
    while (c.carry >= STEP) {
      c.carry -= STEP;
      const d = discs.current;
      const energyBefore = kinetic(d);
      const targetAtRest = length2(d[1].v) === 0 || length2(d[0].v) === 0;
      const hits = advanceDiscs(d, STEP, e, TABLE);
      c.t += STEP;
      if (hits.length > 0) {
        hit.current = { ...hits[0], energyBefore, energyAfter: kinetic(d), targetAtRest };
        if (pauseOnHit) c.pauseAt = c.t + 0.45;
      }
      trails.current[0].push(d[0].p);
      trails.current[1].push(d[1].p);
      trails.current[2].push(centreOfMass(d));
      for (const trail of trails.current) if (trail.length > 900) trail.shift();
      if (c.t >= c.pauseAt) {
        c.pauseAt = Infinity;
        c.carry = 0;
        setRunning(false);
        break;
      }
    }
    redraw();
  };
  useAnimationLoop(advance, running);

  const setUp = (cue = mCue, target = mTarget) => {
    discs.current = snookerShot(cue, target);
    clear();
    setRunning(true);
    redraw();
  };

  const d = discs.current;
  const momentum = totalMomentum(d);
  const h = hit.current;
  const outAngle = h ? angleBetween(h.after[0], h.after[1]) : NaN;
  const mismatch = h
    ? Math.hypot(h.after[0].x + h.after[1].x - h.before[0].x - h.before[1].x, h.after[0].y + h.after[1].y - h.before[0].y - h.before[1].y)
    : NaN;
  const rightAngle = !!h && h.targetAtRest && mCue === mTarget && e === 1;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const ppm = width / TABLE.width;
      ppmRef.current = ppm;
      const X = (p: Vec2) => p.x * ppm;
      const Y = (p: Vec2) => height - p.y * ppm;
      ctx.fillStyle = 'rgba(30, 41, 59, 0.5)';
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, width - 3, height - 3);

      const colours = [INK.body, INK.other, INK.conserved];
      trails.current.forEach((trail, i) => {
        if (trail.length < 2) return;
        ctx.strokeStyle = colours[i];
        ctx.globalAlpha = i === 2 ? 0.9 : 0.45;
        ctx.lineWidth = i === 2 ? 2 : 1.5;
        ctx.beginPath();
        trail.forEach((p, j) => (j === 0 ? ctx.moveTo(X(p), Y(p)) : ctx.lineTo(X(p), Y(p))));
        ctx.stroke();
        ctx.globalAlpha = 1;
      });

      // Where the last collision happened, and the directions the pucks left in.
      if (h) {
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        h.at.forEach((at, i) => {
          ctx.strokeStyle = colours[i];
          ctx.beginPath();
          ctx.arc(X(at), Y(at), d[i].r * ppm, 0, 2 * Math.PI);
          ctx.stroke();
        });
        ctx.setLineDash([]);
        const touch = add2(h.at[0], scale2(sub2(h.at[1], h.at[0]), d[0].r / (d[0].r + d[1].r)));
        label(ctx, `${fixed(outAngle, 1)}° between the outgoing paths`, Math.min(width - 110, Math.max(110, X(touch))), Math.max(14, Y(touch) - d[0].r * ppm - 16), INK.text, 'center');
      }

      const scaleP = 70 / Math.max(0.3, Math.max(length2(scale2(d[0].v, d[0].m)), length2(scale2(d[1].v, d[1].m))));
      d.forEach((puck, i) => {
        disc(ctx, X(puck.p), Y(puck.p), puck.r * ppm, i === 0 ? INK.body : INK.other);
        disc(ctx, X(puck.p), Y(puck.p), puck.r * ppm * 0.55, 'rgba(10, 10, 26, 0.35)');
        arrow(ctx, X(puck.p), Y(puck.p), puck.m * puck.v.x * scaleP, -puck.m * puck.v.y * scaleP, i === 0 ? INK.momentum : LIGHT_MOMENTUM, 2.5);
      });
      const cm = centreOfMass(d);
      ctx.strokeStyle = INK.conserved;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(X(cm), Y(cm), 5, 0, 2 * Math.PI);
      ctx.stroke();

      const pull = drag.current;
      if (pull) {
        const from = d[pull.i].p;
        arrow(ctx, X(from), Y(from), X(pull.to) - X(from), Y(pull.to) - Y(from), INK.velocity, 2.5);
      }

      // Momentum before and after the last collision, tip to tail.
      if (h) {
        const before1 = h.before[0];
        const sum = add2(h.before[0], h.before[1]);
        const after1 = h.after[0];
        const points = [{ x: 0, y: 0 }, before1, sum, after1];
        const xs = points.map((q) => q.x);
        const ys = points.map((q) => q.y);
        const spanX = Math.max(...xs) - Math.min(...xs);
        const spanY = Math.max(...ys) - Math.min(...ys);
        const box = { w: Math.min(150, width * 0.36), h: 84 };
        const s = Math.min((box.w - 24) / Math.max(spanX, 1e-6), (box.h - 30) / Math.max(spanY, 1e-6));
        const left = 8;
        const top = height - box.h - 8;
        ctx.fillStyle = 'rgba(10, 10, 26, 0.8)';
        ctx.fillRect(left, top, box.w, box.h);
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1;
        ctx.strokeRect(left, top, box.w, box.h);
        const ox = left + box.w / 2 - ((Math.max(...xs) + Math.min(...xs)) / 2) * s;
        const oy = top + 8 + (box.h - 16) / 2 + ((Math.max(...ys) + Math.min(...ys)) / 2) * s;
        const seg = (from: Vec2, to: Vec2, colour: string, w: number) =>
          arrow(ctx, ox + from.x * s, oy - from.y * s, (to.x - from.x) * s, -(to.y - from.y) * s, colour, w);
        seg(points[0], sum, INK.conserved, 4);
        seg(points[0], before1, INK.momentum, 1.2);
        seg(before1, sum, LIGHT_MOMENTUM, 1.2);
        seg(points[0], after1, INK.momentum, 2.4);
        seg(after1, sum, LIGHT_MOMENTUM, 2.4);
        label(ctx, 'momenta, tip to tail', left + 6, top + 9, INK.dim);
      } else {
        label(ctx, 'drag from a puck to flick it', 10, 14, INK.dim);
      }
    },
    [tick, mCue, mTarget],
  );

  const world = (ev: React.PointerEvent<HTMLCanvasElement>): Vec2 => {
    const [px, py] = pointerPos(ev);
    return { x: px / ppmRef.current, y: (ev.currentTarget.clientHeight - py) / ppmRef.current };
  };
  const flick = {
    onPointerDown: (ev: React.PointerEvent<HTMLCanvasElement>) => {
      const at = world(ev);
      const i = d.findIndex((puck) => length2(sub2(at, puck.p)) < puck.r + 14 / ppmRef.current);
      if (i < 0) return;
      ev.currentTarget.setPointerCapture(ev.pointerId);
      drag.current = { i, to: at };
      setRunning(false);
      redraw();
    },
    onPointerMove: (ev: React.PointerEvent<HTMLCanvasElement>) => {
      if (!drag.current) return;
      drag.current.to = world(ev);
      redraw();
    },
    onPointerUp: () => {
      const pull = drag.current;
      if (!pull) return;
      drag.current = null;
      let v = scale2(sub2(pull.to, d[pull.i].p), 3);
      const speed = length2(v);
      if (speed > MAX_SPEED) v = scale2(v, MAX_SPEED / speed);
      d[pull.i].v = v;
      clear();
      setRunning(true);
      redraw();
    },
    onPointerCancel: () => {
      drag.current = null;
    },
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="mx-auto block aspect-[8/5] w-full max-w-[640px] cursor-grab touch-none"
          role="img"
          aria-label={`Two pucks on an air table seen from above. Total momentum ${fixed(momentum.x, 3)} across and ${fixed(momentum.y, 3)} up, in kilogram metres per second${h ? `; after the last collision the pucks left at ${fixed(outAngle, 1)} degrees to each other` : ''}`}
          {...flick}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={() => advance(1 / 30)} onReset={() => setUp()} resetLabel="Set up the shot again" slow={slow} onSlow={setSlow} />
          <ToggleButton pressed={pauseOnHit} onPressedChange={setPauseOnHit}>
            Pause after each collision
          </ToggleButton>
          <ActionButton
            onClick={() => {
              for (const puck of d) puck.v = { x: 0, y: 0 };
              clear();
              redraw();
            }}
          >
            Stop both pucks
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Mass of the orange puck" value={mCue} displayValue={`${fixed(mCue, 1)} kg`} min={0.1} max={1} step={0.1} onValueChange={(v) => { setMCue(v); setUp(v, mTarget); }} />
          <LabeledSlider label="Mass of the green puck" value={mTarget} displayValue={`${fixed(mTarget, 1)} kg`} min={0.1} max={1} step={0.1} onValueChange={(v) => { setMTarget(v); setUp(mCue, v); }} />
          <LabeledSlider label="Bounciness" value={e} displayValue={fixed(e, 2)} min={0} max={1} step={0.05} onValueChange={(v) => { setE(v); setUp(); }} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat className="col-span-2" value={`(${fixed(momentum.x, 4)}, ${fixed(momentum.y, 4)})`} label="total momentum now, across and up (kg·m/s)" tone="emerald" />
          <DemoStat value={h ? tiny(mismatch) : '—'} label="momentum after minus before, last collision (kg·m/s)" tone="emerald" />
          <DemoStat value={h ? `${fixed(outAngle, 4)}°` : '—'} label="angle between the outgoing paths" />
          <DemoStat value={h ? `${fixed(h.energyAfter, 4)} J` : `${fixed(kinetic(d), 4)} J`} label={h ? `kinetic energy after the last collision (before: ${fixed(h.energyBefore, 4)} J)` : 'kinetic energy'} tone="amber" />
        </div>
        <DemoCallout>
          {rightAngle ? (
            <>
              Equal masses, one at rest, perfectly elastic: the pucks leave at {fixed(outAngle, 2)}° to each other, however
              glancing the hit. In the inset the three momenta close a triangle, and because the kinetic energies also
              add up, it is a right-angled one. This is the snooker player’s rule.
            </>
          ) : h ? (
            <>
              In the inset, the momenta before (thin arrows) and after (thick arrows) start at the same point and finish
              at the same point: the green total is unchanged, in direction as well as size. The right angle appears only
              for equal masses, one of them at rest, and bounciness 1; here the paths part at {fixed(outAngle, 1)}°.
            </>
          ) : (
            <>Momentum is a vector. On a table it has two parts, across and up, and a collision preserves each of them separately.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>orange puck and its path</Key>
          <Key colour={INK.other}>green puck and its path</Key>
          <Key colour={INK.momentum}>momentum of the orange puck</Key>
          <Key colour={LIGHT_MOMENTUM}>momentum of the green puck</Key>
          <Key colour={INK.conserved}>total momentum; centre of mass (ring) and its path</Key>
        </Legend>
        <DemoNote>
          The table is 2 m by 1.25 m, seen from above. A flick gives a puck up to {MAX_SPEED} m/s in the direction you
          drag. Idealised: no friction, no spin, and smooth pucks, so the push between them acts only along the line
          joining their centres. The cushions are outside forces: the total momentum changes each time a puck bounces
          off one, and the centre of mass turns a corner there, but never at a collision between the pucks.
        </DemoNote>
      </DemoControls>
    </>
  );
}
