'use client';

import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { clearGroup, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import { ActionButton, DemoCallout, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { abelianise, enumerateCosets, formatAbelian } from '@/lib/poincare/groups';
import { gcd, gluedName, isSimpleCurve, lensPresentation, torusCurvePoints, torusPoint } from '@/lib/poincare/lens';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { TorusSquare } from './TorusSquare';

/**
 * Glue a second solid torus V₂ onto V₁: choose the curve p λ + q μ on V₁’s boundary where V₂’s
 * meridian disc is glued. The curve is drawn on the 3D torus and on the square; Play traces it and
 * marks the p places where it crosses V₁’s own meridian disc. The result is named, and π₁ (by coset
 * enumeration) and H₁ (by Smith normal form) are computed from ⟨a | aᵖ⟩.
 */

const HEIGHT = 320;
const R = 1.6;
const r = 0.62;
const MAX = 12;

const PRESETS: { label: string; p: number; q: number }[] = [
  { label: 'S³', p: 1, q: 0 },
  { label: 'S² × S¹', p: 0, q: 1 },
  { label: 'L(2, 1)', p: 2, q: 1 },
  { label: 'L(5, 1)', p: 5, q: 1 },
  { label: 'L(5, 2)', p: 5, q: 2 },
  { label: 'L(7, 2)', p: 7, q: 2 },
];

export function GlueTab() {
  const [p, setPState] = useState(5);
  const [q, setQState] = useState(2);
  const [progress, setProgress] = useState(1);
  const [running, setRunning] = useState(false);

  const valid = isSimpleCurve(p, q);
  const name = gluedName(p, q);
  const group = useMemo(() => {
    if (!valid) return null;
    const pres = lensPresentation(p);
    return { order: enumerateCosets(pres, [], 2000).index, h1: formatAbelian(abelianise(pres)) };
  }, [p, valid]);

  const setCurve = (np: number, nq: number) => {
    setPState(np);
    setQState(nq);
    setRunning(false);
    setProgress(1);
  };

  const duration = 2.5 + Math.max(p, q) * 0.5;
  useAnimationLoop((dt) => {
    const next = Math.min(1, progress + dt / duration);
    setProgress(next);
    if (next >= 1) setRunning(false);
  }, running);

  const view = useRef({ p, q, progress, valid });
  view.current = { p, q, progress, valid };

  const ref = useThreeScene({ height: HEIGHT, cameraPosition: [2.6, -4.6, 3.4], minDistance: 2.5, maxDistance: 20 }, ({ scene }) => {
    // V₁: a translucent solid torus, its core and its meridian disc (at θ = π, the middle of the square).
    scene.add(
      new THREE.Mesh(
        new THREE.TorusGeometry(R, r, 48, 120),
        new THREE.MeshPhongMaterial({ color: INK.surface, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide, shininess: 60 })
      )
    );
    scene.add(
      new THREE.LineSegments(
        new THREE.WireframeGeometry(new THREE.TorusGeometry(R, r, 10, 36)),
        new THREE.LineBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.12 })
      )
    );
    const core = new THREE.Mesh(new THREE.TorusGeometry(R, 0.025, 8, 120), new THREE.MeshPhongMaterial({ color: INK.surface, emissive: INK.surface, emissiveIntensity: 0.4 }));
    scene.add(core);
    const discMesh = new THREE.Mesh(
      new THREE.CircleGeometry(r * 0.995, 48),
      new THREE.MeshPhongMaterial({ color: INK.good, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })
    );
    discMesh.rotation.x = Math.PI / 2;
    discMesh.position.set(-R, 0, 0);
    scene.add(discMesh);
    const coreLabel = textSprite('core of V₁', { color: INK.surface, size: 0.22 });
    coreLabel.position.set(0, R + 0.25, 0.1);
    scene.add(coreLabel);

    const curveGroup = new THREE.Group();
    scene.add(curveGroup);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshPhongMaterial({ color: INK.accent, emissive: INK.accent, emissiveIntensity: 0.5 }));
    scene.add(bead);
    let tube: THREE.Mesh | null = null;
    const dots: { mesh: THREE.Mesh; u: number }[] = [];
    let seen = '';

    return () => {
      const v = view.current;
      const key = `${v.p},${v.q},${v.valid}`;
      if (key !== seen) {
        seen = key;
        clearGroup(curveGroup);
        dots.length = 0;
        tube = null;
        const pts = torusCurvePoints(v.p, v.q, R, r + 0.01, 120 * Math.max(1, v.p, v.q));
        if (pts.length > 3) {
          const curve = new THREE.CatmullRomCurve3(pts.slice(0, -1).map((x) => new THREE.Vector3(...x)), true, 'centripetal');
          const colour = v.valid ? INK.loop : INK.bad;
          tube = new THREE.Mesh(
            new THREE.TubeGeometry(curve, pts.length * 2, 0.032, 8, true),
            new THREE.MeshPhongMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.35 })
          );
          curveGroup.add(tube);
        }
        // The p crossings with V₁’s meridian disc, at θ = π.
        if (v.valid && v.p > 0) {
          for (let m = 0; m < v.p; m++) {
            const u = (m + 0.5) / v.p;
            const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), new THREE.MeshPhongMaterial({ color: INK.good, emissive: INK.good, emissiveIntensity: 0.5 }));
            mesh.position.set(...torusPoint(R, r + 0.01, Math.PI, 2 * Math.PI * v.q * u));
            curveGroup.add(mesh);
            dots.push({ mesh, u });
          }
        }
      }
      const u = Math.max(0, Math.min(1, v.progress));
      if (tube) {
        const count = tube.geometry.index ? tube.geometry.index.count : 0;
        tube.geometry.setDrawRange(0, Math.floor((u * count) / 6) * 6);
      }
      for (const d of dots) d.mesh.visible = d.u <= u + 1e-9;
      bead.visible = u < 1 && (v.p !== 0 || v.q !== 0);
      bead.position.set(...torusPoint(R, r + 0.01, 2 * Math.PI * v.p * u, 2 * Math.PI * v.q * u));
    };
  });

  const d = gcd(p, q);
  let message: string;
  let tone: 'emerald' | 'amber' | 'rose' | undefined;
  if (p === 0 && q === 0) {
    message = 'With p = q = 0 there is no curve at all: choose at least one turn.';
    tone = 'rose';
  } else if (!valid) {
    message = `p and q share the factor ${d}, so the line runs ${d} times round the same simpler curve and crosses itself: it cannot be the rim of a disc, and nothing can be glued along it.`;
    tone = 'rose';
  } else if (p === 1) {
    message = `V₂’s meridian runs once along V₁’s core${q ? ` (and ${q} times round the tube)` : ''}. Its disc fills in the loop that went round V₁, so every loop shrinks: the result is S³.`;
    tone = 'emerald';
  } else if (p === 0) {
    message = 'V₂’s meridian lands on V₁’s own meridian. Each meridian disc of V₁ meets one of V₂ along its rim, making a sphere, and these spheres run once round a circle: S² × S¹. The core of V₁ never gets filled in, so π₁ = ℤ.';
    tone = 'amber';
  } else {
    message = `V₂’s meridian runs ${p} times along V₁’s core (count the ${p} green crossings with V₁’s meridian disc) and ${q} times round the tube. Its disc makes going ${p} times round the core shrinkable, but not going once: π₁ = ℤ/${p}. The result is the lens space ${name}.`;
  }

  return (
    <div className="space-y-0">
      <div className="grid border-b sm:grid-cols-[3fr_2fr]">
        <div ref={ref} className="w-full" style={{ height: HEIGHT }} />
        <div className="border-t sm:border-l sm:border-t-0">
          <TorusSquare p={p} q={q} progress={progress} valid={valid} height={HEIGHT} />
        </div>
      </div>
      <div className="space-y-4 p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Times the long way, p" value={p} min={0} max={MAX} step={1} onValueChange={(x) => setCurve(x, q)} />
          <LabeledSlider label="Times round the tube, q" value={q} min={0} max={MAX} step={1} onValueChange={(x) => setCurve(p, x)} />
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((pr) => (
            <ActionButton key={pr.label} size="sm" primary={p === pr.p && q === pr.q} onClick={() => setCurve(pr.p, pr.q)}>
              {pr.label}
            </ActionButton>
          ))}
        </div>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && progress >= 1) setProgress(0);
            setRunning((x) => !x);
          }}
          onStep={() => {
            setRunning(false);
            setProgress((u) => (u >= 1 ? 0.1 : Math.min(1, u + 0.1)));
          }}
          onReset={() => {
            setRunning(false);
            setProgress(0);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={name ?? '—'} label="the glued space" />
          <DemoStat value={group ? (group.order === null ? 'ℤ' : group.order === 1 ? 'trivial' : `ℤ/${group.order}`) : '—'} label="π₁ (coset enumeration)" />
          <DemoStat value={group ? group.h1 : '—'} label="H₁ (Smith normal form)" />
          <DemoStat value={valid && p > 0 ? p : valid ? 0 : '—'} label="crossings with V₁’s meridian" />
        </div>
        <DemoCallout tone={tone}>{message}</DemoCallout>
        <Legend>
          <Key colour={INK.surface}>solid torus V₁ and its core</Key>
          <Key colour={INK.good}>V₁’s meridian disc, and where the curve crosses it</Key>
          <Key colour={INK.loop}>the curve p λ + q μ: where V₂’s meridian disc is glued</Key>
        </Legend>
        <DemoNote>
          λ runs once the long way round V₁ and μ once round its tube. V₂ is everything outside V₁, closed up: it is not drawn. Changing q by a multiple of p, or
          replacing q by −q or by its inverse mod p, gives the same space, which is why L(5, 3) is named L(5, 2).
        </DemoNote>
      </div>
    </div>
  );
}
