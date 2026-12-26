'use client';

import { useMemo, useState } from 'react';
import * as THREE from 'three';
import { Scene3D } from '@/components/ComplexAnalysis/shared/Scene3D';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/mechanics/numerics';
import { cmatrix, eigenvaluesOf, resolventProbe, toHessenberg, type CMatrix } from '@/lib/functional-analysis/matrices';
import { Callout, clamp, disc, fmt, Grip, INK, KeepPoint, Key, label, LabeledSlider, Legend, line, Pair, Panel, paste, picture, planeOf, SMALL, Stage } from '../shared/kit';
import { useSliced } from '../shared/sliced';

const SIZE = 32;
const CHOICES = {
  ring: { name: 'A ring', half: 2, make: () => cmatrix(SIZE, (i, j) => ((j + 1) % SIZE === i ? 1 : 0)) },
  shift: { name: 'The same, cut open', half: 2, make: () => cmatrix(SIZE, (i, j) => (i === j + 1 ? 1 : 0)) },
  grcar: { name: 'Grcar’s matrix', half: 3.4, make: () => cmatrix(SIZE, (i, j) => (i === j + 1 ? -1 : j >= i && j <= i + 3 ? 1 : 0)) },
  wind: { name: 'Heat in a wind', half: 3.6, make: () => cmatrix(SIZE, (i, j) => (i === j ? -1 : i === j + 1 ? 1.6 : j === i + 1 ? 0.4 : 0)) },
  mix: { name: 'A slanted triangle', half: 2.4, make: () => cmatrix(SIZE, (i, j) => (i === j ? -1.2 + (2.4 * i) / (SIZE - 1) : j > i && j < i + 4 ? 0.8 : 0)) },
} as const;
type Id = keyof typeof CHOICES;
const CELLS = 72;
/** Colours of the resolvent's size, by powers of ten. */
const STOPS = [[14, 16, 40], [30, 58, 138], [14, 116, 144], [45, 212, 191], [253, 224, 71], [251, 146, 60], [232, 121, 249], [250, 232, 255]] as const;
function colour(level: number): [number, number, number] {
  const t = clamp((level + 0.7) / 1.25, 0, STOPS.length - 1.001);
  const i = Math.floor(t);
  return [0, 1, 2].map((k) => STOPS[i][k] + (STOPS[i + 1][k] - STOPS[i][k]) * (t - i)) as [number, number, number];
}
function* survey(A: CMatrix, half: number): Generator<Float64Array, void> {
  // Rows from the real axis outwards; the matrices are real, so the lower half mirrors the upper.
  const probe = resolventProbe(toHessenberg(A));
  const out = new Float64Array(CELLS * CELLS).fill(-1);
  for (let j = 0; j < CELLS / 2; j++) {
    const y = ((j + 0.5) / (CELLS / 2)) * half;
    for (let i = 0; i < CELLS; i++) {
      const v = clamp(-Math.log10(probe(-half + (2 * half * (i + 0.5)) / CELLS, y, 14)), -1, 16);
      out[(CELLS / 2 + j) * CELLS + i] = v;
      out[(CELLS / 2 - 1 - j) * CELLS + i] = v;
    }
    yield out.slice();
  }
}
export function LandscapeDemo() {
  const [id, setId] = useState<Id>('shift');
  const [power, setPower] = useState(-6);
  const [z, setZ] = useState<[number, number]>([0.6, 0.3]);
  const { half, name } = CHOICES[id];
  const A = useMemo(() => CHOICES[id].make(), [id]);
  const own = useMemo(() => eigenvaluesOf(A), [A]);
  const { value: field, busy } = useSliced(() => survey(A, half), id);
  const shaken = useMemo(() => {
    const rng = makeRng(17);
    const dots: [number, number][] = [];
    for (let t = 0; t < 24; t++) {
      const E = Float64Array.from({ length: SIZE * SIZE }, () => rng.gaussian());
      // A square matrix of such numbers stretches by about 2√n at most.
      const k = 10 ** power / (2 * Math.sqrt(SIZE));
      dots.push(...eigenvaluesOf({ n: SIZE, re: A.re.map((v, i) => v + k * E[i]), im: A.im }));
    }
    return dots;
  }, [A, power]);
  const image = useMemo(() => {
    if (!field) return null;
    // Four times as fine as the survey, joined up between its points, with a dark line at every whole power of ten.
    const n = 4 * CELLS;
    const fine = new Float64Array(n * n);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const [x, y] = [clamp((i + 0.5) / 4 - 0.5, 0, CELLS - 1.001), clamp((j + 0.5) / 4 - 0.5, 0, CELLS - 1.001)];
        const [a, b] = [Math.floor(x), Math.floor(y)];
        const at = (p: number, q: number) => field[q * CELLS + p];
        fine[(n - 1 - j) * n + i] = (1 - (y - b)) * ((1 - (x - a)) * at(a, b) + (x - a) * at(a + 1, b)) + (y - b) * ((1 - (x - a)) * at(a, b + 1) + (x - a) * at(a + 1, b + 1));
      }
    return picture(n, n, (d) => {
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const v = fine[j * n + i];
          const level = Math.floor(v);
          const edge = level !== Math.floor(fine[j * n + Math.min(n - 1, i + 1)]) || level !== Math.floor(fine[Math.min(n - 1, j + 1) * n + i]);
          const c = colour(v);
          for (let k = 0; k < 3; k++) d[4 * (j * n + i) + k] = c[k] * (edge ? 0.5 : 1);
          d[4 * (j * n + i) + 3] = 255;
        }
    });
  }, [field]);
  const probe = useMemo(() => resolventProbe(toHessenberg(A)), [A]);
  const least = probe(z[0], z[1], 12);
  const height = -Math.log10(least);
  const far = Math.min(...own.map(([x, y]) => Math.hypot(x - z[0], y - z[1])));
  const strayed = Math.max(...shaken.map(([x, y]) => Math.min(...own.map(([a, b]) => Math.hypot(a - x, b - y)))));
  const normal = least > 0.98 * far;
  const close = far < 0.05;
  const terrain = () => {
    const group = new THREE.Group();
    if (!field) return group;
    const geometry = new THREE.PlaneGeometry(4.4, 4.4, CELLS - 1, CELLS - 1);
    const at = geometry.getAttribute('position') as THREE.BufferAttribute;
    const tint = new Float32Array(3 * CELLS * CELLS);
    for (let k = 0; k < CELLS * CELLS; k++) {
      const [i, j] = [k % CELLS, Math.floor(k / CELLS)];
      const v = field[(CELLS - 1 - j) * CELLS + i];
      at.setZ(k, clamp(v, -1, 12) * 0.2 - 0.6);
      const c = new THREE.Color().setRGB(...(colour(v).map((q) => q / 255) as [number, number, number]), THREE.SRGBColorSpace);
      tint.set([c.r, c.g, c.b], 3 * k);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(tint, 3));
    geometry.computeVertexNormals();
    group.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 })));
    const pins = new THREE.BufferGeometry().setFromPoints(own.flatMap(([x, y]) => [-0.8, 2.1].map((t) => new THREE.Vector3((2.2 * x) / half, (2.2 * y) / half, t))));
    group.add(new THREE.LineSegments(pins, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })));
    return group;
  };
  return (
    <DemoFrame>
      <Pair>
        <Panel title="From above: drag z, the white circle" tone={INK.crowd}>
          <Stage
            label={`Map of the size of the resolvent of ${name}, with its eigenvalues and those of shaken copies`}
            height={(w) => Math.min(w, 400)}
            draw={(ctx, w, h) => {
              const v = planeOf(w, h, half);
              const s = 2 * half * v.unit;
              paste(ctx, image, v.X(-half), v.Y(half), s, s, true);
              line(ctx, v.X(-half), v.Y(0), v.X(half), v.Y(0), 'rgba(255,255,255,0.25)');
              line(ctx, v.X(0), v.Y(-half), v.X(0), v.Y(half), 'rgba(255,255,255,0.25)');
              for (const [x, y] of shaken) disc(ctx, v.X(x), v.Y(y), 1.6, INK.exact);
              for (const [x, y] of own) {
                disc(ctx, v.X(x), v.Y(y), 5, INK.background);
                disc(ctx, v.X(x), v.Y(y), 3.4, INK.one);
              }
              label(ctx, busy ? 'surveying…' : `from −${half} to ${half} in each direction`, 10, 13, INK.text, 'left', SMALL);
            }}
            overlay={(w, h) => {
              const v = planeOf(w, h, half);
              const set = (x: number, y: number) => setZ([clamp(x, -half, half), clamp(y, -half, half)]);
              return <Grip x={v.X(z[0])} y={v.Y(z[1])} colour={INK.exact} name="The number z" value={`${fmt(z[0], 2)} and ${fmt(z[1], 2)} i`} onMove={(px, py) => set(...v.at(px, py))} onNudge={(dx, dy) => set(z[0] + 0.05 * dx, z[1] + 0.05 * dy)} />;
            }}
          />
        </Panel>
        <Panel title="The same as mountains, one power of ten after another" tone={INK.crowd}>
          <Scene3D label="The resolvent as a landscape: height counts powers of ten" build={terrain} contentKey={`${id}-${field ? (busy ? Math.round(field.filter((v) => v >= 0).length / 900) : 'done') : 'none'}`} height={340} distance={6.6} />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.one} dot>eigenvalues</Key>
          <Key colour={INK.exact} dot>eigenvalues of 24 copies, each shaken by 10<sup>{power}</sup></Key>
        </Legend>
        <OptionGroup aria-label="Matrix" value={id} onValueChange={(v) => { setId(v); setZ([Math.min(z[0], CHOICES[v].half), Math.min(z[1], CHOICES[v].half)]); }} options={(Object.keys(CHOICES) as Id[]).map((k) => ({ value: k, label: CHOICES[k].name }))} />
        <LabeledSlider label="Size of the shaking" value={power} min={-14} max={-1} onValueChange={setPower} displayValue={<>10<sup>{power}</sup></>} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={fmt(far, 2)} label="from z to the nearest eigenvalue" />
          <DemoStat value={height > 15 ? <>over 10<sup>15</sup></> : height < 4 ? fmt(10 ** height, 1) : <>10<sup>{fmt(height, 1)}</sup></>} label="size of the resolvent there" />
          <DemoStat value={strayed < 0.005 ? 'under 0.01' : fmt(strayed, 2)} label="how far shaken eigenvalues stray" />
        </div>
        <Callout tone={normal || close ? 'teal' : 'orange'}>
          {id === 'ring'
            ? <>Every row of the ring is like every other, and its eigenvalues stand on the unit circle. The mountains are plain cones: the height at z depends only on the distance to the nearest eigenvalue, and shaking moves nothing by more than its own size.</>
            : close
              ? <>Here z is all but on an eigenvalue, where any matrix has a peak without end. Move z away, and see how far out the ground stays high.</>
              : height > 3
                ? <>z is {fmt(far, 2)} from the nearest eigenvalue, yet it comes within 10<sup>{fmt(-Math.min(height, 15), 1)}</sup> of being one: changing the matrix by that little would make it so. {id === 'shift' ? 'One entry was removed to cut the ring open, and all 32 eigenvalues fell to 0.' : 'The eigenvalues alone would never have told you.'}</>
                : <>Here the slopes are still gentle. Move z uphill, and compare the height with the distance to the nearest eigenvalue.</>}
        </Callout>
        <DemoNote>The height at z is the largest stretch of (z − A)<sup>−1</sup>, for matrices with {SIZE} rows: the reciprocal of the smallest singular value of z − A, on a grid of {CELLS} × {CELLS} points. Heights are cut off at 10<sup>16</sup>, where the arithmetic of a computer ends. Dark lines mark whole powers of ten.</DemoNote>
        <KeepPoint name="z" x={z[0]} y={z[1]} max={5.2} onRestore={(x, y) => setZ([x, y])} />
      </DemoControls>
    </DemoFrame>
  );
}
