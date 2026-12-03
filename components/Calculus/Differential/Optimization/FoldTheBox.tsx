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
} from '@/components/shared/DemoControls';
import {
  INK,
  clamp,
  clear,
  drawAxes,
  drawFunction,
  drawLabel,
  drawPoint,
  drawScreenText,
  drawSegment,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import { formatNumber } from '@/lib/calculus/expr';
import { bestBoxCut, boxVolume, boxVolumeSlope } from '@/lib/calculus/optimization1d';

/**
 * The open-box problem. Squares of side x are cut from the corners of a
 * W × H sheet and the four flaps fold up into a box of volume
 * V(x) = x(W − 2x)(H − 2x). Too small a cut makes a shallow tray, too big a
 * cut a narrow chimney; in between, V′(x) = 0 picks out the best box, and the
 * quadratic formula gives it exactly. The 3D sheet folds as you scrub; the
 * graph of V beside it carries the current cut and its tangent line.
 */

const HEIGHT = 420;
/** the longer side of the sheet spans this many scene units */
const SCENE_SPAN = 5;

const fmt = (v: number, d = 4) => formatNumber(Math.abs(v) < 1e-12 ? 0 : v, d).replace('-', '−');

export function FoldTheBox() {
  const [W, setW] = useState(30);
  const [H, setH] = useState(20);
  const [x, setX] = useState(3);
  const [fold, setFold] = useState(70);
  const [anim, setAnim] = useState<{ x: number; fold: number } | null>(null);
  const viewRef = useRef<PlotView | null>(null);
  const draggingRef = useRef(false);

  const xMax = Math.min(W, H) / 2;
  const best = useMemo(() => bestBoxCut(W, H), [W, H]);
  const V = boxVolume(W, H, x);
  const dV = boxVolumeSlope(W, H, x);
  const atBest = Math.abs(x - best.x) < xMax * 0.004;

  // ------------------------------------------------------------ 3D sheet
  const stateRef = useRef({ W, H, x, fold, version: 0 });
  stateRef.current = { W, H, x, fold, version: stateRef.current.version + 1 };

  const containerRef = useThreeScene(
    { height: HEIGHT, cameraPosition: [3.2, -6.4, 5.2], target: [0, 0, 0.5], minDistance: 3, maxDistance: 20 },
    ({ scene, camera, controls }) => {
      // five quads: the base and four flaps, updated in place
      const positions = new Float32Array(20 * 3);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const index: number[] = [];
      for (let q = 0; q < 5; q++) index.push(4 * q, 4 * q + 1, 4 * q + 2, 4 * q, 4 * q + 2, 4 * q + 3);
      geometry.setIndex(index);
      const card = new THREE.Mesh(
        geometry,
        new THREE.MeshPhongMaterial({ color: 0xd9c7a3, side: THREE.DoubleSide, flatShading: true, shininess: 12 })
      );
      scene.add(card);

      const edgePositions = new Float32Array(5 * 4 * 2 * 3);
      const edgeGeometry = new THREE.BufferGeometry();
      edgeGeometry.setAttribute('position', new THREE.BufferAttribute(edgePositions, 3));
      const edges = new THREE.LineSegments(edgeGeometry, new THREE.LineBasicMaterial({ color: 0x38bdf8 }));
      scene.add(edges);

      // the four cut-away corner squares and the original sheet, as dashed outlines
      const cutPositions = new Float32Array(4 * 4 * 2 * 3 + 4 * 2 * 3);
      const cutGeometry = new THREE.BufferGeometry();
      cutGeometry.setAttribute('position', new THREE.BufferAttribute(cutPositions, 3));
      const cuts = new THREE.LineSegments(
        cutGeometry,
        new THREE.LineDashedMaterial({ color: 0xf43f5e, dashSize: 0.08, gapSize: 0.06, transparent: true, opacity: 0.8 })
      );
      scene.add(cuts);

      // the volume the box holds, as a translucent indigo block
      const ghost = new THREE.Mesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshPhongMaterial({ color: 0x818cf8, transparent: true, opacity: 0.25, depthWrite: false })
      );
      scene.add(ghost);

      // a faint floor grid
      const grid = new THREE.GridHelper(8, 16, 0x334155, 0x1e293b);
      grid.rotation.x = Math.PI / 2;
      grid.position.z = -0.01;
      scene.add(grid);

      const labelX = textSprite('x', { color: '#f43f5e', size: 0.32 });
      const labelW = textSprite('W', { color: '#e2e8f0', size: 0.3 });
      const labelH = textSprite('H', { color: '#e2e8f0', size: 0.3 });
      scene.add(labelX, labelW, labelH);

      // pull the camera back on narrow (portrait) canvases so the sheet stays in frame
      let fittedAspect = 0;
      const baseDistance = camera.position.distanceTo(controls.target);
      let seen = -1;
      return () => {
        if (Math.abs(camera.aspect - fittedAspect) > 0.02) {
          fittedAspect = camera.aspect;
          const offset = camera.position.clone().sub(controls.target);
          offset.setLength(baseDistance * Math.max(1, 1.1 / camera.aspect));
          camera.position.copy(controls.target).add(offset);
        }
        const s = stateRef.current;
        if (s.version === seen) return;
        seen = s.version;
        const k = SCENE_SPAN / Math.max(s.W, s.H);
        const hw = ((s.W - 2 * s.x) / 2) * k;
        const hh = ((s.H - 2 * s.x) / 2) * k;
        const c = s.x * k;
        const phi = (s.fold * Math.PI) / 180;
        const cp = Math.cos(phi);
        const sp = Math.sin(phi);

        const quads: [number, number, number][][] = [
          [[-hw, -hh, 0], [hw, -hh, 0], [hw, hh, 0], [-hw, hh, 0]],
        ];
        const flap = (a: [number, number, number], b: [number, number, number], d: [number, number, number]) => {
          const off = (p: [number, number, number]): [number, number, number] => [p[0] + c * d[0], p[1] + c * d[1], p[2] + c * d[2]];
          quads.push([a, b, off(b), off(a)]);
        };
        flap([-hw, -hh, 0], [hw, -hh, 0], [0, -cp, sp]);
        flap([hw, hh, 0], [-hw, hh, 0], [0, cp, sp]);
        flap([-hw, hh, 0], [-hw, -hh, 0], [-cp, 0, sp]);
        flap([hw, -hh, 0], [hw, hh, 0], [cp, 0, sp]);
        let e = 0;
        quads.forEach((quad, q) => {
          quad.forEach((p, i) => positions.set(p, 3 * (4 * q + i)));
          for (let i = 0; i < 4; i++) {
            edgePositions.set(quad[i], e);
            edgePositions.set(quad[(i + 1) % 4], e + 3);
            e += 6;
          }
        });
        geometry.attributes.position.needsUpdate = true;
        geometry.computeVertexNormals();
        geometry.computeBoundingSphere();
        edgeGeometry.attributes.position.needsUpdate = true;
        edgeGeometry.computeBoundingSphere();

        let j = 0;
        const seg = (p: number[], q: number[]) => {
          cutPositions.set(p, j);
          cutPositions.set(q, j + 3);
          j += 6;
        };
        const z = 0.002;
        for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
          const x0 = sx * hw;
          const y0 = sy * hh;
          const x1 = sx * (hw + c);
          const y1 = sy * (hh + c);
          seg([x0, y1, z], [x1, y1, z]);
          seg([x1, y1, z], [x1, y0, z]);
          seg([x0, y0, z], [x0, y1, z]);
          seg([x0, y0, z], [x1, y0, z]);
        }
        const W2 = hw + c;
        const H2 = hh + c;
        seg([-hw, -H2, z], [hw, -H2, z]);
        seg([-hw, H2, z], [hw, H2, z]);
        seg([-W2, -hh, z], [-W2, hh, z]);
        seg([W2, -hh, z], [W2, hh, z]);
        cutGeometry.attributes.position.needsUpdate = true;
        cutGeometry.computeBoundingSphere();
        cuts.computeLineDistances();
        cuts.visible = c > 1e-3;

        const depth = c * sp;
        ghost.visible = depth > 1e-3 && hw > 1e-3 && hh > 1e-3;
        ghost.scale.set(2 * hw * 0.995, 2 * hh * 0.995, Math.max(1e-3, depth * 0.995));
        ghost.position.set(0, 0, depth / 2);
        (ghost.material as THREE.MeshPhongMaterial).opacity = 0.08 + 0.3 * (s.fold / 90) ** 2;

        labelX.position.set(hw + c / 2, -hh - c - 0.25, 0.05);
        labelX.visible = c > 0.05;
        labelW.position.set(0, -H2 - 0.45, 0);
        labelH.position.set(W2 + 0.45, 0, 0);
      };
    }
  );

  // ------------------------------------------------------------ V(x)
  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const top = best.volume * 1.18;
      const view = makeView({ xMin: -xMax * 0.06, xMax: xMax * 1.04, yMin: -top * 0.08, yMax: top }, width, height);
      viewRef.current = view;
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: 'x (cm)' });
      drawFunction(ctx, view, (t) => boxVolume(W, H, t), { from: 0, to: xMax, color: INK.f, width: 2.5 });
      // the best box
      drawSegment(ctx, view, view.xMin, best.volume, view.xMax, best.volume, { color: 'rgba(52, 211, 153, 0.35)', dash: [5, 5], width: 1 });
      drawSegment(ctx, view, best.x, 0, best.x, best.volume, { color: 'rgba(52, 211, 153, 0.35)', dash: [5, 5], width: 1 });
      ctx.save();
      ctx.shadowColor = INK.good;
      ctx.shadowBlur = 12;
      drawPoint(ctx, view, best.x, best.volume, { color: INK.good, r: 6 });
      ctx.restore();
      drawLabel(ctx, view, `max ${fmt(best.volume, 4)} cm³`, best.x, best.volume, { color: INK.good, dx: 8, dy: -8 });
      // the current cut and its tangent
      const tangentHalf = xMax * 0.18;
      drawSegment(ctx, view, x - tangentHalf, V - dV * tangentHalf, x + tangentHalf, V + dV * tangentHalf, { color: INK.df, width: 2 });
      drawSegment(ctx, view, x, 0, x, V, { color: 'rgba(244, 63, 94, 0.45)', width: 1, dash: [3, 4] });
      ctx.save();
      ctx.shadowColor = INK.white;
      ctx.shadowBlur = 10;
      drawPoint(ctx, view, x, V, { color: INK.white, r: 6 });
      ctx.restore();
      drawScreenText(ctx, `volume V(x) = x(${W} − 2x)(${H} − 2x) cm³`, 10, 8, { color: INK.f });
      drawScreenText(ctx, `tangent slope V′(x) = ${fmt(dV, 3)}`, 10, 26, { color: INK.df });
      drawScreenText(ctx, 'drag along the curve', width - 10, height - 20, { color: INK.muted, align: 'right', font: '11px ui-sans-serif, system-ui, sans-serif' });
    },
    [W, H, x, V, dV, best, xMax]
  );

  useAnimationFrame((dt) => {
    if (!anim) return;
    const k = 1 - Math.exp(-dt * 5);
    // move the cut first, then fold
    const nx = Math.abs(anim.x - x) < 0.002 * xMax ? anim.x : x + (anim.x - x) * k;
    const doneX = nx === anim.x;
    const nf = doneX ? (Math.abs(anim.fold - fold) < 0.3 ? anim.fold : fold + (anim.fold - fold) * k) : fold;
    setX(nx);
    setFold(nf);
    if (doneX && nf === anim.fold) setAnim(null);
  }, anim !== null);

  const moveCut = (px: number) => {
    const view = viewRef.current;
    if (!view) return;
    setAnim(null);
    setX(clamp(view.wx(px), 0, xMax));
  };

  const setSheet = (w: number, h: number) => {
    setW(w);
    setH(h);
    setX((cur) => Math.min(cur, Math.min(w, h) / 2));
  };

  const shape =
    x < best.x * 0.6
      ? 'A shallow tray: plenty of floor, hardly any walls. Cutting deeper still adds volume, so V′ is positive.'
      : x > best.x * 1.4
        ? 'A narrow chimney: tall walls around a shrinking floor. A smaller cut would hold more, so V′ is negative.'
        : null;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <div
          ref={containerRef}
          className="w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`A ${W} by ${H} centimetre sheet with ${fmt(x, 3)} centimetre squares cut from the corners, folded ${Math.round(fold)} degrees. Drag to rotate.`}
        />
        <canvas
          ref={canvasRef}
          className="block w-full cursor-ew-resize border-t md:border-l md:border-t-0"
          style={{ height: HEIGHT, touchAction: 'none' }}
          role="img"
          aria-label={`Graph of the volume V(x) for cuts from 0 to ${fmt(xMax, 3)} cm, with the current cut and the maximum at x = ${fmt(best.x, 4)} marked.`}
          onPointerDown={(e) => {
            draggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            moveCut(pointerPos(e)[0]);
          }}
          onPointerMove={(e) => draggingRef.current && moveCut(pointerPos(e)[0])}
          onPointerUp={() => (draggingRef.current = false)}
          onPointerCancel={() => (draggingRef.current = false)}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(V, 4)}`} label="volume V(x), cm³" tone="cyan" />
          <DemoStat value={fmt(dV, 3)} label="V′(x), cm³ per cm of cut" tone="rose" />
          <DemoStat value={fmt(best.x, 5)} label="best cut x*, cm" tone="emerald" />
          <DemoStat value={fmt(best.volume, 5)} label="largest volume, cm³" tone="emerald" />
        </div>
        <DemoCallout>
          {atBest ? (
            <>
              This is the best box: V′(x) = 0, the tangent is level, and no other cut holds more than{' '}
              <strong>{fmt(best.volume, 5)} cm³</strong>. The exact cut is x* = [(W + H) − √(W² − WH + H²)] / 6 ={' '}
              {fmt(best.x, 6)} cm.
            </>
          ) : (
            <>
              Cut x = {fmt(x, 3)} cm gives a {fmt(W - 2 * x, 3)} × {fmt(H - 2 * x, 3)} × {fmt(x, 3)} box holding{' '}
              <strong>{fmt(V, 4)} cm³</strong>, {fmt((100 * V) / best.volume, 3)}% of the best. {shape}
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Sheet width W" value={W} displayValue={`${W} cm`} min={8} max={40} step={1} onValueChange={(w) => setSheet(w, H)} />
          <LabeledSlider label="Sheet height H" value={H} displayValue={`${H} cm`} min={8} max={40} step={1} onValueChange={(h) => setSheet(W, h)} />
          <LabeledSlider
            label="Corner cut x"
            value={x}
            displayValue={`${fmt(x, 3)} cm`}
            min={0}
            max={xMax}
            step={xMax / 400}
            tone="rose"
            onValueChange={(v) => {
              setAnim(null);
              setX(v);
            }}
          />
          <LabeledSlider
            label="Fold"
            value={fold}
            displayValue={`${Math.round(fold)}°`}
            min={0}
            max={90}
            step={1}
            onValueChange={(v) => {
              setAnim(null);
              setFold(v);
            }}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setAnim({ x: best.x, fold: 90 })}>
            Find the best box
          </ActionButton>
          <ActionButton onClick={() => setAnim({ x, fold: fold > 45 ? 0 : 90 })}>{fold > 45 ? 'Unfold' : 'Fold up'}</ActionButton>
          <ActionButton onClick={() => setSheet(20, 20)}>Square sheet</ActionButton>
        </div>
        <DemoNote>
          Drag the 3D view to turn the box. The indigo block is the space the box holds. For a square sheet the best cut
          is exactly one sixth of the side, whatever its size; for a W × H sheet it is the smaller root of
          V′(x) = 12x² − 4(W + H)x + WH.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
