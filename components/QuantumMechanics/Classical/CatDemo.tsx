'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { catContrast, catMatrix, catMomentum, catWigner, type Cat } from '@/lib/quantum-mechanics/decoherence';
import { CanvasBox, DemoCallout, INK, Key, Legend, drawArea, drawAxes, drawCurve, fmt, makePlot, percent, tick, useCanvas } from '../shared/kit';

/** A wave in two places, and what is left of it as the surroundings find out where. */

const SIGMA = 0.5;
const NX = 150;
const NY = 110;
const XR = 5;
const KR = 4;
type Show = 'wigner' | 'matrix';

export function CatDemo() {
  const [a, setA] = useState(2);
  const [level, setLevel] = useState(0);
  const [show, setShow] = useState<Show>('wigner');
  const cat = useMemo<Cat>(() => ({ a, sigma: SIGMA, phase: 0 }), [a]);
  // The slider runs over the exponent, so that the interesting part is not all at one end.
  const D = level === 0 ? 0 : 10 ** (-3 + level / 25);
  const contrast = catContrast(cat, D);
  const picture = useMemo(() => {
    const g = new Float32Array(NX * NY);
    let m = 0;
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const x = ((i + 0.5) / NX - 0.5) * 2 * XR;
        const u = 0.5 - (j + 0.5) / NY;
        const v = show === 'wigner' ? catWigner(cat, D, x, u * 2 * KR) : catMatrix(cat, D, x, u * 2 * XR)[0];
        g[j * NX + i] = v;
      }
    // The same scale at every stage: the pure state's own peak.
    for (let i = 0; i <= 400; i++) {
      const x = -XR + (i / 400) * 2 * XR;
      m = Math.max(m, Math.abs(show === 'wigner' ? catWigner(cat, 0, x, 0) : catMatrix(cat, 0, x, x)[0]));
    }
    let low = 0;
    for (const v of g) low = Math.min(low, v);
    return { g, m, low };
  }, [cat, D, show]);
  const image = useRef<HTMLCanvasElement | null>(null);

  const ref = useCanvas(
    (ctx, w, h) => {
      const top = h * 0.64;
      const pad = { left: 50, right: 14, top: 12, bottom: 42 };
      const p = makePlot(w, top, [-XR, XR], show === 'wigner' ? [-KR, KR] : [-XR, XR], pad);
      const c = (image.current ??= document.createElement('canvas'));
      c.width = NX;
      c.height = NY;
      const g = c.getContext('2d');
      if (g) {
        const img = g.createImageData(NX, NY);
        for (let k = 0; k < picture.g.length; k++) {
          const v = Math.max(-1, Math.min(1, picture.g[k] / picture.m));
          const s = Math.sqrt(Math.abs(v));
          const [r, gg, b] = v >= 0 ? [52, 211, 153] : [232, 121, 249];
          img.data[4 * k] = 10 + (r - 10) * s;
          img.data[4 * k + 1] = 10 + (gg - 10) * s;
          img.data[4 * k + 2] = 26 + (b - 26) * s;
          img.data[4 * k + 3] = 255;
        }
        g.putImageData(img, 0, 0);
        ctx.drawImage(c, p.left, p.top, p.width, p.height);
      }
      drawAxes(ctx, p, [-4, -2, 0, 2, 4], show === 'wigner' ? [-2, 0, 2] : [-4, 0, 4], { xLabel: 'position x (nm)', yLabel: show === 'wigner' ? 'wave number k' : 'position x′ (nm)', fmtX: tick, fmtY: tick });
      ctx.save();
      ctx.translate(0, top);
      const pts = Array.from({ length: 321 }, (_, i): [number, number] => {
        const k = -KR + (i / 320) * 2 * KR;
        return [k, catMomentum(cat, D, k)];
      });
      const hi = catMomentum(cat, 0, 0) * 1.1;
      const q = makePlot(w, h - top, [-KR, KR], [0, hi], { ...pad, top: 6 });
      drawAxes(ctx, q, [-4, -2, 0, 2, 4], [], { xLabel: 'wave number (1/nm)', yLabel: 'chance', fmtX: tick });
      drawArea(ctx, q, pts, 0, INK.probSoft);
      drawCurve(ctx, q, pts, INK.prob, 2);
      ctx.restore();
    },
    [picture, cat, D, show],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[430px] w-full" role="img" aria-label={`A wave in two humps ${fmt(2 * a, 1)} nanometres apart with ${percent(contrast, 0)} of its interference left`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          aria-label="Picture"
          options={[
            { value: 'wigner', label: 'Position and wave number' },
            { value: 'matrix', label: 'Density matrix' },
          ]}
          value={show}
          onValueChange={setShow}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="What the surroundings have learnt" value={level} displayValue={level === 0 ? 'nothing' : `Λt = ${D < 0.01 ? D.toFixed(4) : D < 1 ? D.toFixed(3) : fmt(D, 1)} /nm²`} min={0} max={100} onValueChange={setLevel} />
          <LabeledSlider label="Distance between the humps" value={a} displayValue={`${fmt(2 * a, 1)} nm`} min={0.5} max={3} step={0.1} onValueChange={setA} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={percent(contrast, contrast > 0.01 ? 0 : 1)} label="interference left between the humps" />
          <DemoStat value={picture.low < -0.01 * picture.m && show === 'wigner' ? 'yes' : show === 'wigner' ? 'hardly' : '—'} label="does the first picture go below zero?" />
        </div>
        <DemoCallout>
          {contrast > 0.95 ? (
            <>
              A true superposition. {show === 'wigner' ? 'Between the two humps are stripes, green and pink in turn: the mark that both parts belong to one wave.' : 'The two blobs off the diagonal tie one place to the other: the mark that both parts belong to one wave.'} They show up as fringes in the second picture.
            </>
          ) : contrast > 0.05 ? (
            <>Light and air bouncing off carry away a little news of where the thing is. The {show === 'wigner' ? 'stripes' : 'off-diagonal blobs'} fade and so do the fringes. The two humps stay as they were.</>
          ) : (
            <>
              The {show === 'wigner' ? 'stripes' : 'off-diagonal blobs'} are gone. What remains gives the same predictions as a coin already tossed: one place or the other, half and half. The calculation does not say which, and that is where the arguments about meaning begin.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.prob}>positive; second picture, chance of each wave number</Key>
          <Key colour={INK.im}>negative</Key>
        </Legend>
        <DemoNote>
          The first picture is {show === 'wigner' ? 'Eugene Wigner’s function of 1932, which acts like a map of position and momentum together but can be negative' : 'the real part of the density matrix ρ(x, x′); chances lie along the rising diagonal'}. Scattering multiplies ρ(x, x′) by exp(−Λt(x − x′)²), the model of Erich Joos and Dieter Zeh (1985). Motion during that time is left out.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
