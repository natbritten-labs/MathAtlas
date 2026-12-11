'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Topology/shared/palette';
import { type Pt, seededRandom } from '@/lib/topology/plane-curves';
import { type StirParams, plFixedPoints, stir, stirFixedPoint } from '@/lib/topology/fixed-points';
import { fmt, planeView, svgPoint } from '@/components/Topology/WindingNumbers/svgPointer';

/**
 * Brouwer's fixed-point theorem in one and two dimensions. In one dimension, drag a continuous
 * function from [0, 1] to itself: its graph must cross the diagonal. In two dimensions, stir the
 * disc: some point ends where it started, and a winding-number search finds it.
 */

const SIZE = 320;
type Mode = '1d' | '2d';

function OneDimension() {
  const [ys, setYs] = useState<number[]>([0.7, 0.95, 0.55, 0.15, 0.6, 0.85, 0.2]);
  const drag = useRef<number | null>(null);
  const seed = useRef(2);
  const m = ys.length;
  const gx = (x: number) => 30 + x * (SIZE - 44);
  const gy = (y: number) => SIZE - 30 - y * (SIZE - 44);
  const { points, wholeSegments } = useMemo(() => plFixedPoints(ys), [ys]);

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const [sx, sy] = svgPoint(e, SIZE, SIZE);
    if (!Number.isFinite(sx)) return;
    let best = -1;
    let bd = 24;
    ys.forEach((y, k) => {
      const d = Math.hypot(gx(k / (m - 1)) - sx, gy(y) - sy);
      if (d < bd) [bd, best] = [d, k];
    });
    if (best >= 0) {
      drag.current = best;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
  };
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (drag.current === null) return;
    const [, sy] = svgPoint(e, SIZE, SIZE);
    if (!Number.isFinite(sy)) return;
    const y = Math.max(0, Math.min(1, (SIZE - 30 - sy) / (SIZE - 44)));
    const k = drag.current;
    setYs((v) => v.map((q, i) => (i === k ? Math.round(y * 1000) / 1000 : q)));
  };
  const onUp = () => {
    drag.current = null;
  };

  const count = points.length;
  const message = wholeSegments.length
    ? 'A whole stretch of the graph lies on the diagonal: every point there is fixed.'
    : `f(0) − 0 = ${ys[0].toFixed(2)} is at least 0 and f(1) − 1 = ${(ys[m - 1] - 1).toFixed(2)} is at most 0, so by the intermediate value theorem f(x) − x is 0 somewhere. Here it happens ${count} time${count === 1 ? '' : 's'}. Drag the dots: you can move the crossings, never remove them all.`;

  return (
    <>
      <div className="p-4">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          width="100%"
          className="mx-auto block max-w-[440px] touch-none rounded"
          style={{ background: INK.background }}
          role="img"
          aria-label="The graph of f in violet with draggable dots, the diagonal dashed, and the fixed points where they cross in yellow"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <rect x={gx(0)} y={gy(1)} width={gx(1) - gx(0)} height={gy(0) - gy(1)} fill="none" stroke={INK.grid} />
          <line x1={gx(0)} y1={gy(0)} x2={gx(1)} y2={gy(1)} stroke={INK.muted} strokeDasharray="5 4" />
          <polyline points={ys.map((y, k) => `${gx(k / (m - 1))},${gy(y)}`).join(' ')} fill="none" stroke={INK.space} strokeWidth={2.4} />
          {ys.map((y, k) => (
            <circle key={k} cx={gx(k / (m - 1))} cy={gy(y)} r={7} fill={INK.space} stroke={INK.background} strokeWidth={2} />
          ))}
          {wholeSegments.map(([a, b], k) => (
            <line key={k} x1={gx(a)} y1={gy(a)} x2={gx(b)} y2={gy(b)} stroke={INK.highlight} strokeWidth={4} />
          ))}
          {points.map((x, k) => (
            <circle key={k} cx={gx(x)} cy={gy(x)} r={6} fill={INK.highlight} stroke={INK.background} strokeWidth={2} />
          ))}
          <text x={gx(0)} y={SIZE - 10} fontSize={11} fill={INK.dim}>
            0
          </text>
          <text x={gx(1)} y={SIZE - 10} fontSize={11} textAnchor="end" fill={INK.dim}>
            1
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={wholeSegments.length ? 'infinitely many' : count} label="fixed points" />
          <DemoStat value={points.map((x) => x.toFixed(3)).join(', ') || '—'} label="where f(x) = x" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <ActionButton
          onClick={() => {
            const rand = seededRandom(seed.current++);
            setYs((v) => v.map(() => Math.round(rand() * 1000) / 1000));
          }}
        >
          Random function
        </ActionButton>
      </DemoControls>
    </>
  );
}

const DISC = planeView(SIZE, -1.08, 1.08, -1.08, 1.08, 8);

function TwoDimensions() {
  const [turn, setTurn] = useState(1.2);
  const [swirl, setSwirl] = useState(4);
  const [pull, setPull] = useState(0.25);
  const [target, setTarget] = useState<Pt>([0.45, -0.3]);
  const [orbitStart, setOrbitStart] = useState<Pt | null>(null);
  const drag = useRef(false);
  const params: StirParams = useMemo(() => ({ turn, swirl, pull, target }), [turn, swirl, pull, target]);
  const found = useMemo(() => stirFixedPoint(params), [params]);

  const arrows = useMemo(() => {
    const out: { p: Pt; q: Pt }[] = [];
    for (let i = -6; i <= 6; i++) {
      for (let j = -6; j <= 6; j++) {
        const p: Pt = [i / 6.6, j / 6.6];
        if (Math.hypot(p[0], p[1]) > 0.97) continue;
        out.push({ p, q: stir(p, params) });
      }
    }
    return out;
  }, [params]);
  const orbit = useMemo(() => {
    if (!orbitStart) return [];
    const out: Pt[] = [orbitStart];
    for (let k = 0; k < 40; k++) out.push(stir(out[out.length - 1], params));
    return out;
  }, [orbitStart, params]);

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const [sx, sy] = svgPoint(e, SIZE, SIZE);
    if (!Number.isFinite(sx)) return;
    const p = DISC.inv(sx, sy);
    if (Math.hypot(sx - DISC.x(target[0]), sy - DISC.y(target[1])) < 16) {
      drag.current = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      return;
    }
    if (Math.hypot(p[0], p[1]) <= 1) setOrbitStart(p);
  };
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drag.current) return;
    const [sx, sy] = svgPoint(e, SIZE, SIZE);
    if (!Number.isFinite(sx)) return;
    const [x, y] = DISC.inv(sx, sy);
    const r = Math.hypot(x, y);
    setTarget(r > 1 ? [x / r, y / r] : [x, y]);
  };
  const onUp = () => {
    drag.current = false;
  };

  const fp = found.point;
  const orbitEnd = orbit.length ? orbit[orbit.length - 1] : null;
  const settles = orbitEnd && fp ? Math.hypot(orbitEnd[0] - fp[0], orbitEnd[1] - fp[1]) < 1e-3 : false;
  let message: string;
  if (!fp) message = 'No square with nonzero winding was left, which should not happen for a map of the disc into itself.';
  else if (orbit.length)
    message = settles
      ? 'Your point’s orbit (amber) spirals in to the fixed point: here repeating the map happens to find it.'
      : 'Your point’s orbit (amber) does not settle on the fixed point. Repeating the map need not find it; the winding-number search always does.';
  else
    message = `The arrows show where each point moves. Round the rim they all point inwards, so together they wind once round 0, and a square whose rim sees nonzero winding must contain a point that does not move. Halving such squares ${found.cells.length > 1 ? 'pins it down' : 'finds it'} at (${fmt(fp[0], 4)}, ${fmt(fp[1], 4)}). Click inside the disc to follow one point as the map is repeated.`;

  return (
    <>
      <div className="p-4">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          width="100%"
          className="mx-auto block max-w-[440px] touch-none rounded"
          style={{ background: INK.background }}
          role="img"
          aria-label="The unit disc with arrows from each point to its image, the squares of the search, the draggable amber target and the fixed point in yellow"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <defs>
            <marker id="brouwer-arrow" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill={INK.path} />
            </marker>
          </defs>
          <circle cx={DISC.x(0)} cy={DISC.y(0)} r={DISC.scale} fill={INK.space} fillOpacity={0.08} stroke={INK.space} strokeWidth={1.5} />
          {found.cells
            .filter((c) => c.winding !== 0)
            .map((c, k) => (
              <rect key={k} x={DISC.x(c.x0)} y={DISC.y(c.y0 + c.size)} width={c.size * DISC.scale} height={c.size * DISC.scale} fill="none" stroke={INK.open} strokeOpacity={0.55} />
            ))}
          {arrows.map(({ p, q }, k) => {
            const dx = q[0] - p[0];
            const dy = q[1] - p[1];
            const len = Math.hypot(dx, dy);
            const s = len > 0.12 ? 0.12 / len : 1;
            return (
              <line
                key={k}
                x1={DISC.x(p[0])}
                y1={DISC.y(p[1])}
                x2={DISC.x(p[0] + dx * s)}
                y2={DISC.y(p[1] + dy * s)}
                stroke={INK.path}
                strokeOpacity={0.75}
                strokeWidth={1.2}
                markerEnd={len > 1e-3 ? 'url(#brouwer-arrow)' : undefined}
              />
            );
          })}
          {orbit.length > 0 && <polyline points={orbit.map(([x, y]) => `${DISC.x(x)},${DISC.y(y)}`).join(' ')} fill="none" stroke={INK.image} strokeOpacity={0.8} strokeWidth={1.2} />}
          {orbit.map(([x, y], k) => (
            <circle key={k} cx={DISC.x(x)} cy={DISC.y(y)} r={k ? 2.2 : 4} fill={INK.image} />
          ))}
          <rect x={DISC.x(target[0]) - 6} y={DISC.y(target[1]) - 6} width={12} height={12} fill={INK.image} stroke={INK.background} strokeWidth={2} />
          {fp && <circle cx={DISC.x(fp[0])} cy={DISC.y(fp[1])} r={7} fill={INK.highlight} stroke={INK.background} strokeWidth={2} />}
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={found.total ?? '—'} label="winding of the arrows round the rim" />
          <DemoStat value={fp ? `(${fmt(fp[0], 3)}, ${fmt(fp[1], 3)})` : '—'} label="fixed point" />
          <DemoStat value={fp ? found.residual.toExponential(1) : '—'} label="distance moved, |f(p) − p|" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="turn" value={turn} min={0} max={6.28} step={0.01} displayValue={turn.toFixed(2)} onValueChange={setTurn} />
          <LabeledSlider label="swirl" value={swirl} min={-8} max={8} step={0.1} displayValue={swirl.toFixed(1)} onValueChange={setSwirl} />
          <LabeledSlider label="pull towards the amber square" value={pull} min={0.02} max={1} step={0.01} displayValue={pull.toFixed(2)} onValueChange={setPull} />
        </div>
        <ActionButton onClick={() => setOrbitStart(null)} disabled={!orbit.length}>
          Clear the orbit
        </ActionButton>
      </DemoControls>
    </>
  );
}

export function BrouwerDemo() {
  const [mode, setMode] = useState<Mode>('2d');
  return (
    <DemoFrame>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4">
        <OptionGroup
          aria-label="Dimension"
          options={[
            { value: '1d', label: 'The interval' },
            { value: '2d', label: 'The disc' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
      </div>
      {mode === '1d' ? <OneDimension /> : <TwoDimensions />}
      <div className="px-4 pb-4">
        <DemoNote>
          {mode === '1d'
            ? 'Drag the violet dots up and down. The function is the broken line through them; fixed points are solved exactly on each piece.'
            : 'The map swirls each point round the centre (turn plus swirl times the squared distance from the centre), then pulls it part of the way to the amber square, which you can drag. Green squares are the ones the search kept.'}
        </DemoNote>
      </div>
    </DemoFrame>
  );
}
