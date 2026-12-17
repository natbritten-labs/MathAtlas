'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Axes, FONT, PixelSvg, linear, niceTicks, pathThrough, superscript, WRAP_STAT } from '@/components/CollatzConjecture/shared/chart';
import { BINARY16, BINARY32, BINARY64, bitsToNumber, encodeReal, exactDecimal, parseReal, rationalToNumber, ulp, type FloatFormat } from '@/lib/computers/float';
import { cancellation, firstMissingInteger, spacingStaircase } from '@/lib/computers/fp-stories';
import { INK } from '../shared/palette';

/**
 * Two consequences of a fixed number of significant bits. The gaps between neighbouring floats
 * grow with the size of the numbers, in a staircase that doubles at every power of two; and
 * subtracting two nearly equal numbers, though exact, exposes their earlier rounding errors.
 */

type Fmt = 'binary16' | 'binary32' | 'binary64';
type View = 'gaps' | 'cancel';
const FORMAT: Record<Fmt, FloatFormat> = {
  binary16: BINARY16,
  binary32: BINARY32,
  binary64: BINARY64,
};
const POWER_RANGE: Record<Fmt, [number, number]> = {
  binary16: [-7, 4],
  binary32: [-12, 38],
  binary64: [-20, 300],
};
const K_MAX: Record<Fmt, number> = { binary16: 5, binary32: 9, binary64: 17 };

const sci = (x: number) => {
  if (x === 0) return '0';
  if (Math.abs(x) < 1e5 && Math.abs(x) >= 1e-3) return String(+x.toPrecision(6));
  const [mantissa, exponent] = x.toExponential(3).split('e');
  return `${+mantissa} × 10${superscript(Number(exponent))}`;
};

export function SpacingDemo() {
  const [fmt, setFmt] = useState<Fmt>('binary32');
  const [view, setView] = useState<View>('gaps');
  const [power, setPower] = useState(7);
  const [k, setK] = useState(5);
  const f = FORMAT[fmt];
  const [pLo, pHi] = POWER_RANGE[fmt];
  const p = Math.min(pHi, Math.max(pLo, power));
  const kk = Math.min(K_MAX[fmt], Math.max(1, k));
  const stairs = useMemo(() => spacingStaircase(f), [f]);
  const x = encodeReal(parseReal(`1e${p}`)!, f);
  const gap = rationalToNumber(ulp(x, f)!);
  const xv = bitsToNumber(x, f);
  const relGap = gap / xv;
  const missing = firstMissingInteger(f);
  const canc = useMemo(() => Array.from({ length: K_MAX[fmt] }, (_, i) => cancellation(i + 1, f)), [fmt, f]);
  const c = canc[kk - 1];

  let callout: React.ReactNode;
  if (view === 'gaps')
    callout = (
      <>
        Near 10<sup>{p}</sup> the next {fmt} number is <strong>{sci(gap)}</strong> further on: the gap is {sci(relGap)} of the number itself, and that ratio barely changes across
        the whole range, which is the point of floating point. The absolute gap doubles at every power of two.{' '}
        {gap >= 1 ? (
          <>
            Here the gap is at least 1, so not every whole number can be stored: the first one missing is {missing.toLocaleString('en-US')}, and{' '}
            {fmt === 'binary32' ? '16,777,216 + 1 rounds back to 16,777,216' : `adding 1 to ${(missing - 1).toLocaleString('en-US')} gives it back unchanged`}.
          </>
        ) : (
          <>
            Every whole number up to {(missing - 1).toLocaleString('en-US')} is exact in {fmt}; beyond that, gaps of 2 begin.
          </>
        )}
      </>
    );
  else
    callout = (
      <>
        x = 1 + 10<sup>−{kk}</sup> is stored as {exactDecimal(c.stored, f, 20)}, with a relative error of only {sci(c.storedRelativeError)}. Then x − 1 is computed exactly, giving{' '}
        {sci(c.difference)} instead of {sci(c.trueDifference)}:{' '}
        {c.relativeError === 1 ? (
          <strong style={{ color: INK.fault }}>every digit is lost, because x rounded to exactly 1.</strong>
        ) : (
          <>
            a relative error of <strong style={{ color: c.relativeError > 0.01 ? INK.fault : INK.good }}>{sci(c.relativeError)}</strong>.
          </>
        )}{' '}
        The subtraction did nothing wrong. It cancelled the leading digits that agreed and promoted the tiny error from storing x into the leading digits of the answer.
      </>
    );

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        {view === 'gaps' ? (
          <PixelSvg height={(w) => Math.min(300, w * 0.62)} label="Gap between neighbouring floats against the size of the number, both on log scales">
            {(w, h) => {
              const box = { left: 50, right: w - 12, top: 14, bottom: h - 38 };
              const x0 = stairs[0][0];
              const x1 = stairs[stairs.length - 1][0];
              const y0 = stairs[0][1];
              const y1 = stairs[stairs.length - 1][1];
              const sx = linear(x0, x1, box.left, box.right);
              const sy = linear(y0, y1, box.bottom, box.top);
              const pts: [number, number][] = [];
              stairs.forEach(([a, g], i) => {
                const next = stairs[i + 1];
                pts.push([sx(a), sy(g)]);
                if (next) pts.push([sx(next[0]), sy(g)]);
              });
              const mx = sx(Math.log10(xv));
              const my = sy(Math.log10(gap));
              const ticksX = niceTicks(x0, x1, 5).map(Math.round);
              const ticksY = niceTicks(y0, y1, 4).map(Math.round);
              const pow = (v: number) =>
                `10${v < 0 ? '⁻' : ''}${String(Math.abs(v))
                  .split('')
                  .map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d])
                  .join('')}`;
              return (
                <g>
                  <Axes box={box} x={sx} y={sy} xTicks={ticksX} yTicks={ticksY} formatX={pow} formatY={pow} xLabel="size of the number" yLabel="gap to the next float" />
                  <path d={pathThrough(pts)} fill="none" stroke={INK.machine} strokeWidth={2} />
                  <circle cx={mx} cy={my} r={6} fill={INK.one} />
                  <text x={Math.min(mx + 8, box.right - 60)} y={my - 9} fontSize={FONT.label} fill={INK.one}>
                    10{p < 0 ? '⁻' : ''}
                    {String(Math.abs(p))
                      .split('')
                      .map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d])
                      .join('')}
                  </text>
                </g>
              );
            }}
          </PixelSvg>
        ) : (
          <PixelSvg height={(w) => Math.min(280, w * 0.6)} label="Relative error of (1 + 10^-k) − 1 for each k">
            {(w, h) => {
              const box = { left: 50, right: w - 12, top: 14, bottom: h - 38 };
              const n = canc.length;
              const sx = linear(0.5, n + 0.5, box.left, box.right);
              const sy = linear(-17, 0, box.bottom, box.top);
              const bw = Math.max(4, ((box.right - box.left) / n) * 0.7);
              return (
                <g>
                  <Axes
                    box={box}
                    x={sx}
                    y={sy}
                    xTicks={canc.map((_, i) => i + 1).filter((v) => n < 12 || v % 2 === 1)}
                    yTicks={[-16, -12, -8, -4, 0]}
                    formatX={(v) => String(v)}
                    formatY={(v) =>
                      v === 0
                        ? '1'
                        : `10${'⁻'}${String(-v)
                            .split('')
                            .map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d])
                            .join('')}`
                    }
                    xLabel="k, where x = 1 + 10⁻ᵏ"
                    yLabel="relative error of x − 1"
                  />
                  {canc.map((cc, i) => {
                    const v = Math.max(-17, Math.log10(Math.max(cc.relativeError, 1e-17)));
                    const top = sy(v);
                    return (
                      <rect
                        key={i}
                        x={sx(i + 1) - bw / 2}
                        y={Math.min(top, box.bottom - 2)}
                        width={bw}
                        height={Math.max(2, box.bottom - top)}
                        fill={i + 1 === kk ? INK.one : cc.relativeError > 0.01 ? INK.fault : INK.machineDim}
                      />
                    );
                  })}
                </g>
              );
            }}
          </PixelSvg>
        )}
      </div>
      <DemoControls>
        <OptionGroup<View>
          aria-label="View"
          value={view}
          onValueChange={setView}
          options={[
            { value: 'gaps', label: 'Gaps between floats' },
            { value: 'cancel', label: 'Catastrophic cancellation' },
          ]}
        />
        <OptionGroup<Fmt>
          aria-label="Format"
          value={fmt}
          onValueChange={setFmt}
          options={(Object.keys(FORMAT) as Fmt[]).map((v) => ({
            value: v,
            label: v,
          }))}
        />
        {view === 'gaps' ? (
          <LabeledSlider label="The number, as a power of ten" value={p} displayValue={`10^${p}`} min={pLo} max={pHi} onValueChange={(v) => setPower(Math.round(v))} />
        ) : (
          <LabeledSlider label="k in x = 1 + 10^−k" value={kk} min={1} max={K_MAX[fmt]} onValueChange={(v) => setK(Math.round(v))} />
        )}
        <div className="grid grid-cols-3 gap-3">
          {view === 'gaps' ? (
            <>
              <DemoStat className={WRAP_STAT} value={sci(gap)} label="gap to the next float" />
              <DemoStat className={WRAP_STAT} value={sci(relGap)} label="gap ÷ number" />
              <DemoStat value={`2${superscript(Math.round(Math.log2(missing - 1)))} + 1`} label="first whole number missing" />
            </>
          ) : (
            <>
              <DemoStat className={WRAP_STAT} value={sci(c.difference)} label="computed x − 1" />
              <DemoStat className={WRAP_STAT} value={sci(c.trueDifference)} label="true x − 1" />
              <DemoStat className={WRAP_STAT} value={sci(c.relativeError)} label="relative error" alarming={c.relativeError > 0.01} />
            </>
          )}
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          {view === 'gaps'
            ? 'The staircase covers every binade of the format, subnormals included (the flat step at the far left). The yellow dot is the number on the slider.'
            : 'Each bar is one k, on a log scale; rose bars have lost more than 1% of their accuracy.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
