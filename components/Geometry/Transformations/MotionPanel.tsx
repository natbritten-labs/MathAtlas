'use client';

import React, { useState } from 'react';
import { type Affine, type Vec, DEG, add, apply, classifyIsometry, dist, polar, polygonCentroid, reflection, rotation, scale, sub, translation, unit, vec } from '@/lib/geometry/core';
import { composeReflections, glideReflection, mirrorsFor, reflectionChain, sameMap } from '@/lib/geometry/isometries';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type Board, type View, useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { F_SIDE, clampTo, drawF, fixedPoints, fmt, inset, keepsOrientation, kindName, mapAll, otherAt, placeF } from './shared';

/** Build a motion from sliders, and see the two or three mirrors that make it. */

const VIEW: View = { xMin: -6, xMax: 6, yMin: -4.2, yMax: 4.2 };
const SAFE = inset(VIEW);
const FIGURE = placeF(vec(-3.4, -1.4));
const FIGURE_CENTRE = polygonCentroid(FIGURE);

type Kind = 'translation' | 'rotation' | 'reflection' | 'glide';
const KINDS: { value: Kind; label: string }[] = [
  { value: 'translation', label: 'Translation' },
  { value: 'rotation', label: 'Rotation' },
  { value: 'reflection', label: 'Reflection' },
  { value: 'glide', label: 'Glide reflection' },
];

const MIRROR_COUNT: Record<Kind, number> = { translation: 2, rotation: 2, reflection: 1, glide: 3 };

interface Settings {
  kind: Kind;
  distance: number;
  direction: number;
  angle: number;
  mirror: number;
  slide: number;
}

/** The motion the sliders describe; P is the centre of a rotation, or a point on the mirror or glide axis. */
function motionOf(s: Settings, P: Vec): Affine {
  switch (s.kind) {
    case 'translation':
      return translation(polar(s.distance, s.direction * DEG));
    case 'rotation':
      return rotation(s.angle * DEG, P);
    case 'reflection':
      return reflection(P, add(P, polar(1, s.mirror * DEG)));
    case 'glide':
      return glideReflection(P, add(P, polar(1, s.mirror * DEG)), s.slide);
  }
}

export function MotionPanel() {
  const [s, setS] = useState<Settings>({ kind: 'rotation', distance: 3, direction: 20, angle: 90, mirror: 60, slide: 2 });
  const set = (patch: Partial<Settings>) => setS((old) => ({ ...old, ...patch }));

  const { ref, points, bind } = useBoard<'P'>({
    view: VIEW,
    initial: { P: vec(0.4, 0.2) },
    draggable: () => s.kind !== 'translation',
    constrain: (_id, p) => clampTo(p, SAFE),
    draw: (b, pts) => drawMotion(b, s, pts.P),
    deps: [s],
  });

  const target = motionOf(s, points.P);
  const iso = classifyIsometry(target);
  const mirrors = iso ? mirrorsFor(iso, FIGURE_CENTRE, 3) : [];
  const fromMirrors = composeReflections(mirrors);
  const isoMirrors = classifyIsometry(fromMirrors);
  const agree = sameMap(fromMirrors, target, 1e-7);
  const image = mapAll(target, FIGURE);
  const keeps = keepsOrientation(iso);
  const sideBefore = dist(FIGURE[F_SIDE[0]], FIGURE[F_SIDE[1]]);
  const sideAfter = dist(image[F_SIDE[0]], image[F_SIDE[1]]);
  const expected = MIRROR_COUNT[s.kind];

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[400px] w-full touch-none"
        aria-label={`A ${kindName(iso)} of the letter F, with the ${mirrors.length} mirror lines that make it. ${s.kind === 'translation' ? 'Use the sliders to set it.' : 'Drag the blue point, or focus the picture and use the arrow keys.'}`}
      />
      <DemoControls>
        <OptionGroup options={KINDS} value={s.kind} onValueChange={(kind) => set({ kind })} aria-label="Kind of motion" />
        <div className="grid gap-3 sm:grid-cols-2">
          {s.kind === 'translation' && (
            <>
              <LabeledSlider label="Distance" value={s.distance} displayValue={`${fmt(s.distance, 1)} units`} min={0} max={5} step={0.1} onValueChange={(distance) => set({ distance })} />
              <LabeledSlider label="Direction" value={s.direction} displayValue={`${s.direction}°`} min={0} max={359} step={1} onValueChange={(direction) => set({ direction })} />
            </>
          )}
          {s.kind === 'rotation' && (
            <LabeledSlider label="Angle of turn (anticlockwise)" value={s.angle} displayValue={`${fmt(s.angle, 0)}°`} min={-180} max={180} step={1} onValueChange={(angle) => set({ angle })} />
          )}
          {(s.kind === 'reflection' || s.kind === 'glide') && (
            <LabeledSlider label={s.kind === 'glide' ? 'Direction of the axis' : 'Direction of the mirror'} value={s.mirror} displayValue={`${s.mirror}°`} min={0} max={179} step={1} onValueChange={(mirror) => set({ mirror })} />
          )}
          {s.kind === 'glide' && (
            <LabeledSlider label="Slide along the axis" value={s.slide} displayValue={`${fmt(s.slide, 1)} units`} min={-3} max={3} step={0.1} onValueChange={(slide) => set({ slide })} />
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={mirrors.length} label={`mirrors needed${mirrors.length !== expected ? ` (${expected} in general)` : ''}`} tone="emerald" />
          <DemoStat value={kindName(isoMirrors)} label="what the mirrors make" />
          <DemoStat value={agree ? 'same map' : 'differs'} label="mirrors against the sliders" tone="teal" alarming={!agree} />
          <DemoStat value={keeps === null ? '—' : keeps ? 'keeps it' : 'flips it'} label="orientation" />
          <DemoStat value={`${fmt(sideBefore)} → ${fmt(sideAfter)}`} label="top arm of the F, units" />
        </div>
        <DemoCallout>
          <Recipe kind={s.kind} count={mirrors.length} />
          {' '}Fixed points: {fixedPoints(iso)}.
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>the F</Key>
          <Key colour={INK.exact} dashed>
            the motion from the sliders
          </Key>
          <Key colour={INK.other}>after the mirrors</Key>
          <Key colour="rgba(226, 232, 240, 0.85)">mirrors</Key>
        </Legend>
        <DemoNote>
          The teal dashed outline is the motion set by the sliders; the lime F is what you get by reflecting in the mirrors one after another (faint images in between). They coincide because the mirrors were chosen to compose to that motion, which the “same map” readout checks entry by entry. One pair of mirrors is not the only choice: any pair with the same angle (or gap) would do.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function Recipe({ kind, count }: { kind: Kind; count: number }) {
  if (count === 0) return <>No motion at all: that needs no mirrors (or the same mirror twice).</>;
  switch (kind) {
    case 'translation':
      return <>Two parallel mirrors at right angles to the slide, half the distance apart.</>;
    case 'rotation':
      return <>Two mirrors through the centre, at half the angle of turn.</>;
    case 'reflection':
      return <>A reflection is its own mirror.</>;
    case 'glide':
      return count === 1 ? <>With no slide, a glide reflection is just a reflection.</> : <>One mirror along the axis, then two parallel mirrors across it, half the slide apart.</>;
  }
}

function drawMotion(b: Board, s: Settings, P: Vec) {
  b.grid(1);
  const target = motionOf(s, P);
  const iso = classifyIsometry(target);
  const mirrors = iso ? mirrorsFor(iso, FIGURE_CENTRE, 3) : [];
  const chain = reflectionChain(mirrors);

  drawF(b, FIGURE, { colour: INK.measured, fill: 'rgba(203, 213, 225, 0.16)' });
  chain.forEach((m, i) => {
    if (i === chain.length - 1) return;
    drawF(b, mapAll(m, FIGURE), { colour: otherAt(0.3 + 0.2 * i), fill: otherAt(0.06), width: 1.5, dash: [4, 3] });
  });
  const final = chain.length ? mapAll(chain[chain.length - 1], FIGURE) : FIGURE;
  drawF(b, final, { colour: INK.other, fill: INK.otherSoft, width: 2.25 });
  // The motion itself, drawn independently from the sliders.
  drawF(b, mapAll(target, FIGURE), { colour: INK.exact, fill: 'transparent', width: 1.5, dash: [6, 4], mark: false });

  mirrors.forEach((l, i) => {
    b.line(l.a, l.b, { colour: 'rgba(226, 232, 240, 0.85)', width: 2 });
    const u = unit(sub(l.b, l.a)) ?? vec(1, 0);
    b.text(add(l.b, scale(u, 0.6)), `m_${i + 1}`, { colour: INK.text, dx: 8, dy: -8 });
  });

  if (s.kind === 'translation') {
    const from = FIGURE_CENTRE;
    if (s.distance > 0.05) b.arrow(from, apply(target, from), INK.exact, 2);
  } else if (s.kind === 'rotation') {
    b.handle(P, 'centre');
  } else {
    const q = add(P, polar(1, s.mirror * DEG));
    if (s.kind === 'glide') {
      b.line(P, q, { colour: INK.exact, width: 1.5, dash: [8, 5] });
      if (Math.abs(s.slide) > 0.05) b.arrow(P, add(P, polar(s.slide, s.mirror * DEG)), INK.exact, 2);
    }
    b.handle(P, s.kind === 'glide' ? 'on the axis' : 'on the mirror');
  }
}
