'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { clearGroup, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import { CONICS, affineConicType, coneDirections, dehomogenise, pointsAtInfinity, type QuadForm } from '@/lib/schemes/proj';

/**
 * Proj k[x, y, z]/(F) for a conic F, drawn over R. A point of P² is a line
 * through the origin of R³, so the conic is the cone F = 0. The chart
 * D₊(x_i) = Spec k[x/x_i, y/x_i, z/x_i]/(F/x_i²) is the slice x_i = 1, and the
 * same cone sliced three ways gives an ellipse, a parabola or a hyperbola.
 * One ruling of the cone travels around; where it is parallel to a chart's
 * plane, it is a point at infinity of that chart, and another chart sees it.
 */

const HEIGHT = 440;
const L = 2.3;
const DENSE = 720;
const NAMES = ['x', 'y', 'z'];
const CHART_COLORS = [0xf472b6, 0x34d399, 0x38bdf8];
const CHART_CSS = ['#f472b6', '#34d399', '#38bdf8'];

type ChartChoice = 0 | 1 | 2 | 3; // 3 = all three

function formatAffine(A: QuadForm, i: number): string {
  const { vars, a, b, c, d, e, f } = dehomogenise(A, i);
  const u = `${NAMES[vars[0]]}/${NAMES[i]}`;
  const v = `${NAMES[vars[1]]}/${NAMES[i]}`;
  const U = vars[0] === 0 ? 'X' : vars[0] === 1 ? 'Y' : 'Z';
  const V = vars[1] === 0 ? 'X' : vars[1] === 1 ? 'Y' : 'Z';
  const terms: [number, string][] = [
    [a, `${U}²`],
    [b, `${U}${V}`],
    [c, `${V}²`],
    [d, U],
    [e, V],
    [f, ''],
  ];
  let out = '';
  for (const [coef, mono] of terms) {
    if (Math.abs(coef) < 1e-12) continue;
    const abs = Math.abs(coef);
    const body = mono ? (abs === 1 ? mono : `${abs}${mono}`) : String(abs);
    out += out ? (coef < 0 ? ` − ${body}` : ` + ${body}`) : coef < 0 ? `−${body}` : body;
  }
  return `${out} = 0   (${U} = ${u}, ${V} = ${v})`;
}

export function ProjConeExplorer() {
  const [conicId, setConicId] = useState('circle');
  const [chart, setChart] = useState<ChartChoice>(2);
  const [theta, setTheta] = useState(0.4);
  const [spin, setSpin] = useState(true);

  const conic = CONICS.find((c) => c.id === conicId)!;
  const dirs = useMemo(() => coneDirections(conic.A, DENSE), [conic]);
  const dir = useMemo<[number, number, number]>(() => dirs[Math.round((theta / (2 * Math.PI)) * DENSE) % DENSE] ?? [0, 0, 1], [dirs, theta]);

  const stateRef = useRef({ A: conic.A, chart, dirs, dir, dirty: true });
  useEffect(() => {
    stateRef.current = { A: conic.A, chart, dirs, dir, dirty: stateRef.current.dirty || stateRef.current.A !== conic.A || stateRef.current.chart !== chart };
  }, [conic, chart, dirs, dir]);

  useEffect(() => {
    if (!spin) return;
    const id = window.setInterval(() => setTheta((t) => (t + 0.012) % (2 * Math.PI)), 30);
    return () => window.clearInterval(id);
  }, [spin]);

  const containerRef = useThreeScene(
    { height: HEIGHT, cameraPosition: [5.2, -5.6, 3.6], target: [0, 0, 0.3], minDistance: 3, maxDistance: 20 },
    ({ scene }) => {
      const world = new THREE.Group();
      scene.add(world);
      const dynamic = new THREE.Group();
      scene.add(dynamic);

      // axes
      const axisMat = new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.7 });
      const axes = new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-L, 0, 0), new THREE.Vector3(L, 0, 0),
          new THREE.Vector3(0, -L, 0), new THREE.Vector3(0, L, 0),
          new THREE.Vector3(0, 0, -L), new THREE.Vector3(0, 0, L),
        ]),
        axisMat
      );
      scene.add(axes);
      ['x', 'y', 'z'].forEach((name, k) => {
        const s = textSprite(name, { color: '#cbd5e1', size: 0.32 });
        const p: [number, number, number] = [0, 0, 0];
        p[k] = L + 0.25;
        s.position.set(...p);
        scene.add(s);
      });

      const rebuild = () => {
        const { chart: ch, dirs: ds } = stateRef.current;
        clearGroup(world);
        // the cone as a ruled surface: triangles from the origin out to ±L along neighbouring rulings
        const pos: number[] = [];
        const coarse = ds.filter((_, k) => k % 6 === 0);
        for (let k = 0; k < coarse.length; k++) {
          const a = coarse[k];
          const b = coarse[(k + 1) % coarse.length];
          for (const s of [1, -1]) {
            pos.push(0, 0, 0, s * a[0] * L, s * a[1] * L, s * a[2] * L, s * b[0] * L, s * b[1] * L, s * b[2] * L);
          }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.computeVertexNormals();
        world.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false })));
        const rulings: THREE.Vector3[] = [];
        coarse.forEach((d, k) => {
          if (k % 2) return;
          rulings.push(new THREE.Vector3(-d[0] * L, -d[1] * L, -d[2] * L), new THREE.Vector3(d[0] * L, d[1] * L, d[2] * L));
        });
        world.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rulings), new THREE.LineBasicMaterial({ color: 0xfda4af, transparent: true, opacity: 0.35 })));

        // chart planes and their affine conics
        const charts = ch === 3 ? [0, 1, 2] : [ch];
        for (const i of charts) {
          const plane = new THREE.Mesh(
            new THREE.PlaneGeometry(2 * L, 2 * L),
            new THREE.MeshBasicMaterial({ color: CHART_COLORS[i], transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false })
          );
          if (i === 0) plane.rotation.y = Math.PI / 2;
          if (i === 1) plane.rotation.x = Math.PI / 2;
          const p: [number, number, number] = [0, 0, 0];
          p[i] = 1;
          plane.position.set(...p);
          world.add(plane);
          const edge = new THREE.LineSegments(new THREE.EdgesGeometry(plane.geometry), new THREE.LineBasicMaterial({ color: CHART_COLORS[i], transparent: true, opacity: 0.5 }));
          edge.rotation.copy(plane.rotation);
          edge.position.copy(plane.position);
          world.add(edge);
          const lab = textSprite(`D₊(${NAMES[i]}): ${NAMES[i]} = 1`, { color: CHART_CSS[i], size: 0.24, font: '600 56px ui-sans-serif, system-ui, sans-serif' });
          const lp: [number, number, number] = i === 0 ? [1, -L * 0.75, L * 0.95] : i === 1 ? [L * 0.75, 1, -L * 0.95] : [L * 0.8, L * 0.8, 1];
          lab.position.set(...lp);
          world.add(lab);

          // affine conic: each ruling with d_i ≠ 0 meets x_i = 1 at d/d_i
          let run: THREE.Vector3[] = [];
          const flush = () => {
            if (run.length > 1) {
              const curve = new THREE.CatmullRomCurve3(run);
              world.add(new THREE.Mesh(new THREE.TubeGeometry(curve, run.length * 2, 0.025, 6, false), new THREE.MeshBasicMaterial({ color: CHART_COLORS[i] })));
            }
            run = [];
          };
          for (let k = 0; k <= ds.length; k++) {
            const d = ds[k % ds.length];
            if (Math.abs(d[i]) < 1e-6) {
              flush();
              continue;
            }
            const q = new THREE.Vector3(d[0] / d[i], d[1] / d[i], d[2] / d[i]);
            if (Math.max(Math.abs(q.x), Math.abs(q.y), Math.abs(q.z)) > L) {
              flush();
              continue;
            }
            run.push(q);
          }
          flush();
        }
      };

      const ruling = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
        new THREE.LineBasicMaterial({ color: 0xfde68a })
      );
      dynamic.add(ruling);
      const markerGeo = new THREE.SphereGeometry(0.075, 16, 12);
      const markers = [0, 1, 2].map(() => {
        const m = new THREE.Mesh(markerGeo, new THREE.MeshBasicMaterial({ color: 0xfde68a }));
        dynamic.add(m);
        return m;
      });
      return () => {
        const st = stateRef.current;
        if (st.dirty) {
          st.dirty = false;
          rebuild();
        }
        const d = st.dir;
        const attr = ruling.geometry.attributes.position as THREE.BufferAttribute;
        const R = L * 1.3;
        attr.setXYZ(0, -d[0] * R, -d[1] * R, -d[2] * R);
        attr.setXYZ(1, d[0] * R, d[1] * R, d[2] * R);
        attr.needsUpdate = true;
        ruling.geometry.computeBoundingSphere();
        const charts = st.chart === 3 ? [0, 1, 2] : [st.chart];
        markers.forEach((m, i) => {
          const q = Math.abs(d[i]) < 1e-3 ? null : new THREE.Vector3(d[0] / d[i], d[1] / d[i], d[2] / d[i]);
          m.visible = !!q && charts.includes(i) && Math.max(Math.abs(q.x), Math.abs(q.y), Math.abs(q.z)) <= L * 1.6;
          if (q) m.position.copy(q);
        });
      };
    }
  );

  const chartList = chart === 3 ? [0, 1, 2] : [chart];
  const homog = dir.map((v) => v / Math.max(...dir.map(Math.abs))).map((v) => (Math.abs(v) < 0.005 ? 0 : v));
  const fmt = (v: number) => (Math.abs(v) > 99 ? (v > 0 ? '≫' : '≪') : v.toFixed(2).replace('-', '−'));

  return (
    <DemoFrame>
      <div ref={containerRef} style={{ height: HEIGHT }} className="w-full" />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup aria-label="Conic" value={conicId} onValueChange={setConicId} options={CONICS.map((c) => ({ value: c.id, label: c.label }))} />
        </div>
        <OptionGroup
          aria-label="Chart"
          value={chart}
          onValueChange={(v) => setChart(v as ChartChoice)}
          options={[
            { value: 0, label: 'D₊(x)', tone: 'fuchsia' },
            { value: 1, label: 'D₊(y)', tone: 'emerald' },
            { value: 2, label: 'D₊(z)', tone: 'cyan' },
            { value: 3, label: 'All three charts' },
          ]}
        />
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
          <LabeledSlider label="Travelling point on the conic" value={theta} displayValue={`[${homog.map(fmt).join(' : ')}]`} min={0} max={2 * Math.PI} step={0.005} onValueChange={(v) => { setTheta(v); setSpin(false); }} />
          <ToggleButton pressed={spin} onPressedChange={setSpin}>
            Travel
          </ToggleButton>
        </div>
        <div className="space-y-1.5 font-mono text-xs">
          {chartList.map((i) => {
            const type = affineConicType(conic.A, i);
            const inf = pointsAtInfinity(conic.A, i);
            const visible = Math.abs(dir[i]) > 1e-3;
            return (
              <div key={i} style={{ color: CHART_CSS[i] }}>
                D₊({NAMES[i]}): {formatAffine(conic.A, i)} · {type}, {inf} point{inf === 1 ? '' : 's'} at infinity ·{' '}
                {visible ? `point at (${[0, 1, 2].filter((k) => k !== i).map((k) => fmt(dir[k] / dir[i])).join(', ')})` : 'point is at infinity here'}
              </div>
            );
          })}
        </div>
        <DemoCallout>
          <p>
            One projective conic, {conic.formula} = 0, and three affine pictures of it. A point of P² is a line through the origin;
            the yellow ruling is one such point travelling around the conic. In each chart it is wherever the ruling pierces the
            plane x<sub>i</sub> = 1. When the ruling turns parallel to that plane, the point runs off to infinity in that chart,
            but it has not gone anywhere: another chart sees it at a finite place. Gluing the three affine conics along their
            overlaps gives back the one closed curve.
          </p>
        </DemoCallout>
        <DemoNote>
          Drawn over ℝ. The conic is Proj k[x, y, z]/(F); each chart is Spec of the degree-zero part of the localisation at x, y or
          z, which is the same as setting that coordinate to 1. Drag to orbit.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
