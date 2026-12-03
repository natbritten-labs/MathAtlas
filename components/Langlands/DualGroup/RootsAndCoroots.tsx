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
import { MathText } from '@/components/shared/MathText';
import { cn } from '@/lib/utils';
import {
  A1_DATA,
  DUAL_PAIRS,
  ROOT_SYSTEM_IDS,
  ROOT_SYSTEM_NAMES,
  cartanMatrix,
  coroot,
  dot,
  dualA1Datum,
  dualRootSystem,
  dynkin,
  isLongRoot,
  positiveRoots,
  reflect,
  rootSystem,
  similarityToDual,
  weylGroup,
  weylOrbit,
  type A1Datum,
  type RootSystemId,
  type Vec2,
} from '@/lib/langlands/dual-group';
import { INK, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { DynkinDiagram, IntegerMatrix, ease, fixed, mixColour, signed } from './format';

/**
 * Roots and coroots. Panel 1: a rank 2 root system with its mirrors and Weyl
 * chambers; Dualise slides every root to its coroot. Panel 2: the three groups
 * of type A₁, told apart by their lattices. Panel 3: the table of dual pairs.
 */

const HEIGHT = 380;
const DUALISE_SECONDS = 1.1;
const REFLECT_SECONDS = 0.45;
const HIT_RADIUS = 20;

const norm = (v: Vec2) => Math.hypot(v[0], v[1]);
const lerp = (a: Vec2, b: Vec2, t: number): Vec2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

const STORY: Record<RootSystemId, string> = {
  A1xA1:
    'All four roots have one length, so every root is its own coroot up to scale and the picture does not move. This is the root system of SO₄.',
  A2: 'All six roots have one length: each root is its own coroot and the system is its own dual. This is the root system of GL₃, SL₃ and PGL₃.',
  B2: 'The four short roots double and the four long ones stay put, so short and long change places. What comes out is C₂, the same square turned by 45°: the dual of SO₅ is Sp₄.',
  C2: 'The long roots halve and become the short ones. What comes out is B₂, the same square turned by 45°: the dual of Sp₄ is SO₅.',
  G2: 'The six long roots shrink to a third of their length and become the short ones. The star comes back as G₂, turned by 30°.',
};

function geometry(width: number, height: number) {
  return { cx: width / 2, cy: height / 2, radius: Math.min(width, height) / 2 - 34 };
}

function arrow(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, colour: string, width: number) {
  const angle = Math.atan2(y1 - y0, x1 - x0);
  const head = 5 + 2 * width;
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1 - head * 0.7 * Math.cos(angle), y1 - head * 0.7 * Math.sin(angle));
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - head * Math.cos(angle - 0.42), y1 - head * Math.sin(angle - 0.42));
  ctx.lineTo(x1 - head * Math.cos(angle + 0.42), y1 - head * Math.sin(angle + 0.42));
  ctx.closePath();
  ctx.fill();
}

/** A lattice Z or Z² with one vector marked on it. */
function LatticePicture({ vector, colour, caption }: { vector: readonly number[]; colour: string; caption: string }) {
  const planar = vector.length === 2;
  const step = planar ? 22 : 26;
  const reach = planar ? 2 : 3;
  const width = 200;
  const height = planar ? 124 : 46;
  const cx = width / 2;
  const cy = planar ? height / 2 : 20;
  const points: Array<[number, number]> = [];
  for (let i = -reach; i <= reach; i++) {
    if (planar) for (let j = -reach; j <= reach; j++) points.push([i, j]);
    else points.push([i, 0]);
  }
  const tipX = cx + vector[0] * step;
  const tipY = cy - (planar ? vector[1] : 0) * step;
  const length = Math.hypot(tipX - cx, tipY - cy);
  const ux = (tipX - cx) / length;
  const uy = (tipY - cy) / length;
  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-[240px]" role="img" aria-label={caption}>
        {!planar && <line x1={cx - reach * step - 10} x2={cx + reach * step + 10} y1={cy} y2={cy} stroke="rgba(148,163,184,0.4)" />}
        {points.map(([i, j]) => (
          <circle key={`${i},${j}`} cx={cx + i * step} cy={cy - j * step} r={i === 0 && j === 0 ? 3 : 2.2} fill="rgba(148,163,184,0.7)" />
        ))}
        {!planar &&
          points.map(([i]) => (
            <text key={i} x={cx + i * step} y={cy + 18} textAnchor="middle" fontSize={9} fill="rgba(148,163,184,0.8)">
              {signed(i)}
            </text>
          ))}
        <line x1={cx} y1={cy} x2={tipX - 6 * ux} y2={tipY - 6 * uy} stroke={colour} strokeWidth={3} />
        <polygon
          points={`${tipX},${tipY} ${tipX - 9 * ux + 5 * uy},${tipY - 9 * uy - 5 * ux} ${tipX - 9 * ux - 5 * uy},${tipY - 9 * uy + 5 * ux}`}
          fill={colour}
        />
      </svg>
      <figcaption className="text-[11px] leading-tight text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}

function vectorText(v: readonly number[]): string {
  return v.length === 1 ? signed(v[0]) : `(${v.map(signed).join(', ')})`;
}

function DatumCard({ datum, side }: { datum: A1Datum; side: 'group' | 'dual' }) {
  const even = (v: readonly number[]) => v.every((x) => x % 2 === 0);
  return (
    <div className={cn('space-y-3 rounded-lg border p-3', side === 'group' ? 'border-sky-500/40' : 'border-amber-500/40')}>
      <div className="flex items-baseline justify-between gap-2">
        <span className={cn('font-mono text-lg font-bold', side === 'group' ? 'text-sky-400' : 'text-amber-400')}>{datum.name}</span>
        <span className="text-[11px] text-muted-foreground">{side === 'group' ? 'the group G' : 'its dual Ĝ'}</span>
      </div>
      <LatticePicture
        vector={datum.root}
        colour={INK.automorphic}
        caption={`Characters: the root is ${vectorText(datum.root)}${even(datum.root) ? ', twice a lattice point' : ', not divisible by 2'}`}
      />
      <LatticePicture
        vector={datum.coroot}
        colour={INK.galois}
        caption={`Cocharacters: the coroot is ${vectorText(datum.coroot)}${even(datum.coroot) ? ', twice a lattice point' : ', not divisible by 2'}`}
      />
    </div>
  );
}

export function RootsAndCoroots() {
  const [id, setId] = useState<RootSystemId>('B2');
  const [dualised, setDualised] = useState(false);
  const [t, setT] = useState(0);
  const [vector, setVector] = useState<Vec2>([0.52, 0.2]);
  const [flip, setFlip] = useState<{ alpha: Vec2; s: number } | null>(null);
  const [datumIndex, setDatumIndex] = useState(0);
  const dragging = useRef(false);

  const system = useMemo(() => rootSystem(id), [id]);
  const dual = useMemo(() => dualRootSystem(system), [system]);
  const turn = useMemo(() => similarityToDual(system), [system]);
  const order = useMemo(() => weylGroup(system).length, [system]);
  const orbit = useMemo(() => weylOrbit(system, vector), [system, vector]);
  const maxRoot = useMemo(() => Math.max(...system.roots.map(norm)), [system]);
  const maxCoroot = useMemo(() => Math.max(...dual.roots.map(norm)), [dual]);

  const target = dualised ? 1 : 0;
  useAnimationLoop((dt) => {
    if (t !== target) {
      const next = t + Math.sign(target - t) * (dt / DUALISE_SECONDS);
      setT(target === 1 ? Math.min(1, next) : Math.max(0, next));
    }
    if (flip) {
      const s = flip.s + dt / REFLECT_SECONDS;
      if (s >= 1) {
        setVector(reflect(vector, flip.alpha));
        setFlip(null);
      } else {
        setFlip({ alpha: flip.alpha, s });
      }
    }
  }, t !== target || flip !== null);

  const e = ease(t);
  /** Where each root is drawn, in units where the longest arrow has length 1. */
  const drawn = useMemo(() => {
    const scale = 1 / (maxRoot + (maxCoroot - maxRoot) * e);
    const s = flip ? ease(flip.s) : 0;
    return system.roots.map((root) => {
      let v = lerp(root, coroot(root), e);
      if (flip) v = lerp(v, reflect(v, flip.alpha), s);
      return [v[0] * scale, v[1] * scale] as Vec2;
    });
  }, [system, maxRoot, maxCoroot, e, flip]);

  const shown = t < 0.5 ? system : dual;
  const colour = mixColour(INK.automorphic, INK.galois, e);
  const colourShort = mixColour('#bae6fd', '#fde68a', e);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const g = geometry(width, height);
      const px = (v: Vec2): [number, number] => [g.cx + v[0] * g.radius, g.cy - v[1] * g.radius];
      const far = Math.hypot(width, height);

      // the fundamental chamber: everything on the positive side of both simple mirrors
      const [a1, a2] = system.simple;
      const perp = (v: Vec2): Vec2 => [-v[1], v[0]];
      let w1 = perp(a2);
      if (dot(w1, a1) < 0) w1 = [-w1[0], -w1[1]];
      let w2 = perp(a1);
      if (dot(w2, a2) < 0) w2 = [-w2[0], -w2[1]];
      const ray = (v: Vec2): [number, number] => [g.cx + (v[0] / norm(v)) * far, g.cy - (v[1] / norm(v)) * far];
      ctx.fillStyle = 'rgba(167, 139, 250, 0.13)';
      ctx.beginPath();
      ctx.moveTo(g.cx, g.cy);
      ctx.lineTo(...ray(w1));
      ctx.lineTo(...ray(w2));
      ctx.closePath();
      ctx.fill();

      // the mirrors: one line perpendicular to each pair of roots ±α
      for (const root of positiveRoots(system)) {
        const d = perp(root);
        const active = flip !== null && Math.abs(dot(d, flip.alpha)) < 1e-7;
        ctx.strokeStyle = active ? INK.accent : INK.axis;
        ctx.lineWidth = active ? 2.5 : 1;
        ctx.setLineDash(active ? [] : [5, 5]);
        ctx.beginPath();
        ctx.moveTo(...ray(d));
        ctx.lineTo(...ray([-d[0], -d[1]]));
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // the test vector and its Weyl orbit
      const s = flip ? ease(flip.s) : 0;
      for (const point of orbit) {
        const moved = flip ? lerp(point, reflect(point, flip.alpha), s) : point;
        const [x, y] = px(moved);
        disc(ctx, x, y, 4.5, INK.accentSoft);
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, 4.5, 0, 2 * Math.PI);
        ctx.stroke();
      }
      const handle = px(flip ? lerp(vector, reflect(vector, flip.alpha), s) : vector);
      disc(ctx, handle[0], handle[1], 6, INK.accent);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(handle[0], handle[1], 11, 0, 2 * Math.PI);
      ctx.stroke();

      // the roots, on their way to the coroots
      system.roots.forEach((root, i) => {
        const long = isLongRoot(shown, t < 0.5 ? root : coroot(root));
        const [x, y] = px(drawn[i]);
        arrow(ctx, g.cx, g.cy, x, y, long ? colour : colourShort, long ? 3.2 : 1.8);
      });
      system.simple.forEach((root, i) => {
        const index = system.roots.findIndex((r) => norm([r[0] - root[0], r[1] - root[1]]) < 1e-7);
        const v = drawn[index];
        const [x, y] = px(v);
        ctx.strokeStyle = INK.truth;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, 2 * Math.PI);
        ctx.stroke();
        const name = `α${i === 0 ? '₁' : '₂'}${t >= 0.5 ? 'ᵛ' : ''}`;
        label(ctx, name, x + (v[0] / norm(v)) * 20, y - (v[1] / norm(v)) * 18, INK.truth, 'center');
      });
      disc(ctx, g.cx, g.cy, 3, INK.truth);

      label(ctx, t < 0.5 ? `roots of ${ROOT_SYSTEM_NAMES[system.type]}` : `coroots: the roots of ${ROOT_SYSTEM_NAMES[dual.type]}`, 12, 16, colour);
      label(ctx, 'thick: long   thin: short', width - 12, 16, INK.dim, 'right');
      label(ctx, 'tap an arrow to reflect in its mirror · drag the violet point', width / 2, height - 12, INK.dim, 'center');
    },
    [system, dual, shown, drawn, orbit, vector, flip, t, colour, colourShort],
  );

  const toVector = (e2: React.PointerEvent<HTMLCanvasElement>): Vec2 => {
    const [x, y] = pointerPos(e2);
    const g = geometry(e2.currentTarget.clientWidth, HEIGHT);
    const v: Vec2 = [(x - g.cx) / g.radius, (g.cy - y) / g.radius];
    const length = norm(v);
    return length > 1.15 ? [(v[0] / length) * 1.15, (v[1] / length) * 1.15] : v;
  };

  const onPointerDown = (e2: React.PointerEvent<HTMLCanvasElement>) => {
    if (flip) return;
    const [x, y] = pointerPos(e2);
    const g = geometry(e2.currentTarget.clientWidth, HEIGHT);
    const handle: [number, number] = [g.cx + vector[0] * g.radius, g.cy - vector[1] * g.radius];
    if (Math.hypot(x - handle[0], y - handle[1]) > HIT_RADIUS) {
      let best = -1;
      let bestDistance = HIT_RADIUS;
      drawn.forEach((v, i) => {
        const d = Math.hypot(x - (g.cx + v[0] * g.radius), y - (g.cy - v[1] * g.radius));
        if (d < bestDistance) {
          bestDistance = d;
          best = i;
        }
      });
      if (best >= 0) {
        setFlip({ alpha: system.roots[best], s: 0 });
        return;
      }
    }
    dragging.current = true;
    e2.currentTarget.setPointerCapture(e2.pointerId);
    setVector(toVector(e2));
  };

  const choose = (next: RootSystemId) => {
    setId(next);
    setDualised(false);
    setT(0);
    setFlip(null);
  };

  const cartan = cartanMatrix(system);
  const cartanDual = cartanMatrix(dual);
  const diagram = dynkin(system);
  const diagramDual = dynkin(dual);
  const datum = A1_DATA[datumIndex];
  const datumDual = dualA1Datum(datum);
  const sameType = dual.type === system.type;

  return (
    <DemoFrame>
      {/* Panel 1 */}
      <div className="grid lg:grid-cols-[minmax(0,1fr)_250px]">
        <canvas
          ref={canvasRef}
          className="block w-full cursor-pointer touch-none"
          style={{ height: HEIGHT }}
          aria-label={`The root system ${ROOT_SYSTEM_NAMES[system.type]} drawn as arrows from the origin, with its reflection lines, one shaded Weyl chamber, and a draggable point with its orbit under the Weyl group`}
          onPointerDown={onPointerDown}
          onPointerMove={(e2) => {
            if (dragging.current && e2.buttons > 0) setVector(toVector(e2));
          }}
          onPointerUp={() => {
            dragging.current = false;
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
        />
        <div className="grid grid-cols-2 gap-3 border-t p-4 lg:grid-cols-1 lg:border-l lg:border-t-0">
          {[
            { title: 'G', name: ROOT_SYSTEM_NAMES[system.type], d: diagram, c: cartan, active: t < 0.5, tone: 'text-sky-400' },
            { title: 'Ĝ', name: ROOT_SYSTEM_NAMES[dual.type], d: diagramDual, c: cartanDual, active: t >= 0.5, tone: 'text-amber-400' },
          ].map((side) => (
            <div
              key={side.title}
              className={cn('space-y-2 rounded-lg border p-3 transition-opacity', side.active ? 'border-violet-400/60' : 'opacity-50')}
            >
              <div className="text-xs text-muted-foreground">
                {side.title === 'G' ? 'Roots' : 'Coroots'}: type <span className={cn('font-mono font-bold', side.tone)}>{side.name}</span>
              </div>
              <div className={side.tone}>
                <DynkinDiagram
                  bonds={side.d.bonds}
                  arrowTo={side.d.arrowTo}
                  title={`Dynkin diagram of ${side.name}: ${side.d.bonds} bonds${side.d.arrowTo === null ? '' : `, arrow towards node ${side.d.arrowTo + 1}`}`}
                />
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>Cartan matrix</span>
                <IntegerMatrix rows={side.c} className={side.tone} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Root system</span>
          <OptionGroup<RootSystemId>
            aria-label="Root system"
            value={id}
            onValueChange={choose}
            options={ROOT_SYSTEM_IDS.map((value) => ({ value, label: ROOT_SYSTEM_NAMES[value] }))}
          />
          <ActionButton primary onClick={() => setDualised(!dualised)}>
            {dualised ? 'Back to the roots' : 'Dualise'}
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={`${ROOT_SYSTEM_NAMES[system.type]} → ${ROOT_SYSTEM_NAMES[dual.type]}`} label="type of the roots → type of the coroots" tone={sameType ? 'emerald' : 'amber'} />
          <DemoStat value={system.roots.length} label="roots, and as many coroots" tone="cyan" />
          <DemoStat value={order} label="symmetries in the Weyl group, generated by the mirrors" tone="violet" />
          <DemoStat value={orbit.length} label="points in the orbit of the violet point" tone="violet" />
          <DemoStat value={`${fixed(turn.degrees, 0)}°, × ${fixed(turn.scale, 3)}`} label="turn and scale that carry roots onto coroots" tone="amber" />
        </div>
        <DemoCallout tone={sameType ? 'emerald' : 'amber'}>{STORY[id]}</DemoCallout>
        <DemoNote>
          Sky arrows are the roots α of a group G; pressing Dualise slides each one to its coroot α<sup>∨</sup> = 2α/(α, α), in
          amber, the roots of the dual group. The picture is rescaled to fit, so watch which arrows are thick. Dashed
          lines are the mirrors, the shaded wedge is one Weyl chamber, and the circled arrows are the two simple roots.
          The Dynkin diagram’s arrow points at the shorter simple root, and the Cartan matrix on the right is the
          transpose of the one on the left.
        </DemoNote>
      </DemoControls>

      {/* Panel 2 */}
      <div className="space-y-4 border-t p-4">
        <div className="text-sm font-medium">One root system, three groups: the lattice decides</div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Group G</span>
          <OptionGroup<number>
            aria-label="Group of type A₁"
            value={datumIndex}
            onValueChange={setDatumIndex}
            options={A1_DATA.map((d, value) => ({ value, label: d.name }))}
          />
          <ActionButton onClick={() => setDatumIndex(A1_DATA.findIndex((d) => d.name === datumDual.name))}>
            Swap G and Ĝ
          </ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <DatumCard datum={datum} side="group" />
          <DatumCard datum={datumDual} side="dual" />
        </div>
        <DemoCallout tone={datum.name === datumDual.name ? 'emerald' : 'amber'}>
          {datum.name === 'GL₂'
            ? 'For GL₂ the lattices are planes of whole-number points, and the root (1, −1) and the coroot (1, −1) are both indivisible. Swapping them changes nothing: GL₂ is its own dual.'
            : `In ${datum.name} the root is ${vectorText(datum.root)} and the coroot is ${vectorText(datum.coroot)}. They pair to 2 either way, but swapping the two lines gives a different group: the dual of ${datum.name} is ${datumDual.name}.`}
        </DemoCallout>
        <DemoNote>
          All three groups have the single pair of roots ±α of type A₁. A group is fixed by more than its roots: it
          needs the lattice of characters the roots sit in and the lattice of cocharacters the coroots sit in. The two
          lattices pair by multiplying and adding coordinates, and ⟨α, α<sup>∨</sup>⟩ is always 2. The dual group has
          the two lattices exchanged.
        </DemoNote>
      </div>

      {/* Panel 3 */}
      <div className="space-y-3 border-t p-4">
        <div className="text-sm font-medium">Dual pairs</div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">Group G</th>
                <th className="py-1 pr-3 font-normal">Type</th>
                <th className="py-1 pr-3 font-normal">Dual group Ĝ</th>
                <th className="py-1 pr-3 font-normal">Type</th>
                <th className="py-1 font-normal">Picture above</th>
              </tr>
            </thead>
            <tbody>
              {DUAL_PAIRS.map((pair) => {
                const active = pair.picture === id;
                return (
                  <tr key={pair.id} className={cn('border-t align-top', active && 'bg-violet-500/10')}>
                    <td className="py-2 pr-3 font-mono font-bold text-sky-400">
                      <MathText>{pair.group}</MathText>
                    </td>
                    <td className="py-2 pr-3 font-mono text-muted-foreground">
                      <MathText>{pair.type}</MathText>
                    </td>
                    <td className="py-2 pr-3 font-mono font-bold text-amber-400">
                      <MathText>{pair.dual}</MathText>
                    </td>
                    <td className="py-2 pr-3 font-mono text-muted-foreground">
                      <MathText>{pair.dualType}</MathText>
                    </td>
                    <td className="py-2">
                      {pair.picture && (
                        <button
                          type="button"
                          className="rounded-md border px-2 py-0.5 text-xs hover:bg-muted/50"
                          aria-pressed={active}
                          onClick={() => choose(pair.picture!)}
                        >
                          Show {ROOT_SYSTEM_NAMES[pair.picture]}
                          {pair.pictureCase ? ` (${pair.pictureCase})` : ''}
                        </button>
                      )}
                      <div className="mt-1 text-xs text-muted-foreground">{pair.note}</div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </DemoFrame>
  );
}
