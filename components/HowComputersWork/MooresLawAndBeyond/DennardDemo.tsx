'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { Axes, FONT, PixelSvg, linear, superscript } from '@/components/CollatzConjecture/shared/chart';
import { FREQUENCY_MHZ, POWER_WATTS } from '@/lib/computers/chip-data';
import { dennardScaling, fitExponential, fitValue, type ExponentialFit } from '@/lib/computers/trends';
import { INK } from '../shared/palette';

/**
 * Two views of the end of Dennard scaling. The data: typical clock frequency and power of
 * processors from 1971 to 2021 (Karl Rupp's compilation), with exponentials fitted either side of
 * a movable break year. The rules: shrink a transistor by a factor k, with or without lowering the
 * voltage, and see what happens to speed, density and power per area.
 */

type View = 'data' | 'rules';
const VIEWS = [
  { value: 'data' as const, label: 'Clock speed and power' },
  { value: 'rules' as const, label: 'Scaling rules' },
];
const POWER_COLOUR = INK.data;
const FREQ_COLOUR = INK.machine;

const rate = (f: ExponentialFit | null) => {
  if (!f || f.n < 3) return 'too few points';
  const d = f.doublingYears;
  if (Math.abs(d) > 40) return 'flat';
  return d > 0 ? `doubling every ${d.toFixed(1)} years` : `halving every ${(-d).toFixed(1)} years`;
};
const short = (f: ExponentialFit | null) => {
  if (!f || f.n < 3) return '—';
  const d = f.doublingYears;
  return Math.abs(d) > 40 ? 'flat' : `${d > 0 ? '×2' : '÷2'} / ${Math.abs(d).toFixed(1)} y`;
};

export function DennardDemo() {
  const [view, setView] = useState<View>('data');
  const [split, setSplit] = useState(2004);
  const [k, setK] = useState(2);
  const [voltageScales, setVoltageScales] = useState(true);

  const fits = useMemo(
    () => ({
      fBefore: fitExponential(FREQUENCY_MHZ.filter(([y]) => y < split)),
      fAfter: fitExponential(FREQUENCY_MHZ.filter(([y]) => y >= split)),
      pBefore: fitExponential(POWER_WATTS.filter(([y]) => y < split)),
      pAfter: fitExponential(POWER_WATTS.filter(([y]) => y >= split)),
    }),
    [split],
  );
  const s = dennardScaling(k, voltageScales);

  let callout: React.ReactNode;
  if (view === 'data')
    callout = (
      <>
        Before {split}, clock frequency was <strong style={{ color: FREQ_COLOUR }}>{rate(fits.fBefore)}</strong>; from {split} on it is{' '}
        <strong style={{ color: FREQ_COLOUR }}>{rate(fits.fAfter)}</strong>. Power was <strong style={{ color: POWER_COLOUR }}>{rate(fits.pBefore)}</strong> before and{' '}
        <strong style={{ color: POWER_COLOUR }}>{rate(fits.pAfter)}</strong> after.{' '}
        {split >= 2003 && split <= 2006
          ? 'With the break in the mid-2000s the two halves look like different worlds: clocks stopped at a few gigahertz, and the steep climb in power ended at the limit of what a heat sink and fan can carry away.'
          : split < 2003
            ? 'Move the break later: the fast rise of clock speed continued into the early 2000s.'
            : 'Move the break earlier: the flattening began in the mid-2000s, so the left fit is now mixing two regimes.'}
      </>
    );
  else
    callout = (
      <>
        {k <= 1 ? (
          <>Move the slider to shrink the transistor. At k = 1 nothing has changed yet.</>
        ) : (
          <>
            Shrink every dimension by {k.toFixed(1)}: {s.density.toFixed(1)} times as many transistors fit in the same area, and each switches {s.frequency.toFixed(1)} times as
            fast, because its charges have less distance to travel and less capacitance to fill.
          </>
        )}{' '}
        {voltageScales ? (
          <>
            Lowering the voltage by the same factor cuts each transistor’s power (C V² f) to {s.powerPerTransistor.toFixed(3)}, so the power per square millimetre stays at{' '}
            <strong style={{ color: INK.good }}>{s.powerDensity.toFixed(2)}</strong>. This is Dennard’s 1974 rule: every generation was faster and denser at the same power.
          </>
        ) : (
          <>
            But if the voltage cannot come down, each transistor still burns {s.powerPerTransistor.toFixed(2)} of its old power, and the power per square millimetre grows to{' '}
            <strong style={{ color: INK.fault }}>{s.powerDensity.toFixed(1)} times</strong> as much. Around 2005 leakage current stopped voltages falling, and this is the wall
            clock speeds hit.
          </>
        )}
      </>
    );

  const bars: { label: string; value: number; colour: string }[] = [
    { label: 'size', value: s.dimension, colour: INK.machine },
    { label: 'voltage', value: s.voltage, colour: INK.machine },
    { label: 'speed', value: s.frequency, colour: INK.selected },
    { label: 'power each', value: s.powerPerTransistor, colour: INK.data },
    { label: 'density', value: s.density, colour: INK.selected },
    {
      label: 'power / area',
      value: s.powerDensity,
      colour: s.powerDensity > 1.001 ? INK.fault : INK.good,
    },
  ];

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        {view === 'data' ? (
          <PixelSvg height={(w) => Math.min(320, Math.max(240, w * 0.58))} label="Typical clock frequency and power of processors by year, on a log scale">
            {(w, h) => {
              const box = { left: 44, right: w - 10, top: 14, bottom: h - 38 };
              const sx = linear(1970, 2022, box.left, box.right);
              const sy = linear(-1, 4, box.bottom, box.top);
              const line = (f: ExponentialFit | null, a: number, b: number, colour: string) =>
                f && f.n >= 3 ? (
                  <line x1={sx(a)} x2={sx(b)} y1={sy(Math.log10(fitValue(f, a)))} y2={sy(Math.log10(fitValue(f, b)))} stroke={colour} strokeWidth={2.5} strokeDasharray="6 3" />
                ) : null;
              const minF = FREQUENCY_MHZ[0][0];
              const maxF = FREQUENCY_MHZ[FREQUENCY_MHZ.length - 1][0];
              return (
                <g>
                  <Axes
                    box={box}
                    x={sx}
                    y={sy}
                    xTicks={w < 420 ? [1970, 1990, 2010] : [1970, 1980, 1990, 2000, 2010, 2020]}
                    yTicks={[-1, 0, 1, 2, 3, 4]}
                    formatX={String}
                    formatY={(v) => `10${superscript(v)}`}
                    xLabel="year"
                  />
                  <line x1={sx(split)} x2={sx(split)} y1={box.top} y2={box.bottom} stroke={INK.one} strokeWidth={1.5} />
                  {FREQUENCY_MHZ.map(([y, f], i) => (
                    <circle key={`f${i}`} cx={sx(y)} cy={sy(Math.log10(f))} r={2.6} fill={FREQ_COLOUR} opacity={0.8} />
                  ))}
                  {POWER_WATTS.map(([y, p], i) => (
                    <rect key={`p${i}`} x={sx(y) - 2.2} y={sy(Math.log10(p)) - 2.2} width={4.4} height={4.4} fill={POWER_COLOUR} opacity={0.8} />
                  ))}
                  {line(fits.fBefore, minF, split, FREQ_COLOUR)}
                  {line(fits.fAfter, split, maxF, FREQ_COLOUR)}
                  {line(fits.pBefore, minF, split, POWER_COLOUR)}
                  {line(fits.pAfter, split, maxF, POWER_COLOUR)}
                  <g fontSize={FONT.label}>
                    <circle cx={box.left + 10} cy={box.top + 8} r={3.5} fill={FREQ_COLOUR} />
                    <text x={box.left + 18} y={box.top + 12} fill={INK.text}>
                      clock (MHz)
                    </text>
                    <rect x={box.left + 7} y={box.top + 22} width={6} height={6} fill={POWER_COLOUR} />
                    <text x={box.left + 18} y={box.top + 29} fill={INK.text}>
                      power (watts)
                    </text>
                  </g>
                </g>
              );
            }}
          </PixelSvg>
        ) : (
          <PixelSvg height={240} label="Each quantity after shrinking a transistor, relative to before, on a log scale">
            {(w, h) => {
              const box = { left: 44, right: w - 10, top: 14, bottom: h - 38 };
              const max = 16;
              const sy = linear(Math.log2(1 / max), Math.log2(max), box.bottom, box.top);
              const slot = (box.right - box.left) / bars.length;
              const bw = Math.min(48, slot * 0.6);
              return (
                <g>
                  <Axes box={box} x={(v) => v} y={sy} xTicks={[]} yTicks={[-4, -2, 0, 2, 4]} formatY={(v) => (v >= 0 ? `×${2 ** v}` : `÷${2 ** -v}`)} />
                  <line x1={box.left} x2={box.right} y1={sy(0)} y2={sy(0)} stroke={INK.axis} />
                  {bars.map((b, i) => {
                    const v = Math.max(-4, Math.min(4, Math.log2(b.value)));
                    const cx = box.left + slot * (i + 0.5);
                    const top = Math.min(sy(v), sy(0));
                    return (
                      <g key={b.label}>
                        <rect x={cx - bw / 2} y={top} width={bw} height={Math.max(1.5, Math.abs(sy(v) - sy(0)))} fill={b.colour} opacity={0.85} rx={2} />
                        <text x={cx} y={box.bottom + 14} textAnchor="middle" fontSize={w < 420 ? 9 : FONT.tick} fill={INK.text}>
                          {b.label}
                        </text>
                        <text x={cx} y={box.bottom + 27} textAnchor="middle" fontSize={FONT.tick} fill={INK.dim}>
                          {b.value >= 1 ? `×${+b.value.toFixed(2)}` : `÷${+(1 / b.value).toFixed(2)}`}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            }}
          </PixelSvg>
        )}
        {view === 'data' && (
          <DemoNote className="mt-2">
            Typical values by year, compiled by M. Horowitz, F. Labonte, O. Shacham, K. Olukotun, L. Hammond and C. Batten, extended by Karl Rupp (CC BY 4.0). Dashed lines are
            least-squares fits on each side of the yellow break.
          </DemoNote>
        )}
      </div>
      <DemoControls>
        <OptionGroup<View> aria-label="View" value={view} onValueChange={setView} options={VIEWS} />
        {view === 'data' ? (
          <>
            <LabeledSlider label="Break year" value={split} min={1990} max={2014} onValueChange={(v) => setSplit(Math.round(v))} />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <DemoStat value={short(fits.fBefore)} label="clock before" />
              <DemoStat value={short(fits.fAfter)} label="clock after" />
              <DemoStat value={short(fits.pBefore)} label="power before" />
              <DemoStat value={short(fits.pAfter)} label="power after" />
            </div>
          </>
        ) : (
          <>
            <LabeledSlider label="Shrink factor k" value={k} displayValue={k.toFixed(1)} min={1} max={4} step={0.1} onValueChange={setK} />
            <ToggleButton pressed={voltageScales} onPressedChange={setVoltageScales}>
              Voltage scales down too
            </ToggleButton>
            <div className="grid grid-cols-3 gap-2">
              <DemoStat value={`×${s.density.toFixed(1)}`} label="transistors per area" />
              <DemoStat value={`×${s.frequency.toFixed(1)}`} label="switching speed" />
              <DemoStat value={`×${s.powerDensity.toFixed(2)}`} label="power per area" alarming={s.powerDensity > 1.001} />
            </div>
          </>
        )}
        <DemoCallout>{callout}</DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
