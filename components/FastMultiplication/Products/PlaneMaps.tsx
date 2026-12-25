'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { Board, Caption, DragArea, Key, MatrixView, Panels, PixelSvg } from '../shared/Kit';
import { INK } from '../shared/palette';

type M2 = [number, number, number, number];
/** A 2 × 2 matrix stored by rows: [a, b, c, d] is (a b; c d). */
const apply = ([a, b, c, d]: M2, [x, y]: readonly [number, number]): [number, number] => [a * x + b * y, c * x + d * y];
const times = ([a, b, c, d]: M2, [e, f, g, h]: M2): M2 => [a * e + b * g, a * f + b * h, c * e + d * g, c * f + d * h];
/** A letter F, so that turning it over shows. */
const SHAPE: [number, number][] = [[0, 0], [0, 1], [0.6, 1], [0.6, 0.85], [0.15, 0.85], [0.15, 0.6], [0.45, 0.6], [0.45, 0.45], [0.15, 0.45], [0.15, 0], [0, 0]];
const fmt = (v: number) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(2).replace(/0$/, ''));
const snap = (v: number) => Math.max(-2, Math.min(2, Math.round(v * 4) / 4));

/** One plane with a matrix's two columns as handles to drag, and the shapes it carries. */
function Plane({ m, colour, before, after, onColumn, label }: { m: M2 | null; colour: string; before: M2; after: M2; onColumn?: (column: 0 | 1, p: [number, number]) => void; label: string }) {
  const dragging = useRef<0 | 1 | null>(null);
  return (
    <DragArea>
    <PixelSvg
      height={(w) => Math.min(230, w)}
      label={label}
    >
      {(w, h) => {
        const s = Math.min(w, h) / 5.2;
        const [cx, cy] = [w / 2, h / 2];
        const X = (x: number) => cx + x * s;
        const Y = (y: number) => cy - y * s;
        const path = (t: M2) => SHAPE.map((p, i) => `${i ? 'L' : 'M'}${X(apply(t, p)[0]).toFixed(1)},${Y(apply(t, p)[1]).toFixed(1)}`).join('');
        const cols: [number, number][] = m ? [[m[0], m[2]], [m[1], m[3]]] : [];
        return (
          <g
            onPointerDown={(e) => {
              if (!onColumn) return;
              const box = (e.currentTarget.ownerSVGElement ?? (e.currentTarget as unknown as SVGSVGElement)).getBoundingClientRect();
              const [px, py] = [((e.clientX - box.left) / box.width) * w, ((e.clientY - box.top) / box.height) * h];
              const near = cols.map(([x, y]) => Math.hypot(X(x) - px, Y(y) - py));
              const k = near[0] <= near[1] ? 0 : 1;
              if (near[k] < 30) {
                dragging.current = k as 0 | 1;
                (e.target as Element).setPointerCapture?.(e.pointerId);
              }
            }}
            onPointerMove={(e) => {
              if (dragging.current === null || !onColumn) return;
              const box = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
              const [px, py] = [((e.clientX - box.left) / box.width) * w, ((e.clientY - box.top) / box.height) * h];
              onColumn(dragging.current, [snap((px - cx) / s), snap((cy - py) / s)]);
            }}
            onPointerUp={() => (dragging.current = null)}
            onPointerCancel={() => (dragging.current = null)}
          >
            <rect x={0} y={0} width={w} height={h} fill="transparent" />
            {[-2, -1, 0, 1, 2].map((t) => (
              <g key={t}>
                <line x1={X(t)} x2={X(t)} y1={0} y2={h} stroke={t ? INK.grid : INK.axis} />
                <line y1={Y(t)} y2={Y(t)} x1={0} x2={w} stroke={t ? INK.grid : INK.axis} />
              </g>
            ))}
            <path d={path(before)} fill="none" stroke={INK.faint} strokeWidth={2} />
            <path d={path(after)} fill={`${colour}33`} stroke={colour} strokeWidth={2} />
            {cols.map(([x, y], k) => (
              <g key={k} data-grab={onColumn ? '' : undefined}>
                <circle cx={X(x)} cy={Y(y)} r={26} fill="transparent" />
                <line x1={X(0)} y1={Y(0)} x2={X(x)} y2={Y(y)} stroke={colour} strokeWidth={2.5} />
                <circle cx={X(x)} cy={Y(y)} r={11} fill={colour} stroke="#0a0a1a" strokeWidth={2} style={{ cursor: 'grab' }} />
                <text x={X(x)} y={Y(y) + 4} fontSize={11} textAnchor="middle" fill="#0a0a1a">{k + 1}</text>
              </g>
            ))}
          </g>
        );
      }}
    </PixelSvg>
    </DragArea>
  );
}

const ID: M2 = [1, 0, 0, 1];

/** Drag the columns of two matrices and see the map that does one after the other. */
export function PlaneMaps() {
  const [B, setB] = useState<M2>([1, 0.5, 0, 1]);
  const [A, setA] = useState<M2>([0, -1, 1, 0]);
  const [picked, setPicked] = useState<{ which: 'A' | 'B'; i: number }>({ which: 'A', i: 0 });
  const C = times(A, B);
  const setColumn = (set: React.Dispatch<React.SetStateAction<M2>>) => (k: 0 | 1, [x, y]: [number, number]) => set((m) => (k === 0 ? [x, m[1], y, m[3]] : [m[0], x, m[2], y]));
  const current = picked.which === 'A' ? A : B;
  const row = Math.floor(picked.i / 2);
  return (
    <DemoFrame>
      <Board>
        <Caption>Drag the numbered handles: they are where each matrix sends the two arrows of the grid, and so they are its columns. The first picture is B acting on the grey letter, the second is A acting on B’s result, and the last is the single matrix AB.</Caption>
        <Panels three>
          <div>
            <Caption>B</Caption>
            <Plane m={B} colour={INK.b} before={ID} after={B} onColumn={setColumn(setB)} label="The map B: drag its two columns" />
          </div>
          <div>
            <Caption>A, applied after B</Caption>
            <Plane m={A} colour={INK.a} before={B} after={C} onColumn={setColumn(setA)} label="The map A applied to B's result: drag A's two columns" />
          </div>
          <div>
            <Caption>AB in one step</Caption>
            <Plane m={C} colour={INK.c} before={ID} after={C} label="The product AB applied to the letter" />
          </div>
        </Panels>
        <div className="flex flex-wrap items-center gap-3 font-mono">
          <MatrixView values={A} columns={2} colour={INK.a} label="A" format={fmt} onPick={(i) => setPicked({ which: 'A', i })} picked={picked.which === 'A' ? picked.i : undefined} />
          <span>×</span>
          <MatrixView values={B} columns={2} colour={INK.b} label="B" format={fmt} onPick={(i) => setPicked({ which: 'B', i })} picked={picked.which === 'B' ? picked.i : undefined} />
          <span>=</span>
          <MatrixView values={C} columns={2} colour={INK.c} label="AB" format={fmt} />
        </div>
        <p className="font-mono text-xs" style={{ color: INK.dim }}>
          Top left of AB = {fmt(A[0])} × {fmt(B[0])} + {fmt(A[1])} × {fmt(B[2])} = {fmt(C[0])}: row 1 of A against column 1 of B.
        </p>
        <Key items={[[INK.b, 'B'], [INK.a, 'A'], [INK.c, 'AB'], [INK.faint, 'what each map starts from']]} />
      </Board>
      <DemoControls>
        <LabeledSlider
          label={`${picked.which}, row ${row + 1}, column ${(picked.i % 2) + 1}`}
          value={current[picked.i]}
          min={-2}
          max={2}
          step={0.25}
          onValueChange={(v) => (picked.which === 'A' ? setA : setB)((m) => m.map((x, i) => (i === picked.i ? v : x)) as M2)}
        />
        <DemoCallout>
          Each entry of AB is a row of A against a column of B: two products and one addition. The whole 2 × 2 product takes 8 products. Doing the maps in the other order gives BA, which here is{' '}
          {times(B, A).every((v, i) => Math.abs(v - C[i]) < 1e-9) ? 'the same map: these two happen to commute' : 'a different map'}.
        </DemoCallout>
        <DemoNote>Press any entry of A or B to change it with the slider, or drag a handle. Handles snap to quarters.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
