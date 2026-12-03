'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { faceVectors, hodgeDecomposition, seededRandom } from '@/lib/hodge/dec';
import { RANK_TOLERANCE, flowDimensions, rankStep, type RankStep } from '@/lib/hodge/grid-flow';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { SurfaceView } from '../shared/SurfaceView';
import { INK, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { sci, tenTo, useSurface, type Surface } from './shared';

/**
 * Two routes to 2g. Analysis: feed 2g + 3 random flows through the decomposition, one per frame, and
 * count how many independent harmonic parts come out (Gram–Schmidt in the star1 inner product,
 * `rankStep`). Topology: count cells, 2 − (V − E + F). A stacked bar shows how the E dimensions of
 * flows split into gradients (V − 1), rotations (F − 1) and harmonic flows, with the first two found
 * as exact ranks by `flowDimensions`.
 */

const RESOLUTION = 12;

export function CountingTheHarmonicPart() {
  const [genus, setGenus] = useState(2);
  const surface = useSurface(genus, RESOLUTION);
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <LabeledSlider
          label="Number of holes g"
          value={genus}
          min={0}
          max={5}
          step={1}
          displayValue={genus === 0 ? '0 (a sphere)' : String(genus)}
          onValueChange={(v) => setGenus(Math.round(v))}
          tone="cyan"
        />
      </DemoControls>
      {surface ? (
        <CountPanel key={genus} surface={surface} />
      ) : (
        <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">Computing the surface…</div>
      )}
    </DemoFrame>
  );
}

function CountPanel({ surface }: { surface: Surface }) {
  const { mesh, stars, genus } = surface;
  const dims = useMemo(() => flowDimensions(mesh), [mesh]);
  const count = 2 * genus + 3;
  const [seed, setSeed] = useState(1);
  const [steps, setSteps] = useState<RankStep[]>([]);
  const [first, setFirst] = useState<Float64Array | null>(null);
  const basis = useRef<Float64Array[]>([]);

  // One decomposition per timer tick, so the bars appear one by one and the page stays responsive.
  useEffect(() => {
    basis.current = [];
    setSteps([]);
    setFirst(null);
    const random = seededRandom(1000 * genus + seed);
    let done = 0;
    let id = 0;
    const tick = () => {
      const w = new Float64Array(mesh.edgeCount);
      for (let e = 0; e < w.length; e++) w[e] = 2 * random() - 1;
      const step = rankStep(stars, basis.current, w, hodgeDecomposition(mesh, stars, w).harmonic);
      done++;
      setSteps((old) => [...old, step]);
      if (basis.current.length === 1 && step.kept) setFirst(basis.current[0]);
      if (done < count) id = window.setTimeout(tick, 120);
    };
    id = window.setTimeout(tick, 60);
    return () => window.clearTimeout(id);
  }, [mesh, stars, genus, seed, count]);

  const rank = steps.filter((s) => s.kept).length;
  const finished = steps.length === count;
  const vectors = useMemo(() => (first ? faceVectors(mesh, first) : null), [mesh, first]);

  return (
    <>
      <div className="grid gap-3 p-3 md:grid-cols-2">
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Route 1, solving: the harmonic part of each random flow, after removing the directions already found</p>
          <ResidualChart steps={steps} count={count} />
        </div>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">
            {genus === 0 ? 'The sphere: no harmonic flows to draw' : 'The first harmonic flow found'}
          </p>
          <SurfaceView
            mesh={mesh}
            vectors={vectors}
            vectorColour={INK.harmonic}
            height={260}
            maxArrows={500}
            ariaLabel={genus === 0 ? 'A sphere, which has no harmonic flows.' : `A surface with ${genus} holes carrying the first harmonic flow found, drawn as emerald arrows. Drag to turn it.`}
          />
        </div>
      </div>
      <DemoControls>
        <div className="px-0">
          <p className="mb-1 text-xs text-muted-foreground">
            Route 2, counting: the {dims.E.toLocaleString('en-GB')} dimensions of flows on this mesh
          </p>
          <DimensionBar dims={dims} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={finished ? String(rank) : `${rank} so far`} label={`independent harmonic parts among ${count} random flows`} tone="emerald" />
          <DemoStat value={`2 − (${dims.V} − ${dims.E} + ${dims.F}) = ${dims.twoG}`} label="from Euler’s formula, 2 − (V − E + F)" tone="cyan" />
          <DemoStat value={`${dims.gradients} = V − 1`} label="gradients: the rank of d on functions" tone="blue" />
          <DemoStat value={dims.rotations === null ? '—' : `${dims.rotations} = F − 1`} label="rotations: the rank of d on flows" tone="rose" />
        </div>
        <DemoCallout>
          {!finished ? (
            <>Splitting random flow {steps.length + 1} of {count}…</>
          ) : rank === dims.twoG ? (
            <>
              Two routes, one answer: solving equations finds {rank} independent harmonic flows, and counting cells gives 2 − χ ={' '}
              {dims.twoG}, which is 2g for g = {genus}. The last {count - rank} random flows added nothing new: their harmonic parts were
              already combinations of the first {rank}{genus === 0 ? ' (here, zero)' : ''}.
            </>
          ) : (
            <>The count found {rank}, not {dims.twoG}: the tolerance has misjudged a rounding-level remainder. Run it again.</>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed((s) => s + 1)} disabled={!finished}>
            Count again with new random flows
          </ActionButton>
        </div>
        <Legend>
          <Key colour={INK.harmonic}>a new harmonic direction (kept)</Key>
          <Key colour={INK.muted}>nothing new: rounding only (dropped)</Key>
          <Key colour={INK.exact}>gradients</Key>
          <Key colour={INK.coexact}>rotations</Key>
        </Legend>
        <DemoNote>
          Each bar is the size of what is left of a random flow’s harmonic part after removing the directions already found, as a
          share of the flow, on a log scale; a bar above the dashed line at {sci(RANK_TOLERANCE, 0)} counts as a new direction. The
          rounding floor sits near 10⁻¹². The counts of gradients and rotations are exact ranks, found by counting connected pieces.
        </DemoNote>
      </DemoControls>
    </>
  );
}

const LOG_MIN = -16;
const LOG_MAX = 0;

function ResidualChart({ steps, count }: { steps: RankStep[]; count: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 44;
      const right = width - 10;
      const top = 14;
      const bottom = height - 26;
      const y = (v: number) => {
        const l = v > 0 ? Math.max(LOG_MIN, Math.min(LOG_MAX, Math.log10(v))) : LOG_MIN;
        return bottom - ((l - LOG_MIN) / (LOG_MAX - LOG_MIN)) * (bottom - top);
      };
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (let e = LOG_MIN; e <= LOG_MAX; e += 4) {
        const yy = y(10 ** e);
        ctx.beginPath();
        ctx.moveTo(left, yy);
        ctx.lineTo(right, yy);
        ctx.stroke();
        label(ctx, e === 0 ? '1' : tenTo(e), left - 6, yy, INK.muted, 'right');
      }
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = INK.accent;
      const yt = y(RANK_TOLERANCE);
      ctx.beginPath();
      ctx.moveTo(left, yt);
      ctx.lineTo(right, yt);
      ctx.stroke();
      ctx.restore();
      const slot = (right - left) / Math.max(1, count);
      const barWidth = Math.max(4, Math.min(28, slot * 0.6));
      for (let k = 0; k < count; k++) {
        const cx = left + (k + 0.5) * slot;
        const s = steps[k];
        if (!s) {
          ctx.strokeStyle = INK.grid;
          ctx.strokeRect(cx - barWidth / 2, top, barWidth, bottom - top);
          continue;
        }
        const yy = y(s.residual);
        ctx.fillStyle = s.kept ? INK.harmonic : INK.muted;
        ctx.fillRect(cx - barWidth / 2, yy, barWidth, bottom - yy);
        if (slot > 18) label(ctx, String(k + 1), cx, bottom + 13, INK.muted, 'center');
      }
    },
    [steps, count],
  );
  return <canvas ref={ref} className="h-[260px] w-full" aria-label="Bars on a log scale, one per random flow: the size of each new harmonic part. Bars above the dashed line are new directions." />;
}

function DimensionBar({ dims }: { dims: ReturnType<typeof flowDimensions> }) {
  const gradients = dims.gradients;
  const rotations = dims.rotations ?? dims.F - 1;
  const harmonic = dims.E - gradients - rotations;
  const total = Math.max(1, dims.E);
  // The harmonic slice is a few out of thousands; give it a visible minimum width.
  const minHarmonic = harmonic > 0 ? 3 : 0;
  const pct = (x: number) => (100 * x) / total;
  const hp = Math.max(pct(harmonic), minHarmonic);
  const scaleRest = (100 - hp) / Math.max(1e-9, pct(gradients) + pct(rotations));
  return (
    <div>
      <div className="flex h-7 w-full overflow-hidden rounded text-[11px] font-medium text-slate-950">
        <div className="flex items-center justify-center" style={{ width: `${pct(gradients) * scaleRest}%`, background: INK.exact }}>
          {gradients.toLocaleString('en-GB')}
        </div>
        <div className="flex items-center justify-center" style={{ width: `${pct(rotations) * scaleRest}%`, background: INK.coexact }}>
          {rotations.toLocaleString('en-GB')}
        </div>
        {harmonic > 0 && (
          <div className="flex items-center justify-center" style={{ width: `${hp}%`, background: INK.harmonic }} title={`${harmonic} harmonic`}>
            {hp > 2.5 ? harmonic : ''}
          </div>
        )}
      </div>
      <p className="mt-1 font-mono text-xs tabular-nums text-muted-foreground">
        {gradients.toLocaleString('en-GB')} gradients + {rotations.toLocaleString('en-GB')} rotations + {harmonic} harmonic ={' '}
        {dims.E.toLocaleString('en-GB')} = E {harmonic > 0 ? '(the emerald slice is drawn wider than its share)' : ''}
      </p>
    </div>
  );
}
