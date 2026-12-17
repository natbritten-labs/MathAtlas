'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Axes, FONT, PixelSvg, WRAP_STAT, linear, pathThrough } from '@/components/CollatzConjecture/shared/chart';
import { BINARY64, bitFields, encodeNumber } from '@/lib/computers/float';
import {
  GAO_TABLE,
  INT16_MAX,
  INT16_MIN,
  PATRIOT_TENTH,
  TENTH,
  binaryDigits,
  driftWithFormat,
  patriotDecimals,
  patriotDrift,
  ticksIn,
  toInt16,
  type IntConversion,
} from '@/lib/computers/fp-stories';
import { INK } from '../shared/palette';

/**
 * Two real failures worked through with the module's own arithmetic. The Patriot battery at
 * Dhahran (25 February 1991) counted time in tenths of a second and multiplied by a chopped
 * binary 1/10; Ariane 5's first flight (4 June 1996) converted a 64-bit float to a 16-bit
 * integer that could not hold it. Sources are cited in lib/computers/fp-stories.ts.
 */

type Story = 'patriot' | 'ariane';

const CONVERSIONS: { value: IntConversion; label: string }[] = [
  { value: 'trap', label: 'Unprotected: raise an error (what flew)' },
  { value: 'wrap', label: 'Keep the low 16 bits' },
  { value: 'saturate', label: 'Clamp to the range' },
];

export function FailuresDemo() {
  const [story, setStory] = useState<Story>('patriot');
  const [hours, setHours] = useState(100);
  const [bh, setBh] = useState(40000);
  const [conv, setConv] = useState<IntConversion>('trap');
  const drift = patriotDrift(hours);
  const decimals = patriotDecimals();
  const gaoRow = GAO_TABLE.find((r) => r.hours === hours);
  const conversion = toInt16(bh, conv);
  const bits64 = bitFields(encodeNumber(bh, BINARY64), BINARY64);

  let callout: React.ReactNode;
  if (story === 'patriot')
    callout = (
      <>
        After {hours} hour{hours === 1 ? '' : 's'} the clock has counted {ticksIn(hours).toLocaleString('en-US')} tenths of a second. Each was converted with a 1/10 that is{' '}
        {decimals.error} too small, so the computed time is behind by <strong style={{ color: drift > 0.1 ? INK.fault : INK.text }}>{drift.toFixed(4)} s</strong>.{' '}
        {gaoRow ? (
          <>
            The GAO report’s table gives {gaoRow.inaccuracy.toFixed(4)} s for {hours} hours, and a range-gate shift of about {gaoRow.shiftMetres} m.{' '}
          </>
        ) : null}
        {hours >= 20
          ? 'The GAO found that after about 20 hours the incoming missile fell outside the range gate, the region where the radar looked for it. The Alpha Battery had been running for about 100 hours.'
          : 'Rebooting resets the clock to zero; the GAO found that after about 20 hours of continuous running the target would fall outside the range gate.'}
      </>
    );
  else if (conversion.fits)
    callout = (
      <>
        {bh.toLocaleString('en-US')} rounds to {conversion.rounded.toLocaleString('en-US')}, which fits in a 16-bit signed integer ({INT16_MIN.toLocaleString('en-US')} to{' '}
        {INT16_MAX.toLocaleString('en-US')}). On Ariane 4’s trajectory the value stayed in this range, which is why the conversion was left unprotected. Ariane 5 built up
        horizontal velocity about five times faster.
      </>
    );
  else if (conv === 'trap')
    callout = (
      <>
        <strong style={{ color: INK.fault }}>Operand Error.</strong> {bh.toLocaleString('en-US')} does not fit in 16 bits. On flight 501 this exception, unhandled, shut down the
        inertial reference computer about 37 seconds after the main engines started to ignite; the backup unit had failed the same way one 72 ms data cycle earlier. The failed unit
        sent a diagnostic bit pattern, which the flight computer read as flight data. It swung the engine nozzles to full deflection, the angle of attack passed 20 degrees, and the
        aerodynamic loads broke the boosters away, which triggered self-destruction.
      </>
    );
  else if (conv === 'wrap')
    callout = (
      <>
        Keeping the low 16 bits turns {conversion.rounded.toLocaleString('en-US')} into <strong style={{ color: INK.fault }}>{conversion.value!.toLocaleString('en-US')}</strong>:
        no error at all, just a wrong number, possibly with the wrong sign. Silent wrap-around is not safer than an exception, only quieter.
      </>
    );
  else
    callout = (
      <>
        Clamping gives {conversion.value!.toLocaleString('en-US')}: wrong, but at least the nearest value that fits. Whether that is acceptable depends on what the number is used
        for, which is the analysis the Inquiry Board found missing.
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        {story === 'patriot' ? (
          <>
            <div className="space-y-1 overflow-x-auto font-mono text-xs" style={{ color: INK.text }}>
              <div className="whitespace-nowrap">
                <span style={{ color: INK.dim }}>1/10 in binary = 0.</span>
                <span style={{ color: INK.good }}>{binaryDigits(TENTH, 23)}</span>
                <span style={{ color: INK.fault }}>{binaryDigits(TENTH, 31).slice(23)}…</span>
              </div>
              <div className="whitespace-nowrap">
                <span style={{ color: INK.dim }}>stored (23 bits) = 0.</span>
                <span style={{ color: INK.good }}>{binaryDigits(PATRIOT_TENTH, 23)}</span>
                <span style={{ color: INK.dim }}> = {decimals.stored}</span>
              </div>
            </div>
            <PixelSvg height={(w) => Math.min(260, w * 0.58)} label="Clock error in seconds against hours of continuous running">
              {(w, h) => {
                const box = {
                  left: 46,
                  right: w - 12,
                  top: 12,
                  bottom: h - 36,
                };
                const sx = linear(0, 100, box.left, box.right);
                const sy = linear(0, 0.36, box.bottom, box.top);
                const line = Array.from({ length: 101 }, (_, i) => [sx(i), sy(patriotDrift(i))] as [number, number]);
                return (
                  <g>
                    <Axes
                      box={box}
                      x={sx}
                      y={sy}
                      xTicks={[0, 20, 40, 60, 80, 100]}
                      yTicks={[0, 0.1, 0.2, 0.3]}
                      formatX={String}
                      formatY={(v) => `${v} s`}
                      xLabel="hours running"
                      yLabel="clock error"
                    />
                    <line x1={sx(20)} x2={sx(20)} y1={box.top} y2={box.bottom} stroke={INK.fault} strokeDasharray="4 4" />
                    <text x={sx(20) + 4} y={box.top + 26} fontSize={FONT.tick} fill={INK.fault}>
                      ~20 h: target outside the gate
                    </text>
                    <path d={pathThrough(line)} fill="none" stroke={INK.machine} strokeWidth={2} />
                    {GAO_TABLE.map((r) => (
                      <rect
                        key={r.hours}
                        x={sx(r.hours) - 4}
                        y={sy(r.inaccuracy) - 4}
                        width={8}
                        height={8}
                        fill={INK.data}
                        transform={`rotate(45 ${sx(r.hours)} ${sy(r.inaccuracy)})`}
                      />
                    ))}
                    <circle cx={sx(hours)} cy={sy(drift)} r={6} fill={INK.one} />
                  </g>
                );
              }}
            </PixelSvg>
          </>
        ) : (
          <>
            <div className="space-y-1 overflow-x-auto font-mono text-xs">
              <div className="whitespace-nowrap" style={{ color: INK.dim }}>
                64-bit float: <span style={{ color: '#fb7185' }}>{bits64.sign}</span> <span style={{ color: '#38bdf8' }}>{bits64.exponent}</span>{' '}
                <span style={{ color: '#fbbf24' }}>{bits64.fraction}</span>
              </div>
              <div className="whitespace-nowrap" style={{ color: INK.dim }}>
                16-bit integer:{' '}
                <span
                  style={{
                    color: conversion.value === null ? INK.fault : conversion.fits ? INK.good : INK.unknown,
                  }}
                >
                  {conversion.value === null ? 'none (exception)' : BigInt.asUintN(16, BigInt(conversion.value)).toString(2).padStart(16, '0')}
                </span>
              </div>
            </div>
            <PixelSvg height={110} label="The value against the range of a 16-bit signed integer">
              {(w) => {
                const sx = linear(-70000, 70000, 14, w - 14);
                const v = Math.max(-70000, Math.min(70000, bh));
                return (
                  <g fontSize={FONT.tick}>
                    <rect x={sx(INT16_MIN)} y={40} width={sx(INT16_MAX) - sx(INT16_MIN)} height={22} rx={4} fill="rgba(52, 211, 153, 0.18)" stroke={INK.good} />
                    <text x={sx(0)} y={32} textAnchor="middle" fill={INK.good}>
                      fits in 16 bits
                    </text>
                    <text x={sx(INT16_MIN)} y={78} textAnchor="middle" fill={INK.dim}>
                      −32,768
                    </text>
                    <text x={sx(INT16_MAX)} y={78} textAnchor="middle" fill={INK.dim}>
                      32,767
                    </text>
                    <line x1={sx(v)} x2={sx(v)} y1={30} y2={70} stroke={conversion.fits ? INK.one : INK.fault} strokeWidth={3} />
                    <text x={Math.max(40, Math.min(w - 40, sx(v)))} y={98} textAnchor="middle" fill={conversion.fits ? INK.one : INK.fault} fontSize={FONT.label}>
                      {bh.toLocaleString('en-US')}
                    </text>
                  </g>
                );
              }}
            </PixelSvg>
          </>
        )}
      </div>
      <DemoControls>
        <OptionGroup<Story>
          aria-label="Failure"
          value={story}
          onValueChange={setStory}
          options={[
            { value: 'patriot', label: 'Patriot, Dhahran, 1991' },
            { value: 'ariane', label: 'Ariane 5 flight 501, 1996' },
          ]}
        />
        {story === 'patriot' ? (
          <>
            <LabeledSlider label="Hours of continuous running" value={hours} min={0} max={100} onValueChange={(v) => setHours(Math.round(v))} />
            <div className="grid grid-cols-3 gap-3">
              <DemoStat value={`${drift.toFixed(4)} s`} label="clock error (24-bit register)" alarming={hours >= 20} />
              <DemoStat className={WRAP_STAT} value={`${driftWithFormat(hours, BINARY64).toExponential(1).replace('e', ' × 10^')} s`} label="the same with a binary64 tenth" />
              <DemoStat value={gaoRow ? `${gaoRow.shiftMetres} m` : '—'} label="GAO range-gate shift" />
            </div>
          </>
        ) : (
          <>
            <LabeledSlider
              label="The value being converted (the report does not publish the real one)"
              value={bh}
              min={-65000}
              max={65000}
              step={100}
              onValueChange={(v) => setBh(Math.round(v))}
            />
            <OptionGroup<IntConversion> aria-label="Conversion" value={conv} onValueChange={setConv} options={CONVERSIONS} />
            <div className="grid grid-cols-2 gap-3">
              <DemoStat value={conversion.value === null ? 'exception' : conversion.value.toLocaleString('en-US')} label="16-bit result" alarming={!conversion.fits} />
              <DemoStat value={conversion.fits ? 'yes' : 'no'} label="fits in −32,768 to 32,767" alarming={!conversion.fits} />
            </div>
          </>
        )}
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          {story === 'patriot'
            ? 'Purple: the computed error. Amber diamonds: the GAO report’s Appendix II (GAO/IMTEC-92-26, February 1992). They agree to every printed digit.'
            : 'Sources: Ariane 5 Flight 501 Failure, Report by the Inquiry Board, chaired by J. L. Lions, Paris, 19 July 1996.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
