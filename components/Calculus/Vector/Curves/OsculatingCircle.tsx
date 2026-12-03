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
import {
  INK,
  type PlotView,
  clamp,
  clear,
  drawAxes,
  drawPoint,
  drawScreenText,
  drawSegment,
  makeView,
  useAnimationFrame,
  useCanvas,
} from '../../shared/plot';
import {
  type PlaneCurveFn,
  arcLengthTable,
  parameterAtLength,
  planeCentre,
  planeCurvature,
} from '@/lib/calculus/curves';
import { fmt } from '../sceneKit';

/**
 * A car drives along a plane curve at constant speed. At every moment the
 * circle that best fits the road — the osculating circle, radius 1/|κ| — is
 * drawn at the car, and its centre traces the evolute. Underneath, the
 * signed curvature against distance travelled, and a steering wheel turned
 * in proportion to κ: curvature is how hard you steer.
 */

const HEIGHT = 400;
const PLOT_HEIGHT = 140;
const SAMPLES = 1600;
const EVOLUTE = INK.violet;

interface Preset {
  id: string;
  label: string;
  r: PlaneCurveFn;
  range: [number, number];
  formula: string;
}

const PRESETS: Preset[] = [
  {
    id: 'ellipse',
    label: 'Ellipse',
    r: (t) => [2.6 * Math.cos(t), 1.5 * Math.sin(t)],
    range: [0, 2 * Math.PI],
    formula: '(2.6 cos t, 1.5 sin t)',
  },
  {
    id: 'parabola',
    label: 'Parabola',
    r: (t) => [t, (t * t) / 2 - 1.5],
    range: [-2.6, 2.6],
    formula: '(t, t²/2 − 1.5)',
  },
  {
    id: 'sine',
    label: 'Sine wave',
    r: (t) => [t, Math.sin(t)],
    range: [-2 * Math.PI, 2 * Math.PI],
    formula: '(t, sin t)',
  },
  {
    id: 'cardioid',
    label: 'Cardioid',
    r: (t) => [1.6 * (1 + Math.cos(t)) * Math.cos(t) - 1, 1.6 * (1 + Math.cos(t)) * Math.sin(t)],
    range: [-Math.PI, Math.PI],
    formula: '1.6 (1 + cos t)(cos t, sin t), shifted',
  },
  {
    id: 'track',
    label: 'Race track',
    r: (t) => {
      const rr = 2.2 + 0.55 * Math.cos(3 * t);
      return [rr * Math.cos(t), rr * Math.sin(t)];
    },
    range: [0, 2 * Math.PI],
    formula: 'r = 2.2 + 0.55 cos 3t (polar)',
  },
];

interface Track {
  table: { t: Float64Array; s: Float64Array };
  length: number;
  pts: [number, number][];
  kappa: Float64Array;
  centres: ([number, number] | null)[];
  box: { xMin: number; xMax: number; yMin: number; yMax: number };
  kMax: number;
}

function buildTrack(p: Preset): Track {
  const [t0, t1] = p.range;
  const table = arcLengthTable(p.r, t0, t1, SAMPLES);
  const pts: [number, number][] = [];
  const kappa = new Float64Array(SAMPLES + 1);
  const centres: ([number, number] | null)[] = [];
  let xMin = Infinity;
  let xMax = -Infinity;
  let yMin = Infinity;
  let yMax = -Infinity;
  const length = table.s[SAMPLES];
  // sample evenly in arc length, so the κ plot and the car share one clock
  for (let i = 0; i <= SAMPLES; i++) {
    const t = parameterAtLength(table, (length * i) / SAMPLES);
    const c = planeCurvature(p.r, t);
    pts.push(c.point);
    kappa[i] = c.kappa;
    centres.push(c.speed > 1e-6 ? planeCentre(c) : null);
    xMin = Math.min(xMin, c.point[0]);
    xMax = Math.max(xMax, c.point[0]);
    yMin = Math.min(yMin, c.point[1]);
    yMax = Math.max(yMax, c.point[1]);
  }
  const sorted = Array.from(kappa, Math.abs).sort((a, b) => a - b);
  const kMax = Math.max(0.6, sorted[Math.floor(0.97 * SAMPLES)] * 1.25);
  const pad = 0.9;
  return { table, length, pts, kappa, centres, box: { xMin: xMin - pad, xMax: xMax + pad, yMin: yMin - pad, yMax: yMax + pad }, kMax };
}

/** The car: a small rounded body pointing along the tangent. */
function drawCar(ctx: CanvasRenderingContext2D, view: PlotView, p: [number, number], T: [number, number]) {
  ctx.save();
  ctx.translate(view.sx(p[0]), view.sy(p[1]));
  ctx.rotate(-Math.atan2(T[1], T[0]));
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = 'rgba(10, 10, 26, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-11, -6, 22, 12, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK.f;
  ctx.fillRect(2, -4.5, 5, 9);
  ctx.restore();
}

/** A steering wheel turned anticlockwise for a left turn (κ > 0). */
function drawWheel(ctx: CanvasRenderingContext2D, cx: number, cy: number, angle: number, color: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-angle);
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (const a of [Math.PI / 2, Math.PI / 2 + (2 * Math.PI) / 3, Math.PI / 2 - (2 * Math.PI) / 3]) {
    ctx.moveTo(0, 0);
    ctx.lineTo(22 * Math.cos(a), 22 * Math.sin(a));
  }
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, -22, 3.5, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}

export function OsculatingCircle() {
  const [presetId, setPresetId] = useState('ellipse');
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1.5);
  const [showCircle, setShowCircle] = useState(true);
  const [showEvolute, setShowEvolute] = useState(true);
  const preset = PRESETS.find((p) => p.id === presetId)!;
  const track = useMemo(() => buildTrack(preset), [preset]);
  const sRef = useRef(0);
  const [readout, setReadout] = useState({ s: 0, kappa: 0 });
  const frameCount = useRef(0);

  const state = () => {
    const s = sRef.current;
    const t = parameterAtLength(track.table, s);
    const c = planeCurvature(preset.r, t);
    return { s, c, centre: planeCentre(c) };
  };

  const main = useCanvas(
    (ctx, width, height) => {
      const view = makeView(track.box, width, height, { equal: true });
      clear(ctx, view);
      drawAxes(ctx, view, { labels: false });
      const { s, c, centre } = state();
      const big = 4 * Math.max(view.xMax - view.xMin, view.yMax - view.yMin);

      if (showEvolute) {
        // the evolute: all centres of curvature, broken where the radius blows up
        const strokeEvolute = (from: number, to: number, color: string, lineWidth: number) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = lineWidth;
          ctx.beginPath();
          let pen = false;
          let lx = 0;
          let ly = 0;
          for (let i = from; i <= to; i++) {
            const q = track.centres[i % (SAMPLES + 1)];
            const ok = q && Math.abs(q[0]) < big && Math.abs(q[1]) < big;
            if (!ok) {
              pen = false;
              continue;
            }
            const px = view.sx(q[0]);
            const py = view.sy(q[1]);
            // a jump from one end of the plane to the other is the evolute passing through infinity
            if (pen && Math.hypot(px - lx, py - ly) < width / 3) ctx.lineTo(px, py);
            else ctx.moveTo(px, py);
            pen = true;
            lx = px;
            ly = py;
          }
          ctx.stroke();
        };
        strokeEvolute(0, SAMPLES, 'rgba(167, 139, 250, 0.28)', 1.25);
        const i = Math.round((s / track.length) * SAMPLES);
        ctx.globalCompositeOperation = 'lighter';
        strokeEvolute(Math.max(0, i - SAMPLES / 4), i, 'rgba(167, 139, 250, 0.9)', 2.25);
        ctx.globalCompositeOperation = 'source-over';
      }

      // the road
      ctx.strokeStyle = INK.f;
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      track.pts.forEach(([x, y], i) => (i ? ctx.lineTo(view.sx(x), view.sy(y)) : ctx.moveTo(view.sx(x), view.sy(y))));
      ctx.stroke();

      const R = centre ? 1 / Math.abs(c.kappa) : Infinity;
      if (showCircle && centre && R < big) {
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(view.sx(centre[0]), view.sy(centre[1]), R * view.scaleX, 0, 2 * Math.PI);
        ctx.stroke();
        drawSegment(ctx, view, c.point[0], c.point[1], centre[0], centre[1], { color: 'rgba(248, 250, 252, 0.5)', width: 1, dash: [4, 4] });
        drawPoint(ctx, view, centre[0], centre[1], { color: EVOLUTE, r: 4.5 });
      } else if (showCircle) {
        // a straight stretch: the "circle" is the tangent line
        const L = big;
        drawSegment(ctx, view, c.point[0] - L * c.T[0], c.point[1] - L * c.T[1], c.point[0] + L * c.T[0], c.point[1] + L * c.T[1], {
          color: 'rgba(248, 250, 252, 0.5)',
          width: 1,
          dash: [6, 4],
        });
      }
      drawCar(ctx, view, c.point, c.T);

      // steering wheel
      const turn = clamp(c.kappa * 1.4, -2.6, 2.6);
      drawWheel(ctx, width - 40, 40, turn, c.kappa > 0.02 ? INK.good : c.kappa < -0.02 ? INK.bad : INK.text);
      drawScreenText(ctx, 'steering ∝ κ', width - 40, 70, { align: 'center', color: INK.muted, font: '10px ui-sans-serif, system-ui' });
      drawScreenText(ctx, preset.formula, 10, height - 22, { color: INK.muted, font: '11px ui-monospace, monospace' });
    },
    [track, showCircle, showEvolute, preset]
  );

  const plot = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: 0, xMax: track.length, yMin: -track.kMax, yMax: track.kMax }, width, height);
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: 'arc length s', yLabel: 'κ(s)' });
      const { s, c } = state();
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.clip();
      // fill left turns and right turns differently
      for (const [sign, color] of [[1, 'rgba(52, 211, 153, 0.22)'], [-1, 'rgba(244, 63, 94, 0.22)']] as const) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(view.sx(0), view.sy(0));
        for (let i = 0; i <= SAMPLES; i++) {
          const k = sign > 0 ? Math.max(0, track.kappa[i]) : Math.min(0, track.kappa[i]);
          ctx.lineTo(view.sx((track.length * i) / SAMPLES), view.sy(clamp(k, -track.kMax * 2, track.kMax * 2)));
        }
        ctx.lineTo(view.sx(track.length), view.sy(0));
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = INK.ddf;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= SAMPLES; i++) {
        const px = view.sx((track.length * i) / SAMPLES);
        const py = view.sy(clamp(track.kappa[i], -track.kMax * 2, track.kMax * 2));
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
      drawSegment(ctx, view, s, view.yMin, s, view.yMax, { color: 'rgba(248, 250, 252, 0.5)', width: 1 });
      drawPoint(ctx, view, s, clamp(c.kappa, view.yMin, view.yMax), { color: INK.ddf, r: 4.5 });
      drawScreenText(ctx, 'left turn', width - 8, 6, { align: 'right', color: INK.good, font: '10px ui-sans-serif, system-ui' });
      drawScreenText(ctx, 'right turn', width - 8, height - 18, { align: 'right', color: INK.bad, font: '10px ui-sans-serif, system-ui' });
    },
    [track, preset]
  );

  useAnimationFrame((dt) => {
    sRef.current = (sRef.current + dt * speed) % track.length;
    main.redraw();
    plot.redraw();
    if (frameCount.current++ % 6 === 0) {
      const { s, c } = state();
      setReadout({ s, kappa: c.kappa });
    }
  }, running);

  const k = readout.kappa;
  const straight = Math.abs(k) < 0.02;

  return (
    <DemoFrame>
      <canvas
        ref={main.canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`A car driving along a ${preset.label.toLowerCase()}, with the osculating circle at the car and the evolute traced by its centre.`}
      />
      <canvas
        ref={plot.canvasRef}
        className="block w-full border-t border-white/5"
        style={{ height: PLOT_HEIGHT }}
        role="img"
        aria-label="Signed curvature against arc length, with the car’s current position marked."
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(k, 3)} label="signed curvature κ" tone={straight ? undefined : k > 0 ? 'emerald' : 'rose'} />
          <DemoStat value={straight ? '∞' : fmt(1 / Math.abs(k), 2)} label="radius of curvature 1/|κ|" />
          <DemoStat value={`${fmt(readout.s, 1)} / ${fmt(track.length, 1)}`} label="distance driven s" />
        </div>
        <DemoCallout tone={straight ? undefined : k > 0 ? 'emerald' : 'rose'}>
          {straight
            ? 'The road is nearly straight here: κ ≈ 0, the wheel is centred, and the osculating circle has grown so large it is practically the tangent line.'
            : `Turning ${k > 0 ? 'left' : 'right'}: the best-fitting circle has radius ${fmt(1 / Math.abs(k), 2)}, and its centre sits on the ${k > 0 ? 'left' : 'right'} of the car. ${Math.abs(k) > 1.2 ? 'A tight bend: big κ, small circle, wheel turned hard.' : 'A gentle bend: small κ, big circle.'}`}
        </DemoCallout>
        <OptionGroup
          aria-label="Road"
          value={presetId}
          onValueChange={(id) => {
            setPresetId(id);
            sRef.current = 0;
          }}
          options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
        />
        <LabeledSlider label="Driving speed" value={speed} min={0.25} max={4} step={0.25} onValueChange={setSpeed} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Drive'}
          </ActionButton>
          <ToggleButton pressed={showCircle} onPressedChange={setShowCircle}>
            Osculating circle
          </ToggleButton>
          <ToggleButton pressed={showEvolute} onPressedChange={setShowEvolute} tone="violet">
            Evolute
          </ToggleButton>
        </div>
        <DemoNote>
          The car moves at constant speed, so the lower plot is curvature against distance driven. κ is
          positive when the road bends left (anticlockwise), negative when it bends right. The evolute runs
          off to infinity wherever κ passes through 0 (the sine wave’s inflection points, the race track’s
          chicanes); the cardioid’s cusp, where the speed of the parametrisation drops to zero, is where
          the curvature blows up.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
