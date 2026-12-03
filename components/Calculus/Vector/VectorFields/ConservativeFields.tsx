'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { INK, type PlotView, clear, drawAxes, drawScreenText, makeView, pointerPos, useCanvas } from '../../shared/plot';
import { contourSegments } from '../../shared/three';
import { compile2, parse } from '@/lib/calculus/expr';
import { compileField } from '@/lib/calculus/vectorFields';
import { type P2, bezierPath, lineIntegral, workProfile, windingNumber } from '@/lib/calculus/lineIntegrals';
import { cachedLayer, drawFieldArrows, drawHandle, drawScalarImage, pickHandle, polylineChevrons, scalarImage, strokePolyline, typicalSpeed } from '../fieldKit';
import { fmt } from '../sceneKit';
import { MathText } from '@/components/shared/MathText';

/**
 * Path independence. Two paths share their endpoints A and B. In a gradient
 * field F = ∇φ the potential φ is drawn as a coloured height map with
 * contours, and both paths do the same work, φ(B) − φ(A), however they
 * wander; a closed loop does none. The rotation field has no potential and
 * the two works differ. The vortex is the subtle case: its curl is zero
 * wherever it is defined, yet a loop round the origin picks up 2π, because
 * its “potential” θ = atan2(y, x) cannot be made single-valued around the hole.
 */

const HEIGHT = 420;
const C1 = INK.f;
const C2 = INK.violet;

interface Option {
  id: string;
  label: string;
  P: string;
  Q: string;
  /** a potential, if there is one (for the vortex, the angle θ, which is only local) */
  phi?: string;
  phiText?: string;
  local?: boolean;
}

const OPTIONS: Option[] = [
  { id: 'xy', label: '∇(xy)', P: 'y', Q: 'x', phi: 'x y', phiText: 'xy' },
  { id: 'wave', label: '∇(sin x cos y)', P: 'cos(x) cos(y)', Q: '-sin(x) sin(y)', phi: 'sin(x) cos(y)', phiText: 'sin x cos y' },
  {
    id: 'hill',
    label: '∇(two hills)',
    P: '-2(x - 1) e^(-((x - 1)^2 + y^2)) - 2(x + 1) e^(-((x + 1)^2 + (y - 1)^2))',
    Q: '-2y e^(-((x - 1)^2 + y^2)) - 2(y - 1) e^(-((x + 1)^2 + (y - 1)^2))',
    phi: 'e^(-((x - 1)^2 + y^2)) + e^(-((x + 1)^2 + (y - 1)^2))',
    phiText: 'e^(−((x − 1)² + y²)) + e^(−((x + 1)² + (y − 1)²))',
  },
  { id: 'rotation', label: 'Rotation (−y, x)', P: '-y', Q: 'x' },
  { id: 'vortex', label: 'Vortex (−y, x)/r²', P: '-y/(x^2 + y^2)', Q: 'x/(x^2 + y^2)', local: true, phiText: 'θ = atan2(y, x)' },
];

const START: { A: P2; B: P2; c: [P2, P2]; d: [P2, P2] } = {
  A: [-2.2, -0.9],
  B: [2.1, 1.0],
  c: [
    [-1.8, 2.2],
    [0.6, 2.4],
  ],
  d: [
    [-0.6, -2.6],
    [1.9, -2.2],
  ],
};

export function ConservativeFields() {
  const [optId, setOptId] = useState('xy');
  const opt = OPTIONS.find((o) => o.id === optId)!;
  const [A, setA] = useState<P2>(START.A);
  const [B, setB] = useState<P2>(START.B);
  const [c, setC] = useState<[P2, P2]>(START.c);
  const [d, setD] = useState<[P2, P2]>(START.d);

  const field = useMemo(() => compileField(opt.P, opt.Q), [opt]);
  const phi = useMemo(() => {
    if (opt.phi) return compile2(parse(opt.phi, ['x', 'y']));
    if (opt.local) return (x: number, y: number) => Math.atan2(y, x);
    return null;
  }, [opt]);

  const path1 = useMemo(() => bezierPath([A, c[0], c[1], B]), [A, B, c]);
  const path2 = useMemo(() => bezierPath([A, d[0], d[1], B]), [A, B, d]);
  const W1 = useMemo(() => lineIntegral(field, path1, 256, 8), [field, path1]);
  const W2 = useMemo(() => lineIntegral(field, path2, 256, 8), [field, path2]);
  const prof1 = useMemo(() => workProfile(field, path1, 240), [field, path1]);
  const prof2 = useMemo(() => workProfile(field, path2, 240), [field, path2]);
  const winding = useMemo(() => {
    // the loop: out along path 1, back along path 2
    const xs = [...prof1.x, ...[...prof2.x].reverse()];
    const ys = [...prof1.y, ...[...prof2.y].reverse()];
    return windingNumber(xs, ys, 0, 0);
  }, [prof1, prof2]);

  // the curl, symbolically, and checked numerically away from the origin
  const curlCheck = useMemo(() => {
    let max = 0;
    for (let j = 0; j <= 30; j++)
      for (let i = 0; i <= 30; i++) {
        const x = -3 + (6 * i) / 30 + 0.013;
        const y = -3 + (6 * j) / 30 + 0.007;
        if (Math.hypot(x, y) < 0.1) continue;
        const v = Math.abs(field.curl(x, y));
        if (Number.isFinite(v)) max = Math.max(max, v);
      }
    return { max, zero: max < 1e-9 };
  }, [field]);

  const handles: P2[] = [A, B, c[0], c[1], d[0], d[1]];
  const drag = useRef(-1);
  const viewRef = useRef<PlotView | null>(null);
  const layer = useRef(cachedLayer());

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -3, xMax: 3, yMin: -3, yMax: 3 }, width, height, { equal: true });
      viewRef.current = view;
      const bg = layer.current.get(opt.id, width, height, (g) => {
        clear(g, view);
        if (phi) {
          const img = scalarImage(phi, view, { cell: 3, signed: false, alpha: 0.5 });
          if (img) {
            drawScalarImage(g, view, img.image);
            // contours of φ
            const levels: number[] = [];
            const n = opt.local ? 12 : 14;
            for (let k = 1; k < n; k++) levels.push(img.min + ((img.max - img.min) * k) / n);
            const sets = contourSegments(phi, [view.xMin, view.xMax], [view.yMin, view.yMax], levels, 140);
            g.strokeStyle = 'rgba(226, 232, 240, 0.35)';
            g.lineWidth = 1;
            g.beginPath();
            for (const set of sets)
              for (const [x0, y0, x1, y1] of set.segments) {
                // skip the branch cut of atan2, where the “contour” is a jump
                if (opt.local && Math.abs(phi((x0 + x1) / 2, (y0 + y1) / 2) - set.level) > 0.5) continue;
                g.moveTo(view.sx(x0), view.sy(y0));
                g.lineTo(view.sx(x1), view.sy(y1));
              }
            g.stroke();
          }
          if (opt.local) {
            // the branch cut along the negative x-axis
            g.strokeStyle = 'rgba(244, 63, 94, 0.8)';
            g.setLineDash([6, 4]);
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(view.sx(0), view.sy(0));
            g.lineTo(view.sx(view.xMin), view.sy(0));
            g.stroke();
            g.setLineDash([]);
          }
        }
        drawAxes(g, view, { xLabel: 'x', yLabel: 'y', grid: !phi });
        drawFieldArrows(g, view, field, { spacing: 34, alpha: 0.6, scale: typicalSpeed(field, view) });
        if (opt.local) {
          g.fillStyle = INK.bad;
          g.beginPath();
          g.arc(view.sx(0), view.sy(0), 4, 0, 2 * Math.PI);
          g.fill();
        }
      });
      if (bg) ctx.drawImage(bg, 0, 0, width, height);

      // the two paths with their control polygons
      ctx.setLineDash([3, 5]);
      ctx.lineWidth = 1;
      for (const [cp, col] of [
        [c, C1],
        [d, C2],
      ] as const) {
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.moveTo(view.sx(A[0]), view.sy(A[1]));
        ctx.lineTo(view.sx(cp[0][0]), view.sy(cp[0][1]));
        ctx.lineTo(view.sx(cp[1][0]), view.sy(cp[1][1]));
        ctx.lineTo(view.sx(B[0]), view.sy(B[1]));
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.setLineDash([]);
      for (const [prof, col] of [
        [prof1, C1],
        [prof2, C2],
      ] as const) {
        const pts: [number, number][] = [];
        for (let i = 0; i < prof.n; i++) pts.push([prof.x[i], prof.y[i]]);
        strokePolyline(ctx, view, pts, { color: col, width: 3.5 });
        polylineChevrons(ctx, view, pts, { color: col, every: 60, size: 6 });
      }
      drawHandle(ctx, view, A[0], A[1], { color: INK.white, label: 'A', filled: true, r: 6 });
      drawHandle(ctx, view, B[0], B[1], { color: INK.white, label: 'B', filled: true, r: 6 });
      for (const p of c) drawHandle(ctx, view, p[0], p[1], { color: C1, r: 5 });
      for (const p of d) drawHandle(ctx, view, p[0], p[1], { color: C2, r: 5 });
      drawScreenText(ctx, '— path 1', 8, 8, { color: C1 });
      drawScreenText(ctx, '— path 2', 8, 24, { color: C2 });
      if (phi) {
        drawScreenText(ctx, opt.local ? 'colour: the angle θ (jumps by 2π across the dashed cut)' : 'colour and contours: the potential φ', 8, height - 20, {
          color: INK.muted,
          font: '11px ui-sans-serif, system-ui',
        });
      } else {
        drawScreenText(ctx, 'no potential: this field is not a gradient', 8, height - 20, { color: INK.muted, font: '11px ui-sans-serif, system-ui' });
      }
    },
    [opt, phi, field, prof1, prof2, A, B, c, d]
  );

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const [px, py] = pointerPos(e);
    drag.current = pickHandle(view, handles, px, py, 18);
    if (drag.current >= 0) e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    const i = drag.current;
    if (!view || i < 0) return;
    const [px, py] = pointerPos(e);
    const p: P2 = [Math.max(-2.9, Math.min(2.9, view.wx(px))), Math.max(-2.9, Math.min(2.9, view.wy(py)))];
    if (i === 0) setA(p);
    else if (i === 1) setB(p);
    else if (i < 4) setC(i === 2 ? [p, c[1]] : [c[0], p]);
    else setD(i === 4 ? [p, d[1]] : [d[0], p]);
  };

  const potentialDiff = phi && !opt.local ? phi(...B) - phi(...A) : NaN;
  const loop = W1 - W2;
  const same = Math.abs(loop) < 1e-6 * Math.max(1, Math.abs(W1));
  const closed = Math.hypot(A[0] - B[0], A[1] - B[1]) < 1e-9;

  let story: string;
  if (opt.phi) {
    story = `Both paths do the same work, φ(B) − φ(A) = ${fmt(potentialDiff, 4)}, however you drag them: the integral of a gradient only depends on where you start and finish. ${closed ? 'With A = B each path is a closed loop, and the work round it is zero.' : 'Drag B onto A and each path becomes a loop that does no work.'}`;
  } else if (opt.id === 'rotation') {
    story = `The two works differ by ${fmt(loop, 4)}: this field is not a gradient. Going out along path 1 and back along path 2 is a loop, and the work round it is twice the area it encloses (counted with sign), because the curl is 2 everywhere.`;
  } else {
    story =
      winding === 0
        ? `Both paths pass the same side of the origin, so the loop they make does not enclose it, and the works agree (${fmt(W1, 4)}). Locally the vortex is the gradient of the angle θ, and here the angle can be followed continuously along both paths.`
        : `The loop formed by the two paths winds ${Math.abs(winding) === 1 ? 'once' : `${Math.abs(winding)} times`} round the origin, and the works differ by ${fmt(loop, 4)} = ${winding < 0 ? '−' : ''}${Math.abs(winding) === 1 ? '' : Math.abs(winding)}2π. The curl is zero wherever the field is defined, but the origin is a hole in the domain: following θ once round it adds 2π, so there is no single-valued potential.`;
  }

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label="Two paths from A to B through a vector field, drawn over the potential function when there is one. Drag the endpoints and control points."
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={() => (drag.current = -1)}
        onPointerCancel={() => (drag.current = -1)}
      />
      <DemoControls>
        <OptionGroup aria-label="Field" value={optId} options={OPTIONS.map((o) => ({ value: o.id, label: o.label }))} onValueChange={setOptId} />
        <div className="space-y-1 rounded-lg border bg-muted/30 p-3 font-mono text-xs break-words">
          <div>
            F = ({opt.P.replace(/-/g, '−')}, {opt.Q.replace(/-/g, '−')})
          </div>
          <div>
            {opt.phiText ? (opt.local ? `local potential: ${opt.phiText} (not continuous round the origin)` : `φ = ${opt.phiText}`) : 'no potential function'}
          </div>
          <div>
            curl check ∂Q/∂x − ∂P/∂y = <MathText>{field.curlText}</MathText>
            {curlCheck.zero
              ? field.curlText === '0'
                ? opt.local
                  ? ' (for (x, y) ≠ (0, 0))'
                  : ''
                : ' = 0 (checked on a grid)'
              : ''}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(W1, 4)} label="∫ along path 1" tone="cyan" />
          <DemoStat value={fmt(W2, 4)} label="∫ along path 2" tone="purple" />
          <DemoStat value={opt.phi ? fmt(potentialDiff, 4) : '—'} label="φ(B) − φ(A)" tone="emerald" />
          <DemoStat value={fmt(loop, 4)} label={opt.local ? `loop ∮ (winds ${winding}× round 0)` : 'loop ∮ = path 1 − path 2'} tone={same ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone={same ? 'emerald' : 'rose'}><MathText>{story}</MathText></DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setB(A)}>Close the paths (B = A)</ActionButton>
          <ActionButton
            onClick={() => {
              setA(START.A);
              setB(START.B);
              setC(START.c);
              setD(START.d);
            }}
          >
            Reset paths
          </ActionButton>
        </div>
        <DemoNote>
          Drag A, B and the coloured control points: each path is a cubic Bézier curve. Integrals use 256 panels of
          8-point Gauss–Legendre. The curl is differentiated symbolically and also evaluated on a grid avoiding the
          origin. For the vortex, a path through the origin itself passes through the singularity and its integral
          is meaningless; keep the paths clear of the red dot.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
