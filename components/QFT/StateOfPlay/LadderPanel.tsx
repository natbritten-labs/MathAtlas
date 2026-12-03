'use client';

import React, { useRef, useState } from 'react';
import { DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { LADDER, LADDER_RANGE, rayleighRatio, rungAt } from '@/lib/qft/state-of-play';
import { INK, label, pointerPos, useCanvas } from '../shared/canvas';
import { fixed } from '../Vacuum/plot';
import { energyText } from './shared';

/**
 * The ladder of effective theories on one energy axis, with a marker the
 * reader drags, and Rayleigh's law as the everyday example on the lowest rung.
 */

/** Low energy is teal and high energy fuchsia, as everywhere in the module. */
const RUNG_COLOURS = ['#2dd4bf', '#38bdf8', '#818cf8', '#a78bfa', '#e879f9', 'rgba(148, 163, 184, 0.35)'];

const LANDMARKS: { at: number; name: string }[] = [
  { at: Math.log10(0.025), name: 'room temperature' },
  { at: Math.log10(2.5), name: 'visible light' },
  { at: Math.log10(0.511e6), name: 'electron mass' },
  { at: Math.log10(0.938e9), name: 'proton mass' },
  { at: Math.log10(80.4e9), name: 'W boson' },
  { at: Math.log10(13.6e12), name: 'LHC collisions' },
  { at: 28, name: 'Planck scale' },
];

const PAD = 14;

/** An approximate screen colour for light of a given wavelength in nanometres. */
function wavelengthColour(nm: number): string {
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm < 440) [r, g, b] = [(440 - nm) / 60, 0, 1];
  else if (nm < 490) [r, g, b] = [0, (nm - 440) / 50, 1];
  else if (nm < 510) [r, g, b] = [0, 1, (510 - nm) / 20];
  else if (nm < 580) [r, g, b] = [(nm - 510) / 70, 1, 0];
  else if (nm < 645) [r, g, b] = [1, (645 - nm) / 65, 0];
  else [r, g, b] = [1, 0, 0];
  const edge = nm < 420 ? 0.35 + (0.65 * (nm - 380)) / 40 : nm > 700 ? 0.35 + (0.65 * (750 - nm)) / 50 : 1;
  const channel = (c: number) => Math.round(255 * Math.max(0, Math.min(1, c * edge)) ** 0.8);
  return `rgb(${channel(r)}, ${channel(g)}, ${channel(b)})`;
}

export function LadderPanel() {
  const [x, setX] = useState(Math.log10(2.5));
  const [wavelength, setWavelength] = useState(450);
  const dragging = useRef(false);
  const rung = rungAt(x);
  const rungIndex = LADDER.indexOf(rung);
  const [lo, hi] = LADDER_RANGE;

  const ladderRef = useCanvas(
    (ctx, width, height) => {
      const span = width - 2 * PAD;
      const px = (v: number) => PAD + ((v - lo) / (hi - lo)) * span;
      const bandTop = height - 62;
      const bandHeight = 26;
      LADDER.forEach((r, i) => {
        const active = r === rung;
        ctx.globalAlpha = active ? 1 : 0.45;
        ctx.fillStyle = RUNG_COLOURS[i];
        ctx.fillRect(px(r.from), bandTop, px(r.to) - px(r.from) - 1, bandHeight);
        ctx.globalAlpha = 1;
        if (!r.known) {
          ctx.save();
          ctx.strokeStyle = INK.open;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(px(r.from) + 0.5, bandTop + 0.5, px(r.to) - px(r.from) - 2, bandHeight - 1);
          ctx.restore();
          label(ctx, 'unknown', (px(r.from) + px(r.to)) / 2, bandTop + bandHeight / 2, INK.text, 'center');
        }
      });
      // Powers of ten along the bottom.
      for (let v = lo; v <= hi; v += width < 520 ? 6 : 3) {
        ctx.fillStyle = INK.axis;
        ctx.fillRect(px(v), bandTop + bandHeight, 1, 5);
        label(ctx, energyText(v, 1), px(v), bandTop + bandHeight + 15, INK.dim, 'center');
      }
      label(ctx, 'energy (logarithmic)', width / 2, height - 9, INK.dim, 'center');
      // Landmarks above, on alternating rows so that they do not collide.
      LANDMARKS.forEach((m, i) => {
        const row = i % 3;
        const y = 12 + row * 15;
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(px(m.at), y + 7);
        ctx.lineTo(px(m.at), bandTop);
        ctx.stroke();
        const align = px(m.at) > width - 90 ? 'right' : px(m.at) < 70 ? 'left' : 'center';
        label(ctx, m.name, px(m.at), y, INK.dim, align);
      });
      // The marker.
      const mx = px(x);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mx, bandTop - 8);
      ctx.lineTo(mx, bandTop + bandHeight + 4);
      ctx.stroke();
      ctx.fillStyle = INK.text;
      ctx.beginPath();
      ctx.moveTo(mx - 7, bandTop - 15);
      ctx.lineTo(mx + 7, bandTop - 15);
      ctx.lineTo(mx, bandTop - 5);
      ctx.closePath();
      ctx.fill();
    },
    [x],
  );

  const moveTo = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const span = e.currentTarget.clientWidth - 2 * PAD;
    const value = lo + ((px - PAD) / span) * (hi - lo);
    setX(Math.max(lo, Math.min(hi, Math.round(value * 20) / 20)));
  };

  const skyRef = useCanvas(
    (ctx, width, height) => {
      const left = 14;
      const right = width - 14;
      const base = height - 30;
      const top = 22;
      const px = (nm: number) => left + ((nm - 380) / 370) * (right - left);
      const tallest = rayleighRatio(380, 650);
      const py = (ratio: number) => base - (ratio / tallest) * (base - top);
      for (let nm = 380; nm < 750; nm += 2) {
        ctx.fillStyle = wavelengthColour(nm + 1);
        const y = py(rayleighRatio(nm + 1, 650));
        ctx.fillRect(px(nm), y, px(nm + 2) - px(nm) + 0.5, base - y);
      }
      label(ctx, 'scattering strength, relative to red light at 650 nm', left, 10, INK.text);
      for (const nm of [400, 450, 500, 550, 600, 650, 700]) label(ctx, `${nm}`, px(nm), base + 12, INK.dim, 'center');
      label(ctx, 'wavelength (nm)', right, base + 12, INK.dim, 'right');
      const mx = px(wavelength);
      const my = py(rayleighRatio(wavelength, 650));
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(mx, base);
      ctx.lineTo(mx, my - 6);
      ctx.stroke();
      label(ctx, `× ${fixed(rayleighRatio(wavelength, 650), 2)}`, mx + (mx > width - 80 ? -6 : 6), Math.max(top, my - 8), INK.text, mx > width - 80 ? 'right' : 'left');
    },
    [wavelength],
  );

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ladderRef}
          className="h-[150px] w-full cursor-ew-resize touch-none"
          role="img"
          aria-label={`An energy axis from 1 meV to 10 to the 19 GeV divided into ${LADDER.length} bands, one for each effective description. The marker is at ${energyText(x)}, in the band “${rung.name}”.`}
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            moveTo(e);
          }}
          onPointerMove={(e) => {
            if (dragging.current) moveTo(e);
          }}
          onPointerUp={() => {
            dragging.current = false;
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
        />
      </div>
      <div className="space-y-4 border-t p-4">
        <LabeledSlider
          label="Energy of the process (or drag the marker)"
          value={x}
          displayValue={energyText(x)}
          min={lo}
          max={hi}
          step={0.05}
          onValueChange={setX}
        />
        <div className="rounded-lg border p-3" style={{ borderColor: RUNG_COLOURS[rungIndex] }}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h5 className="text-sm font-semibold text-foreground">{rung.name}</h5>
            <span className="font-mono text-xs text-muted-foreground">
              {energyText(rung.from, 1)} to {energyText(rung.to, 1)}
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{rung.theory}.</p>
          <div className="mt-3 grid gap-3 text-xs sm:grid-cols-3">
            <RungList title="What moves" items={rung.degreesOfFreedom} />
            <RungList title="Numbers you must measure" items={rung.inputs} />
            <RungList title="Hidden inside those numbers" items={rung.hidden} />
          </div>
        </div>
        <DemoNote>
          Each band is a description that works on its own: it needs a handful of measured inputs and no knowledge of the
          bands to its right, whose physics has been “integrated out” and survives only in the values of those inputs.
          The boundaries are rough, set by the mass of the lightest thing left out, and neighbouring descriptions
          overlap. Teal is low energy and long distance, fuchsia high energy and short distance; the dashed band has
          not been reached by any experiment.
        </DemoNote>

        <div className="border-t pt-4">
          <h5 className="text-sm font-semibold text-foreground">The lowest rung at work: why the sky is blue</h5>
          <p className="mt-1 text-xs text-muted-foreground">
            Sunlight has a few eV per photon, too little to excite a nitrogen molecule. So the light sees a neutral
            point of size a, and nothing else. A neutral object can only couple to the field strength, which brings a
            factor of the frequency ω for each photon; the amplitude must then be a<sup>3</sup>ω<sup>2</sup> to have
            the right dimensions, and the scattering rate a<sup>6</sup>ω<sup>4</sup>. That is Rayleigh’s law of 1871,
            found here with no knowledge of what a molecule is made of.
          </p>
        </div>
        <div className="overflow-hidden rounded-lg" style={{ background: INK.background }}>
          <canvas
            ref={skyRef}
            className="h-[170px] w-full"
            role="img"
            aria-label={`Scattering strength across the visible spectrum, rising steeply towards the violet end as one over the wavelength to the fourth power. At ${wavelength} nanometres it is ${fixed(rayleighRatio(wavelength, 650), 2)} times the strength at 650.`}
          />
        </div>
        <LabeledSlider
          label="Wavelength"
          value={wavelength}
          displayValue={`${wavelength} nm`}
          min={380}
          max={750}
          step={5}
          onValueChange={setWavelength}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`× ${fixed(rayleighRatio(wavelength, 650), 2)}`} label={`scattering at ${wavelength} nm against red (650 nm)`} tone="violet" />
          <DemoStat value={`× ${fixed(rayleighRatio(450, 650), 2)}`} label="blue (450 nm) against red: (650/450)^4" tone="cyan" />
          <DemoStat value="a^6 ω^4" label="the scattering rate, from dimensions and symmetry alone" tone="teal" />
        </div>
      </div>
    </div>
  );
}

function RungList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <div className="font-medium text-foreground">{title}</div>
      <ul className="mt-1 list-disc space-y-1 pl-4 text-muted-foreground">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
