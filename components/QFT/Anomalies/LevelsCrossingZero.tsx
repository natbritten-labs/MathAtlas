'use client';

import React, { useEffect, useState } from 'react';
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
import { ringCounts, ringFilled, ringLevel, type RingFermion, type RingLevel } from '@/lib/qft/topology';
import { INK, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { fixed, verticalMarker } from '../Vacuum/plot';
import { PanelHeading } from './PanelHeading';
import { SpectralFlowPanel } from './SpectralFlowPanel';

/**
 * The anomaly as a flow of energy levels. Massless fermions on a ring; a flux
 * threaded through the ring shifts every momentum, and after one flux quantum
 * one right-mover has left the filled sea and one left-mover has sunk into it.
 * With naive lattice fermions a second species at k = π flows the other way
 * and cancels it; a Wilson term lifts that species and the net flow returns.
 * Below it, the index theorem: the spectral flow of the Hermitian Wilson–Dirac
 * operator on a torus counts the topological charge of the gauge field.
 */

const SITES = [8, 12, 16, 24].map((value) => ({ value, label: `${value} sites` }));
const KINDS: { value: RingFermion; label: string }[] = [
  { value: 'wilson', label: 'Wilson fermions' },
  { value: 'naive', label: 'Naive fermions' },
];
const MAX_FLUX = 2;
const FLUX_PER_SECOND = 0.22;
const RIGHT = [251, 191, 36];
const LEFT = [56, 189, 248];

/** Amber for a right-mover, sky blue for a left-mover, blended for a state that is a mixture. */
function chiralColour(chirality: number, alpha = 1): string {
  const t = (Math.max(-1, Math.min(1, chirality)) + 1) / 2;
  const c = LEFT.map((l, i) => Math.round(l + (RIGHT[i] - l) * t));
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha})`;
}

function signed(n: number): string {
  return n === 0 ? '0' : n > 0 ? `+${n}` : `−${Math.abs(n)}`;
}

function wrapMomentum(k: number): number {
  const w = k - 2 * Math.PI * Math.round(k / (2 * Math.PI));
  return w;
}

export function LevelsCrossingZero() {
  const [N, setN] = useState(16);
  const [kind, setKind] = useState<RingFermion>('wilson');
  const [r, setR] = useState(1);
  const [flux, setFlux] = useState(0);
  const [playing, setPlaying] = useState(false);

  useAnimationLoop((dt) => setFlux((f) => Math.min(MAX_FLUX, f + FLUX_PER_SECOND * dt)), playing);
  useEffect(() => {
    if (playing && flux >= MAX_FLUX) setPlaying(false);
  }, [playing, flux]);

  const counts = ringCounts(N, flux, kind, r);
  const eMax = kind === 'naive' ? 1.2 : Math.max(1.2, 2.16 * r);
  const labels: { j: number; branch: 1 | -1 }[] = [];
  for (let j = -N / 2; j < N / 2; j++) {
    labels.push({ j, branch: 1 });
    labels.push({ j, branch: -1 });
  }

  const marker = (ctx: CanvasRenderingContext2D, x: number, y: number, level: RingLevel, filled: boolean) => {
    const colour = chiralColour(level.chirality);
    ctx.beginPath();
    ctx.arc(x, y, 3.6, 0, 2 * Math.PI);
    if (filled) {
      ctx.fillStyle = colour;
      ctx.fill();
    } else {
      ctx.fillStyle = INK.background;
      ctx.fill();
      ctx.strokeStyle = colour;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }
    // A particle above the sea, or a hole in it.
    if ((filled && level.energy > 0) || (!filled && level.energy < 0)) {
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, 2 * Math.PI);
      ctx.strokeStyle = filled ? INK.text : INK.vertex;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  };

  const dispersionRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-Math.PI * 1.04, Math.PI * 1.04], [-eMax, eMax], {
        left: 44,
        right: 12,
        top: 24,
        bottom: 38,
      });
      drawAxes(ctx, plot, [-Math.PI, -Math.PI / 2, 0, Math.PI / 2, Math.PI], [-2, -1, 0, 1, 2].filter((v) => Math.abs(v) < eMax), {
        xLabel: 'momentum k',
        yLabel: 'energy E',
        fmtX: (v) => (v === 0 ? '0' : Math.abs(Math.abs(v) - Math.PI) < 1e-9 ? (v < 0 ? '−π' : 'π') : v < 0 ? '−π/2' : 'π/2'),
        fmtY: (v) => fixed(v, 0),
      });
      // The filled sea.
      ctx.fillStyle = 'rgba(148, 163, 184, 0.07)';
      ctx.fillRect(plot.left, plot.y(0), plot.width, plot.top + plot.height - plot.y(0));
      drawCurve(ctx, plot, [[-4, 0], [4, 0]], INK.axis, 1);
      for (const branch of [1, -1] as const) {
        const pts: [number, number][] = [];
        for (let i = 0; i <= 240; i++) {
          const k = -Math.PI + (2 * Math.PI * i) / 240;
          // ringLevel takes the label j; feed it the momentum directly through a fractional label.
          pts.push([k, ringLevel(N, 0, kind, r, (k * N) / (2 * Math.PI) - 0.5, branch).energy]);
        }
        drawCurve(ctx, plot, pts, INK.muted, 1);
      }
      for (const { j, branch } of labels) {
        const level = ringLevel(N, flux, kind, r, j, branch);
        marker(ctx, plot.x(wrapMomentum(level.k)), plot.y(level.energy), level, ringFilled(N, kind, r, j, branch));
      }
      label(ctx, 'the lattice dispersion and its levels', plot.left + 2, plot.top - 12, INK.dim);
      label(ctx, 'k = 0', plot.x(0), plot.top + plot.height - 10, INK.dim, 'center');
      label(
        ctx,
        kind === 'naive' ? 'doubler: E = 0 again at k = π' : `doubler lifted to E = ±${fixed(2 * r, 1)}`,
        plot.left + plot.width - 4,
        plot.top + 10,
        kind === 'naive' ? INK.vertex : INK.uv,
        'right',
      );
    },
    [N, kind, r, flux, eMax],
  );

  const flowRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, MAX_FLUX], [-eMax, eMax], { left: 44, right: 12, top: 24, bottom: 38 });
      drawAxes(ctx, plot, [0, 0.5, 1, 1.5, 2], [-2, -1, 0, 1, 2].filter((v) => Math.abs(v) < eMax), {
        xLabel: 'flux through the ring Φ (flux quanta)',
        yLabel: 'energy E',
        fmtY: (v) => fixed(v, 0),
      });
      ctx.fillStyle = 'rgba(148, 163, 184, 0.07)';
      ctx.fillRect(plot.left, plot.y(0), plot.width, plot.top + plot.height - plot.y(0));
      for (const { j, branch } of labels) {
        const filled = ringFilled(N, kind, r, j, branch);
        const pts: [number, number][] = [];
        let chirality = 0;
        for (let i = 0; i <= 80; i++) {
          const level = ringLevel(N, (MAX_FLUX * i) / 80, kind, r, j, branch);
          pts.push([(MAX_FLUX * i) / 80, level.energy]);
          if (i === 40) chirality = level.chirality;
        }
        drawCurve(ctx, plot, pts, chiralColour(chirality, filled ? 0.95 : 0.4), filled ? 1.6 : 1, filled ? [] : [3, 3]);
      }
      drawCurve(ctx, plot, [[0, 0], [MAX_FLUX, 0]], INK.axis, 1);
      verticalMarker(ctx, plot, flux, INK.accent, []);
      for (const { j, branch } of labels) {
        const level = ringLevel(N, flux, kind, r, j, branch);
        if (Math.abs(level.energy) < eMax) {
          marker(ctx, plot.x(flux), plot.y(level.energy), level, ringFilled(N, kind, r, j, branch));
        }
      }
      label(ctx, 'solid: filled levels; dashed: empty', plot.left + 2, plot.top - 12, INK.dim);
    },
    [N, kind, r, flux, eMax],
  );

  const chiral = counts.right - counts.left;

  return (
    <div className="space-y-4">
      <DemoFrame>
        <PanelHeading step="1" title="The anomaly as a flow of levels">
          Press Thread the flux and follow the ringed levels through zero energy. Then switch to naive fermions and
          watch the doubler at k = π undo it.
        </PanelHeading>
        <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
          <canvas
            ref={dispersionRef}
            className="h-[300px] w-full sm:h-[360px]"
            role="img"
            aria-label={`Energy against momentum for ${kind} lattice fermions on a ring of ${N} sites, with the allowed levels marked as filled or empty at flux ${fixed(flux, 2)}.`}
          />
          <canvas
            ref={flowRef}
            className="h-[300px] w-full sm:h-[360px]"
            role="img"
            aria-label={`Every energy level against the flux through the ring. At flux ${fixed(flux, 2)} there are ${counts.right} net right-movers and ${counts.left} net left-movers.`}
          />
        </div>

        <DemoControls>
          <div className="flex flex-wrap items-center gap-2">
            <ActionButton
              primary
              onClick={() => {
                if (flux >= MAX_FLUX) setFlux(0);
                setPlaying((p) => !p);
              }}
            >
              {playing ? 'Pause' : 'Thread the flux'}
            </ActionButton>
            <ActionButton
              onClick={() => {
                setPlaying(false);
                setFlux(0);
              }}
            >
              Reset
            </ActionButton>
            <OptionGroup options={KINDS} value={kind} onValueChange={setKind} aria-label="Lattice fermion" />
            <OptionGroup options={SITES} value={N} onValueChange={setN} aria-label="Sites on the ring" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <LabeledSlider
              label="Flux through the ring Φ"
              value={flux}
              displayValue={`${fixed(flux, 2)} flux quanta`}
              min={0}
              max={MAX_FLUX}
              step={0.01}
              onValueChange={(v) => {
                setPlaying(false);
                setFlux(v);
              }}
            />
            <LabeledSlider
              label="Wilson parameter r (the doubler sits at energy 2r)"
              value={r}
              displayValue={kind === 'naive' ? 'naive: r = 0' : `r = ${fixed(r, 2)}`}
              min={0.1}
              max={1}
              step={0.05}
              disabled={kind === 'naive'}
              tone="fuchsia"
              onValueChange={setR}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={signed(counts.right)} label="N_R: right-movers, particles minus holes" tone="amber" />
            <DemoStat value={signed(counts.left)} label="N_L: left-movers, particles minus holes" tone="cyan" />
            <DemoStat value={signed(counts.right + counts.left)} label="N_R + N_L: electric charge, conserved" tone="emerald" />
            <DemoStat
              value={signed(chiral)}
              label={`N_R − N_L: chiral charge (${signed(counts.chiralNearZero)} near k = 0, ${signed(counts.chiralNearPi)} near k = π)`}
              tone={chiral === 0 ? 'emerald' : 'rose'}
            />
          </div>

          <DemoCallout tone={kind === 'naive' ? 'rose' : 'violet'}>
            {kind === 'wilson' ? (
              <>
                Every level slides one place per flux quantum, and after a whole quantum the spectrum is exactly what
                it was. But a filled right-mover has risen above zero energy and an empty left-mover has sunk below it:
                the charge is unchanged while the chiral charge, now {signed(chiral)}, changes by two per flux quantum.
                Nothing was created at a point: the levels came up from the bottom of the sea, which is why the
                short-distance cutoff cannot be ignored. The price of this lattice is visible in the left-hand plot:
                the Wilson term mixes right and left, so chirality is not a symmetry of the Hamiltonian at all.
              </>
            ) : (
              <>
                Naive lattice fermions keep chirality as an exact symmetry, and pay for it. The dispersion sin k
                returns to zero at k = π, where each component moves the opposite way: a second species, the doubler.
                Its levels cross zero in the opposite direction at the same moment, so the chiral charge gained near
                k = 0 ({signed(counts.chiralNearZero)}) is cancelled exactly by the doubler (
                {signed(counts.chiralNearPi)}). There is no anomaly because this lattice does not describe one fermion;
                it describes two with opposite chirality.
              </>
            )}
          </DemoCallout>

          <DemoNote>
            Natural units ħ = c = 1, lattice spacing 1, one space dimension; energies are those of the lattice
            Hamiltonian H = σ<sub>z</sub> sin k + r σ<sub>x</sub> (1 − cos k) with momenta k = 2π(j + ½ + Φ)/N on a ring
            of N sites (antiperiodic at Φ = 0, so no level starts at zero). Amber marks a right-mover (σ<sub>z</sub> =
            +1), sky blue a left-mover, and a blend a mixture of the two. Filled discs and solid lines are occupied
            levels, hollow ones empty: the state begins as the filled sea of negative-energy levels and each level
            keeps its occupation as the flux is turned slowly. A white ring marks a particle above the sea, a rose ring
            a hole in it. A changing flux is an electric field round the ring, so this is the two-dimensional anomaly:
            the chiral charge changes at a rate set by the field alone.
          </DemoNote>
        </DemoControls>
      </DemoFrame>

      <SpectralFlowPanel />
    </div>
  );
}
