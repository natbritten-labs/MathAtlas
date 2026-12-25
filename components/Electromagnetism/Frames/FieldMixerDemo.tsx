'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { boostEvent, boostFields, invariants, simplestFrame, trackIn, type Event4 } from '@/lib/electromagnetism/boost';
import { norm, scale, type V3 } from '@/lib/electromagnetism/vec';
import { DemoCallout, Grips, INK, Key, Legend, PlayButtons, clamp, fmt, useLatest, useRedraw, useRunning } from '../shared/kit';
import { Stage3, makeArrow3, makeThread, type Scene3 } from '../shared/Stage3';

/** The same fields, and the same flight of a charge, for an observer on the move. */

type Case = 'crossed' | 'strongE' | 'light' | 'onlyB' | 'onlyE' | 'slant';
const CASES: Record<Case, { name: string; E: V3; B: V3; v: V3 }> = {
  crossed: { name: 'Crossed, B larger', E: [0, 0.45, 0], B: [0, 0, 1], v: [0, 0, 0] },
  strongE: { name: 'Crossed, E larger', E: [0, 1, 0], B: [0, 0, 0.6], v: [0, 0, 0] },
  light: { name: 'Equal, as in light', E: [0, 1, 0], B: [0, 0, 1], v: [0, 0, 0] },
  onlyB: { name: 'Only magnetic', E: [0, 0, 0], B: [0, 0, 1], v: [0.55, 0, 0] },
  onlyE: { name: 'Only electric', E: [0, 0.6, 0], B: [0, 0, 0], v: [0.5, 0, 0] },
  slant: { name: 'At a slant', E: [0, 0.35, 0.25], B: [0, 0, 1], v: [0, 0, 0] },
};
const STEPS = 640;
const DIAL: V3 = [0, 0, -1.9];
const DIAL_R = 1.25;

export function FieldMixerDemo() {
  const [kind, setKind] = useState<Case>('crossed');
  const [beta, setBeta] = useState<V3>([0, 0, 0]);
  const [running, setRunning] = useRunning();
  const [, redraw] = useRedraw();
  const stage = useRef<Scene3 | null>(null);
  const c = CASES[kind];
  const seen = boostFields(c.E, c.B, beta);
  const lab = useMemo(() => {
    const { E, B, v } = CASES[kind];
    // Long enough for a few loops, or for a good run where there are none.
    const wild = norm(E) >= norm(B);
    return trackIn(E, B, v, STEPS, (wild ? 2.6 : (6 * Math.PI) / Math.sqrt(norm(B) ** 2 - norm(E) ** 2)) / STEPS);
  }, [kind]);
  const path = useMemo(() => lab.map((e) => boostEvent(e, beta)), [lab, beta]);
  const live = useLatest({ seen, path, beta, labFields: c });
  const make = useCallback(
    (s: Scene3) => {
      const e = makeArrow3(INK.E, 0.045);
      const b = makeArrow3(INK.B, 0.045);
      const e0 = makeThread(2, INK.E, 0.55, 2);
      const b0 = makeThread(2, INK.B, 0.55, 2);
      const v = makeArrow3(INK.measured, 0.035);
      const track = makeThread(STEPS + 1, INK.force, 1, 2.6);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), new THREE.MeshStandardMaterial({ color: INK.pos, emissive: INK.pos, emissiveIntensity: 0.4 }));
      const dial = new THREE.Mesh(new THREE.RingGeometry(DIAL_R - 0.02, DIAL_R + 0.02, 72), new THREE.MeshBasicMaterial({ color: '#64748b', side: THREE.DoubleSide }));
      const face = new THREE.Mesh(new THREE.CircleGeometry(DIAL_R, 72), new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false }));
      dial.position.set(...DIAL);
      face.position.set(...DIAL);
      s.scene.add(e.group, b.group, v.group, e0.line, b0.line, track.line, ball, dial, face);
      let clock = 0.6;
      const root: V3 = [-2.1, 0, 0.1];
      return (dt: number) => {
        const { seen: f, path: p, beta: q, labFields } = live.current;
        // Fit the whole flight into its half of the picture.
        const lo = [1, 2, 3].map((k) => Math.min(...p.map((z) => z[k])));
        const hi = [1, 2, 3].map((k) => Math.max(...p.map((z) => z[k])));
        const size = Math.max(0.5, ...hi.map((z, k) => z - lo[k]));
        const fit = 3.1 / size;
        const at = (z: Event4): V3 => [1.25 + fit * (z[1] - (lo[0] + hi[0]) / 2), fit * (z[2] - (lo[1] + hi[1]) / 2), 0.1 + fit * (z[3] - (lo[2] + hi[2]) / 2)];
        track.set(p.map(at));
        // The ball moves by the observer's own clock.
        const end = p[p.length - 1][0];
        clock = (clock + dt / 7) % 1;
        const t = p[0][0] + clock * (end - p[0][0]);
        let i = 0;
        while (i < p.length - 2 && p[i + 1][0] < t) i++;
        const u = clamp((t - p[i][0]) / Math.max(1e-9, p[i + 1][0] - p[i][0]), 0, 1);
        ball.position.set(...at(p[i].map((z, k) => z + u * (p[i + 1][k] - z)) as Event4));
        // Fields grow without limit near the speed of light, so long arrows are drawn shorter.
        const soft = (a: V3): V3 => scale(a, (1.5 * Math.tanh(0.75 * norm(a))) / Math.max(1e-9, norm(a)));
        e.set(root, soft(f.E));
        b.set(root, soft(f.cB));
        const tip = (a: V3): V3[] => (norm(a) > 0.01 ? [root, soft(a).map((z, k) => z + root[k]) as V3] : []);
        e0.set(tip(labFields.E));
        b0.set(tip(labFields.B));
        v.set(DIAL, scale(q, DIAL_R));
      };
    },
    [live],
  );
  const speed = norm(beta);
  const [dotEB, diff] = invariants(seen.E, seen.cB);
  const best = simplestFrame(c.E, c.B);
  const same = best && norm([best[0] - beta[0], best[1] - beta[1], best[2] - beta[2]]) < 0.02;
  const [e1, b1] = [norm(seen.E), norm(seen.cB)];
  const tip: V3 = [DIAL[0] + beta[0] * DIAL_R, DIAL[1] + beta[1] * DIAL_R, DIAL[2]];
  const at = stage.current?.project(tip) ?? [-100, -100];
  const zero = (x: number) => (Math.abs(x) < 5e-4 ? 0 : x);
  return (
    <DemoFrame>
      <Stage3 make={make} running={running} redraw={`${kind}|${beta}`} view={{ turn: 0.32, tilt: 0.52 }} distance={9.6} target={[0, 0, -0.55]} label="Electric and magnetic field arrows, and the path of a charge. Drag the background to turn it." className="h-[380px] sm:h-[490px]" stage={stage} onView={redraw}>
        <Grips
          grips={[{ x: at[0], y: at[1], name: 'Your velocity', value: `${fmt(beta[0], 2)}, ${fmt(beta[1], 2)} of the speed of light`, colour: INK.measured }]}
          step={8}
          onMove={(_, x, y) => {
            const p = stage.current?.pick(x, y, DIAL, [0, 0, 1]);
            if (!p) return;
            const v: V3 = [(p[0] - DIAL[0]) / DIAL_R, (p[1] - DIAL[1]) / DIAL_R, 0];
            const s = Math.min(1, 0.9 / Math.max(1e-9, norm(v)));
            setBeta(norm(v) < 0.03 ? [0, 0, 0] : scale(v, s));
          }}
        />
      </Stage3>
      <DemoControls>
        <OptionGroup aria-label="Fields in the laboratory" options={(Object.keys(CASES) as Case[]).map((k) => ({ value: k, label: CASES[k].name }))} value={kind} onValueChange={(k) => { setKind(k); setBeta([0, 0, 0]); }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setBeta([0, 0, 0])}>Stand in the laboratory</ActionButton>
          <ActionButton disabled={!best} onClick={() => best && setBeta(best)}>Go where one field vanishes</ActionButton>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(zero(e1), 2)} label="electric field you see, E" />
          <DemoStat value={fmt(zero(b1), 2)} label="magnetic field you see, cB" />
          <DemoStat value={fmt(zero(diff), 3)} label="E² − (cB)², the same for all" />
          <DemoStat value={fmt(zero(dotEB), 3)} label="E · cB, the same for all" />
        </div>
        <DemoCallout>
          {kind === 'light' ? (
            speed < 0.03 ? <>Equal fields at right angles are what a light wave has. Try to outrun it: drag your velocity along the wave, from the first end of the dial towards the flight of the charge.</> : <>Chase the wave and both fields weaken, run at it and both grow, but they stay equal and at right angles. For nobody is light at rest, and nobody sees it with one field missing.</>
          ) : same && speed > 0 ? (
            e1 < 0.01 ? <>For you there is no electric field at all, and the charge simply goes round in a circle. The looping drift across the laboratory was that circle, carried along.</> : <>For you the magnetic field is gone. The charge is driven along by an electric field alone.</>
          ) : kind === 'slant' ? (
            <>E and B are not at right angles here. Since E · B is the same for everyone, no observer can get rid of either of them.</>
          ) : speed < 0.03 ? (
            kind === 'onlyB' ? <>A magnetic field and nothing else, and a charge going in circles. Move, and watch an electric field appear.</> : kind === 'onlyE' ? <>An electric field and nothing else. Move across it, and watch a magnetic field appear.</> : kind === 'crossed' ? <>The charge starts from rest and drifts sideways in loops, across both fields. There is an observer for whom the electric field is zero. Drag your velocity until you find them.</> : <>The electric field is too strong for the magnetic one to turn the charge back. There is an observer for whom only the electric field is left.</>
          ) : (
            <>At {fmt(speed, 2)} of the speed of light you see E = {fmt(zero(e1), 2)} and cB = {fmt(zero(b1), 2)}. What the laboratory calls electric is partly magnetic for you, and the other way about.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.E}>electric field you see; thin line, in the laboratory</Key>
          <Key colour={INK.B}>magnetic field you see, times c; thin line, in the laboratory</Key>
          <Key colour={INK.measured}>your velocity; the rim of the dial is the speed of light</Key>
          <Key colour={INK.force}>flight of one positive charge, as you see it</Key>
        </Legend>
        <DemoNote>Fields are even throughout space and in scaled units. The flight is worked out once, exactly, with relativity, and then moved to your point of view. It is resized to fit the picture. Long arrows are drawn shorter than their true length.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
