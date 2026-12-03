'use client';

import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { arrowMesh, axesGroup, setArrow, useThreeScene } from '../../shared/three';
import {
  type CompiledField3,
  type Surface,
  type V3,
  compileField3,
  cylinderSide,
  disk,
  hemisphere,
  paraboloidCap,
  surfaceFlux,
  surfaceNormal,
  tilted,
  tiltedAxis,
} from '@/lib/calculus/flux';
import { fmt } from '../sceneKit';
import { FieldArrows, StreakParticles, SurfaceGrid, typicalMagnitude } from './spaceKit';

/**
 * Flux through a surface in space. A field is drawn with arrow cones and
 * streaming particles; a surface — a disk that can be tilted, a hemisphere,
 * a paraboloid cap or the side of a cylinder — is coloured by F · n, sky
 * where the flow crosses it along the normal and rose where it crosses
 * against it. The flux ∬ F · n dS is integrated numerically. In the uniform
 * field, tilting the disk shows the flux falling off as cos α.
 */

const HEIGHT = 460;
const NU = 28;
const NV = 56;
const NORMALS_U = 3;
const NORMALS_V = 10;

interface FieldChoice {
  id: string;
  label: string;
  P: string;
  Q: string;
  R: string;
  blurb: string;
}

const FIELDS: FieldChoice[] = [
  { id: 'uniform', label: 'Uniform', P: '0', Q: '0', R: '1', blurb: 'A uniform upward flow F = (0, 0, 1).' },
  {
    id: 'source',
    label: 'Point source',
    P: 'x/(x^2 + y^2 + z^2)^1.5',
    Q: 'y/(x^2 + y^2 + z^2)^1.5',
    R: 'z/(x^2 + y^2 + z^2)^1.5',
    blurb: 'A point source at the origin, F = r/|r|³, like the electric field of a charge: its total outflow is 4π.',
  },
  { id: 'swirl', label: 'Swirl', P: '-y', Q: 'x', R: '0', blurb: 'A swirl about the z-axis, F = (−y, x, 0): it flows round, never through the axis.' },
  { id: 'helix', label: 'Helix', P: '-y', Q: 'x', R: '0.8', blurb: 'Swirl plus a steady rise, F = (−y, x, 0.8): the streamlines are helices.' },
];

type ShapeId = 'disk' | 'hemisphere' | 'paraboloid' | 'cylinder';

const SHAPES: { id: ShapeId; label: string }[] = [
  { id: 'disk', label: 'Disk' },
  { id: 'hemisphere', label: 'Hemisphere' },
  { id: 'paraboloid', label: 'Paraboloid cap' },
  { id: 'cylinder', label: 'Cylinder side' },
];

const DISK_R = 1.2;

function baseSurface(id: ShapeId): Surface {
  switch (id) {
    case 'disk':
      return disk(DISK_R);
    case 'hemisphere':
      return hemisphere(1.1);
    case 'paraboloid':
      return paraboloidCap(1.1, 1.3);
    default:
      return cylinderSide(0.9, 0.8);
  }
}

const deg = (r: number) => (r * 180) / Math.PI;

export function FluxThroughSurface() {
  const [fieldId, setFieldId] = useState('uniform');
  const [shape, setShape] = useState<ShapeId>('disk');
  const [alpha, setAlpha] = useState(0.6);
  const [beta, setBeta] = useState(0);
  const [lift, setLift] = useState(0);
  const [normals, setNormals] = useState(true);
  const [particlesOn, setParticlesOn] = useState(true);

  const choice = FIELDS.find((f) => f.id === fieldId)!;
  const field = useMemo<CompiledField3>(() => compileField3(choice.P, choice.Q, choice.R), [choice]);
  const surface = useMemo(() => tilted(baseSurface(shape), alpha, beta, lift), [shape, alpha, beta, lift]);
  const flux = useMemo(() => surfaceFlux(field.F, surface, { nu: 16, nv: 32, order: 4 }), [field, surface]);
  const area = useMemo(() => areaOf(surface), [surface]);

  const stateRef = useRef({ field, surface, normals, particlesOn });
  stateRef.current = { field, surface, normals, particlesOn };

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [4.6, -5.6, 3.4], target: [0, 0, 0.3] }, ({ scene }) => {
    scene.add(axesGroup({ size: 2.4, grid: true, gridStep: 0.6 }));
    const arrows = new FieldArrows([-2.2, 2.2], [-2.2, 2.2], [-1.4, 2.2], [7, 7, 5], { radius: 0.04, opacity: 0.75 });
    scene.add(arrows.mesh);
    const particles = new StreakParticles(700, [-2.4, 2.4, -2.4, 2.4, -1.6, 2.4], 0xe0f2fe);
    scene.add(particles.lines);
    const grid = new SurfaceGrid(NU, NV);
    scene.add(grid.mesh);
    const rim = new THREE.LineLoop(
      new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array((NV + 1) * 3), 3)),
      new THREE.LineBasicMaterial({ color: 0xfde68a })
    );
    rim.frustumCulled = false;
    const rim0 = rim.clone();
    rim0.geometry = rim.geometry.clone();
    scene.add(rim, rim0);
    const normalGroup = new THREE.Group();
    const normalArrows: THREE.Group[] = [];
    for (let k = 0; k < NORMALS_U * NORMALS_V + 1; k++) {
      const a = arrowMesh('#fde68a', 0.016);
      normalArrows.push(a);
      normalGroup.add(a);
    }
    scene.add(normalGroup);
    const p: V3 = [0, 0, 0];
    const n: V3 = [0, 0, 0];
    let typical = 1;
    let lastField: CompiledField3 | null = null;
    let lastSurface: Surface | null = null;

    return (_time, dt) => {
      const st = stateRef.current;
      if (st.field !== lastField) {
        lastField = st.field;
        typical = typicalMagnitude(st.field.F, arrows.points);
        arrows.update(st.field.F, typical, { maxLength: 0.42, avoid: [[0, 0, 0]], hide: 0.35 });
        particles.reset();
        lastSurface = null;
      }
      if (st.surface !== lastSurface) {
        lastSurface = st.surface;
        const F = st.field.F;
        const f: V3 = [0, 0, 0];
        grid.write(st.surface, (q, nn) => {
          F(q[0], q[1], q[2], f);
          return f[0] * nn[0] + f[1] * nn[1] + f[2] * nn[2];
        }, typical);
        // the edge u = 1: the rim of an open cap, or the cylinder’s bottom circle
        const rp = rim.geometry.getAttribute('position') as THREE.BufferAttribute;
        const rp0 = rim0.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let j = 0; j <= NV; j++) {
          st.surface(1, j / NV, p);
          rp.setXYZ(j, p[0], p[1], p[2]);
          st.surface(0, j / NV, p);
          rp0.setXYZ(j, p[0], p[1], p[2]);
        }
        rp.needsUpdate = true;
        rp0.needsUpdate = true;
        // the u = 0 edge is a real edge only for the cylinder; elsewhere it is the apex point
        rim0.visible = Math.hypot(rp0.getX(0) - rp0.getX(NV >> 1), rp0.getY(0) - rp0.getY(NV >> 1), rp0.getZ(0) - rp0.getZ(NV >> 1)) > 1e-6;
        // unit normals on a coarse grid of the surface
        let k = 0;
        for (let i = 0; i < NORMALS_U; i++)
          for (let j = 0; j < NORMALS_V; j++) {
            const u = (i + 0.6) / NORMALS_U;
            const v = (j + (i % 2) * 0.5) / NORMALS_V;
            st.surface(u, v, p);
            surfaceNormal(st.surface, u, v, n);
            const len = Math.hypot(n[0], n[1], n[2]) || 1;
            setArrow(normalArrows[k++], { x: p[0], y: p[1], z: p[2] }, { x: (0.38 * n[0]) / len, y: (0.38 * n[1]) / len, z: (0.38 * n[2]) / len }, 0.1);
          }
        // and one at the apex (u → 0)
        st.surface(0, 0, p);
        surfaceNormal(st.surface, 1e-3, 0.25, n);
        const len = Math.hypot(n[0], n[1], n[2]) || 1;
        setArrow(normalArrows[k], { x: p[0], y: p[1], z: p[2] }, { x: (0.38 * n[0]) / len, y: (0.38 * n[1]) / len, z: (0.38 * n[2]) / len }, 0.1);
      }
      normalGroup.visible = st.normals;
      particles.lines.visible = st.particlesOn;
      if (st.particlesOn)
        particles.step(st.field.F, dt, typical, (out, rand) => {
          out[0] = -2.3 + 4.6 * rand();
          out[1] = -2.3 + 4.6 * rand();
          out[2] = -1.5 + 3.8 * rand();
        }, { speed: 0.8, kill: (q) => q[0] * q[0] + q[1] * q[1] + q[2] * q[2] < 0.0025 });
    };
  });

  const axis = tiltedAxis(alpha, beta);
  const isUniformDisk = fieldId === 'uniform' && shape === 'disk';
  const expectedDisk = Math.PI * DISK_R * DISK_R * Math.cos(alpha);

  return (
    <DemoFrame>
      <div
        ref={containerRef}
        className="w-full touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label="A vector field in space shown with arrows and streaming particles, and a surface coloured by how strongly the field crosses it. Drag to orbit."
      />
      <DemoControls>
        <OptionGroup aria-label="Field" value={fieldId} options={FIELDS.map((f) => ({ value: f.id, label: f.label }))} onValueChange={setFieldId} />
        <OptionGroup aria-label="Surface" value={shape} options={SHAPES.map((s) => ({ value: s.id, label: s.label }))} onValueChange={setShape} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(flux, 4)} label="flux ∬ F · n dS" tone="purple" />
          <DemoStat value={fmt(area, 3)} label="surface area ∬ dS" tone="amber" />
          <DemoStat value={fmt(flux / area, 3)} label="average F · n" tone="cyan" />
          {isUniformDisk ? (
            <DemoStat value={fmt(expectedDisk, 4)} label="πR² cos α" tone="emerald" />
          ) : (
            <DemoStat value={`(${fmt(axis[0], 2)}, ${fmt(axis[1], 2)}, ${fmt(axis[2], 2)})`} label="the surface’s axis" tone="emerald" />
          )}
        </div>
        <DemoCallout>
          {choice.blurb}{' '}
          {isUniformDisk
            ? `Tilted by α = ${fmt(deg(alpha), 0)}°, the disk catches only the component of the flow along its normal: flux = πR² cos α. At 90° the flow slides past edge-on and the flux is zero; beyond 90° the normal points down and the flux turns negative.`
            : fieldId === 'source'
              ? shape === 'cylinder'
                ? 'The cylinder’s side catches the part of the source’s 4π that leaves through it: tilt and lift it and the share changes, because the flux is the solid angle it subtends at the source.'
                : 'Through an open surface, the flux of r/|r|³ is the solid angle the surface subtends at the origin. A hemisphere centred on the source catches exactly half: 2π.'
              : fieldId === 'swirl'
                ? 'Swirl runs round the z-axis, so flux through a level disk is zero: as much crosses up as down. Tilt the surface and the sky and rose patches separate, but by symmetry they still cancel.'
                : 'The rise of 0.8 carries flux upward through any cap on a level rim; tilting moves the balance.'}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Tilt α" value={alpha} displayValue={`${fmt(deg(alpha), 0)}°`} min={0} max={Math.PI} step={0.01} onValueChange={setAlpha} />
          <LabeledSlider label="Turn β" value={beta} displayValue={`${fmt(deg(beta), 0)}°`} min={0} max={2 * Math.PI} step={0.01} onValueChange={setBeta} />
          <LabeledSlider label="Lift" value={lift} displayValue={fmt(lift, 2)} min={-1} max={1.2} step={0.01} onValueChange={setLift} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={normals} onPressedChange={setNormals}>
            Normal arrows
          </ToggleButton>
          <ToggleButton pressed={particlesOn} onPressedChange={setParticlesOn}>
            Particles
          </ToggleButton>
        </div>
        <DemoNote>
          Colour: sky where F · n &gt; 0 (the flow crosses along the yellow normals), rose where it crosses against them,
          dark where it slides along the surface. The flux is ∬ F(r(u, v)) · (r<sub>u</sub> × r<sub>v</sub>) du dv by 64 × 128 Gauss–Legendre
          nodes; the normals of the open surfaces point away from the rim’s inside, and the cylinder’s outward. Arrow
          lengths are compressed and hidden near the point source, where the field blows up; particles move at
          compressed speeds. Drag to orbit.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** ∬ |r_u × r_v| du dv, the area of a parametric surface. */
function areaOf(S: Surface): number {
  const n: V3 = [0, 0, 0];
  const N = 48;
  let s = 0;
  for (let i = 0; i < N; i++)
    for (let j = 0; j < 2 * N; j++) {
      surfaceNormal(S, (i + 0.5) / N, (j + 0.5) / (2 * N), n);
      s += Math.hypot(n[0], n[1], n[2]);
    }
  return s / (2 * N * N);
}
