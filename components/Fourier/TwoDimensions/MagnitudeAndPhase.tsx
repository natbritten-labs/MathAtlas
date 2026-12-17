'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fmt } from '@/components/Fourier/shared/plot';
import { correlation, hybrid, imageSpectrum, phantom, scene, shapes, stretch } from '@/lib/fourier/image';
import { ImageCanvas } from './ImageCanvas';

/**
 * Split two images' spectra into magnitude (how much of each wave) and phase (where each wave's
 * crests fall), then swap them. The results look like the image that gave the phase.
 */

const N = 128;
type Mode = 'swap' | 'phase' | 'magnitude';
type Pair = 'scene-shapes' | 'scene-phantom' | 'shapes-phantom';
const PAIRS: { value: Pair; label: string; a: () => Float64Array; b: () => Float64Array; names: [string, string] }[] = [
  { value: 'scene-shapes', label: 'Landscape and shapes', a: () => scene(N), b: () => shapes(N), names: ['landscape', 'shapes'] },
  { value: 'scene-phantom', label: 'Landscape and head phantom', a: () => scene(N), b: () => phantom(N), names: ['landscape', 'phantom'] },
  { value: 'shapes-phantom', label: 'Shapes and head phantom', a: () => shapes(N), b: () => phantom(N), names: ['shapes', 'phantom'] },
];

export function MagnitudeAndPhase() {
  const [pair, setPair] = useState<Pair>('scene-shapes');
  const [mode, setMode] = useState<Mode>('swap');
  const entry = PAIRS.find((p) => p.value === pair) ?? PAIRS[0];
  const [nameA, nameB] = entry.names;

  const { a, b, A, B } = useMemo(() => {
    const ia = entry.a();
    const ib = entry.b();
    return { a: ia, b: ib, A: imageSpectrum(ia, N), B: imageSpectrum(ib, N) };
  }, [entry]);

  const [left, right] = useMemo(() => {
    if (mode === 'swap') return [hybrid(A, B, N), hybrid(B, A, N)];
    if (mode === 'phase') return [hybrid(null, A, N), hybrid(null, B, N)];
    return [hybrid(A, null, N), hybrid(B, null, N)];
  }, [A, B, mode]);

  const leftShown = useMemo(() => stretch(left), [left]);
  const rightShown = useMemo(() => stretch(right), [right]);
  const leftVsA = correlation(left, a);
  const leftVsB = correlation(left, b);
  const rightVsA = correlation(right, a);
  const rightVsB = correlation(right, b);

  const captions: Record<Mode, [string, string]> = {
    swap: [`magnitude of ${nameA}, phase of ${nameB}`, `magnitude of ${nameB}, phase of ${nameA}`],
    phase: [`phase of ${nameA} only`, `phase of ${nameB} only`],
    magnitude: [`magnitude of ${nameA} only`, `magnitude of ${nameB} only`],
  };

  let message: string;
  if (mode === 'swap')
    message = `The first hybrid matches the ${nameB} (correlation ${fmt(leftVsB, 2)}) far better than the ${nameA} (${fmt(leftVsA, 2)}), even though every wave in it has exactly the ${nameA}’s strength. The phase decides where edges go, and edges are what we see.`;
  else if (mode === 'phase')
    message = `Every wave set to the same strength, keeping only the phases: the outlines survive (correlation ${fmt(leftVsA, 2)} and ${fmt(rightVsB, 2)} with the originals). Equal strengths boost the fine waves, so it looks like an edge drawing.`;
  else
    message = `Every phase set to zero, keeping only the strengths: nothing recognisable is left (correlation ${fmt(leftVsA, 2)} and ${fmt(rightVsB, 2)}). All the waves now crest together at the corner, so the energy piles up there.`;

  return (
    <DemoFrame>
      <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-4 sm:p-4">
        <ImageCanvas values={a} size={N} label={`Image A: ${nameA}`} caption={`A: ${nameA}`} />
        <ImageCanvas values={b} size={N} label={`Image B: ${nameB}`} caption={`B: ${nameB}`} />
        <ImageCanvas values={leftShown} size={N} label={captions[mode][0]} caption={captions[mode][0]} />
        <ImageCanvas values={rightShown} size={N} label={captions[mode][1]} caption={captions[mode][1]} />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(leftVsA, 2)} label="third image vs A" />
          <DemoStat value={fmt(leftVsB, 2)} label="third image vs B" tone={leftVsB > leftVsA ? 'emerald' : undefined} />
          <DemoStat value={fmt(rightVsA, 2)} label="fourth image vs A" tone={rightVsA > rightVsB ? 'emerald' : undefined} />
          <DemoStat value={fmt(rightVsB, 2)} label="fourth image vs B" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <OptionGroup
          aria-label="What to keep"
          options={[
            { value: 'swap', label: 'Swap magnitude and phase' },
            { value: 'phase', label: 'Phase only' },
            { value: 'magnitude', label: 'Magnitude only' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        <OptionGroup aria-label="Pair of images" options={PAIRS.map(({ value, label }) => ({ value, label }))} value={pair} onValueChange={setPair} />
        <DemoNote>
          Each image’s {N} × {N} FFT gives F = |F|e<sup>iφ</sup> at every frequency. The hybrids use |F<sub>A</sub>|e<sup>iφ<sub>B</sub></sup> and the reverse,
          then the inverse FFT. Results are stretched to fill black to white. Correlation is Pearson’s, from −1 to 1. Images are drawn by the page, not loaded.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
