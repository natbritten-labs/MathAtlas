'use client';

import React, { useRef, useState } from 'react';
import { fromBall, toBalls } from '@/lib/poincare/loops';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { INK, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { MARKS, PIECE_A, PIECE_B, headingFromPicture, signed, travel } from './pieces';

/**
 * Step 1 of "Two balls make a 3-sphere": two discs glued along their rims make a sphere. The first
 * picture keeps the discs flat; the second slides them together and inflates them into the two
 * hemispheres. A walker heads straight across disc A, reaches the rim and carries on into disc B at
 * the matching point, shown in both pictures at once.
 */

type Piece = 'A' | 'B';
interface Mark {
  ball: Piece;
  c: number[];
}

const SPEED = 0.7; // radians of the sphere per second
const TRAIL = 260;
const DISC_GAP = 1.2;
const DEG = Math.PI / 180;

/** Where a point of the disc picture `c` (|c| ≤ 1) of piece `ball` sits when the gluing is a fraction e done. */
function morph(ball: Piece, c: number[], e: number): [number, number, number] {
  const rho = Math.min(1, Math.hypot(c[0], c[1]));
  const angle = (rho * Math.PI) / 2;
  const k = rho > 1e-12 ? Math.sin(angle) / rho : 1;
  const sphere: [number, number, number] = [c[0] * k, c[1] * k, (ball === 'A' ? 1 : -1) * Math.cos(angle)];
  const flat: [number, number, number] = [c[0] + (ball === 'A' ? -1 : 1) * DISC_GAP, c[1], 0];
  return [0, 1, 2].map((i) => (1 - e) * flat[i] + e * sphere[i]) as [number, number, number];
}

const smooth = (s: number) => s * s * (3 - 2 * s);

/** The picture of a sphere point: which disc and where. Sphere points are [height, x, y]. */
function picture(p: number[]): Mark | null {
  const b = toBalls(p);
  return b ? { ball: b.ball, c: b.position } : null;
}

const START = fromBall('A', [-0.45, -0.35]);
const START_HEADING = 25;

export function DiscsPanel() {
  const [heading, setHeading] = useState(START_HEADING);
  const [glue, setGlue] = useState(1);
  const [inflating, setInflating] = useState(false);
  const [running, setRunning] = useState(false);
  const [view, setView] = useState({ yaw: -0.5, pitch: 0.42 });
  const [tick, setTick] = useState(0);
  const walker = useRef({ p: START, t: headingFromPicture(START, [Math.cos(START_HEADING * DEG), Math.sin(START_HEADING * DEG)]) ?? [0, 1, 0] });
  const trail = useRef<Mark[]>([picture(START)!]);
  const crossings = useRef(0);
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number; id: number } | null>(null);
  const bump = () => setTick((t) => (t + 1) % 1_000_000);

  const here = picture(walker.current.p);

  const move = (theta: number) => {
    const before = picture(walker.current.p);
    walker.current = travel(walker.current.p, walker.current.t, theta);
    const after = picture(walker.current.p);
    if (!after) return;
    if (before && before.ball !== after.ball) crossings.current += 1;
    trail.current.push(after);
    if (trail.current.length > TRAIL) trail.current.splice(0, trail.current.length - TRAIL);
  };

  useAnimationLoop((dt) => {
    if (running) {
      // Several small moves per frame keep the trail smooth.
      for (let i = 0; i < 4; i++) move((SPEED * dt) / 4);
    }
    if (inflating) {
      const next = Math.min(1, glue + dt / 2.2);
      setGlue(next);
      if (next >= 1) setInflating(false);
    }
    bump();
  }, running || inflating);

  const place = (ball: Piece, c: number[], h = heading) => {
    const r = Math.hypot(c[0], c[1]);
    const cc = r > 0.999 ? c.map((v) => (v / r) * 0.999) : c;
    const p = fromBall(ball, cc);
    walker.current = { p, t: headingFromPicture(p, [Math.cos(h * DEG), Math.sin(h * DEG)]) ?? walker.current.t };
    trail.current = [picture(p)!];
    crossings.current = 0;
    bump();
  };

  const steer = (h: number) => {
    setHeading(h);
    const p = walker.current.p;
    const t = headingFromPicture(p, [Math.cos(h * DEG), Math.sin(h * DEG)]);
    if (t) walker.current = { p, t };
    bump();
  };

  /** The two flat discs: layout shared by drawing and tapping. */
  const flatLayout = (width: number, height: number) => {
    const r = Math.min((width - 36) / 4.6, (height - 50) / 2);
    return { r, ax: width / 2 - 1.18 * r, bx: width / 2 + 1.18 * r, cy: height / 2 + 8 };
  };

  const flatRef = useCanvas(
    (ctx, width, height) => {
      const { r, ax, bx, cy } = flatLayout(width, height);
      const at = (m: Mark): [number, number] => [(m.ball === 'A' ? ax : bx) + m.c[0] * r, cy - m.c[1] * r];
      for (const [ball, cx, colour] of [
        ['A', ax, PIECE_A],
        ['B', bx, PIECE_B],
      ] as const) {
        ctx.save();
        ctx.fillStyle = colour + '22';
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        MARKS.forEach((m, k) => {
          const a = (k * 2 * Math.PI) / MARKS.length;
          disc(ctx, cx + r * Math.cos(a), cy - r * Math.sin(a), 4.5, m);
        });
        label(ctx, ball === 'A' ? 'disc A' : 'disc B', cx, cy - r - 14, colour, 'center');
      }
      drawTrail(ctx, trail.current.map((m) => ({ ball: m.ball, xy: at(m), depth: 1 })));
      if (here) {
        const [x, y] = at(here);
        const ahead = picture(travel(walker.current.p, walker.current.t, 0.12).p);
        if (ahead && ahead.ball === here.ball) {
          const [x2, y2] = at(ahead);
          ctx.save();
          ctx.strokeStyle = INK.loop;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + (x2 - x) * 2.2, y + (y2 - y) * 2.2);
          ctx.stroke();
          ctx.restore();
        }
        disc(ctx, x, y, 7, INK.loop);
        disc(ctx, x, y, 3, INK.background);
      }
    },
    [tick, heading, glue],
  );

  const sphereRef = useCanvas(
    (ctx, width, height) => {
      const e = smooth(glue);
      const scale = Math.min(width / (2 * (1 + DISC_GAP * (1 - e)) + 0.6), height / 2.7);
      const cx = width / 2;
      const cy = height / 2 + 4;
      const cyw = Math.cos(view.yaw);
      const syw = Math.sin(view.yaw);
      const cp = Math.cos(view.pitch);
      const sp = Math.sin(view.pitch);
      const project = (v: [number, number, number]) => {
        // Turn about z by yaw, then tilt about x by pitch; y' is depth (positive = away from us).
        const x1 = cyw * v[0] - syw * v[1];
        const y1 = syw * v[0] + cyw * v[1];
        const y2 = cp * y1 - sp * v[2];
        const z2 = sp * y1 + cp * v[2];
        return { xy: [cx + x1 * scale, cy - z2 * scale] as [number, number], depth: y2 };
      };
      const fade = (depth: number) => 0.25 + 0.75 * Math.max(0, Math.min(1, 0.5 - depth / 2.4));
      const stroke = (pts: [number, number, number][], colour: string, width = 1.2) => {
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        for (let i = 0; i + 1 < pts.length; i++) {
          const a = project(pts[i]);
          const b = project(pts[i + 1]);
          ctx.globalAlpha = fade((a.depth + b.depth) / 2);
          ctx.beginPath();
          ctx.moveTo(...a.xy);
          ctx.lineTo(...b.xy);
          ctx.stroke();
        }
        ctx.restore();
      };
      for (const [ball, colour] of [
        ['A', PIECE_A],
        ['B', PIECE_B],
      ] as const) {
        for (const rho of [0.25, 0.5, 0.75, 1]) {
          const pts: [number, number, number][] = [];
          for (let i = 0; i <= 64; i++) {
            const a = (i * 2 * Math.PI) / 64;
            pts.push(morph(ball, [rho * Math.cos(a), rho * Math.sin(a)], e));
          }
          stroke(pts, colour, rho === 1 ? 2 : 1);
        }
        for (let k = 0; k < 12; k++) {
          const a = (k * 2 * Math.PI) / 12;
          const pts: [number, number, number][] = [];
          for (let i = 0; i <= 12; i++) pts.push(morph(ball, [(i / 12) * Math.cos(a), (i / 12) * Math.sin(a)], e));
          stroke(pts, colour, 0.8);
        }
        MARKS.forEach((m, k) => {
          const a = (k * 2 * Math.PI) / MARKS.length;
          const q = project(morph(ball, [Math.cos(a), Math.sin(a)], e));
          ctx.save();
          ctx.globalAlpha = fade(q.depth);
          disc(ctx, q.xy[0], q.xy[1], 4.5, m);
          ctx.restore();
        });
        const top = project(morph(ball, [0, 0], e));
        label(ctx, ball, top.xy[0] + 8, top.xy[1] - 8, colour);
      }
      drawTrail(
        ctx,
        trail.current.map((m) => {
          const q = project(morph(m.ball, m.c, e));
          return { ball: m.ball, xy: q.xy, depth: fade(q.depth) };
        }),
      );
      if (here) {
        const q = project(morph(here.ball, here.c, e));
        ctx.save();
        ctx.globalAlpha = fade(q.depth);
        disc(ctx, q.xy[0], q.xy[1], 7, INK.loop);
        disc(ctx, q.xy[0], q.xy[1], 3, INK.background);
        ctx.restore();
      }
      label(ctx, e > 0.995 ? 'glued: a sphere' : e < 0.005 ? 'apart: two flat discs' : 'gluing…', 10, 14, INK.dim);
    },
    [tick, glue, view, heading],
  );

  const onFlatDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const el = e.currentTarget;
    const { r, ax, bx, cy } = flatLayout(el.clientWidth, el.clientHeight);
    for (const [ball, cx] of [
      ['A', ax],
      ['B', bx],
    ] as const) {
      const c = [(x - cx) / r, (cy - y) / r];
      if (Math.hypot(c[0], c[1]) <= 1.05) {
        place(ball, c);
        return;
      }
    }
  };

  const onSphereDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    drag.current = { x: e.clientX, y: e.clientY, yaw: view.yaw, pitch: view.pitch, id: e.pointerId };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onSphereMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    setView({ yaw: d.yaw - (e.clientX - d.x) * 0.01, pitch: Math.max(-1.4, Math.min(1.4, d.pitch + (e.clientY - d.y) * 0.01)) });
  };
  const onSphereUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (drag.current?.id === e.pointerId) drag.current = null;
  };

  const rho = here ? Math.hypot(here.c[0], here.c[1]) : NaN;

  return (
    <>
      <div className="grid border-b sm:grid-cols-2">
        <div className="border-b sm:border-b-0 sm:border-r">
          <canvas ref={flatRef} onPointerDown={onFlatDown} className="h-[250px] w-full cursor-crosshair" aria-label="The two discs laid flat, with the walker" />
          <p className="px-3 pb-2 text-center text-xs text-muted-foreground">Flat: tap a disc to put the walker there</p>
        </div>
        <div>
          <canvas
            ref={sphereRef}
            onPointerDown={onSphereDown}
            onPointerMove={onSphereMove}
            onPointerUp={onSphereUp}
            onPointerCancel={onSphereUp}
            className="h-[250px] w-full cursor-grab touch-none"
            aria-label="The two discs glued along their rims into a sphere"
          />
          <p className="px-3 pb-2 text-center text-xs text-muted-foreground">Glued: drag to turn</p>
        </div>
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Glue the rims together" value={Math.round(glue * 100)} displayValue={`${Math.round(glue * 100)}%`} min={0} max={100} onValueChange={(v) => { setInflating(false); setGlue(v / 100); }} />
          <LabeledSlider label="Walker’s heading" value={heading} displayValue={`${heading}°`} min={-180} max={180} step={5} onValueChange={steer} />
        </div>
        <SimButtons
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onStep={() => {
            for (let i = 0; i < 8; i++) move(0.02);
            bump();
          }}
          onReset={() => {
            setRunning(false);
            setHeading(START_HEADING);
            place('A', toBalls(START)!.position, START_HEADING);
          }}
        >
          <ActionButton
            onClick={() => {
              setGlue(0);
              setInflating(true);
            }}
          >
            Glue and inflate
          </ActionButton>
        </SimButtons>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={here ? `disc ${here.ball}` : '—'} label="the walker is on" />
          <DemoStat value={signed(rho)} label="distance from that disc’s centre (rim = 1)" />
          <DemoStat value={crossings.current} label="times across the rim" />
        </div>
        <DemoCallout>
          {crossings.current === 0
            ? 'Press Play: the walker heads straight across disc A towards the rim.'
            : `The walker has crossed the rim ${crossings.current === 1 ? 'once' : `${crossings.current} times`} and never found an edge: at the rim of one disc it carries straight on into the other at the mark of the same colour. Glued, the two discs are a sphere, with no edge anywhere.`}
        </DemoCallout>
        <Legend>
          <Key colour={PIECE_A}>disc A (upper half)</Key>
          <Key colour={PIECE_B}>disc B (lower half)</Key>
          <Key colour={INK.loop}>the walker and its path</Key>
        </Legend>
        <DemoNote>
          Rim points with the same coloured mark are glued together. Each disc is drawn so that distance from its centre is distance on the sphere from its pole, which
          is why the walker’s straight path on the sphere (a great circle) can look bent in the flat picture.
        </DemoNote>
      </DemoControls>
    </>
  );
}

/** The walker's recent path: amber, fading towards its tail, broken wherever it jumps from one disc to the other. */
function drawTrail(ctx: CanvasRenderingContext2D, pts: { ball: Piece; xy: [number, number]; depth: number }[]) {
  ctx.save();
  ctx.strokeStyle = INK.loop;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (a.ball !== b.ball && Math.hypot(a.xy[0] - b.xy[0], a.xy[1] - b.xy[1]) > 6) continue;
    ctx.globalAlpha = (0.15 + 0.85 * (i / pts.length)) * Math.min(a.depth, b.depth);
    ctx.beginPath();
    ctx.moveTo(...a.xy);
    ctx.lineTo(...b.xy);
    ctx.stroke();
  }
  ctx.restore();
}
