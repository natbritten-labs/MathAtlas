'use client';

import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { useAnimationFrame, ramp } from '../../shared/plot';
import { axesGroup, textSprite, useThreeScene } from '../../shared/three';
import {
  cylindrical,
  cylindricalBoxVolume,
  cylindricalElement,
  shellSums,
  spherical,
  sphericalBoxVolume,
  sphericalElement,
} from '@/lib/calculus/changeOfVariables';
import { dotMesh, fmt, polygonMesh, setPolygon } from '../sceneKit';
import { dynamicTube, setTube } from '../landscape';

/**
 * Coordinates in space and their volume elements. In spherical mode three
 * sliders move a point by ρ, θ and φ; the sphere ρ = const, the half-plane
 * θ = const and the cone φ = const through it are drawn translucently, and
 * a small spherical box at the point has its three edges dρ, ρ dφ and
 * ρ sin φ dθ highlighted: its volume is close to ρ² sin φ dρ dφ dθ.
 * Cylindrical mode does the same with r, θ, z and the box r dr dθ dz.
 * “Build a ball” stacks spherical shells, each about 4πρ² dρ, and adds
 * their volumes up to 4πR³/3.
 */

const HEIGHT = 440;
const M = 6; // box face resolution
const EDGE_PTS = 20;
const MAX_SHELLS = 24;
const C_A = '#38bdf8'; // first coordinate edge
const C_B = '#f472b6';
const C_C = '#34d399';
const BOX = '#fbbf24';

type Mode = 'spherical' | 'cylindrical' | 'ball';
type P3 = [number, number, number];

export function SphericalCoordinates() {
  const [mode, setMode] = useState<Mode>('spherical');
  const [rho, setRho] = useState(1.8);
  const [theta, setTheta] = useState(0.7);
  const [phi, setPhi] = useState(0.9);
  const [r, setR] = useState(1.5);
  const [z, setZ] = useState(0.4);
  const [size, setSize] = useState(0.6);
  const [R, setBallR] = useState(2);
  const [shells, setShells] = useState(8);
  const [built, setBuilt] = useState(8);
  const [building, setBuilding] = useState(false);

  const dA = 0.4 * size; // dρ or dr
  const dB = 0.4 * size; // dφ (spherical) or dθ (cylindrical)
  const dC = 0.5 * size; // dθ (spherical) or dz (cylindrical)

  const sums = useMemo(() => shellSums(R, shells), [R, shells]);
  const shown = Math.min(shells, Math.max(0, Math.floor(built)));

  useAnimationFrame((dt) => {
    const next = built + dt * Math.max(1.5, shells / 5);
    if (next >= shells) {
      setBuilt(shells);
      setBuilding(false);
    } else setBuilt(next);
  }, building);

  const stateRef = useRef({ mode, rho, theta, phi, r, z, dA, dB, dC, R, shells, shown });
  stateRef.current = { mode, rho, theta, phi, r, z, dA, dB, dC, R, shells, shown };

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [5.4, -6.2, 4.2], target: [0, 0, 0.1] }, ({ scene }) => {
    scene.add(axesGroup({ size: 2.8, grid: false }));
    const translucent = (color: string, opacity = 0.13) =>
      new THREE.MeshPhongMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, shininess: 20 });

    // spherical coordinate surfaces
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), translucent(C_A));
    sphere.rotation.x = Math.PI / 2;
    const halfPlane = polygonMesh(4, C_C, 0.13);
    const coneGeo = new THREE.BufferGeometry();
    const CONE_N = 64;
    coneGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((CONE_N + 2) * 3), 3));
    const coneIdx: number[] = [];
    for (let i = 1; i <= CONE_N; i++) coneIdx.push(0, i, i + 1);
    coneGeo.setIndex(coneIdx);
    const cone = new THREE.Mesh(coneGeo, translucent(C_B));
    // cylindrical coordinate surfaces
    const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 5.2, 48, 1, true), translucent(C_A));
    cylinder.rotation.x = Math.PI / 2;
    const zPlane = polygonMesh(4, C_B, 0.12);
    scene.add(sphere, halfPlane, cone, cylinder, zPlane);

    // the curved box: six faces of (M+1)² vertices each
    const faceVerts = (M + 1) * (M + 1);
    const boxGeo = new THREE.BufferGeometry();
    boxGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6 * faceVerts * 3), 3));
    const boxIdx: number[] = [];
    for (let f = 0; f < 6; f++)
      for (let j = 0; j < M; j++)
        for (let i = 0; i < M; i++) {
          const a = f * faceVerts + j * (M + 1) + i;
          boxIdx.push(a, a + 1, a + M + 2, a, a + M + 2, a + M + 1);
        }
    boxGeo.setIndex(boxIdx);
    const box = new THREE.Mesh(
      boxGeo,
      new THREE.MeshPhongMaterial({ color: BOX, transparent: true, opacity: 0.55, side: THREE.DoubleSide, shininess: 40, depthWrite: false })
    );
    scene.add(box);
    const edges = [dynamicTube(EDGE_PTS, C_A, 0.022), dynamicTube(EDGE_PTS, C_B, 0.022), dynamicTube(EDGE_PTS, C_C, 0.022)];
    scene.add(...edges);
    const point = dotMesh('#f8fafc', 0.06);
    scene.add(point);
    const labelSets: Record<'spherical' | 'cylindrical', THREE.Sprite[]> = {
      spherical: [
        textSprite('dρ', { color: C_A, size: 0.24 }),
        textSprite('ρ dφ', { color: C_B, size: 0.24 }),
        textSprite('ρ sin φ dθ', { color: C_C, size: 0.24 }),
      ],
      cylindrical: [
        textSprite('dr', { color: C_A, size: 0.24 }),
        textSprite('r dθ', { color: C_C, size: 0.24 }),
        textSprite('dz', { color: C_B, size: 0.24 }),
      ],
    };
    scene.add(...labelSets.spherical, ...labelSets.cylindrical);

    // the shells for building a ball, cut open by a quarter wedge
    const shellGroup = new THREE.Group();
    const shellMeshes: THREE.Mesh[] = [];
    const shellGeo = new THREE.SphereGeometry(1, 40, 20, 0, 1.5 * Math.PI);
    for (let k = 0; k < MAX_SHELLS; k++) {
      const m = new THREE.Mesh(shellGeo, translucent('#ffffff', 0.3));
      m.rotation.x = Math.PI / 2;
      m.renderOrder = MAX_SHELLS - k;
      shellMeshes.push(m);
      shellGroup.add(m);
    }
    scene.add(shellGroup);

    let key = '';
    const tmp: P3[] = [];
    for (let i = 0; i < EDGE_PTS; i++) tmp.push([0, 0, 0]);

    return () => {
      const st = stateRef.current;
      const ball = st.mode === 'ball';
      const sph = st.mode === 'spherical';
      sphere.visible = sph;
      cone.visible = sph;
      halfPlane.visible = !ball;
      cylinder.visible = st.mode === 'cylindrical';
      zPlane.visible = st.mode === 'cylindrical';
      box.visible = !ball;
      point.visible = !ball;
      edges.forEach((e) => (e.visible = !ball));
      labelSets.spherical.forEach((s) => (s.visible = sph));
      labelSets.cylindrical.forEach((s) => (s.visible = st.mode === 'cylindrical'));
      shellGroup.visible = ball;

      const next = JSON.stringify([st.mode, st.rho, st.theta, st.phi, st.r, st.z, st.dA, st.R, st.shells, st.shown]);
      if (next === key) return;
      key = next;

      if (ball) {
        const h = st.R / st.shells;
        shellMeshes.forEach((m, k) => {
          m.visible = k < st.shown;
          if (!m.visible) return;
          m.scale.setScalar((k + 1) * h);
          const [cr, cg, cb] = ramp(0.15 + (0.8 * k) / Math.max(1, st.shells - 1));
          const mat = m.material as THREE.MeshPhongMaterial;
          mat.color.setRGB(cr / 255, cg / 255, cb / 255, THREE.SRGBColorSpace);
          mat.opacity = k === st.shown - 1 ? 0.55 : 0.22;
        });
        return;
      }

      // the coordinate map for the box: (a, b, c) = (ρ, φ, θ) or (r, θ, z)
      const map = (a: number, b: number, c: number): P3 => (sph ? spherical(a, c, b) : cylindrical(a, b, c));
      const lo: P3 = sph ? [st.rho, st.phi, st.theta] : [st.r, st.theta, st.z];
      const d: P3 = [st.dA, st.dB, st.dC];
      const pos = boxGeo.getAttribute('position') as THREE.BufferAttribute;
      let v = 0;
      for (let dim = 0; dim < 3; dim++)
        for (const side of [0, 1]) {
          const p = (dim + 1) % 3;
          const q = (dim + 2) % 3;
          for (let j = 0; j <= M; j++)
            for (let i = 0; i <= M; i++) {
              const c: P3 = [0, 0, 0];
              c[dim] = lo[dim] + side * d[dim];
              c[p] = lo[p] + (d[p] * i) / M;
              c[q] = lo[q] + (d[q] * j) / M;
              const [x, y, zz] = map(c[0], c[1], c[2]);
              pos.setXYZ(v++, x, y, zz);
            }
        }
      pos.needsUpdate = true;
      boxGeo.computeVertexNormals();
      boxGeo.computeBoundingSphere();

      // the three edges from the corner, and their labels at the far ends
      const labels = sph ? labelSets.spherical : labelSets.cylindrical;
      for (let e = 0; e < 3; e++) {
        for (let i = 0; i < EDGE_PTS; i++) {
          const c: P3 = [lo[0], lo[1], lo[2]];
          c[e] += (d[e] * i) / (EDGE_PTS - 1);
          tmp[i] = map(c[0], c[1], c[2]);
        }
        setTube(edges[e], tmp);
        const mid = tmp[EDGE_PTS >> 1];
        const outward = new THREE.Vector3(...mid).normalize().multiplyScalar(0.28);
        labels[e].position.set(mid[0] + outward.x, mid[1] + outward.y, mid[2] + outward.z + 0.1);
      }
      // cylindrical colours: dr sky, r dθ emerald, dz pink — match the surfaces they lie in
      if (!sph) {
        (edges[1].material as THREE.MeshPhongMaterial).color.set(C_C);
        (edges[2].material as THREE.MeshPhongMaterial).color.set(C_B);
      } else {
        (edges[1].material as THREE.MeshPhongMaterial).color.set(C_B);
        (edges[2].material as THREE.MeshPhongMaterial).color.set(C_C);
      }
      point.position.set(...map(lo[0], lo[1], lo[2]));

      // coordinate surfaces through the corner
      const L = 2.7;
      const ct = Math.cos(st.theta);
      const s = Math.sin(st.theta);
      setPolygon(halfPlane, [
        [0, 0, -L],
        [L * ct, L * s, -L],
        [L * ct, L * s, L],
        [0, 0, L],
      ]);
      if (sph) {
        sphere.scale.setScalar(st.rho);
        const cp = coneGeo.getAttribute('position') as THREE.BufferAttribute;
        cp.setXYZ(0, 0, 0, 0);
        for (let i = 0; i <= CONE_N; i++) {
          const a = (2 * Math.PI * i) / CONE_N;
          cp.setXYZ(i + 1, ...spherical(L, a, st.phi));
        }
        cp.needsUpdate = true;
        coneGeo.computeVertexNormals();
        coneGeo.computeBoundingSphere();
      } else {
        cylinder.scale.set(st.r, 1, st.r);
        setPolygon(zPlane, [
          [-L, -L, st.z],
          [L, -L, st.z],
          [L, L, st.z],
          [-L, L, st.z],
        ]);
      }
    };
  });

  const sph = mode === 'spherical';
  const exact = sph ? sphericalBoxVolume(rho, dA, phi, dB, dC) : cylindricalBoxVolume(r, dA, dB, dC);
  const approx = sph ? sphericalElement(rho, dA, phi, dB, dC) : cylindricalElement(r, dA, dB, dC);
  const P = sph ? spherical(rho, theta, phi) : cylindrical(r, theta, z);
  const ballExact = (4 / 3) * Math.PI * R ** 3;
  const h = R / shells;
  const partialExact = (4 / 3) * Math.PI * (shown * h) ** 3;
  const partialSum = shown > 0 ? sums[shown - 1] : 0;

  return (
    <DemoFrame>
      <div
        ref={containerRef}
        className="w-full touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={
          mode === 'ball'
            ? 'A ball built from nested spherical shells, cut open so the layers show.'
            : `A point in ${mode} coordinates with its coordinate surfaces and a small coordinate box whose edges are highlighted.`
        }
      />
      <DemoControls>
        <OptionGroup
          aria-label="Coordinates"
          value={mode}
          options={[
            { value: 'spherical', label: 'Spherical (ρ, θ, φ)' },
            { value: 'cylindrical', label: 'Cylindrical (r, θ, z)' },
            { value: 'ball', label: 'Build a ball' },
          ]}
          onValueChange={setMode}
        />
        {mode !== 'ball' ? (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={`(${fmt(P[0], 2)}, ${fmt(P[1], 2)}, ${fmt(P[2], 2)})`} label="the point (x, y, z)" />
              <DemoStat value={exact.toPrecision(4)} label="exact volume of the box" tone="amber" />
              <DemoStat value={approx.toPrecision(4)} label={sph ? 'ρ² sin φ dρ dφ dθ' : 'r dr dθ dz'} tone="purple" />
              <DemoStat value={`${fmt((approx / exact) * 100, 1)}%`} label="element ÷ exact" tone="emerald" />
            </div>
            <DemoCallout>
              {sph ? (
                <>
                  The box’s edges are <span className="text-sky-400">dρ = {fmt(dA, 3)}</span>,{' '}
                  <span className="text-pink-400">ρ dφ = {fmt(rho * dB, 3)}</span> (an arc of a circle of radius ρ) and{' '}
                  <span className="text-emerald-400">ρ sin φ dθ = {fmt(rho * Math.sin(phi) * dC, 3)}</span> (an arc of a
                  circle of radius ρ sin φ, the distance to the z-axis). Their product is the volume element, with
                  stretching factor ρ² sin φ = {fmt(rho * rho * Math.sin(phi), 3)}.{' '}
                  {phi < 0.35 || phi > Math.PI - 0.35
                    ? 'Near the poles sin φ is small: the boxes are thin wedges and the factor collapses towards zero.'
                    : 'Shrink the box and the product of the edges closes in on the exact volume.'}
                </>
              ) : (
                <>
                  The box’s edges are <span className="text-sky-400">dr = {fmt(dA, 3)}</span>,{' '}
                  <span className="text-emerald-400">r dθ = {fmt(r * dB, 3)}</span> and{' '}
                  <span className="text-pink-400">dz = {fmt(dC, 3)}</span>. Only the θ-edge is stretched, by the
                  distance r from the axis: the volume element is r dr dθ dz, polar coordinates with height added.
                </>
              )}
            </DemoCallout>
            <div className="grid gap-3 sm:grid-cols-2">
              {sph ? (
                <LabeledSlider label="ρ (distance from origin)" tone="cyan" value={rho} displayValue={fmt(rho, 2)} min={0.3} max={2.3} step={0.01} onValueChange={setRho} />
              ) : (
                <LabeledSlider label="r (distance from z-axis)" tone="cyan" value={r} displayValue={fmt(r, 2)} min={0.2} max={2.2} step={0.01} onValueChange={setR} />
              )}
              <LabeledSlider label="θ (around the z-axis)" tone="emerald" value={theta} displayValue={`${fmt((theta * 180) / Math.PI, 0)}°`} min={0} max={2 * Math.PI - 0.01} step={0.01} onValueChange={setTheta} />
              {sph ? (
                <LabeledSlider label="φ (down from the north pole)" tone="rose" value={phi} displayValue={`${fmt((phi * 180) / Math.PI, 0)}°`} min={0.02} max={Math.PI - 0.3} step={0.01} onValueChange={setPhi} />
              ) : (
                <LabeledSlider label="z (height)" tone="rose" value={z} displayValue={fmt(z, 2)} min={-1.6} max={1.4} step={0.01} onValueChange={setZ} />
              )}
              <LabeledSlider label="Box size" tone="amber" value={size} displayValue={fmt(size, 2)} min={0.05} max={1} step={0.01} onValueChange={setSize} />
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={`${shown} / ${shells}`} label="shells placed" />
              <DemoStat value={fmt(partialSum, 4)} label="∑ 4πρ̄² Δρ so far" tone="purple" />
              <DemoStat value={fmt(partialExact, 4)} label="exact so far, 4π(kΔρ)³/3" tone="amber" />
              <DemoStat value={fmt(ballExact, 4)} label="4πR³/3" tone="emerald" />
            </div>
            <DemoCallout>
              Each shell is a sphere’s surface, area 4πρ², thickened by Δρ = {fmt(h, 3)}. Adding them up is the
              integral ∫₀ᴿ 4πρ² dρ = 4πR³/3, which is ∭ ρ² sin φ dρ dφ dθ with the angles already done: ∫₀<sup>π</sup> sin φ
              dφ = 2, and θ runs once round, giving 2π. With {shells} shells measured at their middle radius the total is{' '}
              {fmt(sums[shells - 1], 4)}, short by {fmt(ballExact - sums[shells - 1], 4)} = πR³/(3n²): double the
              number of shells and the gap shrinks fourfold.
            </DemoCallout>
            <div className="grid gap-3 sm:grid-cols-2">
              <LabeledSlider label="Radius R" value={R} displayValue={fmt(R, 2)} min={0.5} max={2.4} step={0.01} onValueChange={setBallR} />
              <LabeledSlider
                label="Number of shells n"
                value={shells}
                min={1}
                max={MAX_SHELLS}
                step={1}
                onValueChange={(v) => {
                  setShells(v);
                  setBuilt(v);
                  setBuilding(false);
                }}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <ActionButton
                primary
                onClick={() => {
                  setBuilt(0);
                  setBuilding(true);
                }}
              >
                Build shell by shell
              </ActionButton>
            </div>
          </>
        )}
        <DemoNote>
          Conventions: θ is the angle around the z-axis, as in polar coordinates, and φ is measured down from the
          positive z-axis (many physics books swap the two letters). Drag to orbit the scene. The exact box volume is
          (ρ₂³ − ρ₁³)/3 · (cos φ₁ − cos φ₂) · Δθ in spherical coordinates and (r₂² − r₁²)/2 · Δθ · Δz in cylindrical;
          the volume element is evaluated at the box’s inner corner, the white dot.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
