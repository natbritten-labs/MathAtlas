'use client';

import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { clearGroup, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { formatAbelian } from '@/lib/poincare/groups';
import {
  drawnFraming,
  isSlope,
  KNOTS,
  knotPoints,
  surgeryHomology,
  surgeryName,
  surgeryOrder,
  tubeCurve,
  tubePoint,
  type KnotId,
} from '@/lib/poincare/surgery';
import { GLUE, INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/**
 * Dehn surgery on a knot. The animation runs in three stages: drill out a thickened knot (the tube
 * turns translucent), draw the meridian μ and longitude λ on the boundary torus, then draw the curve
 * p μ + q λ that the new solid torus’s meridian disc is glued to. H₁ is computed by Smith normal form
 * and the order of π₁ by coset enumeration, from ⟨knot group | μᵖ λ^q⟩.
 */

const HEIGHT = 380;
const KNOT_RADIUS = 0.07;
const TUBE_RADIUS = 0.22;
const CURVE_RADIUS = 0.232;
const STAGES = 3;
const STAGE_SECONDS = 2.2;
const MAX_COSETS = 60_000;

const KNOT_OPTIONS: { value: KnotId; label: string }[] = [
  { value: 'unknot', label: 'Unknot' },
  { value: 'trefoil-right', label: 'Right-handed trefoil' },
  { value: 'trefoil-left', label: 'Left-handed trefoil' },
  { value: 'cinquefoil', label: '(2, 5) torus knot' },
];

const PRESETS: { label: string; p: number; q: number }[] = [
  { label: '+1', p: 1, q: 1 },
  { label: '−1', p: -1, q: 1 },
  { label: '0', p: 0, q: 1 },
  { label: '+5', p: 5, q: 1 },
  { label: '5/2', p: 5, q: 2 },
  { label: '1/0', p: 1, q: 0 },
];

const signed = (x: number) => (x < 0 ? `−${-x}` : x > 0 ? `+${x}` : '0');
const slopeText = (p: number, q: number) => (q === 1 ? signed(p) : `${p < 0 ? '−' : ''}${Math.abs(p)}/${q}`);

/** A tube surface round the knot of radius 1, sampled on a grid, for scaling to any radius. */
function tubeGrid(id: KnotId, nT: number, nA: number) {
  const k = KNOTS[id];
  const core: number[] = [];
  const offset: number[] = [];
  for (let i = 0; i <= nT; i++)
    for (let j = 0; j <= nA; j++) {
      const t = (i % nT) / nT;
      const c = tubePoint(k, t, 0, 0);
      const o = tubePoint(k, t, (2 * Math.PI * j) / nA, 1);
      core.push(...c);
      offset.push(o[0] - c[0], o[1] - c[1], o[2] - c[2]);
    }
  const index: number[] = [];
  for (let i = 0; i < nT; i++)
    for (let j = 0; j < nA; j++) {
      const a = i * (nA + 1) + j;
      const b = a + nA + 1;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  return { core, offset, index };
}

function curveMesh(points: [number, number, number][], colour: string, radius: number) {
  const curve = new THREE.CatmullRomCurve3(points.slice(0, -1).map((x) => new THREE.Vector3(...x)), true, 'centripetal');
  return new THREE.Mesh(
    new THREE.TubeGeometry(curve, Math.max(64, points.length), radius, 6, true),
    new THREE.MeshPhongMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.45 })
  );
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export function KnotSurgery() {
  const [knotId, setKnotId] = useState<KnotId>('trefoil-right');
  const [p, setP] = useState(1);
  const [q, setQ] = useState(1);
  const [stage, setStage] = useState(STAGES);
  const [running, setRunning] = useState(false);

  const knot = KNOTS[knotId];
  const valid = isSlope(p, q);
  const result = useMemo(() => {
    if (!valid) return null;
    const h1 = surgeryHomology(knot, p, q);
    const order = surgeryOrder(knot, p, q, MAX_COSETS);
    return { h1: h1 ? formatAbelian(h1) : '—', order, name: surgeryName(knot, p, q, order) };
  }, [knot, p, q, valid]);

  useAnimationLoop((dt) => {
    const next = Math.min(STAGES, stage + dt / STAGE_SECONDS);
    setStage(next);
    if (next >= STAGES) setRunning(false);
  }, running);

  const view = useRef({ knotId, p, q, stage, valid });
  view.current = { knotId, p, q, stage, valid };

  const ref = useThreeScene({ height: HEIGHT, cameraPosition: [0.5, -5.6, 4.4], minDistance: 2.5, maxDistance: 20 }, ({ scene }) => {
    const knotGroup = new THREE.Group();
    const curveGroup = new THREE.Group();
    scene.add(knotGroup, curveGroup);
    const knotMat = new THREE.MeshPhongMaterial({ color: INK.accent, emissive: INK.accent, emissiveIntensity: 0.3, transparent: true, shininess: 60 });
    const tubeMat = new THREE.MeshPhongMaterial({ color: INK.cut, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false, shininess: 40 });
    let tube: { geometry: THREE.BufferGeometry; core: number[]; offset: number[] } | null = null;
    let tubeMesh: THREE.Mesh | null = null;
    let mu: THREE.Mesh | null = null;
    let lambda: THREE.Mesh | null = null;
    let glue: THREE.Mesh | null = null;
    let labels: THREE.Sprite[] = [];
    let seenKnot = '';
    let seenSlope = '';
    let seenRadius = -1;

    const setDraw = (mesh: THREE.Mesh | null, u: number) => {
      if (!mesh) return;
      const count = mesh.geometry.index ? mesh.geometry.index.count : 0;
      mesh.geometry.setDrawRange(0, Math.floor((clamp01(u) * count) / 6) * 6);
      mesh.visible = u > 0;
    };

    return (time) => {
      const v = view.current;
      const k = KNOTS[v.knotId];
      if (v.knotId !== seenKnot) {
        seenKnot = v.knotId;
        seenSlope = '';
        seenRadius = -1;
        clearGroup(knotGroup);
        const pts = knotPoints(k, 600);
        const curve = new THREE.CatmullRomCurve3(pts.slice(0, -1).map((x) => new THREE.Vector3(...x)), true, 'centripetal');
        knotGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 600, KNOT_RADIUS, 10, true), knotMat));
        const grid = tubeGrid(v.knotId, 360, 20);
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(grid.core.length), 3));
        geometry.setIndex(grid.index);
        tube = { geometry, core: grid.core, offset: grid.offset };
        tubeMesh = new THREE.Mesh(geometry, tubeMat);
        knotGroup.add(tubeMesh);
        // μ and λ: fixed for the knot.
        mu = curveMesh(tubeCurve(k, 1, 0, CURVE_RADIUS, 80), INK.surface, 0.022);
        lambda = curveMesh(tubeCurve(k, 0, 1, CURVE_RADIUS, 900), GLUE[2], 0.018);
        knotGroup.add(mu, lambda);
        labels = [textSprite('μ', { color: INK.surface, size: 0.32 }), textSprite('λ', { color: GLUE[2], size: 0.32 })];
        const muAt = tubePoint(k, 0, Math.PI / 2, CURVE_RADIUS + 0.22);
        labels[0].position.set(...muAt);
        const lamAt = tubePoint(k, 0.08, drawnFraming(k) * 2 * Math.PI * -0.08, CURVE_RADIUS + 0.25);
        labels[1].position.set(...lamAt);
        knotGroup.add(...labels);
      }

      // Stage 1: drill. The tube grows from the knot to its full radius and the knot fades.
      const s1 = clamp01(v.stage);
      const radius = KNOT_RADIUS + (TUBE_RADIUS - KNOT_RADIUS) * s1;
      if (tube && Math.abs(radius - seenRadius) > 1e-6) {
        seenRadius = radius;
        const pos = tube.geometry.attributes.position.array as Float32Array;
        for (let i = 0; i < pos.length; i++) pos[i] = tube.core[i] + radius * tube.offset[i];
        tube.geometry.attributes.position.needsUpdate = true;
        tube.geometry.computeVertexNormals();
        tube.geometry.computeBoundingSphere();
      }
      if (tubeMesh) tubeMesh.visible = v.stage > 0.02;
      knotMat.opacity = 1 - 0.7 * s1;
      knotMat.depthWrite = s1 < 0.5;
      tubeMat.opacity = 0.12 + 0.18 * s1;

      // Stage 2: the meridian and longitude.
      const s2 = clamp01(v.stage - 1);
      setDraw(mu, s2);
      setDraw(lambda, s2);
      for (const l of labels) l.visible = s2 >= 1;

      // Stage 3: the gluing curve p μ + q λ.
      const slope = `${v.knotId}:${v.p}/${v.q}:${v.valid}`;
      if (slope !== seenSlope) {
        seenSlope = slope;
        clearGroup(curveGroup);
        glue = null;
        if (v.valid) {
          const turns = Math.abs(v.p - drawnFraming(k) * v.q);
          const n = Math.min(6000, 300 + 700 * v.q + 80 * turns);
          glue = curveMesh(tubeCurve(k, v.p, v.q, CURVE_RADIUS + 0.004, n, 0.6), INK.good, 0.026);
          curveGroup.add(glue);
        }
      }
      const s3 = clamp01(v.stage - 2);
      setDraw(glue, s3);
      if (glue) (glue.material as THREE.MeshPhongMaterial).emissiveIntensity = s3 >= 1 ? 0.45 + 0.25 * Math.sin(time * 3) : 0.45;
    };
  });

  const stageNumber = stage <= 0 ? 0 : Math.min(STAGES, Math.ceil(stage - 1e-9));
  const STAGE_TEXT = [
    'The knot sits in S³. Press Play to operate.',
    'Drill: remove a thin tube round the knot. What is left has a torus for its boundary, shown in yellow.',
    `On that torus: the meridian μ goes once round the tube, and the longitude λ runs once along the knot without winding round it (it links the knot 0 times).`,
    valid
      ? `Glue a solid torus back in so that its meridian disc is glued to the green curve ${p} μ + ${q} λ: ${Math.abs(p)} ${Math.abs(p) === 1 ? 'time' : 'times'} round the tube and ${q} ${q === 1 ? 'time' : 'times'} along the knot. That loop now bounds a disc, so it shrinks.`
      : 'Choose p and q with no common factor to glue the solid torus back.',
  ];

  let verdict = '';
  let tone: 'emerald' | 'amber' | 'rose' | undefined;
  if (!valid) {
    verdict =
      p === 0 && q === 0
        ? 'p = q = 0 is not a curve.'
        : `p and q share a factor, so p μ + q λ is not a single simple loop and cannot be the rim of a disc: “—” until they have no common factor.`;
    tone = 'rose';
  } else if (result) {
    const orderText =
      p === 0
        ? 'H₁ = ℤ is infinite, so π₁ is infinite too.'
        : result.order === null
          ? `Coset enumeration gave up after 60,000 cosets: π₁ is infinite here (for these knots it is known from the geometry of the result).`
          : result.order === 1
            ? 'π₁ is trivial: every loop shrinks.'
            : `π₁ has exactly ${result.order} elements.`;
    verdict = `H₁ is ${result.h1}${p !== 0 ? `, ℤ/|p| as it must be for every knot` : ''}. ${orderText}${result.name ? ` This is ${result.name}.` : ''}`;
    if ((knotId === 'trefoil-right' || knotId === 'trefoil-left') && Math.abs(p) === 1 && q === 1) {
      verdict +=
        result.order === 120
          ? ' Both ±1 surgeries on the trefoil give homology spheres, but only this sign (+1 on the right-handed trefoil, −1 on the left-handed one) gives the finite group of Poincaré’s sphere.'
          : ' Both ±1 surgeries on the trefoil give homology spheres; this sign gives one with an infinite fundamental group. Try the other sign.';
    }
    tone = result.order === 120 ? 'emerald' : p === 0 ? 'amber' : undefined;
  }

  return (
    <DemoFrame>
      <div className="border-b">
        <div ref={ref} className="w-full" style={{ height: HEIGHT }} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Knot" value={knotId} onValueChange={setKnotId} options={KNOT_OPTIONS} />
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && stage >= STAGES) setStage(0);
            setRunning((r) => !r);
          }}
          onStep={() => {
            setRunning(false);
            setStage((s) => (s >= STAGES ? 1 : Math.floor(s + 1e-9) + 1));
          }}
          onReset={() => {
            setRunning(false);
            setStage(0);
          }}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="p: times round the tube" value={p} displayValue={signed(p)} min={-12} max={12} step={1} onValueChange={setP} />
          <LabeledSlider label="q: times along the knot" value={q} min={0} max={6} step={1} onValueChange={setQ} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Surgery coefficient:</span>
          {PRESETS.map((pr) => (
            <ActionButton key={pr.label} size="sm" primary={p === pr.p && q === pr.q} onClick={() => {
                setP(pr.p);
                setQ(pr.q);
              }}>
              {pr.label}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={valid ? slopeText(p, q) : '—'} label="surgery coefficient p/q" />
          <DemoStat value={result ? result.h1 : '—'} label="H₁ (always ℤ/|p|)" />
          <DemoStat value={!result ? '—' : p === 0 ? 'infinite' : result.order === null ? 'gave up' : result.order} label="order of π₁ (coset enumeration)" />
          <DemoStat value={`${stageNumber} of ${STAGES}`} label="stage" />
        </div>
        <DemoCallout>{STAGE_TEXT[stageNumber]}</DemoCallout>
        <DemoCallout tone={tone}>{verdict}</DemoCallout>
        <Legend>
          <Key colour={INK.accent}>the knot</Key>
          <Key colour={INK.cut}>the drilled-out tube’s boundary torus</Key>
          <Key colour={INK.surface}>meridian μ</Key>
          <Key colour={GLUE[2]}>longitude λ</Key>
          <Key colour={INK.good}>p μ + q λ: it bounds the new disc</Key>
        </Legend>
        <DemoNote>
          Conventions: μ links the knot +1 times by the right-hand rule, λ links it 0 times, and p/q surgery glues the new meridian disc to p μ + q λ. 1/0 surgery
          puts the solid torus straight back. On the unknot, p/q surgery gives the lens space L(p, q); on the right-handed trefoil, +1 gives Poincaré’s homology
          sphere, as the computation shows.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
