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
import { makeRng } from '@/lib/qft/numerics';
import { pathAction, stationaryPath } from '@/lib/qft/path-integral';
import { INK, disc, drawAxes, label, makePlot, phaseColour, pointerPos, useCanvas } from '../shared/canvas';
import { fixed } from '../Vacuum/plot';
import { RandomPaths } from './RandomPaths';
import { SlicedSum } from './SlicedSum';
import {
  END,
  POTENTIALS,
  POTENTIAL_OPTIONS,
  PanelHeading,
  SEGMENTS,
  START,
  TOTAL_TIME,
  arrow,
  type PotentialKind,
} from './shared';

/**
 * A space–time diagram with fixed ends. The reader drags the nodes of one
 * path and reads its action and its arrow e^(iS/ħ). Beside it, a family of
 * paths bent away from the classical one has its arrows laid head to tail:
 * they curl into a spiral whose chord comes from the paths near stationary
 * action. Two further panels sample random paths by brute force and then do
 * the sliced sum exactly.
 */

const X_RANGE = 3.4;
const MAX_BEND = 2.2;
const ARROWS = 441;
const DT = TOTAL_TIME / SEGMENTS;
const MARGIN = { left: 44, right: 14, top: 22, bottom: 40 };
const TWO_PI = 2 * Math.PI;

/** The family: the classical path plus s times one arch of a sine. */
function bentPath(classical: readonly number[], s: number): number[] {
  return classical.map((x, j) => x + s * Math.sin((Math.PI * j) / SEGMENTS));
}

function wiggled(classical: readonly number[], seed: number): number[] {
  const rng = makeRng(seed);
  const a = 0.9 * rng.gaussian();
  const b = 0.6 * rng.gaussian();
  const c = 0.35 * rng.gaussian();
  return classical.map((x, j) => {
    const u = (Math.PI * j) / SEGMENTS;
    return x + a * Math.sin(u) + b * Math.sin(2 * u) + c * Math.sin(3 * u);
  });
}

export function EveryPathAtOnce() {
  const [kind, setKind] = useState<PotentialKind>('harmonic');
  const [logHbar, setLogHbar] = useState(-0.3);
  const [bend, setBend] = useState(0.6);
  const [nodes, setNodes] = useState<number[] | null>(null);
  const [wiggleSeed, setWiggleSeed] = useState(5);
  const dragging = useRef(false);

  const hbar = 10 ** logHbar;
  const potential = POTENTIALS[kind];
  const classical = useMemo(
    () => stationaryPath(START, END, TOTAL_TIME, SEGMENTS, potential.dV, () => potential.curvature),
    [potential],
  );
  const path = useMemo(
    () => nodes ?? classical.map((x, j) => x + 0.7 * Math.sin((2 * Math.PI * j) / SEGMENTS)),
    [nodes, classical],
  );

  const classicalAction = useMemo(() => pathAction(classical, DT, potential.V), [classical, potential]);
  const action = pathAction(path, DT, potential.V);
  const turns = (action - classicalAction) / (TWO_PI * hbar);

  // The family of bent paths, its actions, and the arrows laid head to tail.
  const family = useMemo(() => {
    const step = (2 * MAX_BEND) / (ARROWS - 1);
    const s: number[] = [];
    const excess: number[] = [];
    for (let k = 0; k < ARROWS; k++) {
      s.push(-MAX_BEND + k * step);
      excess.push(pathAction(bentPath(classical, s[k]), DT, potential.V) - classicalAction);
    }
    // δS = ½ c s² exactly for these potentials; read c from the member with s = 1.
    const curvature = 2 * (pathAction(bentPath(classical, 1), DT, potential.V) - classicalAction);
    return { s, excess, step, curvature };
  }, [classical, classicalAction, potential]);

  const spiral = useMemo(() => {
    const xs = [0];
    const ys = [0];
    let bundleRe = 0;
    let bundleIm = 0;
    for (let k = 0; k < ARROWS; k++) {
      const theta = family.excess[k] / hbar;
      const dx = Math.cos(theta) * family.step;
      const dy = Math.sin(theta) * family.step;
      xs.push(xs[k] + dx);
      ys.push(ys[k] + dy);
      if (Math.abs(theta) <= Math.PI) {
        bundleRe += dx;
        bundleIm += dy;
      }
    }
    const sumRe = xs[ARROWS];
    const sumIm = ys[ARROWS];
    const norm2 = sumRe * sumRe + sumIm * sumIm;
    return {
      xs,
      ys,
      modulus: Math.sqrt(norm2),
      bundleShare: norm2 > 0 ? (bundleRe * sumRe + bundleIm * sumIm) / norm2 : NaN,
    };
  }, [family, hbar]);

  // The bend at which an arrow is half a turn off, ½S″s² = πħ. The Fresnel
  // integral ∫ e^(iS″s²/2ħ) ds has exactly this modulus, √(2πħ/S″).
  const bundleWidth = Math.sqrt((TWO_PI * hbar) / family.curvature);
  const bendIndex = Math.round((bend + MAX_BEND) / family.step);
  const bendTheta = family.excess[bendIndex] / hbar;

  const diagramRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-X_RANGE, X_RANGE], [0, TOTAL_TIME], MARGIN);
      drawAxes(ctx, plot, [-3, -2, -1, 0, 1, 2, 3], [0, 0.5, 1, 1.5, 2], {
        xLabel: 'position x',
        yLabel: 'time t',
        fmtX: (v) => (v < 0 ? `−${-v}` : String(v)),
      });
      const trace = (xs: readonly number[], colour: string, lineWidth: number, alpha = 1, dash: number[] = []) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(plot.left, plot.top, plot.width, plot.height);
        ctx.clip();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = colour;
        ctx.lineWidth = lineWidth;
        ctx.lineJoin = 'round';
        ctx.setLineDash(dash);
        ctx.beginPath();
        xs.forEach((x, j) => {
          if (j === 0) ctx.moveTo(plot.x(x), plot.y(j * DT));
          else ctx.lineTo(plot.x(x), plot.y(j * DT));
        });
        ctx.stroke();
        ctx.restore();
      };
      // The fan: every tenth member of the family, coloured by its arrow's direction.
      for (let k = 0; k < ARROWS; k += 10) {
        const theta = family.excess[k] / hbar;
        const inBundle = Math.abs(theta) <= Math.PI;
        trace(bentPath(classical, family.s[k]), phaseColour(theta), inBundle ? 1.6 : 1, inBundle ? 0.85 : 0.3);
      }
      trace(bentPath(classical, bend), INK.text, 1.5, 0.9, [5, 4]);
      trace(classical, INK.exact, 2.5);
      trace(path, INK.particle, 2.5);
      for (let j = 1; j < SEGMENTS; j++) {
        disc(ctx, plot.x(Math.max(-X_RANGE, Math.min(X_RANGE, path[j]))), plot.y(j * DT), 5, INK.particle);
      }
      disc(ctx, plot.x(START), plot.y(0), 6, INK.text);
      disc(ctx, plot.x(END), plot.y(TOTAL_TIME), 6, INK.text);
      label(ctx, 'A', plot.x(START) - 14, plot.y(0) - 10, INK.text, 'center');
      label(ctx, 'B', plot.x(END) + 14, plot.y(TOTAL_TIME) + 11, INK.text, 'center');
      label(ctx, 'classical path', plot.left + 6, plot.top + 10, INK.exact);
      label(ctx, 'your path: drag its nodes', plot.left + 6, plot.top + 26, INK.particle);
      label(ctx, 'dashed: family member s', plot.left + 6, plot.top + 42, INK.dim);
    },
    [classical, path, family, hbar, bend],
  );

  const dragNode = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const box = e.currentTarget.getBoundingClientRect();
    const plot = makePlot(box.width, box.height, [-X_RANGE, X_RANGE], [0, TOTAL_TIME], MARGIN);
    const t = ((plot.top + plot.height - py) / plot.height) * TOTAL_TIME;
    const j = Math.max(1, Math.min(SEGMENTS - 1, Math.round(t / DT)));
    const x = Math.max(-X_RANGE + 0.1, Math.min(X_RANGE - 0.1, plot.xInv(px)));
    setNodes(path.map((old, i) => (i === j ? x : old)));
  };

  const spiralRef = useCanvas(
    (ctx, width, height) => {
      // The dial for the reader's own path sits in a column on the right.
      const dialWidth = 104;
      const areaWidth = width - dialWidth;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (let k = 0; k <= ARROWS; k++) {
        minX = Math.min(minX, spiral.xs[k]);
        maxX = Math.max(maxX, spiral.xs[k]);
        minY = Math.min(minY, spiral.ys[k]);
        maxY = Math.max(maxY, spiral.ys[k]);
      }
      const pad = 34;
      const scale = Math.min((areaWidth - 2 * pad) / Math.max(1e-9, maxX - minX), (height - 2 * pad - 14) / Math.max(1e-9, maxY - minY));
      const ox = areaWidth / 2 - (scale * (minX + maxX)) / 2;
      const oy = (height + 14) / 2 + (scale * (minY + maxY)) / 2;
      const px = (x: number) => ox + scale * x;
      const py = (y: number) => oy - scale * y;

      ctx.lineCap = 'round';
      for (let k = 0; k < ARROWS; k++) {
        const theta = family.excess[k] / hbar;
        const inBundle = Math.abs(theta) <= Math.PI;
        ctx.strokeStyle = phaseColour(theta);
        ctx.globalAlpha = inBundle ? 1 : 0.6;
        ctx.lineWidth = inBundle ? 3 : 1.3;
        ctx.beginPath();
        ctx.moveTo(px(spiral.xs[k]), py(spiral.ys[k]));
        ctx.lineTo(px(spiral.xs[k + 1]), py(spiral.ys[k + 1]));
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      arrow(ctx, px(0), py(0), px(spiral.xs[ARROWS]), py(spiral.ys[ARROWS]), INK.text, 2);
      disc(ctx, px(0), py(0), 3, INK.dim);
      // The arrow of the highlighted family member.
      const mx = px((spiral.xs[bendIndex] + spiral.xs[bendIndex + 1]) / 2);
      const my = py((spiral.ys[bendIndex] + spiral.ys[bendIndex + 1]) / 2);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(mx, my, 8, 0, TWO_PI);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, `s = ${fixed(bend, 2)}`, mx + 12, my - 10, INK.dim);
      label(ctx, 'arrows of the family, head to tail', 8, 12, INK.text);
      label(ctx, 'white: their sum · thick: within half a turn of classical', 8, 28, INK.dim);

      // Dial.
      const cx = width - dialWidth / 2 - 4;
      const cy = 78;
      const r = 36;
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TWO_PI);
      ctx.stroke();
      const hand = (angle: number, colour: string, w: number) =>
        arrow(ctx, cx, cy, cx + r * Math.cos(angle), cy - r * Math.sin(angle), colour, w);
      hand(classicalAction / hbar, INK.exact, 1.5);
      hand(action / hbar, INK.particle, 2.5);
      label(ctx, 'your arrow', cx, cy + r + 14, INK.particle, 'center');
      label(ctx, 'e^(iS/ħ)', cx, cy + r + 30, INK.dim, 'center');
      label(ctx, 'classical', cx, cy + r + 46, INK.exact, 'center');
    },
    [spiral, family, hbar, bend, bendIndex, action, classicalAction],
  );

  const choose = (next: PotentialKind) => {
    setKind(next);
    setNodes(null);
  };

  return (
    <DemoFrame>
      <PanelHeading step="1" title="One path, one arrow; a family of paths, a spiral">
        Every path from A to B contributes an arrow of the same length. Its direction is the path’s action S divided by
        ħ. Drag the amber nodes and watch your arrow spin.
      </PanelHeading>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={diagramRef}
          className="h-[400px] w-full cursor-ew-resize touch-none"
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            dragNode(e);
          }}
          onPointerMove={(e) => {
            if (dragging.current) dragNode(e);
          }}
          onPointerUp={() => {
            dragging.current = false;
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
          role="img"
          aria-label={`Space–time diagram of paths from A at x = −1, t = 0 to B at x = 1, t = 2 in the potential ${potential.formula}. Your path has action ${fixed(action, 3)}; the classical path has action ${fixed(classicalAction, 3)}.`}
        />
        <canvas
          ref={spiralRef}
          className="h-[400px] w-full"
          role="img"
          aria-label={`The arrows of ${ARROWS} paths laid head to tail curl into a spiral. Their sum has length ${fixed(spiral.modulus, 3)}; paths within half a turn of the classical one supply ${fixed(100 * spiral.bundleShare, 0)} per cent of it.`}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={POTENTIAL_OPTIONS} value={kind} onValueChange={choose} aria-label="Potential" />
          <ActionButton onClick={() => setNodes([...classical])}>Put my path on the classical one</ActionButton>
          <ActionButton onClick={() => setNodes(bentPath(classical, bend))}>Bend it like member s</ActionButton>
          <ActionButton
            onClick={() => {
              setNodes(wiggled(classical, wiggleSeed));
              setWiggleSeed((s) => s + 1);
            }}
          >
            Wiggle it
          </ActionButton>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Planck’s constant ħ (small: only near-classical paths survive)"
            value={logHbar}
            displayValue={`ħ = ${hbar.toFixed(2)}`}
            min={-1}
            max={0.5}
            step={0.05}
            onValueChange={setLogHbar}
          />
          <LabeledSlider
            label="Bend s of the highlighted family member"
            value={bend}
            displayValue={`s = ${fixed(bend, 2)}, arrow turned ${fixed(bendTheta / TWO_PI, 2)} turns`}
            min={-MAX_BEND}
            max={MAX_BEND}
            step={0.02}
            onValueChange={setBend}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <DemoStat value={fixed(action, 3)} label="action S of your path" tone="amber" />
          <DemoStat value={fixed(classicalAction, 3)} label="action of the classical path" tone="emerald" />
          <DemoStat value={fixed(turns, 2)} label="turns of your arrow away from the classical one" tone="amber" />
          <DemoStat value={fixed(spiral.modulus, 3)} label="length of the sum of the family’s arrows" />
          <DemoStat
            value={fixed(bundleWidth, 3)}
            label="stationary-phase value √(2πħ/S″), also the bend that turns an arrow half a turn"
            tone="emerald"
          />
        </div>

        <DemoCallout tone="violet">
          The family’s action is S<sub>cl</sub> + ½S″s<sup>2</sup> with S″ = {fixed(family.curvature, 2)}: it does not
          change to first order at s = 0, so arrows near the classical path point the same way and add up, while
          further out each arrow is turned against its neighbour and the spiral winds up on itself. At ħ ={' '}
          {hbar.toFixed(2)} the members with |s| below {fixed(bundleWidth, 2)} supply{' '}
          {fixed(100 * spiral.bundleShare, 0)}% of the sum, and the sum is as long as that bundle is wide. Lower ħ and
          the bundle tightens onto the classical path; raise it and paths far from classical count.
        </DemoCallout>
      </DemoControls>

      <PanelHeading step="2" title="Why not just sample paths at random?">
        Throw random paths around the classical one and average their arrows. The arrows point every way, the running
        sum wanders like a drunkard’s walk, and the small true average stays buried under the noise.
      </PanelHeading>
      <RandomPaths kind={kind} hbar={hbar} />

      <PanelHeading step="3" title="The sum, done properly">
        Cut the time into slices and integrate over the position at every slice, one slice after another, on a fine
        grid. The lime points are that computation; the emerald curve is the textbook formula.
      </PanelHeading>
      <SlicedSum kind={kind} />

      <DemoControls>
        <DemoNote>
          Natural units ħ = 1 and unit mass, except where the ħ slider changes it; the particle goes from A = (x = −1,
          t = 0) to B = (x = 1, t = 2). Paths are polygons through {SEGMENTS - 1} movable nodes, with action S = Σ
          [½(Δx)<sup>2</sup>/Δt − Δt V]. Amber is your path, emerald the classical path and every closed-form result,
          lime everything sampled or summed numerically; the hue of a path or arrow is the direction of its arrow. The
          family shown is one direction in the space of paths (the classical path plus s times an arch); the full path
          integral sums over all of them, which is what panel 3 does.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
