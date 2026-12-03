'use client';

import React, { useState } from 'react';
import { fixed } from '@/components/QFT/Vacuum/plot';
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
import { type Vec, DEG, add, dist, length, scale, sub, toDegrees, vec } from '@/lib/geometry/core';
import {
  type Conic,
  type Mirror,
  type RayPath,
  bestMeetingPoint,
  circleConic,
  conicDiscriminant,
  directionSpread,
  ellipseConic,
  hyperbolaConic,
  parabolaConic,
  traceRay,
} from '@/lib/geometry/conics';
import { useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { units } from './format';

/**
 * Light bouncing off conic mirrors. Every reflection is computed exactly: the
 * ray meets the curve where a quadratic has a root, and leaves at the same
 * angle to the normal (the gradient of the curve's equation) as it came in.
 */

type MirrorId = 'parabola' | 'ellipse' | 'hyperbola' | 'circle';
type Source = 'beam' | 'lamp' | 'aimed';

const VIEW = { xMin: -4, xMax: 4, yMin: -2.9, yMax: 2.9 };
const SILVER = '#e2e8f0';
const LIGHT = '#fcd34d';

interface Setup {
  label: string;
  mirror: Mirror;
  /** The silvered part, for drawing. */
  outline: Vec[];
  /** The rest of the curve, not silvered (drawn faintly). */
  rest?: Vec[][];
  foci: { p: Vec; name: string }[];
  sources: Source[];
  /** Where the lamp or aim point starts: the focus that makes the mirror work. */
  home: Vec;
  keep: (p: Vec) => Vec;
  /** Half-width of a parallel beam, and of the stretch of mirror a lamp aims at. */
  width: number;
  /** The mirror point above or below x (for aiming a lamp evenly along the mirror). */
  at?: (x: number) => Vec;
  equation: string;
}

const range = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const SQ3 = Math.sqrt(3);
const CIRCLE_TOP = -0.35;
const CIRCLE_EDGE = Math.asin(-CIRCLE_TOP / 2);

const SETUPS: Record<MirrorId, Setup> = {
  parabola: {
    label: 'Parabola',
    mirror: { conic: parabolaConic(1, 0, -2), accept: (p) => Math.abs(p.x) <= 3 + 1e-9 },
    outline: range(-3, 3, 120).map((x) => vec(x, (x * x) / 4 - 2)),
    foci: [{ p: vec(0, -1), name: 'F' }],
    sources: ['beam', 'lamp'],
    home: vec(0, -1),
    keep: (p) => {
      const x = clamp(p.x, -2.8, 2.8);
      return vec(x, clamp(p.y, (x * x) / 4 - 2 + 0.2, 2.6));
    },
    width: 2.8,
    at: (x) => vec(x, (x * x) / 4 - 2),
    equation: 'x² − 4y − 8 = 0',
  },
  ellipse: {
    label: 'Ellipse',
    mirror: { conic: ellipseConic(3, 2), accept: () => true },
    outline: range(0, 2 * Math.PI, 240).map((t) => vec(3 * Math.cos(t), 2 * Math.sin(t))),
    foci: [
      { p: vec(-Math.sqrt(5), 0), name: 'F_1' },
      { p: vec(Math.sqrt(5), 0), name: 'F_2' },
    ],
    sources: ['lamp'],
    home: vec(-Math.sqrt(5), 0),
    keep: (p) => {
      const k = Math.hypot(p.x / 3, p.y / 2);
      return k > 0.88 ? scale(p, 0.88 / k) : p;
    },
    width: 0,
    equation: '4x² + 9y² − 36 = 0',
  },
  hyperbola: {
    label: 'Hyperbola',
    mirror: { conic: hyperbolaConic(1, SQ3), accept: (p) => p.x > 0 && Math.abs(p.y) <= 2.6 },
    outline: range(-2.6, 2.6, 120).map((y) => vec(Math.sqrt(1 + (y * y) / 3), y)),
    rest: [range(-2.8, 2.8, 120).map((y) => vec(-Math.sqrt(1 + (y * y) / 3), y))],
    foci: [
      { p: vec(-2, 0), name: 'F_1' },
      { p: vec(2, 0), name: 'F_2' },
    ],
    sources: ['aimed'],
    home: vec(2, 0),
    keep: (p) => vec(clamp(p.x, 0.5, 3.6), clamp(p.y, -2.4, 2.4)),
    width: 50 * DEG,
    equation: '3x² − y² − 3 = 0',
  },
  circle: {
    label: 'Circle',
    mirror: { conic: circleConic(2), accept: (p) => p.y <= CIRCLE_TOP + 1e-9 },
    outline: range(-Math.PI + CIRCLE_EDGE, -CIRCLE_EDGE, 120).map((t) => vec(2 * Math.cos(t), 2 * Math.sin(t))),
    rest: [range(-CIRCLE_EDGE, Math.PI + CIRCLE_EDGE, 120).map((t) => vec(2 * Math.cos(t), 2 * Math.sin(t)))],
    foci: [
      { p: vec(0, -1), name: 'F' },
      { p: vec(0, 0), name: 'C' },
    ],
    sources: ['beam', 'lamp'],
    home: vec(0, -1),
    keep: (p) => (length(p) > 1.8 ? scale(p, 1.8 / length(p)) : p),
    width: 1.9,
    at: (x) => vec(x, -Math.sqrt(Math.max(0, 4 - x * x))),
    equation: 'x² + y² − 4 = 0',
  },
};

const MIRROR_OPTIONS: { value: MirrorId; label: string }[] = [
  { value: 'parabola', label: 'Parabola' },
  { value: 'ellipse', label: 'Ellipse' },
  { value: 'hyperbola', label: 'Hyperbola' },
  { value: 'circle', label: 'Circle' },
];

const SOURCE_LABEL: Record<Source, string> = { beam: 'Parallel beam', lamp: 'Lamp', aimed: 'Beam aimed at a point' };

/** The rays leaving the source: start points and directions. */
function raysFor(setup: Setup, source: Source, S: Vec, count: number, tilt: number): { start: Vec; dir: Vec }[] {
  const n = Math.max(1, count - 1);
  const out: { start: Vec; dir: Vec }[] = [];
  for (let i = 0; i < count; i++) {
    const f = count === 1 ? 0.5 : i / n;
    if (source === 'beam') {
      const d = vec(Math.sin(tilt), -Math.cos(tilt));
      const across = vec(Math.cos(tilt), Math.sin(tilt));
      const w = -setup.width + 2 * setup.width * f;
      out.push({ start: add(add(vec(0, -1), scale(across, w)), scale(d, -8)), dir: d });
    } else if (source === 'lamp') {
      if (setup.at) {
        const target = setup.at(-setup.width + 2 * setup.width * f);
        out.push({ start: S, dir: sub(target, S) });
      } else {
        const th = ((i + 0.5) / count) * 2 * Math.PI;
        out.push({ start: S, dir: vec(Math.cos(th), Math.sin(th)) });
      }
    } else {
      const phi = -setup.width + 2 * setup.width * f;
      const start = add(S, vec(-7 * Math.cos(phi), -7 * Math.sin(phi)));
      out.push({ start, dir: sub(S, start) });
    }
  }
  return out;
}

function conicLabel(q: Conic): string {
  const disc = conicDiscriminant(q);
  const sign = Math.abs(disc) < 1e-12 ? '= 0: a parabola' : disc < 0 ? '< 0: an ellipse' : '> 0: a hyperbola';
  return `${disc < 0 ? '−' : ''}${fixed(Math.abs(disc), 0)} ${sign}`;
}

type Id = 'S';

export function BouncingLight() {
  const [mirrorId, setMirrorId] = useState<MirrorId>('parabola');
  const [source, setSource] = useState<Source>('beam');
  const [count, setCount] = useState(15);
  const [tiltDeg, setTiltDeg] = useState(0);
  const setup = SETUPS[mirrorId];
  const tilt = tiltDeg * DEG;
  const bounces = mirrorId === 'ellipse' || mirrorId === 'circle' ? 2 : 1;

  const trace = (S: Vec) => {
    const rays = raysFor(setup, source, S, count, tilt);
    return rays.map((r) => ({ ...r, path: traceRay(setup.mirror, r.start, r.dir, bounces) as RayPath }));
  };

  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: { S: SETUPS.parabola.home },
    draggable: () => source !== 'beam',
    constrain: (_id, p) => setup.keep(p),
    deps: [mirrorId, source, count, tiltDeg],
    draw: (b, { S }) => {
      b.grid(1, 'rgba(148, 163, 184, 0.08)');
      for (const part of setup.rest ?? []) b.path(part, { colour: INK.construct, width: 1, dash: [4, 5] });
      const traced = trace(S);
      for (const { start, path } of traced) {
        const pts = path.points;
        if (path.bounces.length === 0) {
          b.ray(start, add(start, path.finalDir), { colour: LIGHT, width: 1, dash: [2, 5] });
          continue;
        }
        b.segment(pts[0], pts[1], { colour: LIGHT, width: 1.4 });
        if (source === 'aimed') b.segment(pts[1], S, { colour: LIGHT, width: 1, dash: [2, 5] });
        for (let i = 1; i < pts.length - 1; i++) b.segment(pts[i], pts[i + 1], { colour: INK.result, width: i === 1 ? 1.6 : 1, dash: i === 1 ? [] : [4, 4] });
        const last = pts[pts.length - 1];
        const second = path.bounces.length > 1;
        b.ray(last, add(last, path.finalDir), { colour: INK.result, width: second ? 1 : 1.6, dash: second ? [4, 4] : [] });
      }
      b.path(setup.outline, { colour: SILVER, width: 4 });
      const meet = meeting(traced);
      if (meet && Math.abs(meet.point.x) < 6 && Math.abs(meet.point.y) < 6) {
        b.circle(meet.point, Math.max(meet.rms, 4 / b.scale), { colour: INK.exact, width: 1.5 });
      }
      for (const f of setup.foci) {
        b.point(f.p, INK.tangent, 4.5);
        b.text(f.p, f.name, { colour: INK.tangent, align: 'center', dy: 18 });
      }
      if (source === 'lamp') b.handle(S, 'lamp');
      if (source === 'aimed') b.handle(S, 'aim');
    },
  });

  const S = points.S;
  const traced = trace(S);
  const hits = traced.filter((r) => r.path.bounces.length > 0);
  const meet = meeting(traced);
  const spread = directionSpread(hits.map((r) => r.path.bounces[0].dirOut));
  const atHome = dist(S, setup.home) < 0.02;

  const choose = (id: MirrorId) => {
    setMirrorId(id);
    setSource(SETUPS[id].sources[0]);
    setTiltDeg(0);
    setPoints({ S: SETUPS[id].home });
  };

  let story: string;
  if (mirrorId === 'parabola') {
    if (source === 'beam') {
      story =
        tiltDeg === 0
          ? 'Light parallel to the axis bounces off a parabola straight through its focus: a satellite dish, a radio telescope, a solar cooker.'
          : 'Tilt the beam off the axis and the rays no longer meet at one point: a dish has to point straight at its source.';
    } else {
      story = atHome
        ? 'A lamp at the focus sends every ray out parallel to the axis: the headlight and the searchlight.'
        : 'Away from the focus, the rays leave in a spread of directions. Press “Lamp to the focus” to bring them back into line.';
    }
  } else if (mirrorId === 'ellipse') {
    story = atHome
      ? 'Every ray from one focus of an ellipse bounces to the other: whisper at one focus of an elliptical room and you are heard at the other. A lithotripter focuses shock waves on a kidney stone the same way.'
      : 'Move the lamp off the focus and the bounced rays no longer meet at a single point.';
  } else if (mirrorId === 'hyperbola') {
    story = atHome
      ? 'Rays heading for one focus of a hyperbola bounce off it towards the other: the small secondary mirror of a Cassegrain telescope sends the light back through a hole in the main mirror.'
      : 'Aim the beam somewhere other than the focus and the bounced rays blur.';
  } else {
    story =
      source === 'beam'
        ? 'A circular (spherical) mirror sends parallel rays near F, halfway to the centre, but the outer rays cross short of it: the blur called spherical aberration. Compare the parabola, with the same F.'
        : dist(S, vec(0, 0)) < 0.02
          ? 'From the centre every ray hits the circle square on and comes straight back: the one point a circle focuses perfectly.'
          : 'A circle has no focus to put the lamp at: the rays never all meet. Try the centre C, where they come straight back.';
  }

  const meetText = meet === null ? '— (parallel)' : Math.abs(meet.point.x) > 50 || Math.abs(meet.point.y) > 50 ? '— (nearly parallel)' : `${units(meet.rms, 3)}${meet.behind ? ', behind' : ''}`;

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className={`h-[340px] w-full sm:h-[400px] ${source === 'beam' ? '' : 'touch-none'}`}
          aria-label={`A ${setup.label.toLowerCase()} mirror with ${count} rays from a ${SOURCE_LABEL[source].toLowerCase()}. ${source === 'beam' ? '' : 'Drag the source, or focus the picture and use the arrow keys.'}`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={MIRROR_OPTIONS} value={mirrorId} onValueChange={choose} aria-label="Mirror" />
          {setup.sources.length > 1 && (
            <OptionGroup
              options={setup.sources.map((s) => ({ value: s, label: SOURCE_LABEL[s] }))}
              value={source}
              onValueChange={(s) => {
                setSource(s);
                setPoints({ S: setup.home });
              }}
              aria-label="Light source"
            />
          )}
          {source !== 'beam' && (
            <ActionButton onClick={() => setPoints({ S: setup.home })}>{source === 'aimed' ? 'Aim at the focus' : 'Lamp to the focus'}</ActionButton>
          )}
          {mirrorId === 'circle' && source === 'lamp' && <ActionButton onClick={() => setPoints({ S: vec(0, 0) })}>Lamp to the centre</ActionButton>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Number of rays" value={count} min={3} max={41} step={1} onValueChange={setCount} />
          {source === 'beam' && (
            <LabeledSlider label="Tilt of the beam" value={tiltDeg} min={-20} max={20} step={1} onValueChange={setTiltDeg} displayValue={`${tiltDeg}°`} />
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="the mirror’s equation" value={setup.equation} />
          <DemoStat label="B^2 − 4AC" value={conicLabel(setup.mirror.conic)} tone="teal" />
          <DemoStat label="bounced rays meet within (RMS)" value={hits.length < 2 ? '—' : meetText} tone="emerald" />
          <DemoStat label="spread of bounced directions" value={spread === null ? '—' : `${fixed(toDegrees(spread), 2)}°`} />
        </div>
        <DemoCallout tone="blue">{story}</DemoCallout>
        <Legend>
          <Key colour={LIGHT}>incoming light</Key>
          <Key colour={INK.result}>after the bounce</Key>
          <Key colour={SILVER}>mirror</Key>
          <Key colour={INK.tangent}>foci</Key>
          <Key colour={INK.exact}>where the bounced rays come closest to meeting</Key>
        </Legend>
        <DemoNote>
          Each bounce is computed exactly: the angle to the normal going in equals the angle coming out. “Meet within” is the
          root mean square distance of the bounced rays from the point they pass closest to (the teal circle), so 0.000 means
          they all pass through one point; “behind” means they spread out as if from a point behind the mirror. Dashed green
          lines are second bounces.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function meeting(traced: { path: RayPath }[]) {
  const lines = traced.filter((r) => r.path.bounces.length > 0).map((r) => ({ point: r.path.bounces[0].point, dir: r.path.bounces[0].dirOut }));
  return lines.length >= 2 ? bestMeetingPoint(lines) : null;
}
