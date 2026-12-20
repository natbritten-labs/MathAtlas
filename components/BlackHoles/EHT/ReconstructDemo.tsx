'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import {
  M87,
  MICROARCSEC,
  type Reconstruction,
  type SkyImage,
  STATIONS,
  dirtyImage,
  makeKernel,
  massAngle,
  raytracedTruth,
  reconstructStep,
  ringDiameter,
  startReconstruction,
  uvCoverage,
  visibilities,
} from '@/lib/black-holes/eht';
import { CanvasBox, INK, PlayButtons, fmt, label, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * Rebuild an image from the EHT's sparse Fourier samples. The truth is ray traced here; its
 * visibilities are sampled on the array's coverage; the dirty image is their plain inverse
 * transform; the reconstruction looks for a smooth, positive image that fits the samples.
 */

const N = 28;
const WIDTH_M = 32;
const UNIT = massAngle(6.5e9, 16.8e6);
const FOV = WIDTH_M * UNIT;
const ARRAYS = [
  { value: 2017, label: '2017 array' },
  { value: 2021, label: '2021 array' },
  { value: 0, label: 'Three telescopes' },
] as const;

/** Draw an image with a black-body-like palette: black, red, orange, white. */
function paint(ctx: CanvasRenderingContext2D, img: SkyImage, width: number, height: number, title: string) {
  const size = Math.min(width, height - 18);
  const x0 = (width - size) / 2;
  const cell = size / img.n;
  let max = 0;
  for (const v of img.pixels) max = Math.max(max, v);
  for (let j = 0; j < img.n; j++) {
    for (let i = 0; i < img.n; i++) {
      const t = max > 0 ? Math.max(0, img.pixels[j * img.n + i]) / max : 0;
      const r = Math.round(255 * Math.min(1, t * 1.6));
      const g = Math.round(255 * Math.max(0, Math.min(1, t * 1.6 - 0.45)));
      const b = Math.round(255 * Math.max(0, t * 2 - 1.4));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x0 + i * cell, 18 + j * cell, Math.ceil(cell), Math.ceil(cell));
    }
  }
  label(ctx, title, width / 2, 10, INK.text, 'center');
}

export function ReconstructDemo() {
  const [array, setArray] = useState<2017 | 2021 | 0>(2017);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const truth = useMemo(() => raytracedTruth(N, WIDTH_M, UNIT, 17), []);
  const setup = useMemo(() => {
    const stations = array === 0 ? STATIONS.filter((s) => ['ALMA', 'SMT', 'PV'].includes(s.id)) : STATIONS.filter((s) => s.since <= array);
    const uv = uvCoverage(stations, M87, { stepMinutes: 20 });
    const data = visibilities(truth, uv);
    return { uv, data, kernel: makeKernel(N, FOV, uv), dirty: dirtyImage(N, FOV, uv, data) };
  }, [array, truth]);
  const state = useRef<Reconstruction>(startReconstruction(N, FOV, 50 * MICROARCSEC));
  useEffect(() => {
    state.current = startReconstruction(N, FOV, 50 * MICROARCSEC);
    redraw();
  }, [setup, redraw]);

  useSimLoop(
    () => {
      state.current = reconstructStep(state.current, setup.kernel, setup.data, 4, 0.002);
      if (state.current.iterations >= 400) setRunning(false);
      redraw();
    },
    running,
    box,
  );

  const truthRef = useCanvas((ctx, w, h) => paint(ctx, truth, w, h, 'truth, ray traced'), [truth]);
  const dirtyRef = useCanvas((ctx, w, h) => paint(ctx, setup.dirty, w, h, 'dirty image'), [setup]);
  const recRef = useCanvas((ctx, w, h) => paint(ctx, state.current.img, w, h, 'reconstruction'), [tick, setup]);

  const dTruth = ringDiameter(truth) / MICROARCSEC;
  const dRec = state.current.iterations > 0 ? ringDiameter(state.current.img) / MICROARCSEC : NaN;
  const err = Math.abs(dRec / dTruth - 1);

  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-3 gap-2">
        <CanvasBox>
          <canvas ref={truthRef} className="h-[150px] w-full sm:h-[230px]" role="img" aria-label="The true image: a ring of light round a dark centre" />
        </CanvasBox>
        <CanvasBox>
          <canvas ref={dirtyRef} className="h-[150px] w-full sm:h-[230px]" role="img" aria-label="The dirty image: the inverse transform of the sparse samples" />
        </CanvasBox>
        <CanvasBox>
          <canvas ref={recRef} className="h-[150px] w-full sm:h-[230px]" role="img" aria-label={`The reconstruction after ${state.current.iterations} iterations`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Array"
          options={ARRAYS}
          value={array}
          onValueChange={(v) => {
            setArray(v);
            setRunning(true);
          }}
        />
        <PlayButtons
          running={running}
          onToggle={() => setRunning(!running)}
          onReset={() => {
            state.current = startReconstruction(N, FOV, 50 * MICROARCSEC);
            setRunning(true);
            redraw();
          }}
          resetLabel="Start again"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={setup.uv.length} label="Fourier samples" />
          <DemoStat value={state.current.iterations} label="iterations" />
          <DemoStat value={`${fmt(dTruth, 1)} µas`} label="true ring diameter" tone="amber" />
          <DemoStat value={Number.isFinite(dRec) ? `${fmt(dRec, 1)} µas` : '—'} label="reconstructed ring" tone="teal" />
        </div>
        <DemoCallout>
          {array === 0 ? (
            <>
              With three telescopes there are only {setup.uv.length} samples. The dirty image is a mess of stripes, and the reconstruction can only guess at a blob. Choose a full array.
            </>
          ) : state.current.iterations < 40 ? (
            <>
              The dirty image is what the samples alone give: the true ring, blurred and striped by every Fourier component that was not measured. The reconstruction starts from a featureless blob and
              moves brightness around to fit the samples, preferring smooth images.
            </>
          ) : (
            <>
              After {state.current.iterations} iterations the reconstructed ring is {fmt(dRec, 1)} µas across, {err < 0.1 ? 'within' : 'off by'} {fmt(err * 100, 0)}% of the truth. The size survives the
              sparse sampling well; the finer details, like the brighter side, are less sure.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Truth: gas on circular orbits down to 3M round a non-spinning hole, seen 17° from its axis and ray traced here, scaled to M87*’s mass and distance ({fmt(UNIT / MICROARCSEC, 2)} µas per M).
          Visibilities are exact and noiseless; real data have noise and calibration errors, and the EHT compared several independent imaging methods. The reconstruction minimises the misfit plus a
          smoothness penalty by projected gradient descent, keeping the image positive with fixed total flux.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
