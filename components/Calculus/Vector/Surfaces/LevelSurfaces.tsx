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
import { axesGroup, contourSegments, useThreeScene } from '../../shared/three';
import { type LevelMesh, marchingTetrahedra, meshArea, sampleGrid } from '@/lib/calculus/marching';
import { fmt, polygonMesh, setPolygon } from '../sceneKit';

/**
 * Level surfaces f(x, y, z) = c, triangulated live by marching tetrahedra.
 * Slide c and watch the surface grow, shrink and, at special values, change
 * shape altogether: a hyperboloid of one sheet pinches to a cone at c = 0
 * and splits into two sheets beyond. An optional slice cuts the scene open
 * and shows the level curve where the plane z = s meets the surface.
 */

const HEIGHT = 440;
const DISPLAY = 2.4; // the sampling box is drawn as [−2.4, 2.4]³
const N = 48;
const OUTSIDE = '#38bdf8';
const INSIDE = '#f59e0b';
const SLICE = '#fde68a';

interface Preset {
  id: string;
  label: string;
  formula: string;
  f: (x: number, y: number, z: number) => number;
  H: number;
  range: [number, number];
  start: number;
  describe: (c: number) => string;
}

const PRESETS: Preset[] = [
  {
    id: 'sphere',
    label: 'Sphere',
    formula: 'x² + y² + z²',
    f: (x, y, z) => x * x + y * y + z * z,
    H: 2.2,
    range: [0.05, 4.6],
    start: 2,
    describe: (c) => `A sphere of radius √c = ${fmt(Math.sqrt(c), 3)}. Every level set is a sphere about the origin; larger c, larger sphere.`,
  },
  {
    id: 'hyperboloid',
    label: 'Hyperboloids',
    formula: 'x² + y² − z²',
    f: (x, y, z) => x * x + y * y - z * z,
    H: 2.2,
    range: [-2, 2],
    start: 1,
    describe: (c) =>
      Math.abs(c) < 0.03
        ? 'c = 0: the double cone x² + y² = z², two cones meeting at a single point. This is the moment the topology changes.'
        : c > 0
          ? `c > 0: a hyperboloid of one sheet, a single connected tube with a waist of radius √c = ${fmt(Math.sqrt(c), 2)}. Lower c and the waist pinches.`
          : `c < 0: a hyperboloid of two sheets, separate bowls opening up and down with a gap of ${fmt(2 * Math.sqrt(-c), 2)} between them.`,
  },
  {
    id: 'ellipsoid',
    label: 'Ellipsoid',
    formula: 'x²/4 + y² + 2z²',
    f: (x, y, z) => (x * x) / 4 + y * y + 2 * z * z,
    H: 2.2,
    range: [0.05, 1.15],
    start: 0.8,
    describe: (c) =>
      `An ellipsoid with semi-axes 2√c, √c and √(c/2): ${fmt(2 * Math.sqrt(c), 2)}, ${fmt(Math.sqrt(c), 2)}, ${fmt(Math.sqrt(c / 2), 2)}. Same shape at every level, only the size changes.`,
  },
  {
    id: 'torus',
    label: 'Torus',
    formula: '(√(x² + y²) − 2)² + z²',
    f: (x, y, z) => (Math.hypot(x, y) - 2) ** 2 + z * z,
    H: 4.6,
    range: [0.05, 6],
    start: 0.6,
    describe: (c) =>
      Math.abs(c - 4) < 0.08
        ? 'c = 4: the tube has radius 2 and just touches the z-axis. The hole has closed up to a single point.'
        : c < 4
          ? `A torus: a tube of radius √c = ${fmt(Math.sqrt(c), 2)} around a circle of radius 2. It has one hole until c reaches 4.`
          : 'c > 4: the tube has swallowed the axis. No hole any more: the surface is a sphere with two dimples, a different topology.',
  },
  {
    id: 'gyroid',
    label: 'Gyroid-ish',
    formula: 'sin x cos y + sin y cos z + sin z cos x',
    f: (x, y, z) => Math.sin(x) * Math.cos(y) + Math.sin(y) * Math.cos(z) + Math.sin(z) * Math.cos(x),
    H: Math.PI,
    range: [-1.4, 1.4],
    start: 0,
    describe: (c) =>
      Math.abs(c) < 0.05
        ? 'c = 0 is (close to) the gyroid, Alan Schoen’s triply periodic surface: it splits space into two congruent, interlocking labyrinths.'
        : `At c = ${fmt(c, 2)} the two labyrinths are no longer equal: the side where f > c (blue faces) ${c > 0 ? 'shrinks' : 'grows'}. Push |c| far enough and the channels pinch off into separate blobs.`,
  },
];

export function LevelSurfaces() {
  const [presetId, setPresetId] = useState('hyperboloid');
  const preset = PRESETS.find((p) => p.id === presetId)!;
  const [c, setC] = useState(preset.start);
  const [slice, setSlice] = useState(false);
  const [s, setS] = useState(0);
  const grid = useMemo(() => sampleGrid(preset.f, [-preset.H, -preset.H, -preset.H], [preset.H, preset.H, preset.H], N), [preset]);
  const mesh = useMemo(() => marchingTetrahedra(grid, c), [grid, c]);
  const area = useMemo(() => meshArea(mesh), [mesh]);
  const section = useMemo(
    () =>
      slice
        ? contourSegments((x, y) => preset.f(x, y, s), [-preset.H, preset.H], [-preset.H, preset.H], [c], 120)[0].segments
        : [],
    [slice, preset, s, c]
  );
  const stateRef = useRef({ mesh, preset, slice, s, section });
  stateRef.current = { mesh, preset, slice, s, section };

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [6.4, -7.2, 4.8], target: [0, 0, 0] }, ({ scene }) => {
    scene.add(axesGroup({ size: DISPLAY + 0.4, grid: false }));
    // the sampling box
    const box = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2 * DISPLAY, 2 * DISPLAY, 2 * DISPLAY)),
      new THREE.LineBasicMaterial({ color: '#334155', transparent: true, opacity: 0.6 })
    );
    scene.add(box);

    const clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
    const geometry = new THREE.BufferGeometry();
    const front = new THREE.Mesh(
      geometry,
      new THREE.MeshPhongMaterial({ color: OUTSIDE, side: THREE.FrontSide, shininess: 50, specular: 0x334155 })
    );
    const back = new THREE.Mesh(
      geometry,
      new THREE.MeshPhongMaterial({ color: INSIDE, side: THREE.BackSide, shininess: 30 })
    );
    const surface = new THREE.Group();
    surface.add(front, back);
    const slab = polygonMesh(4, SLICE, 0.12);
    const curve = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: SLICE }));
    scene.add(surface, slab, curve);

    let builtMesh: LevelMesh | null = null;
    let builtSection: unknown = null;
    let builtPreset: Preset | null = null;
    let builtSlice: boolean | null = null;
    let builtS = NaN;

    return () => {
      const st = stateRef.current;
      const k = DISPLAY / st.preset.H;
      if (st.mesh !== builtMesh || st.preset !== builtPreset) {
        builtMesh = st.mesh;
        builtPreset = st.preset;
        // a fresh geometry each time, so the old GPU buffers are released
        const next = new THREE.BufferGeometry();
        next.setAttribute('position', new THREE.BufferAttribute(st.mesh.positions, 3));
        next.setAttribute('normal', new THREE.BufferAttribute(st.mesh.normals, 3));
        next.computeBoundingSphere();
        front.geometry.dispose();
        front.geometry = next;
        back.geometry = next;
        surface.scale.setScalar(k);
      }
      if (st.slice !== builtSlice || st.s !== builtS) {
        builtSlice = st.slice;
        builtS = st.s;
        const zs = st.s * k;
        clip.constant = zs + 1e-3; // keep z ≤ s
        for (const m of [front.material, back.material]) {
          m.clippingPlanes = st.slice ? [clip] : [];
          m.needsUpdate = true;
        }
        setPolygon(slab, [
          [-DISPLAY, -DISPLAY, zs],
          [DISPLAY, -DISPLAY, zs],
          [DISPLAY, DISPLAY, zs],
          [-DISPLAY, DISPLAY, zs],
        ]);
      }
      slab.visible = st.slice;
      curve.visible = st.slice;
      if (st.section !== builtSection) {
        builtSection = st.section;
        const segs = st.section as [number, number, number, number][];
        const arr = new Float32Array(segs.length * 6);
        const zs = st.s * k + 0.01;
        segs.forEach(([x0, y0, x1, y1], i) => arr.set([x0 * k, y0 * k, zs, x1 * k, y1 * k, zs], 6 * i));
        curve.geometry.dispose();
        curve.geometry = new THREE.BufferGeometry();
        curve.geometry.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      }
    };
  });

  const [lo, hi] = preset.range;

  return (
    <DemoFrame>
      <div
        ref={containerRef}
        className="w-full touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`The level surface ${preset.formula} = c, drawn in 3D.`}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(c, 2)} label="level c" tone="cyan" />
          <DemoStat value={mesh.triangles.toLocaleString('en-US')} label="triangles (marching tetrahedra)" />
          <DemoStat
            value={fmt(area, 2)}
            label={preset.id === 'sphere' ? `surface area (exact 4πc = ${fmt(4 * Math.PI * c, 2)})` : 'surface area inside the box'}
          />
        </div>
        <DemoCallout tone="cyan">{preset.describe(c)}</DemoCallout>
        <OptionGroup
          aria-label="Function"
          value={presetId}
          onValueChange={(id) => {
            const p = PRESETS.find((q) => q.id === id)!;
            setPresetId(id);
            setC(p.start);
            setS(0);
          }}
          options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
        />
        <p className="font-mono text-xs text-muted-foreground">f(x, y, z) = {preset.formula}</p>
        <LabeledSlider
          label="Level c"
          tone="cyan"
          value={c}
          displayValue={fmt(c, 2)}
          min={lo}
          max={hi}
          step={(hi - lo) / 200}
          onValueChange={setC}
        />
        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton pressed={slice} onPressedChange={setSlice} tone="amber">
            Slice open at z = s
          </ToggleButton>
          {slice && (
            <LabeledSlider
              className="min-w-[200px] flex-1"
              label="Slice height s"
              tone="amber"
              value={s}
              displayValue={fmt(s, 2)}
              min={-preset.H}
              max={preset.H}
              step={preset.H / 100}
              onValueChange={setS}
            />
          )}
        </div>
        <DemoNote>
          Blue faces look towards larger f (the direction of the gradient), amber faces towards smaller f.
          The function is sampled once on a {N + 1}³ grid; each slider move re-runs marching tetrahedra on
          those samples, so the surface is exact at the grid’s edges and linear in between. The slice cuts
          away everything above z = s and draws the level curve f(x, y, s) = c in yellow.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
