'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { exactOrbital, simpleOrbital, type Symmetry } from '@/lib/quantum-mechanics/h2plus';
import { BOHR } from '@/lib/quantum-mechanics/units';
import { CanvasBox, DemoCallout, INK, Key, Legend, disc, drawArea, drawAxes, drawCurve, fmt, line, makePlot, tick, useCanvas } from '../shared/kit';

/** One electron and two protons: the wave that adds between them and the one that cancels. */

const HALF_Z = 6;
const HALF_X = 3;
const NX = 144;
const NY = 72;

export function ShareDemo() {
  const [R, setR] = useState(2);
  const [sym, setSym] = useState<Symmetry>('bonding');
  const [simple, setSimple] = useState<'exact' | 'simple'>('exact');
  const wave = useMemo(() => (simple === 'exact' ? exactOrbital(R, sym) : simpleOrbital(R, sym)), [R, sym, simple]);
  const { grid, between, max } = useMemo(() => {
    const g = new Float32Array(NX * NY);
    let m = 0;
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const v = wave.at(((j + 0.5) / NY - 0.5) * 2 * HALF_X, ((i + 0.5) / NX - 0.5) * 2 * HALF_Z);
        g[j * NX + i] = v;
        m = Math.max(m, Math.abs(v));
      }
    // Chance of being in the slab between the two protons: rings of radius x about the axis.
    let s = 0;
    const [a, b] = [48, 60];
    for (let i = 0; i < a; i++)
      for (let j = 0; j < b; j++) {
        const z = ((i + 0.5) / a - 0.5) * R;
        const x = ((j + 0.5) / b) * 7;
        s += wave.at(x, z) ** 2 * 2 * Math.PI * x * (R / a) * (7 / b);
      }
    return { grid: g, between: s, max: m };
  }, [wave, R]);
  const image = useRef<HTMLCanvasElement | null>(null);

  const ref = useCanvas(
    (ctx, w, h) => {
      const top = Math.min(h * 0.55, w / 2);
      const c = (image.current ??= document.createElement('canvas'));
      c.width = NX;
      c.height = NY;
      const g = c.getContext('2d');
      const left = 46;
      const iw = w - left - 14;
      const ih = iw / 2;
      const y0 = Math.max(6, (top - ih) / 2);
      if (g) {
        const img = g.createImageData(NX, NY);
        for (let k = 0; k < grid.length; k++) {
          const v = Math.abs(grid[k]) / max;
          const [r, gg, b] = grid[k] >= 0 ? [56, 189, 248] : [232, 121, 249];
          img.data[4 * k] = 10 + (r - 10) * v;
          img.data[4 * k + 1] = 10 + (gg - 10) * v;
          img.data[4 * k + 2] = 26 + (b - 26) * v;
          img.data[4 * k + 3] = 255;
        }
        g.putImageData(img, 0, 0);
        ctx.save();
        ctx.beginPath();
        ctx.rect(left, 6, iw, top - 12);
        ctx.clip();
        ctx.drawImage(c, left, y0, iw, ih);
        ctx.restore();
      }
      const z = (v: number) => left + ((v + HALF_Z) / (2 * HALF_Z)) * iw;
      for (const s of [-1, 1]) disc(ctx, z((s * R) / 2), y0 + ih / 2, 4, INK.potential);
      ctx.save();
      ctx.translate(0, top);
      const p = makePlot(w, h - top, [-HALF_Z * BOHR, HALF_Z * BOHR], [0, 0.42], { left, right: 14, top: 8, bottom: 42 });
      drawAxes(ctx, p, [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3], [], { xLabel: 'along the line of the protons (nm)', yLabel: '|ψ|²', fmtX: tick });
      const pts = Array.from({ length: 301 }, (_, i): [number, number] => {
        const v = -HALF_Z + (i / 300) * 2 * HALF_Z;
        return [v * BOHR, wave.at(0, v) ** 2];
      });
      const lone = pts.map(([x]): [number, number] => {
        const v = x / BOHR;
        return [x, (Math.exp(-2 * Math.abs(v - R / 2)) + Math.exp(-2 * Math.abs(v + R / 2))) / (2 * Math.PI)];
      });
      drawArea(ctx, p, pts, 0, INK.probSoft);
      drawCurve(ctx, p, lone, INK.exact, 1.4, [5, 4]);
      drawCurve(ctx, p, pts, INK.prob, 2.2);
      for (const s of [-1, 1]) line(ctx, p.x((s * R * BOHR) / 2), p.top, p.x((s * R * BOHR) / 2), p.top + p.height, INK.potential, 1, [3, 4]);
      ctx.restore();
    },
    [grid, max, wave, R],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[380px] w-full" role="img" aria-label={`The ${sym} wave of one electron near two protons ${fmt(R * BOHR, 3)} nanometres apart; ${fmt(between * 100, 0)}% of the chance lies between them`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          aria-label="Which wave"
          options={[
            { value: 'bonding', label: 'In step (bonding)' },
            { value: 'antibonding', label: 'Opposed (antibonding)' },
          ]}
          value={sym}
          onValueChange={setSym}
        />
        <OptionGroup
          aria-label="Exact or simple"
          options={[
            { value: 'exact', label: 'Exact' },
            { value: 'simple', label: 'Two hydrogen waves added' },
          ]}
          value={simple}
          onValueChange={setSimple}
        />
        <LabeledSlider label="Distance between the protons" value={R} displayValue={`${fmt(R * BOHR, 3)} nm`} min={0.5} max={9} step={0.1} onValueChange={setR} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(between * 100, 0)}%`} label="chance of being between the protons" />
          <DemoStat value={sym === 'bonding' ? 'same sign' : 'opposite'} label="the wave at the two protons" />
        </div>
        <DemoCallout>
          {R > 7 ? (
            <>Far apart, the two waves are the same but for a sign, and either one means the electron is equally likely to be found at each proton. Bring the protons closer.</>
          ) : sym === 'bonding' ? (
            <>The two halves add in the middle, so the density there is above the dashed line, which is what an electron on one proton or the other would give. The electron also has a wider space to live in, and its energy falls.</>
          ) : (
            <>The two halves have opposite signs and cancel exactly halfway. Density leaves the middle and the wave bends more sharply, which costs energy.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.re}>ψ positive</Key>
          <Key colour={INK.im}>ψ negative</Key>
          <Key colour={INK.prob}>density along the line</Key>
          <Key colour={INK.exact} dashed>average of two separate atoms</Key>
          <Key colour={INK.potential} dot>protons</Key>
        </Legend>
        <DemoNote>H₂⁺, two protons held still and one electron. With the protons still, the wave can be worked out to any accuracy wanted, which Øyvind Burrau first did in 1927.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
