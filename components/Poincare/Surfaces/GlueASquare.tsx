'use client';

import React, { useMemo, useRef, useState } from 'react';
import { analyseSurface, parseSurfaceWord, type EdgeLabel } from '@/lib/poincare/surfaces';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton, ActionButton } from '@/components/shared/DemoControls';
import { INK, arrow, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { CORNER, letterColour } from './PolygonDiagram';
import { SquareScene, type SceneState } from './SquareScene';
import type { SquarePreset } from './squareSurfaces';
import { handedness, START_WALKER, turn, walk, type V2, type Walker } from './walker';

/**
 * Glue a square: pick one of the four classic gluings of a square's edges and watch it close up in
 * 3D, first pair then second. A walker can be driven across the flat square; walking off an edge it
 * comes back through the partner edge, and with a mirrored flag when the two arrows disagree.
 */

const PRESETS: Record<SquarePreset, { word: string; name: string }> = {
  torus: { word: 'aba⁻¹b⁻¹', name: 'Torus' },
  klein: { word: 'abab⁻¹', name: 'Klein bottle' },
  projective: { word: 'abab', name: 'Projective plane' },
  sphere: { word: 'abb⁻¹a⁻¹', name: 'Sphere' },
};

const ORDER: SquarePreset[] = ['torus', 'klein', 'projective', 'sphere'];
const GLUE_SPEED = 0.4; // progress per second
const WALK_SPEED = 0.28; // square widths per second
const TURN_RATE = 2; // radians per second at full turn
const TRAIL_KEEP = 600;

const wordOf = (kind: SquarePreset): EdgeLabel[] => {
  const p = parseSurfaceWord(PRESETS[kind].word);
  return 'edges' in p ? p.edges : [];
};

function stageText(kind: SquarePreset, p: number): string {
  const stage = p <= 0.001 ? 0 : p < 1 ? 1 : p < 1.999 ? 2 : 3;
  const text: Record<SquarePreset, string[]> = {
    torus: [
      'A flat square. Press Play to glue: matching letters meet with their arrows lined up.',
      'Rolling the square into a tube glues the two a edges together.',
      'Bending the tube round glues its two ends, the b edges, with the arrows matching.',
      'A torus. Every crossing brings the walker straight back, never mirrored: the torus is orientable.',
    ],
    klein: [
      'A flat square. The b edges point the same way, but the a edges point opposite ways. Press Play.',
      'Rolling the square into a tube glues the two b edges.',
      'The ends of the tube must meet flipped, so the tube bends round and turns half over as it goes.',
      'A Klein bottle. To join its ends flipped in ordinary space the tube has to pass through its own wall: this “figure-eight” Klein bottle crosses itself along a circle. In four dimensions it need not.',
    ],
    projective: [
      'A flat square. Both pairs of arrows disagree, so both gluings flip. Press Play.',
      'Gluing the b edges with a half twist makes a Möbius band.',
      'The band’s edge is a single circle made of both a edges. Finishing means gluing each point of it to the opposite point, along the dashed lines.',
      'That last gluing cannot be done in ordinary space without the surface passing through itself, so the picture stops at the Möbius band. In four dimensions it closes up into the projective plane.',
    ],
    sphere: [
      'A flat square. Each pair of edges meets at a corner: both a arrows leave the bottom left corner, both b arrows arrive at the top right. Press Play.',
      'Folding along the diagonal zips each a onto the other a and each b onto the other b.',
      'Inflating the folded square.',
      'A sphere. Gluing neighbouring edges xx⁻¹ just zips the polygon shut, which is why such pairs can be cancelled.',
    ],
  };
  return text[kind][stage];
}

export function GlueASquare() {
  const [kind, setKind] = useState<SquarePreset>('torus');
  const [progress, setProgress] = useState(2);
  const [gluing, setGluing] = useState(false);
  const [walking, setWalking] = useState(false);
  const [steer, setSteer] = useState(0);
  const [walker, setWalker] = useState<Walker>(START_WALKER);
  const [stats, setStats] = useState({ crossings: 0, mirrored: 0 });
  const [flash, setFlash] = useState<{ exit: V2; entry: V2; mirrored: boolean; age: number } | null>(null);
  const trail = useRef<V2[][]>([[START_WALKER.p]]);

  const edges = useMemo(() => wordOf(kind), [kind]);
  const info = useMemo(() => analyseSurface(edges), [edges]);

  const scene = useRef<SceneState>({ kind, edges, progress, walker, trail: trail.current });
  scene.current = { kind, edges, progress, walker, trail: trail.current };

  const resetWalker = () => {
    setWalker(START_WALKER);
    trail.current = [[START_WALKER.p]];
    setStats({ crossings: 0, mirrored: 0 });
    setFlash(null);
  };

  const choose = (k: SquarePreset) => {
    setKind(k);
    resetWalker();
  };

  useAnimationLoop(
    (dt) => {
      if (gluing) {
        setProgress((p) => {
          const next = Math.min(2, p + dt * GLUE_SPEED);
          if (next >= 2) setGluing(false);
          return next;
        });
      }
      if (walking) {
        let w = walker;
        if (steer !== 0) w = turn(w, steer * TURN_RATE * dt * handedness(w));
        const { walker: next, crossings } = walk(edges, w, WALK_SPEED * dt);
        const lines = trail.current;
        if (crossings.length) {
          const last = crossings[crossings.length - 1];
          lines[lines.length - 1].push(crossings[0].exit);
          for (let k = 1; k < crossings.length; k++) lines.push([crossings[k - 1].entry, crossings[k].exit]);
          lines.push([last.entry, next.p]);
          setStats((s) => ({ crossings: s.crossings + crossings.length, mirrored: s.mirrored + crossings.filter((c) => c.mirrored).length }));
          setFlash({ ...last, age: 0 });
        } else {
          lines[lines.length - 1].push(next.p);
        }
        // keep the trail short
        let total = lines.reduce((s, l) => s + l.length, 0);
        while (total > TRAIL_KEEP && lines.length > 1) total -= lines.shift()!.length;
        if (total > TRAIL_KEEP) lines[0].splice(0, total - TRAIL_KEEP);
        setWalker(next);
        setFlash((f) => (f && f.age + dt < 1.2 ? { ...f, age: f.age + dt } : crossings.length ? f : null));
      }
    },
    gluing || walking,
  );

  const aim = (target: V2) => {
    const d: V2 = [target[0] - walker.p[0], target[1] - walker.p[1]];
    const l = Math.hypot(d[0], d[1]);
    if (l < 1e-3) return;
    const h: V2 = [d[0] / l, d[1] / l];
    const hand = handedness(walker);
    setWalker({ p: walker.p, h, flag: [-h[1] * hand, h[0] * hand] });
  };

  const mirroredNow = handedness(walker) < 0;

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <SquareScene state={scene} />
        <FlatSquare edges={edges} vertexClass={info.vertexClass} walker={walker} trail={trail.current} flash={flash} onAim={aim} />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Gluing"
          options={ORDER.map((k) => ({ value: k, label: `${PRESETS[k].name} ${PRESETS[k].word}` }))}
          value={kind}
          onValueChange={choose}
        />
        <div className="flex flex-wrap items-end gap-4">
          <SimButtons
            running={gluing}
            onToggle={() => {
              if (!gluing && progress >= 2) setProgress(0);
              setGluing(!gluing);
            }}
            onStep={() => setProgress((p) => Math.min(2, Math.floor(p * 4 + 1e-6) / 4 + 0.25))}
            onReset={() => {
              setGluing(false);
              setProgress(0);
            }}
            resetLabel="Unglue"
          />
          <LabeledSlider
            className="min-w-[200px] flex-1"
            label="Gluing"
            value={progress}
            min={0}
            max={2}
            step={0.01}
            displayValue={progress <= 0.001 ? 'flat' : progress < 1 ? 'first pair' : progress < 1.999 ? 'second pair' : 'glued'}
            onValueChange={(v) => {
              setGluing(false);
              setProgress(v);
            }}
          />
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <ToggleButton pressed={walking} onPressedChange={setWalking}>
            {walking ? 'Stop walking' : 'Walk'}
          </ToggleButton>
          <ActionButton onClick={resetWalker}>Reset walker</ActionButton>
          <LabeledSlider
            className="min-w-[200px] flex-1"
            label="Steer (the walker’s own left or right)"
            value={steer}
            min={-1}
            max={1}
            step={0.05}
            displayValue={steer === 0 ? 'straight' : steer > 0 ? `left ${Math.round(steer * 100)}%` : `right ${Math.round(-steer * 100)}%`}
            onValueChange={setSteer}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={stats.crossings} label="edge crossings" />
          <DemoStat value={stats.mirrored} label="mirrored crossings" />
          <DemoStat value={mirroredNow ? 'right' : 'left'} label="flag on the walker’s" alarming={mirroredNow} />
          <DemoStat value={info.orientable ? 'yes' : 'no'} label="orientable" />
        </div>
        <DemoCallout>{stageText(kind, progress)}</DemoCallout>
        <DemoNote>
          Edges are coloured by letter and glued so their arrows match; corners of one colour become one point. The sheet is sky blue on one side and slate on the
          other, so a one-sided surface shows both colours on one sheet. The walker (rose) carries a white flag on its left and leaves an amber trail: tap the flat
          square to point it somewhere. Drag the 3D view to turn it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function FlatSquare({
  edges,
  vertexClass,
  walker,
  trail,
  flash,
  onAim,
}: {
  edges: EdgeLabel[];
  vertexClass: number[];
  walker: Walker;
  trail: V2[][];
  flash: { exit: V2; entry: V2; mirrored: boolean; age: number } | null;
  onAim: (p: V2) => void;
}) {
  const geom = (w: number, h: number) => {
    const size = Math.max(60, Math.min(w, h) - 70);
    const x0 = (w - size) / 2;
    const y0 = (h + size) / 2;
    return { size, x0, y0, to: (p: V2): [number, number] => [x0 + p[0] * size, y0 - p[1] * size] };
  };
  const ref = useCanvas(
    (ctx, w, h) => {
      const { size, to } = geom(w, h);
      const corners: V2[] = [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ];
      ctx.fillStyle = INK.surfaceSoft;
      const c0 = to([0, 0]);
      ctx.fillRect(c0[0], c0[1] - size, size, size);
      const outward: V2[] = [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ]; // screen directions (y down)
      edges.forEach((e, i) => {
        const a = to(corners[i]);
        const b = to(corners[(i + 1) % 4]);
        const colour = letterColour(e.letter);
        const glow = flash && flash.age < 1.2 && (sameEdge(flash.exit, i) || sameEdge(flash.entry, i));
        if (glow) {
          ctx.save();
          ctx.strokeStyle = colour;
          ctx.globalAlpha = 0.35 * (1 - flash!.age / 1.2);
          ctx.lineWidth = 12;
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
          ctx.restore();
        }
        ctx.strokeStyle = colour;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
        const m: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const d: [number, number] = [((b[0] - a[0]) / l) * e.dir, ((b[1] - a[1]) / l) * e.dir];
        arrow(ctx, m[0] - d[0] * 11, m[1] - d[1] * 11, d[0] * 22, d[1] * 22, colour, 3);
        label(ctx, e.dir === 1 ? e.letter : `${e.letter}⁻¹`, m[0] + outward[i][0] * 18, m[1] + outward[i][1] * 18, colour, 'center', 'italic 15px Georgia, serif');
      });
      corners.forEach((c, k) => {
        const p = to(c);
        ctx.fillStyle = CORNER[vertexClass[k] % CORNER.length];
        ctx.beginPath();
        ctx.arc(p[0], p[1], 5, 0, 2 * Math.PI);
        ctx.fill();
      });
      // trail
      ctx.strokeStyle = INK.loop;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      for (const line of trail) {
        if (line.length < 2) continue;
        ctx.beginPath();
        line.forEach((p, k) => {
          const q = to(p);
          if (k === 0) ctx.moveTo(q[0], q[1]);
          else ctx.lineTo(q[0], q[1]);
        });
        ctx.stroke();
      }
      if (flash && flash.age < 1.2) {
        ctx.save();
        ctx.globalAlpha = 1 - flash.age / 1.2;
        for (const p of [flash.exit, flash.entry]) {
          const q = to(p);
          ctx.strokeStyle = INK.loop;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(q[0], q[1], 9 + flash.age * 10, 0, 2 * Math.PI);
          ctx.stroke();
        }
        if (flash.mirrored) {
          const q = to(flash.entry);
          label(ctx, 'mirrored', q[0], q[1] - 20, INK.text, 'center');
        }
        ctx.restore();
      }
      // walker: a rose dot with a heading arrow and a white pennant on its flag side
      const p = to(walker.p);
      const hs: [number, number] = [walker.h[0], -walker.h[1]];
      const fs: [number, number] = [walker.flag[0], -walker.flag[1]];
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(p[0] - hs[0] * 2, p[1] - hs[1] * 2);
      ctx.lineTo(p[0] + fs[0] * 15 - hs[0] * 4, p[1] + fs[1] * 15 - hs[1] * 4);
      ctx.lineTo(p[0] - hs[0] * 12, p[1] - hs[1] * 12);
      ctx.closePath();
      ctx.fill();
      arrow(ctx, p[0], p[1], hs[0] * 26, hs[1] * 26, INK.accent, 2.5);
      ctx.fillStyle = INK.accent;
      ctx.beginPath();
      ctx.arc(p[0], p[1], 6, 0, 2 * Math.PI);
      ctx.fill();
    },
    [edges, vertexClass, walker, trail, flash],
  );
  return (
    <canvas
      ref={ref}
      className="h-[340px] w-full cursor-crosshair border-t md:border-l md:border-t-0"
      aria-label="The flat square with the walker; tap to point the walker"
      onPointerDown={(e) => {
        const [x, y] = pointerPos(e);
        const r = e.currentTarget.getBoundingClientRect();
        const { size, x0, y0 } = geom(r.width, r.height);
        const s = (x - x0) / size;
        const t = (y0 - y) / size;
        if (s >= -0.05 && s <= 1.05 && t >= -0.05 && t <= 1.05) onAim([Math.max(0, Math.min(1, s)), Math.max(0, Math.min(1, t))]);
      }}
    />
  );
}

/** Is the point on square edge i (0 bottom, 1 right, 2 top, 3 left)? */
function sameEdge(p: V2, i: number): boolean {
  const e = 1e-4;
  return [p[1] < e, p[0] > 1 - e, p[1] > 1 - e, p[0] < e][i];
}

