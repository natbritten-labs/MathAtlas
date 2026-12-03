'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { GRAY, MAGMA, paintGrid, useLoop } from '@/components/Fourier/shared/kit';
import {
  checkerboard,
  energyFraction,
  imageSpectrum,
  logMagnitudeCentered,
  mirrorIndex2d,
  phantom,
  planeWave,
  reconstruct,
  renderPlaneWave,
  scene,
  shiftedToNatural,
  topWavesMask,
  wavesByMagnitude,
  type ImageSpectrum,
} from '@/lib/fourier/image';

/**
 * Build an image from waves: the 2D plane waves of an image's spectrum are
 * added largest first, like a progressive JPEG loading. The left panel
 * shows the wave just added, the next shows the running sum, and the
 * spectrum lights up each frequency as it joins.
 */

const N = 128;

type Source = 'scene' | 'phantom' | 'checker' | 'letters';

const SOURCES: { value: Source; label: string }[] = [
  { value: 'scene', label: 'Scene' },
  { value: 'phantom', label: 'Head phantom' },
  { value: 'letters', label: 'Letters' },
  { value: 'checker', label: 'Checkerboard' },
];

function letters(): Float64Array {
  const c = document.createElement('canvas');
  c.width = N;
  c.height = N;
  const ctx = c.getContext('2d');
  const out = new Float64Array(N * N);
  if (!ctx) return out;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, N, N);
  ctx.fillStyle = '#fff';
  ctx.font = `bold ${N * 0.42}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Fx', N / 2, N * 0.52);
  const d = ctx.getImageData(0, 0, N, N).data;
  for (let i = 0; i < N * N; i++) out[i] = d[i * 4] / 255;
  return out;
}

function sourceImage(s: Source): Float64Array {
  switch (s) {
    case 'phantom':
      return phantom(N);
    case 'checker':
      return checkerboard(N, 8);
    case 'letters':
      return letters();
    default:
      return scene(N);
  }
}

/** Waves per second while playing: one at a time at first, then faster and faster. */
const rate = (k: number) => (k < 12 ? 2.5 : k < 60 ? 8 : Math.max(20, k * 0.5));

export function WaveBuilderDemo() {
  const [source, setSource] = useState<Source>('scene');
  const [count, setCount] = useState(1);
  const [playing, setPlaying] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const waveCanvas = useRef<HTMLCanvasElement>(null);
  const sumCanvas = useRef<HTMLCanvasElement>(null);
  const specCanvas = useRef<HTMLCanvasElement>(null);
  const origCanvas = useRef<HTMLCanvasElement>(null);

  const [pixels, setPixels] = useState<Float64Array | null>(null);
  useEffect(() => setPixels(sourceImage(source)), [source]); // needs the DOM for the letters
  const spec = useMemo<ImageSpectrum | null>(() => (pixels ? imageSpectrum(pixels, N) : null), [pixels]);
  const order = useMemo(() => (spec ? wavesByMagnitude(spec) : new Int32Array(0)), [spec]);
  const total = order.length;
  const logMag = useMemo(() => (spec ? logMagnitudeCentered(spec) : null), [spec]);

  const countRef = useRef(count);
  countRef.current = count;
  const carry = useRef(0);
  useLoop(frameRef, playing, (dt) => {
    carry.current += dt * rate(countRef.current);
    if (carry.current < 1) return;
    const add = Math.floor(carry.current);
    carry.current -= add;
    const next = Math.min(total, countRef.current + add);
    setCount(next);
    if (next >= total) setPlaying(false);
  });

  const mask = useMemo(() => topWavesMask(order, count, N), [order, count]);

  useEffect(() => {
    if (!spec) return;
    paintGrid(origCanvas.current, pixels!, N, N, { lut: GRAY });
  }, [spec, pixels]);

  useEffect(() => {
    if (!spec || count < 1) return;
    paintGrid(sumCanvas.current, reconstruct(spec, mask), N, N, { lut: GRAY });
    const w = planeWave(spec, order[count - 1]);
    const img = new Float64Array(N * N);
    renderPlaneWave({ ...w, amplitude: 1 }, N, img);
    paintGrid(waveCanvas.current, img, N, N, { lut: GRAY, lo: -1, hi: 1 });
  }, [spec, mask, order, count]);

  useEffect(() => {
    if (!logMag || !spec) return;
    const latest = order[count - 1];
    const latestMirror = latest === undefined ? -1 : mirrorIndex2d(latest, N);
    paintGrid(specCanvas.current, logMag, N, N, {
      lut: MAGMA,
      tint: (i, rgb) => {
        const nat = shiftedToNatural(i % N, Math.floor(i / N), N);
        if (nat === latest || nat === latestMirror) {
          rgb[0] = 120;
          rgb[1] = 255;
          rgb[2] = 200;
        } else if (!mask[nat]) {
          rgb[0] *= 0.22;
          rgb[1] *= 0.22;
          rgb[2] *= 0.3;
        }
      },
    });
  }, [logMag, spec, mask, order, count]);

  const wave = spec && count >= 1 ? planeWave(spec, order[count - 1]) : null;
  const energy = spec ? energyFraction(spec, mask) : 0;
  const sliderPos = total ? Math.log(count) / Math.log(total) : 0;

  const describe = (fx: number, fy: number) => {
    if (fx === 0 && fy === 0) return 'the average brightness (a flat wave)';
    const cyc = Math.hypot(fx, fy);
    const ang = ((Math.atan2(fy, fx) * 180) / Math.PI + 180) % 180;
    return `${cyc.toFixed(1)} cycles across, crests at ${ang.toFixed(0)}° to the vertical`;
  };

  const panel = 'aspect-square w-full overflow-hidden rounded-md bg-[#0a0a1a]';

  return (
    <DemoFrame>
      <div ref={frameRef} className="grid grid-cols-2 gap-3 bg-[#0a0a1a] p-3 md:grid-cols-4">
        {[
          { ref: waveCanvas, caption: `Wave #${count}`, pixelated: false },
          { ref: sumCanvas, caption: `Sum of the first ${count.toLocaleString()}`, pixelated: false },
          { ref: specCanvas, caption: 'Spectrum (lit = added, green = newest)', pixelated: true },
          { ref: origCanvas, caption: 'Original', pixelated: false },
        ].map(({ ref, caption, pixelated }) => (
          <figure key={caption.split(' ')[0]}>
            <div className={panel}>
              <canvas ref={ref} className={`h-full w-full ${pixelated ? '[image-rendering:pixelated]' : ''}`} role="img" aria-label={caption} />
            </div>
            <figcaption className="mt-1 truncate text-xs text-slate-400">{caption}</figcaption>
          </figure>
        ))}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Image"
          options={SOURCES}
          value={source}
          onValueChange={(s) => {
            setSource(s);
            setCount(1);
            setPlaying(true);
          }}
        />
        <div className="flex flex-wrap items-end gap-4">
          <ActionButton
            primary
            onClick={() => {
              if (count >= total) setCount(1);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : count >= total ? 'Replay' : count > 1 ? 'Continue' : 'Build'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setCount((c) => Math.min(total, c + 1));
            }}
          >
            Add one wave
          </ActionButton>
          <LabeledSlider
            className="min-w-[200px] flex-1"
            label="Waves added (log scale)"
            value={sliderPos}
            displayValue={`${count.toLocaleString()} of ${total.toLocaleString()}`}
            min={0}
            max={1}
            step={0.001}
            onValueChange={(u) => {
              setPlaying(false);
              setCount(Math.max(1, Math.min(total, Math.round(Math.exp(u * Math.log(total))))));
            }}
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${(energy * 100).toFixed(2)}%`} label="of the energy captured" />
          <DemoStat value={`${((count / Math.max(1, total)) * 100).toFixed(1)}%`} label="of the waves used" />
          <DemoStat value={wave ? wave.amplitude.toFixed(3) : '—'} label="amplitude of the newest wave" />
        </div>
        {wave && (
          <p className="text-sm text-muted-foreground">
            Newest wave: {describe(wave.fx, wave.fy)}.
          </p>
        )}
        <DemoNote>
          Each wave is a frequency of the {N}×{N} spectrum together with its mirror image, which together make one real
          stripe pattern A·cos(2π(fₓx + f<sub>y</sub> y)/{N} + φ). The wave panel shows its shape at full contrast; its true size is
          the amplitude above. The running sum is exactly the inverse FFT of the spectrum with only these waves switched on.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
