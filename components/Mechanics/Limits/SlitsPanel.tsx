'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { sig } from '@/components/QFT/Vacuum/plot';
import {
  LIGHT,
  PARTICLES,
  arrivalSampler,
  deBroglie,
  fringeSpacing,
  momentumFromBeta,
  screenHalfWidth,
  straightLineCover,
  straightLineSampler,
  twoSlitIntensity,
} from '@/lib/mechanics/limits';
import { makeRng } from '@/lib/mechanics/numerics';
import { INK, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, line, polyline, ring, useRedraw } from '../Action/shared';
import { NEWTON, lengthText, speedText } from './shared';

/** One particle at a time through two slits: fringes when the wavelength matters, two bands when it does not. */

const MAX_DOTS = 6000;
const BINS = 120;
/** If less than this share of the particles would land on the stretch of screen shown, none are drawn. */
const DARK = 1e-6;
type Rule = 'happens' | 'newton';

const RATES = [
  { value: 8, label: '8 a second' },
  { value: 80, label: '80' },
  { value: 800, label: '800' },
];

export function SlitsPanel() {
  const [id, setId] = useState('electron');
  const particle = PARTICLES.find((q) => q.id === id) ?? PARTICLES[0];
  const [logV, setLogV] = useState(Math.log10(particle.speeds[2]));
  const [zoom, setZoom] = useState(0);
  const [rule, setRule] = useState<Rule>('happens');
  const [rate, setRate] = useState(80);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();

  const v = Math.min(10 ** logV, particle.speeds[1]);
  const lambda = deBroglie(particle.mass, v);
  const { slits } = particle;
  const spacing = fringeSpacing(lambda, slits);
  const half = screenHalfWidth(lambda, slits) / 10 ** zoom;

  const model = useMemo(() => {
    const wave = (x: number) => twoSlitIntensity(x, lambda, slits);
    const n = 400;
    const at = (f: (x: number) => number) => {
      // Three samples a point, so that fringes finer than the picture average out.
      const out = new Float64Array(n + 1);
      for (let i = 0; i <= n; i++) {
        for (let k = 0; k < 3; k++) out[i] += f(-half + ((i + (k - 1) / 3) / n) * 2 * half) / 3;
      }
      return out;
    };
    const area = (curve: Float64Array) => (curve.reduce((s, y) => s + y, 0) * 2 * half) / n;
    const waveCurve = at(wave);
    const waveArea = area(waveCurve);
    const straightArea = straightLineCover(-half, half, slits);
    // Out of everything that passes the slits, the share landing in view.
    const shareOf = (seen: number) => seen / (2 * slits.width);
    // Newton's bands are two intervals, so each point takes its exact share of them.
    const straightCurve = Float64Array.from({ length: n + 1 }, (_, i) => {
      const a = Math.max(-half, -half + ((i - 0.5) / n) * 2 * half);
      const b = Math.min(half, -half + ((i + 0.5) / n) * 2 * half);
      return straightLineCover(a, b, slits) / (b - a);
    });
    return {
      n,
      waveCurve,
      straightCurve,
      waveArea,
      straightArea,
      dark: { happens: shareOf(waveArea) < DARK, newton: shareOf(straightArea) < DARK },
      draw: { happens: arrivalSampler(wave, half, 1600), newton: straightLineSampler(half, slits) },
    };
  }, [lambda, slits, half]);

  const rng = useRef(makeRng(11));
  const dots = useRef<{ x: number; y: number }[]>([]);
  const bins = useRef(new Float64Array(BINS));
  const carry = useRef(0);
  const flight = useRef(0);

  const clear = () => {
    dots.current = [];
    bins.current = new Float64Array(BINS);
    redraw();
  };
  const fire = (count: number) => {
    for (let i = 0; i < count && dots.current.length < MAX_DOTS; i++) {
      const landed = model.dark[rule] ? null : model.draw[rule](rng.current.uniform());
      if (landed === null) break; // magnified past the bands: nothing reaches this part of the screen
      const x = landed / half;
      dots.current.push({ x, y: rng.current.uniform() });
      bins.current[Math.max(0, Math.min(BINS - 1, Math.floor(((x + 1) / 2) * BINS)))]++;
    }
    if (dots.current.length >= MAX_DOTS) setRunning(false);
    redraw();
  };
  useAnimationLoop((dt) => {
    flight.current = (flight.current + dt * 1.6) % 1;
    carry.current += dt * rate;
    const n = Math.floor(carry.current);
    carry.current -= n;
    fire(n);
  }, running);

  const schemeRef = useCanvas(
    (ctx, width, height) => {
      const mid = height / 2;
      const wall = width * 0.4;
      const screen = width - 40;
      const gap = 18;
      label(ctx, 'one at a time', 14, 16, INK.dim);
      ctx.fillStyle = INK.axis;
      ctx.fillRect(16, mid - 10, 34, 20);
      // The wall with its two slits.
      for (const [a, b] of [
        [8, mid - gap - 5],
        [mid - gap + 5, mid + gap - 5],
        [mid + gap + 5, height - 8],
      ]) {
        ctx.fillRect(wall - 3, a, 6, b - a);
      }
      ctx.fillRect(screen, 8, 4, height - 16);
      const f = flight.current;
      if (rule === 'happens') {
        ctx.save();
        ctx.beginPath();
        ctx.rect(wall + 3, 0, screen - wall - 3, height);
        ctx.clip();
        const phase = f * 16;
        for (const side of [-1, 1]) {
          for (let k = 0; k < 30; k++) ring(ctx, wall, mid + side * gap, k * 16 + phase, 'rgba(251, 146, 60, 0.28)', 1.5);
        }
        ctx.restore();
        for (let x = 56 + phase; x < wall - 6; x += 16) {
          line(ctx, x, mid - 34, x, mid + 34, 'rgba(251, 146, 60, 0.28)', 1.5);
        }
        label(ctx, 'a wave goes through both', (wall + screen) / 2, height - 12, INK.dim, 'center');
      } else {
        const side = Math.floor(dots.current.length / 8) % 2 ? 1 : -1;
        const x = 50 + f * (screen - 50);
        const y = mid + side * gap;
        line(ctx, 50, y, screen, y, 'rgba(163, 230, 53, 0.35)', 1, [4, 4]);
        disc(ctx, x, y, 4, NEWTON);
        label(ctx, 'a particle goes straight through one', (wall + screen) / 2, height - 12, INK.dim, 'center');
      }
      label(ctx, 'not to scale', width - 8, 12, INK.dim, 'right');
    },
    [tick, rule],
  );

  const screenRef = useCanvas(
    (ctx, width, height) => {
      const left = 12;
      const w = width - 24;
      const dotsH = height * 0.46;
      const chartTop = dotsH + 14;
      const chartH = height - chartTop - 30;
      ctx.fillStyle = '#05050f';
      ctx.fillRect(left, 8, w, dotsH - 8);
      const colour = rule === 'happens' ? INK.body : NEWTON;
      const count = dots.current.length;
      ctx.save();
      ctx.globalAlpha = count > 2500 ? 0.5 : 0.85;
      ctx.fillStyle = colour;
      for (const d of dots.current) ctx.fillRect(left + ((d.x + 1) / 2) * w - 0.8, 10 + d.y * (dotsH - 12), 1.7, 1.7);
      ctx.restore();
      label(ctx, 'the screen: each dot is one particle', left + 6, 18, INK.dim);

      // Expected counts per bin, so dots and curves share a scale.
      const binWidth = (2 * half) / BINS;
      const expect = (curve: Float64Array, area: number, i: number) => (area > 0 ? curve[i] / area : 0) * binWidth;
      // Scaled to the rule in force; the other curve may run off the top.
      let top = 0;
      for (let i = 0; i <= model.n; i++) {
        const now = rule === 'happens' ? expect(model.waveCurve, model.waveArea, i) : expect(model.straightCurve, model.straightArea, i);
        top = Math.max(top, Math.min(1, now));
      }
      top = top > 0 ? top * 1.12 : 1;
      const y = (f: number) => chartTop + chartH - Math.min(1, f / top) * chartH;
      if (count > 0) {
        ctx.fillStyle = rule === 'happens' ? 'rgba(251, 146, 60, 0.4)' : 'rgba(163, 230, 53, 0.35)';
        for (let b = 0; b < BINS; b++) {
          const yy = y(bins.current[b] / count);
          ctx.fillRect(left + (b / BINS) * w, yy, Math.max(1, w / BINS - 0.5), chartTop + chartH - yy);
        }
      }
      const curve = (c: Float64Array, area: number): [number, number][] => Array.from(c, (_, i): [number, number] => [left + (i / model.n) * w, y(expect(c, area, i))]);
      polyline(ctx, curve(model.waveCurve, model.waveArea), INK.exact, 2);
      polyline(ctx, curve(model.straightCurve, model.straightArea), NEWTON, 1.75, [6, 4]);
      line(ctx, left, chartTop + chartH, left + w, chartTop + chartH, INK.axis, 1);
      for (const f of [-1, -0.5, 0, 0.5, 1]) {
        const px = left + ((f + 1) / 2) * w;
        line(ctx, px, chartTop + chartH, px, chartTop + chartH + 5, INK.axis, 1);
        label(ctx, f === 0 ? '0' : `${f < 0 ? '−' : ''}${lengthText(Math.abs(f) * half)}`, px, chartTop + chartH + 15, INK.dim, f === -1 ? 'left' : f === 1 ? 'right' : 'center');
      }
    },
    [tick, model, rule, half],
  );

  const ratio = spacing / slits.width;
  const atoms = 1e-10 / spacing;

  const choose = (next: string) => {
    const q = PARTICLES.find((r) => r.id === next) ?? PARTICLES[0];
    setId(q.id);
    setLogV(Math.log10(q.speeds[2]));
    setZoom(0);
    clear();
    setRunning(true);
  };

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas ref={schemeRef} className="h-[120px] w-full" role="img" aria-label="A source, a wall with two slits and a screen, seen from above" />
        <canvas ref={screenRef} className="h-[330px] w-full" role="img" aria-label="Where the particles have landed, with the histogram of arrivals, the wave prediction and Newton’s two bands" />
      </div>
      <DemoControls>
        <OptionGroup options={PARTICLES.map((q) => ({ value: q.id, label: q.name }))} value={id} onValueChange={choose} aria-label="Particle" />
        <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={() => fire(1)}>
          <ActionButton
            onClick={() => {
              clear();
              setRunning(true);
            }}
          >
            Clear the screen
          </ActionButton>
          <OptionGroup options={RATES} value={rate} onValueChange={setRate} aria-label="Particles fired per second" />
        </SimButtons>
        <OptionGroup
          options={[
            { value: 'happens', label: 'What happens' },
            { value: 'newton', label: 'What Newton predicts' },
          ]}
          value={rule}
          onValueChange={(r: Rule) => {
            setRule(r);
            clear();
            setRunning(true);
          }}
          aria-label="Rule for the particles"
        />
        <LabeledSlider
          label={`Speed of the ${particle.name}`}
          value={logV}
          displayValue={speedText(momentumFromBeta(v / LIGHT))}
          min={Math.log10(particle.speeds[0])}
          max={Math.log10(particle.speeds[1])}
          step={0.01}
          onValueChange={(next) => {
            setLogV(next);
            clear();
            setRunning(true);
          }}
        />
        <LabeledSlider
          label="Magnify the screen"
          value={zoom}
          displayValue={`× ${sig(10 ** zoom, 2)}`}
          min={-1}
          max={2}
          step={0.05}
          onValueChange={(next) => {
            setZoom(next);
            clear();
            setRunning(true);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={lengthText(lambda)} label="wavelength λ = h/mv" tone="orange" />
          <DemoStat value={lengthText(spacing)} label="fringe spacing λL/d, far from the slits" tone="teal" />
          <DemoStat value={lengthText(slits.width)} label="width of each of Newton’s bands" tone="emerald" />
          <DemoStat value={dots.current.length.toLocaleString('en-US')} label="particles so far" tone="orange" />
        </div>
        <DemoCallout>
          {rule === 'newton'
            ? model.dark.newton
              ? 'Magnified this far, both of Newton’s bands lie outside the picture: between them, particles flying straight land nowhere.'
              : 'If particles simply flew straight, each slit would cast one bright band. That is all Newton’s mechanics can give.'
            : model.dark.happens
              ? 'Magnified this far, the picture lies deep in the shadow between the two bands: fewer than one particle in a million would land here.'
            : ratio > 1
              ? 'Each particle arrives as a single dot at a place no one can predict. Let them build up: bright and dark fringes appear, and some places get almost none. Something spread out went through both slits.'
              : ratio > 2e-3
                ? 'The wavelength is now small beside the slits. Newton’s two bands are emerging, with the last of the ripples along their edges.'
                : atoms > 1
                  ? `The fringes would be ${sig(atoms, 2)} times finer than an atom. No detector could show them, and what lands is Newton’s two bands.`
                  : 'The fringes are far finer than the bands: what any ordinary detector would see is Newton’s prediction.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact}>wave prediction</Key>
          <Key colour={NEWTON} dashed>straight lines (Newton)</Key>
          <Key colour={INK.body}>arrivals</Key>
        </Legend>
        <DemoNote>
          Geometry here: slits {lengthText(slits.gap)} apart and {lengthText(slits.width)} wide, screen {lengthText(slits.screen)} away, sized so that each particle fits through. An ideal parallel beam of a single speed,
          no forces from the slit edges, perfect vacuum. Arrivals are drawn at random from the wave’s intensity (Fresnel diffraction); real
          experiments use gratings and many other precautions.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
