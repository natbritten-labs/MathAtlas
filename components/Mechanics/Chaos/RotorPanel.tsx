'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { GREENE_K, type KickedOrbit, kick, kickedExponent, momentumSpread, newKickedOrbit } from '@/lib/mechanics/chaos';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, line, useRedraw } from '../Oscillations/shared';
import { type Box, DEG, DRAG_PX, PointLayer, orbitColour, strokeBox, yInv } from './shared';

/**
 * The kicked rotor seen once per kick: the standard map. Every orbit is
 * iterated in slices until enough of its dots have landed in view.
 */

const TWO_PI = 2 * Math.PI;
/** Dots to paint in view for each orbit, and kicks after which to give up. */
const DOTS = 2500;
const KICK_LIMIT = 150_000;
const MOST_ORBITS = 90;
const ROTORS = 500;
const CROWD_KICKS = 200;

interface View {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

const WHOLE: View = { x0: 0, x1: TWO_PI, y0: -Math.PI, y1: Math.PI };
const CHAIN: View = { x0: Math.PI - 1.3, x1: Math.PI + 1.3, y0: Math.PI - 1, y1: Math.PI + 1 };

interface Orbit {
  seed: [number, number];
  live: KickedOrbit;
  painted: number;
  colour: string;
}

const PRESETS = [
  { K: 0, label: 'No kick' },
  { K: 0.5, label: 'K = 0.5' },
  { K: 0.97, label: 'K = 0.97' },
  { K: 1.5, label: 'K = 1.5' },
  { K: 5, label: 'K = 5' },
];

/** The copy of x, modulo a full turn, at or above `from`. */
const into = (x: number, from: number) => x - TWO_PI * Math.floor((x - from) / TWO_PI);

function makeOrbit(seed: [number, number], index: number): Orbit {
  return { seed, live: newKickedOrbit(seed[0], seed[1]), painted: 0, colour: orbitColour(index) };
}

/** Starting points spread over a view, off its lines of symmetry. */
function fillSeeds(view: View): [number, number][] {
  const out: [number, number][] = [];
  const w = view.x1 - view.x0;
  const h = view.y1 - view.y0;
  for (let i = 0; i < 16; i++) out.push([view.x0 + w * 0.5, view.y0 + (h * (i + 0.5)) / 16]);
  for (let i = 0; i < 12; i++) out.push([view.x0 + (w * (i + 0.5)) / 12, view.y0 + h * 0.02]);
  for (let i = 0; i < 6; i++) out.push([view.x0 + w * 0.02, view.y0 + (h * (i + 0.37)) / 6]);
  return out;
}

export function RotorPanel() {
  const [K, setK] = useState(0.9);
  const [view, setView] = useState<View>(WHOLE);
  const [working, setWorking] = useState(true);
  const [spinning, setSpinning] = useState(true);
  const [spread, setSpread] = useState<number[] | null>(null);
  const [tick, redraw] = useRedraw();
  const orbits = useRef<Orbit[]>([]);
  if (!orbits.current.length) orbits.current = fillSeeds(WHOLE).map(makeOrbit);
  const layer = useRef<PointLayer | null>(null);
  const press = useRef<{ x: number; y: number } | null>(null);
  const box = useRef<Box | null>(null);
  const rotor = useRef({ theta: 2, p: 0.6, phase: 0, flash: 0 });

  useEffect(() => {
    setSpread(momentumSpread(K, ROTORS, CROWD_KICKS));
  }, [K]);

  /** Throw away the painted dots and start every orbit again. */
  const restart = () => {
    layer.current = null;
    for (const o of orbits.current) {
      o.live = newKickedOrbit(o.seed[0], o.seed[1]);
      o.painted = 0;
    }
    setWorking(true);
    redraw();
  };
  const choose = (k: number) => {
    setK(k);
    restart();
  };
  const lookAt = (v: View, fill: boolean) => {
    setView(v);
    if (fill) {
      const seeds = fillSeeds(v);
      orbits.current = [...orbits.current, ...seeds.map((seed, i) => makeOrbit(seed, orbits.current.length + i))].slice(-MOST_ORBITS);
    } else {
      orbits.current = fillSeeds(v).map(makeOrbit);
    }
    restart();
  };

  const plotFor = (width: number, height: number) =>
    makePlot(width, height, [view.x0, view.x1], [view.y0, view.y1], { left: 58, right: 16, top: 12, bottom: 38 });

  useChunkedLoop(
    (ms) => {
      const surface = layer.current;
      if (!surface) return true;
      const plot = plotFor(surface.width, surface.height);
      const until = performance.now() + ms;
      let busy = true;
      while (busy && performance.now() < until) {
        busy = false;
        for (const o of orbits.current) {
          if (o.painted >= DOTS || o.live.kicks >= KICK_LIMIT) continue;
          busy = true;
          for (let i = 0; i < 60; i++) {
            kick(o.live, K);
            const x = into(o.live.theta, view.x0);
            const y = into(o.live.p, view.y0);
            if (x > view.x1 || y > view.y1) continue;
            o.painted++;
            surface.dot(plot.x(x), plot.y(y), o.colour);
          }
        }
      }
      redraw();
      return busy;
    },
    working,
    { budgetMs: 9, onDone: () => setWorking(false) },
  );

  // The rotor itself: one kick a second, so the reader can see what is being sampled.
  useAnimationLoop((dt) => {
    const r = rotor.current;
    r.phase += dt;
    r.flash = Math.max(0, r.flash - 2.5 * dt);
    if (r.phase >= 1) {
      r.phase -= 1;
      r.theta += r.p;
      r.p += K * Math.sin(r.theta);
      r.flash = 1;
    }
    redraw();
  }, spinning);

  const mapRef = useCanvas(
    (ctx, width, height) => {
      if (!layer.current || layer.current.width !== width || layer.current.height !== height) {
        layer.current = new PointLayer(width, height);
        for (const o of orbits.current) {
          o.live = newKickedOrbit(o.seed[0], o.seed[1]);
          o.painted = 0;
        }
        setWorking(true);
      }
      const plot = plotFor(width, height);
      drawAxes(ctx, plot, niceTicks(view.x0 / DEG, view.x1 / DEG, 5).map((v) => v * DEG), niceTicks(view.y0 / DEG, view.y1 / DEG, 6).map((v) => v * DEG), {
        xLabel: 'angle θ at the kick (degrees)',
        yLabel: 'momentum p (degrees per kick)',
        fmtX: (v) => sig(v / DEG, 4),
        fmtY: (v) => sig(v / DEG, 4),
      });
      ctx.drawImage(layer.current.canvas, 0, 0, width, height);
      const last = orbits.current[orbits.current.length - 1];
      if (last) {
        const x = into(last.seed[0], view.x0);
        const y = into(last.seed[1], view.y0);
        if (x <= view.x1 && y <= view.y1) {
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(plot.x(x), plot.y(y), 6, 0, TWO_PI);
          ctx.stroke();
        }
      }
      if (box.current) strokeBox(ctx, box.current);
    },
    [tick, view, K],
  );

  const rotorRef = useCanvas(
    (ctx, width, height) => {
      const r = rotor.current;
      const R = Math.min(width, height) * 0.32;
      const cx = width / 2;
      const cy = height / 2 + 6;
      const a = r.theta + r.p * r.phase;
      ctx.strokeStyle = INK.grid;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TWO_PI);
      ctx.stroke();
      // θ is measured from straight up, anticlockwise.
      const x = cx - R * Math.sin(a);
      const y = cy - R * Math.cos(a);
      line(ctx, cx, cy, x, y, INK.text, 2.5);
      if (r.flash > 0 && K > 0) {
        ctx.globalAlpha = r.flash;
        // The kick is a downward tap of fixed strength: its turning effect is K sin θ.
        arrow(ctx, x, y, 0, 26 + 8 * Math.min(K, 5), INK.force, 3);
        ctx.globalAlpha = 1;
      }
      disc(ctx, cx, cy, 3, INK.text);
      disc(ctx, x, y, 8, INK.body);
      label(ctx, 'one rotor, kicked every second', 10, 14, INK.dim);
      label(ctx, `p = ${fixed(r.p / DEG, 0)}° per kick`, 10, height - 12, INK.momentum);
      label(ctx, 'θ = 0', cx, cy - R - 12, INK.dim, 'center');
    },
    [tick, K],
  );

  const crowdRef = useCanvas(
    (ctx, width, height) => {
      const rule = (K * K) / 2;
      const top = Math.max(1, rule * CROWD_KICKS * 1.25, spread ? Math.max(...spread) * 1.1 : 0);
      const plot = makePlot(width, height, [0, CROWD_KICKS], [0, top], { left: 58, right: 20, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0, 50, 100, 150, 200], niceTicks(0, top, 4), {
        xLabel: 'kicks',
        yLabel: 'mean of p² (rad²)',
        fmtY: (v) => sig(v, 3),
      });
      drawCurve(
        ctx,
        plot,
        [
          [0, 0],
          [CROWD_KICKS, rule * CROWD_KICKS],
        ],
        INK.exact,
        1.75,
        [6, 5],
      );
      if (spread) drawCurve(ctx, plot, spread.map((v, i): [number, number] => [i, v]), INK.momentum, 2);
      label(ctx, `${ROTORS} rotors`, plot.left + 8, plot.top + 12, INK.momentum);
      label(ctx, 'random taps: ½K^2 a kick', plot.left + 8, plot.top + 28, INK.exact);
    },
    [spread, K],
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const plot = plotFor(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    if (e.type === 'pointerdown') {
      e.currentTarget.setPointerCapture(e.pointerId);
      press.current = { x, y };
      box.current = null;
      return;
    }
    const from = press.current;
    if (!from) return;
    const big = Math.hypot(x - from.x, y - from.y) > DRAG_PX;
    if (e.type === 'pointermove') {
      box.current = big ? { x0: from.x, y0: from.y, x1: x, y1: y } : null;
      redraw();
      return;
    }
    press.current = null;
    const dragged = box.current;
    box.current = null;
    if (e.type === 'pointerup') {
      const clampX = (v: number) => Math.max(view.x0, Math.min(view.x1, v));
      const clampY = (v: number) => Math.max(view.y0, Math.min(view.y1, v));
      if (dragged && Math.abs(x - from.x) > DRAG_PX && Math.abs(y - from.y) > DRAG_PX) {
        const [ax, bx] = [clampX(plot.xInv(from.x)), clampX(plot.xInv(x))];
        const [ay, by] = [clampY(yInv(plot, from.y)), clampY(yInv(plot, y))];
        const next = { x0: Math.min(ax, bx), x1: Math.max(ax, bx), y0: Math.min(ay, by), y1: Math.max(ay, by) };
        if (next.x1 - next.x0 > 1e-4 && next.y1 - next.y0 > 1e-4) lookAt(next, true);
      } else if (!dragged) {
        const seed: [number, number] = [clampX(plot.xInv(x)), clampY(yInv(plot, y))];
        orbits.current = [...orbits.current, makeOrbit(seed, orbits.current.length)].slice(-MOST_ORBITS);
        setWorking(true);
      }
    }
    redraw();
  };

  const last = orbits.current.length ? orbits.current[orbits.current.length - 1] : null;
  const exponent = last ? kickedExponent(last.live) : 0;
  const known = !!last && last.live.kicks > 1500;
  const chaotic = exponent > 0.02;
  const range = last ? last.live.pMax - last.live.pMin : 0;
  const zoomed = view !== WHOLE;
  const rate = spread ? spread[CROWD_KICKS] / CROWD_KICKS : NaN;

  let story: React.ReactNode;
  if (K === 0) story = <>With no kick the rotor just turns. Its momentum never changes, so every orbit is a horizontal line.</>;
  else if (K < 0.6)
    story = (
      <>
        Most orbits are still smooth curves: regular, predictable, confined. The eye-shaped islands surround resonances, where the
        rotor makes a simple fraction of a turn between kicks and the taps keep arriving at the same place.
      </>
    );
  else if (K < GREENE_K)
    story = (
      <>
        Thin chaotic layers have opened along the edges of the islands. Some curves still run right across the picture from 0° to
        360°, and no orbit can cross one: momentum is trapped between them.
      </>
    );
  else if (K < 4)
    story = (
      <>
        Above K ≈ 0.9716 no curve spans the picture any more, so a chaotic orbit can wander to any momentum at all, though just
        above that value the gaps it has to find are narrow. Islands of order remain in the chaotic sea.
      </>
    );
  else story = <>A chaotic sea, with few islands or none that you can see. One orbit, given time, visits almost every part of it.</>;

  return (
    <>
      <div className="grid lg:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas
          ref={mapRef}
          className="h-[420px] w-full cursor-crosshair touch-none lg:h-[520px]"
          role="img"
          aria-label={`Poincaré section of the kicked rotor at kick strength ${fixed(K, 2)}: click to drop a starting point, drag a box to zoom.`}
          onPointerDown={onPointer}
          onPointerMove={onPointer}
          onPointerUp={onPointer}
          onPointerCancel={onPointer}
        />
        <div className="flex flex-col border-t border-white/10 lg:border-l lg:border-t-0">
          <canvas ref={rotorRef} className="h-[220px] w-full lg:h-[260px]" role="img" aria-label="A rotor receiving one kick each second." />
          <canvas
            ref={crowdRef}
            className="h-[240px] w-full border-t border-white/10 lg:h-[260px]"
            role="img"
            aria-label="Mean squared momentum of a crowd of rotors against the number of kicks."
          />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Kick strength K" value={K} displayValue={fixed(K, 2)} min={0} max={6} step={0.01} onValueChange={choose} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={PRESETS.map((q) => ({ value: q.K, label: q.label }))}
            value={K}
            onValueChange={choose}
            aria-label="Kick strength presets"
          />
          <ActionButton
            onClick={() => {
              setK(1.2);
              lookAt(CHAIN, false);
            }}
          >
            Islands round an island
          </ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => lookAt(WHOLE, false)} disabled={!zoomed}>
            Zoom out
          </ActionButton>
          <ActionButton
            onClick={() => {
              orbits.current = fillSeeds(view).map(makeOrbit);
              restart();
            }}
          >
            Fill with orbits
          </ActionButton>
          <ActionButton
            onClick={() => {
              // One orbit is kept, so there is always something to see grow.
              orbits.current = [makeOrbit([view.x0 + (view.x1 - view.x0) * 0.01, view.y0 + (view.y1 - view.y0) * 0.51], 0)];
              restart();
            }}
          >
            Clear to one orbit
          </ActionButton>
          <ActionButton onClick={() => setSpinning((v) => !v)}>{spinning ? 'Stop the rotor' : 'Run the rotor'}</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={known ? (chaotic ? 'chaotic: an area' : 'regular: a curve') : 'counting…'}
            label="the last orbit dropped (circled)"
            tone={known && chaotic ? 'rose' : 'emerald'}
          />
          <DemoStat value={known ? fixed(exponent, 3) : '—'} label="its Lyapunov exponent, per kick" />
          <DemoStat value={known ? `${fixed(range / DEG, 1)}° per kick` : '—'} label="range of momentum it has visited" tone="fuchsia" />
          <DemoStat
            value={Number.isFinite(rate) && K > 0 ? `${fixed(rate / ((K * K) / 2), 2)}` : '—'}
            label="spread of the crowd’s p², as a multiple of ½K² per kick"
            tone="teal"
          />
        </div>
        <DemoCallout>{story}</DemoCallout>
        <Legend>
          <Key colour={INK.body}>each orbit in its own colour</Key>
          <Key colour={INK.momentum}>crowd’s mean squared momentum</Key>
          <Key colour={INK.exact} dashed>
            if every tap were random
          </Key>
        </Legend>
        <DemoNote>
          A rotor of unit moment of inertia turns freely and is tapped once per unit of time with a turning effect K sin θ: one
          tap and one free turn are the standard map, p′ = p + K sin θ, θ′ = θ + p′. There is no gravity and no friction. Angle and
          momentum are plotted modulo 360°. Click to drop a starting point; drag a box to zoom. 0.9716 is Greene’s accepted
          numerical value for the last spanning curve, not computed here. A dot count settles which orbits are chaotic only to
          within the number of kicks followed. The ½K² rule treats the angles as random; correlations between kicks
          make the true spread differ from it, at some K by a lot.
        </DemoNote>
      </DemoControls>
    </>
  );
}
