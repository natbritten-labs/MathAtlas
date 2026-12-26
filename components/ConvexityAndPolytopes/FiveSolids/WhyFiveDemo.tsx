'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { fan, platonic, type PlatonicName } from '@/lib/polytopes/solids';
import { multiply, norm, sub, turnAbout } from '@/lib/polytopes/vec';
import { Callout, fmt, INK, LabeledSlider, sideColour, useGlide } from '../shared/kit';
import { Scene3, type Shape3 } from '../shared/Scene3';
import { solid } from '../shared/solid';

const MADE: Record<string, PlatonicName> = { '3,3': 'tetrahedron', '3,4': 'octahedron', '3,5': 'icosahedron', '4,3': 'cube', '5,3': 'dodecahedron' };
const FACES: Record<PlatonicName, number> = { tetrahedron: 4, cube: 6, octahedron: 8, dodecahedron: 12, icosahedron: 20 };
const MANY: Record<number, string> = { 3: 'triangles', 4: 'squares', 5: 'pentagons', 6: 'hexagons', 7: 'heptagons', 8: 'octagons' };
/** The point where they meet is on top, so that a cap looks like a roof. */
const up = ([x, y, z]: readonly number[]) => [x, z, y];
const FROM_ABOVE = multiply(turnAbout([1, 0, 0], 0.8), turnAbout([0, 1, 0], -0.4));
const SIZE = (p: number) => (p > 5 ? 0.62 : p === 5 ? 0.78 : 1);
/** From one corner of a polygon to the farthest. */
const across = (p: number) => (SIZE(p) * Math.sin((Math.floor(p / 2) * Math.PI) / p)) / Math.sin(Math.PI / p);
/** Regular polygons round one point: do they leave room to fold up? */
export function WhyFiveDemo() {
  const [p, setP] = useState(3);
  const [q, setQ] = useState(5);
  const [whole, setWhole] = useState(false);
  const fold = useGlide(0.55, 1.4);
  const angle = Math.PI - (2 * Math.PI) / p;
  const left = 360 - (q * 180 * (p - 2)) / p;
  const name = left > 0 ? MADE[`${p},${q}`] : undefined;
  const t = left > 0 ? fold.now : 0;
  const shape = useMemo<Shape3>(() => {
    if (whole && name) {
      const m = platonic(name);
      const size = 1.3 / norm(m.points[0]);
      return solid({ faces: m.faces, points: m.points.map((v) => v.map((x) => x * size)) }, { colour: (k) => (m.faces[k].includes(0) ? sideColour(p) : '#64748b'), corners: (i) => (i === 0 ? INK.answer : '#e2e8f0'), ball: 0.045 });
    }
    const rays = fan(angle, q, t) ?? Array.from({ length: q + 1 }, (_, i) => [Math.cos(i * angle), Math.sin(i * angle), 0]);
    // The polygon's corners as mixtures of its two sides at the middle point.
    const size = SIZE(p);
    const flat: number[][] = [[0, 0]];
    let [x, y, heading] = [0, 0, 0];
    for (let i = 0; i < p - 1; i++) {
      x += Math.cos(heading) * size;
      y += Math.sin(heading) * size;
      flat.push([x, y]);
      heading += (2 * Math.PI) / p;
    }
    const mixes = flat.map(([a, b]) => [a - (b * Math.cos(angle)) / Math.sin(angle), b / Math.sin(angle)]);
    const out: Shape3 = { faces: [], rods: [], balls: [{ at: [0, 0, 0], colour: INK.answer, r: 0.05 }] };
    for (let i = 0; i < q; i++) {
      const bad = left < 0 && (i + 1) * angle > 2 * Math.PI + 1e-9;
      const loop = mixes.map(([a, b]) => up([0, 1, 2].map((k) => a * rays[i][k] + b * rays[i + 1][k] + (k === 2 && bad ? 0.012 : 0))));
      out.faces!.push({ loop, colour: bad ? INK.wrong : sideColour(p), alpha: left < 0 ? 0.75 : 1 });
      loop.forEach((v, j) => out.rods!.push({ from: v, to: loop[(j + 1) % p], colour: '#0f172a', r: 0.014 }));
    }
    // Bring the middle of the cap to the middle of the picture.
    const c = [0, -0.35 * t, 0];
    return { faces: out.faces!.map((f) => ({ ...f, loop: f.loop.map((v) => sub(v, c)) })), rods: out.rods!.map((r) => ({ ...r, from: sub(r.from, c), to: sub(r.to, c) })), balls: out.balls!.map((b) => ({ ...b, at: sub(b.at, c) })) };
  }, [p, q, t, whole, name, angle, left]);
  const set = (a: number, b: number) => {
    setP(a);
    setQ(b);
    setWhole(false);
  };
  return (
    <DemoFrame>
      <Scene3 label={`${q} ${MANY[p]} round one point`} height={(w) => Math.min(460, Math.max(320, w * 0.62))} reach={whole ? 1.45 : 1.08 * across(p)} shape={shape} start={FROM_ABOVE} />
      <DemoControls>
        <LabeledSlider label="Sides of each polygon" value={p} min={3} max={8} displayValue={MANY[p]} onValueChange={(v) => set(v, q)} />
        <LabeledSlider label="How many round the yellow point" value={q} min={3} max={6} onValueChange={(v) => set(p, v)} />
        <LabeledSlider label="Fold up" value={t} min={0} max={1} step={0.01} displayValue={`${Math.round(t * 100)}%`} disabled={left <= 0 || whole} onValueChange={fold.set} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={left <= 0 || whole} onClick={() => fold.go(fold.now > 0.5 ? 0 : 1)}>{t > 0.5 ? 'Lay it flat' : 'Close the gap'}</ActionButton>
          <ToggleButton pressed={whole && !!name} disabled={!name} onPressedChange={setWhole} aria-label="Go on until it closes">Go on until it closes</ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt((angle * 180) / Math.PI, p === 7 ? 1 : 0)}°`} label="at each corner of the polygon" />
          <DemoStat value={`${fmt((q * angle * 180) / Math.PI, p === 7 ? 1 : 0)}°`} label={`for ${q} of them`} />
          <DemoStat value={left < -1e-9 ? `${fmt(-left, p === 7 ? 1 : 0)}° too much` : `${fmt(left, 0)}°`} label="left of 360°" alarming={left < -1e-9} />
        </div>
        <Callout>
          {left < -1e-9
            ? `${q} ${MANY[p]} do not even fit flat. The orange ones lie on top of others.`
            : Math.abs(left) < 1e-9
              ? `${q} ${MANY[p]} fill the full turn exactly. There is nothing to fold, and they go on for ever as a tiled floor.`
              : whole
                ? `Go on in the same way at every corner, and it closes by itself after ${FACES[name!]} faces: the ${name}.`
                : `${q} ${MANY[p]} leave a gap of ${fmt(left, 0)}°. Close it, and they rise into a cap. Do the same at every corner, and you get the ${name}.`}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
