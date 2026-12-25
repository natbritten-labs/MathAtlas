'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { traceLine3, wireField } from '@/lib/electromagnetism/biot';
import { add, cross, norm, scale, sub, type V3 } from '@/lib/electromagnetism/vec';
import { DemoCallout, Grips, INK, Key, Legend, PlayButtons, sci, useLatest, useRedraw, useRunning, useSettled, written } from '../shared/kit';
import { Stage3, makeArrow3, makeThread, type Scene3 } from '../shared/Stage3';

/** A wire that can be bent in space, with its magnetic field worked out from every piece of it. */

/** One unit of the scene is 5 cm. */
const U = 0.05;
const POINTS = 36;
const GRIPS = [0, 4, 8, 12, 16, 20, 24, 28, 32];
const LINES = 14;
const BEADS = 40;
/** Strength of the Earth's field, T, a middling value. */
const EARTH = 5e-5;
type Preset = 'straight' | 'loop' | 'coil' | 'eight' | 'knot';
const turn = (i: number) => (2 * Math.PI * i) / POINTS;
const PRESETS: Record<Preset, { closed: boolean; at: (i: number) => V3 }> = {
  straight: { closed: false, at: (i) => [0, 0, ((i / (POINTS - 1)) * 2 - 1) * 2.6] },
  loop: { closed: true, at: (i) => [1.5 * Math.cos(turn(i)), 1.5 * Math.sin(turn(i)), 0] },
  coil: { closed: false, at: (i) => [Math.cos((i / (POINTS - 1)) * 2 * Math.PI * 4.5), Math.sin((i / (POINTS - 1)) * 2 * Math.PI * 4.5), ((i / (POINTS - 1)) * 2 - 1) * 1.5] },
  eight: { closed: true, at: (i) => [1.9 * Math.sin(turn(i)), 1.05 * Math.sin(2 * turn(i)), 0.25 * Math.cos(turn(i))] },
  knot: { closed: true, at: (i) => [0.62 * (Math.sin(turn(i)) + 2 * Math.sin(2 * turn(i))), 0.62 * (Math.cos(turn(i)) - 2 * Math.cos(2 * turn(i))), -0.75 * Math.sin(3 * turn(i))] },
};
const points = (p: Preset) => Array.from({ length: POINTS }, (_, i) => PRESETS[p].at(i));

/** A smooth curve through the points, with `per` pieces between each pair. */
function smooth(p: readonly V3[], closed: boolean, per: number): V3[] {
  const n = p.length;
  const at = (i: number) => (closed ? p[((i % n) + n) % n] : i < 0 ? add(p[0], sub(p[0], p[1])) : i >= n ? add(p[n - 1], sub(p[n - 1], p[n - 2])) : p[i]);
  const out: V3[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++)
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      out.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)) as V3);
    }
  if (!closed) out.push(p[n - 1]);
  return out;
}
/** An open wire has to come from somewhere: its ends are carried straight on, far out of the picture. */
const extended = (c: readonly V3[], closed: boolean): V3[] => {
  if (closed) return [...c];
  const out = (a: V3, b: V3): V3 => add(a, scale(sub(a, b), 60 / Math.max(1e-6, norm(sub(a, b)))));
  return [out(c[0], c[1]), ...c, out(c[c.length - 1], c[c.length - 2])];
};

export function WireMagneticFieldDemo() {
  const [preset, setPreset] = useState<Preset>('loop');
  const [wire, setWire] = useState<V3[]>(() => points('loop'));
  const [amps, setAmps] = useState(10);
  const [probe, setProbe] = useState<V3>([0.35, -0.2, 0.75]);
  const [lines, setLines] = useState<V3[][]>([]);
  const [running, setRunning] = useRunning();
  const stage = useRef<Scene3 | null>(null);
  const [, redraw] = useRedraw();
  const closed = PRESETS[preset].closed;
  const curve = useMemo(() => smooth(wire, closed, 3), [wire, closed]);
  const flowing = amps !== 0;
  const B = useMemo<V3>(() => wireField(extended(curve, closed).map((p) => scale(p, U)), closed, amps, scale(probe, U), 0.002), [curve, closed, amps, probe]);

  useSettled(
    () => {
      if (!flowing) return setLines([]);
      // Two wires' worth of pieces are enough for the lines; the probe uses them all.
      const coarse = extended(smooth(wire, closed, 2), closed);
      const f = (p: V3) => wireField(coarse, closed, amps, p, 0.07);
      const out: V3[][] = [];
      const seeds = closed ? 7 : 6;
      for (let s = 0; s < seeds; s++) {
        const k = Math.round(((s + 0.5) / seeds) * (curve.length - 2));
        const dir = sub(curve[(k + 1) % curve.length], curve[k]);
        const other: V3 = Math.abs(dir[2]) < 0.8 * norm(dir) ? [0, 0, 1] : [1, 0, 0];
        const side = cross(dir, other);
        for (const [far, spin] of [[0.32, 0], [0.75, 1]] as const) {
          const u = scale(side, far / Math.max(1e-9, norm(side)));
          const start = add(curve[k], spin ? scale(u, -1) : u);
          let away = false;
          const line = traceLine3(f, start, 0.1, 260, (p, i) => {
            const d = norm(sub(p, start));
            if (d > 0.35) away = true;
            return norm(p) > 9 || (away && i > 6 && d < 0.09);
          });
          const end = line[line.length - 1];
          if (away && norm(sub(end, start)) < 0.16) line.push(start);
          out.push(line);
        }
      }
      setLines(out);
    },
    `${wire.map((p) => p.map((v) => v.toFixed(3)).join()).join('|')}|${amps}|${closed}`,
    70,
  );
  const live = useLatest({ curve, closed, amps, lines, probe, B });

  const make = useCallback(
    (s: Scene3) => {
      const metal = new THREE.MeshStandardMaterial({ color: '#c98a4b', metalness: 0.55, roughness: 0.35 });
      const tube = new THREE.Mesh(new THREE.BufferGeometry(), metal);
      const threads = Array.from({ length: LINES }, (_, i) => makeThread(300, INK.B, i % 2 ? 0.55 : 0.9));
      const heads = threads.map(() => new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.17, 12), new THREE.MeshBasicMaterial({ color: INK.B })));
      const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshBasicMaterial({ color: INK.current }), BEADS);
      beads.frustumCulled = false;
      const needle = makeArrow3(INK.measured, 0.035);
      s.scene.add(tube, beads, needle.group, ...threads.map((t) => t.line), ...heads);
      let shape: unknown = null;
      let drawn: unknown = null;
      let phase = 0;
      const m = new THREE.Matrix4();
      return (dt: number) => {
        const { curve: c, closed: loop, amps: I, lines: ls, probe: p, B: b } = live.current;
        if (c !== shape) {
          shape = c;
          tube.geometry.dispose();
          const path = new THREE.CatmullRomCurve3(c.map((q) => new THREE.Vector3(...q)), loop);
          tube.geometry = new THREE.TubeGeometry(path, 220, 0.055, 10, loop);
        }
        if (ls !== drawn) {
          drawn = ls;
          threads.forEach((t, i) => {
            const l = ls[i] ?? [];
            t.set(l);
            const k = Math.floor(l.length * 0.35);
            heads[i].visible = l.length > 4;
            if (l.length > 4) {
              heads[i].position.set(...l[k]);
              heads[i].quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...sub(l[k + 1], l[k])).normalize());
            }
          });
        }
        phase = (((phase + dt * Math.sign(I) * (0.25 + Math.abs(I) / 25)) % 1) + 1) % 1;
        const n = c.length;
        for (let i = 0; i < BEADS; i++) {
          const t = ((i + phase) / BEADS) * (loop ? n : n - 1);
          const k = Math.min(n - 1, Math.floor(t));
          const next = c[loop ? (k + 1) % n : Math.min(n - 1, k + 1)];
          const f = t - k;
          m.makeTranslation(c[k][0] + f * (next[0] - c[k][0]), c[k][1] + f * (next[1] - c[k][1]), c[k][2] + f * (next[2] - c[k][2]));
          beads.setMatrixAt(i, m);
        }
        beads.visible = I !== 0;
        beads.instanceMatrix.needsUpdate = true;
        const size = norm(b);
        needle.set(p, size > 0 ? scale(b, Math.min(1.5, Math.max(0.25, 0.55 + 0.3 * Math.log10(size / EARTH))) / size) : [0, 0, 0]);
      };
    },
    [live],
  );

  const at = (p: V3): [number, number] => stage.current?.project(p) ?? [-100, -100];
  const size = norm(B);
  return (
    <DemoFrame>
      <Stage3 make={make} running={running && flowing} redraw={`${lines.map((l) => l.length).join()}|${lines[0]?.[9]?.join()}|${amps}|${probe.join()}|${wire.map((p) => p.join()).join('|')}`} view={{ turn: 0.45, tilt: 0.42 }} distance={8.2} label="A wire in space with the lines of its magnetic field. Drag the background to turn it." className="h-[420px] sm:h-[540px]" stage={stage} onView={redraw}>
        <Grips
          grips={[...GRIPS.map((k, i) => ({ x: at(wire[k])[0], y: at(wire[k])[1], name: `Bend the wire at point ${i + 1}`, colour: '#fcd9b0', size: 34 })), { x: at(probe)[0], y: at(probe)[1], name: 'Compass', value: `${written(size * 1e6)} microteslas`, colour: INK.measured, size: 40 }]}
          onMove={(i, x, y) => {
            const s = stage.current;
            if (!s) return;
            const from = i < GRIPS.length ? wire[GRIPS[i]] : probe;
            const to = s.pick(x, y, from);
            if (!to || norm(to) > 3.4) return;
            if (i === GRIPS.length) return setProbe(to);
            const d = sub(to, from);
            setWire(
              wire.map((p, k) => {
                const gap = Math.abs(k - GRIPS[i]);
                const l = closed ? Math.min(gap, POINTS - gap) : gap;
                return add(p, scale(d, Math.exp(-((l / 2.4) ** 2))));
              }),
            );
          }}
        />
      </Stage3>
      <DemoControls>
        <OptionGroup
          aria-label="Shape of the wire"
          options={[{ value: 'loop', label: 'Loop' }, { value: 'straight', label: 'Straight' }, { value: 'coil', label: 'Coil' }, { value: 'eight', label: 'Figure of eight' }, { value: 'knot', label: 'Knot' }]}
          value={preset}
          onValueChange={(p) => {
            setPreset(p);
            setWire(points(p));
          }}
        />
        <LabeledSlider label="Current" value={amps} displayValue={`${amps} A`} min={-20} max={20} step={1} onValueChange={setAmps} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${sci(size * 1e6, 2)} µT`} label="magnetic field at the compass" />
          <DemoStat value={size > 0 ? `${sci(size / EARTH, 1)} ×` : '0'} label="the Earth’s field, taken as 50 µT" />
        </div>
        <DemoCallout>
          {!flowing ? (
            <>No current, no field. Ørsted’s needle would go back to pointing north.</>
          ) : preset === 'straight' ? (
            <>The lines are rings round the wire. Point your right thumb along the current and your fingers curl the way the field goes. Reverse the current and the rings turn round.</>
          ) : preset === 'coil' ? (
            <>Each turn adds to the next, and inside the coil the lines run nearly straight. From outside it looks like a bar magnet with a pole at each end.</>
          ) : preset === 'loop' ? (
            <>Every ring passes through the middle of the loop in the same direction. Pull the loop out of shape and the lines still thread it.</>
          ) : (
            <>However the wire is tangled, no line of the field begins or ends anywhere. There is no magnetic charge for it to start from.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour="#c98a4b">the wire</Key>
          <Key colour={INK.current} dot>current</Key>
          <Key colour={INK.B}>magnetic field lines</Key>
          <Key colour={INK.measured}>compass needle, along the field</Key>
        </Legend>
        <DemoNote>
          The Biot–Savart law, summed exactly over {curve.length} straight pieces. The loop is 15 cm across to begin with. {closed ? 'The wire is a closed ring with the current kept going.' : 'The ends of the wire run straight on, far beyond the picture.'} Lines start close to the wire at even steps along it, so their number does not measure strength, and long ones are cut off. The needle grows with the
          logarithm of the field.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
