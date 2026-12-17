'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { MAGMA } from '@/components/Fourier/shared/kit';
import { fmt } from '@/components/Fourier/shared/plot';
import {
  addInterference, energyFraction, findSpikes, imageSpectrum, logMagnitudeCentered, phantom, radialMask, reconstruct, scene, shiftedToNatural,
} from '@/lib/fourier/image';
import { rmsError } from '@/lib/fourier/mri';
import { ImageCanvas } from './ImageCanvas';

/**
 * Filter an image in frequency space by painting on its spectrum. Removing the outside blurs
 * (low-pass), removing the middle leaves the edges (high-pass), and removing two bright spikes
 * wipes out stripes of interference.
 */

const N = 128;
const NOISE: [number, number] = [14, 9];
type Action = 'none' | 'low' | 'high' | 'notch' | 'paint';

/** Mask (natural order) from one in the centred view. */
function toNatural(centred: Float64Array): Float64Array {
  const out = new Float64Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) out[shiftedToNatural(x, y, N)] = centred[y * N + x];
  return out;
}

function toCentred(natural: Float64Array): Float64Array {
  const out = new Float64Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) out[y * N + x] = natural[shiftedToNatural(x, y, N)];
  return out;
}

export function FrequencyMasks() {
  const [base, setBase] = useState<'scene' | 'phantom'>('scene');
  const [noisy, setNoisy] = useState(true);
  const [centred, setCentred] = useState<Float64Array>(() => new Float64Array(N * N).fill(1));
  const [radius, setRadius] = useState(12);
  const [brush, setBrush] = useState(4);
  const [paintMode, setPaintMode] = useState<'remove' | 'restore'>('remove');
  const [action, setAction] = useState<Action>('none');
  const [notched, setNotched] = useState(0);

  const clean = useMemo(() => (base === 'scene' ? scene(N) : phantom(N)), [base]);
  const input = useMemo(() => (noisy ? addInterference(clean, N, 0.15, NOISE[0], NOISE[1]) : clean), [clean, noisy]);
  const spec = useMemo(() => imageSpectrum(input, N), [input]);
  const shownSpectrum = useMemo(() => logMagnitudeCentered(spec), [spec]);
  const mask = useMemo(() => toNatural(centred), [centred]);
  const output = useMemo(() => reconstruct(spec, mask), [spec, mask]);
  const kept = energyFraction(spec, mask);
  const error = rmsError(output, clean);
  const removed = centred.reduce((s, v) => s + (v ? 0 : 1), 0);

  const apply = (next: Float64Array, a: Action) => {
    setCentred(next);
    setAction(a);
  };

  const paint = (x: number, y: number) => {
    const next = Float64Array.from(centred);
    const value = paintMode === 'remove' ? 0 : 1;
    const r = brush;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r) continue;
        const px = x + dx;
        const py = y + dy;
        if (px < 0 || py < 0 || px >= N || py >= N) continue;
        next[py * N + px] = value;
        // the mirror frequency, so the filtered image stays real
        const mx = (N - px) % N;
        const my = (N - py) % N;
        next[my * N + mx] = value;
      }
    }
    apply(next, 'paint');
  };

  const notch = () => {
    // Only the spikes within a factor of 4 of the strongest: the interference, not the image's own textures.
    const spikes = findSpikes(spec);
    const top = spikes.length ? Math.hypot(spec.re[spikes[0]], spec.im[spikes[0]]) : 0;
    const natural = Float64Array.from(mask);
    let count = 0;
    for (const i of spikes) {
      if (Math.hypot(spec.re[i], spec.im[i]) >= top / 4) {
        natural[i] = 0;
        count++;
      }
    }
    setNotched(count);
    apply(toCentred(natural), 'notch');
  };

  const tint = (i: number, rgb: [number, number, number]) => {
    if (!centred[i]) {
      rgb[0] = 0.25 * rgb[0] + 70;
      rgb[1] = 0.25 * rgb[1] + 20;
      rgb[2] = 0.25 * rgb[2] + 35;
    }
  };

  let message: string;
  switch (action) {
    case 'low':
      message = `Low-pass: only frequencies within ${radius} cycles of the centre survive. Edges need fine waves, so the picture blurs${radius < 20 ? ', and sharp edges ring with faint ripples' : ''}. ${noisy && radius < Math.hypot(...NOISE) ? 'The stripes are gone too, since their frequency is outside the disc.' : ''}`;
      break;
    case 'high':
      message = `High-pass: the slow waves inside ${radius} cycles are removed (except the average). What is left is edges and texture; the broad areas of brightness have gone grey.`;
      break;
    case 'notch':
      message = notched === 0
        ? 'No frequency stands out from the others at its distance from the centre, so there is nothing to remove: this picture has no strong periodic pattern.'
        : noisy
        ? `The two spikes at ±(${NOISE[0]}, ${NOISE[1]}) stood far above everything else at that distance from the centre, so they were found and removed. The stripes vanish and the error against the clean picture drops to ${fmt(error, 4)}.`
        : `No interference is switched on, so the ${notched} spikes found are the image’s own regular patterns, such as the fence and the bricks: removing them blurs exactly those.`;
      break;
    case 'paint':
      message = `You have removed ${removed} of ${N * N} frequencies, keeping ${fmt(100 * kept, 2)}% of the energy. ${noisy ? 'Paint over the two bright off-centre dots to remove the stripes by hand.' : ''}`;
      break;
    default:
      message = noisy
        ? 'The picture is spoiled by stripes. In the spectrum they are two bright dots, symmetric about the centre. Paint over them, or try the presets.'
        : 'Paint on the spectrum to remove frequencies, or try a low- or high-pass filter.';
  }

  return (
    <DemoFrame>
      <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 sm:p-4">
        <ImageCanvas values={input} size={N} label="The input image" caption={noisy ? 'input, with interference' : 'input'} />
        <ImageCanvas
          values={shownSpectrum}
          size={N}
          lut={MAGMA}
          lo={0.12}
          hi={0.8}
          tint={tint}
          onPixel={(x, y) => paint(x, y)}
          label="The spectrum; paint on it to remove frequencies, shown dark red"
          caption="spectrum (paint on it)"
        />
        <ImageCanvas values={output} size={N} label="The filtered image" caption="filtered" className="col-span-2 mx-auto w-1/2 sm:col-span-1 sm:w-full" />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(100 * kept, 2)}%`} label="energy kept" />
          <DemoStat value={removed} label="frequencies removed" />
          <DemoStat value={fmt(error, 4)} label="rms error vs clean image" tone={error < 0.02 ? 'emerald' : undefined} />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => apply(toCentred(radialMask(N, radius, 'low')), 'low')}>Low-pass</ActionButton>
          <ActionButton onClick={() => apply(toCentred(radialMask(N, radius, 'high')), 'high')}>High-pass</ActionButton>
          <ActionButton onClick={notch}>Remove spikes</ActionButton>
          <ActionButton onClick={() => apply(new Float64Array(N * N).fill(1), 'none')}>Keep everything</ActionButton>
          <ToggleButton
            pressed={noisy}
            onPressedChange={(v) => {
              setNoisy(v);
              setAction('none');
            }}
          >
            Interference
          </ToggleButton>
        </div>
        <div className="flex flex-wrap gap-2">
          <OptionGroup
            aria-label="Brush"
            options={[
              { value: 'remove', label: 'Brush removes' },
              { value: 'restore', label: 'Brush restores' },
            ]}
            value={paintMode}
            onValueChange={setPaintMode}
          />
          <OptionGroup
            aria-label="Image"
            options={[
              { value: 'scene', label: 'Landscape' },
              { value: 'phantom', label: 'Head phantom' },
            ]}
            value={base}
            onValueChange={setBase}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="filter radius (cycles)" value={radius} min={1} max={60} onValueChange={setRadius} />
          <LabeledSlider label="brush radius" value={brush} min={0} max={12} onValueChange={setBrush} />
        </div>
        <DemoNote>
          The image is {N} × {N}. Its spectrum is shown with zero frequency in the middle; filtering multiplies it by your mask (1 kept, 0 removed) and transforms
          back. The brush paints each point and its mirror image through the centre, so the result stays a real picture. Spikes are found by comparing every
          frequency with the median of those at the same distance from the centre.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
