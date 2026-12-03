'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import {
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { NOPERTHEDRON_GENERATORS, c30Element } from '@/lib/frontier-geometry/rupert';
import { useThreeScene } from '../shared/useThreeScene';

/**
 * The Noperthedron grown from its three generating points. Each point is
 * rotated about the vertical axis in steps of 24° (fifteen positions) and,
 * optionally, reflected through the centre — the group 𝒞₃₀ of Steininger and
 * Yurkevich. Three orbits of thirty give the 90 vertices; their convex hull is
 * the solid.
 */

const HEIGHT = 440;
const COLOURS = [0xfb923c, 0x38bdf8, 0xa78bfa];
const CSS = ['#fb923c', '#38bdf8', '#a78bfa'];
const SCALE = 1.25;

function orbitPoints(steps: number, reflect: boolean): { p: THREE.Vector3; g: number }[] {
  const out: { p: THREE.Vector3; g: number }[] = [];
  NOPERTHEDRON_GENERATORS.forEach((gen, g) => {
    for (const r of reflect ? [false, true] : [false])
      for (let k = 0; k < steps; k++) {
        const [x, y, z] = c30Element(k, r, gen);
        // three.js is y-up: map the paper's z-axis to y
        out.push({ p: new THREE.Vector3(x * SCALE, z * SCALE, -y * SCALE), g });
      }
  });
  return out;
}

export function NoperthedronOrbit() {
  const [steps, setSteps] = useState(15);
  const [reflect, setReflect] = useState(true);
  const [hull, setHull] = useState(true);
  const stateRef = useRef({ steps: 15, reflect: true, hull: true, dirty: true });

  useEffect(() => {
    Object.assign(stateRef.current, { steps, reflect, hull, dirty: true });
  }, [steps, reflect, hull]);

  const containerRef = useThreeScene(
    { height: HEIGHT, cameraPosition: [2.4, 1.6, 3.2], minDistance: 2, maxDistance: 8, autoRotate: true },
    ({ scene }) => {
      const sphere = new THREE.SphereGeometry(0.035, 12, 8);
      const dots = new THREE.InstancedMesh(sphere, new THREE.MeshStandardMaterial({ roughness: 0.4 }), 90);
      scene.add(dots);

      const axis = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -1.7, 0), new THREE.Vector3(0, 1.7, 0)]),
        new THREE.LineDashedMaterial({ color: 0x64748b, dashSize: 0.06, gapSize: 0.05 })
      );
      axis.computeLineDistances();
      scene.add(axis);

      const faceMaterial = new THREE.MeshPhongMaterial({
        color: 0xfdba74,
        transparent: true,
        opacity: 0.32,
        flatShading: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        shininess: 60,
      });
      const lineMaterial = new THREE.LineBasicMaterial({ color: 0xffedd5, transparent: true, opacity: 0.55 });
      let solid: THREE.Mesh | null = null;
      let edges: THREE.LineSegments | null = null;

      const matrix = new THREE.Matrix4();
      const colour = new THREE.Color();

      return () => {
        const st = stateRef.current;
        if (!st.dirty) return;
        st.dirty = false;
        const pts = orbitPoints(st.steps, st.reflect);
        dots.count = pts.length;
        pts.forEach(({ p, g }, i) => {
          dots.setMatrixAt(i, matrix.makeTranslation(p.x, p.y, p.z));
          dots.setColorAt(i, colour.set(COLOURS[g]));
        });
        dots.instanceMatrix.needsUpdate = true;
        if (dots.instanceColor) dots.instanceColor.needsUpdate = true;

        if (solid) {
          scene.remove(solid);
          solid.geometry.dispose();
          solid = null;
        }
        if (edges) {
          scene.remove(edges);
          edges.geometry.dispose();
          edges = null;
        }
        if (st.hull && pts.length >= 4) {
          try {
            const geometry = new ConvexGeometry(pts.map((x) => x.p));
            solid = new THREE.Mesh(geometry, faceMaterial);
            edges = new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 1), lineMaterial);
            scene.add(solid, edges);
          } catch {
            // fewer than four non-coplanar points: no solid yet
          }
        }
      };
    }
  );

  const shown = 3 * steps * (reflect ? 2 : 1);

  return (
    <DemoFrame>
      <div ref={containerRef} className="w-full" style={{ height: HEIGHT }} />
      <DemoControls>
        <LabeledSlider
          label="Rotations about the axis (steps of 24°)"
          value={steps}
          min={1}
          max={15}
          onValueChange={setSteps}
          displayValue={`${steps} of 15`}
        />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={reflect} onPressedChange={setReflect}>
            Reflect through the centre
          </ToggleButton>
          <ToggleButton pressed={hull} onPressedChange={setHull}>
            Show the convex hull
          </ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={shown} label="vertices shown (of 90)" />
          <DemoStat value="240" label="edges of the full solid" />
          <DemoStat value="152" label="faces of the full solid" />
        </div>
        <DemoNote>
          Colours mark the three generating points:{' '}
          <span style={{ color: CSS[0] }}>C₁</span>, <span style={{ color: CSS[1] }}>C₂</span> and{' '}
          <span style={{ color: CSS[2] }}>C₃</span>. C₁ lies exactly on the unit sphere; the other two sit
          just inside it, at radius between 0.98 and 0.99.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
