'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { MAGMA, useLoop } from '@/components/Fourier/shared/kit';
import { fmt } from '@/components/Fourier/shared/plot';
import { ImageCanvas } from '@/components/Fourier/TwoDimensions/ImageCanvas';
import { imageSpectrum, logMagnitudeCentered, phantom, shiftedToNatural } from '@/lib/fourier/image';
import { reconstructMagnitude, rmsError, scanPlan, type ScanPattern } from '@/lib/fourier/mri';
import { backProject, phantomSinogram, projectionAngles } from '@/lib/fourier/ct';
import { aperture, diffractionImage, type Aperture } from '@/lib/fourier/optics';

/**
 * Three ways of seeing inside things that all go through a 2D Fourier transform: an MRI scanner
 * records the transform directly, line by line; a CT scanner records projections, each of which
 * is one slice of the transform; and a diffraction pattern is the transform made by light itself.
 */

type Mode = 'mri' | 'ct' | 'diffraction';
const N = 64;

export function ImagingLab() {
  const [mode, setMode] = useState<Mode>('mri');
  return (
    <DemoFrame>
      <div className="px-3 pt-3 sm:px-4 sm:pt-4">
        <OptionGroup
          aria-label="Imaging method"
          options={[
            { value: 'mri', label: 'MRI' },
            { value: 'ct', label: 'CT' },
            { value: 'diffraction', label: 'Diffraction' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
      </div>
      {mode === 'mri' ? <Mri /> : mode === 'ct' ? <Ct /> : <Diffraction />}
    </DemoFrame>
  );
}

const PATTERNS: { value: ScanPattern; label: string }[] = [
  { value: 'sequential', label: 'Top to bottom' },
  { value: 'center-out', label: 'Centre out' },
  { value: 'skip2', label: 'Every 2nd line' },
  { value: 'random', label: 'Random lines' },
  { value: 'radial', label: 'Spokes' },
];

function Mri() {
  const ref = useRef<HTMLDivElement>(null);
  const [pattern, setPattern] = useState<ScanPattern>('center-out');
  const [lines, setLines] = useState(N); // start with a full scan on show
  const [scanning, setScanning] = useState(false);
  const img = useMemo(() => phantom(N), []);
  const spec = useMemo(() => imageSpectrum(img, N), [img]);
  const kspace = useMemo(() => logMagnitudeCentered(spec), [spec]);
  const plan = useMemo(() => scanPlan(pattern, N), [pattern]);
  const total = plan.length;
  const done = Math.min(lines, total);

  const mask = useMemo(() => {
    const m = new Uint8Array(N * N);
    for (let l = 0; l < done; l++) for (const i of plan[l]) m[i] = 1;
    return m;
  }, [plan, done]);
  const image = useMemo(() => reconstructMagnitude(spec, mask), [spec, mask]);
  // the k-space view is centred; mark the samples not yet recorded
  const acquiredCentred = useMemo(() => {
    const out = new Uint8Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) out[y * N + x] = mask[shiftedToNatural(x, y, N)];
    return out;
  }, [mask]);
  const error = rmsError(image, img);

  const progress = useRef(0);
  useLoop(ref, scanning, (dt) => {
    progress.current += dt * Math.max(6, total / 4);
    const next = Math.floor(progress.current);
    if (next >= total) {
      setScanning(false);
      setLines(total);
    } else setLines(next);
  });

  const scan = () => {
    progress.current = 0;
    setLines(0);
    setScanning(true);
  };

  const fullLines = N; // a full Cartesian scan records N lines
  let message: string;
  if (done === 0) message = 'Nothing recorded yet. Press Scan: each line the scanner records is one row of the picture’s 2D Fourier transform, called k-space.';
  else if (done < total)
    message =
      pattern === 'center-out'
        ? 'The centre of k-space holds the slow waves, which carry most of the brightness, so the picture appears blurred almost at once and sharpens as the outer lines arrive.'
        : pattern === 'sequential'
          ? 'Starting at one edge of k-space records only fine detail at first, so the picture stays faint until the scan reaches the middle.'
          : `${done} of ${total} lines recorded.`;
  else if (pattern === 'skip2') message = `Recording every second line halves the scan time, but it halves the field of view too: the head folds over onto itself, a copy shifted by half the picture. This is the “wrap-around” ghost radiographers learn to spot.`;
  else if (pattern === 'random')
    message = `Only ${total} of ${fullLines} lines, with the centre kept and a random quarter of the rest. The missing lines leave blur and noise-like streaks rather than one clean ghost; compressed-sensing scanners fill in such gaps by assuming the picture is simple.`;
  else if (pattern === 'radial') message = `${total} spokes through the centre, snapped to the grid. Gaps between the spokes at high frequencies show up as fine streaks around edges.`;
  else message = 'Every line recorded: the inverse transform gives the picture exactly. Press Scan to watch it being acquired, or pick a faster pattern.';

  return (
    <div ref={ref}>
      <div className="grid grid-cols-2 gap-3 p-3 sm:p-4">
        <ImageCanvas
          values={kspace}
          size={N}
          lut={MAGMA}
          lo={0.1}
          hi={0.85}
          tint={(i, rgb) => {
            if (!acquiredCentred[i]) {
              rgb[0] = 0.12 * rgb[0] + 14;
              rgb[1] = 0.12 * rgb[1] + 14;
              rgb[2] = 0.12 * rgb[2] + 30;
            }
          }}
          label="k-space: the recorded part of the image's 2D Fourier transform"
          caption="k-space (recorded part lit)"
        />
        <ImageCanvas values={image} size={N} label="The picture reconstructed from what has been recorded" caption="picture = inverse transform" />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${done} / ${total}`} label="lines recorded" />
          <DemoStat value={`${fmt((100 * total) / fullLines, 0)}%`} label="scan time vs full scan" />
          <DemoStat value={fmt(error, 3)} label="rms error" tone={error < 1e-6 ? 'emerald' : undefined} />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={scan}>{scanning ? 'Restart scan' : 'Scan'}</ActionButton>
          <ActionButton
            onClick={() => {
              setScanning(false);
              setLines(total);
            }}
          >
            Finish
          </ActionButton>
        </div>
        <OptionGroup
          aria-label="Scan pattern"
          options={PATTERNS}
          value={pattern}
          onValueChange={(p) => {
            setPattern(p);
            setScanning(false);
            setLines(0);
          }}
        />
        <DemoNote>
          A {N} × {N} Shepp–Logan head phantom (a standard test picture made of ellipses). Real scanners record complex k-space through coils and gradients;
          here k-space is simply the phantom’s FFT, and the picture shown is the magnitude of the inverse FFT with unrecorded samples set to zero.
        </DemoNote>
      </DemoControls>
    </div>
  );
}

const D = 96;

function Ct() {
  const [count, setCount] = useState(12);
  const [filtered, setFiltered] = useState(true);
  const angles = useMemo(() => projectionAngles(count), [count]);
  const sino = useMemo(() => phantomSinogram(angles, D), [angles]);
  const recon = useMemo(() => backProject(sino, angles, D, N, filtered), [sino, angles, filtered]);
  const truth = useMemo(() => phantom(N), []);
  const shown = useMemo(() => {
    if (filtered) return recon;
    // plain back-projection has the wrong scale; stretch it to its own range for display
    let max = 0;
    for (const v of recon) max = Math.max(max, v);
    return recon.map((v) => (max > 0 ? v / max : 0));
  }, [recon, filtered]);
  // the sinogram as a square picture: rows are angles, resampled to N rows; columns detectors
  const sinoImage = useMemo(() => {
    const out = new Float64Array(N * N);
    let max = 0;
    for (const v of sino) max = Math.max(max, v);
    for (let y = 0; y < N; y++) {
      const a = Math.min(count - 1, Math.floor((y / N) * count));
      for (let x = 0; x < N; x++) out[y * N + x] = sino[a * D + Math.floor((x / N) * D)] / (max || 1);
    }
    return out;
  }, [sino, count]);
  const error = rmsError(recon, truth);

  let message: string;
  if (!filtered)
    message =
      'Plain back-projection smears each shadow back across the picture. The result is the right shape but heavily blurred, because the slices crowd together near the centre of the Fourier plane, over-weighting slow waves.';
  else if (count <= 4) message = `${count} angle${count === 1 ? '' : 's'}: the picture is a few crossed streaks. Each projection fills in only one line through the centre of the Fourier plane.`;
  else if (count < 40) message = `${count} angles: the head is recognisable, but streaks fan out where the lines in the Fourier plane leave gaps between them.`;
  else message = `${count} angles: enough lines through the Fourier plane that the ramp-filtered back-projection recovers the phantom, up to the grid’s resolution.`;

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 p-3 sm:p-4">
        <ImageCanvas values={sinoImage} size={N} label="The sinogram: one row per angle, each the X-ray shadow from that direction" caption="sinogram (angle down, detector across)" />
        <ImageCanvas values={shown} size={N} label="The reconstructed slice" caption={filtered ? 'filtered back-projection' : 'plain back-projection'} />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count} label="angles over 180°" />
          <DemoStat value={D} label="detectors" />
          <DemoStat value={filtered ? fmt(error, 3) : '—'} label="rms error" tone={filtered && error < 0.08 ? 'emerald' : undefined} />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <LabeledSlider label="number of angles" value={count} min={1} max={180} onValueChange={setCount} />
        <ToggleButton pressed={filtered} onPressedChange={setFiltered}>
          Ramp filter
        </ToggleButton>
        <DemoNote>
          The projections are exact line integrals through the phantom’s ellipses, as an ideal scanner would measure them. The ramp filter multiplies each
          projection’s transform by |frequency|, undoing the crowding of slices at the centre, before every projection is smeared back along its rays.
        </DemoNote>
      </DemoControls>
    </div>
  );
}

const APERTURES: { value: Aperture; label: string }[] = [
  { value: 'slit', label: 'Slit' },
  { value: 'double-slit', label: 'Two slits' },
  { value: 'circle', label: 'Round hole' },
  { value: 'grating', label: 'Grating' },
  { value: 'lattice', label: 'Crystal lattice' },
];
const M = 128;

function Diffraction() {
  const [kind, setKind] = useState<Aperture>('double-slit');
  const [size, setSize] = useState(4);
  const [spacing, setSpacing] = useState(16);
  const width = kind === 'grating' ? Math.min(size, spacing - 1) : size;
  const mask = useMemo(() => aperture(kind, M, kind === 'circle' ? width * 4 : width, spacing), [kind, width, spacing]);
  const pattern = useMemo(() => diffractionImage(mask, M), [mask]);
  const usesSpacing = kind === 'double-slit' || kind === 'grating' || kind === 'lattice';

  const messages: Record<Aperture, string> = {
    slit: 'A narrow slit spreads light widely across it: the pattern is the slit’s transform, a sinc, with dark gaps. Make the slit wider and the pattern shrinks.',
    'double-slit': `Young’s two slits: fine fringes spaced ${fmt(M / spacing, 1)} pixels apart, the transform of the gap between the slits, inside the broad envelope of one slit.`,
    circle: 'A round hole gives the Airy pattern: a bright disc and faint rings. It sets the sharpest detail any lens or telescope of that width can resolve.',
    grating: 'Many evenly spaced lines send light into a few sharp directions, the grating’s orders. Spectrometers use them to split light into colours.',
    lattice: `A regular lattice of holes gives a lattice of spots, spaced as the inverse of the hole spacing. X-rays through a crystal do the same, and reading the spots back gives the arrangement of the atoms.`,
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 p-3 sm:p-4">
        <ImageCanvas values={mask} size={M} label="The aperture light passes through" caption="aperture" />
        <ImageCanvas values={pattern} size={M} lut={MAGMA} lo={0.2} hi={0.95} label="Its far-field diffraction pattern, on a log scale" caption="diffraction pattern (log scale)" />
      </div>
      <DemoControls>
        <DemoCallout>{messages[kind]}</DemoCallout>
        <OptionGroup aria-label="Aperture" options={APERTURES} value={kind} onValueChange={setKind} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label={kind === 'circle' ? 'hole diameter' : 'opening width'} value={width} min={1} max={kind === 'grating' ? Math.max(1, spacing - 1) : 10} onValueChange={setSize} />
          {usesSpacing && <LabeledSlider label="spacing" value={spacing} min={6} max={32} step={2} onValueChange={setSpacing} />}
        </div>
        <DemoNote>
          Far from the aperture, the light’s amplitude is the aperture’s 2D Fourier transform; film records its squared magnitude, drawn here on a log
          scale as a long exposure would show it. The phase is lost, which is why crystallographers need extra tricks to work back to the structure.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
