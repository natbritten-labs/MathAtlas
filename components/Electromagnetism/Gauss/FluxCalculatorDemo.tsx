'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { EPS0, K_E } from '@/lib/electromagnetism/constants';
import { icosphere, meshFlux, solidAngle } from '@/lib/electromagnetism/flux';
import { add, dot, norm, scale, sub, type V3 } from '@/lib/electromagnetism/vec';
import { Balls, DemoCallout, Grips, INK, Key, Legend, clamp, fmt, useLatest, useRedraw } from '../shared/kit';
import { Stage3, type Scene3 } from '../shared/Stage3';

/** A closed surface that can be pulled into any shape, with the flux through it added up triangle by triangle. */

const SPHERE = icosphere(5);
const N = SPHERE.vertices.length / 3;
/** The first vertices are those of a coarser sphere: evenly spread places for the hairs. */
const HAIRS = 162;
const nC = 1e-9;
const SHARP = 5;

type Shape = 'ball' | 'potato' | 'waist' | 'spikes' | 'own';
const unit = (a: V3): V3 => scale(a, 1 / Math.max(1e-9, norm(a)));
const DIRECTIONS: V3[] = [[1, -0.35, 0.25], [-0.7, -0.7, 0.35], [0.1, -0.3, 1], [-0.2, 0.9, -0.2], [0.3, -0.5, -0.9]].map((d) => unit(d as V3));
const RADII: Record<Exclude<Shape, 'own'>, number[]> = { ball: [1, 1, 1, 1, 1], potato: [1.35, 0.95, 0.8, 1.2, 0.75], waist: [1.5, 1.45, 0.45, 1.2, 0.45], spikes: [1.9, 1.7, 1.8, 0.7, 0.6] };
const START = [{ p: [0.35, -0.1, 0.15] as V3, q: 2 }, { p: [-1.7, 0.1, 0.3] as V3, q: 3 }];

/** Radius in every direction so that the surface passes through each pulled point. */
function shape(pulls: readonly V3[]): Float32Array {
  const d = pulls.map(unit);
  const n = d.length;
  const kernel = (a: V3, b: V3) => Math.exp(SHARP * (dot(a, b) - 1));
  const m = d.map((a, i) => [...d.map((b, j) => kernel(a, b) + (i === j ? 1e-3 : 0)), norm(pulls[i]) - 1]);
  for (let c = 0; c < n; c++) {
    let best = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[best][c])) best = r;
    [m[c], m[best]] = [m[best], m[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = m[r][c] / m[c][c];
      for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k];
    }
  }
  const w = m.map((r, i) => r[n] / r[i]);
  const out = new Float32Array(3 * N);
  for (let i = 0; i < N; i++) {
    const u: V3 = [SPHERE.vertices[3 * i], SPHERE.vertices[3 * i + 1], SPHERE.vertices[3 * i + 2]];
    let r = 1;
    for (let k = 0; k < n; k++) r += w[k] * kernel(u, d[k]);
    r = clamp(r, 0.2, 2.6);
    out[3 * i] = u[0] * r;
    out[3 * i + 1] = u[1] * r;
    out[3 * i + 2] = u[2] * r;
  }
  return out;
}

export function FluxCalculatorDemo() {
  const [preset, setPreset] = useState<Shape>('potato');
  const [pulls, setPulls] = useState<V3[]>(DIRECTIONS.map((d, i) => scale(d, RADII.potato[i])));
  const [charges, setCharges] = useState(START);
  const [chosen, setChosen] = useState(0);
  const stage = useRef<Scene3 | null>(null);
  const [, redraw] = useRedraw();

  const vertices = useMemo(() => shape(pulls), [pulls]);
  const sum = useMemo(() => {
    const En = new Float32Array(SPHERE.triangles.length / 3);
    const flux = meshFlux({ vertices, triangles: SPHERE.triangles }, charges.map((c) => ({ p: c.p, q: c.q * nC })), En);
    const at = (i: number): V3 => [vertices[3 * i], vertices[3 * i + 1], vertices[3 * i + 2]];
    const inside = charges.map((c) => {
      let o = 0;
      for (let k = 0; k < SPHERE.triangles.length; k += 3) o += solidAngle(at(SPHERE.triangles[k]), at(SPHERE.triangles[k + 1]), at(SPHERE.triangles[k + 2]), c.p);
      return Math.abs(o) > 2 * Math.PI;
    });
    return { ...flux, En, inside };
  }, [vertices, charges]);
  const live = useLatest({ vertices, charges, En: sum.En });

  const make = useCallback(
    (s: Scene3) => {
      const T = SPHERE.triangles.length;
      const g = new THREE.BufferGeometry();
      const pos = new THREE.BufferAttribute(new Float32Array(3 * T), 3);
      const col = new THREE.BufferAttribute(new Float32Array(3 * T), 3);
      g.setAttribute('position', pos);
      g.setAttribute('color', col);
      const back = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, side: THREE.BackSide, depthWrite: false }));
      const front = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.52, side: THREE.FrontSide, depthWrite: false }));
      front.renderOrder = 1;
      back.frustumCulled = front.frustumCulled = false;
      const hair = new THREE.BufferGeometry();
      const hp = new THREE.BufferAttribute(new Float32Array(6 * HAIRS), 3);
      hair.setAttribute('position', hp);
      const hairs = new THREE.LineSegments(hair, new THREE.LineBasicMaterial({ color: INK.E, transparent: true, opacity: 0.85 }));
      hairs.frustumCulled = false;
      hairs.renderOrder = 2;
      s.scene.add(back, front, hairs);
      let last: Float32Array | null = null;
      return () => {
        const { vertices: v, charges: q, En } = live.current;
        if (last === En) return;
        last = En;
        const t = SPHERE.triangles;
        for (let i = 0; i < T; i++) {
          pos.setXYZ(i, v[3 * t[i]], v[3 * t[i] + 1], v[3 * t[i] + 2]);
          // En is in nC-sized volts for lengths of one unit; a root keeps weak places visible.
          const e = En[Math.floor(i / 3)];
          const a = Math.min(1, Math.sqrt(Math.abs(e) / 25));
          if (e > 0) col.setXYZ(i, 0.12 + 0.88 * a, 0.12 + 0.12 * a, 0.2 + 0.12 * a);
          else col.setXYZ(i, 0.12 - 0.1 * a, 0.12 + 0.4 * a, 0.2 + 0.8 * a);
        }
        pos.needsUpdate = col.needsUpdate = true;
        g.computeVertexNormals();
        for (let i = 0; i < HAIRS; i++) {
          const p: V3 = [v[3 * i], v[3 * i + 1], v[3 * i + 2]];
          let e: V3 = [0, 0, 0];
          for (const c of q) {
            const d = sub(p, c.p);
            e = add(e, scale(d, (K_E * c.q * nC) / Math.max(1e-3, norm(d) ** 3)));
          }
          const m = norm(e);
          const l = m > 0 ? Math.min(0.55, 0.12 * Math.sqrt(m)) / m : 0;
          hp.setXYZ(2 * i, ...p);
          hp.setXYZ(2 * i + 1, ...add(p, scale(e, l)));
        }
        hp.needsUpdate = true;
      };
    },
    [live],
  );

  const at = (p: V3): [number, number] => stage.current?.project(p) ?? [-100, -100];
  const total = sum.total;
  const held = charges.reduce((a, c, i) => a + (sum.inside[i] ? c.q : 0), 0);
  const count = sum.inside.filter(Boolean).length;
  const own = () => setPreset('own');

  return (
    <DemoFrame>
      <Stage3 make={make} running={false} redraw={`${total}|${charges.map((c) => c.p.join()).join('|')}|${pulls.map((p) => p.join()).join('|')}`} view={{ turn: 0.35, tilt: 0.3 }} distance={5.9} label="A closed surface round some charges. Drag to turn it." className="h-[420px] sm:h-[520px]" stage={stage} onView={redraw}>
        <Balls balls={charges.map((c) => ({ x: at(c.p)[0], y: at(c.p)[1], q: c.q, size: 18 + 4 * Math.sqrt(Math.abs(c.q)) }))} />
        <Grips
          grips={[
            ...pulls.map((p, i) => ({ x: at(p)[0], y: at(p)[1], name: `Pull the surface at point ${i + 1}`, value: `${fmt(norm(p) * 10, 0)} centimetres from the centre`, colour: INK.power, size: 40 })),
            ...charges.map((c, i) => ({ x: at(c.p)[0], y: at(c.p)[1], name: `Charge ${i + 1}, ${fmt(c.q, 1)} nanocoulombs`, value: sum.inside[i] ? 'inside the surface' : 'outside the surface', ring: false, size: 44 })),
          ]}
          onSelect={(i) => i >= pulls.length && setChosen(i - pulls.length)}
          onMove={(i, x, y) => {
            const s = stage.current;
            if (!s) return;
            const from = i < pulls.length ? pulls[i] : charges[i - pulls.length].p;
            const to = s.pick(x, y, from);
            if (!to) return;
            const l = norm(to);
            if (i < pulls.length) {
              own();
              setPulls(pulls.map((p, k) => (k === i ? scale(unit(to), clamp(l, 0.35, 2.2)) : p)));
            } else setCharges(charges.map((c, k) => (k === i - pulls.length ? { ...c, p: scale(to, Math.min(1, 2.5 / Math.max(l, 1e-9))) } : c)));
          }}
        />
      </Stage3>
      <DemoControls>
        <OptionGroup
          aria-label="Shape of the surface"
          options={[
            { value: 'ball', label: 'Ball' },
            { value: 'potato', label: 'Potato' },
            { value: 'waist', label: 'Waisted' },
            { value: 'spikes', label: 'Horns' },
            { value: 'own', label: 'Your own', disabled: preset !== 'own' },
          ]}
          value={preset}
          onValueChange={(v) => {
            setPreset(v);
            if (v !== 'own') setPulls(DIRECTIONS.map((d, i) => scale(d, RADII[v][i])));
          }}
        />
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-[220px] flex-1" label="Selected charge" value={charges[chosen].q} displayValue={`${fmt(charges[chosen].q, 1)} nC`} min={-4} max={4} step={0.5} onValueChange={(q) => setCharges(charges.map((c, i) => (i === chosen ? { ...c, q } : c)))} />
          <ActionButton
            disabled={charges.length >= 5}
            onClick={() => {
              setCharges([...charges, { p: [0.2 * charges.length - 0.5, -0.2, -0.3 + 0.2 * charges.length], q: 1 }]);
              setChosen(charges.length);
            }}
          >
            Add a charge
          </ActionButton>
          <ActionButton
            disabled={charges.length < 2}
            onClick={() => {
              setCharges(charges.filter((_, i) => i !== chosen));
              setChosen(0);
            }}
          >
            Remove
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`+${fmt(sum.outward, 1)}`} label="flux out, V·m" />
          <DemoStat value={sum.inward > -0.05 ? '0' : fmt(sum.inward, 1)} label="flux in, V·m" />
          <DemoStat value={fmt(total, 1)} label="flux out minus flux in, V·m" />
          <DemoStat value={`${fmt((EPS0 * total) / nC, 2)} nC`} label={<>ε<sub>0</sub> × net flux</>} />
        </div>
        <DemoCallout>
          {count === 0 ? (
            <>Nothing is inside, so every line that goes in comes out again. {sum.outward < 0.05 ? 'With no charge about there is no flux at all.' : `${fmt(sum.outward, 1)} V·m leaves and the same amount enters.`}</>
          ) : (
            <>
              {count === 1 ? <>One charge is inside, of {fmt(held, 1)} nC,</> : <>{count} charges are inside, adding up to {fmt(held, 1)} nC,</>} and ε<sub>0</sub> times the net flux is {fmt((EPS0 * total) / nC, 2)} nC.{' '}
              {count < charges.length ? 'Whatever is outside changes where the flux goes through but not how much there is.' : 'Pull the surface about: the colours change and the total does not.'}
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.pos}>field pointing out through the surface</Key>
          <Key colour={INK.neg}>field pointing in</Key>
          <Key colour={INK.E}>the field at the surface</Key>
          <Key colour={INK.power} dot>drag to pull the surface</Key>
        </Legend>
        <DemoNote>The surface is made of {(SPHERE.triangles.length / 3).toLocaleString('en-US')} flat triangles, and the flux through each is computed exactly from the solid angle it fills as seen from each charge. The ball is 20 cm across. Hairs are longer where the field is stronger, though not in proportion.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
