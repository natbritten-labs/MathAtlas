'use client';

import React, { useRef, useState } from 'react';
import { formatReal, TAU } from '@/lib/complex/arithmetic';
import { formula } from '@/lib/complex/formula';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup, PortraitKey, useLoop } from '../shared/kit';
import { Plane } from '../shared/Plane';

/** Zoom into 0: a pole looks the same at every scale, e^(1/z) never does. */

const CASES = {
  essential: { label: 'e^(1/z)', f: formula('exp(1/z)') },
  pole: { label: '1/z³', f: formula('1/z^3') },
};
const DEEPEST = 60;

export function EndlessZoom() {
  const [id, setId] = useState<keyof typeof CASES>('essential');
  const [depth, setDepth] = useState(0);
  const [running, setRunning] = useState(false);
  const [contours, setContours] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const exact = useRef(0);
  useLoop(box, running, (dt) => {
    exact.current = Math.min(DEEPEST, exact.current + 6 * dt);
    setDepth(Math.round(exact.current * 4) / 4);
    if (exact.current >= DEEPEST) setRunning(false);
  });
  const half = 2 * 10 ** (-depth / 20);
  // on the imaginary axis e^(1/z) keeps size 1 and turns; 1/(2π·y) is how often between y and infinity
  const turns = 1 / (TAU * half * 0.1);
  const power = 1 / half / Math.LN10;
  return (
    <DemoFrame>
      <div ref={box} className="mx-auto max-w-xl p-3 sm:p-4">
        <Plane view={{ re: 0, im: 0, half }} paint={CASES[id].f} contours={contours} label={`Phase portrait of ${CASES[id].label} close to 0`} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Function" options={[{ value: 'essential', label: CASES.essential.label }, { value: 'pole', label: CASES.pole.label }]} value={id} onValueChange={setId} />
        <LabeledSlider label="zoom" value={depth} min={0} max={DEEPEST} step={0.25} displayValue={`× ${formatReal(2 / half, 2 / half < 10 ? 1 : 0)}`} onValueChange={(v) => {
          setRunning(false);
          setDepth(v);
          exact.current = v;
        }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => {
            if (!running && depth >= DEEPEST) {
              setDepth(0);
              exact.current = 0;
            }
            setRunning(!running);
          }}>{running ? 'Stop' : 'Zoom in'}</ActionButton>
          <ActionButton onClick={() => {
            setRunning(false);
            setDepth(0);
            exact.current = 0;
          }}>back out</ActionButton>
        </div>
        <PortraitKey contours={contours} onContours={setContours} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={id === 'pole' ? '3' : `${formatReal(turns, turns < 10 ? 1 : 0)}`} label={id === 'pole' ? 'times each colour meets 0, at any zoom' : 'colour cycles along the imaginary axis, down to a tenth of the window'} />
          <DemoStat value={id === 'pole' ? '10³ × larger' : `10^(${formatReal(power, power < 10 ? 1 : 0)})`} label={id === 'pole' ? '|f| at each tenfold zoom' : '|f| at the right edge; at the left edge, one over that'} />
        </div>
        <DemoCallout>
          {id === 'pole'
            ? 'Zooming in on a pole changes only the brightness. The pattern of colours is the same at every scale.'
            : depth < 8
              ? 'From far away the picture is calm. On the right of 0 the values are large, on the left they are small, and between them the colours start to crowd.'
              : 'Every step in brings more cycles of colour than the last, crowded into the two sides. White and black keep touching at 0: whatever size you name, |f| is above it just to the right and below its reciprocal just to the left.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
