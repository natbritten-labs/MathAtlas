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
import { makeRng } from '@/lib/qft/numerics';
import {
  covariantEnergy,
  gaugeTransform,
  hoppingEnergy,
  largestDifference,
  makeGaugeField,
  plaquettes,
  totalFlux,
  twistLink,
  wrapAngle,
  type GaugeField,
} from '@/lib/qft/gauge';
import { INK, drawAxes, drawCurve, fieldColour, label, makePlot, phaseColour, pointerPos, useCanvas } from '../shared/canvas';
import { niceTicks, sig } from '../Vacuum/plot';
import { inPi } from './shared';

/**
 * A complex number at every site of a small torus and a phase on every link.
 * The reader rotates all the phases together, then paints different rotations
 * onto different sites, with the links switched off (the energy notices) and
 * on (it cannot). The flux through each square is drawn under the lattice: it
 * is what no repainting changes.
 */

type Tool = 'paint' | 'twist';
type ActionKind = 'start' | 'global' | 'paint' | 'random' | 'twist' | 'switch';

interface LastAction {
  kind: ActionKind;
  /** Was the connection on while it happened? */
  connected: boolean;
  energyBefore: number;
  /** Largest change of any plaquette's flux. */
  fluxChange: number;
  /** How many plaquettes changed at all. */
  squaresChanged: number;
}

interface Sim {
  field: GaugeField;
  /** Energy after each action or brush stroke sample, with where physical changes happened. */
  history: { energy: number; mark: 'twist' | 'switch' | null }[];
  /** Plaquettes and energy when the current stroke began. */
  strokeFlux: Float64Array;
  strokeEnergy: number;
}

const HISTORY_CAP = 500;
const FLUX_SCALE = 1.4;
const PAD = 16;

/** A smooth matter field and a patch of flux of both signs. */
function seed(n: number): Sim {
  const field = makeGaugeField(n);
  const alpha = new Float64Array(n * n);
  const c = (n - 1) / 2;
  const w = n / 6;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = x + n * y;
      alpha[i] = 0.9 * Math.sin((2 * Math.PI * x) / n) + 0.6 * Math.cos((2 * Math.PI * y) / n);
      twistLink(field, 'y', i, 1.5 * Math.exp(-((x - c) ** 2 + (y - c) ** 2) / (2 * w * w)));
    }
  }
  gaugeTransform(field, alpha, false);
  return { field, history: [], strokeFlux: plaquettes(field), strokeEnergy: 0 };
}

export function APhaseAtEveryPoint() {
  const [size, setSize] = useState<12 | 20>(12);
  const [run, setRun] = useState(0);
  const [connected, setConnected] = useState(false);
  const [tool, setTool] = useState<Tool>('paint');
  const [radius, setRadius] = useState(2.5);
  const [strength, setStrength] = useState(0.6);
  const [twist, setTwist] = useState(0.5);
  const [dial, setDial] = useState(0);
  const [last, setLast] = useState<LastAction>({
    kind: 'start',
    connected: false,
    energyBefore: 0,
    fluxChange: 0,
    squaresChanged: 0,
  });
  const [tick, setTick] = useState(0);
  const [hover, setHover] = useState<[number, number] | null>(null);
  const dragging = useRef(false);
  const randomSeed = useRef(1);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sim = useMemo(() => seed(size), [size, run]);
  const { field } = sim;
  const n = field.n;

  const energyOf = (on: boolean) => (on ? covariantEnergy(field) : hoppingEnergy(field));
  const energy = energyOf(connected);
  if (sim.history.length === 0) sim.history.push({ energy, mark: null });

  const record = (mark: 'twist' | 'switch' | null, on = connected) => {
    sim.history.push({ energy: energyOf(on), mark });
    if (sim.history.length > HISTORY_CAP) sim.history.splice(0, sim.history.length - HISTORY_CAP);
  };

  const begin = () => {
    sim.strokeFlux = plaquettes(field);
    sim.strokeEnergy = energy;
  };

  const finish = (kind: ActionKind, on = connected) => {
    const now = plaquettes(field);
    let squares = 0;
    for (let i = 0; i < now.length; i++) if (Math.abs(now[i] - sim.strokeFlux[i]) > 1e-9) squares++;
    setLast({
      kind,
      connected: on,
      energyBefore: sim.strokeEnergy,
      fluxChange: largestDifference(now, sim.strokeFlux),
      squaresChanged: squares,
    });
    setTick((t) => t + 1);
  };

  const reset = (nextSize: 12 | 20 = size) => {
    setSize(nextSize);
    setRun((r) => r + 1);
    setDial(0);
    setLast({ kind: 'start', connected, energyBefore: 0, fluxChange: 0, squaresChanged: 0 });
  };

  // Lattice ↔ pixels. Sites are drawn at x, y = 0 … n; column n repeats column 0.
  const geometry = (width: number, height: number) => {
    const side = Math.min(width, height) - 2 * PAD;
    const cell = side / n;
    const ox = (width - side) / 2;
    const oy = (height - side) / 2;
    return { cell, ox, oy, side, px: (x: number) => ox + x * cell, py: (y: number) => oy + (n - y) * cell };
  };

  const toLattice = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const [mx, my] = pointerPos(e);
    const g = geometry(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    return [(mx - g.ox) / g.cell, n - (my - g.oy) / g.cell];
  };

  const paintAt = (gx: number, gy: number, scale: number) => {
    const alpha = new Float64Array(n * n);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        let dx = Math.abs(x - gx) % n;
        let dy = Math.abs(y - gy) % n;
        if (dx > n / 2) dx = n - dx;
        if (dy > n / 2) dy = n - dy;
        const d2 = (dx * dx + dy * dy) / (radius * radius);
        if (d2 < 1) alpha[x + n * y] = scale * strength * (1 - d2) ** 2;
      }
    }
    gaugeTransform(field, alpha, connected);
    record(null);
    finish('paint');
  };

  const twistAt = (gx: number, gy: number) => {
    // The nearest link: horizontal ones have midpoints at (x + ½, y), vertical at (x, y + ½).
    const hx = Math.floor(gx);
    const hy = Math.round(gy);
    const vx = Math.round(gx);
    const vy = Math.floor(gy);
    const horizontal = Math.hypot(gx - hx - 0.5, gy - hy) <= Math.hypot(gx - vx, gy - vy - 0.5);
    const x = (((horizontal ? hx : vx) % n) + n) % n;
    const y = (((horizontal ? hy : vy) % n) + n) % n;
    begin();
    twistLink(field, horizontal ? 'x' : 'y', x + n * y, twist * Math.PI);
    record('twist');
    finish('twist');
  };

  const mainRef = useCanvas(
    (ctx, width, height) => {
      const g = geometry(width, height);
      const flux = plaquettes(field);

      if (connected) {
        for (let y = 0; y < n; y++) {
          for (let x = 0; x < n; x++) {
            ctx.fillStyle = fieldColour(wrapAngle(flux[x + n * y]), FLUX_SCALE);
            ctx.fillRect(g.px(x), g.py(y + 1), g.cell + 0.5, g.cell + 0.5);
          }
        }
      }

      // Links, with the phase each carries as a coloured tick.
      const tick = Math.max(3, g.cell * 0.2);
      for (let y = 0; y <= n; y++) {
        for (let x = 0; x <= n; x++) {
          const i = (x % n) + n * (y % n);
          if (x < n) {
            ctx.globalAlpha = y === n ? 0.45 : 1;
            ctx.strokeStyle = INK.grid;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(g.px(x), g.py(y));
            ctx.lineTo(g.px(x + 1), g.py(y));
            ctx.stroke();
            if (connected) {
              ctx.strokeStyle = phaseColour(field.ax[i]);
              ctx.lineWidth = Math.max(2.5, g.cell * 0.14);
              ctx.beginPath();
              ctx.moveTo(g.px(x + 0.5) - tick, g.py(y));
              ctx.lineTo(g.px(x + 0.5) + tick, g.py(y));
              ctx.stroke();
            }
          }
          if (y < n) {
            ctx.globalAlpha = x === n ? 0.45 : 1;
            ctx.strokeStyle = INK.grid;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(g.px(x), g.py(y));
            ctx.lineTo(g.px(x), g.py(y + 1));
            ctx.stroke();
            if (connected) {
              ctx.strokeStyle = phaseColour(field.ay[i]);
              ctx.lineWidth = Math.max(2.5, g.cell * 0.14);
              ctx.beginPath();
              ctx.moveTo(g.px(x), g.py(y + 0.5) - tick);
              ctx.lineTo(g.px(x), g.py(y + 0.5) + tick);
              ctx.stroke();
            }
          }
        }
      }

      // Sites: a disc in the colour of the phase, with a needle pointing along it.
      const r = Math.max(3, g.cell * 0.24);
      for (let y = 0; y <= n; y++) {
        for (let x = 0; x <= n; x++) {
          const i = (x % n) + n * (y % n);
          const angle = Math.atan2(field.im[i], field.re[i]);
          const cx = g.px(x);
          const cy = g.py(y);
          ctx.globalAlpha = x === n || y === n ? 0.45 : 1;
          ctx.fillStyle = phaseColour(angle);
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, 2 * Math.PI);
          ctx.fill();
          ctx.strokeStyle = 'rgba(10, 10, 26, 0.9)';
          ctx.lineWidth = Math.max(1.25, r * 0.3);
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + r * Math.cos(angle), cy - r * Math.sin(angle));
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      if (hover) {
        const [gx, gy] = hover;
        ctx.strokeStyle = tool === 'paint' ? INK.text : INK.vertex;
        ctx.lineWidth = 1.25;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(g.px(gx), g.py(gy), tool === 'paint' ? radius * g.cell : g.cell * 0.35, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    },
    // The field is mutated in place; every mutation bumps `tick`.
    [sim, tick, connected, hover, tool, radius],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const h = sim.history;
      const top = Math.max(1e-9, ...h.map((p) => p.energy));
      const plot = makePlot(width, height, [0, Math.max(10, h.length - 1)], [0, top * 1.15], {
        left: 46,
        right: 14,
        top: 30,
        bottom: 34,
      });
      drawAxes(ctx, plot, [], niceTicks(0, top * 1.15, 4), { xLabel: 'your actions, in order →', fmtY: (v) => sig(v, 3) });
      h.forEach((p, i) => {
        if (!p.mark) return;
        ctx.strokeStyle = p.mark === 'twist' ? INK.vertex : INK.open;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(plot.x(i), plot.top);
        ctx.lineTo(plot.x(i), plot.top + plot.height);
        ctx.stroke();
        ctx.setLineDash([]);
      });
      drawCurve(ctx, plot, h.map((p, i) => [i, p.energy] as [number, number]), INK.gauge, 2);
      label(ctx, 'energy', plot.left + 4, 14, INK.gauge);
      label(ctx, 'link twisted', plot.left + plot.width, 14, INK.vertex, 'right');

      // The colour key for a phase.
      const cx = plot.left + plot.width - 26;
      const cy = plot.top + plot.height - 30;
      for (let k = 0; k < 36; k++) {
        const a0 = (k / 36) * 2 * Math.PI;
        ctx.strokeStyle = phaseColour(a0 + Math.PI / 36);
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(cx, cy, 15, -a0 - (2 * Math.PI) / 36 - 0.02, -a0);
        ctx.stroke();
      }
      label(ctx, 'phase', cx, cy, INK.dim, 'center');
    },
    [sim, tick, connected],
  );

  const change = energy - last.energyBefore;
  const relative = last.energyBefore !== 0 ? Math.abs(change / last.energyBefore) : 0;
  const unchanged = relative < 1e-9;

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-5" style={{ background: INK.background }}>
        <canvas
          ref={mainRef}
          className="h-[380px] w-full cursor-crosshair touch-none sm:h-[500px] lg:col-span-3"
          role="img"
          aria-label={`A ${n} by ${n} lattice with a complex number at each site drawn as a disc coloured by its phase${
            connected ? ', a coloured tick on each link for the phase it carries, and the flux through each square as a heat map underneath' : ''
          }. Energy ${sig(energy, 6)}.`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            const [gx, gy] = toLattice(e);
            if (tool === 'twist' && connected) {
              twistAt(gx, gy);
              return;
            }
            dragging.current = true;
            begin();
            paintAt(gx, gy, 1);
          }}
          onPointerMove={(e) => {
            const [gx, gy] = toLattice(e);
            setHover([gx, gy]);
            if (dragging.current) paintAt(gx, gy, 0.3);
          }}
          onPointerUp={() => {
            dragging.current = false;
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
          onPointerLeave={() => setHover(null)}
        />
        <canvas
          ref={chartRef}
          className="h-[220px] w-full lg:col-span-2 lg:h-[500px]"
          role="img"
          aria-label={`The energy after each action so far; it is now ${sig(energy, 6)}`}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton
            pressed={connected}
            onPressedChange={(on) => {
              begin();
              setConnected(on);
              if (!on) setTool('paint');
              sim.strokeEnergy = energyOf(on);
              record('switch', on);
              finish('switch', on);
            }}
            tone="violet"
          >
            The connection: a phase on every link
          </ToggleButton>
          <ActionButton
            primary
            onClick={() => {
              const rng = makeRng(1000 * run + randomSeed.current++);
              begin();
              gaugeTransform(
                field,
                Float64Array.from({ length: n * n }, () => 2 * Math.PI * (rng.uniform() - 0.5)),
                connected,
              );
              record(null);
              finish('random');
            }}
          >
            Randomise every phase
          </ActionButton>
          <ActionButton onClick={() => reset()}>Reset</ActionButton>
          <OptionGroup
            aria-label="Lattice size"
            options={[
              { value: 12, label: '12 × 12' },
              { value: 20, label: '20 × 20' },
            ]}
            value={size}
            onValueChange={(v) => reset(v as 12 | 20)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Pointer:</span>
          <OptionGroup
            aria-label="What the pointer does"
            options={[
              { value: 'paint', label: 'Paint a phase rotation' },
              { value: 'twist', label: 'Twist one link', tone: 'rose', disabled: !connected },
            ]}
            value={tool}
            onValueChange={setTool}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <LabeledSlider
            label="Rotate every phase together"
            value={dial}
            displayValue={`${Math.round(dial)}°`}
            min={0}
            max={360}
            step={1}
            onValueChange={(v) => {
              begin();
              gaugeTransform(field, new Float64Array(n * n).fill(((v - dial) * Math.PI) / 180), connected);
              setDial(v);
              record(null);
              finish('global');
            }}
          />
          <LabeledSlider
            label="Brush radius (sites)"
            value={radius}
            displayValue={radius.toFixed(1)}
            min={0.6}
            max={5}
            step={0.1}
            onValueChange={setRadius}
          />
          <LabeledSlider
            label="Brush strength"
            value={strength}
            displayValue={`${inPi(strength)} per press`}
            min={-Math.PI}
            max={Math.PI}
            step={0.05}
            onValueChange={setStrength}
          />
          <LabeledSlider
            label="Twist per click"
            value={twist}
            displayValue={inPi(twist * Math.PI)}
            min={-1}
            max={1}
            step={0.05}
            onValueChange={setTwist}
            tone="rose"
            disabled={!connected}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sig(energy, 7)} label={connected ? 'energy Σ |ψ(y) − U ψ(x)|²' : 'energy Σ |ψ(y) − ψ(x)|²'} tone="violet" />
          <DemoStat
            value={last.kind === 'start' || last.kind === 'switch' ? '—' : unchanged ? sig(change, 2) : sig(change, 3)}
            label="change in energy from the last action"
            tone={unchanged ? 'emerald' : 'rose'}
          />
          <DemoStat
            value={!connected || last.kind === 'start' ? '—' : sig(last.fluxChange, 2)}
            label={`largest change in any square’s flux, last action${
              connected && last.kind === 'twist' ? ` (${last.squaresChanged} squares changed)` : ''
            }`}
            tone={last.fluxChange < 1e-9 ? 'emerald' : 'rose'}
          />
          <DemoStat value={connected ? sig(totalFlux(field), 2) : '—'} label="total flux through the torus" tone="amber" />
        </div>

        <DemoCallout tone={last.kind === 'twist' || (!unchanged && last.kind !== 'switch' && last.kind !== 'start') ? 'rose' : 'violet'}>
          {last.kind === 'start' &&
            (connected ? (
              <>
                Each link now carries a phase, and the energy compares ψ at one end of a link with ψ at the other end
                after carrying it along the link. Paint over the lattice, or randomise every phase: the picture changes
                and the readouts do not.
              </>
            ) : (
              <>
                Turn the dial to rotate every phase together and watch the energy: it does not move. Then drag over the
                lattice to rotate some phases and not others.
              </>
            ))}
          {last.kind === 'global' && (
            <>
              Every arrow turned by the same angle, so every difference between neighbours turned with them and kept its
              length. The energy changed by {sig(change, 2)}: rounding error. A global phase cannot be observed.
            </>
          )}
          {(last.kind === 'paint' || last.kind === 'random') &&
            (last.connected ? (
              <>
                You changed the phase at {last.kind === 'random' ? 'every site by a different random angle' : 'the sites under the brush'},
                and every link touching them changed to compensate. The energy moved by {sig(change, 2)} out of{' '}
                {sig(energy, 4)}, and no square’s flux moved by more than {sig(last.fluxChange, 2)}. Two pictures that
                look nothing alike are the same physical state.
              </>
            ) : (
              <>
                Neighbours that used to agree now differ, and the energy went from {sig(last.energyBefore, 4)} to{' '}
                {sig(energy, 4)}. Without the links the theory notices a rotation that varies from place to place, so it
                is not a symmetry. Switch on the connection and try again.
              </>
            ))}
          {last.kind === 'twist' && (
            <>
              A twist is not a gauge transformation: nothing at the two ends changed to match. Flux appeared in{' '}
              {last.squaresChanged} squares, the two that share the link, by {inPi(last.fluxChange)} each with opposite
              signs, and the energy changed by {sig(change, 3)}. This is a different magnetic field, and no repainting
              of phases will remove it.
            </>
          )}
          {last.kind === 'switch' &&
            (last.connected ? (
              <>
                The links are on. The heat map under the lattice is the flux through each square, the sum of the four
                link phases round it. Now paint, or randomise: the arrows and ticks change and the heat map stays
                exactly where it is.
              </>
            ) : (
              <>The links are ignored again: the energy compares neighbouring values of ψ directly.</>
            ))}
        </DemoCallout>

        <DemoNote>
          Lattice units (spacing 1), natural units ħ = c = 1, and a charge of 1. Each disc is a complex number ψ of
          size 1; its colour and needle show its phase (the colour key is in the corner of the chart). Each tick on a
          link is the phase A of U = e<sup>iA</sup> carried by that link, in the same colours. The heat map is the flux through
          each square reduced to between −π and π: amber positive, blue negative. The lattice is a torus: the faded
          row and column repeat the opposite edge, and because every link borders two squares in opposite senses the
          fluxes always sum to zero. The energy here is only the matter field’s hopping energy; the field’s own energy,
          which depends on the flux alone, is left out.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
