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
} from '@/components/shared/DemoControls';
import {
  type Complex,
  type Matrix,
  IDENTITY,
  S_MATRIX,
  T_INVERSE,
  T_MATRIX,
  matInverse,
  mobius,
  moveFlow,
  reduceToFundamentalDomain,
} from '@/lib/langlands/modular';
import { INK, disc, label, pointerPos, superscript, useAnimationLoop, useCanvas } from '../shared/canvas';
import {
  type Model,
  type Tiling,
  type View,
  buildTiling,
  clipToPlane,
  cuspLabelPosition,
  drawBoundary,
  formatComplex,
  makeView,
  tileOutline,
  tracePolygon,
} from './tiling';

/**
 * The upper half-plane tiled by the images of the fundamental domain under
 * SL₂(Z). Drag a point: its orbit appears in every tile, and the reduction
 * algorithm carries it home to F hop by hop, spelling out a word in S and T.
 */

const HEIGHT = 460;
const START: Complex = { re: 0.385, im: 0.055 };
const HOPS_PER_SECOND = 1.5;
const MIN_IM = 1e-5;
const MAX_ABS = 1e4;

const PRESETS = [
  { id: 'whole', label: 'Whole view', centre: 0, zoom: 0 },
  { id: 'third', label: 'Zoom on the cusp 1/3', centre: 1 / 3, zoom: 4.5 },
  { id: 'root', label: 'Zoom on √2 − 1', centre: Math.SQRT2 - 1, zoom: 4.5 },
] as const;

function clampPoint(z: Complex): Complex {
  return {
    re: Math.max(-MAX_ABS, Math.min(MAX_ABS, z.re)),
    im: Math.max(MIN_IM, Math.min(MAX_ABS, z.im)),
  };
}

const ease = (t: number) => t * t * (3 - 2 * t);
const signed = (n: number) => (n < 0 ? `−${Math.abs(n)}` : String(n));

function MatrixView({ m }: { m: Matrix }) {
  return (
    <span
      className="mx-1 inline-grid grid-cols-2 gap-x-3 rounded-sm border-x-2 border-foreground/60 px-1.5 align-middle font-mono text-xs leading-tight"
      role="img"
      aria-label={`matrix with rows ${m.a}, ${m.b} and ${m.c}, ${m.d}`}
    >
      <span className="text-right">{signed(m.a)}</span>
      <span className="text-right">{signed(m.b)}</span>
      <span className="text-right">{signed(m.c)}</span>
      <span className="text-right">{signed(m.d)}</span>
    </span>
  );
}

export function ModularGroupTiling() {
  const [z, setZ] = useState<Complex>(START);
  const [model, setModel] = useState<Model>('half-plane');
  const [zoomLevel, setZoomLevel] = useState(0);
  const [centre, setCentre] = useState(0);
  // progress through the reduction in hops; null shows the whole path at rest
  const [progress, setProgress] = useState<number | null>(null);
  const draggingRef = useRef(false);
  const tilingRef = useRef<{ key: string; view: View; tiling: Tiling } | null>(null);

  const reduction = useMemo(() => reduceToFundamentalDomain(z), [z]);
  const { moves, path, end, matrix } = reduction;
  const zoom = 2 ** zoomLevel;

  useAnimationLoop((dt) => {
    setProgress((p) => {
      if (p === null) return null;
      const next = p + dt * HOPS_PER_SECOND;
      return next >= moves.length ? null : next;
    });
  }, progress !== null);

  const play = () => setProgress(moves.length > 0 ? 0 : null);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const key = `${model}|${width}|${height}|${centre}|${zoomLevel}`;
      if (!tilingRef.current || tilingRef.current.key !== key) {
        const view = makeView(model, width, height, centre, zoom);
        tilingRef.current = { key, view, tiling: buildTiling(view, model === 'disc' ? 4 : 5) };
      }
      const { view, tiling } = tilingRef.current;

      ctx.save();
      clipToPlane(ctx, view);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.13)';
      ctx.fill(tiling.shade);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
      ctx.lineWidth = 1;
      ctx.lineJoin = 'round';
      ctx.stroke(tiling.edges);

      // the tile the point lives in, and the fundamental domain it is heading for
      const home = new Path2D();
      tracePolygon(home, tileOutline(view, matInverse(matrix)));
      ctx.fillStyle = INK.accentSoft;
      ctx.fill(home);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 1.5;
      ctx.stroke(home);
      const domain = new Path2D();
      tracePolygon(domain, tileOutline(view, IDENTITY));
      ctx.strokeStyle = INK.truth;
      ctx.lineWidth = 2;
      ctx.stroke(domain);

      // the orbit: one image of the point in every tile
      for (const tile of tiling.tiles) {
        const p = mobius(tile.matrix, end);
        const [px, py] = view.toScreen(p.re, p.im);
        disc(ctx, px, py, 2.2, 'rgba(196, 181, 253, 0.85)');
      }

      // the reduction path, one hop per move
      const trace = (from: number, to: number) => {
        ctx.beginPath();
        let pen = false;
        for (let i = Math.floor(from); i < moves.length && i < to; i++) {
          const t0 = Math.max(0, from - i);
          const t1 = Math.min(1, to - i);
          const steps = moves[i].kind === 'S' ? 48 : 12;
          for (let s = 0; s <= steps; s++) {
            const t = t0 + ((t1 - t0) * s) / steps;
            const p = moveFlow(path[i], moves[i], t);
            const [px, py] = view.toScreen(p.re, p.im);
            if (pen) ctx.lineTo(px, py);
            else ctx.moveTo(px, py);
            pen = true;
          }
        }
        ctx.stroke();
      };
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      trace(0, moves.length);
      ctx.setLineDash([]);
      let marker: Complex | null = null;
      if (progress !== null && moves.length > 0) {
        const i = Math.min(moves.length - 1, Math.floor(progress));
        const eased = i + ease(progress - i);
        ctx.strokeStyle = INK.truth;
        ctx.lineWidth = 2.5;
        trace(0, eased);
        marker = moveFlow(path[i], moves[i], eased - i);
      }
      for (let i = 1; i < path.length - 1; i++) {
        const [px, py] = view.toScreen(path[i].re, path[i].im);
        disc(ctx, px, py, 3, INK.truth);
      }
      ctx.restore();

      drawBoundary(ctx, view, INK.axis);
      for (const cusp of tiling.cusps) {
        const [lx, ly] = cuspLabelPosition(view, cusp);
        label(ctx, cusp.text, lx, ly, INK.dim, 'center');
      }

      // landmarks
      const [fx, fy] = view.toScreen(0, 1.45);
      if (view.contains(fx, fy) && fy > 10) label(ctx, 'F', fx, fy, INK.truth, 'center', 'italic 15px ui-serif, Georgia, serif');
      if (model === 'disc' || zoom <= 2) {
        const [ix, iy] = view.toScreen(0, 1);
        disc(ctx, ix, iy, 2.5, INK.dim);
        label(ctx, 'i', ix + 6, iy + 9, INK.dim);
        const [rx, ry] = view.toScreen(-0.5, Math.sqrt(3) / 2);
        disc(ctx, rx, ry, 2.5, INK.dim);
        label(ctx, 'ρ', rx - 12, ry + 9, INK.dim);
      }

      // destination, moving marker, and the point itself
      const [ex, ey] = view.toScreen(end.re, end.im);
      if (moves.length > 0) {
        disc(ctx, ex, ey, 6, INK.background);
        disc(ctx, ex, ey, 4.5, INK.truth);
        if (ey > 4) label(ctx, 'γz', ex + 9, ey - 9, INK.truth);
      }
      if (marker) {
        const [mx, my] = view.toScreen(marker.re, marker.im);
        disc(ctx, mx, my, 7, 'rgba(255, 255, 255, 0.9)');
        disc(ctx, mx, my, 4.5, INK.accent);
      }
      const [zx, zy] = view.toScreen(z.re, z.im);
      disc(ctx, zx, zy, 8, 'rgba(255, 255, 255, 0.9)');
      disc(ctx, zx, zy, 6, INK.accent);
      if (zx > -20 && zx < width + 20 && zy > -20) label(ctx, 'z', zx + 10, zy - 10, INK.accent);
    },
    [z, model, zoomLevel, centre, progress, reduction],
  );

  const moveTo = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = tilingRef.current?.view;
    if (!view) return;
    const [px, py] = pointerPos(e);
    setZ(clampPoint(view.fromScreen(px, py)));
  };

  const apply = (m: Matrix) => {
    setProgress(null);
    setZ((p) => clampPoint(mobius(m, p)));
  };

  // the word as a product: the move made first stands on the right
  const letters = moves.map((m, i) => ({
    index: i,
    text: m.kind === 'S' ? 'S' : m.power === 1 ? 'T' : `T${superscript(m.power)}`,
  }));
  const active = progress === null ? -1 : Math.min(moves.length - 1, Math.floor(progress));
  const shifts = moves.filter((m) => m.kind === 'T').length;
  const flips = moves.length - shifts;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-grab touch-none active:cursor-grabbing"
        style={{ height: HEIGHT }}
        aria-label="The upper half-plane tiled by images of the fundamental domain of the modular group, with a draggable point, its orbit and its reduction path"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          draggingRef.current = true;
          setProgress(null);
          moveTo(e);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) moveTo(e);
        }}
        onPointerUp={() => {
          if (!draggingRef.current) return;
          draggingRef.current = false;
          play();
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<Model>
            aria-label="Picture of the hyperbolic plane"
            value={model}
            onValueChange={setModel}
            options={[
              { value: 'half-plane', label: 'Half-plane' },
              { value: 'disc', label: 'Poincaré disc' },
            ]}
          />
          <ActionButton onClick={play} primary disabled={moves.length === 0}>
            Play the reduction
          </ActionButton>
          <ActionButton onClick={() => apply(S_MATRIX)} title="z → −1/z">
            Apply S
          </ActionButton>
          <ActionButton onClick={() => apply(T_MATRIX)} title="z → z + 1">
            Apply T
          </ActionButton>
          <ActionButton onClick={() => apply(T_INVERSE)} title="z → z − 1">
            Apply T<sup>−1</sup>
          </ActionButton>
          <ActionButton
            onClick={() => {
              setProgress(null);
              setZ(START);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Zoom towards the real axis"
            value={zoomLevel}
            min={0}
            max={7}
            step={0.1}
            displayValue={`× ${zoom < 10 ? zoom.toFixed(1) : Math.round(zoom)}`}
            onValueChange={setZoomLevel}
            disabled={model === 'disc'}
          />
          <LabeledSlider
            label="Centre the view on Re z ="
            value={centre}
            min={-1}
            max={1}
            step={0.001}
            displayValue={centre.toFixed(3).replace('-', '−')}
            onValueChange={setCentre}
            disabled={model === 'disc'}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((preset) => (
            <ActionButton
              key={preset.id}
              disabled={model === 'disc'}
              onClick={() => {
                setCentre(Math.round(preset.centre * 1000) / 1000);
                setZoomLevel(preset.zoom);
              }}
            >
              {preset.label}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={formatComplex(z, 3)} label="the point z" />
          <DemoStat value={formatComplex(end, 3)} label="its twin γz in the fundamental domain F" />
          <DemoStat value={shifts} label="sideways shifts (powers of T)" />
          <DemoStat value={flips} label="inversions (S)" />
        </div>
        <DemoCallout>
          {moves.length === 0 ? (
            <>
              This point is already in the fundamental domain F, so no moves are needed: γ is the identity. Drag it
              down towards the real axis and the word grows.
            </>
          ) : (
            <>
              <span className="mr-1">γ =</span>
              <span className="font-mono">
                {[...letters].reverse().map((l) => (
                  <span
                    key={l.index}
                    className={
                      l.index === active
                        ? 'rounded bg-primary px-1 font-bold text-primary-foreground'
                        : l.index < active || progress === null
                          ? 'px-0.5'
                          : 'px-0.5 opacity-40'
                    }
                  >
                    {l.text}{' '}
                  </span>
                ))}
              </span>
              <span>=</span>
              <MatrixView m={matrix} />
              <span>
                carries z into F. Read the word from the right: the rightmost move is made first. Each T
                <sup>k</sup> slides the point k steps sideways to within ½ of the imaginary axis; each S turns it
                half a turn about i, which lifts any point inside the unit circle.
              </span>
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Violet: the point z and its home tile, with a pale dot for the image of z in every other tile (its orbit).
          White outline: the fundamental domain F. Dashed line: the route home, replayed when you let go. Tiles are
          shaded alternately; the fractions under the axis are cusps, the rational numbers where infinitely many tiles
          meet. The zoom presets compare a rational point with an irrational one. Tiles smaller than a few pixels are
          not drawn.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
