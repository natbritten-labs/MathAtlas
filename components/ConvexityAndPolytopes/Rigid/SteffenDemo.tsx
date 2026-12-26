'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { steffen, STEFFEN_FACES, STEFFEN_NAMES, STEFFEN_RODS, steffenLimit, steffenMesh } from '@/lib/polytopes/rigid';
import { faceNormal, volume } from '@/lib/polytopes/solids';
import { cross, dist, dot, mean, mix, multiply, sub, turnAbout, unit } from '@/lib/polytopes/vec';
import { Callout, fmt, HUES, INK, Key, LabeledSlider, Legend, PlayButtons, useRunning, useSimLoop } from '../shared/kit';
import { Scene3, type Shape3 } from '../shared/Scene3';

const LIMIT = Math.floor(steffenLimit() * 100) / 100;
const FROM_BELOW = multiply(turnAbout([1, 0, 0], -0.75), turnAbout([0, 1, 0], 0.5));
const PIECES = STEFFEN_FACES.map((_, k) => (k < 2 ? INK.law : k < 8 ? INK.shape : INK.partner));
const START = STEFFEN_RODS.map(([a, b]) => dist(steffen(0)![a], steffen(0)![b]));
/** The angle inside the solid at a rod, between its two faces. */
function hinge(points: number[][], a: number, b: number): number {
  const [f, g] = STEFFEN_FACES.filter((t) => t.includes(a) && t.includes(b));
  const along = f[(f.indexOf(a) + 1) % 3] === b ? sub(points[b], points[a]) : sub(points[a], points[b]);
  const [n, m] = [faceNormal(points, f), faceNormal(points, g)];
  const bend = Math.atan2(dot(cross(n, m), unit(along)), dot(n, m));
  return ((Math.PI - bend) * 180) / Math.PI;
}
/** Steffen's solid: fourteen stiff triangles that bend at their edges. */
export function SteffenDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [angle, setAngle] = useState(0);
  const phase = useRef(0);
  const [running, setRunning] = useRunning();
  const [glass, setGlass] = useState(false);
  const [mark, setMark] = useState<'pieces' | 'angles'>('pieces');
  useSimLoop((dt) => {
    phase.current += dt * 1.1;
    setAngle(LIMIT * Math.sin(phase.current));
  }, running, box);
  const points = useMemo(() => steffen(angle)!, [angle]);
  const rest = useMemo(() => STEFFEN_RODS.map(([a, b]) => hinge(steffen(0)!, a, b)), []);
  const change = STEFFEN_RODS.map(([a, b], i) => hinge(points, a, b) - rest[i]);
  const shape = useMemo<Shape3>(() => {
    const c = mean(points);
    const p = points.map((v) => sub(v, c)).map(([x, y, z]) => [x, z, -y]);
    return {
      faces: STEFFEN_FACES.map((f, k) => ({ loop: f.map((i) => p[i]), colour: PIECES[k], alpha: glass ? 0.3 : 1 })),
      rods: STEFFEN_RODS.map(([a, b], i) => ({ from: p[a], to: p[b], colour: mark === 'angles' ? (Math.abs(change[i]) > 0.5 ? INK.answer : '#475569') : '#0f172a', r: mark === 'angles' ? 0.09 + Math.min(0.16, Math.abs(change[i]) * 0.008) : 0.09 })),
      labels: glass ? p.map((v, i) => ({ at: mix([0, 0, 0], v, 1.12), text: STEFFEN_NAMES[i], colour: HUES[2] })) : [],
    };
    // `change` follows from the points.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, glass, mark]);
  const worst = Math.max(...STEFFEN_RODS.map(([a, b], i) => Math.abs(dist(points[a], points[b]) - START[i])));
  const most = change.reduce((m, v) => (Math.abs(v) > Math.abs(m) ? v : m), 0);
  return (
    <DemoFrame>
      <div ref={box}>
        <Scene3 label="Steffen’s flexible solid" height={(w) => Math.min(500, Math.max(330, w * 0.64))} reach={9.8} shape={shape} start={FROM_BELOW} />
      </div>
      <DemoControls>
        <LabeledSlider label="Bend it" value={angle} min={-LIMIT} max={LIMIT} step={0.01} displayValue={`${fmt((angle * 180) / Math.PI, 1)}°`} onValueChange={(v) => { setRunning(false); setAngle(v); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ToggleButton pressed={glass} onPressedChange={setGlass} aria-label="Glass faces">Glass faces</ToggleButton>
        </PlayButtons>
        <OptionGroup aria-label="Colours" value={mark} onValueChange={setMark} options={[{ value: 'pieces', label: 'Show its parts' }, { value: 'angles', label: 'Show which edges bend' }]} />
        <Legend>
          <Key colour={INK.shape}>one crumpled cap</Key>
          <Key colour={INK.partner}>its mirror twin</Key>
          <Key colour={INK.law}>two plain triangles</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(volume(steffenMesh(points)), 4)} label="volume inside" />
          <DemoStat value={worst < 1e-9 ? 'none' : worst.toExponential(1)} label="change in any of the 21 edges" />
          <DemoStat value={`${fmt(most, 1)}°`} label="largest change of angle at an edge" />
        </div>
        <Callout>
          {Math.abs(angle) > LIMIT - 0.006
            ? 'This is as far as it goes. A little farther, and an edge of one cap would run into a face of the other.'
            : `Every triangle keeps its shape, and yet the whole thing moves. ${Math.abs(most) > 2 ? `One of the angles between faces has changed by ${fmt(Math.abs(most), 1)}°.` : 'Bend it one way or the other and look at the angles.'} The volume does not change in any digit shown. You could not use it as a bellows.`}
        </Callout>
        <DemoNote>Nine corners, 21 edges of lengths 5, 10, 11, 12 and 17, and 14 triangles, after an example that Klaus Steffen found in the late 1970s. Each frame is computed anew from the edge lengths. It bends by {fmt((LIMIT * 180) / Math.PI, 0)}° each way before it touches itself.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
