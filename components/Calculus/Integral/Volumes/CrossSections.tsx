'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { axesGroup, clearGroup, lineFromPoints, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import {
  crossSectionSum,
  crossSectionVolume,
  cylinderMinusConeSliceArea,
  hemisphereSliceArea,
  sectionArea,
  type SectionShape,
} from '@/lib/calculus/volumes';
import { latheAboutZ, ringProfile } from './revolve';

/**
 * Volumes by cross-sections, and Cavalieri’s principle. A base region lies on
 * the floor; standing on each of its vertical strips is a square, an
 * equilateral triangle or a semicircle, and the slabs add up to ∫A(x) dx.
 * Then two stacks of coins, one straight and one sheared: the same slices at
 * every height, so the same volume. Archimedes’ version: a hemisphere and a
 * cylinder with a cone scooped out have equal slices at every height, so a
 * hemisphere holds two thirds of its cylinder.
 */

const HEIGHT = 440;
const SLAB = 0x818cf8;
const PICK = 0xfbbf24;
const FLOOR = 0x6366f1;
const GHOST = 0x38bdf8;

type Mode = 'sections' | 'coins' | 'archimedes';
type BaseId = 'disc' | 'triangle' | 'lens';
type Lean = 'lean' | 'wave';

interface Base {
  id: BaseId;
  label: string;
  a: number;
  b: number;
  lower: (x: number) => number;
  upper: (x: number) => number;
}

const BASES: Base[] = [
  {
    id: 'disc', label: 'Disc', a: -1.5, b: 1.5,
    lower: (x) => -Math.sqrt(Math.max(0, 2.25 - x * x)),
    upper: (x) => Math.sqrt(Math.max(0, 2.25 - x * x)),
  },
  {
    id: 'triangle', label: 'Triangle', a: 0, b: 3,
    lower: (x) => -1.5 * (1 - x / 3),
    upper: (x) => 1.5 * (1 - x / 3),
  },
  {
    id: 'lens', label: 'Between curves', a: -Math.sqrt(2.2 / 0.8), b: Math.sqrt(2.2 / 0.8),
    lower: (x) => 0.5 * x * x - 1,
    upper: (x) => 1.2 - 0.3 * x * x,
  },
];

const SHAPES: { value: SectionShape; label: string; formula: string }[] = [
  { value: 'square', label: 'Squares', formula: 'A = w²' },
  { value: 'triangle', label: 'Equilateral triangles', formula: 'A = (√3/4)w²' },
  { value: 'semicircle', label: 'Semicircles', formula: 'A = πw²/8' },
];

/** The cross-section of width w standing on the floor, as a 2D shape in (across, up). */
function sectionShape(shape: SectionShape, w: number): THREE.Shape {
  const s = new THREE.Shape();
  if (shape === 'square') {
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(w / 2, w);
    s.lineTo(-w / 2, w);
  } else if (shape === 'triangle') {
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(0, (Math.sqrt(3) / 2) * w);
  } else {
    s.moveTo(w / 2, 0);
    for (let i = 1; i <= 32; i++) {
      const t = (Math.PI * i) / 32;
      s.lineTo((w / 2) * Math.cos(t), (w / 2) * Math.sin(t));
    }
  }
  s.closePath();
  return s;
}

/** Extruded shape → world: across ↦ y, up ↦ z, extrusion ↦ x (a proper rotation). */
const SLAB_BASIS = new THREE.Matrix4().makeBasis(
  new THREE.Vector3(0, 1, 0),
  new THREE.Vector3(0, 0, 1),
  new THREE.Vector3(1, 0, 0)
);

export function CrossSections() {
  const [mode, setMode] = useState<Mode>('sections');
  const [baseId, setBaseId] = useState<BaseId>('disc');
  const [shape, setShape] = useState<SectionShape>('square');
  const [n, setN] = useState(12);
  const [pick, setPick] = useState(0.5);
  const [shear, setShear] = useState(1.2);
  const [lean, setLean] = useState<Lean>('lean');
  const [coins, setCoins] = useState(16);
  const [level, setLevel] = useState(0.45);

  const base = BASES.find((b) => b.id === baseId)!;
  const width = useMemo(() => (x: number) => Math.max(0, base.upper(x) - base.lower(x)), [base]);
  const exact = useMemo(() => crossSectionVolume(width, base.a, base.b, shape), [width, base, shape]);
  const approx = useMemo(() => crossSectionSum(width, base.a, base.b, shape, n), [width, base, shape, n]);
  const dx = (base.b - base.a) / n;
  const index = Math.min(n - 1, Math.max(0, Math.floor(pick * n)));
  const xs = base.a + (index + 0.5) * dx;
  const ws = width(xs);

  // Archimedes: hemisphere and cylinder minus cone of radius R
  const R = 1.5;
  const zLevel = level * R;
  const coinH = R / coins;

  const paramsRef = useRef({ mode, base, shape, n, index, shear, lean, coins, zLevel });
  paramsRef.current = { mode, base, shape, n, index, shear, lean, coins, zLevel };
  const buildRef = useRef<((resetCamera: boolean) => void) | null>(null);
  const lastMode = useRef<Mode>(mode);

  const containerRef = useThreeScene(
    { height: HEIGHT, cameraPosition: [3.5, -6.5, 4.5], target: [0, 0, 0.6], maxDistance: 40 },
    ({ scene, camera, controls }) => {
      const root = new THREE.Group();
      scene.add(root);

      const build = (resetCamera: boolean) => {
        const p = paramsRef.current;
        clearGroup(root);
        const slab = new THREE.MeshPhongMaterial({ color: SLAB, flatShading: true, shininess: 30, side: THREE.DoubleSide });
        const pickMat = new THREE.MeshPhongMaterial({
          color: PICK, flatShading: true, shininess: 50, emissive: 0x3b2a05, side: THREE.DoubleSide,
        });

        if (p.mode === 'sections') {
          const b = p.base;
          root.add(axesGroup({ size: [Math.max(Math.abs(b.a), b.b) + 0.6, 2.2, 3.4], grid: false }));
          // the base on the floor
          const N = 120;
          const outline: [number, number, number][] = [];
          for (let i = 0; i <= N; i++) {
            const x = b.a + ((b.b - b.a) * i) / N;
            outline.push([x, b.lower(x), 0.002]);
          }
          for (let i = N; i >= 0; i--) {
            const x = b.a + ((b.b - b.a) * i) / N;
            outline.push([x, b.upper(x), 0.002]);
          }
          outline.push(outline[0]);
          root.add(
            new THREE.Mesh(
              new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)))),
              new THREE.MeshBasicMaterial({ color: FLOOR, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })
            )
          );
          root.add(lineFromPoints(outline, 0x38bdf8, 0.95));
          // the slabs
          const dxs = (b.b - b.a) / p.n;
          const depth = dxs * (p.n > 1 ? 0.9 : 1);
          for (let i = 0; i < p.n; i++) {
            const x = b.a + (i + 0.5) * dxs;
            const w = b.upper(x) - b.lower(x);
            if (w <= 1e-6) continue;
            const g = new THREE.ExtrudeGeometry(sectionShape(p.shape, w), { depth, bevelEnabled: false, steps: 1, curveSegments: 32 });
            g.applyMatrix4(SLAB_BASIS);
            g.translate(x - depth / 2, (b.upper(x) + b.lower(x)) / 2, 0);
            root.add(new THREE.Mesh(g, i === p.index ? pickMat : slab));
          }
        } else if (p.mode === 'coins') {
          const H = 3;
          const r = 1;
          const t = H / p.coins;
          const offset = (z: number) =>
            p.lean === 'lean' ? p.shear * (z / H) : p.shear * 0.6 * Math.sin((2 * Math.PI * z) / H);
          for (let j = 0; j < p.coins; j++) {
            const z0 = j * t;
            const z1 = z0 + t * 0.92;
            const zm = (z0 + z1) / 2;
            const left = new THREE.Mesh(latheAboutZ(ringProfile(0, r, z0, z1), 48), j % 2 ? slab : pickMat);
            left.position.x = -1.9;
            const right = new THREE.Mesh(latheAboutZ(ringProfile(0, r, z0, z1), 48), j % 2 ? slab : pickMat);
            right.position.x = 1.9 + offset(zm);
            root.add(left, right);
          }
          const a = textSprite('straight', { size: 0.3 });
          a.position.set(-2.3, 0, -0.4);
          const c = textSprite('sheared', { size: 0.3 });
          c.position.set(1.5, 0, -0.4);
          root.add(a, c);
          root.add(lineFromPoints([[-4, 0, 0], [4.5, 0, 0]], 0x94a3b8, 0.5));
        } else {
          const H = R;
          const t = H / p.coins;
          const left = new THREE.Group();
          left.position.x = -2;
          const right = new THREE.Group();
          right.position.x = 2;
          root.add(left, right);
          // ghost surfaces: the hemisphere, and the cylinder with its cone
          const ghost = new THREE.MeshPhongMaterial({
            color: GHOST, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, shininess: 80,
          });
          const dome: [number, number][] = Array.from({ length: 49 }, (_, i) => {
            const th = (Math.PI / 2) * (i / 48);
            return [R * Math.cos(th), R * Math.sin(th)];
          });
          left.add(new THREE.Mesh(latheAboutZ(dome, 72), ghost));
          right.add(new THREE.Mesh(latheAboutZ([[R, 0], [R, H]], 72), ghost));
          right.add(new THREE.Mesh(latheAboutZ([[0, 0], [R, H]], 72), ghost));
          // the coins: disks under the dome, rings between cone and cylinder
          for (let j = 0; j < p.coins; j++) {
            const z0 = j * t;
            const z1 = z0 + t * 0.9;
            const zm = (j + 0.5) * t;
            const rDisk = Math.sqrt(Math.max(0, R * R - zm * zm));
            const isPick = Math.min(p.coins - 1, Math.floor(p.zLevel / t)) === j;
            left.add(new THREE.Mesh(latheAboutZ(ringProfile(0, rDisk, z0, z1), 64), isPick ? pickMat : slab));
            right.add(new THREE.Mesh(latheAboutZ(ringProfile(zm, R, z0, z1), 64), isPick ? pickMat : slab));
          }
          // the cutting plane at the chosen height
          const plane = new THREE.Mesh(
            new THREE.PlaneGeometry(8, 3.6),
            new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false })
          );
          plane.position.z = p.zLevel;
          root.add(plane);
          root.add(
            lineFromPoints([[-4, -1.8, p.zLevel], [4, -1.8, p.zLevel], [4, 1.8, p.zLevel], [-4, 1.8, p.zLevel], [-4, -1.8, p.zLevel]], 0xfde68a, 0.5)
          );
          const a = textSprite('hemisphere', { size: 0.3 });
          a.position.set(-2.8, 0, -0.4);
          const c = textSprite('cylinder − cone', { size: 0.3 });
          c.position.set(1.0, 0, -0.4);
          root.add(a, c);
          root.add(lineFromPoints([[-4, 0, 0], [4, 0, 0]], 0x94a3b8, 0.5));
        }

        if (resetCamera) {
          const target = p.mode === 'sections' ? new THREE.Vector3((p.base.a + p.base.b) / 2, 0, 0.7) : new THREE.Vector3(0, 0, p.mode === 'coins' ? 1.4 : 0.7);
          controls.target.copy(target);
          camera.position.copy(target).add(p.mode === 'sections' ? new THREE.Vector3(3.2, -5.8, 3.6) : new THREE.Vector3(0.6, -7.8, 3.2));
          controls.update();
        }
      };
      buildRef.current = build;
      build(true);
    }
  );

  useEffect(() => {
    const reset = lastMode.current !== mode;
    lastMode.current = mode;
    buildRef.current?.(reset);
  }, [mode, base, shape, n, index, shear, lean, coins, zLevel]);

  const shapeInfo = SHAPES.find((s) => s.value === shape)!;
  const coinVolume = Math.PI * 1 * (3 / coins);
  const hemiCoins = useMemo(() => {
    let s = 0;
    for (let j = 0; j < coins; j++) s += hemisphereSliceArea(R, (j + 0.5) * coinH) * coinH;
    return s;
  }, [coins, coinH]);
  const ringCoins = useMemo(() => {
    let s = 0;
    for (let j = 0; j < coins; j++) s += cylinderMinusConeSliceArea(R, (j + 0.5) * coinH) * coinH;
    return s;
  }, [coins, coinH]);

  return (
    <DemoFrame>
      <div
        ref={containerRef}
        role="img"
        aria-label={
          mode === 'sections'
            ? `${n} slabs with ${shapeInfo.label.toLowerCase()} for cross-sections standing on a ${base.label.toLowerCase()}`
            : mode === 'coins'
              ? `Two stacks of ${coins} coins, one straight and one sheared`
              : `A hemisphere and a cylinder with a cone removed, each cut into ${coins} slices`
        }
        className="w-full"
        style={{ height: HEIGHT }}
      />
      <DemoControls>
        <OptionGroup<Mode>
          aria-label="Mode"
          value={mode}
          onValueChange={setMode}
          options={[
            { value: 'sections', label: 'Known cross-sections' },
            { value: 'coins', label: 'Cavalieri’s coins' },
            { value: 'archimedes', label: 'Archimedes’ hemisphere' },
          ]}
        />
        {mode === 'sections' && (
          <>
            <div className="flex flex-wrap gap-3">
              <OptionGroup<BaseId>
                aria-label="Base region"
                value={baseId}
                onValueChange={setBaseId}
                options={BASES.map((b) => ({ value: b.id, label: b.label }))}
              />
              <OptionGroup<SectionShape>
                aria-label="Cross-section shape"
                value={shape}
                onValueChange={setShape}
                options={SHAPES.map((s) => ({ value: s.value, label: s.label }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={n} label="slabs" />
              <DemoStat value={approx.toFixed(5)} label="∑ A(xᵢ)Δx" />
              <DemoStat value={exact.toFixed(5)} label="exact ∫A(x) dx" />
              <DemoStat value={sectionArea(shape, ws).toFixed(4)} label={`highlighted slab: ${shapeInfo.formula}`} />
            </div>
            <DemoCallout>
              At x = {xs.toFixed(3)} the base is w = {ws.toFixed(3)} wide, so the cross-section standing there has area{' '}
              {shapeInfo.formula.replace('A = ', '')} = {sectionArea(shape, ws).toFixed(4)}. Multiply by the thickness Δx ={' '}
              {dx.toFixed(3)} and add up all {n} slabs: {approx.toFixed(4)}, against the exact {exact.toFixed(4)}.
              {baseId === 'disc' && shape === 'semicircle' && ' Semicircles on the diameters of a disc build half a ball: 2πr³/3.'}
            </DemoCallout>
            <div className="grid gap-4 sm:grid-cols-2">
              <LabeledSlider label="Number of slabs N" value={n} min={1} max={60} onValueChange={setN} />
              <LabeledSlider
                label="Highlighted slab"
                value={index + 1}
                min={1}
                max={n}
                onValueChange={(v) => setPick((v - 0.5) / n)}
                displayValue={`x = ${xs.toFixed(2)}`}
              />
            </div>
          </>
        )}
        {mode === 'coins' && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={coins} label="coins per stack" />
              <DemoStat value={coinVolume.toFixed(4)} label="each coin, πr²·t" />
              <DemoStat value={(coinVolume * coins).toFixed(4)} label="straight stack" />
              <DemoStat value={(coinVolume * coins).toFixed(4)} label="sheared stack" />
            </div>
            <DemoCallout>
              However you push the right-hand stack, every coin keeps its size, so at every height the two stacks have
              the same cross-section, a disc of area π, and the same volume 3π ≈ {(3 * Math.PI).toFixed(4)}. Let the coins
              get thinner and the stacks become smooth solids: a cylinder and a slanted (or wavy) cylinder of equal volume.
            </DemoCallout>
            <div className="flex flex-wrap gap-3">
              <OptionGroup<Lean>
                aria-label="How to shear the stack"
                value={lean}
                onValueChange={setLean}
                options={[
                  { value: 'lean', label: 'Lean' },
                  { value: 'wave', label: 'Wave' },
                ]}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <LabeledSlider label="Shear" value={shear} min={-2} max={2} step={0.01} onValueChange={setShear} displayValue={shear.toFixed(2)} />
              <LabeledSlider label="Coins per stack" value={coins} min={4} max={48} onValueChange={setCoins} />
            </div>
          </>
        )}
        {mode === 'archimedes' && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={hemisphereSliceArea(R, zLevel).toFixed(4)} label="hemisphere slice π(R² − z²)" />
              <DemoStat value={cylinderMinusConeSliceArea(R, zLevel).toFixed(4)} label="ring slice π(R² − z²)" />
              <DemoStat value={`${hemiCoins.toFixed(4)} / ${ringCoins.toFixed(4)}`} label={`the two stacks of ${coins} coins`} />
              <DemoStat value={((2 / 3) * Math.PI * R ** 3).toFixed(4)} label="both volumes: (2/3)πR³" />
            </div>
            <DemoCallout>
              At height z = {zLevel.toFixed(3)} the hemisphere’s slice is a disc of radius √(R² − z²) ={' '}
              {Math.sqrt(R * R - zLevel * zLevel).toFixed(3)}, area π(R² − z²). The other slice is a ring from the cone
              (radius z) out to the cylinder (radius R): area πR² − πz², the same number. Equal slices at every height
              mean equal volumes, so the hemisphere is the cylinder πR³ minus the cone πR³/3: (2/3)πR³.
            </DemoCallout>
            <div className="grid gap-4 sm:grid-cols-2">
              <LabeledSlider
                label="Slice height z"
                value={level}
                min={0}
                max={0.999}
                step={0.001}
                onValueChange={setLevel}
                displayValue={`${zLevel.toFixed(2)} of R = ${R}`}
              />
              <LabeledSlider label="Coins per stack" value={coins} min={4} max={48} onValueChange={setCoins} />
            </div>
          </>
        )}
        <DemoNote>
          Drag to orbit. Slabs and coins take the cross-section at the middle of their thickness and are drawn with small
          gaps so they read as separate pieces; the sums use their full thickness.
          {mode === 'archimedes' && ' The two coin sums agree exactly for every N, because the slices agree at every height.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
