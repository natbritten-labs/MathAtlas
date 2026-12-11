'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { FILLED_AT, mugCore, mugShape, mugStage, mugSurface } from '@/lib/topology/mugToDoughnut';
import { INK_HEX } from '../shared/palette';
import { parametricGeometry, reshapeParametric, twoToneMesh } from '../shared/parametricMesh';
import { Viewer3D } from '../shared/Viewer3D';

/**
 * A coffee mug deformed into a doughnut. Every frame is the surface computed by
 * lib/topology/mugToDoughnut.ts for the slider's value of t: an embedded torus by construction.
 */

const NU = 220;
const NV = 180;
const CORE_SAMPLES = 160;

export function MugToDoughnut() {
  const [t, setT] = useState(0);
  const [showCore, setShowCore] = useState(true);
  const [playing, setPlaying] = useState(false);
  const tRef = useRef(t);
  tRef.current = t;
  const coreRef = useRef(showCore);
  coreRef.current = showCore;
  const drawn = useRef<{ t: number; geometry: THREE.BufferGeometry; line: THREE.Line } | null>(null);

  const build = useCallback(() => {
    const t0 = tRef.current;
    const geometry = parametricGeometry(mugSurface(t0), NU, NV);
    const group = new THREE.Group();
    group.add(twoToneMesh(geometry, INK_HEX.space, INK_HEX.image));
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((CORE_SAMPLES + 1) * 3), 3));
    const line = new THREE.Line(lineGeometry, new THREE.LineBasicMaterial({ color: INK_HEX.path, depthTest: false, transparent: true, opacity: 0.9 }));
    line.renderOrder = 2;
    group.add(line);
    drawn.current = { t: NaN, geometry, line };
    return group;
  }, []);

  const onFrame = useCallback(() => {
    const d = drawn.current;
    if (!d) return;
    d.line.visible = coreRef.current;
    const now = tRef.current;
    if (d.t === now) return;
    if (!Number.isNaN(d.t)) reshapeParametric(d.geometry, mugSurface(now), NU, NV);
    const pos = d.line.geometry.getAttribute('position') as THREE.BufferAttribute;
    mugCore(now, CORE_SAMPLES).forEach(([x, y, z], i) => pos.setXYZ(i, x, y, z));
    pos.needsUpdate = true;
    d.t = now;
  }, []);

  useEffect(() => {
    if (!playing) return;
    let dir = tRef.current >= 1 ? -1 : 1;
    const id = window.setInterval(() => {
      let next = tRef.current + dir * 0.008;
      if (next >= 1 || next <= 0) {
        next = Math.min(1, Math.max(0, next));
        dir = -dir;
      }
      setT(Math.round(next * 1000) / 1000);
    }, 40);
    return () => window.clearInterval(id);
  }, [playing]);

  const shape = mugShape(t);
  const stage = mugStage(t);

  return (
    <DemoFrame>
      <Viewer3D build={build} contentKey="mug" onFrame={onFrame} height={380} distance={4.4} ariaLabel="A surface deforming from a coffee mug into a doughnut as the slider moves. The outside is violet, the inside amber." />
      <DemoControls>
        <LabeledSlider label="From mug to doughnut" value={t} min={0} max={1} step={0.005} displayValue={`t = ${t.toFixed(2)}`} onValueChange={(v) => setT(v)} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={playing} onPressedChange={setPlaying}>
            {playing ? 'Pause' : 'Play'}
          </ToggleButton>
          <ToggleButton pressed={showCore} onPressedChange={setShowCore} tone="cyan">
            Loop through the hole
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={shape.cavity.toFixed(2)} label="Depth of the cup" />
          <DemoStat value={(2 * shape.bodyRadius).toFixed(2)} label="Width of the body" />
          <DemoStat value={(2 * shape.tube).toFixed(2)} label="Thickness of the handle" />
          <DemoStat value="1" label="Holes, at every t" tone="emerald" />
        </div>
        <DemoCallout>
          {stage === 'mug' ? (
            <>
              A mug, solid clay with a cavity and a handle. The sky-blue loop runs through the handle and round through the wall of the cup. Its surface is already a
              torus: drag the slider to see it become one you would recognise.
            </>
          ) : stage === 'filling' ? (
            <>
              The cavity is rising: each point moves straight up its own vertical line, and no two points ever meet, so nothing is torn or glued. A cavity is only a
              dent, not a hole; it fills in completely by t = {FILLED_AT.toFixed(2)}.
            </>
          ) : stage === 'shrinking' ? (
            <>
              The body is draining into the handle while the handle thickens. The loop through the hole is never cut, because the hole you can put a finger through is
              the handle’s, and it stays open the whole way.
            </>
          ) : (
            <>
              A round doughnut. Every surface on the way was a torus, embedded in space without tearing or self-contact, so the mug’s surface and the doughnut’s are
              homeomorphic. The solid mug and the solid doughnut are too.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Each frame is computed, not drawn by hand: the surface at time t is a tube around the sky-blue circle whose cross-section in each half-plane through the
          hole’s axis is star-shaped about the circle, which makes it a torus for every t; the cavity is then pressed in by a vertical shear, which moves no two points
          together. The violet side faces out and the amber side faces in.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
