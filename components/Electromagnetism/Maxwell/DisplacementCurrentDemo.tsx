'use client';

import React, { useCallback, useRef, useState } from 'react';
import * as THREE from 'three';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { crossing, filmDepth, gapField, type Capacitor } from '@/lib/electromagnetism/displacement';
import type { V3 } from '@/lib/electromagnetism/vec';
import { DemoCallout, Grips, INK, Key, Legend, PlayButtons, clamp, fmt, sci, useLatest, useRedraw, useRunning } from '../shared/kit';
import { Stage3, makeArrow3, type Scene3 } from '../shared/Stage3';

/** One rim, any surface: pull a soap film from the wire into the gap of a capacitor and count what crosses it. */

/** One unit of the scene is 2 cm. The wire runs along x, and the rim of the film stands at x = 0. */
const U = 0.02;
const CAP: Capacitor = { near: 0.03, far: 0.055, plate: 0.05 };
const AMPS = 2;
const SECTORS = 48;
const BANDS = 26;
const MOST = 0.085;

export function DisplacementCurrentDemo() {
  const [bulge, setBulge] = useState(0.042);
  const [rim, setRim] = useState(0.065);
  const [running, setRunning] = useRunning();
  const [, redraw] = useRedraw();
  const stage = useRef<Scene3 | null>(null);
  const wt = useRef(0.5);
  const live = useLatest({ bulge, rim });

  const make = useCallback(
    (s: Scene3) => {
      const copper = new THREE.MeshStandardMaterial({ color: '#c98a4b', metalness: 0.5, roughness: 0.4 });
      const along = (geo: THREE.BufferGeometry, m: THREE.Material, x: number) => {
        const q = new THREE.Mesh(geo, m);
        q.rotation.z = -Math.PI / 2;
        q.position.x = x;
        s.scene.add(q);
        return q;
      };
      const [near, far, plate] = [CAP.near / U, CAP.far / U, CAP.plate / U];
      const end = 6.5;
      along(new THREE.CylinderGeometry(0.05, 0.05, near + end, 12), copper, (near - end) / 2);
      along(new THREE.CylinderGeometry(0.05, 0.05, end + near + far - far, 12), copper, far + (end + near) / 2);
      const glass = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.4, roughness: 0.35, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
      along(new THREE.CylinderGeometry(plate, plate, 0.06, 64), glass, near);
      along(new THREE.CylinderGeometry(plate, plate, 0.06, 64), glass, far);
      const grid = new THREE.BufferGeometry();
      const spots = new THREE.BufferAttribute(new Float32Array(3 * (BANDS + 1) * (SECTORS + 1)), 3);
      grid.setAttribute('position', spots);
      const idx: number[] = [];
      for (let b = 0; b < BANDS; b++)
        for (let a = 0; a < SECTORS; a++) {
          const k = b * (SECTORS + 1) + a;
          idx.push(k, k + 1, k + SECTORS + 1, k + 1, k + SECTORS + 2, k + SECTORS + 1);
        }
      grid.setIndex(idx);
      const film = new THREE.Mesh(grid, new THREE.MeshStandardMaterial({ color: '#c4b5fd', emissive: '#7c3aed', emissiveIntensity: 0.25, transparent: true, opacity: 0.38, side: THREE.DoubleSide, roughness: 0.2, depthWrite: false }));
      film.frustumCulled = false;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 10, 96), new THREE.MeshBasicMaterial({ color: INK.B }));
      ring.rotation.y = Math.PI / 2;
      s.scene.add(film, ring);
      const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshBasicMaterial({ color: INK.current }), 40);
      beads.frustumCulled = false;
      s.scene.add(beads);
      const E: { a: ReturnType<typeof makeArrow3>; y: number; z: number }[] = [];
      for (const [r, n] of [[0, 1], [0.95, 6], [1.9, 11]] as const)
        for (let k = 0; k < n; k++) {
          const a = makeArrow3(INK.E, 0.03);
          E.push({ a, y: r * Math.cos((2 * Math.PI * k) / n), z: r * Math.sin((2 * Math.PI * k) / n) });
          s.scene.add(a.group);
        }
      const curl = Array.from({ length: 8 }, () => {
        const a = makeArrow3(INK.B, 0.035);
        s.scene.add(a.group);
        return a;
      });
      const m = new THREE.Matrix4();
      let shift = 0;
      let last = 0;
      return (dt: number) => {
        wt.current = (wt.current + 1.5 * dt) % (2 * Math.PI);
        const I = Math.cos(wt.current);
        // The charge on the plates, and with it the field, is what the current has brought so far.
        const Q = Math.sin(wt.current);
        shift += dt * I * 1.4;
        const f = { rim: live.current.rim, bulge: live.current.bulge };
        for (let b = 0; b <= BANDS; b++) {
          // Bands crowd towards the rim, where the film turns over.
          const r = f.rim * (1 - (1 - b / BANDS) ** 2.2);
          const x = filmDepth(f, r) / U;
          for (let a = 0; a <= SECTORS; a++) {
            const t = (2 * Math.PI * a) / SECTORS;
            spots.setXYZ(b * (SECTORS + 1) + a, x, (r / U) * Math.cos(t), (r / U) * Math.sin(t));
          }
        }
        spots.needsUpdate = true;
        grid.computeVertexNormals();
        ring.scale.set(f.rim / U, f.rim / U, 1);
        for (let k = 0; k < 40; k++) {
          const lane = k < 24;
          const [from, to] = lane ? [-end, near] : [far, end + near + far];
          const l = to - from;
          const gap = l / (lane ? 24 : 16);
          const x = from + ((((lane ? k : k - 24) * gap + shift) % l) + l) % l;
          beads.setMatrixAt(k, m.makeTranslation(x, 0, 0));
        }
        beads.instanceMatrix.needsUpdate = true;
        E.forEach(({ a, y, z }) => {
          const l = Math.abs(Q) * (far - near) * 0.9;
          const mid = (near + far) / 2;
          a.set([mid - (Math.sign(Q) * l) / 2, y, z], [Math.sign(Q) * l, 0, 0]);
        });
        curl.forEach((a, k) => {
          const t = (2 * Math.PI * k) / 8;
          const r = f.rim / U;
          const l = 0.9 * I;
          a.set([0, r * Math.cos(t), r * Math.sin(t)], [0, -Math.sin(t) * l, Math.cos(t) * l]);
        });
        const now = performance.now();
        if (dt > 0 && now - last > 60) {
          last = now;
          redraw();
        }
      };
    },
    [live, redraw],
  );
  const I = AMPS * Math.cos(wt.current);
  const part = crossing(CAP, { rim, bulge });
  const clean = (v: number) => (Math.abs(v) < 0.002 ? 0 : v);
  const [metal, field] = [clean(part.conduction), clean(part.displacement)];
  const B = gapField(I, rim, 0);
  const tip = stage.current?.project([bulge / U, 0, 0]) ?? [-100, -100];
  const inGap = bulge > CAP.near && bulge < CAP.far;
  return (
    <DemoFrame>
      <Stage3 make={make} running={running} redraw={`${bulge}|${rim}`} view={{ turn: 0.5, tilt: 0.3 }} distance={13} target={[1.7, 0, 0] as V3} label="A capacitor with a soap film stretched from a ring round its wire. Drag the background to turn it." className="h-[350px] sm:h-[460px]" stage={stage} onView={redraw}>
        <Grips
          grips={[{ x: tip[0], y: tip[1], name: 'Pull the film', value: `${fmt(bulge * 100, 1)} centimetres`, colour: '#ddd6fe', size: 52 }]}
          step={8}
          onMove={(_, x) => {
            const s = stage.current;
            if (!s) return;
            const [a, b] = [s.project([0, 0, 0])[0], s.project([4, 0, 0])[0]];
            if (Math.abs(b - a) > 8) setBulge(clamp(((x - a) / (b - a)) * 4 * U, 0, MOST));
          }}
        />
      </Stage3>
      <DemoControls>
        <div>
          <div className="mb-1 text-xs text-muted-foreground">What crosses the film, as parts of the current in the wire</div>
          <div className="relative flex h-7 overflow-hidden rounded-md bg-white/5 text-[11px] font-semibold" style={{ color: INK.background }}>
            <span className="flex items-center justify-center overflow-hidden whitespace-nowrap" style={{ width: `${100 * metal}%`, background: INK.current }}>{metal > 0.18 ? `current ${fmt(100 * metal, 0)}%` : ''}</span>
            <span className="flex items-center justify-center overflow-hidden whitespace-nowrap" style={{ width: `${100 * field}%`, background: INK.E }}>{field > 0.18 ? `changing field ${fmt(100 * field, 0)}%` : ''}</span>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="How far the film is pulled" value={bulge} displayValue={`${fmt(bulge * 100, 1)} cm`} min={0} max={MOST} step={0.001} onValueChange={setBulge} />
          <LabeledSlider label="Radius of its rim" value={rim} displayValue={`${fmt(rim * 100, 1)} cm`} min={0.02} max={0.08} step={0.001} onValueChange={setRim} />
        </div>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(I, 2)} A`} label="current in the wire now" />
          <DemoStat value={`${fmt(I * metal, 2)} A`} label="of current through the film" />
          <DemoStat value={`${fmt(I * field, 2)} A`} label={<>of ε<sub>0</sub> × changing electric flux</>} />
          <DemoStat value={`${sci(Math.abs(B) * 1e6)} µT`} label="magnetic field at the rim, which only the sum explains" />
        </div>
        <DemoCallout>
          {metal > 0.995 ? (
            <>The film is pierced by {bulge > CAP.far ? 'the wire on the far side' : 'the wire'}, and all of the current goes through it. Now pull its middle into the gap.</>
          ) : metal < 0.005 && inGap ? (
            <>No charge crosses the film anywhere, yet the magnetic field round its rim is just what it was. The electric field in the gap is growing or shrinking, and that counts as {fmt(Math.abs(I), 2)} A.</>
          ) : (
            <>The film cuts through a plate. Some current still runs outwards in the metal past the cut, and the changing field makes up the rest. The two parts always add to the whole.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.current} dot>current in the wire</Key>
          <Key colour={INK.E}>electric field between the plates</Key>
          <Key colour={INK.B}>rim of the film, with the magnetic field along it</Key>
          <Key colour="#c4b5fd">the film</Key>
        </Legend>
        <DemoNote>The plates are 10 cm across and 2.5 cm apart, fed with a slowly alternating current of {AMPS} A. The field between them is taken as even, with nothing outside, as it would be for plates much closer together. In that case the charging current thins out evenly towards the edge of each plate.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
