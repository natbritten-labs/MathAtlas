'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { FunctionInput } from '../../shared/FunctionInput';
import { INK, type PlotView, clamp, clear, diverging, drawAxes, drawScreenText, makeView, pointerPos, useAnimationFrame, useCanvas } from '../../shared/plot';
import { type CompiledField, compileField } from '@/lib/calculus/vectorFields';
import { circlePath, type P2, type Path2 } from '@/lib/calculus/lineIntegrals';
import { circulation, closedSplinePath, outwardFlux, polarCurvePath, regionIntegral, samplePath, squarePath, tileGrid } from '@/lib/calculus/greens';
import { seededRandom } from '@/lib/calculus/numeric';
import { drawFieldArrows, drawHandle, pickHandle, polylineChevrons, strokePolyline } from '../fieldKit';
import { fmt } from '../sceneKit';
import { MathText } from '@/components/shared/MathText';

/**
 * Green’s theorem as bookkeeping. A region is cut into an n × n grid of
 * small squares; each square’s circulation ∮ F · dr is drawn as four little
 * arrows round its edge, coloured by whether the field helps (sky) or
 * hinders (rose) the counterclockwise trip. Every inner edge is walked twice,
 * once each way, by the two squares that share it, so those contributions
 * cancel in pairs; “Cancel” fades them out together, leaving only the
 * boundary. Each square’s circulation is about curl F × its area, so the sum
 * is a Riemann sum for ∬ curl F dA, and also the line integral round the
 * staircase boundary. In flux mode the same story runs with the outward flux
 * across each edge and the divergence.
 */

const HEIGHT = 440;
const SAMPLE = 480;

interface FieldChoice {
  id: string;
  label: string;
  P: string;
  Q: string;
}

const FIELDS: FieldChoice[] = [
  { id: 'ripples', label: 'Ripples', P: 'x cos(y)', Q: 'y sin(x)' },
  { id: 'rotation', label: 'Rotation', P: '-y', Q: 'x' },
  { id: 'eddies', label: 'Eddies', P: 'sin(y)', Q: 'sin(x)' },
  { id: 'spiral', label: 'Spiral source', P: 'x - y', Q: 'x + y' },
];

type Region = 'disc' | 'square' | 'blob' | 'spline';
type Mode = 'circulation' | 'flux';

const SPLINE_START: P2[] = [
  [1.9, -0.3],
  [1.3, 1.4],
  [-0.2, 1.1],
  [-1.6, 1.7],
  [-2, -0.2],
  [-0.9, -1.6],
  [0.8, -1.9],
];

function regionPath(region: Region, ctrl: readonly P2[]): Path2 {
  switch (region) {
    case 'disc':
      return circlePath([0, 0], 2);
    case 'square':
      return squarePath([0, 0], 1.75);
    case 'blob':
      return polarCurvePath(
        [0, 0],
        (t) => 1.75 + 0.35 * Math.cos(3 * t) + 0.18 * Math.sin(2 * t),
        (t) => -1.05 * Math.sin(3 * t) + 0.36 * Math.cos(2 * t)
      );
    default:
      return closedSplinePath(ctrl);
  }
}

const smooth = (t: number) => t * t * (3 - 2 * t);

export function GreensTiles() {
  const [fieldId, setFieldId] = useState('ripples');
  const [P, setP] = useState(FIELDS[0].P);
  const [Q, setQ] = useState(FIELDS[0].Q);
  const [region, setRegion] = useState<Region>('blob');
  const [ctrl, setCtrl] = useState<P2[]>(SPLINE_START);
  const [mode, setMode] = useState<Mode>('circulation');
  const [n, setN] = useState(8);
  const [cancel, setCancel] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [arrows, setArrows] = useState(false);
  const [hoverTile, setHoverTile] = useState<number>(-1);
  const viewRef = useRef<PlotView | null>(null);
  const drag = useRef<number>(-1);

  const field = useMemo<CompiledField | null>(() => {
    try {
      return compileField(P, Q);
    } catch {
      return null;
    }
  }, [P, Q]);

  const path = useMemo(() => regionPath(region, ctrl), [region, ctrl]);
  const poly = useMemo(() => samplePath(path, SAMPLE), [path]);

  // the grid covers the region’s bounding square, so tiles follow the region
  const box = useMemo(() => {
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const [x, y] of poly) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    const size = Math.max(x1 - x0, y1 - y0) * 1.0001;
    return { x0: (x0 + x1) / 2 - size / 2, y0: (y0 + y1) / 2 - size / 2, size };
  }, [poly]);

  const grid = useMemo(() => (field ? tileGrid(field, poly, box, n, mode) : null), [field, poly, box, n, mode]);

  const totals = useMemo(() => {
    if (!field) return null;
    const smoothLine = mode === 'circulation' ? circulation(field, path) : outwardFlux(field, path);
    const area = regionIntegral(mode === 'circulation' ? field.curl : field.divergence, poly, 160, 6);
    return { smoothLine, area };
  }, [field, path, poly, mode]);

  // a staggered moment for each inner edge to fade, so the cancellation ripples across
  const delays = useMemo(() => {
    const rand = seededRandom(n * 7919 + 17);
    return Float32Array.from({ length: 2 * (n + 1) * n }, () => rand() * 0.65);
  }, [n]);

  // tile values scaled for colour by the largest |tile| / h²
  const tileScale = useMemo(() => {
    if (!grid) return 1;
    let m = 0;
    for (let k = 0; k < n * n; k++) if (grid.inside[k]) m = Math.max(m, Math.abs(grid.tile[k]) / (grid.h * grid.h));
    return m || 1;
  }, [grid, n]);
  const edgeScale = useMemo(() => {
    if (!grid) return 1;
    let m = 0;
    for (const v of grid.horiz) m = Math.max(m, Math.abs(v));
    for (const v of grid.vert) m = Math.max(m, Math.abs(v));
    return m || 1;
  }, [grid]);

  useAnimationFrame((dt) => {
    setCancel((c) => {
      const next = c + dt / 3.2;
      if (next >= 1) {
        setPlaying(false);
        return 1;
      }
      return next;
    });
  }, playing);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -2.6, xMax: 2.6, yMin: -2.6, yMax: 2.6 }, width, height, { equal: true });
      viewRef.current = view;
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'y', labels: true });
      if (field && arrows) drawFieldArrows(ctx, view, field, { spacing: 30, alpha: 0.35 });
      if (!grid) return;
      const { h, x0, y0, inside } = grid;
      const isIn = (i: number, j: number) => i >= 0 && j >= 0 && i < n && j < n && inside[j * n + i] === 1;
      const px = Math.abs(h * view.scaleX);

      // tiles, coloured by circulation (or flux) per unit area ≈ curl (or div)
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          if (!isIn(i, j)) continue;
          const v = grid.tile[j * n + i] / (h * h);
          const [r, g, b] = diverging(v / tileScale);
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${j * n + i === hoverTile ? 0.95 : 0.6})`;
          ctx.fillRect(view.sx(x0 + i * h), view.sy(y0 + (j + 1) * h), px, px);
        }

      // each tile’s own four edges, inset towards its centre, in its counterclockwise order
      const inset = Math.min(0.16, 3.5 / Math.max(px, 1));
      const drawEdge = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, value: number, alpha: number) => {
        if (alpha <= 0.01) return;
        const sx0 = view.sx(ax + (cx - ax) * inset);
        const sy0 = view.sy(ay + (cy - ay) * inset);
        const sx1 = view.sx(bx + (cx - bx) * inset);
        const sy1 = view.sy(by + (cy - by) * inset);
        const t = clamp(Math.abs(value) / edgeScale, 0, 1);
        const col = value >= 0 ? '56, 189, 248' : '244, 63, 94';
        ctx.strokeStyle = `rgba(${col}, ${alpha * (0.35 + 0.65 * t)})`;
        ctx.fillStyle = ctx.strokeStyle;
        ctx.lineWidth = Math.max(0.8, Math.min(3, px / 14)) * (0.6 + 0.6 * t);
        ctx.beginPath();
        ctx.moveTo(sx0, sy0);
        ctx.lineTo(sx1, sy1);
        ctx.stroke();
        if (px < 12) return;
        const mx = (sx0 + sx1) / 2;
        const my = (sy0 + sy1) / 2;
        const L = Math.hypot(sx1 - sx0, sy1 - sy0) || 1;
        let ux = (sx1 - sx0) / L;
        let uy = (sy1 - sy0) / L;
        const s = Math.min(6, px * 0.16);
        if (mode === 'flux') {
          // an arrow across the edge, along the tile’s outward normal (screen: centre → edge), flipped for inflow
          const ox = mx - view.sx(cx);
          const oy = my - view.sy(cy);
          const ol = Math.hypot(ox, oy) || 1;
          ux = (ox / ol) * (value >= 0 ? 1 : -1);
          uy = (oy / ol) * (value >= 0 ? 1 : -1);
          ctx.beginPath();
          ctx.moveTo(mx - ux * s * 0.6, my - uy * s * 0.6);
          ctx.lineTo(mx + ux * s * 0.6, my + uy * s * 0.6);
          ctx.stroke();
          const hx = mx + ux * s;
          const hy = my + uy * s;
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          ctx.lineTo(hx - ux * s * 0.7 - uy * s * 0.45, hy - uy * s * 0.7 + ux * s * 0.45);
          ctx.lineTo(hx - ux * s * 0.7 + uy * s * 0.45, hy - uy * s * 0.7 - ux * s * 0.45);
          ctx.closePath();
          ctx.fill();
          return;
        }
        ctx.beginPath();
        ctx.moveTo(mx + ux * s, my + uy * s);
        ctx.lineTo(mx - ux * s * 0.4 - uy * s * 0.6, my - uy * s * 0.4 + ux * s * 0.6);
        ctx.lineTo(mx - ux * s * 0.4 + uy * s * 0.6, my - uy * s * 0.4 - ux * s * 0.6);
        ctx.closePath();
        ctx.fill();
      };
      const fade = (delay: number) => 1 - smooth(clamp((cancel - delay) / 0.35, 0, 1));
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          if (!isIn(i, j)) continue;
          const xa = x0 + i * h;
          const xb = xa + h;
          const ya = y0 + j * h;
          const yb = ya + h;
          const cx = xa + h / 2;
          const cy = ya + h / 2;
          const hb = j * n + i;
          const ht = (j + 1) * n + i;
          const vl = i * n + j;
          const vr = (i + 1) * n + j;
          const H = (n + 1) * n; // vertical edges follow horizontal ones in `delays`
          const aBottom = isIn(i, j - 1) ? fade(delays[hb]) : 1;
          const aTop = isIn(i, j + 1) ? fade(delays[ht]) : 1;
          const aLeft = isIn(i - 1, j) ? fade(delays[H + vl]) : 1;
          const aRight = isIn(i + 1, j) ? fade(delays[H + vr]) : 1;
          if (mode === 'circulation') {
            // counterclockwise: bottom →, right ↑, top ←, left ↓
            drawEdge(xa, ya, xb, ya, cx, cy, grid.horiz[hb], aBottom);
            drawEdge(xb, ya, xb, yb, cx, cy, grid.vert[vr], aRight);
            drawEdge(xb, yb, xa, yb, cx, cy, -grid.horiz[ht], aTop);
            drawEdge(xa, yb, xa, ya, cx, cy, -grid.vert[vl], aLeft);
          } else {
            // outward flux: bottom −y, right +x, top +y, left −x
            drawEdge(xa, ya, xb, ya, cx, cy, -grid.horiz[hb], aBottom);
            drawEdge(xb, ya, xb, yb, cx, cy, grid.vert[vr], aRight);
            drawEdge(xb, yb, xa, yb, cx, cy, grid.horiz[ht], aTop);
            drawEdge(xa, yb, xa, ya, cx, cy, -grid.vert[vl], aLeft);
          }
        }

      // the staircase boundary of the tiles, brightening as the inside cancels
      ctx.strokeStyle = `rgba(253, 230, 138, ${0.25 + 0.65 * cancel})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let j = 0; j <= n; j++)
        for (let i = 0; i < n; i++)
          if (isIn(i, j) !== isIn(i, j - 1)) {
            ctx.moveTo(view.sx(x0 + i * h), view.sy(y0 + j * h));
            ctx.lineTo(view.sx(x0 + (i + 1) * h), view.sy(y0 + j * h));
          }
      for (let i = 0; i <= n; i++)
        for (let j = 0; j < n; j++)
          if (isIn(i, j) !== isIn(i - 1, j)) {
            ctx.moveTo(view.sx(x0 + i * h), view.sy(y0 + j * h));
            ctx.lineTo(view.sx(x0 + i * h), view.sy(y0 + (j + 1) * h));
          }
      ctx.stroke();

      // the true boundary curve C, counterclockwise
      const closed = [...poly, poly[0]];
      strokePolyline(ctx, view, closed, { color: INK.white, width: 2 });
      polylineChevrons(ctx, view, closed, { color: INK.white, every: 60, size: 6 });
      if (region === 'spline') ctrl.forEach(([x, y], k) => drawHandle(ctx, view, x, y, { color: INK.highlight, r: 6, label: k === 0 ? 'drag' : undefined }));

      drawScreenText(ctx, mode === 'circulation' ? 'edge arrows: sky helps the counterclockwise trip, rose hinders it' : 'edge arrows: sky flows out of the tile, rose flows in', 8, height - 20, {
        color: INK.text,
        font: '11px ui-sans-serif, system-ui',
      });
    },
    [field, grid, n, mode, cancel, poly, region, ctrl, arrows, hoverTile, tileScale, edgeScale, delays]
  );

  const chooseField = (id: string) => {
    const f = FIELDS.find((q) => q.id === id)!;
    setFieldId(id);
    setP(f.P);
    setQ(f.Q);
  };

  const tileAt = (x: number, y: number) => {
    if (!grid) return -1;
    const i = Math.floor((x - grid.x0) / grid.h);
    const j = Math.floor((y - grid.y0) / grid.h);
    if (i < 0 || j < 0 || i >= n || j >= n || !grid.inside[j * n + i]) return -1;
    return j * n + i;
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view || region !== 'spline') return;
    const [px, py] = pointerPos(e);
    const k = pickHandle(view, ctrl, px, py, 18);
    if (k < 0) return;
    drag.current = k;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const [px, py] = pointerPos(e);
    const x = view.wx(px);
    const y = view.wy(py);
    if (drag.current >= 0) {
      const k = drag.current;
      setCtrl((c) => c.map((p, i) => (i === k ? [clamp(x, -2.5, 2.5), clamp(y, -2.5, 2.5)] : p)));
      return;
    }
    setHoverTile(tileAt(x, y));
  };

  const tiles = grid ? grid.inside.reduce((s, v) => s + v, 0) : 0;
  const hoverInfo =
    grid && field && hoverTile >= 0
      ? (() => {
          const i = hoverTile % n;
          const j = Math.floor(hoverTile / n);
          const cx = grid.x0 + (i + 0.5) * grid.h;
          const cy = grid.y0 + (j + 0.5) * grid.h;
          const local = mode === 'circulation' ? field.curl(cx, cy) : field.divergence(cx, cy);
          return { value: grid.tile[hoverTile], estimate: local * grid.h * grid.h };
        })()
      : null;
  const word = mode === 'circulation' ? 'circulation' : 'outward flux';
  // arrows still visible: every boundary edge, and both copies of each inner edge that has not yet faded
  let remaining = 0;
  if (grid) {
    remaining = grid.boundaryEdges;
    const H = (n + 1) * n;
    const isIn = (i: number, j: number) => i >= 0 && j >= 0 && i < n && j < n && grid.inside[j * n + i] === 1;
    for (let j = 1; j < n; j++) for (let i = 0; i < n; i++) if (isIn(i, j) && isIn(i, j - 1) && cancel < delays[j * n + i] + 0.34) remaining += 2;
    for (let i = 1; i < n; i++) for (let j = 0; j < n; j++) if (isIn(i, j) && isIn(i - 1, j) && cancel < delays[H + i * n + j] + 0.34) remaining += 2;
  }

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className={`block w-full touch-none ${region === 'spline' ? 'cursor-pointer' : 'cursor-crosshair'}`}
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`A region divided into small squares, each with arrows round its edges showing its ${word}. Shared inner edges cancel, leaving the boundary.`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={() => (drag.current = -1)}
        onPointerCancel={() => (drag.current = -1)}
        onPointerLeave={() => setHoverTile(-1)}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Region"
            value={region}
            options={[
              { value: 'disc', label: 'Disc' },
              { value: 'square', label: 'Square' },
              { value: 'blob', label: 'Blob' },
              { value: 'spline', label: 'Drag your own' },
            ]}
            onValueChange={setRegion}
          />
          <OptionGroup
            aria-label="Form of Green’s theorem"
            value={mode}
            options={[
              { value: 'circulation', label: 'Circulation and curl' },
              { value: 'flux', label: 'Flux and divergence' },
            ]}
            onValueChange={setMode}
          />
        </div>
        <OptionGroup
          aria-label="Field"
          value={fieldId}
          options={[...FIELDS.map((f) => ({ value: f.id, label: f.label })), { value: 'custom', label: 'Your own' }]}
          onValueChange={(id) => (id === 'custom' ? setFieldId('custom') : chooseField(id))}
        />
        {fieldId === 'custom' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <FunctionInput label="P(x, y) =" value={P} vars={['x', 'y']} onChange={(src) => setP(src)} />
            <FunctionInput label="Q(x, y) =" value={Q} vars={['x', 'y']} onChange={(src) => setQ(src)} />
          </div>
        )}
        {field && (
          <div className="rounded-lg border bg-muted/30 p-3 font-mono text-xs break-words">
            F = ({P}, {Q}),{' '}
            {mode === 'circulation' ? (
              <>
                curl F = <span className="text-pink-400"><MathText>{field.curlText}</MathText></span>
              </>
            ) : (
              <>
                div F = <span className="text-sky-400"><MathText>{field.divergenceText}</MathText></span>
              </>
            )}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={totals ? fmt(totals.smoothLine, 4) : '—'} label={<MathText>{mode === 'circulation' ? '∮_C F · dr round the curve' : '∮_C F · n ds round the curve'}</MathText>} tone="amber" />
          <DemoStat value={grid ? fmt(grid.sum, 4) : '—'} label={`sum of the ${tiles} tiles’ ${mode === 'circulation' ? 'circulations' : 'outward fluxes'}`} tone="purple" />
          <DemoStat value={totals ? fmt(totals.area, 4) : '—'} label={<MathText>{mode === 'circulation' ? '∬_R curl F dA' : '∬_R div F dA'}</MathText>} tone="emerald" />
          <DemoStat value={`${remaining}`} label="edge arrows still showing" tone="cyan" />
        </div>
        <DemoCallout>
          {hoverInfo ? (
            <>
              This tile’s {word} is {fmt(hoverInfo.value, 5)}; {mode === 'circulation' ? 'curl' : 'div'} F at its centre
              times its area is {fmt(hoverInfo.estimate, 5)}. Small squares measure the {mode === 'circulation' ? 'curl' : 'divergence'}.
            </>
          ) : cancel < 0.05 ? (
            <>
              Each of the {tiles} tiles carries its own {word}. On every inner edge two arrows sit side by side, one from
              each tile, pointing opposite ways with opposite colours. Press Cancel and watch them annihilate in pairs.
            </>
          ) : (
            <>
              {grid?.interiorEdges} inner edges cancel, leaving the {grid?.boundaryEdges} edges of the staircase boundary. The sum
              of the tiles, {grid ? fmt(grid.sum, 4) : ''}, equals the {word} round the staircase exactly
              {grid ? ` (${fmt(grid.boundarySum, 4)})` : ''}; refine the grid and the staircase hugs the curve, so both sides close in on{' '}
              {totals ? fmt(totals.area, 4) : ''}, the {mode === 'circulation' ? 'circulation' : 'flux'} round C.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="Grid n × n"
            value={n}
            displayValue={`${n} × ${n}`}
            min={2}
            max={40}
            step={1}
            onValueChange={(v) => {
              setN(v);
              setCancel(0);
              setPlaying(false);
            }}
          />
          <LabeledSlider label="Cancel shared edges" value={cancel} displayValue={`${Math.round(cancel * 100)}%`} min={0} max={1} step={0.01} onValueChange={(v) => {
            setPlaying(false);
            setCancel(v);
          }} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setCancel(0);
              setPlaying(true);
            }}
          >
            Cancel the inner edges
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setCancel(0);
            }}
          >
            Restore
          </ActionButton>
          <ToggleButton pressed={arrows} onPressedChange={setArrows}>
            Field arrows
          </ToggleButton>
          {region === 'spline' && <ActionButton onClick={() => setCtrl(SPLINE_START)}>Reset shape</ActionButton>}
        </div>
        <DemoNote>
          A tile belongs to the region when its centre does. Each edge integral is computed once, by 4-point
          Gauss–Legendre, and used with opposite signs by the two tiles that share it, so the sum over tiles equals the
          staircase sum to rounding error. The curve integral uses Gauss–Legendre along C; ∬ is an iterated integral
          over vertical slices of the region, computed without Green’s theorem, so its agreement with ∮<sub>C</sub> is a genuine
          check. Hover over a tile to compare its {word} with the {mode === 'circulation' ? 'curl' : 'divergence'} times its area.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
