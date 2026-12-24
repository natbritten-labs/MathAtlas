'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { RED_END } from '@/lib/quantum-mechanics/units';
import { wavelengthColour } from '@/lib/waves/colour';
import { HYDROGEN_LINES } from '@/lib/quantum-mechanics/data/hydrogen-lines';
import { LAMP_LINES, type Lamp } from '@/lib/quantum-mechanics/data/spectra';
import { CanvasBox, DemoCallout, INK, Key, Legend, fmt, label, line, useCanvas } from '../shared/kit';

/** Measured lines of five elements, and Balmer's one-number rule for hydrogen's. */

const LO = 380;
const HI = 740;
const LAMPS: { value: Lamp; label: string }[] = [
  { value: 'H', label: 'Hydrogen' },
  { value: 'He', label: 'Helium' },
  { value: 'Ne', label: 'Neon' },
  { value: 'Na', label: 'Sodium' },
  { value: 'Hg', label: 'Mercury' },
];
const BALMER = HYDROGEN_LINES.filter((l) => l.lower === 2);
/** The colours fade at the ends of the eye's range, where a dim red looks brown, so stay inside them. */
const colour = (nm: number) => wavelengthColour(Math.max(410, Math.min(RED_END, nm)));
const linesOf = (lamp: Lamp) => (lamp === 'H' ? BALMER.map((l) => l.nm) : LAMP_LINES[lamp]);
/** Balmer's rule of 1885: B·n²/(n² − 4). */
const balmer = (B: number, n: number) => (B * n * n) / (n * n - 4);

export function SpectraDemo() {
  const [lamp, setLamp] = useState<Lamp>('H');
  const [B, setB] = useState(352);
  const [rule, setRule] = useState(true);
  const lines = linesOf(lamp);
  const marks = [3, 4, 5, 6, 7].map((n) => ({ n, nm: balmer(B, n) }));
  // How far each mark is from the nearest line.
  const miss = Math.max(...marks.map((m) => Math.min(...lines.map((l) => Math.abs(l - m.nm)))));
  const fits = miss < 0.4;

  const ref = useCanvas(
    (ctx, width, height) => {
      const x = (nm: number) => 12 + ((nm - LO) / (HI - LO)) * (width - 24);
      const strip = (y: number, h: number, name: string) => {
        ctx.fillStyle = '#000';
        ctx.fillRect(12, y, width - 24, h);
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1;
        ctx.strokeRect(12, y, width - 24, h);
        label(ctx, name, 14, y - 10, INK.text);
      };
      const h = (height - 118) / 2;
      const y1 = 26;
      const y2 = y1 + h + 54;
      strip(y1, h, `measured light of ${LAMPS.find((l) => l.value === lamp)!.label.toLowerCase()}`);
      ctx.save();
      ctx.beginPath();
      ctx.rect(12, y1, width - 24, h);
      ctx.clip();
      for (const nm of lines) {
        ctx.fillStyle = colour(nm);
        ctx.fillRect(x(nm) - 1.25, y1, 2.5, h);
      }
      ctx.restore();
      if (rule) {
        for (const m of marks) {
          if (m.nm < LO || m.nm > HI) continue;
          line(ctx, x(m.nm), y1 + h * 0.62, x(m.nm), y1 + h + 14, INK.exact, 1.5, [4, 3]);
          if (m.n < 7 && x(balmer(B, m.n - 1)) - x(m.nm) > (m.n > 3 ? 36 : 0)) label(ctx, `n = ${m.n}`, x(m.nm), y1 + h + 22, INK.dim, 'center');
        }
      }
      strip(y2, h, 'what collapsing atoms would give');
      for (let px = 13; px < width - 13; px++) {
        ctx.fillStyle = colour(LO + ((px - 12) / (width - 24)) * (HI - LO));
        ctx.fillRect(px, y2 + 1, 1.5, h - 2);
      }
      for (const nm of [400, 500, 600, 700]) label(ctx, `${nm} nm`, x(nm), y2 + h + 12, INK.dim, 'center');
    },
    [lamp, B, rule],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[290px] w-full" role="img" aria-label={`Spectrum of ${lamp}: lines at ${lines.map((l) => fmt(l, 1)).join(', ')} nanometres`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup aria-label="Element in the lamp" options={LAMPS} value={lamp} onValueChange={setLamp} />
        <div className="flex flex-wrap items-end gap-4">
          <LabeledSlider className="min-w-[220px] flex-1" label="Balmer’s number B" value={B} displayValue={`${fmt(B, 1)} nm`} min={340} max={390} step={0.1} onValueChange={setB} disabled={!rule} />
          <ToggleButton pressed={rule} onPressedChange={setRule} aria-label="Show Balmer’s rule">
            Balmer’s rule
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={lines.length} label="visible lines plotted" tone="rose" />
          <DemoStat value={rule ? `${fmt(miss, miss < 1 ? 2 : 1)} nm` : '—'} label="worst miss of the five dashed marks" />
        </div>
        <DemoCallout>
          {!rule ? (
            <>Each element gives out its own few wavelengths, as sharp as a fingerprint and the same in a laboratory lamp and a distant star. Classical atoms would give the smear in the second picture.</>
          ) : lamp === 'H' && fits ? (
            <>
              Got it. One number, B = {fmt(B, 1)} nm, places every one of these lines at B·n²/(n² − 4). Johann Balmer, a schoolteacher in Basel, found this in 1885. Nobody could say where the whole numbers came
              from.
            </>
          ) : lamp === 'H' ? (
            <>The dashed marks stand at B·n²/(n² − 4) for n = 3 to 7. Slide B until all five sit on hydrogen’s lines at once.</>
          ) : (
            <>No value of B lays the marks on {LAMPS.find((l) => l.value === lamp)!.label.toLowerCase()}’s lines. The simple rule belongs to hydrogen, which has a single electron.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour="#f87171">measured lines, each in its own colour</Key>
          <Key colour={INK.exact} dashed>
            Balmer’s rule, n = 3 to 7
          </Key>
        </Legend>
        <DemoNote>
          Wavelengths in air from the NIST Atomic Spectra Database: hydrogen’s five visible lines and a selection of the strong lines of the others, all drawn equally bright.
          Sodium’s two lines are 0.6 nm apart and nearly merge at this scale.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
