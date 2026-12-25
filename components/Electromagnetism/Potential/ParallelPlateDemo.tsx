'use client';

import React, { useCallback, useRef, useState } from 'react';
import * as THREE from 'three';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { C, E_CHARGE, M_ELECTRON } from '@/lib/electromagnetism/constants';
import type { V3 } from '@/lib/electromagnetism/vec';
import { DemoCallout, Grips, INK, Key, Legend, PlayButtons, clamp, fmt, sci, useLatest, useRedraw, useRunning } from '../shared/kit';
import { Stage3, makeThread, type Scene3 } from '../shared/Stage3';

/** A beam of electrons between two pairs of charged plates, writing on a screen. */

/** Centimetres. The beam comes out of the gun along −y, towards the reader. */
const PLATE = 4;
const GAP = 2;
const [Y_GUN, Y_V, Y_H, Y_SCREEN] = [13, 9.5, 4, -10];
const HALF = 6;
const PIXELS = 512;
type Mode = 'hand' | 'waves' | 'raster';

/** Sideways shift at the screen per volt on a pair of plates whose middle is `lever` cm from it. */
const throwOf = (lever: number, accel: number) => (PLATE * lever) / (2 * GAP * accel);

export function ParallelPlateDemo() {
  const [accel, setAccel] = useState(2000);
  const [mode, setMode] = useState<Mode>('waves');
  const [ratio, setRatio] = useState(1.5);
  const [hand, setHand] = useState<[number, number]>([2.4, 1.6]);
  const [running, setRunning] = useRunning();
  const stage = useRef<Scene3 | null>(null);
  const [, redraw] = useRedraw();
  const volts = useRef<[number, number]>([0, 0]);
  const live = useLatest({ accel, mode, ratio, hand });
  const phase = useRef(0);

  const kx = (a: number) => throwOf(Y_H - Y_SCREEN, a);
  const ky = (a: number) => throwOf(Y_V - Y_SCREEN, a);
  /** Volts at which the beam grazes the end of a plate. */
  const limit = (a: number) => (2 * GAP * GAP * a) / (PLATE * PLATE);

  const make = useCallback(
    (s: Scene3) => {
      const metal = (colour: string) => new THREE.MeshStandardMaterial({ color: colour, metalness: 0.5, roughness: 0.4, transparent: true, opacity: 0.8 });
      const mats = [0, 1, 2, 3].map(() => metal(INK.metal));
      const plate = (w: number, h: number, x: number, y: number, z: number, m: THREE.Material) => {
        const p = new THREE.Mesh(new THREE.BoxGeometry(w, PLATE, h), m);
        p.position.set(x, y, z);
        s.scene.add(p);
      };
      plate(3, 0.12, 0, Y_V, GAP / 2, mats[0]);
      plate(3, 0.12, 0, Y_V, -GAP / 2, mats[1]);
      plate(0.12, 3, GAP / 2, Y_H, 0, mats[2]);
      plate(0.12, 3, -GAP / 2, Y_H, 0, mats[3]);
      const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 2.4, 32, 1, true), new THREE.MeshStandardMaterial({ color: INK.metal, metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide }));
      gun.position.set(0, Y_GUN + 1.2, 0);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshBasicMaterial({ color: INK.measured }));
      glow.position.set(0, Y_GUN + 2.2, 0);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = PIXELS;
      const ctx = canvas.getContext('2d');
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(2 * HALF, 2 * HALF), new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0.88, side: THREE.DoubleSide }));
      screen.rotation.x = Math.PI / 2;
      screen.position.y = Y_SCREEN;
      const rim = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(2 * HALF, 2 * HALF)), new THREE.LineBasicMaterial({ color: INK.metal }));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = Y_SCREEN;
      const beam = makeThread(80, INK.neg);
      s.scene.add(gun, glow, screen, rim, beam.line);
      const plus = new THREE.Color(INK.pos);
      const minus = new THREE.Color(INK.neg);
      const plain = new THREE.Color(INK.metal);
      let last: [number, number] | null = null;
      if (ctx) {
        ctx.fillStyle = '#0a2016';
        ctx.fillRect(0, 0, PIXELS, PIXELS);
      }
      const aim = (t: number): [number, number] => {
        const { mode: m, ratio: r, hand: at, accel: a } = live.current;
        const cap = limit(a) * 0.98;
        // The plates get what is needed; the picture grows or shrinks when the beam is made faster or slower.
        if (m === 'hand') return [clamp(at[0] / kx(a), -cap, cap), clamp(at[1] / ky(a), -cap, cap)];
        if (m === 'waves') return [300 * Math.sin(2 * Math.PI * 1.1 * t), 210 * Math.sin(2 * Math.PI * 1.1 * r * t + 0.7)];
        const row = 24;
        const u = (t * 9) % row;
        return [560 * ((u % 1) - 0.5), 420 * (0.5 - (Math.floor(u) + 0.5) / row)];
      };
      return (dt: number) => {
        const { accel: a, mode: m } = live.current;
        const cap = limit(a);
        const place = (v: readonly [number, number]): [number, number] | null => (Math.abs(v[0]) > cap || Math.abs(v[1]) > cap ? null : [v[0] * kx(a), v[1] * ky(a)]);
        if (ctx) {
          ctx.globalCompositeOperation = 'source-over';
          if (dt > 0) {
            ctx.fillStyle = `rgba(10, 32, 22, ${Math.min(0.5, dt * (m === 'raster' ? 0.6 : 0.9)).toFixed(3)})`;
            ctx.fillRect(0, 0, PIXELS, PIXELS);
          }
          const steps = dt > 0 ? 24 : 1;
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'round';
          for (let i = 0; i < steps; i++) {
            phase.current += dt / steps;
            volts.current = aim(phase.current);
            const at = place(volts.current);
            const p: [number, number] | null = at && [((at[0] + HALF) / (2 * HALF)) * PIXELS, ((HALF - at[1]) / (2 * HALF)) * PIXELS];
            const jump = p && last && Math.hypot(p[0] - last[0], p[1] - last[1]) > 90;
            if (p && last && !jump && dt > 0) {
              ctx.strokeStyle = 'rgba(34, 197, 94, 0.5)';
              ctx.lineWidth = 4;
              ctx.beginPath();
              ctx.moveTo(...last);
              ctx.lineTo(...p);
              ctx.stroke();
            }
            last = p;
          }
          if (last) {
            ctx.fillStyle = 'rgba(110, 255, 160, 0.35)';
            ctx.beginPath();
            ctx.arc(last[0], last[1], 5, 0, 2 * Math.PI);
            ctx.fill();
          }
          texture.needsUpdate = true;
        }
        const [vx, vz] = volts.current;
        [vz, -vz, vx, -vx].forEach((v, i) => mats[i].color.copy(plain).lerp(v > 0 ? plus : minus, Math.min(1, Math.abs(v) / 260)));
        // Straight, a parabola between each pair of plates, straight again.
        const path: V3[] = [[0, Y_GUN + 2.2, 0]];
        const bend = (v: number, y: number, middle: number) => {
          const into = clamp(middle + PLATE / 2 - y, 0, PLATE);
          const past = Math.max(0, middle - PLATE / 2 - y);
          return (v * (into * into + 2 * PLATE * past)) / (4 * GAP * a);
        };
        for (let i = 0; i <= 70; i++) {
          const y = Y_GUN + (i / 70) * (Y_SCREEN - Y_GUN);
          const [x, z] = [bend(vx, y, Y_H), bend(vz, y, Y_V)];
          if ((Math.abs(z) >= GAP / 2 && y >= Y_V - PLATE / 2 - 0.4) || (Math.abs(x) >= GAP / 2 && y >= Y_H - PLATE / 2 - 0.4)) break;
          path.push([x, y, z]);
        }
        beam.set(path);
        redraw();
      };
    },
    // The helpers are pure functions of their arguments.
     
    [live, redraw],
  );

  const [vx, vz] = volts.current;
  const cap = limit(accel);
  const lost = Math.abs(vx) > cap || Math.abs(vz) > cap;
  const spot: [number, number] = [vx * kx(accel), vz * ky(accel)];
  const speed = Math.sqrt((2 * E_CHARGE * accel) / M_ELECTRON);
  const grip = stage.current?.project([spot[0], Y_SCREEN, spot[1]]) ?? [-100, -100];
  return (
    <DemoFrame>
      <Stage3 make={make} running={running} redraw={`${accel}|${mode}|${ratio}|${hand.join()}`} view={{ turn: 0.62, tilt: 0.24 }} distance={29} target={[0, -3, -0.4]} label="An electron gun, two pairs of plates and a glowing screen. Drag to turn it." className="h-[400px] sm:h-[500px]" stage={stage} onView={redraw}>
        {mode === 'hand' && (
          <Grips
            grips={[{ x: grip[0], y: grip[1], name: 'Spot on the screen', value: `${fmt(spot[0], 1)}, ${fmt(spot[1], 1)} centimetres`, colour: '#4ade80' }]}
            onMove={(_, x, y) => {
              const to = stage.current?.pick(x, y, [0, Y_SCREEN, 0], [0, 1, 0]);
              if (to) setHand([clamp(to[0], -HALF, HALF), clamp(to[2], -HALF, HALF)]);
            }}
          />
        )}
      </Stage3>
      <DemoControls>
        <OptionGroup aria-label="What drives the plates" options={[{ value: 'waves', label: 'Two alternating voltages' }, { value: 'raster', label: 'Television scan' }, { value: 'hand', label: 'My hand' }]} value={mode} onValueChange={setMode} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Voltage of the gun" value={accel} displayValue={`${accel} V`} min={800} max={5000} step={100} onValueChange={setAccel} />
          <LabeledSlider label="Up-and-down against side-to-side frequency" value={ratio} displayValue={`${fmt(ratio, 2)} : 1`} min={1} max={4} step={0.05} disabled={mode !== 'waves'} onValueChange={setRatio} />
        </div>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(vz, 0)} V`} label="across the level plates (up is +)" />
          <DemoStat value={`${fmt(vx, 0)} V`} label="across the upright plates" />
          <DemoStat value={`${sci(speed, 1)} m/s`} label={`speed of the electrons, ${fmt((100 * speed) / C, 1)}% of light`} />
          <DemoStat value={`${fmt(((Y_GUN - Y_SCREEN) / 100 / speed) * 1e9, 1)} ns`} label="from gun to screen" />
        </div>
        <DemoCallout>
          {lost ? (
            <>The beam is hitting a plate, so the screen goes dark. At {accel} V the electrons are slow, and {fmt(cap, 0)} V is as much as these plates can use. Raise the voltage of the gun.</>
          ) : mode === 'hand' ? (
            <>To hold the spot there takes {fmt(Math.abs(vz), 0)} V and {fmt(Math.abs(vx), 0)} V. Electrons go towards the positive plate, up the hill of potential.</>
          ) : mode === 'waves' ? (
            <>{Number.isInteger(ratio * 2) ? 'The two frequencies are in a simple ratio, so the figure closes and stands still.' : 'The ratio is not a simple one, so the figure takes a long time to repeat.'} A faster beam spends less time between the plates and makes a smaller picture.</>
          ) : (
            <>Line after line, from top to bottom. A television did this with 525 or 625 lines, 25 or 30 times a second, varying the brightness as it went. Most used magnets, not plates, to steer the beam.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.neg}>beam of electrons</Key>
          <Key colour={INK.pos}>plate at the higher potential</Key>
          <Key colour={INK.neg}>plate at the lower potential</Key>
          <Key colour="#4ade80">glow of the screen</Key>
        </Legend>
        <DemoNote>
          The plates are {PLATE} cm long and {GAP} cm apart, and the screen is {2 * HALF} cm across. The field between them is taken as even, V/d, and zero elsewhere. The sweeps are slowed to about one a second so that you can follow them. Speeds use the classical formula, less than 1% off at these voltages.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
