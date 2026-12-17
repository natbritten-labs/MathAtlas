'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { Axes, FONT, PixelSvg, linear, superscript } from '@/components/CollatzConjecture/shared/chart';
import { CHIPS } from '@/lib/computers/chip-data';
import { fitExponential, fitValue } from '@/lib/computers/trends';
import { INK } from '../shared/palette';

/**
 * Transistor counts of real chips on a log scale, with an exponential fitted by least squares to
 * the chips in a chosen range of years. The fitted doubling time is computed live, so the reader
 * can test Moore's 1965 and 1975 predictions against the data.
 */

const FIRST = 1971;
const LAST = Math.max(...CHIPS.map((c) => c.year));
const GPU_COLOUR = INK.selected;

const count = (n: number) => {
  if (n >= 1e9) return `${+(n / 1e9).toPrecision(3)} billion`;
  if (n >= 1e6) return `${+(n / 1e6).toPrecision(3)} million`;
  return n.toLocaleString('en-US');
};

export function TransistorDemo() {
  const [from, setFrom] = useState(FIRST);
  const [to, setTo] = useState(LAST);
  const [gpus, setGpus] = useState(false);
  const shown = useMemo(
    () =>
      CHIPS.filter((c) => gpus || c.kind === 'cpu')
        .slice()
        .sort((a, b) => a.year - b.year || a.transistors - b.transistors),
    [gpus],
  );
  const [pick, setPick] = useState(0);
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  const inFit = shown.filter((c) => c.year >= lo && c.year <= hi);
  const fit = useMemo(() => fitExponential(inFit.map((c) => [c.year, c.transistors] as const)), [inFit]);
  const chip = shown[Math.min(pick, shown.length - 1)];
  const doublings = Math.log2(chip.transistors / CHIPS[0].transistors);
  const vsTrend = fit ? chip.transistors / fitValue(fit, chip.year) : null;

  let callout: React.ReactNode;
  if (!fit) callout = <>Widen the range of years: a trend needs chips from at least two different years.</>;
  else {
    const d = fit.doublingYears;
    callout = (
      <>
        Fitted to the {inFit.length} chips from {lo} to {hi},{' '}
        {d > 0 && d < 100 ? (
          <>
            the count doubles every <strong style={{ color: INK.one }}>{d.toFixed(2)} years</strong> (a factor of {(2 ** (10 / d)).toFixed(0)} per decade).
          </>
        ) : (
          <>
            the count <strong style={{ color: INK.one }}>does not double</strong>: over so short a range the fitted line is flat or falling.
          </>
        )}{' '}
        {d > 0 && d < 1.4
          ? 'That is close to Moore’s first forecast of 1965: doubling every year.'
          : d >= 1.4 && d < 2.6
            ? 'That is close to Moore’s revised forecast of 1975: doubling about every two years.'
            : d >= 2.6 && d < 100
              ? 'That is slower than either of Moore’s forecasts.'
              : ''}{' '}
        {chip.name} ({chip.year}, {chip.designer}) has {count(chip.transistors)} transistors
        {chip.name === 'Intel 4004' ? '' : `, ${doublings.toFixed(1)} doublings beyond the Intel 4004`}
        {vsTrend !== null &&
          (Math.abs(Math.log(vsTrend)) < Math.log(1.15) ? (
            <>, right on the fitted line</>
          ) : (
            <>, and {vsTrend >= 1 ? `${vsTrend.toFixed(1)} times above` : `${(1 / vsTrend).toFixed(1)} times below`} the fitted line</>
          ))}
        .{fit.r2 < 0.9 && <> The fit is loose here (R² = {fit.r2.toFixed(2)}): over a short span the spread between big and small chips matters more than the trend.</>}
      </>
    );
  }

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <PixelSvg height={(w) => Math.min(340, Math.max(240, w * 0.6))} label="Transistor count of each chip against its year, on a log scale, with the fitted exponential">
          {(w, h) => {
            const box = { left: 44, right: w - 10, top: 14, bottom: h - 38 };
            const sx = linear(FIRST - 1, LAST + 1, box.left, box.right);
            const sy = linear(2.4, 12, box.bottom, box.top);
            const xt = (w < 420 ? [1970, 1990, 2010] : [1970, 1980, 1990, 2000, 2010, 2020]).filter((t) => t >= FIRST - 1);
            return (
              <g>
                <Axes box={box} x={sx} y={sy} xTicks={xt} yTicks={[4, 6, 8, 10]} formatX={String} formatY={(v) => `10${superscript(v)}`} xLabel="year" yLabel="transistors" />
                <rect x={sx(lo - 0.5)} y={box.top} width={Math.max(0, sx(hi + 0.5) - sx(lo - 0.5))} height={box.bottom - box.top} fill={INK.machine} opacity={0.07} />
                {fit && <line x1={sx(lo)} x2={sx(hi)} y1={sy(Math.log10(fitValue(fit, lo)))} y2={sy(Math.log10(fitValue(fit, hi)))} stroke={INK.one} strokeWidth={2} />}
                {shown.map((c, i) => {
                  const inside = c.year >= lo && c.year <= hi;
                  const colour = c.kind === 'gpu' ? GPU_COLOUR : INK.machine;
                  return (
                    <circle
                      key={c.name}
                      cx={sx(c.year)}
                      cy={sy(Math.log10(c.transistors))}
                      r={c === chip ? 6 : 3.5}
                      fill={inside ? colour : 'none'}
                      stroke={c === chip ? INK.text : colour}
                      strokeWidth={c === chip ? 2 : 1}
                      onClick={() => setPick(i)}
                      style={{ cursor: 'pointer' }}
                    />
                  );
                })}
                {(() => {
                  // The trend rises left to right, so the empty side of the chart is below-right of
                  // the early chips and above-left of the late ones: put the label there, with a halo.
                  const cx = sx(chip.year);
                  const cy = sy(Math.log10(chip.transistors));
                  const early = cx < (box.left + box.right) / 2;
                  return (
                    <text
                      x={early ? cx + 10 : cx - 10}
                      y={early ? Math.min(box.bottom - 6, cy + 20) : Math.max(box.top + 26, cy - 12)}
                      textAnchor={early ? 'start' : 'end'}
                      fontSize={FONT.label}
                      fill={INK.text}
                      stroke={INK.background}
                      strokeWidth={4}
                      strokeLinejoin="round"
                      paintOrder="stroke"
                    >
                      {chip.name}
                    </text>
                  );
                })()}
              </g>
            );
          }}
        </PixelSvg>
        <DemoNote className="mt-2">
          Filled dots are in the fit; purple are processors
          {gpus ? ', blue are graphics processors' : ''}. Counts and years from Wikipedia’s “Transistor count” tables (CC BY-SA 4.0).
        </DemoNote>
      </div>
      <DemoControls>
        <LabeledSlider label="Fit from" value={from} min={FIRST} max={LAST} onValueChange={(v) => setFrom(Math.round(v))} />
        <LabeledSlider label="Fit to" value={to} min={FIRST} max={LAST} onValueChange={(v) => setTo(Math.round(v))} />
        <LabeledSlider
          label="Chip"
          value={Math.min(pick, shown.length - 1)}
          displayValue={`${chip.name} (${chip.year})`}
          min={0}
          max={shown.length - 1}
          onValueChange={(v) => setPick(Math.round(v))}
        />
        <ToggleButton pressed={gpus} onPressedChange={setGpus}>
          Include graphics processors
        </ToggleButton>
        <div className="grid grid-cols-3 gap-2">
          <DemoStat value={fit ? (fit.doublingYears > 0 && fit.doublingYears < 100 ? `${fit.doublingYears.toFixed(2)} y` : 'none') : '—'} label="doubling time" />
          <DemoStat value={fit ? fit.r2.toFixed(3) : '—'} label="R² of the fit" />
          <DemoStat value={inFit.length} label="chips in the fit" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
