'use client';

import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import { Scene3D } from '@/components/ComplexAnalysis/shared/Scene3D';
import { Board, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup, Stat, Verdict } from '../shared/Kit';
import { INK } from '../shared/palette';

const RATIOS = [
  { id: '3/2', label: '3/2', v: 3 / 2, p: 3, q: 2 },
  { id: '5/3', label: '5/3', v: 5 / 3, p: 5, q: 3 },
  { id: '22/7', label: '22/7', v: 22 / 7, p: 22, q: 7 },
  { id: 'root', label: '√2', v: Math.SQRT2 },
  { id: 'golden', label: 'golden ratio', v: (1 + Math.sqrt(5)) / 2 },
  { id: 'pi', label: 'π', v: Math.PI },
] as const;
const [BIG, SMALL, CELLS] = [1.35, 0.62, 36];
const TAU = 2 * Math.PI;
const place = (u: number, v: number) => new THREE.Vector3((BIG + SMALL * Math.cos(v)) * Math.cos(u), (BIG + SMALL * Math.cos(v)) * Math.sin(u), SMALL * Math.sin(v));

/** Two exponentials with imaginary rates are two dials. Together they draw a path on a torus. */
export function WindTheTorus() {
  const [id, setId] = useState<(typeof RATIOS)[number]['id']>('root');
  const [turns, setTurns] = useState(16);
  const r = RATIOS.find((x) => x.id === id)!;
  const fraction = 'q' in r ? r : null;
  const closes = fraction?.q ?? null;
  const drawn = closes ? Math.min(closes, turns) : turns;
  const share = useMemo(() => {
    const seen = new Set<number>();
    const n = Math.ceil(drawn * CELLS * Math.max(1, r.v) * 6);
    for (let k = 0; k <= n; k++) {
      const u = (drawn * k) / n;
      seen.add(Math.floor((u % 1) * CELLS) * CELLS + Math.floor(((r.v * u) % 1) * CELLS));
    }
    return seen.size / CELLS ** 2;
  }, [drawn, r]);
  return (
    <DemoFrame>
      <Board>
        <Scene3D
          contentKey={`${id}|${drawn}`}
          distance={6}
          height={370}
          label={`A path winding round a torus with ratio ${r.label}. ${closes ? 'It closes up.' : 'It never closes.'}`}
          build={() => {
            const g = new THREE.Group();
            g.add(new THREE.Mesh(new THREE.TorusGeometry(BIG, SMALL * 0.985, 40, 120), new THREE.MeshStandardMaterial({ color: '#312e5c', roughness: 0.7 })));
            const n = Math.min(9000, Math.ceil(drawn * Math.max(1, r.v) * 90));
            const at = (k: number) => place((TAU * drawn * k) / n, (TAU * r.v * drawn * k) / n);
            const curve = new THREE.CatmullRomCurve3(Array.from({ length: Math.ceil(n / 3) + 1 }, (_, k) => at(Math.min(n, 3 * k))));
            // Straight pieces between close points: cheap, and smooth to the eye.
            const tube = new THREE.BufferGeometry();
            const [positions, index]: [number[], number[]] = [[], []];
            const radius = drawn > 40 ? 0.012 : 0.02;
            const points = curve.points;
            points.forEach((p, k) => {
              const dir = points[Math.min(points.length - 1, k + 1)].clone().sub(points[Math.max(0, k - 1)]).normalize();
              const u = (TAU * drawn * Math.min(n, 3 * k)) / n;
              const out = p.clone().sub(new THREE.Vector3(BIG * Math.cos(u), BIG * Math.sin(u), 0)).normalize();
              const side = dir.clone().cross(out).normalize();
              for (let j = 0; j < 5; j++) {
                const a = (TAU * j) / 5;
                const w = p.clone().addScaledVector(out, radius * Math.cos(a)).addScaledVector(side, radius * Math.sin(a));
                positions.push(w.x, w.y, w.z);
                if (k) {
                  const [b0, b1, c0, c1] = [5 * (k - 1) + j, 5 * (k - 1) + ((j + 1) % 5), 5 * k + j, 5 * k + ((j + 1) % 5)];
                  index.push(b0, c0, b1, b1, c0, c1);
                }
              }
            });
            tube.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            tube.setIndex(index);
            g.add(new THREE.Mesh(tube, new THREE.MeshBasicMaterial({ color: closes ? INK.good : INK.path, side: THREE.DoubleSide })));
            const ball = (p: THREE.Vector3, colour: string) => {
              const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 18, 14), new THREE.MeshBasicMaterial({ color: colour }));
              m.position.copy(p);
              g.add(m);
            };
            ball(place(0, 0), INK.input);
            if (!closes || drawn < closes) ball(at(n), INK.other);
            return g;
          }}
        />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Speed of the second dial compared with the first" value={id} onValueChange={setId} options={RATIOS.map((x) => ({ value: x.id, label: x.label }))} />
        <LabeledSlider label="Turns of the first dial" value={turns} min={1} max={80} step={1} onValueChange={setTurns} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={`${Math.round(100 * share)}%`} label={`of a net of ${CELLS} × ${CELLS} patches visited`} />
          <Stat value={fraction ? <>v<sup>{fraction.q}</sup> = u<sup>{fraction.p}</sup></> : 'none'} label="algebraic link between the dials u and v" />
        </div>
        <DemoCallout>
          {closes ? (
            drawn < closes ? <><Verdict good={null}>On its way back.</Verdict> After {closes} turns of the first dial the path will close.</> : <><Verdict good>The path has closed.</Verdict> From here on it repeats itself. The ratio is a fraction, so the two exponentials satisfy an equation, and the path stays on that algebraic curve.</>
          ) : (
            <><Verdict good={null}>It never closes.</Verdict> The ratio {r.label} is irrational, so the path comes as near as you like to every point of the torus. No algebraic curve can hold it.</>
          )}
        </DemoCallout>
        <DemoNote>The dials are u = e<sup>2πit</sup> and v = e<sup>2πist</sup>, where s is the chosen ratio. The violet ball marks the start and the pink one the end.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
