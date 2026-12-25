'use client';

import React, { useCallback, useRef, useState } from 'react';
import * as THREE from 'three';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { coilLinkage, coilLinkageSlope } from '@/lib/electromagnetism/induction';
import type { V3 } from '@/lib/electromagnetism/vec';
import { DemoCallout, Grips, INK, Key, Legend, PlayButtons, above, clamp, drawAxes, drawCurve, fmt, line, panel, tick, useCanvas, useLatest, useOverlay, useRedraw, useRunning } from '../shared/kit';
import { Stage3, makeThread, type Scene3 } from '../shared/Stage3';

/** Shake a magnet in a coil and make a voltage. */

/** One unit of the scene is 1 cm. */
const RADIUS = 1.6;
const LENGTH = 3;
const REACH = 6.5;
/** Magnetic moment, A·m²: a strong magnet the size of a thumb. */
const M = 1.4;
/** Two lamps, one each way round, light above this many volts. */
const LAMP = 1.8;
const WINDOW = 4;
const SHAKE = 3.4;
type Mode = 'hand' | 'steady';
interface Sim {
  x: number;
  v: number;
  t: number;
  /** Where the steady shaking has got to, and how far it goes; after a throw by hand it calms down to SHAKE. */
  phase: number;
  reach: number;
  volts: number;
  log: { t: number; x: number; volts: number }[];
}

/** Closed lines of a dipole lying along x, for the scene. */
const magnetLines = (): V3[][] =>
  [2.2, 3.6, 6].flatMap((L) =>
    [0, 1, 2, 3].map((q) => {
      const a = (q * Math.PI) / 2 + 0.4;
      return Array.from({ length: 49 }, (_, i): V3 => {
        const lat = ((2 * i) / 48 - 1) * 1.45;
        const r = L * Math.cos(lat) ** 2;
        const [along, out] = [r * Math.sin(lat), r * Math.cos(lat)];
        return [along, out * Math.cos(a), out * Math.sin(a)];
      });
    }),
  );

export function FaradayInductionDemo() {
  const [mode, setMode] = useState<Mode>('steady');
  const [hertz, setHertz] = useState(3);
  const [turns, setTurns] = useState(2500);
  const [flip, setFlip] = useState(false);
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [, redraw] = useRedraw();
  const stage = useRef<Scene3 | null>(null);
  const sim = useRef<Sim>({ x: -SHAKE, v: 0, t: 0, phase: 0, reach: SHAKE, volts: 0, log: [] });
  const hand = useRef(-SHAKE);
  const live = useLatest({ mode, hertz, turns, flip, running });
  const sign = flip ? -1 : 1;

  const make = useCallback(
    (s: Scene3) => {
      const metal = new THREE.MeshStandardMaterial({ color: '#c98a4b', metalness: 0.6, roughness: 0.32 });
      const helix = new THREE.CatmullRomCurve3(Array.from({ length: 25 * 12 + 1 }, (_, i) => { const a = (i / 12) * 2 * Math.PI; return new THREE.Vector3((i / 300 - 0.5) * LENGTH, RADIUS * Math.cos(a), RADIUS * Math.sin(a)); }));
      const coil = new THREE.Mesh(new THREE.TubeGeometry(helix, 1500, 0.05, 7), metal);
      const magnet = new THREE.Group();
      const north = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1, 40), new THREE.MeshStandardMaterial({ color: INK.B, roughness: 0.4 }));
      const south = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1, 40), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.4 }));
      north.rotation.z = south.rotation.z = -Math.PI / 2;
      north.position.x = 0.5;
      south.position.x = -0.5;
      const lines = magnetLines().map((l, i) => {
        const t = makeThread(49, INK.B, i < 4 ? 0.6 : 0.35, 1.5);
        t.set(l);
        return t.line;
      });
      magnet.add(north, south, ...lines);
      // The two lamps stand over the coil, joined to its ends.
      const lamps = [INK.pos, INK.current].map((c, i) => {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 16), new THREE.MeshStandardMaterial({ color: '#1e293b', emissive: c, emissiveIntensity: 0, roughness: 0.3 }));
        const halo = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 16), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false }));
        bulb.position.set(i ? 0.6 : -0.6, 0, RADIUS + 1.5);
        halo.position.copy(bulb.position);
        s.scene.add(bulb, halo);
        return { bulb, halo };
      });
      for (const e of [-1, 1]) {
        const lead = new THREE.CatmullRomCurve3([[(e * LENGTH) / 2, RADIUS, 0], [e * (LENGTH / 2 + 0.15), RADIUS * 0.6, RADIUS + 0.7], [e * 0.95, 0, RADIUS + 1.5], [e * 0.6, 0, RADIUS + 1.5]].map((p) => new THREE.Vector3(...(p as V3))), false, 'chordal');
        s.scene.add(new THREE.Mesh(new THREE.TubeGeometry(lead, 40, 0.05, 7), metal));
      }
      const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 8), metal);
      bridge.rotation.z = Math.PI / 2;
      bridge.position.set(0, 0, RADIUS + 1.5);
      s.scene.add(coil, magnet, bridge);
      let shown = 0;
      return (dt: number) => {
        const q = sim.current;
        const o = live.current;
        const way = o.flip ? -1 : 1;
        const step = 1 / 600;
        for (let left = Math.min(dt, 0.05); left > 1e-6; left -= step) {
          const e = Math.min(step, left);
          const before = q.x;
          if (o.mode === 'steady') {
            q.phase += 2 * Math.PI * o.hertz * e;
            q.reach += (SHAKE - q.reach) * (1 - Math.exp(-2 * e));
            q.x = -q.reach * Math.cos(q.phase);
          }
          else {
            // The magnet follows the hand through a stiff, well damped spring.
            const k = 26;
            q.v += e * (k * k * (hand.current - q.x) - 2 * k * q.v);
            q.x += e * q.v;
          }
          q.t += e;
          const v = (q.x - before) / e / 100;
          q.volts = -way * v * coilLinkageSlope(M, o.turns, RADIUS / 100, LENGTH / 100, q.x / 100);
          q.log.push({ t: q.t, x: q.x, volts: q.volts });
        }
        while (q.log.length && q.log[0].t < q.t - WINDOW) q.log.shift();
        magnet.position.x = q.x;
        magnet.rotation.z = way < 0 ? Math.PI : 0;
        lamps.forEach(({ bulb, halo }, i) => {
          const on = clamp(((i ? -1 : 1) * q.volts - LAMP) / 1.2 + 0.25, 0, 1) * ((i ? -1 : 1) * q.volts > LAMP ? 1 : 0);
          (bulb.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.6 * on;
          (halo.material as THREE.MeshBasicMaterial).opacity = 0.3 * on;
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
  const most = q.log.reduce((a, p) => Math.max(a, Math.abs(p.volts)), 0);
  const range = [0.5, 1, 2, 4, 8, 16, 32].find((v) => v >= most * 1.05) ?? 64;
  const linked = (x: number) => sign * coilLinkage(M, turns, RADIUS / 100, LENGTH / 100, x / 100) * 1000;
  const full = Math.abs(linked(0)) * 1.15;
  const pad = { left: 46, right: 14, top: 28, bottom: 14 };
  const c1 = panel(w, h, { x: 0, y: 0, w, h: h * 0.44 }, [-WINDOW, 0], [-full, full], pad);
  const c2 = panel(w, h, { x: 0, y: h * 0.44, w, h: h * 0.56 }, [-WINDOW, 0], [-range, range], { ...pad, bottom: 40 });
  const ref = useCanvas(
    (ctx) => {
      if (!w) return;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      const round = Number((full / 1.15).toPrecision(1));
      drawAxes(ctx, c1, [], [-round, 0, round], { fmtX: tick, fmtY: tick });
      above(ctx, c1, 'flux through all the turns (mWb)');
      drawCurve(ctx, c1, q.log.map((p) => [p.t - q.t, linked(p.x)] as [number, number]), INK.B, 2.2);
      drawAxes(ctx, c2, [-4, -3, -2, -1, 0], [-range, 0, range], { xLabel: 'seconds before now', fmtX: tick, fmtY: tick });
      above(ctx, c2, 'voltage (V)');
      for (const v of [LAMP, -LAMP]) if (LAMP < range) line(ctx, c2.left, c2.y(v), c2.left + c2.width, c2.y(v), v > 0 ? INK.pos : INK.current, 1.2, [4, 5]);
      drawCurve(ctx, c2, q.log.map((p) => [p.t - q.t, p.volts] as [number, number]), INK.measured, 2.2);
    },
    [w, h, q.t, turns, flip, range],
  );

  const X = (x: number): [number, number] => stage.current?.project([x, 0, 0]) ?? [-100, -100];
  const inHand = mode === 'hand';
  return (
    <DemoFrame>
      <Stage3 make={make} running={running} redraw={`${flip}|${turns}|${mode}`} view={{ turn: 0.35, tilt: 0.3 }} distance={17} target={[0, 0, 0.6]} label="A magnet on the axis of a coil with two lamps. Drag the background to turn it." className="h-[330px] sm:h-[420px]" stage={stage} onView={redraw}>
        <Grips
          grips={[{ x: X(q.x)[0], y: X(q.x)[1], name: 'Magnet', value: `${fmt(q.x, 1)} centimetres from the middle of the coil`, ring: inHand, colour: INK.force, size: 64 }]}
          step={26}
          onDown={() => { hand.current = q.x; q.v = 0; setMode('hand'); setRunning(true); }}
          onMove={(_, x) => {
            if (mode !== 'hand') { q.v = 0; setMode('hand'); setRunning(true); }
            const [a, b] = [X(-1)[0], X(1)[0]];
            // Along the axis, by how far apart its points look.
            if (Math.abs(b - a) > 8) hand.current = clamp((2 * (x - a)) / (b - a) - 1, -REACH, REACH);
          }}
        />
      </Stage3>
      <div ref={box} className="relative h-[270px] w-full" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`Flux and voltage over the last ${WINDOW} seconds. The largest voltage was ${fmt(most, 2)} volts.`} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup
            aria-label="Who moves the magnet"
            options={[{ value: 'hand', label: 'By hand' }, { value: 'steady', label: 'Steady shaking' }]}
            value={mode}
            onValueChange={(m) => {
              hand.current = q.x;
              q.v = 0;
              // Shaking takes over from wherever the hand left the magnet.
              if (m === 'steady' && mode !== 'steady') {
                q.reach = Math.max(SHAKE, Math.abs(q.x));
                q.phase = Math.acos(clamp(-q.x / q.reach, -1, 1));
              }
              setMode(m);
            }}
          />
          <ToggleButton pressed={flip} onPressedChange={setFlip}>Turn the magnet round</ToggleButton>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Turns of wire on the coil" value={turns} displayValue={String(turns)} min={100} max={3000} step={100} onValueChange={setTurns} />
          <LabeledSlider label="Shakes each second" value={hertz} displayValue={fmt(hertz, 1)} min={0.2} max={5} step={0.1} disabled={inHand} onValueChange={setHertz} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(q.volts, 2)} V`} label="voltage now" />
          <DemoStat value={`${fmt(most, 2)} V`} label={`most in the last ${WINDOW} seconds`} />
          <DemoStat value={`${fmt(linked(q.x), 1)} mWb`} label="flux through all the turns" />
        </div>
        <DemoCallout>
          {most < 0.02 && q.log.length > 1000 ? (
            <>The magnet is as strong as ever and {Math.abs(q.x) < 1.5 ? 'the coil is full of its field' : 'its field reaches the coil'}, but nothing is changing. No change, no voltage.</>
          ) : most > LAMP ? (
            <>The voltage is the steepness of the flux curve. It is zero with the magnet at the middle of the coil, where the flux is greatest, so each pass makes two pulses, one each way round. The rose lamp glows for one and the lime lamp for the other.</>
          ) : (
            <>The voltage follows how fast the flux changes, and it has reached {fmt(most, 1)} V. The lamps need {LAMP} V. Shake faster, or wind more turns.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.B}>north end, its field, and the flux</Key>
          <Key colour="#e2e8f0">south end</Key>
          <Key colour="#c98a4b">coil ({turns} turns, of which 25 are drawn)</Key>
          <Key colour={INK.measured}>voltage</Key>
          <Key colour={INK.pos} dashed>needed to light the rose lamp</Key>
          <Key colour={INK.current} dashed>and the lime one</Key>
        </Legend>
        <DemoNote>In real time. The coil is 3 cm long and 3.2 cm across, and the magnet is taken as a point dipole of {M} A·m², as strong as a neodymium magnet the size of a thumb-tip. The voltage is that of the coil on open circuit; the little current the lamps draw is left out.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
