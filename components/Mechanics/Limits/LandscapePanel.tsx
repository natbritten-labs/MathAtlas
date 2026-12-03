'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { sig } from '@/components/QFT/Vacuum/plot';
import { MECHANICS_PAGES } from '@/lib/classical-mechanics-config';
import {
  CATALOGUE,
  DEFAULT_TOLERANCE,
  LIGHT,
  type Regime,
  classify,
  lumpCompactness,
  lumpMass,
  mapNumbers,
  momentumFromBeta,
  quantumBoundary,
  speedAtError,
} from '@/lib/mechanics/limits';
import { INK, disc, drawAxes, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, line, plotCurve, ring } from '../Action/shared';
import { LessonLink } from './IdeasPanels';
import { LINK, horizontalAt, power, speedText } from './shared';

/**
 * Size across, speed (or compactness) up, real systems as points. The shaded
 * regions are where Newton's error passes the reader's tolerance.
 */

const REGIME_INK: Record<Regime, string> = {
  classical: INK.body,
  relativistic: INK.velocity,
  quantum: '#e879f9',
  field: '#f8fafc',
};
const REGIME_NAME: Record<Regime, string> = {
  classical: 'classical mechanics',
  relativistic: 'relativistic mechanics',
  quantum: 'quantum mechanics',
  field: 'quantum field theory',
};
const GR_INK = '#facc15';

const X0 = -19;
const X1 = 27;
const SPEED_MIN = -14;
const COMPACT_MIN = -42;

type Axis = 'speed' | 'compact';
type Mass = 'lump' | 'own';

const TOLERANCES = [
  { value: -2, label: '1%' },
  { value: -4, label: '10^{−4}' },
  { value: -6, label: '10^{−6}' },
  { value: -12, label: '10^{−12}' },
];

/** Lessons that at least one object uses, in order. */
const LESSON_FILTERS = MECHANICS_PAGES.filter((p) => CATALOGUE.some((c) => c.lessons.includes(p.slug)));

/** Short names for the chart. */
const TAG: Record<string, string> = {
  'lhc-collision': 'Higgs at the LHC',
  'lhc-ring': 'LHC proton',
  hydrogen: 'electron in H',
  c60: 'C₆₀',
  cluster: 'Na cluster',
  bacterium: 'bacterium',
  cricket: 'cricket ball',
  car: 'car',
  airliner: 'airliner',
  iss: 'ISS',
  gps: 'GPS',
  moon: 'Moon',
  mercury: 'Mercury',
  parker: 'Parker probe',
  galaxy: 'Galaxy',
  s2: 'S2',
  surface: 'neutron star',
  pulsar: 'pulsar',
};
/** Where each name goes: pixel offset and alignment. */
const OFFSET: Record<string, [number, number, CanvasTextAlign]> = {
  'lhc-collision': [6, 14, 'left'],
  'lhc-ring': [-9, 12, 'right'],
  c60: [-8, 0, 'right'],
  cluster: [9, 6, 'left'],
  cricket: [-9, 2, 'right'],
  car: [9, 6, 'left'],
  airliner: [9, -2, 'left'],
  iss: [-9, 4, 'right'],
  mercury: [10, -4, 'left'],
  moon: [10, 8, 'left'],
  gps: [10, 8, 'left'],
  parker: [-9, 0, 'right'],
  surface: [12, 9, 'left'],
  pulsar: [12, -6, 'left'],
};

export function LandscapePanel() {
  const [axis, setAxis] = useState<Axis>('speed');
  const [logTol, setLogTol] = useState(Math.log10(DEFAULT_TOLERANCE));
  const [id, setId] = useState<string | null>('hydrogen');
  const [massMode, setMassMode] = useState<Mass>('lump');
  const [lesson, setLesson] = useState('all');

  const tolerance = 10 ** logTol;
  const entry = CATALOGUE.find((c) => c.id === id) ?? null;
  const numbers = entry ? mapNumbers(entry) : null;
  const verdict = numbers ? classify(numbers, tolerance) : null;
  const ownMass = massMode === 'own' && entry !== null;

  const places = useMemo(() => CATALOGUE.map((c) => ({ entry: c, numbers: mapNumbers(c) })), []);
  const tally = places.filter((q) => {
    const c = classify(q.numbers, tolerance);
    return c.regime === 'classical' && !c.strongGravity;
  }).length;

  const plotOf = (width: number, height: number) =>
    makePlot(width, height, [X0, X1], axis === 'speed' ? [SPEED_MIN, 0.8] : [COMPACT_MIN, 2], {
      left: 54,
      right: 12,
      top: 12,
      bottom: 38,
    });
  const yOf = (n: ReturnType<typeof mapNumbers>) => Math.log10(axis === 'speed' ? n.beta : n.compact);

  const mapRef = useCanvas(
    (ctx, width, height) => {
      const plot = plotOf(width, height);
      const { left, top, width: w, height: h } = plot;
      const bottom = top + h;
      const narrow = width < 520;
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, top, w, h);
      ctx.clip();
      const region = (colour: string, alpha: string) => {
        ctx.fillStyle = `${colour}${alpha}`;
      };
      const marks: [string, number, number, string][] = [];
      if (axis === 'speed') {
        const fast = Math.log10(speedAtError('kinetic', Math.min(0.49, tolerance)));
        const yFast = plot.y(fast);
        const yLight = plot.y(0);
        region(INK.body, '14');
        ctx.fillRect(left, yFast, w, bottom - yFast);
        region(INK.velocity, '26');
        ctx.fillRect(left, yLight, w, yFast - yLight);
        // The quantum side: everything left of and below the boundary for the chosen mass.
        ctx.beginPath();
        ctx.moveTo(left, yLight);
        const edge: [number, number][] = [];
        for (let i = 0; i <= 300; i++) {
          const u = X0 + ((X1 - X0) * i) / 300;
          const size = 10 ** u;
          const mass = ownMass && entry ? entry.mass : lumpMass(size);
          const b = Math.max(SPEED_MIN - 1, Math.log10(quantumBoundary(mass, size, tolerance)));
          edge.push([u, b]);
          ctx.lineTo(plot.x(u), Math.max(yLight, plot.y(b)));
        }
        ctx.lineTo(plot.x(X1), bottom + 2);
        ctx.lineTo(left, bottom + 2);
        ctx.closePath();
        region('#e879f9', '30');
        ctx.fill();
        region('#05050f', 'ff');
        ctx.fillRect(left, top, w, yLight - top);
        line(ctx, left, yLight, left + w, yLight, '#fde68a', 1.5);
        line(ctx, left, yFast, left + w, yFast, INK.velocity, 1.5, [5, 4]);
        plotCurve(ctx, plot, edge, '#e879f9', 1.5, [5, 4]);
        // Regions named where they have room.
        const quantumAtMiddle = edge.filter(([, b]) => b > -6).length;
        const qx = quantumAtMiddle ? edge[Math.max(0, quantumAtMiddle - 1)][0] : null;
        if (qx !== null && qx > X0 + 3) {
          marks.push([narrow ? 'QUANTUM' : 'QUANTUM MECHANICS', plot.x((X0 + qx) / 2), plot.y(-9), '#e879f9']);
          if (yFast - yLight > 16) marks.push(['QFT', plot.x((X0 + Math.min(qx, 0)) / 2 - 1), (yFast + yLight) / 2, '#f8fafc']);
        }
        marks.push([narrow ? 'CLASSICAL' : 'CLASSICAL MECHANICS', plot.x(13), plot.y(-11), INK.body]);
        if (yFast - yLight > 16) marks.push(['RELATIVISTIC', plot.x(narrow ? 13 : 9.2), (yFast + yLight) / 2, INK.velocity]);
      } else {
        const yTol = plot.y(Math.log10(Math.min(0.5, tolerance)));
        const yHole = plot.y(Math.log10(0.5));
        region(INK.body, '14');
        ctx.fillRect(left, yTol, w, bottom - yTol);
        region(GR_INK, '24');
        ctx.fillRect(left, yHole, w, yTol - yHole);
        region('#000000', 'ff');
        ctx.fillRect(left, top, w, yHole - top);
        line(ctx, left, yTol, left + w, yTol, GR_INK, 1.5, [5, 4]);
        line(ctx, left, yHole, left + w, yHole, INK.text, 1.5);
        marks.push(['inside a black hole', left + w / 2, (top + yHole) / 2, INK.dim]);
        marks.push(['GENERAL RELATIVITY', plot.x(-6), (yTol + yHole) / 2, GR_INK]);
        marks.push(['NEWTON’S GRAVITY IS ENOUGH', plot.x(narrow ? 4 : -4), plot.y(-30), INK.body]);
        const lump: [number, number][] = [];
        for (let i = 0; i <= 60; i++) {
          const u = X0 + ((X1 - X0) * i) / 60;
          lump.push([u, Math.log10(lumpCompactness(10 ** u))]);
        }
        plotCurve(ctx, plot, lump, INK.muted, 1.5, [2, 4]);
        label(ctx, 'in the Earth’s gravity', plot.x(-18), plot.y(Math.log10(places[0].numbers.compact)) + 16, INK.dim);
        label(ctx, 'a ball of water of this radius', plot.x(0), plot.y(Math.log10(lumpCompactness(1))) + 22, INK.dim);
      }
      ctx.restore();
      drawAxes(ctx, plot, narrow ? [-15, -5, 5, 15, 25] : [-15, -10, -5, 0, 5, 10, 15, 20, 25], axis === 'speed' ? [-12, -9, -6, -3, 0] : [-40, -30, -20, -10, 0], {
        xLabel: 'size, metres',
        yLabel: axis === 'speed' ? 'speed, as a fraction of c' : 'compactness, GM/rc^2',
        fmtX: (v) => (v === 0 ? '1' : power(v)),
        fmtY: (v) => (v === 0 ? '1' : power(v)),
      });
      for (const [text, x, y, colour] of marks) {
        ctx.save();
        ctx.globalAlpha = 0.75;
        ctx.font = '600 11px ui-sans-serif, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = colour;
        ctx.fillText(text, x, y);
        ctx.restore();
      }
      if (axis === 'speed') label(ctx, 'c', plot.x(X1) - 10, plot.y(0) - 8, '#fde68a');
      for (const { entry: c, numbers: n } of places) {
        const x = plot.x(Math.log10(c.length));
        const y = plot.y(yOf(n));
        const v = classify(n, tolerance);
        const on = lesson === 'all' || c.lessons.includes(lesson);
        ctx.save();
        ctx.globalAlpha = on ? 1 : 0.18;
        disc(ctx, x, y, c.id === id ? 7 : 5, REGIME_INK[v.regime]);
        if (v.strongGravity) ring(ctx, x, y, c.id === id ? 10 : 8, GR_INK, 2);
        if (c.id === id) ring(ctx, x, y, 12, INK.text, 1.5);
        // On the gravity chart everything at the Earth's surface lies in one row, named once.
        const earthly = axis === 'compact' && (c.gravityOf === CATALOGUE[0].gravityOf || c.id === 'iss');
        const inRow = earthly && c.id !== id;
        if (!inRow && (!narrow || c.id === id || (lesson !== 'all' && on))) {
          const [ox, oy, align] = OFFSET[c.id] ?? [13, 0, 'left'];
          label(ctx, TAG[c.id] ?? c.name, x + ox, earthly ? y - 18 : y + oy, c.id === id ? INK.text : INK.dim, align);
        }
        ctx.restore();
      }
      if (entry && axis === 'speed') horizontalAt(ctx, plot, Math.log10(places.find((q) => q.entry.id === id)?.numbers.beta ?? 1), INK.grid);
    },
    [axis, logTol, id, massMode, lesson],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const plot = plotOf(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    let best = 26;
    let found: string | null = null;
    for (const { entry: c, numbers: n } of places) {
      const d = Math.hypot(plot.x(Math.log10(c.length)) - px, plot.y(yOf(n)) - py);
      if (d < best) {
        best = d;
        found = c.id;
      }
    }
    if (found) setId(found);
  };

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={mapRef}
          className="h-[440px] w-full cursor-pointer"
          role="img"
          aria-label="Real systems plotted by size and speed, with the regions where each theory is needed at the chosen tolerance. Tap a point for its details, or use the list below."
          onPointerDown={pick}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={[
              { value: 'speed', label: 'Speed against size' },
              { value: 'compact', label: 'Gravity against size' },
            ]}
            value={axis}
            onValueChange={(a: Axis) => setAxis(a)}
            aria-label="Vertical axis"
          />
          <OptionGroup options={TOLERANCES} value={Math.round(logTol * 10) / 10} onValueChange={setLogTol} aria-label="Tolerance presets" />
        </div>
        <LabeledSlider
          label="How accurate must the answer be?"
          value={logTol}
          displayValue={`within ${sig(tolerance, 1)}`}
          min={-14}
          max={-1}
          step={0.1}
          onValueChange={setLogTol}
        />
        <div className="flex flex-wrap gap-3">
          <label className="flex min-w-0 flex-1 basis-56 flex-col gap-1 text-xs text-muted-foreground">
            Object
            <select
              className="rounded-md border bg-background px-2 py-1.5 text-sm text-foreground"
              value={id ?? ''}
              onChange={(e) => setId(e.target.value || null)}
            >
              <option value="">Choose one, or tap a point</option>
              {CATALOGUE.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-w-0 flex-1 basis-56 flex-col gap-1 text-xs text-muted-foreground">
            Highlight what a lesson of this module describes
            <select
              className="rounded-md border bg-background px-2 py-1.5 text-sm text-foreground"
              value={lesson}
              onChange={(e) => setLesson(e.target.value)}
            >
              <option value="all">All of them</option>
              {LESSON_FILTERS.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
        </div>
        {axis === 'speed' && (
          <OptionGroup
            options={[
              { value: 'lump', label: 'Quantum edge for ordinary matter of each size' },
              { value: 'own', label: entry ? 'Quantum edge for this object’s mass' : 'Quantum edge for the chosen object’s mass', disabled: !entry },
            ]}
            value={ownMass ? 'own' : 'lump'}
            onValueChange={(m: Mass) => setMassMode(m)}
            aria-label="Mass used for the quantum boundary"
            itemClassName="h-auto whitespace-normal py-1 text-left"
          />
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${tally} of ${CATALOGUE.length}`} label="objects that Newton describes to this accuracy" tone="orange" />
          <DemoStat value={numbers ? sig(numbers.fast, 2) : '—'} label="too fast? error of ½mv²" tone="blue" alarming={!!numbers && numbers.fast > tolerance} />
          <DemoStat value={numbers ? sig(numbers.small, 2) : '—'} label="too small? ħ ÷ (momentum × size)" tone="fuchsia" alarming={!!numbers && numbers.small > tolerance} />
          <DemoStat value={numbers ? sig(numbers.compact, 2) : '—'} label="gravity too strong? GM/rc²" tone="amber" alarming={!!numbers && numbers.compact > tolerance} />
        </div>
        {entry && numbers && verdict ? (
          <DemoCallout>
            <span className="block font-semibold">
              {entry.name}:{' '}
              <span style={{ color: REGIME_INK[verdict.regime] }}>{REGIME_NAME[verdict.regime]}</span>
              {verdict.strongGravity && <span style={{ color: GR_INK }}> with general relativity</span>}, to within {sig(tolerance, 1)}
            </span>
            <span className="mt-1 block">{entry.why}</span>
            <span className="mt-2 block text-xs text-muted-foreground">
              Mass {sig(entry.mass, 3)} kg. Size {sig(entry.length, 3)} m ({entry.lengthOf}). Speed {speedText(momentumFromBeta(entry.speed / LIGHT))} (
              {entry.speedOf}). Gravity: {entry.gravityOf}. Lessons:{' '}
              {entry.lessons.map((slug, i) => (
                <React.Fragment key={slug}>
                  {i > 0 && ', '}
                  <LessonLink slug={slug} />
                </React.Fragment>
              ))}
              . Source:{' '}
              <a href={entry.source} className={LINK} target="_blank" rel="noopener noreferrer">
                {entry.sourceName}
              </a>
              .
            </span>
          </DemoCallout>
        ) : (
          <DemoCallout>
            Tap a point to see which theory it needs, and why. Then tighten the accuracy: the classical region shrinks from every side. Where
            classical mechanics ends depends on how closely you look.
          </DemoCallout>
        )}
        <Legend>
          {(Object.keys(REGIME_INK) as Regime[]).map((r) => (
            <Key key={r} colour={REGIME_INK[r]}>
              {REGIME_NAME[r]}
            </Key>
          ))}
          <Key colour={GR_INK}>ringed: general relativity needed</Key>
        </Legend>
        <DemoNote>
          Each point is coloured by its own three numbers. Too fast means the error of ½mv²; too small means that the motion contains few
          quanta of action, measured by ħ divided by momentum times size. That is an order-of-magnitude guide and not an exact error: an
          experiment designed to see interference can find it sooner. The quantum edge on the chart needs a mass, so it is drawn either for
          matter as dense as water or for the chosen object, and a point can be on the other side of the edge drawn for something else. The
          speed edge is where ½mv² passes the tolerance. GM/rc² is about the fraction by which clocks run slow: 7 × 10⁻¹⁰ at the Earth’s
          surface, so at that level everything on the Earth needs general relativity to be timed.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
