'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { directionCount, dvirBound, kakeyaPlane, kakeyaSpace } from '@/lib/frontier-geometry/kakeya';
import { INK, useCanvas2D } from '../shared/useCanvas2D';
import { useThreeScene } from '../shared/useThreeScene';
import { MathText } from '@/components/shared/MathText';

/**
 * Kakeya sets over a finite field. In F_q^n a "line" is q points, and there
 * are (q^n − 1)/(q − 1) directions. The set here takes the line
 * x ↦ (x, a·x + a², b·x + b²) for each direction (1, a, b), plus a few lines in
 * the plane x = 0 for the remaining directions. Dvir proved in 2008, in a
 * two-page argument with polynomials, that any such set has at least
 * C(q + n − 1, n) ≈ qⁿ/n! points: in finite fields, Kakeya sets are never small.
 */

const HEIGHT = 420;
const PLANE_PRIMES = [5, 7, 11, 13, 17, 19, 23];
const SPACE_PRIMES = [3, 5, 7, 11, 13];

function PlaneView({ q, line }: { q: number; line: number }) {
  const { points, lines } = useMemo(() => kakeyaPlane(q), [q]);
  const highlighted = useMemo(() => new Set(lines[Math.min(line, lines.length - 1)]), [lines, line]);

  const canvasRef = useCanvas2D(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const cell = Math.min((width - 40) / q, (height - 40) / q);
      const ox = (width - cell * q) / 2;
      const oy = (height - cell * q) / 2;
      for (let x = 0; x < q; x++)
        for (let y = 0; y < q; y++) {
          const id = x * q + y;
          const px = ox + x * cell;
          const py = oy + (q - 1 - y) * cell;
          ctx.fillStyle = highlighted.has(id) ? INK.cool : points.has(id) ? INK.accent : 'rgba(148, 163, 184, 0.08)';
          ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
        }
    },
    [q, points, highlighted]
  );

  return <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} aria-label="Kakeya set in a finite plane" />;
}

function SpaceView({ q, line }: { q: number; line: number }) {
  const stateRef = useRef({ q, line, dirty: true });
  useEffect(() => {
    Object.assign(stateRef.current, { q, line, dirty: true });
  }, [q, line]);

  const containerRef = useThreeScene(
    { height: HEIGHT, cameraPosition: [2.6, 2.0, 2.9], minDistance: 1.5, maxDistance: 8, autoRotate: true },
    ({ scene }) => {
      const max = 13 ** 3;
      const geometry = new THREE.BoxGeometry(1, 1, 1);
      const material = new THREE.MeshStandardMaterial({ roughness: 0.5, transparent: true, opacity: 0.9 });
      const cubes = new THREE.InstancedMesh(geometry, material, max);
      scene.add(cubes);
      const frame = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(2, 2, 2)),
        new THREE.LineBasicMaterial({ color: 0x475569 })
      );
      scene.add(frame);

      const m = new THREE.Matrix4();
      const colour = new THREE.Color();
      return () => {
        const st = stateRef.current;
        if (!st.dirty) return;
        st.dirty = false;
        const { points, lines } = kakeyaSpace(st.q);
        const lit = new Set(lines[Math.min(st.line, lines.length - 1)]);
        const step = 2 / st.q;
        const size = step * 0.62;
        let i = 0;
        for (const p of points) {
          const x = Math.floor(p / (st.q * st.q));
          const y = Math.floor(p / st.q) % st.q;
          const z = p % st.q;
          const s = lit.has(p) ? size * 1.15 : size;
          m.makeScale(s, s, s).setPosition(-1 + step * (x + 0.5), -1 + step * (z + 0.5), -1 + step * (y + 0.5));
          cubes.setMatrixAt(i, m);
          cubes.setColorAt(i, colour.set(lit.has(p) ? 0x38bdf8 : 0xfb923c));
          i++;
        }
        cubes.count = i;
        cubes.instanceMatrix.needsUpdate = true;
        if (cubes.instanceColor) cubes.instanceColor.needsUpdate = true;
      };
    }
  );

  return <div ref={containerRef} className="w-full" style={{ height: HEIGHT }} />;
}

export function FiniteFieldKakeya() {
  const [dimension, setDimension] = useState<2 | 3>(3);
  const [q2, setQ2] = useState(13);
  const [q3, setQ3] = useState(7);
  const [line, setLine] = useState(0);

  const q = dimension === 2 ? q2 : q3;
  const size = useMemo(
    () => (dimension === 2 ? kakeyaPlane(q).points.size : kakeyaSpace(q).points.size),
    [dimension, q]
  );
  const directions = directionCount(q, dimension);
  const safeLine = Math.min(line, directions - 1);
  const primes = dimension === 2 ? PLANE_PRIMES : SPACE_PRIMES;

  return (
    <DemoFrame>
      {dimension === 2 ? <PlaneView q={q} line={safeLine} /> : <SpaceView q={q} line={safeLine} />}
      <DemoControls>
        <div className="flex flex-wrap gap-4">
          <OptionGroup
            aria-label="Dimension"
            options={[
              { value: 2, label: 'Plane F_q²' },
              { value: 3, label: 'Space F_q³' },
            ]}
            value={dimension}
            onValueChange={(d) => setDimension(d)}
          />
          <OptionGroup
            aria-label="Field size"
            options={primes.map((p) => ({ value: p, label: `q = ${p}` }))}
            value={q}
            onValueChange={(p) => (dimension === 2 ? setQ2(p) : setQ3(p))}
          />
        </div>
        <LabeledSlider
          label="Highlight the line in direction"
          value={safeLine}
          min={0}
          max={directions - 1}
          onValueChange={setLine}
          displayValue={`${safeLine + 1} of ${directions}`}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={size} label="points in the set" />
          <DemoStat value={q ** dimension} label={<MathText>{`points in F_${q}${dimension === 2 ? '²' : '³'}`}</MathText>} />
          <DemoStat value={`${((size / q ** dimension) * 100).toFixed(0)}%`} label="of the whole space" />
          <DemoStat value={dvirBound(q, dimension)} label="Dvir's lower bound" />
        </div>
        <DemoNote>
          Every one of the {directions} directions has a full line inside the orange set (the blue one
          is highlighted). As q grows this set fills about half of the plane and a quarter of space,
          and Dvir’s bound says no cleverer arrangement can fall below a fixed fraction.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
