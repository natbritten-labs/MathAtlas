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
  ToggleButton,
} from '@/components/shared/DemoControls';
import { axesGroup, useThreeScene } from '../../shared/three';
import { type Charge, type Field3, type Surface, type V3, adaptiveFlux, boxFaces, chargeField, sphereAt } from '@/lib/calculus/flux';
import { attachDrag, dotMesh, fmt, hitSphere } from '../sceneKit';
import { FieldArrows, StreakParticles, SurfaceGrid, typicalMagnitude } from './spaceKit';

/**
 * The divergence theorem as Gauss’s law. Point charges (sources sky, sinks
 * rose) fill space with the field F = ∑ q (r − p)/|r − p|³; a closed box or
 * sphere, which the reader drags about and resizes, is coloured by F · n. Its
 * outward flux, integrated numerically over the surface, always equals 4π
 * times the charge inside — the integral of the divergence, which for point
 * charges is concentrated at the charges. Slide the surface across a charge
 * and the flux jumps by 4πq. The smooth preset has div F = 1 everywhere, so
 * the flux is the enclosed volume.
 */

const HEIGHT = 460;
const MAX_CHARGES = 8;
const LIMIT = 2;

type Preset = 'single' | 'dipole' | 'trio' | 'smooth';
type Shape = 'box' | 'sphere';

const PRESETS: Record<Preset, Charge[]> = {
  single: [{ p: [0.3, 0.2, 0.1], q: 1 }],
  dipole: [
    { p: [-0.9, 0, 0], q: 1 },
    { p: [0.9, 0, 0], q: -1 },
  ],
  trio: [
    { p: [-1, 0.6, 0], q: 1 },
    { p: [1, 0.5, 0.3], q: 1 },
    { p: [0, -0.9, -0.2], q: -1.5 },
  ],
  smooth: [],
};

/** The smooth field of the last preset: (x/3 − y, y/3 + x, z/3), divergence exactly 1. */
const smoothPart: Field3 = (x, y, z, out) => {
  out[0] = x / 3 - y;
  out[1] = y / 3 + x;
  out[2] = z / 3;
};

function totalField(charges: readonly Charge[], smooth: boolean): Field3 {
  const C = chargeField(charges);
  if (!smooth) return C;
  const tmp: V3 = [0, 0, 0];
  return (x, y, z, out) => {
    C(x, y, z, out);
    smoothPart(x, y, z, tmp);
    out[0] += tmp[0];
    out[1] += tmp[1];
    out[2] += tmp[2];
  };
}

const insideOf = (shape: Shape, c: V3, size: number) => (p: V3) =>
  shape === 'box'
    ? Math.abs(p[0] - c[0]) < size && Math.abs(p[1] - c[1]) < size && Math.abs(p[2] - c[2]) < size
    : Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) < size;

export function DivergenceTheorem() {
  const [preset, setPreset] = useState<Preset>('dipole');
  const [charges, setCharges] = useState<Charge[]>(PRESETS.dipole);
  const [shape, setShape] = useState<Shape>('sphere');
  const [centre, setCentre] = useState<V3>([-0.6, 0, 0]);
  const [size, setSize] = useState(0.8);
  const [arrowsOn, setArrowsOn] = useState(true);
  const smooth = preset === 'smooth';

  const F = useMemo(() => totalField(charges, smooth), [charges, smooth]);
  const surfaces = useMemo<Surface[]>(() => (shape === 'box' ? boxFaces(centre, size) : [sphereAt(centre, size)]), [shape, centre, size]);
  const flux = useMemo(() => surfaces.reduce((s, S) => s + adaptiveFlux(F, S, { tol: 2e-3, grid: shape === 'box' ? 4 : 8, maxDepth: 6 }), 0), [F, surfaces, shape]);
  const inside = insideOf(shape, centre, size);
  const enclosed = charges.reduce((s, c) => (inside(c.p) ? s + c.q : s), 0);
  const volume = shape === 'box' ? 8 * size ** 3 : (4 / 3) * Math.PI * size ** 3;
  const predicted = 4 * Math.PI * enclosed + (smooth ? volume : 0);
  const nearest = charges.reduce((d, c) => {
    const r = shape === 'box'
      ? Math.min(...[0, 1, 2].map((k) => Math.abs(Math.abs(c.p[k] - centre[k]) - size)))
      : Math.abs(Math.hypot(c.p[0] - centre[0], c.p[1] - centre[1], c.p[2] - centre[2]) - size);
    return Math.min(d, r);
  }, Infinity);

  const stateRef = useRef({ F, charges, shape, centre, size, arrowsOn, smooth });
  stateRef.current = { F, charges, shape, centre, size, arrowsOn, smooth };
  const setCentreRef = useRef(setCentre);
  setCentreRef.current = setCentre;

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [4.4, -5.4, 3.6], target: [0, 0, 0] }, (ctx) => {
    const { scene } = ctx;
    scene.add(axesGroup({ size: 2.3, grid: false }));
    const arrows = new FieldArrows([-2.1, 2.1], [-2.1, 2.1], [-2.1, 2.1], [7, 7, 7], { radius: 0.035, opacity: 0.7 });
    scene.add(arrows.mesh);
    const particles = new StreakParticles(650, [-2.4, 2.4, -2.4, 2.4, -2.4, 2.4], 0xf0f9ff);
    scene.add(particles.lines);

    // the closed surface: six face grids for the box, one grid for the sphere
    const faces = Array.from({ length: 6 }, () => new SurfaceGrid(10, 10));
    const ball = new SurfaceGrid(28, 48);
    faces.forEach((f) => scene.add(f.mesh));
    scene.add(ball.mesh);
    const boxEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2, 2, 2)),
      new THREE.LineBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.7 })
    );
    scene.add(boxEdges);

    // the drag handle at the centre
    const handle = dotMesh('#f8fafc', 0.07);
    const hit = hitSphere(0.28);
    handle.add(hit);
    scene.add(handle);
    attachDrag(ctx, () => [{ id: 'centre', object: handle }], (_id, q) => {
      const c: V3 = [q.x, q.y, q.z].map((v) => Math.round(Math.max(-LIMIT, Math.min(LIMIT, v)) * 100) / 100) as V3;
      setCentreRef.current(c);
    });

    // charges: a glowing ball each, rebuilt when the list changes
    const chargeGroup = new THREE.Group();
    scene.add(chargeGroup);

    let lastF: Field3 | null = null;
    let lastSurface = '';
    let typical = 1;
    const f: V3 = [0, 0, 0];

    return (_time, dt) => {
      const st = stateRef.current;
      if (st.F !== lastF) {
        lastF = st.F;
        typical = typicalMagnitude(st.F, arrows.points);
        arrows.update(st.F, typical, { maxLength: 0.4, avoid: st.charges.map((c) => c.p), hide: 0.3 });
        particles.reset();
        while (chargeGroup.children.length) {
          const c = chargeGroup.children[0] as THREE.Mesh;
          chargeGroup.remove(c);
          c.geometry.dispose();
          (c.material as THREE.Material).dispose();
        }
        for (const c of st.charges) {
          const m = new THREE.Mesh(
            new THREE.SphereGeometry(0.06 + 0.05 * Math.sqrt(Math.abs(c.q)), 20, 14),
            new THREE.MeshPhongMaterial({ color: c.q > 0 ? 0x38bdf8 : 0xf43f5e, emissive: c.q > 0 ? 0x0c4a6e : 0x881337, shininess: 90 })
          );
          m.position.set(...c.p);
          chargeGroup.add(m);
        }
        lastSurface = '';
      }
      const key = `${st.shape}|${st.centre.join()}|${st.size}`;
      if (key !== lastSurface) {
        lastSurface = key;
        const value = (q: V3, n: V3) => {
          st.F(q[0], q[1], q[2], f);
          return f[0] * n[0] + f[1] * n[1] + f[2] * n[2];
        };
        const isBox = st.shape === 'box';
        faces.forEach((g) => (g.mesh.visible = isBox));
        ball.mesh.visible = !isBox;
        boxEdges.visible = isBox;
        if (isBox) boxFaces(st.centre, st.size).forEach((S, k) => faces[k].write(S, value, typical * 1.5));
        else ball.write(sphereAt(st.centre, st.size), value, typical * 1.5);
        boxEdges.position.set(...st.centre);
        boxEdges.scale.setScalar(st.size);
        handle.position.set(...st.centre);
      }
      arrows.mesh.visible = st.arrowsOn;

      const sources = st.charges.filter((c) => c.q > 0);
      const sinks = st.charges.filter((c) => c.q < 0);
      particles.step(
        st.F,
        dt,
        typical,
        (out, rand) => {
          if (sources.length && !st.smooth) {
            // leave a source in a random direction, more often from bigger charges
            const total = sources.reduce((s, c) => s + c.q, 0);
            let pick = rand() * total;
            const src = sources.find((c) => (pick -= c.q) <= 0) ?? sources[0];
            const z = 2 * rand() - 1;
            const a = 2 * Math.PI * rand();
            const r = Math.sqrt(1 - z * z);
            out[0] = src.p[0] + 0.12 * r * Math.cos(a);
            out[1] = src.p[1] + 0.12 * r * Math.sin(a);
            out[2] = src.p[2] + 0.12 * z;
          } else {
            out[0] = -2.2 + 4.4 * rand();
            out[1] = -2.2 + 4.4 * rand();
            out[2] = -2.2 + 4.4 * rand();
          }
        },
        { speed: 0.9, streak: 0.14, kill: (q) => sinks.some((c) => Math.hypot(q[0] - c.p[0], q[1] - c.p[1], q[2] - c.p[2]) < 0.1) }
      );
    };
  });

  const choose = (p: Preset) => {
    setPreset(p);
    setCharges(PRESETS[p]);
  };

  const addCharge = (sign: 1 | -1) => {
    setCharges((cs) => {
      if (cs.length >= MAX_CHARGES) return cs;
      const p: V3 = [0, 1, 2].map(() => Math.round((Math.random() * 3.2 - 1.6) * 10) / 10) as V3;
      const q = sign * (0.5 + 0.5 * Math.floor(Math.random() * 3));
      return [...cs, { p, q }];
    });
  };

  const gap = flux - predicted;

  return (
    <DemoFrame>
      <div
        ref={containerRef}
        className="w-full touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label="Point charges in space with their field shown as arrows and streaming particles, and a closed box or sphere coloured by the outward flux through it. Drag the white centre handle to move the surface; drag elsewhere to orbit."
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Charges"
            value={preset}
            options={[
              { value: 'single', label: 'One source' },
              { value: 'dipole', label: 'Source and sink' },
              { value: 'trio', label: 'Three charges' },
              { value: 'smooth', label: 'Smooth, div F = 1' },
            ]}
            onValueChange={choose}
          />
          <OptionGroup
            aria-label="Closed surface"
            value={shape}
            options={[
              { value: 'sphere', label: 'Sphere' },
              { value: 'box', label: 'Box' },
            ]}
            onValueChange={setShape}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(flux, 3)} label="outward flux ∯ F · n dS (computed on the surface)" tone="purple" />
          <DemoStat
            value={fmt(predicted, 3)}
            label={smooth ? `∭ div F dV = volume${charges.length ? ' + 4π × charge' : ''}` : '4π × enclosed charge'}
            tone="emerald"
          />
          <DemoStat value={fmt(enclosed, 2)} label="charge inside" tone="cyan" />
          <DemoStat value={fmt(volume, 3)} label={shape === 'box' ? 'volume of the box' : 'volume of the sphere'} tone="amber" />
        </div>
        <DemoCallout>
          {nearest < 0.04
            ? 'A charge is sitting on the surface itself: the flux is caught halfway through its jump of 4πq, and the numerical integral struggles with the singularity. Nudge the surface either way.'
            : smooth && !charges.length
              ? `Here div F = 1 at every point, so the flux out of any closed surface equals the volume inside: ${fmt(volume, 3)}. Drag the surface anywhere; the swirl part of the field carries no net flux.`
              : `The flux out of the surface is ${fmt(flux, 3)} and 4π times the enclosed charge is ${fmt(4 * Math.PI * enclosed, 3)}${smooth ? ` (plus the volume, ${fmt(volume, 3)})` : ''}. Charges outside push flux in on one side and out on the other, contributing nothing. Drag the surface across a charge and watch the flux jump by 4πq.`}
          {Math.abs(gap) > 0.02 && nearest >= 0.04 ? ` (Numerical gap ${fmt(gap, 3)}.)` : ''}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label={shape === 'box' ? 'Half-side' : 'Radius'} value={size} displayValue={fmt(size, 2)} min={0.3} max={1.6} step={0.01} onValueChange={setSize} />
          <LabeledSlider label="Centre x" value={centre[0]} displayValue={fmt(centre[0], 2)} min={-LIMIT} max={LIMIT} step={0.01} onValueChange={(v) => setCentre([v, centre[1], centre[2]])} />
          <LabeledSlider label="Centre y" value={centre[1]} displayValue={fmt(centre[1], 2)} min={-LIMIT} max={LIMIT} step={0.01} onValueChange={(v) => setCentre([centre[0], v, centre[2]])} />
          <LabeledSlider label="Centre z" value={centre[2]} displayValue={fmt(centre[2], 2)} min={-LIMIT} max={LIMIT} step={0.01} onValueChange={(v) => setCentre([centre[0], centre[1], v])} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton tone="cyan" onClick={() => addCharge(1)} disabled={charges.length >= MAX_CHARGES}>
            Add a source
          </ActionButton>
          <ActionButton tone="rose" onClick={() => addCharge(-1)} disabled={charges.length >= MAX_CHARGES}>
            Add a sink
          </ActionButton>
          <ActionButton onClick={() => setCharges([])} disabled={!charges.length}>
            Remove all charges
          </ActionButton>
          <ToggleButton pressed={arrowsOn} onPressedChange={setArrowsOn}>
            Arrows
          </ToggleButton>
        </div>
        <DemoNote>
          Units with 4πε₀ = 1, so a charge q has field q(r − p)/|r − p|³ and Gauss’s law reads flux = 4π × charge
          enclosed. The flux is integrated over the surface itself by adaptive 3 × 3 Gauss–Legendre patches, refined where
          a nearby charge makes the integrand peak; it is not computed from the charges. Surface colour: sky for outward
          flow, rose for inward. Added charges get random positions and charges of ±0.5, ±1 or ±1.5.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
