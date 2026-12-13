'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { paintGrid, useLoop } from '@/components/Fourier/shared/kit';
import { fmt } from '@/components/Fourier/shared/plot';
import { seededRandom } from '@/lib/fourier/random';
import { chladniGrid, chladniPitch, sandRestlessness, scatterSand, shakeSand } from '@/lib/fourier/strings';
import { DIVERGING } from './colour';

/**
 * Chladni figures: sand on a vibrating square plate is thrown about wherever the plate moves and
 * comes to rest on the nodal lines, where it does not. The plate's shape is the classic
 * approximation cos(nπx)cos(mπy) ± cos(mπx)cos(nπy).
 */

const SIZE = 300;
const FIELD = 120;
const GRAINS = 2500;
const MAX = 7;

export function ChladniPlate() {
  const [n, setN] = useState(3);
  const [m, setM] = useState(1);
  const [sign, setSign] = useState<1 | -1>(1);
  const [shaking, setShaking] = useState(true);
  const [showPlate, setShowPlate] = useState(false);
  const [restless, setRestless] = useState(1);
  const [seed, setSeed] = useState(1);
  const ref = useRef<HTMLDivElement>(null);
  const plate = useRef<HTMLCanvasElement>(null);
  const sandCanvas = useRef<HTMLCanvasElement>(null);
  const sand = useRef<Float64Array>(scatterSand(GRAINS, 1));
  const random = useRef(seededRandom(17));
  const shakes = useRef(0);

  const degenerate = n === m && sign === -1;
  const field = useMemo(() => chladniGrid(n, m, sign, FIELD), [n, m, sign]);

  useEffect(() => {
    if (showPlate)
      paintGrid(plate.current, field, FIELD, FIELD, {
        lut: DIVERGING,
        lo: -2,
        hi: 2,
      });
  }, [field, showPlate]);

  const drawSand = () => {
    const c = sandCanvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.fillStyle = 'rgba(253, 230, 138, 0.85)';
    const s = sand.current;
    for (let k = 0; k < s.length; k += 2) ctx.fillRect(s[k] * SIZE - 0.75, s[k + 1] * SIZE - 0.75, 1.5, 1.5);
  };

  useEffect(() => {
    sand.current = scatterSand(GRAINS, seed);
    shakes.current = 0;
    setRestless(sandRestlessness(sand.current, n, m, sign));
    drawSand();
  }, [n, m, sign, seed]);

  useLoop(ref, shaking && !degenerate, () => {
    for (let k = 0; k < 4; k++) shakeSand(sand.current, n, m, sign, random.current, 0.04);
    shakes.current += 4;
    drawSand();
    if (shakes.current % 20 === 0) setRestless(sandRestlessness(sand.current, n, m, sign));
  });

  const settled = restless < 0.12;
  const rigid = n === 0 && m === 0 && sign === 1;
  const message = rigid
    ? 'With n = m = 0 the whole plate moves up and down as one piece. There are no still lines, so the sand never settles.'
    : degenerate
      ? `With n = m and the minus sign the two terms cancel everywhere: there is no such mode. Pick different n and m, or the plus sign.`
      : settled
        ? `The sand has found the nodal lines of the (${n}, ${m}, ${sign > 0 ? '+' : '−'}) pattern: the plate does not move there, so nothing throws it off. ${n !== m ? `In this approximation its pitch is proportional to n² + m² = ${chladniPitch(n, m)}, the same for the plus and minus patterns. On a real free plate the two pitches differ slightly, and the figures bend.` : ''}`
        : 'The plate is vibrating and the sand is bouncing. Grains that land where the plate is still stay there, so the pattern draws itself.';

  return (
    <DemoFrame>
      <div ref={ref} className="grid gap-3 p-3 sm:p-4 md:grid-cols-[minmax(0,340px)_1fr]">
        <div className="relative mx-auto aspect-square w-full max-w-[340px] overflow-hidden rounded" style={{ background: '#1a1a2e' }}>
          {showPlate && <canvas ref={plate} width={FIELD} height={FIELD} className="absolute inset-0 h-full w-full opacity-70" aria-hidden="true" />}
          <canvas
            ref={sandCanvas}
            width={SIZE}
            height={SIZE}
            className="absolute inset-0 h-full w-full"
            role="img"
            aria-label={`Sand settling on the nodal lines of the square plate pattern (${n}, ${m})`}
          />
        </div>
        <div className="space-y-3 text-sm text-muted-foreground">
          <p>
            Ernst Chladni bowed the edge of a metal plate dusted with sand, and the sand gathered into figures. He published them in 1787. The lines are where
            the plate stays still while the rest of it vibrates.
          </p>
          <p>Show the plate to see the vibration itself: amber moves up while sky moves down, and the sand gathers on the dark boundaries between them.</p>
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={degenerate ? '—' : chladniPitch(n, m)} label="pitch ∝ n² + m² (in the model)" />
          <DemoStat value={fmt(restless, 3)} label="average motion under the sand" />
          <DemoStat value={settled ? 'settled' : 'moving'} label="sand" />
        </div>
        <DemoCallout tone={degenerate ? 'rose' : undefined}>{message}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="n" value={n} min={0} max={MAX} onValueChange={setN} />
          <LabeledSlider label="m" value={m} min={0} max={MAX} onValueChange={setM} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Combination"
            options={[
              { value: 1, label: 'plus' },
              { value: -1, label: 'minus' },
            ]}
            value={sign}
            onValueChange={(v) => setSign(v as 1 | -1)}
          />
          <ActionButton onClick={() => setShaking((s) => !s)}>{shaking ? 'Stop the bow' : 'Bow the plate'}</ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Scatter fresh sand</ActionButton>
          <ToggleButton pressed={showPlate} onPressedChange={setShowPlate}>
            Show the plate
          </ToggleButton>
        </div>
        <DemoNote>
          The plate is cos(nπx)cos(mπy) ± cos(mπx)cos(nπy), the standard textbook approximation to a free square plate, so the figures are illustrative: they are
          exact modes of a plate whose edges slide but cannot tilt. Walther Ritz computed the true free-plate modes in 1909; their nodal lines curve, and the
          plus and minus pitches split. Each step every grain jumps a random distance proportional to the plate’s motion under it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
