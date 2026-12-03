'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { Vec } from '@/lib/linear-algebra/dense';
import { closestPointInSpan, dependencies, describeDependency, evaluateDependency, type Projection, type Independence } from '@/lib/linear-algebra/span';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { arrowMesh, axesGroup, clearGroup, lineFromPoints, setArrow, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import { BASIS, INK } from '../shared/canvas';
import { MatrixInput } from '../shared/MatrixView';
import { Key, Legend } from '../shared/ui';
import { show } from './shared';

/**
 * Span in three dimensions: up to three vectors u, v, w in ℝ³, typed as the columns of a matrix or
 * picked from presets. Their span is drawn as a point, a line, a plane or all of space; the dimension,
 * independence and any dependency (such as w = 1·u + 1·v) are computed exactly; a target point is
 * projected onto the span.
 */

const NAMES = ['u', 'v', 'w'] as const;
const HEIGHT = 420;
const LIMIT = 3;

type Preset = 'independent' | 'sum' | 'line' | 'zero';
const PRESETS: { value: Preset; label: string; columns: number[][] }[] = [
  { value: 'independent', label: 'Three independent', columns: [[2, 0, 0.5], [0.5, 2, 0], [0, 0.5, 2]] },
  { value: 'sum', label: 'Two and their sum', columns: [[2, 0.5, 0], [-0.5, 1.5, 1], [1.5, 2, 1]] },
  { value: 'line', label: 'All on a line', columns: [[1, 1, 0.5], [-2, -2, -1], [2.5, 2.5, 1.25]] },
  { value: 'zero', label: 'One zero vector', columns: [[2, 0.5, 0], [0, 1.5, 1], [0, 0, 0]] },
];

/** Columns (vectors) ↔ the 3 × k matrix shown in the input. */
const toMatrix = (cols: number[][]) => [0, 1, 2].map((i) => cols.map((c) => c[i]));
const toColumns = (m: number[][]) => m[0].map((_, j) => m.map((row) => row[j]));

const SPAN_WORDS = ['the origin alone', 'a line', 'a plane', 'all of space'];

export function SpanInThreeD() {
  const [columns, setColumns] = useState<number[][]>(PRESETS[1].columns);
  const [count, setCount] = useState(3);
  const [target, setTarget] = useState<Vec>([1, -1.5, 2.5]);
  const [showTarget, setShowTarget] = useState(true);

  const vectors = useMemo(() => columns.slice(0, count), [columns, count]);
  const names = NAMES.slice(0, count) as unknown as string[];
  const info: Independence = useMemo(() => dependencies(vectors), [vectors]);
  const proj: Projection = useMemo(() => closestPointInSpan(vectors, target), [vectors, target]);

  const state = useRef({ vectors, proj, info, target, showTarget });
  state.current = { vectors, proj, info, target, showTarget };
  const dirty = useRef(true);
  useEffect(() => {
    dirty.current = true;
  }, [vectors, proj, info, target, showTarget]);

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [7, -8, 5.5], maxDistance: 30 }, ({ scene }) => {
    scene.add(axesGroup({ size: 4, gridStep: 1 }));
    const arrows = BASIS.map((colour) => {
      const a = arrowMesh(colour, 0.045);
      scene.add(a);
      return a;
    });
    const dynamic = new THREE.Group();
    scene.add(dynamic);

    const rebuild = () => {
      const { vectors: vs, proj: p, info: dep, target: t, showTarget: st } = state.current;
      clearGroup(dynamic);
      arrows.forEach((a, j) => {
        const v = vs[j];
        if (!v) {
          a.visible = false;
          return;
        }
        setArrow(a, { x: 0, y: 0, z: 0 }, { x: v[0], y: v[1], z: v[2] });
        const lab = textSprite(NAMES[j], { color: BASIS[j], size: 0.4 });
        const len = Math.hypot(v[0], v[1], v[2]);
        const k = len > 1e-9 ? (len + 0.35) / len : 0;
        lab.position.set(v[0] * k, v[1] * k, v[2] * k + (len > 1e-9 ? 0 : 0.3 + 0.35 * j));
        dynamic.add(lab);
      });

      const teal = new THREE.Color(INK.column);
      const basis = p.basis.map((q) => new THREE.Vector3(q[0], q[1], q[2]));
      if (p.dimension === 0) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 14), new THREE.MeshPhongMaterial({ color: teal }));
        dynamic.add(dot);
      } else if (p.dimension === 1) {
        const d = basis[0];
        const tube = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.05, 14, 12),
          new THREE.MeshPhongMaterial({ color: teal, transparent: true, opacity: 0.75 }),
        );
        tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
        dynamic.add(tube);
      } else if (p.dimension === 2) {
        const [e, f] = basis;
        const S = 4.5;
        const corners = [
          e.clone().multiplyScalar(-S).addScaledVector(f, -S),
          e.clone().multiplyScalar(S).addScaledVector(f, -S),
          e.clone().multiplyScalar(S).addScaledVector(f, S),
          e.clone().multiplyScalar(-S).addScaledVector(f, S),
        ];
        const geom = new THREE.BufferGeometry().setFromPoints([corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]]);
        geom.computeVertexNormals();
        const quad = new THREE.Mesh(
          geom,
          new THREE.MeshBasicMaterial({ color: teal, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }),
        );
        dynamic.add(quad);
        // Grid lines on the plane, one unit apart.
        const g: THREE.Vector3[] = [];
        for (let s = -4; s <= 4; s++) {
          g.push(e.clone().multiplyScalar(s).addScaledVector(f, -S), e.clone().multiplyScalar(s).addScaledVector(f, S));
          g.push(f.clone().multiplyScalar(s).addScaledVector(e, -S), f.clone().multiplyScalar(s).addScaledVector(e, S));
        }
        dynamic.add(
          new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(g), new THREE.LineBasicMaterial({ color: teal, transparent: true, opacity: 0.35 })),
        );
      } else {
        // All of space: a faint cube of grid points filling the view.
        const pts: number[] = [];
        for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) pts.push(x, y, z);
        const geom = new THREE.BufferGeometry();
        geom.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        dynamic.add(new THREE.Points(geom, new THREE.PointsMaterial({ color: teal, size: 0.07, transparent: true, opacity: 0.55 })));
      }

      // A dependency, drawn as the route it describes (for example u then v, ending at the tip of w).
      const first = dep.dependencies.find((d) => d.pivots.some((_, k) => Number(d.coefficients[k].n) !== 0));
      if (first) {
        const route: [number, number, number][] = [[0, 0, 0]];
        let cur: Vec = [0, 0, 0];
        first.pivots.forEach((pv, k) => {
          const partial = evaluateDependency({ ...first, pivots: [pv], coefficients: [first.coefficients[k]] }, vs);
          cur = cur.map((x, i) => x + partial[i]);
          route.push([cur[0], cur[1], cur[2]]);
        });
        dynamic.add(lineFromPoints(route, BASIS[first.index], 0.9));
      }

      if (st) {
        const tv = new THREE.Vector3(t[0], t[1], t[2]);
        const tgt = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), new THREE.MeshPhongMaterial({ color: INK.vector }));
        tgt.position.copy(tv);
        dynamic.add(tgt);
        const tl = textSprite('t', { color: INK.vector, size: 0.38 });
        tl.position.set(t[0] + 0.25, t[1], t[2] + 0.3);
        dynamic.add(tl);
        if (p.distance > 1e-9) {
          const near = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), new THREE.MeshPhongMaterial({ color: INK.projection }));
          near.position.set(p.point[0], p.point[1], p.point[2]);
          dynamic.add(near);
          dynamic.add(lineFromPoints([[p.point[0], p.point[1], p.point[2]], [t[0], t[1], t[2]]], INK.error));
        }
      }
    };

    return () => {
      if (dirty.current) {
        dirty.current = false;
        rebuild();
      }
    };
  });

  const choosePreset = (p: Preset) => {
    const preset = PRESETS.find((x) => x.value === p);
    if (!preset) return;
    setColumns(preset.columns.map((c) => c.slice()));
    setCount(3);
  };

  const matrix = toMatrix(columns.slice(0, count));
  // The exact rank; the projection's basis has the same size on these inputs (the tests check this).
  const dim = info.rank;
  const relations = info.dependencies.map((d) => describeDependency(d, names));
  const presetNow = PRESETS.find((p) => count === 3 && p.columns.every((c, j) => c.every((x, i) => x === columns[j][i])))?.value;

  let story: React.ReactNode;
  if (info.independent) {
    story = (
      <>
        No vector is a mixture of the others, so the {count === 1 ? 'vector is' : `${count} vectors are`} <b>linearly independent</b>: they
        form a <b>basis</b> of their span, which is {SPAN_WORDS[dim]} (dimension {dim}).
        {dim === 3 && ' Every point of space is reached in exactly one way.'}
      </>
    );
  } else {
    story = (
      <>
        The vectors are <b>dependent</b>: {relations.join('; ')}. {relations.length === 1 ? 'That vector adds' : 'Those vectors add'} no new
        direction, so {count === 1 ? 'the vector spans' : `the ${count} vectors span`} only {SPAN_WORDS[dim]} (dimension {dim}).
        {info.pivots.length > 0 && ` ${info.pivots.map((p) => names[p]).join(' and ')} alone form a basis of it.`}
      </>
    );
  }

  return (
    <DemoFrame>
      <div
        ref={containerRef}
        className="w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`${count} vectors in three dimensions spanning ${SPAN_WORDS[dim]}. Drag to turn the view.`}
      />
      <DemoControls>
        <OptionGroup options={PRESETS.map((p) => ({ value: p.value, label: p.label }))} value={presetNow ?? ('' as Preset)} onValueChange={choosePreset} aria-label="Preset vectors" />
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <div className="mb-1 text-xs text-muted-foreground">Vectors as columns: u, v, w</div>
            <MatrixInput
              value={matrix}
              onChange={(m) => {
                const next = columns.map((c) => c.slice());
                // Two decimal places at most, so the exact and the floating-point rank always agree.
                toColumns(m).forEach((c, j) => (next[j] = c.map((x) => Math.round(x * 100) / 100)));
                setColumns(next);
              }}
              columnColours={BASIS}
              min={-LIMIT}
              max={LIMIT}
              step={0.5}
              ariaLabel="Entries of u, v and w, one column each"
            />
          </div>
          <div>
            <div className="mb-1 text-xs text-muted-foreground">How many vectors</div>
            <OptionGroup
              options={[1, 2, 3].map((k) => ({ value: k, label: NAMES.slice(0, k).join(', ') }))}
              value={count}
              onValueChange={setCount}
              aria-label="How many vectors"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={String(dim)} label={`dimension of the span (${SPAN_WORDS[dim]})`} tone="teal" />
          <DemoStat value={info.independent ? 'independent' : 'dependent'} label="the vectors are" alarming={!info.independent} />
          <DemoStat value={showTarget ? show(proj.distance) : '—'} label="distance from t to the span" tone="rose" />
          <DemoStat value={showTarget ? `(${proj.point.map(show).join(', ')})` : '—'} label="nearest point of the span" tone="emerald" className="col-span-2 sm:col-span-1" />
        </div>
        <DemoCallout tone={info.independent ? undefined : 'amber'}>{story}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          {(['x', 'y', 'z'] as const).map((axis, i) => (
            <LabeledSlider
              key={axis}
              label={`target t, ${axis}`}
              value={target[i]}
              displayValue={show(target[i])}
              min={-LIMIT}
              max={LIMIT}
              step={0.5}
              disabled={!showTarget}
              onValueChange={(x) => setTarget((old) => old.map((y, k) => (k === i ? x : y)))}
            />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={showTarget} onPressedChange={setShowTarget}>
            Show the target t
          </ToggleButton>
          <ActionButton onClick={() => setTarget([1, -1.5, 2.5])}>Reset target</ActionButton>
        </div>
        <Legend>
          {names.map((n, j) => (
            <Key key={n} colour={BASIS[j]}>
              {n}
            </Key>
          ))}
          <Key colour={INK.column}>the span</Key>
          {showTarget && (
            <>
              <Key colour={INK.vector}>target t</Key>
              <Key colour={INK.projection}>nearest point</Key>
              <Key colour={INK.error}>the gap</Key>
            </>
          )}
        </Legend>
        <DemoNote>
          The span is drawn teal: a dot for the origin alone, a long rod for a line, a sheet for a plane, a lattice of points for all of space.
          When the vectors are dependent, a thin line in the redundant vector’s colour walks the route the relation describes. The dimension and
          the relation are found exactly by row reduction; the nearest point is the perpendicular foot from t. Drag the picture to turn it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
