'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MAGMA } from '@/components/Fourier/shared/kit';
import { fmt } from '@/components/Fourier/shared/plot';
import {
  checkerboard, energyFraction, imageSpectrum, logMagnitudeCentered, mirrorIndex2d, planeWave, reconstruct, renderPlaneWave, scene, shapes, shiftedToNatural, stretch,
  stripes, topWavesMask, wavesByMagnitude,
} from '@/lib/fourier/image';
import { rmsError } from '@/lib/fourier/mri';
import { ImageCanvas } from './ImageCanvas';

/**
 * Every image is a sum of plane waves. The spectrum shows them all, brightest where a wave is
 * strongest; rebuild the image from the largest ones, or click the spectrum to see one wave alone.
 */

const N = 64;
type ImageId = 'scene' | 'shapes' | 'stripes' | 'checks';
const IMAGES: { value: ImageId; label: string }[] = [
  { value: 'scene', label: 'Landscape' },
  { value: 'shapes', label: 'Shapes' },
  { value: 'stripes', label: 'Stripes' },
  { value: 'checks', label: 'Checkerboard' },
];

function makeImage(id: ImageId): Float64Array {
  if (id === 'scene') return scene(N);
  if (id === 'shapes') return shapes(N);
  if (id === 'stripes') return stripes(N, Math.PI / 6, 6);
  return checkerboard(N, 8);
}

const countFromSlider = (s: number, total: number) => Math.max(1, Math.round(Math.exp((s / 100) * Math.log(total))));

export function WavesOfAnImage() {
  const [id, setId] = useState<ImageId>('scene');
  const [slider, setSlider] = useState(55);
  const [picked, setPicked] = useState<number | null>(null);

  const image = useMemo(() => makeImage(id), [id]);
  const spec = useMemo(() => imageSpectrum(image, N), [image]);
  const order = useMemo(() => wavesByMagnitude(spec), [spec]);
  const shownSpectrum = useMemo(() => logMagnitudeCentered(spec), [spec]);
  const total = order.length;
  const count = countFromSlider(slider, total);
  const mask = useMemo(() => topWavesMask(order, count, N), [order, count]);
  const rebuilt = useMemo(() => reconstruct(spec, mask), [spec, mask]);
  const energy = energyFraction(spec, mask);
  const error = rmsError(rebuilt, image);

  const wave = picked === null ? null : planeWave(spec, picked);
  const waveImage = useMemo(() => {
    if (picked === null) return null;
    const out = new Float64Array(N * N);
    renderPlaneWave(planeWave(spec, picked), N, out);
    return stretch(out);
  }, [spec, picked]);

  const tint = (i: number, rgb: [number, number, number]) => {
    const dx = i % N;
    const dy = Math.floor(i / N);
    const natural = shiftedToNatural(dx, dy, N);
    if (picked !== null && (natural === picked || natural === mirrorIndex2d(picked, N))) {
      rgb[0] = 253;
      rgb[1] = 224;
      rgb[2] = 71;
      return;
    }
    if (!mask[natural]) {
      rgb[0] *= 0.3;
      rgb[1] *= 0.3;
      rgb[2] *= 0.3;
    }
  };

  const pick = (x: number, y: number) => setPicked(shiftedToNatural(x, y, N));

  let message: string;
  if (wave && picked !== null) {
    const fx = wave.fx;
    const fy = wave.fy;
    const cycles = Math.hypot(fx, fy);
    message =
      fx === 0 && fy === 0
        ? `The centre of the spectrum is the zero-frequency wave: a flat grey at the image’s average brightness, ${fmt(wave.amplitude, 3)}.`
        : `You picked the wave with ${fx} cycles across and ${fy} down: stripes ${fmt(cycles, 1)} cycles across the image, running at right angles to the line from the centre to your click. Its amplitude here is ${fmt(wave.amplitude, 4)}. Points further from the centre are finer stripes.`;
  } else if (count <= 3) {
    message = `With only ${count} wave${count === 1 ? '' : 's'}, the picture is little more than its average brightness. Slide right to add waves, largest first.`;
  } else {
    message = `The largest ${count} of ${total} waves carry ${fmt(100 * energy, 2)}% of the image’s energy, and the picture is already recognisable: most of an image is in a few large, slow waves. Click the spectrum to see any single wave.`;
  }

  return (
    <DemoFrame>
      <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-4 sm:p-4">
        <ImageCanvas values={image} size={N} label="The original image" caption="original" />
        <ImageCanvas values={rebuilt} size={N} label="The image rebuilt from its largest waves" caption={`largest ${count} waves`} />
        <ImageCanvas
          values={shownSpectrum}
          size={N}
          lut={MAGMA}
          lo={0.12}
          hi={0.8}
          tint={tint}
          onPixel={pick}
          label="The spectrum: brightness shows each wave's size, the centre is zero frequency; click to pick a wave"
          caption="spectrum (click a point)"
        />
        {waveImage ? (
          <ImageCanvas values={waveImage} size={N} label="The single wave you picked" caption={wave ? `wave (${wave.fx}, ${wave.fy})` : ''} />
        ) : (
          <figure className="flex aspect-square w-full items-center justify-center rounded border border-dashed border-border p-2 text-center text-xs text-muted-foreground">
            Click the spectrum to see one wave here
          </figure>
        )}
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${count} / ${total}`} label="waves used (conjugate pairs)" />
          <DemoStat value={`${fmt(100 * energy, 2)}%`} label="energy kept" />
          <DemoStat value={fmt(error, 4)} label="rms error" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <OptionGroup
          aria-label="Image"
          options={IMAGES}
          value={id}
          onValueChange={(v) => {
            setId(v);
            setPicked(null);
          }}
        />
        <LabeledSlider label="waves kept (largest first)" value={slider} min={0} max={100} displayValue={`${count}`} onValueChange={setSlider} />
        <DemoNote>
          A {N} × {N} image has {N * N} complex Fourier coefficients. For a real image they come in conjugate pairs F(−u, −v) = F(u, v)*, and each pair is one real
          wave A cos(2π(ux + vy)/{N} + φ). The spectrum is shown with zero frequency in the middle on a log scale. Wave (1, 0) is one cycle across;
          dimmed points are waves left out.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
