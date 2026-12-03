'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { GRAY, MAGMA, paintGrid, useLoop } from '@/components/Fourier/shared/kit';
import { imageSpectrum, logMagnitudeCentered, phantom, shiftedToNatural } from '@/lib/fourier/image';
import { reconstructMagnitude, rmsError, scanPlan, type ScanPattern } from '@/lib/fourier/mri';

/**
 * MRI k-space, filled one readout line at a time. The image on the right
 * is the inverse FFT of what has been measured so far, with the rest left
 * at zero. Skip lines to save time and the image folds over itself.
 */

const N = 128;
const TR = 0.5; // seconds per readout line, typical of a T1-weighted spin-echo scan

const PATTERNS: { value: ScanPattern; label: string }[] = [
  { value: 'sequential', label: 'Line by line' },
  { value: 'center-out', label: 'Centre out' },
  { value: 'skip2', label: 'Every 2nd line' },
  { value: 'skip4', label: 'Every 4th line' },
  { value: 'random', label: 'Random lines' },
  { value: 'radial', label: 'Radial spokes' },
];

const EXPLAIN: Record<ScanPattern, string> = {
  sequential:
    'Lines arrive from the top of k-space to the bottom. The picture stays dark until the scan reaches the bright centre, where the coarse shape lives; the outer lines then add the edges.',
  'center-out':
    'Measuring the centre first gives a recognisable, blurry head almost immediately. The rest of the scan only sharpens it.',
  skip2:
    'Half the lines, half the time. Missing every other line halves the field of view, so the head’s top and bottom halves fold onto each other: a ghost shifted by half the image.',
  skip4:
    'A quarter of the lines makes the field of view a quarter as tall, so four overlapping copies of the head stack up.',
  random:
    'A full centre plus a random quarter of the outer lines. The missing data no longer folds into neat ghosts; it spreads into noise-like smudges, which compressed-sensing reconstruction can largely remove.',
  radial:
    'Spokes through the centre, about a third as many as full sampling would need. Every spoke passes through the centre, so contrast is good early, and undersampling shows up as fine streaks instead of ghosts.',
};

export function MriKSpaceDemo() {
  const [pattern, setPattern] = useState<ScanPattern>('center-out');
  const [acquired, setAcquired] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(24);
  const frameRef = useRef<HTMLDivElement>(null);
  const kCanvas = useRef<HTMLCanvasElement>(null);
  const imgCanvas = useRef<HTMLCanvasElement>(null);

  const truth = useMemo(() => phantom(N), []);
  const spec = useMemo(() => imageSpectrum(truth, N), [truth]);
  const logMag = useMemo(() => logMagnitudeCentered(spec), [spec]);
  const plan = useMemo(() => scanPlan(pattern, N), [pattern]);

  const mask = useMemo(() => {
    const m = new Uint8Array(N * N);
    for (let l = 0; l < acquired; l++) for (const i of plan[l]) m[i] = 1;
    return m;
  }, [plan, acquired]);
  const newest = useMemo(() => new Set(acquired > 0 ? plan[acquired - 1] : []), [plan, acquired]);
  const recon = useMemo(() => reconstructMagnitude(spec, mask), [spec, mask]);

  const acqRef = useRef(acquired);
  acqRef.current = acquired;
  const carry = useRef(0);
  useLoop(frameRef, playing, (dt) => {
    carry.current += dt * speed;
    if (carry.current < 1) return;
    const add = Math.floor(carry.current);
    carry.current -= add;
    const next = Math.min(plan.length, acqRef.current + add);
    setAcquired(next);
    if (next >= plan.length) setPlaying(false);
  });

  useEffect(() => {
    paintGrid(kCanvas.current, logMag, N, N, {
      lut: MAGMA,
      tint: (i, rgb) => {
        const nat = shiftedToNatural(i % N, Math.floor(i / N), N);
        if (newest.has(nat)) {
          rgb[0] = 110;
          rgb[1] = 240;
          rgb[2] = 255;
        } else if (!mask[nat]) {
          rgb[0] = 8;
          rgb[1] = 8;
          rgb[2] = 22;
        }
      },
    });
  }, [logMag, mask, newest]);

  useEffect(() => paintGrid(imgCanvas.current, recon, N, N, { lut: GRAY, lo: 0, hi: 1 }), [recon]);

  const restart = (p = pattern) => {
    setPattern(p);
    setAcquired(0);
    carry.current = 0;
    setPlaying(true);
  };

  const err = rmsError(recon, truth);
  const fullLines = N;
  const panel = 'aspect-square w-full overflow-hidden rounded-md bg-[#0a0a1a]';

  return (
    <DemoFrame>
      <div ref={frameRef} className="grid grid-cols-2 gap-3 bg-[#0a0a1a] p-3">
        <figure>
          <div className={panel}>
            <canvas ref={kCanvas} className="h-full w-full [image-rendering:pixelated]" role="img" aria-label="k-space as it is measured" />
          </div>
          <figcaption className="mt-1 text-xs text-slate-400">k-space measured so far (cyan = latest line)</figcaption>
        </figure>
        <figure>
          <div className={panel}>
            <canvas ref={imgCanvas} className="h-full w-full" role="img" aria-label="Image reconstructed by inverse FFT" />
          </div>
          <figcaption className="mt-1 text-xs text-slate-400">Image = |inverse FFT| of the measured data</figcaption>
        </figure>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Scan pattern" options={PATTERNS} value={pattern} onValueChange={(p) => restart(p)} />
        <div className="flex flex-wrap items-end gap-4">
          <ActionButton
            primary
            onClick={() => {
              if (acquired >= plan.length) restart();
              else setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : acquired >= plan.length ? 'Rescan' : 'Scan'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setAcquired(plan.length);
            }}
          >
            Finish
          </ActionButton>
          <LabeledSlider
            className="min-w-[160px] flex-1"
            label="Lines measured"
            value={acquired}
            displayValue={`${acquired} / ${plan.length}`}
            min={0}
            max={plan.length}
            onValueChange={(v) => {
              setPlaying(false);
              setAcquired(v);
            }}
          />
          <LabeledSlider className="min-w-[140px] flex-1" label="Playback speed" value={speed} displayValue={`${speed} lines/s`} min={4} max={96} onValueChange={setSpeed} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${((acquired * TR) / 60).toFixed(1)} min`} label={`scan time at ${TR} s per line`} />
          <DemoStat value={`${((plan.length / fullLines) * 100).toFixed(0)}%`} label="of a full scan's lines" />
          <DemoStat value={err.toFixed(3)} label="RMS error vs the true image" alarming={acquired >= plan.length && err > 0.02} />
        </div>
        <DemoCallout>{EXPLAIN[pattern]}</DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
