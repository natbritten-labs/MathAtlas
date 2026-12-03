'use client';

import React, { useRef, useState } from 'react';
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
  ToggleButton,
} from '@/components/shared/DemoControls';
import { INK } from '../../shared/plot';
import { arrowMesh, axesGroup, clearGroup, setArrow, textSprite, tubeFromPoints, useThreeScene } from '../../shared/three';
import { type SpaceCurveFn, centreOfCurvature, frenet } from '@/lib/calculus/curves';
import { add, scale } from '@/lib/calculus/vectors';
import { dotMesh, dynamicLine, fmt, polygonMesh, setLine, setPolygon } from '../sceneKit';

/**
 * A point rides a space curve carrying its Frenet frame: T along the motion,
 * N towards the inside of the bend, B = T × N perpendicular to both. The
 * osculating circle, the best-fitting circle at the point, lies in the
 * plane of T and N; curvature measures how fast T turns, torsion how fast
 * that plane twists.
 */

const HEIGHT = 460;
const B_COLOR = '#34d399';
const HELIX_A = 1.5;
const HELIX_B = 0.3;
const VIV = 1.4;

interface Preset {
  id: string;
  label: string;
  r: SpaceCurveFn;
  range: [number, number];
  formula: string;
}

const PRESETS: Preset[] = [
  {
    id: 'helix',
    label: 'Helix',
    r: (t) => [HELIX_A * Math.cos(t), HELIX_A * Math.sin(t), HELIX_B * t],
    range: [-3 * Math.PI, 3 * Math.PI],
    formula: 'r(t) = (1.5 cos t, 1.5 sin t, 0.3t)',
  },
  {
    id: 'trefoil',
    label: 'Trefoil knot',
    r: (t) => [
      0.85 * (Math.sin(t) + 2 * Math.sin(2 * t)),
      0.85 * (Math.cos(t) - 2 * Math.cos(2 * t)),
      -0.85 * Math.sin(3 * t),
    ],
    range: [0, 2 * Math.PI],
    formula: 'r(t) = 0.85 (sin t + 2 sin 2t, cos t − 2 cos 2t, −sin 3t)',
  },
  {
    id: 'cubic',
    label: 'Twisted cubic',
    r: (t) => [t, t * t, t * t * t],
    range: [-1.35, 1.35],
    formula: 'r(t) = (t, t², t³)',
  },
  {
    id: 'coaster',
    label: 'Roller coaster',
    r: (t) => [3 * Math.cos(t), 2.2 * Math.sin(t), 0.9 * Math.sin(3 * t) + 0.35 * Math.cos(5 * t)],
    range: [0, 2 * Math.PI],
    formula: 'r(t) = (3 cos t, 2.2 sin t, 0.9 sin 3t + 0.35 cos 5t)',
  },
  {
    id: 'viviani',
    label: 'Viviani’s curve',
    r: (t) => [VIV * Math.cos(t), VIV * Math.sin(t), 2 * VIV * Math.sin(t / 2)],
    range: [-2 * Math.PI, 2 * Math.PI],
    formula: 'r(t) = (1.4 cos t, 1.4 sin t, 2.8 sin(t/2))',
  },
];

interface Readout {
  t: number;
  speed: number;
  kappa: number;
  tau: number;
}

export function FrenetFrame() {
  const [presetId, setPresetId] = useState('helix');
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [showCircle, setShowCircle] = useState(true);
  const [showPlane, setShowPlane] = useState(false);
  const preset = PRESETS.find((p) => p.id === presetId)!;
  const [readout, setReadout] = useState<Readout>(() => ({ t: 0, speed: 0, kappa: 0, tau: 0 }));
  const tRef = useRef(0);
  const stateRef = useRef({ preset, playing, speed, showCircle, showPlane });
  stateRef.current = { preset, playing, speed, showCircle, showPlane };

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [7.5, -7, 5], target: [0, 0, 0] }, ({ scene }) => {
    scene.add(axesGroup({ size: 3.4, gridStep: 1 }));
    const curveGroup = new THREE.Group();
    const ghosts = new THREE.Group();
    scene.add(curveGroup, ghosts);

    const point = dotMesh('#f8fafc', 0.1);
    const arrowT = arrowMesh(INK.df, 0.04);
    const arrowN = arrowMesh(INK.ddf, 0.04);
    const arrowB = arrowMesh(B_COLOR, 0.04);
    const labelT = textSprite('T', { color: INK.df, size: 0.32 });
    const labelN = textSprite('N', { color: INK.ddf, size: 0.32 });
    const labelB = textSprite('B', { color: B_COLOR, size: 0.32 });
    const circle = dynamicLine(161, '#e2e8f0', { opacity: 0.85 });
    const radius = dynamicLine(2, '#e2e8f0', { dashed: true, dash: 0.07, opacity: 0.6 });
    const centre = dotMesh('#e2e8f0', 0.05);
    const plane = polygonMesh(4, INK.ddf, 0.16);
    scene.add(point, arrowT, arrowN, arrowB, labelT, labelN, labelB, circle, radius, centre, plane);

    let built: Preset | null = null;
    let frames = 0;
    const circlePts: [number, number, number][] = Array.from({ length: 161 }, () => [0, 0, 0]);

    return (_time, dt) => {
      const s = stateRef.current;
      const p = s.preset;
      const [t0, t1] = p.range;
      if (built !== p) {
        built = p;
        clearGroup(curveGroup);
        clearGroup(ghosts);
        const pts: [number, number, number][] = [];
        for (let i = 0; i <= 500; i++) pts.push(p.r(t0 + ((t1 - t0) * i) / 500));
        curveGroup.add(tubeFromPoints(pts, INK.f, 0.035));
        if (p.id === 'viviani') {
          // Viviani’s curve is where a sphere meets a cylinder through its centre
          const sphere = new THREE.Mesh(
            new THREE.SphereGeometry(2 * VIV, 36, 24),
            new THREE.MeshBasicMaterial({ color: '#64748b', wireframe: true, transparent: true, opacity: 0.12 })
          );
          sphere.position.set(-VIV, 0, 0);
          const cylinder = new THREE.Mesh(
            new THREE.CylinderGeometry(VIV, VIV, 6, 36, 6, true),
            new THREE.MeshBasicMaterial({ color: '#818cf8', wireframe: true, transparent: true, opacity: 0.12 })
          );
          cylinder.rotation.x = Math.PI / 2;
          ghosts.add(sphere, cylinder);
        }
        if (tRef.current < t0 || tRef.current > t1) tRef.current = t0 + 0.3 * (t1 - t0);
      }
      if (s.playing) {
        tRef.current += (dt * s.speed * (t1 - t0)) / 14;
        if (tRef.current > t1) tRef.current = t0 + (tRef.current - t1);
      }
      const t = tRef.current;
      const f = frenet(p.r, t);
      const at = { x: f.point[0], y: f.point[1], z: f.point[2] };
      point.position.set(at.x, at.y, at.z);
      const L = 1.1;
      const V = (v: [number, number, number]) => ({ x: v[0] * L, y: v[1] * L, z: v[2] * L });
      setArrow(arrowT, at, V(f.T), 0.2);
      setArrow(arrowN, at, V(f.N), 0.2);
      setArrow(arrowB, at, V(f.B), 0.2);
      labelT.position.set(...add(f.point, scale(f.T, L + 0.22)));
      labelN.position.set(...add(f.point, scale(f.N, L + 0.22)));
      labelB.position.set(...add(f.point, scale(f.B, L + 0.22)));
      const flat = f.curvature < 1e-6;
      arrowN.visible = arrowB.visible = labelN.visible = labelB.visible = !flat;

      const c = centreOfCurvature(f);
      const R = 1 / f.curvature;
      const circleOn = s.showCircle && !!c && R < 25;
      circle.visible = radius.visible = centre.visible = circleOn;
      if (circleOn && c) {
        for (let i = 0; i <= 160; i++) {
          const a = (2 * Math.PI * i) / 160;
          const ca = Math.cos(a) * R;
          const sa = Math.sin(a) * R;
          for (let k = 0; k < 3; k++) circlePts[i][k] = c[k] - ca * f.N[k] + sa * f.T[k];
        }
        setLine(circle, circlePts);
        setLine(radius, [f.point, c]);
        centre.position.set(...c);
      }
      plane.visible = s.showPlane && !flat;
      if (plane.visible) {
        const h = 1.3;
        const corner = (a: number, b: number) => add(f.point, add(scale(f.T, a), scale(f.N, b)));
        setPolygon(plane, [corner(-h, -h * 0.6), corner(h, -h * 0.6), corner(h, h * 1.4), corner(-h, h * 1.4)]);
      }
      if (frames++ % 6 === 0) setReadout({ t, speed: f.speed, kappa: f.curvature, tau: f.torsion });
    };
  });

  const [t0, t1] = preset.range;
  const R = readout.kappa > 1e-9 ? 1 / readout.kappa : Infinity;
  const helix = preset.id === 'helix';

  return (
    <DemoFrame>
      <div
        ref={containerRef}
        className="w-full touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`A point moving along the ${preset.label.toLowerCase()} carrying its tangent, normal and binormal vectors, with the osculating circle.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(readout.speed, 3)} label="speed |r′(t)|" />
          <DemoStat value={fmt(readout.kappa, 3)} label="curvature κ = |r′ × r″| / |r′|³" tone="amber" />
          <DemoStat value={fmt(R, 2)} label="radius of the osculating circle 1/κ" />
          <DemoStat value={fmt(readout.tau, 3)} label="torsion τ = (r′ × r″)·r‴ / |r′ × r″|²" tone="emerald" />
        </div>
        <DemoCallout>
          {helix
            ? 'On a helix the speed, curvature and torsion never change: every piece of a helix is congruent to every other. The osculating circle has radius (a² + b²)/a, larger than the cylinder the helix winds round.'
            : Math.abs(readout.tau) < 0.02
              ? 'The torsion is nearly zero here: for a moment the curve stays in its osculating plane, as a flat curve would.'
              : readout.tau > 0
                ? 'τ > 0: the curve twists out of its osculating plane in the direction of B, like a right-handed screw.'
                : 'τ < 0: the curve twists out of its osculating plane against B, like a left-handed screw.'}
        </DemoCallout>
        <OptionGroup
          aria-label="Curve"
          value={presetId}
          onValueChange={(id) => {
            setPresetId(id);
            const p = PRESETS.find((q) => q.id === id)!;
            tRef.current = p.range[0] + 0.3 * (p.range[1] - p.range[0]);
          }}
          options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
        />
        <p className="font-mono text-xs text-muted-foreground">{preset.formula}</p>
        <LabeledSlider
          label="Position along the curve, t"
          value={Math.min(t1, Math.max(t0, readout.t))}
          displayValue={fmt(readout.t, 2)}
          min={t0}
          max={t1}
          step={(t1 - t0) / 1000}
          onValueChange={(t) => {
            setPlaying(false);
            tRef.current = t;
          }}
        />
        <LabeledSlider label="Speed of play" value={speed} min={0.25} max={3} step={0.25} onValueChange={setSpeed} displayValue={`${speed}×`} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ToggleButton pressed={showCircle} onPressedChange={setShowCircle}>
            Osculating circle
          </ToggleButton>
          <ToggleButton pressed={showPlane} onPressedChange={setShowPlane} tone="amber">
            Osculating plane
          </ToggleButton>
        </div>
        <DemoNote>
          <span style={{ color: INK.df }}>T</span>, <span style={{ color: INK.ddf }}>N</span> and{' '}
          <span style={{ color: B_COLOR }}>B</span> are unit vectors; the curve is played at a constant
          rate in t, so the speed readout changes where the parametrisation hurries or dawdles. Derivatives
          are computed by five-point finite differences.
          {helix &&
            ` For this helix the exact values are κ = a/(a² + b²) = ${fmt(HELIX_A / (HELIX_A ** 2 + HELIX_B ** 2), 3)} and τ = b/(a² + b²) = ${fmt(HELIX_B / (HELIX_A ** 2 + HELIX_B ** 2), 3)}.`}
          {preset.id === 'viviani' && ' Viviani’s curve is the intersection of a sphere with a cylinder that passes through its centre.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
