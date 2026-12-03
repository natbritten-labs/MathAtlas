'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import {
  AU_KM,
  AU_PER_YEAR_IN_KM_S,
  AU2_PER_YEAR2_IN_MJ,
  GM_SUN,
  VOYAGE_STEP,
  YEAR_DAYS,
  circularPlanetState,
  conicPoints,
  ellipticalPlanetPosition,
  hohmann,
  launchWindows,
  leadAngle,
  nearestTimes,
  newVoyage,
  orbitElements,
  planetByName,
  stepVoyage,
  synodicPeriod,
  wrapAngle,
  type Aim,
  type PlanetData,
  type Voyage,
} from '@/lib/mechanics/orbits';
import { type Vec2, length2, sub2, vec2 } from '@/lib/mechanics/vec';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { BODY_INK, DEG, Key, Legend, SimButtons, type View, clamp, drawSun, line, namedArrow, ring, strokePath, toX, toY, useRedraw } from './shared';

/**
 * A mission planner. The Earth and the target move on circles in one plane,
 * from their real mean longitudes on 1 January 2026; the craft feels only the
 * Sun and is stepped with the fourth-order symplectic method (`stepVoyage`).
 */

type Target = 'Venus' | 'Mars' | 'Jupiter';
const TARGETS: { value: Target; label: string }[] = [
  { value: 'Venus', label: 'Venus' },
  { value: 'Mars', label: 'Mars' },
  { value: 'Jupiter', label: 'Jupiter' },
];
const AIMS: { value: Aim; label: string }[] = [
  { value: 'along', label: 'Burn along the Earth’s motion' },
  { value: 'target', label: 'Point straight at the target' },
];

const EARTH = planetByName('Earth');
const SPAN = 5.2; // years on the timeline
const CATCH = 0.02; // AU: near enough to the planet to make the second burn
const KMS = AU_PER_YEAR_IN_KM_S;

const kms = (v: number, decimals = 2) => `${fixed(v * KMS, decimals)} km/s`;
const millionKm = (au: number) => `${fixed((au * AU_KM) / 1e6, au * AU_KM > 1e7 ? 0 : 2)} million km`;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function dateOf(t: number): string {
  const d = new Date(Date.UTC(2026, 0, 1) + Math.round(t * YEAR_DAYS) * 86400000);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

interface Mission {
  voyage: Voyage;
  trail: Vec2[];
  status: 'flying' | 'arrived' | 'missed';
  aim: Aim;
  burn: number;
  /** Change of velocity needed to match the planet on arrival, AU/yr. */
  secondBurn: number;
}

/** Rounded to a few minutes, so the first render is the same everywhere. */
const windowFor = (target: Target, from = 0.8) => Number(launchWindows(planetByName(target), from, SPAN + 5)[0].toFixed(5));

export function TransferPanel() {
  const [target, setTarget] = useState<Target>('Mars');
  const [depart, setDepart] = useState(() => windowFor('Mars'));
  const [burnScale, setBurnScale] = useState(1);
  const [aim, setAim] = useState<Aim>('along');
  const [showReal, setShowReal] = useState(false);
  const [running, setRunning] = useState(true);
  const [rate, setRate] = useState(1);
  const [tick, redraw] = useRedraw();
  const mission = useRef<Mission | null>(null);
  const carry = useRef(0);

  const planet = planetByName(target);
  const transfer = useMemo(() => hohmann(GM_SUN, EARTH.a, planetByName(target).a), [target]);
  const windows = useMemo(() => launchWindows(planetByName(target), 0, SPAN), [target]);
  const synodic = synodicPeriod(EARTH.a ** 1.5, planet.a ** 1.5);
  const burn = transfer.dv1 * burnScale;

  const m = mission.current;
  const now = m ? m.voyage.launch + m.voyage.t : depart;
  const lead = leadAngle(planet, depart);
  const leadMiss = wrapAngle(lead - transfer.lead);

  const abort = () => {
    mission.current = null;
    carry.current = 0;
    redraw();
  };
  const changeDepart = (t: number) => {
    setDepart(clamp(t, 0, SPAN));
    abort();
  };
  const launch = (at = depart, how = aim) => {
    const voyage = newVoyage(planet, at, burn, how);
    mission.current = { voyage, trail: [vec2(voyage.q[0], voyage.q[1])], status: 'flying', aim: how, burn, secondBurn: 0 };
    carry.current = 0;
    setRunning(true);
    redraw();
  };

  const advance = (dt: number) => {
    const s = mission.current;
    if (!s || s.status === 'missed') return;
    carry.current += (dt * rate * transfer.time) / 8 / VOYAGE_STEP;
    let guard = 0;
    while (carry.current >= 1 && guard++ < 3000) {
      carry.current -= 1;
      if (s.status === 'arrived') {
        // Matched to the planet: ride along with it.
        s.voyage.t += VOYAGE_STEP;
        const state = circularPlanetState(planet, s.voyage.launch + s.voyage.t);
        s.voyage.q = [state.q.x, state.q.y];
        s.voyage.v = [state.v.x, state.v.y];
        if (s.voyage.t > transfer.time * 1.6) {
          carry.current = 0;
          break;
        }
        continue;
      }
      stepVoyage(s.voyage);
      const { q, v } = s.voyage;
      const last = s.trail[s.trail.length - 1];
      if (Math.hypot(q[0] - last.x, q[1] - last.y) > 0.01 * planet.a) s.trail.push(vec2(q[0], q[1]));
      // The second burn is made at the closest approach, if that is near enough.
      if (s.voyage.closest < CATCH && s.voyage.t > s.voyage.closestAt + 1.5 * VOYAGE_STEP) {
        const state = circularPlanetState(planet, s.voyage.launch + s.voyage.t);
        s.secondBurn = Math.hypot(v[0] - state.v.x, v[1] - state.v.y);
        s.status = 'arrived';
        s.trail.push(state.q);
      } else if (s.voyage.t > transfer.time * 1.45) {
        s.status = 'missed';
        break;
      }
    }
    if (guard >= 3000) carry.current = 0;
    redraw();
  };
  useAnimationLoop(advance, running);

  const craft = m ? { q: vec2(m.voyage.q[0], m.voyage.q[1]), v: vec2(m.voyage.v[0], m.voyage.v[1]) } : circularPlanetState(EARTH, depart);
  const craftR = length2(craft.q);
  const craftSpeed = length2(craft.v);
  const energyOf = (r: number, v: number) => (v * v) / 2 - GM_SUN / r;
  const craftEnergy = energyOf(craftR, craftSpeed);
  const planetNow = circularPlanetState(planet, now);
  const gap = length2(sub2(craft.q, planetNow.q));

  const mapRef = useCanvas(
    (ctx, width, height) => {
      const reach = Math.max(EARTH.a, planet.a) * 1.12;
      const view: View = { cx: width / 2, cy: height / 2, scale: Math.min(width, height) / 2 / reach };
      drawSun(ctx, view.cx, view.cy, target === 'Jupiter' ? 4 : 7);
      for (const p of [EARTH, planet]) {
        ring(ctx, view.cx, view.cy, p.a * view.scale, BODY_INK[p.name] + '88', 1.25);
        if (showReal) {
          const real: Vec2[] = [];
          for (let i = 0; i <= 180; i++) real.push(ellipticalPlanetPosition(p, (p.a ** 1.5 * i) / 180));
          strokePath(ctx, view, real, BODY_INK[p.name], 1, [2, 4]);
        }
      }
      // The half-ellipse of the Hohmann transfer, and where the target will be on arrival.
      const start = circularPlanetState(EARTH, m ? m.voyage.launch : depart);
      const el = orbitElements(GM_SUN, [start.q.x, start.q.y], [start.v.x * (transfer.departSpeed / transfer.v1), start.v.y * (transfer.departSpeed / transfer.v1)]);
      const all = conicPoints(el, 1e6, 240);
      const outward = transfer.dv1 > 0;
      const half = outward ? all.slice(120) : [...all.slice(0, 121)];
      ctx.globalAlpha = 0.8;
      strokePath(ctx, view, half, INK.exact, 1.5, [6, 5]);
      ctx.globalAlpha = 1;
      const arrival = circularPlanetState(planet, (m ? m.voyage.launch : depart) + transfer.time);
      ring(ctx, toX(view, arrival.q), toY(view, arrival.q), 9, BODY_INK[planet.name], 1.5, [3, 3]);
      if (!m) label(ctx, `${planet.name} then`, toX(view, arrival.q), toY(view, arrival.q) - 17, INK.dim, 'center');
      if (!m) {
        // The lead angle.
        const a0 = Math.atan2(start.q.y, start.q.x);
        line(ctx, view.cx, view.cy, toX(view, start.q), toY(view, start.q), INK.muted, 1, [2, 4]);
        line(ctx, view.cx, view.cy, toX(view, planetNow.q), toY(view, planetNow.q), INK.muted, 1, [2, 4]);
        ctx.strokeStyle = Math.abs(leadMiss) < 2 * DEG ? INK.conserved : INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(view.cx, view.cy, 30, -a0, -(a0 + lead), lead > 0);
        ctx.stroke();
        label(ctx, `${fixed(lead / DEG, 0)}°`, view.cx + 46 * Math.cos(a0 + lead / 2), view.cy - 46 * Math.sin(a0 + lead / 2), INK.text, 'center');
      }
      const earthNow = circularPlanetState(EARTH, now);
      for (const [p, q] of [
        [EARTH, earthNow.q],
        [planet, planetNow.q],
      ] as [PlanetData, Vec2][]) {
        disc(ctx, toX(view, q), toY(view, q), p.name === 'Jupiter' ? 9 : 7, BODY_INK[p.name]);
        label(ctx, p.name, toX(view, q) + 11, toY(view, q) + 12, BODY_INK[p.name]);
        if (showReal) {
          const real = ellipticalPlanetPosition(p, now);
          ring(ctx, toX(view, real), toY(view, real), 6, BODY_INK[p.name], 1.5);
        }
      }
      if (m) {
        strokePath(ctx, view, m.status === 'arrived' ? m.trail : [...m.trail, craft.q], INK.body, 2.25);
        if (m.status === 'missed') line(ctx, toX(view, craft.q), toY(view, craft.q), toX(view, planetNow.q), toY(view, planetNow.q), INK.heat, 1.25, [4, 4]);
      }
      const cx = toX(view, craft.q);
      const cy = toY(view, craft.q);
      const k = 50 / transfer.v1;
      namedArrow(ctx, cx, cy, craft.v.x * k, -craft.v.y * k, INK.velocity, kms(craftSpeed, 1), 2.5);
      if (!m) {
        // The kick, at the end of the Earth's own velocity; not to the same scale.
        const direction = aim === 'along' ? { x: craft.v.x / craftSpeed, y: craft.v.y / craftSpeed } : (() => {
          const d = sub2(planetNow.q, craft.q);
          const l = length2(d) || 1;
          return { x: d.x / l, y: d.y / l };
        })();
        const size = (aim === 'along' ? Math.sign(burn) : 1) * 34;
        namedArrow(ctx, cx, cy, direction.x * size, -direction.y * size, INK.force, 'kick', 3.5);
      }
      disc(ctx, cx, cy, 4.5, INK.body);
      label(ctx, dateOf(now), 10, 14, INK.text);
      if (m) label(ctx, `day ${fixed(m.voyage.t * YEAR_DAYS, 0)} of the flight`, 10, 30, INK.dim);
    },
    [tick, target, depart, burnScale, aim, showReal],
  );

  const energyRef = useCanvas(
    (ctx, width, height) => {
      const lo = Math.min(EARTH.a, planet.a);
      const hi = Math.max(EARTH.a, planet.a);
      const scale = AU2_PER_YEAR2_IN_MJ;
      const bottom = (-GM_SUN / (lo * 0.9)) * scale;
      const plot = makePlot(width, height, [0, hi * 1.18], [bottom, 0], { left: 64, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, hi * 1.18, 5), niceTicks(bottom, 0, 5), {
        xLabel: 'distance from the Sun (AU)',
        yLabel: 'energy per kg (MJ)',
        fmtY: (v) => fixed(v, 0),
      });
      const curve: [number, number][] = [];
      for (let i = 1; i <= 300; i++) curve.push([(hi * 1.18 * i) / 300, ((-GM_SUN * 300) / (hi * 1.18 * i)) * scale]);
      drawCurve(ctx, plot, curve, INK.potential, 2);
      const e1 = (-GM_SUN / (2 * EARTH.a)) * scale;
      const e2 = (-GM_SUN / (2 * planet.a)) * scale;
      const et = (-GM_SUN / (2 * transfer.a)) * scale;
      // Each level is drawn over the distances the orbit covers.
      disc(ctx, plot.x(EARTH.a), plot.y(e1), 4.5, BODY_INK.Earth);
      disc(ctx, plot.x(planet.a), plot.y(e2), 4.5, BODY_INK[planet.name]);
      line(ctx, plot.x(lo), plot.y(et), plot.x(hi), plot.y(et), INK.exact, 1.75, [6, 4]);
      line(ctx, plot.x(EARTH.a), plot.y(e1), plot.x(EARTH.a), plot.y(et), INK.force, 3);
      line(ctx, plot.x(planet.a), plot.y(et), plot.x(planet.a), plot.y(e2), INK.force, 3);
      const inner = planet.a < EARTH.a;
      label(ctx, 'Earth’s orbit', plot.x(EARTH.a) - (inner ? 0 : 7), plot.y(e1) + (inner ? -15 : 8), BODY_INK.Earth, inner ? 'center' : 'right');
      label(ctx, `${planet.name}’s orbit`, plot.x(planet.a) + (inner ? -6 : 0), plot.y(e2) + (inner ? 14 : -13), BODY_INK[planet.name], 'center');
      label(ctx, 'transfer', plot.x((lo + hi) / 2), plot.y(et) - 9, INK.exact, 'center');
      if (craftR < hi * 1.18) {
        const u = (-GM_SUN / craftR) * scale;
        line(ctx, plot.x(craftR), plot.y(craftEnergy * scale), plot.x(craftR), plot.y(Math.max(bottom, u)), INK.kinetic, 3);
        disc(ctx, plot.x(craftR), plot.y(craftEnergy * scale), 5.5, INK.body);
      }
    },
    [tick, target, depart, burnScale],
  );

  const timelineRef = useCanvas(
    (ctx, width, height) => {
      const left = 14;
      const w = width - 28;
      const px = (t: number) => left + (t / SPAN) * w;
      const mid = height / 2 - 2;
      ctx.fillStyle = INK.grid;
      ctx.fillRect(left, mid - 5, w, 10);
      for (let y = 0; y <= 5; y++) {
        const x = px(y);
        line(ctx, x, mid - 9, x, mid + 9, INK.axis, 1);
        if (x + 34 < width) label(ctx, String(2026 + y), x + 3, mid + 18, INK.dim, 'left');
      }
      for (const t of windows) {
        ctx.fillStyle = INK.conserved;
        ctx.fillRect(px(t) - 4, mid - 10, 8, 20);
        label(ctx, 'window', clamp(px(t), 34, width - 34), mid - 18, INK.conserved, 'center');
      }
      disc(ctx, px(depart), mid, 7, INK.accent);
      if (m) disc(ctx, px(Math.min(SPAN, now)), mid, 4, INK.text);
    },
    [tick, depart, target],
  );
  const dragging = useRef(false);
  const onTimeline = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointerdown') {
      e.currentTarget.setPointerCapture(e.pointerId);
      dragging.current = true;
    }
    if (!dragging.current) return;
    const [mx] = pointerPos(e);
    changeDepart(((mx - 14) / (e.currentTarget.clientWidth - 28)) * SPAN);
  };

  const nextWindow = windows.find((t) => t > depart + 1 / YEAR_DAYS) ?? windows[0];
  const meetings = nearestTimes(planet, 0, SPAN);
  const nearest = meetings.find((t) => t > depart) ?? meetings[0];

  return (
    <>
      <div style={{ background: INK.background }}>
        <div className="grid md:grid-cols-[1.4fr_1fr]">
          <canvas
            ref={mapRef}
            className="h-[380px] w-full"
            role="img"
            aria-label={`The orbits of the Earth and ${planet.name} from above, with the spacecraft, its path and the transfer ellipse`}
          />
          <canvas
            ref={energyRef}
            className="h-[260px] w-full md:h-[380px]"
            role="img"
            aria-label={`Energy against distance from the Sun: the levels of the Earth’s orbit, the transfer ellipse and ${planet.name}’s orbit, with the craft’s kinetic energy as the gap above the potential`}
          />
        </div>
        <canvas
          ref={timelineRef}
          className="h-[70px] w-full cursor-ew-resize touch-none"
          role="img"
          aria-label={`Timeline of departure dates with launch windows marked. Departure: ${dateOf(depart)}`}
          onPointerDown={onTimeline}
          onPointerMove={onTimeline}
          onPointerUp={() => {
            dragging.current = false;
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={TARGETS}
            value={target}
            onValueChange={(value) => {
              setTarget(value);
              setBurnScale(1);
              setDepart(windowFor(value, 0.5));
              abort();
            }}
            aria-label="Destination"
          />
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(1 / 12)} rate={rate} onRate={setRate}>
            <ActionButton primary onClick={() => launch()}>
              Launch
            </ActionButton>
            <ActionButton onClick={abort}>Back to the launch pad</ActionButton>
          </SimButtons>
        </div>
        <LabeledSlider
          label="Departure date"
          value={depart}
          displayValue={dateOf(depart)}
          min={0}
          max={SPAN}
          step={1 / YEAR_DAYS}
          onValueChange={changeDepart}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            onClick={() => {
              setAim('along');
              setBurnScale(1);
              changeDepart(nextWindow);
            }}
          >
            Next launch window
          </ActionButton>
          <ActionButton onClick={() => changeDepart(depart + 60 / YEAR_DAYS)}>60 days later</ActionButton>
          <ActionButton
            onClick={() => {
              setAim('target');
              changeDepart(nearest);
            }}
          >
            When {target} is nearest, point straight at it
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <OptionGroup
              options={AIMS}
              value={aim}
              onValueChange={(value) => {
                setAim(value);
                abort();
              }}
              aria-label="Direction of the first burn"
            />
          </div>
          <LabeledSlider
            label="First burn"
            value={burnScale}
            displayValue={`${fixed(Math.abs(burn) * KMS, 2)} km/s${burn < 0 && aim === 'along' ? ' backwards' : ''}${burnScale === 1 ? ' (Hohmann)' : ''}`}
            min={0.6}
            max={1.4}
            step={0.01}
            onValueChange={(value) => {
              setBurnScale(value);
              abort();
            }}
          />
        </div>
        <ToggleButton pressed={showReal} onPressedChange={setShowReal}>
          Show the real, eccentric orbits
        </ToggleButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={kms(craftSpeed, 3)} label={`craft’s speed, ${fixed(craftR, 3)} AU from the Sun`} tone="blue" />
          <DemoStat value={`${fixed(craftEnergy * AU2_PER_YEAR2_IN_MJ, 3)} MJ`} label="craft’s energy per kg: constant while coasting" tone="emerald" />
          <DemoStat value={m ? millionKm(m.voyage.closest) : millionKm(gap)} label={m ? `closest approach to ${target} so far` : `from the Earth to ${target} now`} tone="orange" />
          <DemoStat
            value={`${fixed(lead / DEG, 1)}°`}
            label={`${target}’s lead at launch (needed: ${fixed(transfer.lead / DEG, 1)}°)`}
            tone={Math.abs(leadMiss) < 2 * DEG ? 'emerald' : 'rose'}
          />
        </div>
        <DemoCallout tone={m?.status === 'missed' ? 'rose' : m?.status === 'arrived' ? 'emerald' : undefined}>
          {!m && Math.abs(leadMiss) < 2 * DEG && aim === 'along' && burnScale === 1 && (
            <>The launch window is open: {target} will be at the far end of the ellipse when the craft gets there. Press Launch.</>
          )}
          {!m && (Math.abs(leadMiss) >= 2 * DEG || burnScale !== 1) && aim === 'along' && (
            <>
              Launched now, the craft would reach {target}’s orbit and find {target} somewhere else: it is {fixed(Math.abs(leadMiss) / DEG, 0)}° from where it
              should be. You can launch anyway and see.
            </>
          )}
          {!m && aim === 'target' && (
            <>
              The craft is already moving sideways at {kms(transfer.v1, 1)} because the Earth is, and the kick is added to that. Press Launch to see where it
              really goes. {target === 'Mars' && <>At the Hohmann window Mars happens to lie almost straight ahead along the Earth’s motion, so there the two burns nearly agree.</>}
            </>
          )}
          {m?.status === 'flying' && (
            <>
              Coasting, engines off. {transfer.dv1 > 0 ? 'Climbing away from the Sun the craft slows down.' : 'Falling towards the Sun the craft speeds up.'} It has{' '}
              {fixed(Math.max(0, transfer.time - m.voyage.t) * YEAR_DAYS, 0)} days to go.
            </>
          )}
          {m?.status === 'arrived' && (
            <>
              Arrived on day {fixed(m.voyage.closestAt * YEAR_DAYS, 0)}. The craft was moving at {kms(transfer.arriveSpeed, 1)} on the planned ellipse and {target} at{' '}
              {kms(transfer.v2, 1)}; a second burn of {kms(m.secondBurn)} matches them (plan: {kms(Math.abs(transfer.dv2))}).{' '}
              {transfer.dv1 > 0
                ? 'Two burns, both speeding the craft up, and it ends up moving more slowly than the Earth it left.'
                : 'Two burns, both slowing the craft down, and it ends up moving faster than the Earth it left.'}
            </>
          )}
          {m?.status === 'missed' && (
            <>
              Missed. The craft came no nearer to {target} than {millionKm(m.voyage.closest)}, on day {fixed(m.voyage.closestAt * YEAR_DAYS, 0)}.{' '}
              {m.aim === 'target' && m.burn !== 0 && <>Pointing at the target does not work, because you keep the Earth’s sideways speed.</>}
            </>
          )}
        </DemoCallout>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[560px] text-left font-mono text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">from the Earth’s orbit to</th>
                <th className="py-1 pr-3 font-normal">first burn</th>
                <th className="py-1 pr-3 font-normal">second burn</th>
                <th className="py-1 pr-3 font-normal">total Δv</th>
                <th className="py-1 pr-3 font-normal">travel time</th>
                <th className="py-1 pr-3 font-normal">lead at launch</th>
                <th className="py-1 font-normal">window every</th>
              </tr>
            </thead>
            <tbody>
              {TARGETS.map(({ value }) => {
                const p = planetByName(value);
                const h = hohmann(GM_SUN, EARTH.a, p.a);
                return (
                  <tr key={value} className="border-t border-border/50">
                    <td className="py-1 pr-3 font-sans">{value}</td>
                    <td className="py-1 pr-3">{fixed(h.dv1 * KMS, 2)} km/s</td>
                    <td className="py-1 pr-3">{fixed(h.dv2 * KMS, 2)} km/s</td>
                    <td className="py-1 pr-3">{fixed((Math.abs(h.dv1) + Math.abs(h.dv2)) * KMS, 2)} km/s</td>
                    <td className="py-1 pr-3">{fixed(h.time * YEAR_DAYS, 0)} days</td>
                    <td className="py-1 pr-3">{fixed(h.lead / DEG, 1)}°</td>
                    <td className="py-1">{fixed(synodicPeriod(EARTH.a ** 1.5, p.a ** 1.5) * YEAR_DAYS, 0)} days</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="space-y-1 overflow-x-auto whitespace-nowrap font-mono text-xs text-muted-foreground">
          <p>
            a = (r<sub>1</sub> + r<sub>2</sub>)/2 = {fixed(transfer.a, 4)} AU
          </p>
          <p>
            Δv<sub>1</sub> = √(GM(2/r<sub>1</sub> − 1/a)) − √(GM/r<sub>1</sub>) = {fixed(transfer.departSpeed * KMS, 2)} − {fixed(transfer.v1 * KMS, 2)} ={' '}
            <span className="text-foreground">{kms(transfer.dv1)}</span>
          </p>
          <p>
            Δv<sub>2</sub> = √(GM/r<sub>2</sub>) − √(GM(2/r<sub>2</sub> − 1/a)) = {fixed(transfer.v2 * KMS, 2)} − {fixed(transfer.arriveSpeed * KMS, 2)} ={' '}
            <span className="text-foreground">{kms(transfer.dv2)}</span>
          </p>
          <p>
            time = ½ × a<sup>3/2</sup> = {fixed(transfer.time, 4)} years = <span className="text-foreground">{fixed(transfer.time * YEAR_DAYS, 1)} days</span>
          </p>
          <p>
            lead = 180° − 360° × time/T<sub>2</sub> = <span className="text-foreground">{fixed(transfer.lead / DEG, 1)}°</span>, again after 1/|1/T<sub>1</sub> − 1/T
            <sub>2</sub>| = <span className="text-foreground">{fixed(synodic * YEAR_DAYS, 1)} days</span>
          </p>
        </div>
        <Legend>
          <Key colour={INK.body}>craft and its path</Key>
          <Key colour={INK.exact} dashed>
            planned transfer
          </Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.force}>kick; a burn, on the energy graph</Key>
          <Key colour={INK.potential}>potential energy, −GM/r</Key>
          <Key colour={INK.kinetic}>kinetic energy: the gap</Key>
        </Legend>
        <DemoNote>
          The planets go round in circles in one plane, from their real average positions on 1 January 2026, so the windows here can be weeks from the real
          ones; the dotted orbits show the true ellipses, with a ring where each planet really is. The craft feels only the Sun: the pulls of the Earth and of{' '}
          {target} are left out, and climbing away from the Earth costs fuel on top of these figures. The kick arrow is not to the velocity scale. The second burn is
          made if the craft comes within {CATCH} AU (3 million km) of the planet.
        </DemoNote>
      </DemoControls>
    </>
  );
}
