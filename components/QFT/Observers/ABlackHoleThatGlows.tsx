'use client';

import React, { useMemo, useState } from 'react';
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
  daviesFullingTrajectory,
  makeMirror,
  mirrorFlux,
  mirrorPoint,
  rayTrace,
  reflectedRay,
  thermalFlux,
  trajectoryFlux,
  type MirrorKind,
} from '@/lib/qft/bogoliubov';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { fixed, niceTicks, sig, verticalMarker } from '../Vacuum/plot';
import { HawkingCalculator } from './HawkingCalculator';
import { StatusBoard } from './StatusBoard';
import { Legend, PanelHeading } from './shared';

/**
 * A perfectly reflecting mirror in 1+1 dimensions. Incoming vacuum modes
 * reflect off it; the energy flux it radiates is computed from the Schwarzian
 * derivative of its ray-tracing function and plotted against the outgoing ray.
 */

const KINDS: Array<{ value: MirrorKind; label: string }> = [
  { value: 'rest', label: 'At rest' },
  { value: 'drift', label: 'Constant velocity' },
  { value: 'hyperbola', label: 'Uniform acceleration' },
  { value: 'davies-fulling', label: 'From rest towards light speed' },
  { value: 'carlitz-willey', label: 'Eternal thermal mirror' },
];

const T_MIN = -7;
const T_MAX = 9;
const U_MIN = -6;
const U_MAX = 8;
const FLUX_POINTS = 57;
const SWEEP_SECONDS = 8;
/** Incoming rays, equally spaced in the time they set out. */
const RAYS = Array.from({ length: 34 }, (_, i) => -10 + 0.5 * i);

export function ABlackHoleThatGlows() {
  const [kind, setKind] = useState<MirrorKind>('davies-fulling');
  const [velocity, setVelocity] = useState(-0.5);
  const [alpha, setAlpha] = useState(0.5);
  const [kappa, setKappa] = useState(1);
  const [selected, setSelected] = useState(3);
  const [now, setNow] = useState(T_MAX);
  const [playing, setPlaying] = useState(false);

  const parameter = kind === 'drift' ? velocity : kind === 'hyperbola' ? alpha : kappa;
  const mirror = useMemo(() => makeMirror(kind, parameter), [kind, parameter]);
  const thermal = mirror.temperature === null ? null : thermalFlux(mirror.temperature);

  useAnimationLoop((dt) => {
    setNow((t) => {
      const next = t + (dt * (T_MAX - T_MIN)) / SWEEP_SECONDS;
      if (next >= T_MAX) {
        setPlaying(false);
        return T_MAX;
      }
      return next;
    });
  }, playing);

  // The Davies–Fulling points lose precision once p′ is too small for double arithmetic.
  const uLimit = kind === 'davies-fulling' ? 8 / kappa : Infinity;
  const usable = (u: number) => u > mirror.uMin + 0.25 && u <= uLimit;

  const flux = useMemo(() => {
    const pts: [number, number][] = [];
    for (let i = 0; i < FLUX_POINTS; i++) {
      const u = U_MIN + ((U_MAX - U_MIN) * i) / (FLUX_POINTS - 1);
      if (usable(u)) pts.push([u, mirrorFlux(mirror, u)]);
    }
    return pts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mirror]);

  /** The flux by an independent route: from the mirror's velocity, acceleration and jerk. */
  const expected = useMemo(() => {
    if (kind === 'davies-fulling') {
      const path = daviesFullingTrajectory(kappa);
      return (u: number) => {
        const t = rayTrace(path.z, u);
        return trajectoryFlux(path.velocity(t), path.acceleration(t), path.jerk(t));
      };
    }
    return () => thermal ?? 0;
  }, [kind, kappa, thermal]);

  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 200; i++) {
      const u = U_MIN + ((U_MAX - U_MIN) * i) / 200;
      if (u > mirror.uMin + 0.25) pts.push([u, expected(u)]);
    }
    return pts;
  }, [mirror, expected]);

  const selectedU = Math.min(Math.max(selected, mirror.uMin + 0.3), Math.min(U_MAX, uLimit));
  const fluxNow = useMemo(() => mirrorFlux(mirror, selectedU), [mirror, selectedU]);

  // The mirror's worldline, sampled along outgoing rays, and where each incoming ray reflects.
  const geometry = useMemo(() => {
    const path: [number, number][] = [];
    const uLow = Math.max(mirror.uMin + 1e-3, -60);
    for (let i = 0; i <= 800; i++) {
      const u = uLow + (60 - uLow) * (i / 800) ** (uLow > -60 ? 2 : 1);
      const [t, z] = mirrorPoint(mirror, u);
      if (Math.abs(t) < 200 && Math.abs(z) < 200) path.push([t, z]);
    }
    const rays = RAYS.map((v) => ({
      v,
      u: mirror.horizon !== null && v >= mirror.horizon ? null : reflectedRay(mirror, v, -80, 80),
    }));
    return { path, rays };
  }, [mirror]);

  // --- the spacetime diagram
  const diagramRef = useCanvas(
    (ctx, width, height) => {
      const unit = height / (T_MAX - T_MIN);
      const zCentre = 0.5;
      const X = (z: number) => width / 2 + (z - zCentre) * unit;
      const Y = (t: number) => height - (t - T_MIN) * unit;
      const zLeft = zCentre - width / (2 * unit);
      const zRight = zCentre + width / (2 * unit);

      const { path, rays } = geometry;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, Y(now), width, height - Y(now));
      ctx.clip();

      // Behind the mirror.
      ctx.beginPath();
      ctx.moveTo(X(zLeft) - 4, Y(path[0][0]));
      for (const [t, z] of path) ctx.lineTo(X(z), Y(t));
      ctx.lineTo(X(zLeft) - 4, Y(path[path.length - 1][0]));
      ctx.closePath();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.fill();

      // Rays: in from the right, off the mirror, out to the right.
      ctx.lineWidth = 1.1;
      for (const { v, u } of rays) {
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(167, 139, 250, 0.55)';
        ctx.moveTo(X(zRight), Y(v - zRight));
        if (u === null) {
          ctx.lineTo(X(zLeft), Y(v - zLeft));
          ctx.stroke();
          continue;
        }
        const [t, z] = mirrorPoint(mirror, u);
        ctx.lineTo(X(z), Y(t));
        ctx.stroke();
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
        ctx.moveTo(X(z), Y(t));
        ctx.lineTo(X(zRight), Y(u + zRight));
        ctx.stroke();
      }

      // The horizon: the last incoming ray that ever reflects.
      if (mirror.horizon !== null) {
        ctx.save();
        ctx.strokeStyle = INK.open;
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(X(zRight), Y(mirror.horizon - zRight));
        ctx.lineTo(X(zLeft), Y(mirror.horizon - zLeft));
        ctx.stroke();
        ctx.restore();
      }

      // The selected outgoing ray.
      const [ts, zs] = mirrorPoint(mirror, selectedU);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2.25;
      ctx.beginPath();
      ctx.moveTo(X(zs), Y(ts));
      ctx.lineTo(X(zRight), Y(selectedU + zRight));
      ctx.stroke();

      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2.75;
      ctx.beginPath();
      path.forEach(([t, z], i) => (i === 0 ? ctx.moveTo(X(z), Y(t)) : ctx.lineTo(X(z), Y(t))));
      ctx.stroke();
      disc(ctx, X(zs), Y(ts), 4, INK.accent);
      ctx.restore();

      if (now < T_MAX) {
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, Y(now));
        ctx.lineTo(width, Y(now));
        ctx.stroke();
        label(ctx, 'now', 6, Y(now) - 9, INK.dim);
      }
      label(ctx, 'time ↑', 6, 12, INK.dim);
      label(ctx, 'space →', width - 6, height - 10, INK.dim, 'right');
      if (mirror.horizon !== null && now > mirror.horizon - zRight + 1) {
        label(ctx, 'horizon', X(zRight) - 6, Y(mirror.horizon - zRight) - 16, INK.open, 'right');
      }
    },
    [mirror, geometry, now, selectedU],
  );

  // --- the flux
  const yTop = thermal !== null ? 1.6 * thermal : 0.004;
  const yBottom = thermal !== null ? -0.25 * thermal : -0.004;
  const fluxRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [U_MIN, U_MAX], [yBottom, yTop], { left: 58, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [-6, -4, -2, 0, 2, 4, 6, 8], niceTicks(yBottom, yTop, 4), {
        xLabel: 'outgoing ray u = t − z (when it passes z = 0)',
        fmtX: (v) => fixed(v, 0),
        fmtY: (v) => (Math.abs(v) < 1e-12 ? '0' : sig(v, 2)),
      });
      drawCurve(ctx, plot, curve, INK.exact, 2);
      if (thermal !== null && kind === 'davies-fulling') {
        drawCurve(ctx, plot, [[U_MIN, thermal], [U_MAX, thermal]], INK.exact, 1, [5, 4]);
        label(ctx, 'πT²/12', plot.left + 6, plot.y(thermal) - 9, INK.exact);
      }
      for (const [u, f] of flux) disc(ctx, plot.x(u), plot.y(f), 2.8, INK.sampled);
      verticalMarker(ctx, plot, selectedU, INK.accent);
      disc(ctx, plot.x(selectedU), plot.y(fluxNow), 4.5, INK.accent);
      label(ctx, 'energy flux F(u)', plot.left + 6, plot.top + 9, INK.dim);
    },
    [flux, curve, thermal, kind, selectedU, fluxNow, yTop, yBottom],
  );

  const choose = (k: MirrorKind) => {
    setKind(k);
    setPlaying(false);
    setNow(T_MAX);
  };

  return (
    <DemoFrame>
      <PanelHeading step="1" title="A moving mirror: the stand-in that can be solved exactly">
        Light rays of the vacuum come in from the right (violet), bounce off the mirror (white) and leave (amber). The
        mirror’s motion stretches the spacing between them, and that stretching decides how much energy it radiates.
      </PanelHeading>
      <div className="grid gap-px bg-border md:grid-cols-2">
        <canvas
          ref={diagramRef}
          className="block h-[360px] w-full"
          role="img"
          aria-label="Spacetime diagram of light rays reflecting from a moving mirror"
        />
        <canvas
          ref={fluxRef}
          className="block h-[360px] w-full"
          role="img"
          aria-label="Energy flux radiated by the mirror against the outgoing ray: computed points on the expected curve"
        />
      </div>
      <DemoControls>
        <OptionGroup options={KINDS} value={kind} onValueChange={choose} aria-label="Trajectory of the mirror" />
        <div className="grid gap-4 sm:grid-cols-2">
          {kind === 'drift' && (
            <LabeledSlider
              label="Velocity (fraction of light speed; negative is away from us)"
              value={velocity}
              min={-0.8}
              max={0.8}
              step={0.05}
              displayValue={fixed(velocity, 2)}
              onValueChange={setVelocity}
            />
          )}
          {kind === 'hyperbola' && (
            <LabeledSlider
              label="Proper acceleration α"
              value={alpha}
              min={0.2}
              max={1.5}
              step={0.05}
              displayValue={fixed(alpha, 2)}
              onValueChange={setAlpha}
            />
          )}
          {(kind === 'davies-fulling' || kind === 'carlitz-willey') && (
            <LabeledSlider
              label="Rate of approach to light speed κ"
              value={kappa}
              min={0.5}
              max={2}
              step={0.05}
              displayValue={fixed(kappa, 2)}
              onValueChange={setKappa}
            />
          )}
          <LabeledSlider
            label="Outgoing ray examined, u"
            value={selectedU}
            min={U_MIN}
            max={U_MAX}
            step={0.1}
            displayValue={fixed(selectedU, 1)}
            onValueChange={setSelected}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (playing) setPlaying(false);
              else {
                if (now >= T_MAX) setNow(T_MIN);
                setPlaying(true);
              }
            }}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setNow(T_MAX);
            }}
          >
            Show all
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Math.abs(fluxNow) < 5e-9 ? '0.00000000' : sig(fluxNow, 4)} label={`flux at u = ${fixed(selectedU, 1)}, from the Schwarzian`} />
          <DemoStat
            value={sig(expected(selectedU), 4)}
            label={kind === 'davies-fulling' ? 'the same from the mirror’s velocity, acceleration and jerk' : 'exact value'}
            tone="emerald"
          />
          <DemoStat
            value={mirror.temperature === null ? '—' : fixed(mirror.temperature, 4)}
            label="temperature κ/2π"
            tone="emerald"
          />
          <DemoStat value={thermal === null ? '—' : sig(thermal, 4)} label="thermal flux πT²/12" tone="emerald" />
        </div>
        <DemoCallout tone={thermal !== null ? 'amber' : kind === 'hyperbola' ? 'violet' : 'cyan'}>
          {kind === 'rest' ? (
            <>
              <strong>A mirror at rest radiates nothing.</strong> Rays leave with the spacing they arrived with.
            </>
          ) : kind === 'drift' ? (
            <>
              <strong>Constant velocity: a Doppler shift and nothing more.</strong> Every outgoing gap is stretched or
              squeezed by the same factor (1 + v)/(1 − v) = {fixed((1 + velocity) / (1 - velocity), 2)}. A uniform
              rescaling takes the vacuum to the vacuum, and the flux is zero to eight decimal places.
            </>
          ) : kind === 'hyperbola' ? (
            <>
              <strong>Uniform acceleration radiates nothing either.</strong> This is the surprise. The mirror even has
              a horizon: rays arriving after the dashed line never catch it. But its ray-tracing function is u/(1 +
              αu), a fractional-linear map, and the Schwarzian derivative of every such map vanishes. A horizon alone
              is not enough; what matters is how the mirror approaches it.
            </>
          ) : kind === 'davies-fulling' ? (
            <>
              <strong>From rest to a steady glow.</strong> The mirror sets off and closes on the speed of light, its
              distance from the dashed ray shrinking as e<sup>−2κt</sup>. Equally spaced incoming rays come out ever
              further apart: each halving of a ray’s distance from the dashed line delays its exit by the same
              amount, (ln 2)/κ. After a brief overshoot the flux settles at
              πT²/12 with T = κ/2π: the flux of a black body at that temperature. The same exponential peeling of rays
              happens at the horizon of a collapsing star, with κ its surface gravity.
            </>
          ) : (
            <>
              <strong>The same glow for all time.</strong> Carlitz and Willey’s mirror has p(u) = −e<sup>−κu</sup>/κ
              exactly, and radiates exactly πT²/12 at every moment. Equally spaced incoming rays pile up against the
              dashed horizon; the outgoing ones spread without limit.
            </>
          )}
        </DemoCallout>
        <Legend
          items={[
            { colour: INK.text, label: 'mirror' },
            { colour: INK.gauge, label: 'incoming rays, equally spaced' },
            { colour: INK.particle, label: 'reflected rays' },
            { colour: INK.open, label: 'horizon: the last ray to reflect', dashed: true },
            { colour: INK.sampled, label: 'flux from the Schwarzian derivative of p(u)' },
            {
              colour: INK.exact,
              label: kind === 'davies-fulling' ? 'flux from the mirror’s velocity, acceleration and jerk' : 'exact flux',
            },
          ]}
        />
        <DemoNote>
          One space dimension, a massless field, ħ = c = k<sub>B</sub> = 1; the field lives to the right of the mirror.
          p(u) is the arrival label v = t + z of the ray that leaves as u = t − z. Lime points apply F = (1/24π)[(3/2)(p″/p′)²
          − p‴/p′] with seven-point finite differences; for the mirror that starts from rest, z(t) = −ln(1 + e
          <sup>2κt</sup>)/(2κ), a trajectory of the kind Davies and Fulling studied in 1977, p(u) is itself found by tracing each ray back to the mirror numerically, and points
          stop at u = 8/κ, beyond which p′ is too small for double-precision arithmetic. Everything is deterministic.
          The flux is the expectation value of the energy flow in the field, not a count of particles.
        </DemoNote>
      </DemoControls>

      <HawkingCalculator />
      <StatusBoard />
    </DemoFrame>
  );
}
