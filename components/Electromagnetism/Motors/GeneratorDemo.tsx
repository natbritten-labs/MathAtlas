'use client';

import React, { useCallback, useRef, useState } from 'react';
import * as THREE from 'three';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { backEmf, coupling, stepDc, torque, type DcMachine, type DcState } from '@/lib/electromagnetism/motor';
import { DemoCallout, Grips, INK, Key, Legend, PlayButtons, above, clamp, drawAxes, drawCurve, fmt, panel, tick, useCanvas, useLatest, useOverlay, useRedraw, useRunning } from '../shared/kit';
import { Stage3, type Scene3 } from '../shared/Stage3';
import { makeMachine } from './machine';

/** The same machine run backwards: turn a crank by hand and light lamps. */

const COIL_OHMS = 1.5;
const LAMP_OHMS = 12;
const BASE = { k: 0.9, henries: 0.01, inertia: 0.05, friction: 0.01, load: 0 };
const WINDOW = 3;
/** The most an arm on a short crank can manage, N·m. */
const ARM = 6;
type Drive = 'hand' | 'steady';

export function GeneratorDemo() {
  const [drive, setDrive] = useState<Drive>('steady');
  const [rpm, setRpm] = useState(70);
  const [lamps, setLamps] = useState<0 | 1 | 3>(1);
  const [ends, setEnds] = useState<'rings' | 'one' | 'six'>('rings');
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [, redraw] = useRedraw();
  const stage = useRef<Scene3 | null>(null);
  const handle = useRef<((a: number) => [number, number, number]) | null>(null);
  const outside = lamps ? LAMP_OHMS / lamps : 1e6;
  const machine: DcMachine = { ...BASE, ohms: COIL_OHMS + outside, coils: ends === 'six' ? 6 : 1, commutator: ends !== 'rings' };
  const live = useLatest({ machine, drive, rpm, lamps, outside });
  const sim = useRef<{ s: DcState; hand: number; log: { t: number; v: number }[]; flow: number; arm: number; light: number; speed: number }>({ s: { angle: 0.4, omega: 0, amps: 0, t: 0 }, hand: 0.4, log: [], flow: 0, arm: 0, light: 0, speed: 0 });

  const make = useCallback(
    (s: Scene3) => {
      const rig = makeMachine(s.scene, true);
      handle.current = rig.handle;
      const bulbs = [-0.9, 0, 0.9].map((x) => {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), new THREE.MeshStandardMaterial({ color: '#334155', emissive: '#ffd66b', emissiveIntensity: 0, roughness: 0.3 }));
        const halo = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffd66b', transparent: true, opacity: 0, depthWrite: false }));
        bulb.position.set(x, -2.1, -2.05);
        halo.position.copy(bulb.position);
        s.scene.add(bulb, halo);
        return { bulb, halo };
      });
      let shown = 0;
      return (dt: number) => {
        const q = sim.current;
        const o = live.current;
        const time = Math.min(dt, 0.05);
        for (let left = time; left > 1e-6; left -= 5e-4) {
          const e = Math.min(5e-4, left);
          const target = (o.rpm * Math.PI) / 30;
          const push = o.drive === 'steady' ? clamp(4 * (target - q.s.omega), -3 * ARM, 3 * ARM) : clamp(14 * (q.hand - q.s.angle) - 0.9 * q.s.omega, -ARM, ARM);
          // The coil's own voltage drives the current round through the lamps.
          q.s = stepDc(o.machine, q.s, 0, push, e);
          const c = 1 - Math.exp(-e / 0.5);
          q.arm += c * (push * q.s.omega - q.arm);
          q.light += c * (q.s.amps ** 2 * (o.lamps ? o.outside : 0) - q.light);
          q.speed += c * (q.s.omega - q.speed);
          if (Math.round(q.s.t / 5e-4) % 8 === 0) q.log.push({ t: q.s.t, v: o.lamps ? -q.s.amps * o.outside : backEmf(o.machine, q.s) });
        }
        while (q.log.length && q.log[0].t < q.s.t - WINDOW) q.log.shift();
        const { coil } = coupling(o.machine, q.s.angle);
        const own = q.s.angle - (coil * Math.PI) / o.machine.coils;
        const real = q.s.amps * (o.machine.commutator ? Math.sign(Math.sin(own)) || 1 : 1);
        q.flow += time * 0.4 * real;
        rig.set({ angle: q.s.angle, coils: o.machine.coils, coil, amps: real, push: -real * 1.1, commutator: o.machine.commutator, flow: q.flow });
        // A filament cools slowly, so it follows the average power.
        const glow = o.lamps ? clamp(q.light / o.lamps / 5, 0, 1) : 0;
        bulbs.forEach(({ bulb, halo }, i) => {
          bulb.visible = halo.visible = o.lamps === 3 || (o.lamps === 1 && i === 1);
          (bulb.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.6 * glow ** 0.7;
          (halo.material as THREE.MeshBasicMaterial).opacity = 0.32 * glow ** 0.7;
        });
        const now = performance.now();
        if (dt > 0 && now - shown > 30) {
          shown = now;
          redraw();
        }
      };
    },
    [live, redraw],
  );

  const q = sim.current;
  const most = q.log.reduce((a, p) => Math.max(a, Math.abs(p.v)), 0);
  const range = [2, 5, 10, 20, 40].find((v) => v > most * 1.05) ?? 80;
  const plot = panel(w, h, { x: 0, y: 0, w, h }, [-WINDOW, 0], [ends === 'rings' ? -range : -range * 0.15, range], { left: 46, right: 14, top: 30, bottom: 40 });
  const ref = useCanvas(
    (ctx) => {
      if (!w) return;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      drawAxes(ctx, plot, [-3, -2, -1, 0], ends === 'rings' ? [-range, 0, range] : [0, range / 2, range], { xLabel: 'seconds before now', fmtX: tick, fmtY: tick });
      above(ctx, plot, lamps ? 'voltage across the lamps (V)' : 'voltage of the open coil (V)');
      drawCurve(ctx, plot, q.log.map((p) => [p.t - q.s.t, p.v] as [number, number]), INK.measured, 2.4);
    },
    [w, h, q.s.t, ends, range, lamps],
  );
  const spot = handle.current?.(q.s.angle);
  const px = spot && stage.current ? stage.current.project(spot) : [-100, -100];
  const grab = () => {
    q.hand = q.s.angle;
    setDrive('hand');
    setRunning(true);
  };
  return (
    <DemoFrame>
      <Stage3 make={make} running={running} redraw={`${ends}|${lamps}`} view={{ turn: 0.42, tilt: 0.3 }} distance={9.8} target={[0, -0.6, -0.2]} label="A hand-cranked generator with its lamps. Drag the background to turn it." className="h-[360px] sm:h-[460px]" stage={stage} onView={redraw}>
        <Grips
          grips={[{ x: px[0], y: px[1], name: 'Crank', value: `${fmt((q.speed * 30) / Math.PI, 0)} turns a minute`, colour: INK.force, size: 56 }]}
          onDown={grab}
          onMove={(_, x, y) => {
            if (drive !== 'hand') grab();
            const at = stage.current?.pick(x, y, spot ?? [0, -3.2, 0], [0, 1, 0]);
            if (!at) return;
            // The angle of the hand about the shaft, unwound so that it can go round and round.
            const a = Math.atan2(-at[0], at[2]);
            q.hand += Math.atan2(Math.sin(a - q.hand), Math.cos(a - q.hand));
            q.hand = clamp(q.hand, q.s.angle - 2.6, q.s.angle + 2.6);
          }}
          onKey={(_, k) => {
            if (k !== 'Enter' && k !== ' ') return false;
            if (drive !== 'hand') grab();
            q.hand = Math.min(q.hand + Math.PI / 4, q.s.angle + 2.6);
            return true;
          }}
        />
      </Stage3>
      <div ref={box} className="relative h-[190px] w-full" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`Voltage over the last ${WINDOW} seconds, up to ${fmt(most, 1)} volts.`} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <OptionGroup aria-label="Who turns the crank" options={[{ value: 'hand', label: 'By hand' }, { value: 'steady', label: 'Steadily' }]} value={drive} onValueChange={(d) => { q.hand = q.s.angle; setDrive(d); }} />
          <OptionGroup aria-label="Lamps" options={[{ value: 0, label: 'No lamp' }, { value: 1, label: 'One lamp' }, { value: 3, label: 'Three lamps' }]} value={lamps} onValueChange={setLamps} />
          <OptionGroup aria-label="Connection to the shaft" options={[{ value: 'rings', label: 'Plain rings' }, { value: 'one', label: 'Commutator' }, { value: 'six', label: 'Six coils and commutator' }]} value={ends} onValueChange={setEnds} />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-[220px] flex-1" label="Steady speed" value={rpm} displayValue={`${rpm} turns a minute`} min={0} max={150} step={5} disabled={drive === 'hand'} onValueChange={setRpm} />
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt((q.speed * 30) / Math.PI, 0)} label="turns a minute" />
          <DemoStat value={`${fmt(torque(machine, q.s) * -1, 2)} N·m`} label="the coil’s drag on the crank, now" />
          <DemoStat value={`${fmt(q.arm, 1)} W`} label="your arm puts in" />
          <DemoStat value={`${fmt(q.light, 1)} W`} label="the lamps give out" />
        </div>
        <DemoCallout>
          {drive === 'hand' && Math.abs(q.speed) < 0.4 ? (
            <>Take the white handle and wind it round and round. On a keyboard, press Enter with the handle chosen, again and again.</>
          ) : lamps === 0 ? (
            <>There is a voltage, up to {fmt(most, 1)} V, but no current, so the crank turns freely. Now connect a lamp.</>
          ) : ends === 'rings' ? (
            <>
              Each half turn the coil faces the field the other way round, and the voltage changes sign. This is alternating current. {lamps === 3 ? 'Three lamps side by side draw about two and a half times the current that one does, since the coil’s own resistance takes its share, and the crank is that much harder to turn.' : 'The light is paid for by the drag on the crank.'}
            </>
          ) : ends === 'one' ? (
            <>The commutator swaps the connections just as the voltage changes sign, so it always pushes the same way round the circuit, in bumps.</>
          ) : (
            <>Six coils take turns, each used only near its best. The bumps are down to a ripple and the voltage is nearly steady.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.B}>north pole</Key>
          <Key colour="#e2e8f0">south pole</Key>
          <Key colour={INK.current} dot>current in the live coil</Key>
          <Key colour={INK.force}>push of the field on it, against the turning</Key>
          <Key colour={INK.measured}>voltage</Key>
        </Legend>
        <DemoNote>In real time, with the coils and the field of a machine that gives {BASE.k} V for each radian a second. The coil has a resistance of {COIL_OHMS} Ω and each lamp one of {LAMP_OHMS} Ω, taken as constant, though a real filament’s rises as it warms. What the arm puts in and the lamps do not give out warms the coil and the bearings.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
