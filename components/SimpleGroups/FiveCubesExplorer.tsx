'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import {
  CUBES,
  DODECA_VERTICES,
  ROTATIONS,
  ROTATION_CLASSES,
  composeRotations,
  cubeEdges,
  dodecaEdges,
  type RotationKind,
} from '@/lib/simple-groups/icosahedral';
import { cycleString } from '@/lib/simple-groups/permutation-groups';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { useThreeStage } from './useThreeStage';
import { CLASS_COLORS, CUBE_COLORS, CUBE_NAMES, RotationGlyph } from './RotationGlyph';

const DURATION = 1.3; // seconds per rotation
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

const KIND_TEXT: Record<RotationKind, string> = {
  identity: 'the identity: nothing moves',
  edge: 'a half-turn about the axis through two opposite edge midpoints',
  vertex: 'a third of a turn about the axis through two opposite vertices',
  face72: 'a fifth of a turn about the axis through two opposite face centres',
  face144: 'two fifths of a turn about the axis through two opposite face centres',
};

const quatOf = (m: readonly number[]) =>
  new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1),
  );

const v3 = (i: number) => new THREE.Vector3(...DODECA_VERTICES[i]);

function tube(a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material) {
  const len = a.distanceTo(b);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 10, 1), material);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return mesh;
}

/** A pick of `kind` that is not the identity, for the quick-turn buttons. */
function randomOf(kind: RotationKind) {
  const members = ROTATION_CLASSES.find((c) => c.kind === kind)!.members;
  return members[Math.floor(Math.random() * members.length)];
}

export function FiveCubesExplorer() {
  const containerRef = useRef<HTMLDivElement>(null);
  const stage = useThreeStage(containerRef, { cameraDistance: 8, autoRotate: true });
  const solidRef = useRef<THREE.Group | null>(null);
  const axisRef = useRef<THREE.Mesh | null>(null);
  const cubeMats = useRef<THREE.MeshStandardMaterial[]>([]);
  const anim = useRef<{ from: THREE.Quaternion; to: THREE.Quaternion; t: number; done: () => void } | null>(null);

  const [current, setCurrent] = useState(0);
  const [last, setLast] = useState<number | null>(null);
  const [before, setBefore] = useState(0);
  const [busy, setBusy] = useState(false);
  const [solo, setSolo] = useState<number>(-1);

  // Build the scene once the stage is ready.
  useEffect(() => {
    if (!stage) return;
    const group = new THREE.Group();

    const hull = new ConvexGeometry(DODECA_VERTICES.map((_, i) => v3(i)));
    const faces = new THREE.Mesh(
      hull,
      new THREE.MeshStandardMaterial({ color: 0x8090c0, transparent: true, opacity: 0.1, roughness: 0.4, depthWrite: false, side: THREE.DoubleSide }),
    );
    group.add(faces);

    const edgeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.5, metalness: 0.1 });
    for (const [a, b] of dodecaEdges()) group.add(tube(v3(a), v3(b), 0.022, edgeMat));
    const dotGeo = new THREE.SphereGeometry(0.06, 16, 12);
    DODECA_VERTICES.forEach((_, i) => {
      const dot = new THREE.Mesh(dotGeo, edgeMat);
      dot.position.copy(v3(i));
      group.add(dot);
    });

    cubeMats.current = CUBES.map((cube, k) => {
      const mat = new THREE.MeshStandardMaterial({
        color: CUBE_COLORS[k],
        emissive: CUBE_COLORS[k],
        emissiveIntensity: 0.25,
        roughness: 0.35,
        metalness: 0.2,
        transparent: true,
      });
      for (const [a, b] of cubeEdges(cube)) group.add(tube(v3(a), v3(b), 0.045, mat));
      return mat;
    });

    const axis = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 6, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }),
    );
    axis.visible = false;
    stage.scene.add(axis);
    axisRef.current = axis;

    stage.scene.add(group);
    solidRef.current = group;

    const step = (dt: number) => {
      const a = anim.current;
      if (!a) return;
      a.t = Math.min(1, a.t + dt / DURATION);
      group.quaternion.slerpQuaternions(a.from, a.to, ease(a.t));
      if (a.t >= 1) {
        anim.current = null;
        axis.visible = false;
        a.done();
      }
    };
    stage.onFrame.add(step);
    return () => {
      stage.onFrame.delete(step);
      stage.scene.remove(group);
      stage.scene.remove(axis);
      group.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
      });
      [faces.material, edgeMat, ...cubeMats.current, axis.material].forEach((m) => (m as THREE.Material).dispose());
      axis.geometry.dispose();
      dotGeo.dispose();
    };
  }, [stage]);

  // Fade the other cubes when one is singled out.
  useEffect(() => {
    cubeMats.current.forEach((m, k) => {
      const on = solo < 0 || solo === k;
      m.opacity = on ? 1 : 0.12;
      m.depthWrite = on;
      m.emissiveIntensity = solo === k ? 0.55 : 0.25;
    });
  }, [solo, stage]);

  const apply = useCallback(
    (g: number) => {
      if (busy || !solidRef.current) return;
      const next = composeRotations(g, current);
      const r = ROTATIONS[g];
      setLast(g);
      setBefore(current);
      if (r.kind === 'identity') {
        setCurrent(next);
        return;
      }
      const axis = axisRef.current!;
      axis.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...r.axis));
      axis.visible = true;
      setBusy(true);
      anim.current = {
        from: quatOf(ROTATIONS[current].matrix),
        to: quatOf(ROTATIONS[next].matrix),
        t: 0,
        done: () => {
          setCurrent(next);
          setBusy(false);
        },
      };
    },
    [busy, current],
  );

  const reset = () => {
    if (busy || !solidRef.current) return;
    solidRef.current.quaternion.identity();
    setCurrent(0);
    setBefore(0);
    setLast(null);
  };

  const lastRot = last === null ? null : ROTATIONS[last];
  const labels = ['1', '2', '3', '4', '5'];
  // Cube k sits at position cubePerm[k] after the turns so far; invert that to colour positions.
  const occupantsBefore = [0, 1, 2, 3, 4].map((s) => ROTATIONS[before].cubePerm.indexOf(s));

  return (
    <DemoFrame>
      <div className="grid bg-[#0a0a1a] md:grid-cols-[1fr_15rem]">
        <div ref={containerRef} className="relative h-[340px] w-full md:h-[420px]" aria-label="A dodecahedron with five coloured cubes inscribed in it" role="img" />
        <div className="flex flex-row items-center gap-4 border-t border-white/10 p-4 text-white/85 md:flex-col md:items-start md:border-l md:border-t-0">
          <div className="shrink-0">
            <div className="mb-1 text-xs text-white/60">{lastRot ? 'This turn moved the cubes' : 'Pick a turn'}</div>
            <RotationGlyph
              perm={lastRot ? lastRot.cubePerm : [0, 1, 2, 3, 4]}
              occupants={occupantsBefore}
              size={120}
              strokeScale={0.8}
            />
          </div>
          <div className="min-w-0 space-y-2 text-sm">
            <div>
              <div className="text-xs text-white/60">On the five positions</div>
              <div className="font-mono text-base text-white">{lastRot ? cycleString(lastRot.cubePerm, labels) : '–'}</div>
            </div>
            <div>
              <div className="text-xs text-white/60">Since the start (all turns combined)</div>
              <div className="font-mono text-white">{cycleString(ROTATIONS[current].cubePerm, labels)}</div>
            </div>
            <div className="flex flex-wrap gap-x-2 gap-y-1 text-xs">
              {CUBE_NAMES.map((n, k) => (
                <span key={n} className="inline-flex items-center gap-1">
                  <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: CUBE_COLORS[k] }} />
                  {k + 1} {n}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={busy} onClick={() => apply(randomOf('face72'))}>
            Turn a face ⅕
          </ActionButton>
          <ActionButton primary disabled={busy} onClick={() => apply(randomOf('vertex'))}>
            Turn a vertex ⅓
          </ActionButton>
          <ActionButton primary disabled={busy} onClick={() => apply(randomOf('edge'))}>
            Flip an edge ½
          </ActionButton>
          <ActionButton disabled={busy} onClick={reset}>
            Reset
          </ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Follow one cube:</span>
          <OptionGroup
            aria-label="Highlight one cube"
            value={solo}
            onValueChange={setSolo}
            options={[{ value: -1, label: 'All' }, ...CUBE_NAMES.map((n, k) => ({ value: k, label: `${k + 1}` }))]}
          />
        </div>

        <div className="space-y-2" aria-label="All 60 rotations, grouped by conjugacy class">
          {ROTATION_CLASSES.map((cls) => (
            <div key={cls.kind} className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-3">
              <div className="w-44 shrink-0 pt-1 text-xs">
                <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: CLASS_COLORS[cls.kind] }} />
                <span className="text-foreground">{cls.label}</span>{' '}
                <span className="text-muted-foreground">× {cls.members.length}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {cls.members.map((g) => (
                  <button
                    key={g}
                    type="button"
                    disabled={busy}
                    onClick={() => apply(g)}
                    title={cycleString(ROTATIONS[g].cubePerm, labels)}
                    aria-label={`Rotate: ${cycleString(ROTATIONS[g].cubePerm, labels)}`}
                    className={`rounded-md border bg-[#0a0a1a] p-0.5 transition hover:scale-110 disabled:opacity-60 ${
                      g === last ? 'ring-2 ring-primary' : ''
                    }`}
                    style={{ borderColor: CLASS_COLORS[cls.kind] }}
                  >
                    <RotationGlyph perm={ROTATIONS[g].cubePerm} size={34} />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <DemoCallout>
          {lastRot ? (
            <>
              That was {KIND_TEXT[lastRot.kind]}. On the cubes it is{' '}
              <span className="font-mono">{cycleString(lastRot.cubePerm, labels)}</span>
              {lastRot.kind === 'edge' && ': two swaps, with one cube turned onto itself.'}
              {lastRot.kind === 'vertex' && ': a 3-cycle, with two cubes turned onto themselves.'}
              {(lastRot.kind === 'face72' || lastRot.kind === 'face144') && ': all five cubes go round.'}
              {lastRot.kind === 'identity' && '.'} Every one of the 60 turns is an even permutation, and no two give the
              same one: the turns of the dodecahedron are A₅.
            </>
          ) : (
            <>
              Each thumbnail is one of the 60 turns that carry the dodecahedron onto itself. Its arrows show where it sends
              the five cubes. Tap one to watch it happen.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Each cube uses 8 of the dodecahedron&apos;s 20 vertices, and every vertex is shared by exactly two cubes. Turns
          act on the space around the solid, so the axis stays put while the cubes move. Drag to look around.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
