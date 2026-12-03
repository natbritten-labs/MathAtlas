'use client';

import React, { useRef, useState } from 'react';
import * as THREE from 'three';
import { axesGroup, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import type { SliceImage } from '@/lib/poincare/clifford';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { SliceAnalogue } from './SliceAnalogue';
import { FILL_HEIGHTS, sliceColour, sliceOf } from './sliceKit';
import { fmt, fmtPoint, makeSliceShape } from './sliceShape';

/**
 * Slices of S³. The 3-sphere cut by the hyperplanes n·p = h is a family of round 2-spheres, growing
 * from a point at h = 1 to the widest at h = 0 and shrinking back to a point at h = −1. Projected
 * stereographically from −1, each is a round sphere in ordinary space (or a plane), computed by
 * `sliceImage`; tilting the slicing direction away from w moves the centres along x. Below, the same
 * slicing one dimension down: S² cut into circles and projected onto a plane. "Fill S³" shows a stack
 * of slices at once, cut open, nested and filling all of space.
 */

const HEIGHT = 340;
const SWEEP_SPEED = 0.35;
const DEG = Math.PI / 180;

function describe(img: SliceImage | null, h: number): { text: string; tone?: 'emerald' | 'amber' } {
  if (!img) return { text: 'This height misses the 3-sphere.' };
  if (img.kind === 'infinity') return { text: 'At h = −1 the slice is the single point −1, the point we project from: it lands at infinity.', tone: 'amber' };
  if (img.kind === 'point')
    return { text: `At h = ${fmt(h)} the slice shrinks to a single point of S³, which lands at ${fmtPoint(img.at)}.`, tone: 'emerald' };
  if (img.kind === 'plane')
    return {
      text: 'This slice passes through −1, the projection point, so its picture is a flat plane: a round sphere that runs through the point at infinity.',
      tone: 'amber',
    };
  if (img.capOutside)
    return {
      text: 'The slice has moved past the projection point. The cap of S³ beyond it now holds −1, so it lands outside this sphere: the picture has turned it inside out.',
      tone: 'amber',
    };
  if (img.radius > 4)
    return {
      text: `As the slice nears −1 its picture balloons (radius ${fmt(img.radius, 1)}), although in S³ it is a 2-sphere of radius ${fmt(img.sliceRadius)}, smaller than the widest slice.`,
    };
  return {
    text: `In S³ this slice is a round 2-sphere of radius √(1 − h²) = ${fmt(img.sliceRadius)}. Its picture is a round sphere too: stereographic projection sends round spheres to round spheres.`,
  };
}

export function SlicesOfS3() {
  const [h, setH] = useState(0.4);
  const [tiltDeg, setTiltDeg] = useState(0);
  const [fill, setFill] = useState(false);
  const [sweeping, setSweeping] = useState(false);
  const direction = useRef(-1);
  const tilt = tiltDeg * DEG;

  useAnimationLoop((dt) => {
    setH((prev) => {
      let next = prev + direction.current * SWEEP_SPEED * dt;
      if (next <= -0.97) {
        next = -0.97;
        direction.current = 1;
      } else if (next >= 1) {
        next = 1;
        direction.current = -1;
      }
      return Math.round(next * 1000) / 1000;
    });
  }, sweeping);

  const img = sliceOf(tilt, h, 4);
  const view = useRef({ h, tilt, fill });
  view.current = { h, tilt, fill };

  const ref = useThreeScene({ height: HEIGHT, cameraPosition: [5.2, -6.2, 3.6], minDistance: 2, maxDistance: 40 }, ({ scene }) => {
    scene.add(axesGroup({ size: 2.2, grid: false }));
    // The equator w = 0 of S³ lands on the unit sphere: a fixed reference.
    const unit = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.SphereGeometry(1, 20, 12)),
      new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.12 }),
    );
    scene.add(unit);
    const origin = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshBasicMaterial({ color: INK.text }));
    scene.add(origin);
    const oneLabel = textSprite('1', { size: 0.26, color: INK.text });
    oneLabel.position.set(0.12, 0, 0.16);
    scene.add(oneLabel);

    // Cut the stack open (keep y ≥ 0) so the nesting shows.
    const cut = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)];
    const single = makeSliceShape();
    scene.add(single.group);
    const stack = FILL_HEIGHTS.map(() => makeSliceShape(cut));
    stack.forEach((s) => scene.add(s.group));

    let seen = '';
    return () => {
      const v = view.current;
      const key = `${v.h}|${v.tilt}|${v.fill}`;
      if (key === seen) return;
      seen = key;
      if (v.fill) {
        single.update(null);
        FILL_HEIGHTS.forEach((hk, i) => stack[i].update(sliceOf(v.tilt, hk, 4), { colour: sliceColour(hk), opacity: 0.3, insideOutWire: true }));
      } else {
        stack.forEach((s) => s.update(null));
        single.update(sliceOf(v.tilt, v.h, 4), { colour: INK.surface, opacity: 0.28 });
      }
    };
  });

  const message = fill
    ? {
        text: 'Ten slices at once, cut open. Each is a round sphere; they nest without crossing and fill all of space, with the last slice, the single point −1, at infinity. Together they are the whole of S³.',
        tone: undefined,
      }
    : describe(img, h);

  let centre = '—';
  let radius = '—';
  let lands = '—';
  if (img?.kind === 'sphere') {
    centre = fmtPoint(img.centre);
    radius = fmt(img.radius);
    lands = img.capOutside ? 'outside' : 'inside';
  } else if (img?.kind === 'point') {
    centre = fmtPoint(img.at);
    radius = '0';
  } else if (img?.kind === 'plane') {
    radius = '∞ (a plane)';
  } else if (img?.kind === 'infinity') {
    centre = '∞';
    radius = '0';
  }

  return (
    <DemoFrame>
      <div className="border-b">
        <div ref={ref} className="w-full" style={{ height: HEIGHT }} />
      </div>
      <SliceAnalogue tilt={tilt} h={h} fill={fill} />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Slice height h"
            value={h}
            displayValue={fmt(h)}
            min={-1}
            max={1}
            step={0.01}
            disabled={fill}
            onValueChange={(v) => {
              setSweeping(false);
              setH(v);
            }}
          />
          <LabeledSlider
            label="Tilt the slices from w towards x"
            value={tiltDeg}
            displayValue={`${tiltDeg}°`}
            min={0}
            max={90}
            step={1}
            onValueChange={setTiltDeg}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={sweeping} onPressedChange={setSweeping} disabled={fill}>
            {sweeping ? 'Stop sweeping' : 'Sweep through S³'}
          </ToggleButton>
          <ToggleButton
            pressed={fill}
            onPressedChange={(on) => {
              setFill(on);
              if (on) setSweeping(false);
            }}
          >
            Fill S³
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={img ? fmt(img.sliceRadius) : '—'} label="radius of the slice in S³" />
          <DemoStat value={radius} label="radius of its picture" />
          <DemoStat className="col-span-2" value={centre} label="centre of its picture" />
          <DemoStat value={lands} label="the cap beyond the slice lands" />
        </div>
        <DemoCallout tone={message.tone}>{message.text}</DemoCallout>
        <Legend>
          <Key colour={INK.surface}>a slice and its picture</Key>
          <Key colour={INK.flat} dashed>
            the equator w = 0 (the unit sphere)
          </Key>
          <Key colour={INK.accent}>the projection point −1</Key>
          {fill && <Key colour={sliceColour(-0.8)}>slices near −1 (violet) to near 1 (sky)</Key>}
        </Legend>
        <DemoNote>
          The slice is the set of points of S³ with n·p = h, where n points along w tilted towards x by the angle on the slider; its picture is computed exactly, not
          sampled. S³ is projected from −1 = (−1, 0, 0, 0) by (x, y, z)/(1 + w), so 1 sits at the origin. The flat pictures beneath do the same one dimension down: a
          sphere sliced into circles, projected onto the plane through its equator.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
