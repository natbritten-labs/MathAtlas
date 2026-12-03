'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { fixed } from '@/components/QFT/Vacuum/plot';
import {
  BOWL_KX,
  BOWL_KY,
  BREAKERS,
  DELAY,
  PEG_RADIUS,
  PUCK_MASSES,
  PUCK_START,
  TABLE_DURATION,
  TILT_G,
  WALL_X,
  examine,
  moveState,
  pulseFactor,
  stateAt,
  tabletopForces,
  type Breaker,
  type MoveId,
  type MutualForce,
  type QuantityId,
  type Tabletop,
} from '@/lib/mechanics/noether';
import { INK, arrow, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, Mark, SimButtons, clamp, drawStrip, line, namedArrow, ring, useRedraw } from './shared';

/**
 * A tabletop universe. Four pucks act on one another; the reader adds things
 * that break a symmetry and replays the whole experiment shifted, turned or
 * delayed. Every motion is computed in advance with RK4 (`examine`), so that
 * the original, the replay and the charts share one clock. The "symmetry" and
 * "conserved" columns are measured separately: one compares the energies of
 * the original and the moved arrangement, the other the drift of a total.
 */

const MASSES = PUCK_MASSES;
const PUCKS = MASSES.length;
const HOLD = 1.2; // seconds the finished run stays on screen before it starts again
const ARROW = 0.9; // metres of arrow per m/s
const REACH = 3.4; // m, half the width of the view

const BREAKER_LABEL: Record<Breaker, string> = {
  tilt: 'Tilt the table',
  wall: 'Wall on the right',
  peg: 'Round peg at the centre',
  bowl: 'Oval bowl',
  pulse: 'Pulsing forces',
};

const MOVE_LABEL: Record<MoveId, string> = {
  right: 'Shifted 1 m right',
  up: 'Shifted 1 m up',
  turn: 'Turned 30°',
  later: 'Started 2 s later',
};

const QUANTITY: Record<QuantityId, { name: string; symbol: string; unit: string }> = {
  px: { name: 'momentum to the right', symbol: 'P_x', unit: 'kg m/s' },
  py: { name: 'momentum up the table', symbol: 'P_y', unit: 'kg m/s' },
  l: { name: 'angular momentum', symbol: 'L', unit: 'kg m²/s' },
  e: { name: 'energy', symbol: 'E', unit: 'J' },
};

const BREAKER_STORY: Record<Breaker, string> = {
  tilt: 'The tilt singles out a direction, down the table. Momentum that way keeps growing and, since down is now special, turning matters too. Shifting across the slope costs nothing, so P_x survives.',
  wall: 'The wall is at one particular distance to the right, so shifting right matters and P_x fails. It runs straight up the table, so shifting up does not, and P_y survives.',
  peg: 'The peg is at one particular place, so every shift matters and both momenta fail. But it is round: turned about the centre it looks the same, and L survives.',
  bowl: 'An oval bowl has a place and a direction. Both momenta and L fail. It does not change with time, so E survives.',
  pulse: 'The forces between the pucks now depend on the clock, so starting late matters and E fails. They are the same everywhere and in every direction, so P and L survive.',
};

interface Drag {
  puck: number;
  what: 'place' | 'velocity';
}

const puckRadius = (m: number) => 6 + 4 * Math.sqrt(m);

export function MoveTheWholeExperiment() {
  const [mutual, setMutual] = useState<MutualForce>('springs');
  const [breakers, setBreakers] = useState<Breaker[]>([]);
  const [start, setStart] = useState<number[]>([...PUCK_START]);
  const [replay, setReplay] = useState<MoveId>('right');
  const [showReplay, setShowReplay] = useState(true);
  const [showVelocity, setShowVelocity] = useState(true);
  const [showForce, setShowForce] = useState(false);
  const [running, setRunning] = useState(true);
  const [rate, setRate] = useState(1);
  const [tick, redraw] = useRedraw();
  const clock = useRef(0);
  const draft = useRef<number[] | null>(null);
  const drag = useRef<Drag | null>(null);

  const world = useMemo<Tabletop>(() => ({ masses: MASSES, mutual, breakers }), [mutual, breakers]);
  const exam = useMemo(() => examine(world, start), [world, start]);
  const chosen = exam.reports.find((r) => r.move === replay) ?? exam.reports[0];
  const has = (b: Breaker) => breakers.includes(b);

  useAnimationLoop((dt) => {
    clock.current += dt * rate;
    if (clock.current > TABLE_DURATION + HOLD) clock.current = 0;
    redraw();
  }, running);

  const rewind = () => {
    clock.current = 0;
    redraw();
  };

  const makeView = (width: number, height: number) => ({
    cx: width / 2,
    cy: height * 0.47,
    scale: Math.min(width / 2 / REACH, height / 2 / 3.5),
  });

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const { cx, cy, scale } = makeView(width, height);
      const X = (x: number) => cx + x * scale;
      const Y = (y: number) => cy - y * scale;
      const t = Math.min(clock.current, TABLE_DURATION);
      const editing = draft.current;
      const state = editing ?? stateAt(exam.run, t);
      const pulse = pulseFactor(world, t);

      // Metre grid.
      for (let m = -8; m <= 8; m++) {
        line(ctx, X(m), 0, X(m), height, INK.grid, m === 0 ? 1.5 : 0.75);
        line(ctx, 0, Y(m), width, Y(m), INK.grid, m === 0 ? 1.5 : 0.75);
      }
      label(ctx, 'grid: 1 m', width - 8, height - 12, INK.dim, 'right');

      if (has('bowl')) {
        for (const level of [0.15, 0.6, 1.4, 2.5, 4]) {
          ctx.save();
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(cx, cy, Math.sqrt((2 * level) / BOWL_KX) * scale, Math.sqrt((2 * level) / BOWL_KY) * scale, 0, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.restore();
        }
      }
      if (has('tilt')) {
        for (let m = -3; m <= 3; m += 1.5) arrow(ctx, X(m), 12, 0, 26, 'rgba(251, 113, 133, 0.55)', 1.5);
        label(ctx, 'downhill', X(0.1), 18, INK.force);
      }
      if (has('wall')) {
        const glow = ctx.createLinearGradient(X(WALL_X - 1), 0, X(WALL_X), 0);
        glow.addColorStop(0, 'rgba(148, 163, 184, 0)');
        glow.addColorStop(1, 'rgba(148, 163, 184, 0.35)');
        ctx.fillStyle = glow;
        ctx.fillRect(X(WALL_X - 1), 0, scale, height);
        line(ctx, X(WALL_X), 0, X(WALL_X), height, INK.text, 2);
        for (let y = -height; y < height; y += 14) line(ctx, X(WALL_X), y + 14, X(WALL_X) + 14, y, INK.muted, 1);
      }
      if (has('peg')) {
        const r = PEG_RADIUS * scale;
        const glow = ctx.createRadialGradient(cx, cy, r, cx, cy, r * 3.5);
        glow.addColorStop(0, 'rgba(148, 163, 184, 0.45)');
        glow.addColorStop(1, 'rgba(148, 163, 184, 0)');
        disc(ctx, cx, cy, r * 3.5, 'transparent');
        ctx.fillStyle = glow;
        ctx.fill();
        disc(ctx, cx, cy, r, '#64748b');
      }

      const bonds = (s: number[], colour: string) => {
        for (let i = 0; i < PUCKS; i++) {
          for (let j = i + 1; j < PUCKS; j++) {
            line(
              ctx,
              X(s[2 * i]),
              Y(s[2 * i + 1]),
              X(s[2 * j]),
              Y(s[2 * j + 1]),
              colour,
              (mutual === 'springs' ? 1.6 : 0.8) * pulse,
              mutual === 'springs' ? [] : [2, 5],
            );
          }
        }
      };
      const path = (states: number[][], colour: string) => {
        const upTo = Math.round(t / exam.run.dt);
        const from = Math.max(0, upTo - 130);
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.lineWidth = 1.25;
        for (let i = 0; i < PUCKS; i++) {
          ctx.beginPath();
          for (let k = from; k <= upTo && k < states.length; k += 2) {
            const s = states[k];
            if (k === from) ctx.moveTo(X(s[2 * i]), Y(s[2 * i + 1]));
            else ctx.lineTo(X(s[2 * i]), Y(s[2 * i + 1]));
          }
          ctx.stroke();
        }
        ctx.restore();
      };

      if (!editing) path(exam.run.states, 'rgba(251, 146, 60, 0.45)');
      bonds(state, 'rgba(226, 232, 240, 0.28)');
      for (let i = 0; i < PUCKS; i++) disc(ctx, X(state[2 * i]), Y(state[2 * i + 1]), puckRadius(MASSES[i]), INK.body);

      if (showReplay && !editing) {
        path(chosen.replay.states, 'rgba(163, 230, 53, 0.45)');
        const other = stateAt(chosen.replay, t);
        const expected = moveState(replay, state);
        bonds(other, 'rgba(163, 230, 53, 0.22)');
        for (let i = 0; i < PUCKS; i++) {
          const r = puckRadius(MASSES[i]);
          const ox = X(other[2 * i]);
          const oy = Y(other[2 * i + 1]);
          if (replay === 'later') ring(ctx, ox, oy, r - 3, '#4d7c0f', 4);
          else disc(ctx, ox, oy, r, 'rgba(163, 230, 53, 0.8)');
          ring(ctx, X(expected[2 * i]), Y(expected[2 * i + 1]), r + 4, INK.exact, 1.75, [4, 3]);
        }
      }

      if (showForce) {
        const force = new Array<number>(2 * PUCKS);
        tabletopForces(world, state, t, force);
        for (let i = 0; i < PUCKS; i++) {
          const f = Math.hypot(force[2 * i], force[2 * i + 1]);
          const k = f * scale * 0.35 > 90 ? 90 / f : scale * 0.35;
          arrow(ctx, X(state[2 * i]), Y(state[2 * i + 1]), force[2 * i] * k, -force[2 * i + 1] * k, INK.force, 3);
        }
      }
      let mx = 0;
      let my = 0;
      let mass = 0;
      let px = 0;
      let py = 0;
      for (let i = 0; i < PUCKS; i++) {
        const vx = state[2 * PUCKS + 2 * i];
        const vy = state[2 * PUCKS + 2 * i + 1];
        if (showVelocity || clock.current === 0) {
          arrow(ctx, X(state[2 * i]), Y(state[2 * i + 1]), vx * ARROW * scale, -vy * ARROW * scale, INK.velocity, 2);
          if (clock.current === 0) ring(ctx, X(state[2 * i] + vx * ARROW), Y(state[2 * i + 1] + vy * ARROW), 7, INK.velocity, 1);
        }
        mass += MASSES[i];
        mx += MASSES[i] * state[2 * i];
        my += MASSES[i] * state[2 * i + 1];
        px += MASSES[i] * vx;
        py += MASSES[i] * vy;
      }
      const gx = X(mx / mass);
      const gy = Y(my / mass);
      line(ctx, gx - 5, gy, gx + 5, gy, INK.momentum, 1.5);
      line(ctx, gx, gy - 5, gx, gy + 5, INK.momentum, 1.5);
      namedArrow(ctx, gx, gy, px * 0.6 * scale, -py * 0.6 * scale, INK.momentum, 'P', 2.5);

      if (clock.current === 0) label(ctx, 'drag a puck, or the tip of its blue arrow', 8, height - 12, INK.velocity);
      else label(ctx, `${fixed(t, 2)} s`, 8, height - 12, INK.text);
    },
    [tick, exam, replay, showReplay, showVelocity, showForce, world, start],
  );

  const strips = useMemo(
    () =>
      exam.reports.map((r) => ({
        name: QUANTITY[r.quantity].symbol,
        unit: QUANTITY[r.quantity].unit,
        values: exam.totals.map((s) => s[r.quantity]),
        colour: r.conserved ? INK.conserved : r.quantity === 'e' ? INK.text : INK.momentum,
        halfRange: r.quantity === 'e' ? 0.5 : 0.8,
      })),
    [exam],
  );

  const stripRef = useCanvas(
    (ctx, width, height) => {
      const gap = 8;
      const h = (height - 30 - 3 * gap) / 4;
      const progress = draft.current ? 0 : clamp(clock.current / TABLE_DURATION, 0, 1);
      strips.forEach((s, i) => drawStrip(ctx, 12, 8 + i * (h + gap), width - 24, h, s, progress));
      label(ctx, '0 s', 12, height - 10, INK.dim);
      label(ctx, `${TABLE_DURATION} s`, width - 12, height - 10, INK.dim, 'right');
    },
    [tick, strips],
  );

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (clock.current > 0) {
      setRunning(false);
      rewind();
      return;
    }
    const { cx, cy, scale } = makeView(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const [mx, my] = pointerPos(e);
    const x = (mx - cx) / scale;
    const y = (cy - my) / scale;
    const reach = 24 / scale;
    let best = reach;
    let found: Drag | null = null;
    for (let i = 0; i < PUCKS; i++) {
      const px = start[2 * i];
      const py = start[2 * i + 1];
      const tip = Math.hypot(x - px - ARROW * start[2 * PUCKS + 2 * i], y - py - ARROW * start[2 * PUCKS + 2 * i + 1]);
      const body = Math.hypot(x - px, y - py);
      if (body < best) {
        best = body;
        found = { puck: i, what: 'place' };
      }
      if (tip < best) {
        best = tip;
        found = { puck: i, what: 'velocity' };
      }
    }
    if (!found) return;
    setRunning(false);
    drag.current = found;
    draft.current = start.slice();
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    const s = draft.current;
    if (!d || !s) return;
    const { cx, cy, scale } = makeView(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const [mx, my] = pointerPos(e);
    const x = (mx - cx) / scale;
    const y = (cy - my) / scale;
    if (d.what === 'place') {
      s[2 * d.puck] = clamp(x, -2, 2);
      s[2 * d.puck + 1] = clamp(y, -2, 2);
    } else {
      s[2 * PUCKS + 2 * d.puck] = clamp((x - s[2 * d.puck]) / ARROW, -1.5, 1.5);
      s[2 * PUCKS + 2 * d.puck + 1] = clamp((y - s[2 * d.puck + 1]) / ARROW, -1.5, 1.5);
    }
    redraw();
  };

  const onUp = () => {
    const s = draft.current;
    if (!s) return;
    drag.current = null;
    draft.current = null;
    setStart(s);
    setRunning(true);
  };

  const toggle = (b: Breaker) => {
    setBreakers((list) => (list.includes(b) ? list.filter((x) => x !== b) : BREAKERS.filter((x) => x === b || list.includes(x))));
    clock.current = 0;
    redraw();
  };

  const lost = exam.reports.filter((r) => !r.conserved);
  const kept = exam.reports.filter((r) => r.conserved);
  const mass = MASSES.reduce((a, b) => a + b, 0);

  return (
    <DemoFrame>
      <div style={{ background: INK.background }} className="grid md:grid-cols-[3fr_2fr]">
        <canvas
          ref={sceneRef}
          className="h-[380px] w-full touch-none cursor-crosshair"
          role="img"
          aria-label="Four pucks on a table, seen from above, acting on one another. The original run is orange and the replay of the moved experiment is green, with dashed rings where it would be if the laws had not noticed the move."
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
        <canvas
          ref={stripRef}
          className="h-[380px] w-full"
          role="img"
          aria-label="Charts against time of the total momentum in two directions, the angular momentum about the centre and the total energy"
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((v) => !v)}
          onStep={() => {
            clock.current = Math.min(TABLE_DURATION, clock.current + 0.1);
            redraw();
          }}
          rate={rate}
          onRate={setRate}
        >
          <ActionButton onClick={rewind}>Rewind</ActionButton>
          <ActionButton
            onClick={() => {
              setStart([...PUCK_START]);
              setBreakers([]);
              rewind();
              setRunning(true);
            }}
          >
            Reset everything
          </ActionButton>
        </SimButtons>
        <div className="space-y-1">
          <div className="text-xs text-muted-foreground">Add something that breaks a symmetry (as many as you like)</div>
          <div className="flex flex-wrap gap-2">
            {BREAKERS.map((b) => (
              <ToggleButton key={b} pressed={has(b)} onPressedChange={() => toggle(b)}>
                {BREAKER_LABEL[b]}
              </ToggleButton>
            ))}
            <ActionButton onClick={() => setBreakers([])} disabled={breakers.length === 0}>
              Remove all
            </ActionButton>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">Replay the whole experiment, shown in green</div>
            <OptionGroup
              options={exam.reports.map((r) => ({ value: r.move, label: MOVE_LABEL[r.move] }))}
              value={replay}
              onValueChange={setReplay}
              aria-label="How the replayed experiment is moved"
            />
          </div>
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">Pucks act on one another through</div>
            <OptionGroup
              options={[
                { value: 'springs', label: 'springs' },
                { value: 'inverse-square', label: 'an inverse-square pull' },
              ]}
              value={mutual}
              onValueChange={(m) => {
                setMutual(m);
                rewind();
              }}
              aria-label="The force between the pucks"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={showReplay} onPressedChange={setShowReplay}>
            Replay
          </ToggleButton>
          <ToggleButton pressed={showVelocity} onPressedChange={setShowVelocity}>
            Velocities
          </ToggleButton>
          <ToggleButton pressed={showForce} onPressedChange={setShowForce} tone="rose">
            Net forces
          </ToggleButton>
        </div>

        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">the whole experiment</th>
                <th className="py-1 pr-3 font-normal">a symmetry?</th>
                <th className="py-1 pr-3 font-normal">conserved?</th>
                <th className="py-1 pr-3 font-normal">paths differ by</th>
                <th className="py-1 pr-3 font-normal">energies differ by</th>
                <th className="py-1 font-normal">matching quantity changes by</th>
              </tr>
            </thead>
            <tbody>
              {exam.reports.map((r) => (
                <tr key={r.move} className={`border-t border-border/50 ${r.move === replay ? 'bg-primary/10' : ''}`}>
                  <td className="py-1.5 pr-3">
                    <button type="button" className="text-left underline decoration-dotted underline-offset-2" onClick={() => setReplay(r.move)}>
                      {MOVE_LABEL[r.move]}
                    </button>
                  </td>
                  <td className="py-1.5 pr-3">
                    <Mark yes={r.symmetric}>{r.symmetric ? 'yes' : 'no'}</Mark>
                  </td>
                  <td className="py-1.5 pr-3">
                    <Mark yes={r.conserved}>
                      <MathText>{QUANTITY[r.quantity].symbol}</MathText> {r.conserved ? 'yes' : 'no'}
                    </Mark>
                  </td>
                  <td className="py-1.5 pr-3 font-mono">{fixed(r.motionGap, 4)} m</td>
                  <td className="py-1.5 pr-3 font-mono">{fixed(r.potentialGap, 4)} J</td>
                  <td className="whitespace-nowrap py-1.5">
                    <span className="font-mono">
                      {fixed(r.drift, 4)} {QUANTITY[r.quantity].unit}
                    </span>{' '}
                    ({QUANTITY[r.quantity].name})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <DemoCallout tone={lost.length === 0 ? 'emerald' : undefined}>
          {breakers.length === 0 && (
            <>
              Only the pucks’ own forces act. Shift the experiment, turn it or start it late and the replay lands exactly in the dashed
              rings: the laws do not notice. All four totals stay flat. Now add something.
            </>
          )}
          {breakers.length === 1 && <MathText>{BREAKER_STORY[breakers[0]]}</MathText>}
          {breakers.length > 1 && (
            <>
              <MathText>
                {kept.length === 0
                  ? 'Nothing is left: every move is noticed and every total changes.'
                  : `Still conserved: ${kept.map((r) => QUANTITY[r.quantity].symbol).join(', ')}. Lost: ${lost
                      .map((r) => QUANTITY[r.quantity].symbol)
                      .join(', ')}.`}
              </MathText>{' '}
              A quantity survives only if none of the things you added notices its move.
            </>
          )}
          {has('tilt') && breakers.length === 1 && (
            <>
              {' '}
              A near miss: shifted up the slope, the replay <em>moves</em> just the same, but it costs {fixed(mass * TILT_G, 4)} J to lift it
              there. Because that cost is the same wherever you start, something does survive: P<sub>y</sub> plus the constant {fixed(mass * TILT_G, 4)}{' '}
              N times the time. The next demo finds it.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>original run</Key>
          <Key colour={INK.other}>replay of the moved experiment</Key>
          <Key colour={INK.exact} dashed>
            where it should be if the laws do not notice
          </Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.momentum}>total momentum P at the centre of mass, and any total that changes</Key>
          <Key colour={INK.force}>net force</Key>
          <Key colour={INK.conserved}>a total that is conserved</Key>
        </Legend>
        <DemoNote>
          Pucks of 1, 2, 1.5 and 0.5 kg slide without friction and can pass over one another; each bond is rounded off at short range.
          The tilt is a steady {fixed(TILT_G, 3)} m/s² down the table, the wall and peg are springy, and the pulsing forces swell and fade
          every 3 s, so a delay of {DELAY} s falls at a different point of the cycle. Angular momentum is about the centre of the grid. It counts as a symmetry if the laws do not notice the move: “paths differ” is the largest distance between a
          green puck and its ring during the {TABLE_DURATION} s; “energies differ” compares the potential energy of the moved and the original
          arrangement, which decides. Computed with RK4 steps of 1/600 s, and a difference below a millionth counts as none.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
