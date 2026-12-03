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
import {
  HBAR_C_MEV_FM,
  forceRangeFm,
  interactionEnergy,
  pairEnergy,
  periodicDistance,
  solveStatic,
  sourceDensity,
  staticGreen,
  yukawa2D,
  yukawa3D,
  type Exchange,
  type StaticSource,
} from '@/lib/qft/propagators';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { fixed, niceTicks, paintField, sig, verticalMarker } from '../Vacuum/plot';
import { MARGIN, contourSegments } from './shared';

/**
 * Static sources on a two-dimensional lattice. The field they make is found
 * by solving (−∇² + m²) φ = J with a Fourier transform; with two sources the
 * energy of the pair, computed from the fields, is plotted against their
 * separation on top of the exact lattice propagator.
 */

const N = 64;
const HALF = N / 2;
const MAX_SOURCES = 8;
const GRAB_RADIUS = 2.6;

const LIKE_PAIR: StaticSource[] = [
  { x: 29, y: 32, charge: 1 },
  { x: 35, y: 32, charge: 1 },
];

interface TrailPoint {
  r: number;
  energy: number;
}

interface Trail {
  key: string;
  points: TrailPoint[];
}

type Carrier = 'photon' | 'pion' | 'w' | 'custom';

const CARRIER_MASS: Record<Exclude<Carrier, 'custom'>, number> = { photon: 0, pion: 139.57, w: 80400 };

function massText(mev: number): string {
  if (mev === 0) return '0';
  return mev >= 1000 ? `${sig(mev / 1000, 3)} GeV` : `${sig(mev, 4)} MeV`;
}

function rangeText(mev: number): string {
  const fm = forceRangeFm(mev);
  return Number.isFinite(fm) ? `${sig(fm, 3)} fm` : 'infinite';
}

/** Square-root compression, so the faint outer halo of a source is visible beside its peak. */
function compress(phi: Float64Array, scale: number): Float64Array {
  return Float64Array.from(phi, (v) => Math.sign(v) * Math.sqrt(Math.min(1, Math.abs(v) / scale)));
}

export function ForceFromExchange() {
  const [sources, setSources] = useState<StaticSource[]>(LIKE_PAIR);
  const [m, setM] = useState(0.2);
  const [exchange, setExchange] = useState<Exchange>('scalar');
  const [trail, setTrail] = useState<Trail>({ key: '', points: [] });
  const [sweeping, setSweeping] = useState(false);
  const [carrier, setCarrier] = useState<Carrier>('pion');
  const [customLog, setCustomLog] = useState(2.9);

  const m2 = m * m;
  const G = useMemo(() => staticGreen(N, m2), [m2]);
  const J = useMemo(() => sourceDensity(N, sources), [sources]);
  const phi = useMemo(() => solveStatic(N, m2, J), [m2, J]);

  const pair = sources.length === 2 ? sources : null;
  const product = pair ? pair[0].charge * pair[1].charge : 1;
  const trailKey = `${m}|${exchange}|${product}`;
  const separation = pair ? periodicDistance(N, pair[0], pair[1]) : NaN;
  const computed = useMemo(() => (pair ? interactionEnergy(N, m2, pair, exchange) : NaN), [pair, m2, exchange]);
  const exact = pair ? pairEnergy(N, G, pair[0], pair[1], exchange) : NaN;
  const points = trail.key === trailKey ? trail.points : [];

  /** Change the sources, and record the pair's energy if there are exactly two. */
  const update = (next: StaticSource[]) => {
    setSources(next);
    if (next.length !== 2) return;
    const r = periodicDistance(N, next[0], next[1]);
    if (r === 0) return;
    const key = `${m}|${exchange}|${next[0].charge * next[1].charge}`;
    const energy = interactionEnergy(N, m2, next, exchange);
    setTrail((old) => {
      const kept = old.key === key ? old.points.filter((p) => Math.abs(p.r - r) > 1e-9) : [];
      return { key, points: [...kept, { r, energy }].slice(-400) };
    });
  };

  // Sweep: walk the second source away from the first along a row.
  const sweepClock = useRef(0);
  useAnimationLoop((dt) => {
    if (!pair) {
      setSweeping(false);
      return;
    }
    sweepClock.current += dt;
    if (sweepClock.current < 0.09) return;
    sweepClock.current = 0;
    const onRow = pair[1].y === pair[0].y;
    const r = onRow ? (((pair[1].x - pair[0].x) % N) + N) % N : 0;
    if (onRow && r >= HALF) {
      setSweeping(false);
      return;
    }
    update([pair[0], { ...pair[1], x: (pair[0].x + r + 1) % N, y: pair[0].y }]);
  }, sweeping);

  /* ---------------- pointer interaction on the lattice ---------------- */
  const drag = useRef<{ index: number; moved: boolean; isNew: boolean } | null>(null);
  const lastTap = useRef<{ index: number; time: number } | null>(null);

  const siteAt = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const [px, py] = pointerPos(e);
    const box = e.currentTarget.getBoundingClientRect();
    const side = Math.min(box.width, box.height);
    const clamp = (v: number) => Math.max(0, Math.min(N - 1, Math.round(v)));
    return [
      clamp(((px - (box.width - side) / 2) / side) * N - 0.5),
      clamp(((py - (box.height - side) / 2) / side) * N - 0.5),
    ];
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setSweeping(false);
    const [x, y] = siteAt(e);
    let best = -1;
    let bestDistance = GRAB_RADIUS;
    sources.forEach((s, i) => {
      const d = Math.hypot(s.x - x, s.y - y);
      if (d <= bestDistance) {
        best = i;
        bestDistance = d;
      }
    });
    if (best >= 0) {
      drag.current = { index: best, moved: false, isNew: false };
    } else if (sources.length < MAX_SOURCES) {
      drag.current = { index: sources.length, moved: false, isNew: true };
      update([...sources, { x, y, charge: 1 }]);
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const state = drag.current;
    if (!state) return;
    const [x, y] = siteAt(e);
    const current = sources[state.index];
    if (!current || (current.x === x && current.y === y)) return;
    if (sources.some((s, i) => i !== state.index && s.x === x && s.y === y)) return;
    state.moved = true;
    update(sources.map((s, i) => (i === state.index ? { ...s, x, y } : s)));
  };

  const onPointerUp = () => {
    const state = drag.current;
    drag.current = null;
    if (!state || state.moved || state.isNew) return;
    const now = performance.now();
    const previous = lastTap.current;
    if (previous && previous.index === state.index && now - previous.time < 450) {
      lastTap.current = null;
      update(sources.filter((_, i) => i !== state.index));
    } else {
      lastTap.current = { index: state.index, time: now };
      update(sources.map((s, i) => (i === state.index ? { ...s, charge: -s.charge } : s)));
    }
  };

  /* ---------------------------- drawing ---------------------------- */
  const peak = G[0];
  const mapRef = useCanvas(
    (ctx, width, height) => {
      const side = Math.min(width, height);
      const x0 = (width - side) / 2;
      const y0 = (height - side) / 2;
      const cell = side / N;
      paintField(ctx, compress(phi, peak), N, x0, y0, side, 1);
      const px = (x: number) => x0 + (x + 0.5) * cell;
      const py = (y: number) => y0 + (y + 0.5) * cell;
      // Contours at halvings of the field at a source.
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, y0, side, side);
      ctx.clip();
      ctx.lineWidth = 1;
      for (let k = 1; k <= 7; k++) {
        for (const sign of [1, -1]) {
          ctx.strokeStyle = sign > 0 ? 'rgba(254, 243, 199, 0.4)' : 'rgba(224, 242, 254, 0.4)';
          ctx.beginPath();
          for (const [ax, ay, bx, by] of contourSegments(phi, N, sign * peak * 2 ** -k)) {
            ctx.moveTo(px(ax), py(ay));
            ctx.lineTo(px(bx), py(by));
          }
          ctx.stroke();
        }
      }
      // The range 1/m around each source.
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = INK.ir;
      ctx.lineWidth = 1.25;
      for (const s of sources) {
        ctx.beginPath();
        ctx.arc(px(s.x), py(s.y), cell / m, 0, 2 * Math.PI);
        ctx.stroke();
      }
      ctx.restore();
      sources.forEach((s, i) => {
        disc(ctx, px(s.x), py(s.y), 9, INK.background);
        disc(ctx, px(s.x), py(s.y), 7.5, s.charge > 0 ? INK.positive : INK.negative);
        label(ctx, s.charge > 0 ? '+' : '−', px(s.x), py(s.y), INK.background, 'center', 'bold 13px ui-sans-serif, system-ui');
        if (pair) label(ctx, i === 0 ? 'A' : 'B', px(s.x), py(s.y) - 17, INK.text, 'center');
      });
      label(ctx, 'dashed circle: radius 1/m', x0 + 6, y0 + side - 10, INK.ir);
      if (sources.length === 0) label(ctx, 'tap anywhere to place a source', width / 2, height / 2, INK.dim, 'center');
    },
    [phi, sources, m, peak, pair],
  );

  const sign = exchange === 'scalar' ? -1 : 1;
  const energyRef = useCanvas(
    (ctx, width, height) => {
      const size = Math.abs(G[1]);
      const flip = sign * product;
      const yRange: [number, number] = flip < 0 ? [-1.15 * size, 0.2 * size] : [-0.2 * size, 1.15 * size];
      const plot = makePlot(width, height, [0, HALF + 0.8], yRange, MARGIN);
      drawAxes(ctx, plot, [0, 8, 16, 24, 32], niceTicks(yRange[0], yRange[1], 4), {
        xLabel: 'separation r (sites)',
        yLabel: 'interaction energy',
        fmtY: (v) => fixed(v, 2),
      });
      drawCurve(ctx, plot, [[0, 0], [HALF + 1, 0]], INK.axis, 1);
      const continuum: [number, number][] = [];
      for (let r = 0.3; r <= HALF + 0.5; r += 0.2) continuum.push([r, product * yukawa2D(m, r, exchange)]);
      drawCurve(ctx, plot, continuum, INK.dim, 1.5, [6, 4]);
      const lattice: [number, number][] = [];
      for (let r = 1; r <= HALF; r++) lattice.push([r, flip * G[r]]);
      drawCurve(ctx, plot, lattice, INK.exact, 2);
      verticalMarker(ctx, plot, 1 / m, INK.ir);
      label(ctx, '1/m', plot.x(1 / m) + 4, plot.top + plot.height - 10, INK.ir);
      for (const p of points) disc(ctx, plot.x(p.r), plot.y(p.energy), 2.5, INK.sampled);
      if (pair && separation > 0) {
        const cx = plot.x(separation);
        const cy = Math.max(plot.top, Math.min(plot.top + plot.height, plot.y(computed)));
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 7, 0, 2 * Math.PI);
        ctx.stroke();
        disc(ctx, cx, cy, 3.5, INK.sampled);
      }
      label(ctx, 'computed from the fields', plot.left + 2, plot.top - 13, INK.sampled);
      label(ctx, 'exact: ∓g^2 G(r)', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
      label(
        ctx,
        `dashed: continuum ${flip < 0 ? '−' : '+'}K_0(mr)/(2π)`,
        plot.left + plot.width - 6,
        flip < 0 ? plot.top + plot.height - 12 : plot.top + 12,
        INK.dim,
        'right',
      );
      if (!pair) label(ctx, 'needs exactly two sources', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
    },
    [G, m, exchange, product, points, pair, separation, computed],
  );

  const yukawaRef = useCanvas(
    (ctx, width, height) => {
      const flip = sign * product;
      const top = 0.1;
      const yRange: [number, number] = flip < 0 ? [-top, 0.15 * top] : [-0.15 * top, top];
      const plot = makePlot(width, height, [0, HALF + 0.8], yRange, MARGIN);
      drawAxes(ctx, plot, [0, 8, 16, 24, 32], niceTicks(yRange[0], yRange[1], 3), {
        xLabel: 'separation r, in three dimensions',
        yLabel: 'potential V(r)',
        fmtY: (v) => fixed(v, 2),
      });
      drawCurve(ctx, plot, [[0, 0], [HALF + 1, 0]], INK.axis, 1);
      const yukawa: [number, number][] = [];
      const coulomb: [number, number][] = [];
      for (let r = 0.25; r <= HALF + 0.8; r += 0.1) {
        yukawa.push([r, product * yukawa3D(m, r, exchange)]);
        coulomb.push([r, product * yukawa3D(0, r, exchange)]);
      }
      drawCurve(ctx, plot, coulomb, INK.gauge, 1.5, [6, 4]);
      drawCurve(ctx, plot, yukawa, INK.exact, 2);
      verticalMarker(ctx, plot, 1 / m, INK.ir);
      label(ctx, '1/m', plot.x(1 / m) + 4, flip < 0 ? plot.top + 10 : plot.top + plot.height - 10, INK.ir);
      if (pair && separation > 0) verticalMarker(ctx, plot, separation, INK.accent, [2, 3]);
      label(ctx, `Yukawa ${flip < 0 ? '−' : '+'}g^2 e^(−mr)/(4πr)`, plot.left + 2, plot.top - 13, INK.exact);
      label(ctx, 'dashed: Coulomb', plot.left + plot.width - 4, plot.top - 13, INK.gauge, 'right');
    },
    [m, exchange, product, pair, separation, sign],
  );

  const likeAttract = exchange === 'scalar';
  const carrierMass = carrier === 'custom' ? 10 ** customLog : CARRIER_MASS[carrier];
  const verdict = !pair
    ? null
    : computed < 0
      ? 'The energy falls as they approach: they attract.'
      : 'The energy rises as they approach: they repel.';

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={mapRef}
          className="h-[360px] w-full cursor-crosshair touch-none lg:h-[420px]"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (drag.current = null)}
          role="img"
          aria-label={`The field of ${sources.length} static sources on a 64 by 64 lattice, as a heat map with contour lines. Each source is surrounded by a halo of radius about ${fixed(1 / m, 1)} sites.`}
        />
        <div>
          <canvas
            ref={energyRef}
            className="h-[230px] w-full"
            role="img"
            aria-label={
              pair
                ? `Interaction energy of the two sources against separation. At separation ${fixed(separation, 1)} sites the energy computed from the fields is ${sig(computed, 4)} and the exact value is ${sig(exact, 4)}.`
                : 'Interaction energy against separation; place exactly two sources to use it.'
            }
          />
          <canvas
            ref={yukawaRef}
            className="h-[190px] w-full"
            role="img"
            aria-label="The Yukawa potential in three dimensions for the same mass, against the Coulomb potential of a massless field"
          />
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Exchanged field"
            value={exchange}
            onValueChange={(value) => {
              setExchange(value);
              setSweeping(false);
            }}
            options={[
              { value: 'scalar', label: 'Exchanged field: scalar' },
              { value: 'vector', label: 'Vector (like the photon)' },
            ]}
          />
          <ActionButton
            primary
            onClick={() => {
              if (sweeping) {
                setSweeping(false);
                return;
              }
              if (pair) update([pair[0], { ...pair[1], x: (pair[0].x + 1) % N, y: pair[0].y }]);
              setSweeping(true);
            }}
            disabled={!pair}
          >
            {sweeping ? 'Pause' : 'Sweep B away from A'}
          </ActionButton>
          <ActionButton onClick={() => { setSweeping(false); update(LIKE_PAIR); }}>Two like charges</ActionButton>
          <ActionButton onClick={() => { setSweeping(false); update([LIKE_PAIR[0], { ...LIKE_PAIR[1], charge: -1 }]); }}>
            Opposite charges
          </ActionButton>
          <ActionButton onClick={() => { setSweeping(false); update([]); }}>Clear</ActionButton>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Mass m of the exchanged field"
            value={m}
            displayValue={`m = ${m.toFixed(2)}, range 1/m = ${fixed(1 / m, 1)} sites`}
            min={0.05}
            max={1.5}
            step={0.05}
            onValueChange={(value) => {
              setSweeping(false);
              setM(value);
            }}
          />
          <LabeledSlider
            label="Separation of A and B along a row"
            value={pair ? Math.min(HALF, Math.max(1, Math.round(separation))) : 1}
            displayValue={pair ? `r = ${fixed(separation, 2)} sites` : 'two sources needed'}
            min={1}
            max={HALF}
            step={1}
            disabled={!pair}
            onValueChange={(value) => {
              if (!pair) return;
              setSweeping(false);
              update([pair[0], { ...pair[1], x: (pair[0].x + value) % N, y: pair[0].y }]);
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={pair ? sig(computed, 5) : '—'} label="energy of the pair, computed from the three fields" />
          <DemoStat
            value={pair ? sig(exact, 5) : '—'}
            label={`exact, ${likeAttract ? '−' : '+'}g_A g_B G(r) from the propagator`}
            tone="emerald"
          />
          <DemoStat
            value={pair ? sig(Math.abs(computed - exact), 2) : '—'}
            label="difference between the two (rounding error only)"
          />
          <DemoStat
            value={pair ? (computed < 0 ? 'attract' : 'repel') : `${sources.length} sources`}
            label={pair ? `${product > 0 ? 'like' : 'opposite'} charges, ${exchange} exchange` : 'place exactly two for the energy curve'}
            tone={pair && computed < 0 ? 'teal' : 'rose'}
          />
        </div>

        <DemoCallout tone="violet">
          {pair ? (
            <>
              Charges {product > 0 ? 'of the same sign' : 'of opposite sign'}, {exchange} exchange. {verdict}{' '}
            </>
          ) : (
            <>With several sources the fields simply add, because the equation is linear. </>
          )}
          {likeAttract
            ? 'A scalar field makes like charges attract: two sources of the same sign share one halo, and a shared halo costs less energy than two separate ones.'
            : 'For a vector field such as the photon the same Green’s function appears with the opposite sign in the energy, so like charges repel. The sign is fixed by the spin of the exchanged field: spin zero and spin two (gravity) attract like charges, spin one repels them. The demo shows the sign; it does not derive it.'}{' '}
          Beyond a few times 1/m = {fixed(1 / m, 1)} sites the energy is gone, whichever sign it has.
        </DemoCallout>

        <div className="space-y-3 rounded-lg border p-3">
          <div className="text-xs font-medium text-muted-foreground">From the mass of the carrier to the range of the force</div>
          <OptionGroup
            aria-label="Carrier particle"
            value={carrier}
            onValueChange={setCarrier}
            options={[
              { value: 'photon', label: 'Photon' },
              { value: 'pion', label: 'Pion' },
              { value: 'w', label: 'W boson' },
              { value: 'custom', label: 'Other' },
            ]}
          />
          <LabeledSlider
            label="Rest energy mc² of the exchanged particle (logarithmic)"
            value={carrier === 'custom' ? customLog : carrierMass > 0 ? Math.log10(carrierMass) : 0}
            displayValue={massText(carrierMass)}
            min={0}
            max={5.3}
            step={0.01}
            onValueChange={(value) => {
              setCustomLog(value);
              setCarrier('custom');
            }}
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <DemoStat value={massText(carrierMass)} label="rest energy mc² of the carrier" />
            <DemoStat value={rangeText(carrierMass)} label="range ħ/(mc) = ħc/(mc²)" tone="teal" />
            <DemoStat value={`${HBAR_C_MEV_FM.toFixed(3)} MeV fm`} label="the conversion factor ħc; 1 fm = 10^−15 m" />
          </div>
        </div>

        <DemoNote>
          Natural units ħ = c = 1 and lattice units on a periodic 64 × 64 lattice of two space dimensions; charges are
          ±1. Tap empty space to add a positive source (up to {MAX_SOURCES}), tap a source to flip its sign, drag to
          move it, double-tap to remove it. Amber is positive field, sky negative, on a square-root colour scale so the
          faint outer halo shows; contour lines are at successive halvings. Lime dots are energies computed from the
          lattice fields (the energy of both sources together minus each alone); emerald is the lattice propagator along
          a row; the grey dashed curve is the continuum form in two dimensions. Dots placed off a row or column sit
          slightly off the emerald curve at short range, where a square lattice is not round. The lower chart is the
          same force in three dimensions, the case that matters in nature.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
