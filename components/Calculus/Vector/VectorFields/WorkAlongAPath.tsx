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
import {
  INK,
  type PlotView,
  clear,
  drawArrow,
  drawAxes,
  drawPoint,
  drawScreenText,
  drawSegment,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
} from '../../shared/plot';
import { FIELD_PRESETS, type CompiledField, compileField } from '@/lib/calculus/vectorFields';
import {
  type P2,
  type Path2,
  bezierPath,
  circlePath,
  lineIntegral,
  pathLength,
  reversePath,
  segmentPath,
  spiralPath,
  workProfile,
} from '@/lib/calculus/lineIntegrals';
import { cachedLayer, drawFieldArrows, drawHandle, pickHandle, polylineChevrons, typicalSpeed } from '../fieldKit';
import { fmt } from '../sceneKit';
import { MathText } from '@/components/shared/MathText';

/**
 * Work along a path. A bead travels along a curve C through a vector field;
 * at each moment it shows the field F, the unit tangent T and the component
 * F · T, green where the field helps the motion and red where it resists.
 * The strip chart plots F · T against arc length s; its signed area,
 * accumulated as the bead moves, is the line integral ∫_C F · dr = ∫ F · T ds.
 * Reverse the direction of travel and every F · T, and the total, change sign.
 */

const HEIGHT = 380;
const STRIP = 160;
const SAMPLES = 600;
const HELP = INK.good;
const RESIST = INK.bad;

type PathKind = 'bezier' | 'segment' | 'circle' | 'spiral';

const FIELDS = FIELD_PRESETS.filter((p) => ['rotation', 'source', 'saddle', 'vortex', 'river', 'hill', 'dipole'].includes(p.id));

export function WorkAlongAPath() {
  const [presetId, setPresetId] = useState('rotation');
  const [P, setP] = useState('-y');
  const [Q, setQ] = useState('x');
  const [kind, setKind] = useState<PathKind>('bezier');
  const [ctrl, setCtrl] = useState<[P2, P2, P2, P2]>([
    [-2.2, -1.2],
    [-1.6, 1.8],
    [1.2, -2],
    [2, 1.5],
  ]);
  const [circle, setCircle] = useState<{ c: P2; start: P2 }>({ c: [0.4, 0], start: [1.9, 0] });
  const [reversed, setReversed] = useState(false);
  const [t, setT] = useState(0.35);
  const [playing, setPlaying] = useState(false);

  const field = useMemo<CompiledField | null>(() => {
    try {
      return compileField(P, Q);
    } catch {
      return null;
    }
  }, [P, Q]);

  const path = useMemo<Path2>(() => {
    let base: Path2;
    if (kind === 'bezier') base = bezierPath(ctrl);
    else if (kind === 'segment') base = segmentPath(ctrl[0], ctrl[3]);
    else if (kind === 'circle') {
      const R = Math.max(0.05, Math.hypot(circle.start[0] - circle.c[0], circle.start[1] - circle.c[1]));
      base = circlePath(circle.c, R, Math.atan2(circle.start[1] - circle.c[1], circle.start[0] - circle.c[0]));
    } else base = spiralPath(0.3, 2.6, 1.75);
    return reversed ? reversePath(base) : base;
  }, [kind, ctrl, circle, reversed]);

  const profile = useMemo(() => (field ? workProfile(field, path, SAMPLES) : null), [field, path]);
  const accurate = useMemo(() => (field ? lineIntegral(field, path, 256, 8) : NaN), [field, path]);
  const length = useMemo(() => pathLength(path), [path]);
  const ftMax = useMemo(() => {
    if (!profile) return 1;
    let m = 1e-9;
    for (let i = 0; i < profile.n; i++) m = Math.max(m, Math.abs(profile.ft[i]));
    return m;
  }, [profile]);

  useAnimationFrame((dt) => setT((v) => (v + dt / 7) % 1), playing);

  const handles: P2[] = kind === 'bezier' ? ctrl : kind === 'segment' ? [ctrl[0], ctrl[3]] : kind === 'circle' ? [circle.c, circle.start] : [];
  const drag = useRef<number>(-1);
  const viewRef = useRef<PlotView | null>(null);
  const layer = useRef(cachedLayer());

  const idx = profile ? Math.round(t * (profile.n - 1)) : 0;

  // ---------------------------------------------------------------- the plane
  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -3, xMax: 3, yMin: -3, yMax: 3 }, width, height, { equal: true });
      viewRef.current = view;
      const typical = field ? typicalSpeed(field, view) : 1;
      const bg = layer.current.get(`${P}|${Q}`, width, height, (c) => {
        clear(c, view);
        drawAxes(c, view, { xLabel: 'x', yLabel: 'y' });
        if (field) drawFieldArrows(c, view, field, { spacing: 32, alpha: 0.45, scale: typical });
      });
      if (bg) ctx.drawImage(bg, 0, 0, width, height);
      if (!profile || !field) return;
      // the Bézier control polygon
      if (kind === 'bezier') {
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctrl.forEach(([x, y], i) => (i ? ctx.lineTo(view.sx(x), view.sy(y)) : ctx.moveTo(view.sx(x), view.sy(y))));
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // the path, coloured by F · T: green helps, red resists
      ctx.lineCap = 'round';
      ctx.lineWidth = 4.5;
      for (let i = 0; i < profile.n - 1; i++) {
        const f = (profile.ft[i] + profile.ft[i + 1]) / 2;
        const a = 0.25 + 0.75 * Math.min(1, Math.abs(f) / ftMax);
        ctx.strokeStyle = f >= 0 ? `rgba(52, 211, 153, ${a})` : `rgba(244, 63, 94, ${a})`;
        ctx.beginPath();
        ctx.moveTo(view.sx(profile.x[i]), view.sy(profile.y[i]));
        ctx.lineTo(view.sx(profile.x[i + 1]), view.sy(profile.y[i + 1]));
        ctx.stroke();
      }
      const pts: [number, number][] = [];
      for (let i = 0; i < profile.n; i++) pts.push([profile.x[i], profile.y[i]]);
      polylineChevrons(ctx, view, pts, { color: INK.white, every: 75, size: 5 });
      // the bead, F, T and the component of F along T
      const x = profile.x[idx];
      const y = profile.y[idx];
      const Fx = field.P(x, y);
      const Fy = field.Q(x, y);
      const k = (0.55 * 1) / typical; // world units per unit of |F|
      const L = 0.75;
      const tx = profile.tx[idx];
      const ty = profile.ty[idx];
      const ft = profile.ft[idx];
      if (Number.isFinite(Fx) && Number.isFinite(Fy)) {
        // dotted drop from the tip of F onto the tangent line
        drawSegment(ctx, view, x + k * Fx, y + k * Fy, x + k * ft * tx, y + k * ft * ty, { color: 'rgba(226, 232, 240, 0.5)', width: 1, dash: [3, 3] });
        // the tangential component as a thick bar
        ctx.lineCap = 'butt';
        drawSegment(ctx, view, x, y, x + k * ft * tx, y + k * ft * ty, { color: ft >= 0 ? HELP : RESIST, width: 7 });
        drawArrow(ctx, view, x, y, x + k * Fx, y + k * Fy, { color: INK.f, width: 2.2 });
      }
      drawArrow(ctx, view, x, y, x + L * tx, y + L * ty, { color: INK.white, width: 1.6, head: 7 });
      drawPoint(ctx, view, x, y, { color: INK.highlight, r: 6 });
      // handles
      handles.forEach(([hx, hy], i) => {
        const label = kind === 'circle' ? (i ? 'start' : 'centre') : kind === 'segment' ? (i ? 'B' : 'A') : i === 0 ? 'A' : i === 3 ? 'B' : undefined;
        drawHandle(ctx, view, hx, hy, { color: i === 0 || i === handles.length - 1 ? INK.white : INK.violet, label });
      });
      drawScreenText(ctx, '→ F', 8, 8, { color: INK.f });
      drawScreenText(ctx, '→ T (unit tangent)', 36, 8, { color: INK.white });
      drawScreenText(ctx, '▬ F · T', 8, 24, { color: ft >= 0 ? HELP : RESIST });
    },
    [field, P, Q, profile, idx, ctrl, kind, handles, ftMax]
  );

  // ---------------------------------------------------------------- the strip chart
  const { canvasRef: stripRef } = useCanvas(
    (ctx, width, height) => {
      if (!profile) {
        clear(ctx, { width, height });
        return;
      }
      const sMax = profile.s[profile.n - 1] || 1;
      const view = makeView({ xMin: -0.04 * sMax, xMax: sMax * 1.02, yMin: -1.25 * ftMax, yMax: 1.25 * ftMax }, width, height);
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: 's', yLabel: 'F · T' });
      // the accumulated signed area up to the bead
      for (let i = 0; i < idx; i++) {
        const f0 = profile.ft[i];
        const f1 = profile.ft[i + 1];
        ctx.fillStyle = f0 + f1 >= 0 ? 'rgba(52, 211, 153, 0.35)' : 'rgba(244, 63, 94, 0.35)';
        ctx.beginPath();
        ctx.moveTo(view.sx(profile.s[i]), view.sy(0));
        ctx.lineTo(view.sx(profile.s[i]), view.sy(f0));
        ctx.lineTo(view.sx(profile.s[i + 1]), view.sy(f1));
        ctx.lineTo(view.sx(profile.s[i + 1]), view.sy(0));
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = INK.white;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < profile.n; i++) {
        const px = view.sx(profile.s[i]);
        const py = view.sy(profile.ft[i]);
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.stroke();
      drawSegment(ctx, view, profile.s[idx], view.yMin, profile.s[idx], view.yMax, { color: INK.highlight, width: 1, dash: [3, 3] });
      drawPoint(ctx, view, profile.s[idx], profile.ft[idx], { color: INK.highlight, r: 4 });
      drawScreenText(ctx, `∫ F · T ds so far = ${fmt(profile.work[idx], 3)}`, width - 8, 8, { color: INK.highlight, align: 'right' });
    },
    [profile, idx, ftMax]
  );

  const choose = (id: string) => {
    const p = FIELD_PRESETS.find((q) => q.id === id)!;
    setPresetId(id);
    setP(p.P);
    setQ(p.Q);
  };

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
    if (kind === 'bezier') {
      const next = [...ctrl] as [P2, P2, P2, P2];
      next[i] = p;
      setCtrl(next);
    } else if (kind === 'segment') {
      const next = [...ctrl] as [P2, P2, P2, P2];
      next[i ? 3 : 0] = p;
      setCtrl(next);
    } else if (kind === 'circle') {
      if (i === 0) {
        const dx = p[0] - circle.c[0];
        const dy = p[1] - circle.c[1];
        setCircle({ c: p, start: [circle.start[0] + dx, circle.start[1] + dy] });
      } else setCircle({ ...circle, start: p });
    }
  };

  const work = profile ? profile.work[idx] : 0;
  const total = profile ? profile.work[profile.n - 1] : NaN;
  const closed = kind === 'circle';
  const ftNow = profile ? profile.ft[idx] : 0;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label="A vector field with a path coloured green where the field helps the motion and red where it resists, and a bead showing the field and the tangent."
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={() => (drag.current = -1)}
        onPointerCancel={() => (drag.current = -1)}
      />
      <canvas
        ref={stripRef}
        className="block w-full border-t border-white/5"
        style={{ height: STRIP }}
        role="img"
        aria-label="The tangential component F dot T plotted against arc length, with the signed area so far shaded."
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(work, 4)} label="work so far ∫ F · T ds" tone="amber" />
          <DemoStat value={fmt(total, 4)} label={`total (Simpson, ${SAMPLES} steps)`} tone="emerald" />
          <DemoStat value={fmt(accurate, 6)} label={<MathText>{closed ? '∮_C F · dr (Gauss–Legendre)' : '∫_C F · dr (Gauss–Legendre)'}</MathText>} tone="purple" />
          <DemoStat value={fmt(length, 3)} label="length of C" />
        </div>
        <DemoCallout tone={ftNow >= 0 ? 'emerald' : 'rose'}>
          Right now F · T = {fmt(ftNow, 3)}: the field {Math.abs(ftNow) < 0.02 * ftMax ? 'is almost perpendicular to the motion and does next to no work' : ftNow > 0 ? 'pushes the bead along, doing positive work' : 'pushes against the bead, doing negative work'}.{' '}
          {Math.abs(total) < 1e-6 * Math.max(1, ftMax * length)
            ? 'Over the whole path the help and the resistance cancel exactly: the total work is zero.'
            : `Over the whole path the field does ${fmt(total, 3)} units of work${reversed ? ' (the path is reversed)' : ''}.`}{' '}
          {closed && presetId === 'rotation'
            ? 'For the rotation field, the work round any counterclockwise circle is twice the area inside it: 2πR².'
            : closed && presetId === 'vortex'
              ? 'For the vortex the work round a circle is 2π if it goes round the origin and 0 if it does not, whatever the radius.'
              : ''}
        </DemoCallout>
        <OptionGroup
          aria-label="Field"
          value={presetId}
          options={[...FIELDS.map((p) => ({ value: p.id, label: p.label })), { value: 'custom', label: 'Your own' }]}
          onValueChange={(id) => (id === 'custom' ? setPresetId('custom') : choose(id))}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <FunctionInput label="P(x, y) =" value={P} vars={['x', 'y']} onChange={(src) => { setP(src); setPresetId('custom'); }} />
          <FunctionInput label="Q(x, y) =" value={Q} vars={['x', 'y']} onChange={(src) => { setQ(src); setPresetId('custom'); }} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Path"
            value={kind}
            options={[
              { value: 'bezier', label: 'Bézier (drag 4 points)' },
              { value: 'segment', label: 'Segment' },
              { value: 'circle', label: 'Circle' },
              { value: 'spiral', label: 'Spiral' },
            ]}
            onValueChange={setKind}
          />
          <ToggleButton pressed={reversed} onPressedChange={setReversed}>
            Reverse direction
          </ToggleButton>
        </div>
        <div className="flex items-end gap-2">
          <LabeledSlider
            className="flex-1"
            label="Bead position (fraction of the parameter)"
            value={t}
            displayValue={`${Math.round(t * 100)}%`}
            min={0}
            max={1}
            step={0.001}
            onValueChange={(v) => {
              setPlaying(false);
              setT(v);
            }}
          />
          <ActionButton primary={!playing} onClick={() => setPlaying((p) => !p)}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
        </div>
        <DemoNote>
          The F arrow is drawn at a fixed scale relative to the field’s typical size in the window. The strip chart
          uses arc length s, so its area is ∫ F · T ds; the parameter of the curve does not matter, only its
          direction. The running total uses Simpson’s rule on {SAMPLES} steps; the reference value uses 256 panels of
          8-point Gauss–Legendre on F(r(t)) · r′(t) dt. For the vortex, a path through the origin passes through a
          singularity, and the integral there is meaningless.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
