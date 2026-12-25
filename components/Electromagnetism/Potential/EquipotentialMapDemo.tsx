'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { contour, field, potential, type Charge } from '@/lib/electromagnetism/charges';
import type { V3 } from '@/lib/electromagnetism/vec';
import { Balls, DemoCallout, Grips, INK, Key, Legend, PlayButtons, clamp, fmt, sci, useLatest, useRedraw, useRunning } from '../shared/kit';
import { Stage3, makeThread, type Scene3 } from '../shared/Stage3';

/** The electric potential as hills and hollows, with a charged marble let go on it. */

/** The table is 24 cm square and one unit of the scene is 4 cm. */
const HALF = 0.12;
const U = 25;
const N = 90;
/** Volts that lift the surface by one unit, and where it is cut off. */
const PER_UNIT = 400;
const CAP = 560;
const nC = 1e-9;
/** The marble: 0.1 g carrying 1 nC. */
const MASS = 1e-4;
const TRAIL = 900;
type Preset = 'pair' | 'hills' | 'ring' | 'pass';
const PRESETS: Record<Preset, { charges: Charge[]; marble: [number, number]; kick: [number, number] }> = {
  pair: { charges: [{ x: -0.045, y: 0.01, q: 1.5 * nC }, { x: 0.05, y: -0.01, q: -1.5 * nC }], marble: [0.05, 0.1], kick: [0, 0] },
  hills: { charges: [{ x: -0.06, y: -0.03, q: 1.5 * nC }, { x: 0.06, y: -0.035, q: 1.5 * nC }, { x: 0, y: 0.065, q: 1.5 * nC }], marble: [0.012, 0.005], kick: [0, 0] },
  ring: { charges: [{ x: 0, y: 0, q: -1.5 * nC }], marble: [0, 0.055], kick: [0.05, 0] },
  pass: { charges: [{ x: -0.05, y: 0, q: nC }, { x: 0.05, y: 0, q: nC }, { x: 0, y: 0.06, q: -nC }, { x: 0, y: -0.06, q: -nC }], marble: [-0.004, 0.002], kick: [0, 0] },
};
const height = (v: number) => clamp(v, -CAP, CAP) / PER_UNIT;

interface Marble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  state: 'held' | 'free' | 'caught' | 'gone';
  trail: V3[];
}

export function EquipotentialMapDemo() {
  const [preset, setPreset] = useState<Preset>('pair');
  const [charges, setCharges] = useState(PRESETS.pair.charges);
  const [start, setStart] = useState(PRESETS.pair.marble);
  const [sign, setSign] = useState<1 | -1>(1);
  const [kick, setKick] = useState(0);
  const [running, setRunning] = useRunning();
  const stage = useRef<Scene3 | null>(null);
  const [, redraw] = useRedraw();
  const pushes = useRef(PRESETS.pair.kick);
  const drop = (x: number, y: number, v: readonly [number, number], state: Marble['state'] = 'free'): Marble => ({ x, y, vx: v[0], vy: v[1], state, trail: [] });
  const marble = useRef<Marble>(drop(...PRESETS.pair.marble, [0, 0]));
  const live = useLatest({ charges, sign, start });

  const surface = useMemo(() => {
    const V = new Float64Array((N + 1) * (N + 1));
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) V[j * (N + 1) + i] = potential(charges, (i / N - 0.5) * 2 * HALF, (j / N - 0.5) * 2 * HALF);
    const levels: number[] = [];
    for (let k = -9; k <= 9; k++) {
      const v = k * 60;
      for (const [a, b, c, d] of contour(V, N + 1, N + 1, v)) levels.push((a / N - 0.5) * 2 * HALF * U, (b / N - 0.5) * 2 * HALF * U, height(v) + 0.012, (c / N - 0.5) * 2 * HALF * U, (d / N - 0.5) * 2 * HALF * U, height(v) + 0.012);
    }
    return { V, levels };
  }, [charges]);
  const surfaceRef = useLatest(surface);

  const make = useCallback(
    (s: Scene3) => {
      const g = new THREE.PlaneGeometry(2 * HALF * U, 2 * HALF * U, N, N);
      const pos = g.attributes.position as THREE.BufferAttribute;
      const col = new THREE.BufferAttribute(new Float32Array(3 * pos.count), 3);
      g.setAttribute('color', col);
      const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }));
      const lines = new THREE.BufferGeometry();
      const lp = new THREE.BufferAttribute(new Float32Array(3 * 24000), 3);
      lines.setAttribute('position', lp);
      const rings = new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ color: '#e2e8f0', transparent: true, opacity: 0.55 }));
      rings.frustumCulled = false;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), new THREE.MeshStandardMaterial({ color: INK.measured, emissive: INK.measured, emissiveIntensity: 0.4 }));
      const trail = makeThread(TRAIL, INK.measured);
      s.scene.add(mesh, rings, ball, trail.line);
      let last: unknown = null;
      let ended = 0;
      return (dt: number) => {
        const now = surfaceRef.current;
        if (now !== last) {
          last = now;
          for (let j = 0; j <= N; j++)
            for (let i = 0; i <= N; i++) {
              // The plane's rows run from high y to low.
              const k = j * (N + 1) + i;
              const v = now.V[(N - j) * (N + 1) + i];
              pos.setZ(k, height(v));
              const t = clamp(v / 420, -1, 1);
              const a = Math.abs(t) ** 0.7;
              if (t > 0) col.setXYZ(k, 0.16 + 0.8 * a, 0.16 + 0.1 * a, 0.27 + 0.1 * a);
              else col.setXYZ(k, 0.16 - 0.1 * a, 0.16 + 0.32 * a, 0.27 + 0.6 * a);
            }
          pos.needsUpdate = col.needsUpdate = true;
          g.computeVertexNormals();
          const n = Math.min(lp.array.length, now.levels.length);
          for (let i = 0; i < n; i++) lp.array[i] = now.levels[i];
          lp.needsUpdate = true;
          lines.setDrawRange(0, n / 3);
        }
        const m = marble.current;
        const { charges: c, sign: q } = live.current;
        if (m.state === 'free' && dt > 0) {
          // Leapfrog, in steps short enough for a close pass.
          let left = Math.min(0.05, dt);
          while (left > 0 && m.state === 'free') {
            const near = Math.min(...c.map((e) => Math.hypot(e.x - m.x, e.y - m.y)));
            const step = Math.min(left, clamp(near * 0.02, 5e-5, 2e-3));
            const k = (q * nC) / MASS;
            let [ex, ey] = field(c, m.x, m.y);
            m.vx += 0.5 * step * k * ex;
            m.vy += 0.5 * step * k * ey;
            m.x += step * m.vx;
            m.y += step * m.vy;
            [ex, ey] = field(c, m.x, m.y);
            m.vx += 0.5 * step * k * ex;
            m.vy += 0.5 * step * k * ey;
            left -= step;
            if (Math.abs(m.x) > HALF || Math.abs(m.y) > HALF) m.state = 'gone';
            else if (c.some((e) => e.q * q < 0 && Math.hypot(e.x - m.x, e.y - m.y) < 0.004)) m.state = 'caught';
          }
          m.trail.push([m.x * U, m.y * U, height(potential(c, m.x, m.y)) + 0.05]);
          if (m.trail.length > TRAIL) m.trail.shift();
          redraw();
        }
        // A run that is over starts again by itself after a while.
        ended = m.state === 'gone' || m.state === 'caught' ? ended + dt : 0;
        if (ended > 4) {
          ended = 0;
          const [x, y] = live.current.start;
          const [vx, vy] = pushes.current;
          marble.current = { x, y, vx, vy, state: 'free', trail: [] };
          redraw();
        }
        ball.position.set(clamp(m.x, -HALF, HALF) * U, clamp(m.y, -HALF, HALF) * U, height(potential(c, m.x, m.y)) + 0.1);
        trail.set(m.trail);
      };
    },
    [live, surfaceRef, redraw],
  );

  const m = marble.current;
  const at = (x: number, y: number, lift = 0): [number, number] => stage.current?.project([x * U, y * U, height(potential(charges, x, y)) + lift]) ?? [-100, -100];
  const V = potential(charges, m.x, m.y);
  const speed = Math.hypot(m.vx, m.vy);
  const ke = 0.5 * MASS * speed * speed;
  const letGo = (x = start[0], y = start[1], push = pushes.current) => {
    marble.current = drop(x, y, push);
    setKick((k) => k + 1);
  };

  return (
    <DemoFrame>
      <Stage3 make={make} running={running} redraw={`${charges.map((c) => `${c.x},${c.y},${c.q}`).join('|')}|${kick}|${sign}`} view={{ turn: 0.5, tilt: 0.72 }} distance={10.6} target={[0, -0.3, -0.5]} label="A landscape whose height is the electric potential. Drag to turn it." className="h-[420px] sm:h-[520px]" stage={stage} onView={redraw}>
        <Balls balls={charges.map((c) => ({ x: at(c.x, c.y, 0.12)[0], y: at(c.x, c.y, 0.12)[1], q: c.q }))} />
        <Grips
          grips={[
            ...charges.map((c, i) => ({ x: at(c.x, c.y, 0.12)[0], y: at(c.x, c.y, 0.12)[1], name: `Charge ${i + 1}`, value: `${fmt(c.x * 100, 1)}, ${fmt(c.y * 100, 1)} centimetres`, ring: false })),
            { x: at(clamp(m.x, -HALF, HALF), clamp(m.y, -HALF, HALF), 0.1)[0], y: at(clamp(m.x, -HALF, HALF), clamp(m.y, -HALF, HALF), 0.1)[1], name: 'Marble; move it and it rolls from there', value: `${fmt(V, 0)} volts`, ring: false },
          ]}
          onDown={(i) => i === charges.length && (marble.current.state = 'held')}
          onUp={(i) => i === charges.length && letGo(marble.current.x, marble.current.y, [0, 0])}
          onMove={(i, x, y) => {
            const s = stage.current;
            if (!s) return;
            const from = i < charges.length ? charges[i] : marble.current;
            const to = s.pick(x, y, [from.x * U, from.y * U, height(potential(charges, from.x, from.y))], [0, 0, 1]);
            if (!to) return;
            const [px, py] = [clamp(to[0] / U, -HALF * 0.96, HALF * 0.96), clamp(to[1] / U, -HALF * 0.96, HALF * 0.96)];
            if (i < charges.length) {
              setCharges(charges.map((c, k) => (k === i ? { ...c, x: px, y: py } : c)));
            } else {
              pushes.current = [0, 0];
              setStart([px, py]);
              marble.current = drop(px, py, [0, 0], marble.current.state === 'held' ? 'held' : 'free');
              setKick((k) => k + 1);
            }
          }}
        />
      </Stage3>
      <DemoControls>
        <OptionGroup
          aria-label="Landscape"
          options={[{ value: 'pair', label: 'Hill and hollow' }, { value: 'hills', label: 'Three hills' }, { value: 'ring', label: 'Orbit' }, { value: 'pass', label: 'Mountain pass' }]}
          value={preset}
          onValueChange={(p) => {
            setPreset(p);
            setSign(1);
            setCharges(PRESETS[p].charges);
            setStart(PRESETS[p].marble);
            pushes.current = PRESETS[p].kick;
            letGo(...PRESETS[p].marble);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Charge of the marble"
            options={[{ value: 1, label: 'Positive marble' }, { value: -1, label: 'Negative marble' }]}
            value={sign}
            onValueChange={(v) => {
              setSign(v as 1 | -1);
              letGo();
            }}
          />
          <ActionButton primary onClick={() => letGo()}>Let go again</ActionButton>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        </div>
        <LabeledSlider label="Strength of all the charges" value={Math.round(Math.abs(charges[0].q) * 1e10) / 10} displayValue={`${fmt(Math.abs(charges[0].q) / nC, 1)} nC`} min={0.3} max={2.5} step={0.1} onValueChange={(v) => setCharges(charges.map((c) => ({ ...c, q: Math.sign(c.q) * v * nC })))} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(V, 0)} V`} label="potential under the marble" />
          <DemoStat value={`${fmt(speed * 100, 1)} cm/s`} label="its speed" />
          <DemoStat value={`${sci(ke * 1e9, 1)} nJ`} label="energy of motion" />
          <DemoStat value={`${sci((ke + sign * nC * V) * 1e9, 1)} nJ`} label="motion plus charge × volts" />
        </div>
        <DemoCallout>
          {m.state === 'caught' ? (
            <>It fell into the hollow and stuck to the charge at the bottom. Let it go again from somewhere else.</>
          ) : m.state === 'gone' ? (
            <>It has left the table at {fmt(speed * 100, 0)} cm/s. {pushes.current[0] || pushes.current[1] ? 'It set out with a push, and the volts did the rest.' : `All of that speed came from the volts it went ${sign > 0 ? 'down' : 'up'}.`}</>
          ) : sign > 0 ? (
            <>A positive marble speeds up going downhill. Its energy of motion rises by exactly the volts it has dropped times its charge, so the last figure keeps still.</>
          ) : (
            <>A negative marble does the opposite. It is pushed uphill, towards higher potential, and slows when it goes down.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.pos}>above zero volts</Key>
          <Key colour={INK.neg}>below zero volts</Key>
          <Key colour={INK.exact}>equipotentials, 60 V apart</Key>
          <Key colour={INK.measured} dot>the marble and its track</Key>
        </Legend>
        <DemoNote>
          Height is potential, {PER_UNIT / 4} V to the centimetre at this scale, cut flat at ±{CAP} V because the peaks have no top. The table is 24 cm square. The marble weighs 0.1 g and carries 1 nC. It moves under the electric force alone, flat on the table, without gravity or friction, so the hills show its energy and are not something it climbs.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
