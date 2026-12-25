'use client';

import React, { useCallback, useRef, useState } from 'react';
import * as THREE from 'three';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { coilVolts, dipoleB } from '@/lib/electromagnetism/boost';
import type { V3 } from '@/lib/electromagnetism/vec';
import { DemoCallout, INK, Key, Legend, PlayButtons, above, drawAxes, drawCurve, fmt, line, panel, tick, useCanvas, useLatest, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';
import { Stage3, makeArrow3, makeThread, type Scene3 } from '../shared/Stage3';

/** The thought that opens Einstein's paper of 1905: move the magnet, or move the coil. */

const MOMENT = 1.2;
const COIL = 0.03;
const TURNS = 200;
/** Scene units per metre, how many times slower than life, and seconds of real time on the plot. */
const SIZE = 25;
const SLOW = 12;
const SHOWN = 0.55;
const ENDS = 0.13;
const ARROWS = 8;

export function MagnetAndCoilDemo() {
  const [magnet, setMagnet] = useState(1);
  const [coil, setCoil] = useState(0);
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [frame, redraw] = useRedraw();
  const sim = useRef({ t: 0, m: -0.09, c: 0, log: [] as [number, number, number][] });
  const live = useLatest({ magnet, coil });
  const volts = (vm: number, vc: number) => {
    const v = coilVolts(MOMENT, COIL, sim.current.c - sim.current.m, vm, vc);
    return [1000 * TURNS * v.electric, 1000 * TURNS * v.magnetic] as const;
  };
  const reset = () => {
    const o = sim.current;
    const { magnet: a, coil: b } = live.current;
    // Set them so that they meet in the middle, or side by side when they keep pace.
    const rel = a - b;
    if (Math.abs(rel) < 0.02) {
      const s = Math.sign(a) || 1;
      o.c = -s * (Math.abs(a) < 0.02 ? 0 : ENDS) + 0.01;
      o.m = o.c - 0.02;
    } else {
      const time = Math.min(ENDS / Math.max(Math.abs(a), Math.abs(b)), 0.18 / Math.abs(rel));
      o.m = -a * time;
      o.c = -b * time;
    }
  };
  const advance = (dt: number) => {
    const o = sim.current;
    const { magnet: a, coil: b } = live.current;
    o.m += a * dt;
    o.c += b * dt;
    o.t += dt;
    if (Math.abs(o.m) > ENDS + 0.02 || Math.abs(o.c) > ENDS + 0.02 || Math.abs(o.m - o.c) > 0.22) {
      reset();
      o.log.push([o.t, NaN, NaN]);
    }
    o.log.push([o.t, ...volts(a, b)]);
    while (o.log.length && o.log[0][0] < o.t - SHOWN) o.log.shift();
  };
  if (!sim.current.log.length) {
    reset();
    for (let i = 0; i < 55; i++) advance(0.0025);
  }
  useSimLoop(
    (dt) => {
      const n = 4;
      for (let i = 0; i < n; i++) advance(dt / SLOW / n);
      redraw();
    },
    running,
    box,
  );
  const make = useCallback(
    (s: Scene3) => {
      const bar = new THREE.Group();
      for (const [side, colour] of [[1, INK.B], [-1, '#e2e8f0']] as const) {
        const half = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.55, 40), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.4 }));
        half.rotation.z = -Math.PI / 2;
        half.position.x = side * 0.275;
        bar.add(half);
      }
      // Field lines of a small magnet: r = R sin²θ, a few in each of six planes.
      for (let p = 0; p < 6; p++)
        for (const R of [1.1, 1.9, 3.1]) {
          const t = makeThread(60, INK.B, 0.5, 1.5);
          const a = (Math.PI * p) / 3;
          t.set(
            Array.from({ length: 60 }, (_, i) => {
              const th = 0.12 + ((Math.PI - 0.24) * i) / 59;
              const r = R * Math.sin(th) ** 2;
              return [r * Math.cos(th), r * Math.sin(th) * Math.cos(a), r * Math.sin(th) * Math.sin(a)] as V3;
            }),
          );
          bar.add(t.line);
        }
      const ring = new THREE.Group();
      const wire = new THREE.Mesh(new THREE.TorusGeometry(COIL * SIZE, 0.05, 14, 80), new THREE.MeshStandardMaterial({ color: '#d08c4a', roughness: 0.35, metalness: 0.3 }));
      wire.rotation.y = Math.PI / 2;
      ring.add(wire);
      const pushes = Array.from({ length: ARROWS }, () => [makeArrow3(INK.E, 0.03), makeArrow3(INK.B, 0.03)]);
      pushes.flat().forEach((q) => ring.add(q.group));
      const go = [makeArrow3(INK.force, 0.03), makeArrow3(INK.force, 0.03)];
      s.scene.add(bar, ring, go[0].group, go[1].group);
      return () => {
        const o = sim.current;
        const { magnet: a, coil: b } = live.current;
        bar.position.x = o.m * SIZE;
        ring.position.x = o.c * SIZE;
        const R = COIL * SIZE;
        const [e, m] = volts(a, b);
        // Arrow length by the square root, so that small forces still show.
        const long = (v: number) => (Math.sign(v) * Math.min(1, Math.sqrt(Math.abs(v) / 150)) * 0.75) || 0;
        pushes.forEach(([pe, pm], i) => {
          const an = (2 * Math.PI * i) / ARROWS;
          const at: V3 = [0, R * Math.cos(an), R * Math.sin(an)];
          // Round the axis by the right hand.
          const t: V3 = [0, -Math.sin(an), Math.cos(an)];
          pe.set([-0.09, at[1], at[2]], [0, t[1] * long(e), t[2] * long(e)]);
          pm.set([0.09, at[1], at[2]], [0, t[1] * long(m), t[2] * long(m)]);
        });
        go[0].set([o.m * SIZE, 0, 0.55], [a * 0.9, 0, 0]);
        go[1].set([o.c * SIZE, 0, R + 0.3], [b * 0.9, 0, 0]);
      };
    },
    [live],
  );
  const now = volts(magnet, coil);
  const top = sim.current.log.reduce((s, q) => (Number.isFinite(q[1]) ? Math.max(s, Math.abs(q[1]), Math.abs(q[2])) : s), 60);
  const most = [100, 200, 500, 1000, 2000].find((v) => v >= top) ?? 4000;
  const plot = panel(w, h, { x: 0, y: 0, w, h }, [-SHOWN * 1000, 0], [-most * 1.08, most * 1.08]);
  const canvas = useCanvas(
    (ctx) => {
      if (!w) return;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      drawAxes(ctx, plot, [-500, -400, -300, -200, -100, 0], [-most, 0, most], { xLabel: 'milliseconds before now', fmtX: tick, fmtY: tick });
      above(ctx, plot, 'voltage in the coil (mV)');
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.axis, 1);
      const runs: [number, number, number][][] = [[]];
      for (const q of sim.current.log) {
        if (Number.isNaN(q[1])) runs.push([]);
        else runs[runs.length - 1].push(q);
      }
      for (const r of runs) {
        if (r.length < 2) continue;
        const X = (t: number) => 1000 * (t - sim.current.t);
        drawCurve(ctx, plot, r.map((q) => [X(q[0]), q[1]]), INK.E, 2.4);
        drawCurve(ctx, plot, r.map((q) => [X(q[0]), q[2]]), INK.B, 2.4);
        drawCurve(ctx, plot, r.map((q) => [X(q[0]), q[1] + q[2]]), INK.force, 2, [6, 5]);
      }
    },
    [w, h, frame],
  );
  const rel = magnet - coil;
  const set = (a: number, b: number) => {
    setMagnet(a);
    setCoil(b);
    live.current = { magnet: a, coil: b };
    reset();
    sim.current.log = [[sim.current.t, ...volts(a, b)]];
    if (!running) for (let i = 0; i < 55; i++) advance(0.0025);
    redraw();
  };
  const out = 1000 * Math.abs(dipoleB(MOMENT, [COIL, 0, 0.015])[0]);
  return (
    <DemoFrame>
      <Stage3 make={make} running={running} redraw={frame} view={{ turn: 0.5, tilt: 0.24 }} distance={7.4} label="A magnet and a ring of wire on one axis. Drag the background to turn it." className="h-[280px] sm:h-[340px]" />
      <div ref={box} className="relative h-[190px] w-full overflow-hidden" style={{ background: INK.background }}>
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" role="img" aria-label={`Voltage in the coil: ${fmt(now[0], 0)} millivolts from the electric field and ${fmt(now[1], 0)} from the magnetic force.`} />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Speed of the magnet through the room" value={magnet} displayValue={`${fmt(magnet, 1)} m/s`} min={-1.5} max={1.5} step={0.1} onValueChange={(v) => set(v, coil)} />
          <LabeledSlider label="Speed of the coil through the room" value={coil} displayValue={`${fmt(coil, 1)} m/s`} min={-1.5} max={1.5} step={0.1} onValueChange={(v) => set(magnet, v)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => set(1, 0)}>Move the magnet</ActionButton>
          <ActionButton onClick={() => set(0, -1)}>Move the coil</ActionButton>
          <ActionButton onClick={() => set(0.5, -0.5)}>Half each</ActionButton>
          <ActionButton onClick={() => set(1, 1)}>Both together</ActionButton>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(now[0], 0)} mV`} label="from an electric field" />
          <DemoStat value={`${fmt(now[1], 0)} mV`} label="from magnetic force on moving charges" />
          <DemoStat value={`${fmt(now[0] + now[1], 0)} mV`} label="on the meter" />
        </div>
        <DemoCallout>
          {Math.abs(rel) < 0.02 ? (
            Math.abs(magnet) < 0.02 ? <>Nothing moves and nothing happens.</> : <>They move together. Someone standing in the room says that an electric field drives the charges one way, and that the magnetic force drives them just as hard the other way. Someone travelling along says that nothing is happening. The meter reads zero for both.</>
          ) : Math.abs(coil) < 0.02 ? (
            <>The coil is at rest, so no magnetic force can start its charges moving. The magnet’s field changes as it comes, and a changing magnetic field makes an electric one that runs round the ring.</>
          ) : Math.abs(magnet) < 0.02 ? (
            <>The magnet is at rest and there is no electric field anywhere. The charges are carried through a magnetic field, and the magnetic force drives them round. A different reason, and the same reading.</>
          ) : (
            <>Some of the voltage now has one cause and some the other. Only the speed of one past the other, {fmt(Math.abs(rel), 1)} m/s, counts for the meter.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.E}>electric push on the charges in the ring</Key>
          <Key colour={INK.B}>magnetic push on them; also the magnet’s north end and field</Key>
          <Key colour={INK.force} dashed>both together, as the meter reads</Key>
        </Legend>
        <DemoNote>A strong little magnet and a coil of {TURNS} turns, 6 cm across; up to {fmt(out, 0)} mT crosses the wire. Shown {SLOW} times slower than life. The two parts are worked out separately, one from the change of flux and one from the force on moving charge. At such speeds relativity’s other effects are far too small to see. Arrow lengths go by the square root of the push.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
