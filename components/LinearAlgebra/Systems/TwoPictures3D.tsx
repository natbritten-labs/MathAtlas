'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { arrowMesh, axesGroup, clearGroup, lineFromPoints, setArrow, textSprite, tubeFromPoints, useThreeScene } from '@/components/Calculus/shared/three';
import { cross, fmt, norm, type Matrix, type Vec } from '@/lib/linear-algebra/dense';
import { fToNumber } from '@/lib/linear-algebra/fraction';
import { solveExact, toFractions } from '@/lib/linear-algebra/elimination';
import { formatSig, lineInBox, planeInBox, systemCondition, systemVerdict } from '@/lib/linear-algebra/systems';
import { MatrixInput } from '../shared/MatrixView';
import { BASIS, INK } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { EQUATION_INK } from './colours';
import { useReplay } from './replay';

/**
 * Two pictures of three equations in x, y and z (three.js, z up).
 *  - Row picture: each equation is a plane, clipped to a box; the solution is where all three meet
 *    (a point, a line, or nothing).
 *  - Column picture: the columns a₁, a₂, a₃ as arrows and b as a target; the solution's numbers are
 *    the amounts of each column, laid tip to tail, that reach b.
 * The replay animates Gauss–Jordan elimination: planes turn about the solution, which never moves.
 * Each scene is scaled to fit a box of half-width HALF, whatever the size of the numbers.
 */

const HALF = 2.4;
const HEIGHT = 320;

const PRESETS: { id: string; label: string; rows: number[][] }[] = [
  {
    id: 'point',
    label: 'Meet at a point',
    rows: [
      [1, 1, 1, 6],
      [2, -1, 1, 3],
      [1, 2, -1, 2],
    ],
  },
  {
    id: 'book',
    label: 'Share a line',
    rows: [
      [1, 0, 1, 2],
      [0, 1, 1, 2],
      [1, 1, 2, 4],
    ],
  },
  {
    id: 'tube',
    label: 'Triangular tube',
    rows: [
      [1, 0, 1, 2],
      [0, 1, 1, 2],
      [1, 1, 2, 1],
    ],
  },
  {
    id: 'parallel',
    label: 'Two parallel planes',
    rows: [
      [1, 1, 1, 1],
      [1, 1, 1, -2],
      [1, -1, 0, 0],
    ],
  },
];

const toVec3 = (v: Vec, s: number) => new THREE.Vector3(v[0] * s, v[1] * s, v[2] * s);

/** Rebuild a group's contents whenever `version` changes, from inside a scene's frame loop. */
function useGroupBuilder(build: (group: THREE.Group, ctx: { camera: THREE.Camera }) => void, version: unknown) {
  const buildRef = useRef(build);
  buildRef.current = build;
  const dirty = useRef(true);
  useEffect(() => {
    dirty.current = true;
  }, [version]);
  return useThreeScene({ height: HEIGHT, cameraPosition: [6.5, -7.5, 5], minDistance: 4, maxDistance: 20 }, ({ scene, camera }) => {
    scene.add(axesGroup({ size: HALF + 0.3, grid: true, gridStep: 0.6 }));
    const group = new THREE.Group();
    scene.add(group);
    return () => {
      if (!dirty.current) return;
      dirty.current = false;
      clearGroup(group);
      buildRef.current(group, { camera });
    };
  });
}

function planeMesh(poly: Vec[], s: number, colour: string, opacity: number): THREE.Object3D {
  const g = new THREE.Group();
  if (poly.length < 3) return g;
  const pts = poly.map((p) => toVec3(p, s));
  const positions: number[] = [];
  for (let i = 1; i + 1 < pts.length; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) positions.push(p.x, p.y, p.z);
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const mat = new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });
  g.add(new THREE.Mesh(geom, mat));
  g.add(lineFromPoints([...pts, pts[0]].map((p) => [p.x, p.y, p.z] as [number, number, number]), colour, 0.9));
  return g;
}

export function TwoPictures3D() {
  const [rows, setRows] = useState<number[][]>(PRESETS[0].rows);
  const [preset, setPreset] = useState<string | null>(PRESETS[0].id);
  const aug = useMemo(() => toFractions(rows, 4), [rows]);
  const { verdict, solved } = useMemo(() => {
    const a = aug.map((r) => r.slice(0, 3));
    const b = aug.map((r) => r[3]);
    return { verdict: systemVerdict(a, b), solved: solveExact(a, b) };
  }, [aug]);
  const replay = useReplay(aug, 3);
  const M = replay.matrix;
  const A: Matrix = rows.map((r) => r.slice(0, 3));

  const point: Vec | null = solved.kind === 'unique' ? solved.solution.map(fToNumber) : solved.kind === 'infinite' ? solved.particular.map(fToNumber) : null;
  const directions: Vec[] = solved.kind === 'infinite' ? solved.nullBasis.map((v) => v.map(fToNumber)) : [];

  // Row picture: the box is big enough for the solution point and for each plane to cross it.
  const planeDistances = rows.map((r) => {
    const len = norm(r.slice(0, 3));
    return len > 1e-12 ? (Math.abs(r[3]) / len) * 1.3 : 0;
  });
  const rowReach = Math.min(12, Math.max(3, ...planeDistances, ...(point ? point.map((x) => Math.abs(x) * 1.4) : [0])));
  const rowScale = HALF / rowReach;
  const rowsRef = useGroupBuilder(
    (group) => {
      M.forEach((row, i) => {
        const poly = planeInBox(row.slice(0, 3), row[3], rowReach);
        group.add(planeMesh(poly, rowScale, EQUATION_INK[i], 0.28));
      });
      if (solved.kind === 'unique' && point) {
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 14), new THREE.MeshPhongMaterial({ color: INK.vector, emissive: 0x333333 }));
        ball.position.copy(toVec3(point, rowScale));
        group.add(ball);
      } else if (point && directions.length === 1) {
        const seg = lineInBox(point, directions[0], rowReach);
        if (seg) group.add(tubeFromPoints([seg[0], seg[1]].map((p) => [p[0] * rowScale, p[1] * rowScale, p[2] * rowScale] as [number, number, number]), INK.vector, 0.035));
      }
    },
    M,
  );

  // Column picture: big enough for every column, b and the tip-to-tail path.
  const cols = [0, 1, 2].map((j) => M.map((r) => r[j]));
  const target = M.map((r) => r[3]);
  const path: Vec[] = [[0, 0, 0]];
  if (point) for (let j = 0; j < 3; j++) path.push(path[j].map((x, k) => x + point[j] * cols[j][k]));
  const colReach = Math.max(1, ...[...cols, target, ...path].map((v) => norm(v))) * 1.1;
  const colScale = HALF / colReach;
  const columnsRef = useGroupBuilder(
    (group) => {
      const o = new THREE.Vector3(0, 0, 0);
      const rank = verdict.rank;
      if (solved.kind === 'none' && rank === 2) {
        // The plane of all combinations of the columns, which b misses.
        const pair = [
          [0, 1],
          [0, 2],
          [1, 2],
        ].find(([i, j]) => norm(cross(cols[i], cols[j])) > 1e-9);
        if (pair) group.add(planeMesh(planeInBox(cross(cols[pair[0]], cols[pair[1]]), 0, colReach), colScale, INK.column, 0.2));
      } else if (solved.kind === 'none' && rank === 1) {
        const dir = cols.find((c) => norm(c) > 1e-9);
        const seg = dir ? lineInBox([0, 0, 0], dir, colReach) : null;
        if (seg) group.add(lineFromPoints(seg.map((p) => [p[0] * colScale, p[1] * colScale, p[2] * colScale] as [number, number, number]), INK.column));
      }
      cols.forEach((c, j) => {
        const arrow = arrowMesh(BASIS[j], 0.022);
        setArrow(arrow, o, toVec3(c, colScale));
        group.add(arrow);
        const tag = textSprite(`a${'₁₂₃'[j]}`, { color: BASIS[j], size: 0.3 });
        tag.position.copy(toVec3(c, colScale * 1.08));
        group.add(tag);
      });
      if (point) {
        for (let j = 0; j < 3; j++) {
          if (Math.abs(point[j]) < 1e-12 || norm(cols[j]) < 1e-12) continue;
          const arrow = arrowMesh(BASIS[j], 0.05);
          const from = toVec3(path[j], colScale);
          setArrow(arrow, from, toVec3(path[j + 1], colScale).sub(from));
          group.add(arrow);
        }
      }
      const bArrow = arrowMesh(INK.image, 0.045);
      setArrow(bArrow, o, toVec3(target, colScale));
      group.add(bArrow);
      const bTag = textSprite('b', { color: INK.image, size: 0.34 });
      bTag.position.copy(toVec3(target, colScale).multiplyScalar(1.08).add(new THREE.Vector3(0, 0, 0.15)));
      group.add(bTag);
    },
    M,
  );

  const kappa = systemCondition(A);
  const load = (r: number[][], id: string | null) => {
    setRows(r.map((x) => x.slice()));
    setPreset(id);
  };

  return (
    <>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <div className="grid gap-3 md:grid-cols-2">
          <figure className="space-y-1">
            <figcaption className="text-xs font-medium text-slate-300">Row picture: one plane per equation (drag to turn)</figcaption>
            <div ref={rowsRef} role="img" aria-label={`The three equations drawn as planes. ${verdict.geometry}`} className="w-full overflow-hidden rounded-md" style={{ height: HEIGHT }} />
          </figure>
          <figure className="space-y-1">
            <figcaption className="text-xs font-medium text-slate-300">Column picture: x·a₁ + y·a₂ + z·a₃ = b</figcaption>
            <div ref={columnsRef} role="img" aria-label="The columns of A and b as arrows, with the solution's amounts laid tip to tail" className="w-full overflow-hidden rounded-md" style={{ height: HEIGHT }} />
          </figure>
        </div>
        <Legend>
          <Key colour={EQUATION_INK[0]}>row 1’s plane</Key>
          <Key colour={EQUATION_INK[1]}>row 2’s plane</Key>
          <Key colour={EQUATION_INK[2]}>row 3’s plane</Key>
          <Key colour={INK.vector}>the solution</Key>
          <Key colour={BASIS[0]}>a₁</Key>
          <Key colour={BASIS[1]}>a₂</Key>
          <Key colour={BASIS[2]}>a₃</Key>
          <Key colour={INK.image}>b</Key>
          {solved.kind === 'none' && <Key colour={INK.column}>every combination of the columns</Key>}
        </Legend>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Start from:</span>
          {PRESETS.map((p) => (
            <ActionButton key={p.id} onClick={() => load(p.rows, p.id)} primary={preset === p.id}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        <MatrixInput
          value={rows}
          onChange={(next) => load(next, null)}
          min={-9}
          max={9}
          columnColours={[...BASIS, INK.image]}
          label="[A | b] ="
          ariaLabel="The augmented matrix: one row per equation, the last column is the right-hand side"
        />

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Replay elimination in both pictures:</span>
          <SimButtons running={replay.running} onToggle={replay.toggle} onStep={replay.stepOnce} onReset={replay.reset} />
          <span className="font-mono text-sm text-slate-200" aria-live="polite">
            {replay.active ? `${replay.description ?? ''}  (${Math.min(replay.done + (replay.running ? 1 : 0), replay.total)} of ${replay.total})` : `${replay.total} row operations`}
          </span>
        </div>
        {replay.active && (
          <p className="text-xs text-muted-foreground">
            Each plane turns about the solution, which never moves; at the end the planes are x = …, y = … and z = … (when there is one solution).
          </p>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={verdict.headline} label="verdict" alarming={verdict.kind === 'none'} />
          <DemoStat
            value={solved.kind === 'unique' && point ? `(${point.map((x) => fmt(x, 2)).join(', ')})` : solved.kind === 'infinite' ? (directions.length === 1 ? 'a line' : directions.length === 2 ? 'a plane' : 'all of space') : '—'}
            label="(x, y, z)"
          />
          <DemoStat value={String(verdict.rank)} label="rank of A (pivots)" />
          <DemoStat value={Number.isFinite(kappa) ? formatSig(kappa, 3) : 'no inverse'} label="condition number of A" alarming={!Number.isFinite(kappa) || kappa > 100} />
        </div>

        <DemoCallout tone={verdict.kind === 'none' ? 'rose' : undefined}>
          <strong>Rows:</strong> {verdict.geometry} <strong>Columns:</strong>{' '}
          {solved.kind === 'unique' && point
            ? `${point.map((x, j) => `${fmt(x, 2)} of a${'₁₂₃'[j]}`).join(', ')} lands exactly on b.`
            : solved.kind === 'none'
              ? verdict.rank === 0
                ? 'Every column is 0, and b is not.'
                : `The columns only reach a ${verdict.rank === 1 ? 'line' : 'plane'} (teal), and b is off it.`
              : 'b can be reached in infinitely many ways; one is shown.'}
        </DemoCallout>

        <DemoNote>
          Each row of [A | b] is one equation, a<sub>i1</sub>x + a<sub>i2</sub>y + a<sub>i3</sub>z = b<sub>i</sub>; each column of A is one arrow. Planes are cut off at
          the edges of a box around the origin. Both scenes rescale to fit, so compare directions rather than lengths between them.
        </DemoNote>
      </DemoControls>
    </>
  );
}
