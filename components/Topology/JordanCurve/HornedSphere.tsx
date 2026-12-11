'use client';

import React, { useCallback, useState } from 'react';
import * as THREE from 'three';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { Viewer3D } from '@/components/Topology/shared/Viewer3D';
import { INK_HEX } from '@/components/Topology/shared/palette';
import { HALF_GAP, HORNED_MAX_STAGE, hornPolylines, hornedSphereRings, ringPoint } from '@/lib/topology/horned-sphere';

/**
 * The first stages of Alexander's horned sphere, built from the skeleton in lib/topology. Each horn
 * is drawn as a tube round its core curve, so the drawing shows how the surface is arranged rather
 * than a perfectly smooth surface. A loop round a horn can be slipped off at any finite stage, but
 * in the limit the clasps never open.
 */

export function buildScene(stage: number, showLoop: boolean): THREE.Object3D {
  const root = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: INK_HEX.space, roughness: 0.45, metalness: 0.05 });
  root.add(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), material));
  const rings = hornedSphereRings(stage);
  for (const ring of rings) {
    for (const line of hornPolylines(ring, 64)) {
      const curve = new THREE.CatmullRomCurve3(line.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 64, ring.tube, 10, false), material));
      // A rounded tip.
      const [x, y, z] = line[line.length - 1];
      const tip = new THREE.Mesh(new THREE.SphereGeometry(ring.tube, 12, 10), material);
      tip.position.set(x, y, z);
      root.add(tip);
    }
  }
  if (showLoop) {
    // A loop round one horn of the first pair, half way along it.
    const r0 = rings[0];
    const phi = (Math.PI - HALF_GAP) / 2;
    const centre = new THREE.Vector3(...ringPoint(r0, phi));
    const tangent = new THREE.Vector3(...ringPoint(r0, phi + 1e-3)).sub(centre).normalize();
    const a = new THREE.Vector3(...r0.e1).cross(tangent).normalize();
    const b = tangent.clone().cross(a).normalize();
    const rad = r0.tube * 3;
    const pts = Array.from({ length: 65 }, (_, k) => {
      const t = (2 * Math.PI * k) / 64;
      return centre.clone().addScaledVector(a, rad * Math.cos(t)).addScaledVector(b, rad * Math.sin(t));
    });
    const loop = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, r0.tube * 0.35, 8, true),
      new THREE.MeshStandardMaterial({ color: INK_HEX.closed, roughness: 0.4 })
    );
    root.add(loop);
  }
  // The model runs from y = −1 (the bottom of the ball) to about 2.36 (the top of the first ring).
  // Frame the horns and the top of the ball, where the clasps are, rather than the whole ball.
  const scale = 1.2;
  root.scale.setScalar(scale);
  root.position.set(0, -1.45 * scale, 0);
  const holder = new THREE.Group();
  holder.add(root);
  return holder;
}

export function HornedSphere() {
  const [stage, setStage] = useState(3);
  const [showLoop, setShowLoop] = useState(true);
  const build = useCallback(() => buildScene(stage, showLoop), [stage, showLoop]);
  const rings = 2 ** stage - 1;
  const tips = 2 ** stage;
  const ratio = Math.sin(HALF_GAP) / 1.4;

  let message: string;
  if (stage === 1)
    message =
      'Stage 1: a ball with two horns curving towards each other. The rose loop round a horn can slide up the horn and off through the gap between the tips, so it can be shrunk to a point outside the surface.';
  else
    message = `Stage ${stage}: every pair of tips has sprouted two smaller horns each, and the new pairs are linked like links of a chain, ${tips} tips in all. The rose loop can still escape, but only by threading through every gap down to stage ${stage}. In the limit every gap is clasped shut, so the loop can never come off: the outside of the horned sphere is not simply connected, although the surface itself is a sphere.`;

  return (
    <DemoFrame>
      <Viewer3D
        build={build}
        contentKey={`${stage}-${showLoop}`}
        height={380}
        distance={4.2}
        ariaLabel="Alexander's horned sphere: a violet ball with horns that fork and link, and a rose loop round one horn"
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={rings} label="pairs of horns" />
          <DemoStat value={tips} label="horn tips" />
          <DemoStat value={`${(ratio ** (stage - 1) * 100).toFixed(stage > 3 ? 2 : 1)}%`} label="size of the newest horns" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <LabeledSlider label="stage" value={stage} min={1} max={HORNED_MAX_STAGE} onValueChange={setStage} />
        <ToggleButton pressed={showLoop} onPressedChange={setShowLoop}>
          Loop round a horn
        </ToggleButton>
        <DemoNote>
          Drag to turn the view; scroll or pinch to zoom in on the small clasps. Each horn is drawn as a tube round its core curve. Each new pair is about{' '}
          {Math.round(ratio * 100)}% the size of the one before, so stage {HORNED_MAX_STAGE} is the last one worth drawing. The tips of the limit form a Cantor set.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
