'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { makeBoard } from '@/components/Geometry/shared/board';
import { axesGroup, clearGroup, useThreeScene } from '@/components/Calculus/shared/three';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { norm, normalize, vSub, type Vec } from '@/lib/linear-algebra/dense';
import { gramSchmidt } from '@/lib/linear-algebra/decompositions';
import { polyDesign, threePointPicture, type ThreePointPicture } from '@/lib/linear-algebra/fitting';
import { addArrow, addLabel, addRightAngle, addSubspace, show, showVec } from '../Rank/space3d';
import { BASIS, INK, useCanvas } from '../shared/canvas';
import { MatrixView } from '../shared/MatrixView';
import { Key, Legend } from '../shared/ui';

/**
 * Demo 2, "Fitting is projecting". Three points (xᵢ, yᵢ) and the line y = c + m x. In ℝ³ the data are
 * one vector b = (y₁, y₂, y₃); the lines' fitted values A(c, m) fill the plane spanned by the columns
 * (1, 1, 1) and (x₁, x₂, x₃) of A (teal). The best fit b̂ is the foot of the perpendicular from b to that
 * plane (emerald), and e = b − b̂ (red) meets the plane at a right angle. The flat picture beside it is
 * the same fit: its three red residuals are the three components of e.
 */

const HEIGHT = 380;
const SUB = ['₁', '₂', '₃'];

const X_PRESETS: { id: string; label: string; xs: [number, number, number] }[] = [
  { id: '012', label: 'x = 0, 1, 2', xs: [0, 1, 2] },
  { id: 'm102', label: 'x = −1, 0, 2', xs: [-1, 0, 2] },
  { id: '123', label: 'x = 1, 2, 3', xs: [1, 2, 3] },
  { id: 'same', label: 'x = 1, 1, 1', xs: [1, 1, 1] },
];

const Y_PRESETS: { id: string; label: string; ys: [number, number, number] }[] = [
  { id: 'start', label: 'Scattered', ys: [1, 3, 2] },
  { id: 'line', label: 'On a line', ys: [0.5, 1.5, 2.5] },
  { id: 'vee', label: 'A vee', ys: [3, 0, 3] },
];

/** A z-up scene labelled y₁, y₂, y₃ that rebuilds its contents whenever the picture changes. */
function useProjectionScene(pic: ThreePointPicture) {
  const picRef = useRef(pic);
  picRef.current = pic;
  const dirty = useRef(true);
  useEffect(() => {
    dirty.current = true;
  }, [pic]);
  return useThreeScene({ height: HEIGHT, cameraPosition: [7.5, -6.5, 5], maxDistance: 30 }, ({ scene }) => {
    scene.add(axesGroup({ size: 4, gridStep: 1, labels: ['y₁', 'y₂', 'y₃'] }));
    const group = new THREE.Group();
    scene.add(group);
    return () => {
      if (!dirty.current) return;
      dirty.current = false;
      clearGroup(group);
      buildScene(group, picRef.current);
    };
  });
}

function buildScene(group: THREE.Group, p: ThreePointPicture) {
  const { basis } = gramSchmidt([p.ones, p.xs]);
  addSubspace(group, basis, INK.column, { half: 4, opacity: 0.16 });
  addArrow(group, [0, 0, 0], p.ones, BASIS[0], 0.035);
  addLabel(group, '1', p.ones.map((t) => t * 1.18), BASIS[0], 0.3);
  if (norm(p.xs) > 1e-9 && norm(vSub(p.xs, p.ones)) > 1e-9) {
    addArrow(group, [0, 0, 0], p.xs, BASIS[1], 0.035);
    addLabel(group, 'x', p.xs.map((t) => t * 1.12 + 0.12), BASIS[1], 0.3);
  }
  if (norm(p.b) > 1e-9) {
    addArrow(group, [0, 0, 0], p.b, INK.data, 0.045);
    addLabel(group, 'b', p.b.map((t) => t * 1.08 + 0.15), INK.data, 0.34);
  }
  if (norm(p.bHat) > 1e-9) {
    addArrow(group, [0, 0, 0], p.bHat, INK.projection, 0.045);
    addLabel(group, 'b̂', [p.bHat[0] * 1.08, p.bHat[1] * 1.08, p.bHat[2] * 1.08 - 0.3], INK.projection, 0.34);
  }
  const eLen = norm(p.e);
  if (eLen > 1e-6) {
    addArrow(group, p.bHat, p.b, INK.error, 0.03);
    const mid = p.bHat.map((t, i) => t + p.e[i] / 2 + 0.2);
    addLabel(group, 'e', mid, INK.error, 0.3);
    const up = normalize(p.e);
    const inPlane = norm(p.bHat) > 1e-6 ? normalize(p.bHat.map((t) => -t)) : basis[0] ?? null;
    if (up && inPlane) addRightAngle(group, up, inPlane, INK.error, 0.3, p.bHat);
  }
}

/** The same fit drawn flat: the three points, the fitted line, and the residuals e₁, e₂, e₃. */
function FlatPicture({ pic }: { pic: ThreePointPicture }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const xs = pic.xs;
      const lo = Math.min(...xs, 0) - 0.8;
      const hi = Math.max(...xs, 2) + 0.8;
      const b = makeBoard(ctx, width, height, { xMin: lo, xMax: hi, yMin: -1.6, yMax: 4.6 });
      b.grid(1);
      b.axes(1);
      const [c, m] = pic.coeffs;
      b.line({ x: 0, y: c }, { x: 1, y: c + m }, { colour: INK.projection, width: 2.5 });
      xs.forEach((x, i) => {
        const y = pic.b[i];
        const f = pic.bHat[i];
        if (Math.abs(y - f) > 1e-6) {
          b.segment({ x, y: f }, { x, y }, { colour: INK.error, width: 2.5 });
          b.text({ x, y: (y + f) / 2 }, `e${SUB[i]} = ${show(pic.e[i])}`, { colour: INK.error, dx: 8 });
        }
        b.point({ x, y: f }, INK.projection, 3.5);
      });
      xs.forEach((x, i) => {
        b.point({ x, y: pic.b[i] }, INK.data, 5);
        b.text({ x, y: pic.b[i] }, `(x${SUB[i]}, y${SUB[i]})`, { colour: INK.dim, dx: -8, dy: -14, align: 'right' });
      });
      const mText = show(m);
      const slope = mText.startsWith('−') ? `− ${mText.slice(1)}` : `+ ${mText}`;
      b.text({ x: lo, y: 4.6 }, `y = ${show(c)} ${slope}x`, { colour: INK.projection, dx: 8, dy: 12 });
    },
    [pic],
  );
  return (
    <canvas
      ref={ref}
      className="h-[300px] w-full md:h-[380px]"
      aria-label="The three data points, the least-squares line through them in emerald, and the three vertical residuals in red."
    />
  );
}

export function FittingIsProjecting() {
  const [xPreset, setXPreset] = useState('012');
  const [yPreset, setYPreset] = useState('start');
  const [ys, setYs] = useState<[number, number, number]>(Y_PRESETS[0].ys);
  const xs = (X_PRESETS.find((p) => p.id === xPreset) ?? X_PRESETS[0]).xs;
  const pic = useMemo(() => threePointPicture(xs, ys), [xs, ys]);
  const containerRef = useProjectionScene(pic);

  const setY = (i: number, v: number) => {
    setYPreset('');
    setYs((old) => old.map((t, k) => (k === i ? v : t)) as [number, number, number]);
  };
  const chooseY = (id: string) => {
    const p = Y_PRESETS.find((q) => q.id === id);
    if (!p) return;
    setYPreset(id);
    setYs([...p.ys]);
  };

  const a = polyDesign(xs, 1);
  const eLen = norm(pic.e);
  const column = (v: Vec) => v.map((t) => [show(t)]);

  let story: string;
  if (pic.rank < 2)
    story =
      'All three x are the same, so the columns (1, 1, 1) and x are parallel and span only a line, not a plane. The closest point b̂ still exists (every fitted value is the mean of the y’s), but many lines c + m x produce it: the coefficients are no longer unique.';
  else if (eLen < 1e-6) story = 'The three points lie on one line, so b is already in the plane: b̂ = b, the error is zero, and the line passes through every point.';
  else
    story = `The error e = b − b̂ is perpendicular to the plane, so it is perpendicular to both columns: Aᵀe = 0. Those two equations are the normal equations AᵀA x̂ = Aᵀb. The squared length |e|² = ${show(eLen * eLen)} is the sum of the three squared residuals.`;

  return (
    <DemoFrame>
      <div className="grid gap-px bg-border md:grid-cols-2">
        <div
          ref={containerRef}
          className="w-full bg-background"
          style={{ height: HEIGHT }}
          aria-label="Three-dimensional view: the data vector b, the plane spanned by the columns of A in teal, the projection b-hat in emerald and the error e in red, at a right angle to the plane. Drag to turn the view."
        />
        <div className="bg-background">
          <FlatPicture pic={pic} />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <OptionGroup aria-label="Choose the x values" options={X_PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={xPreset} onValueChange={setXPreset} />
          <OptionGroup aria-label="Choose the y values" options={Y_PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={yPreset} onValueChange={chooseY} />
        </div>
        <div className="grid gap-x-6 gap-y-1 sm:grid-cols-3">
          {ys.map((y, i) => (
            <LabeledSlider key={i} label={`y${SUB[i]}`} value={y} min={-1} max={4} step={0.1} onValueChange={(v) => setY(i, v)} displayValue={show(y)} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <MatrixView label="A =" entries={a} columnColours={BASIS} digits={2} size="sm" ariaLabel={`A has columns (1, 1, 1) and (${xs.join(', ')})`} />
          <MatrixView label="b =" entries={column(pic.b)} columnColours={[INK.data]} size="sm" />
          <MatrixView label="b̂ =" entries={column(pic.bHat)} columnColours={[INK.projection]} size="sm" />
          <MatrixView label="e =" entries={column(pic.e)} columnColours={[INK.error]} size="sm" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="intercept c" value={pic.rank < 2 ? '—' : show(pic.coeffs[0])} tone="emerald" />
          <DemoStat label="slope m" value={pic.rank < 2 ? '—' : show(pic.coeffs[1])} tone="emerald" />
          <DemoStat label="|e|², the sum of squared residuals" value={show(eLen * eLen)} tone="rose" />
          <DemoStat label="Aᵀe (both entries are zero)" value={showVec(pic.ate)} />
        </div>
        <DemoCallout tone={pic.rank < 2 ? 'amber' : undefined}>{story}</DemoCallout>
        <Legend>
          <Key colour={INK.e1}>column 1 = (1, 1, 1)</Key>
          <Key colour={INK.e2}>column x = (x₁, x₂, x₃)</Key>
          <Key colour={INK.column}>the column space of A</Key>
          <Key colour={INK.data}>b, the data</Key>
          <Key colour={INK.projection}>b̂ and the fitted line</Key>
          <Key colour={INK.error}>e and the residuals</Key>
        </Legend>
        <DemoNote>
          Slide the y values; drag the 3D view to turn it (y₃ points up). Each point of the teal plane is the list of three heights c + m x of some line, so finding the
          best line means finding the point of the plane closest to b.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
