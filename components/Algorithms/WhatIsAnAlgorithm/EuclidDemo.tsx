'use client';

import React, { useMemo, useRef } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg, FONT, WRAP_STAT } from '@/components/CollatzConjecture/shared/chart';
import { euclidSteps, lameBound, parseWhole, subtractiveEuclid } from '@/lib/algorithms/core/euclid';
import { INK } from '../shared/palette';
import { TextField } from '../shared/TextField';
import { StepControls } from '../shared/StepControls';
import { useStepper } from '../shared/useStepper';

const PRESETS = [
  { value: '1071,462', label: '1071 and 462' },
  { value: '89,55', label: '89 and 55 (Fibonacci)' },
  { value: '1000000,7', label: '1 000 000 and 7' },
  { value: '123456789,987654321', label: 'Two big numbers' },
];

const fmt = (v: number) => v.toLocaleString('en-GB');

/**
 * Euclid's algorithm as a rectangle cut into squares: an a × b rectangle loses as many b × b squares
 * as fit (the quotient), and the leftover strip (the remainder) is cut the same way. The side of the
 * last square is the gcd. Below it, the division steps, each keeping gcd(a, b) unchanged.
 */
export function EuclidDemo() {
  const [aText, setAText] = React.useState('1071');
  const [bText, setBText] = React.useState('462');
  const pa = parseWhole(aText);
  const pb = parseWhole(bText);
  const errA = 'error' in pa ? pa.error : null;
  const errB = 'error' in pb ? pb.error : null;
  const a = 'value' in pa ? pa.value : 0;
  const b = 'value' in pb ? pb.value : 0;
  const valid = !errA && !errB && a > 0 && b > 0;
  const run = useMemo(() => (valid ? euclidSteps(a, b) : null), [valid, a, b]);
  const sub = useMemo(() => (valid ? subtractiveEuclid(a, b) : null), [valid, a, b]);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, run ? run.steps.length : 0, run, 1);
  const k = stepper.step;

  // Rectangles and squares for the first k steps.
  const geometry = useMemo(() => {
    if (!run) return null;
    const squares: { x: number; y: number; s: number; step: number }[] = [];
    let x = 0;
    let y = 0;
    let w = Math.max(a, b);
    let h = Math.min(a, b);
    const W = w;
    const H = h;
    run.steps.forEach((st, i) => {
      const side = Math.min(w, h);
      const q = st.b === side ? st.quotient : 0;
      const shown = Math.min(q, 400);
      for (let j = 0; j < shown; j++) {
        if (w >= h) squares.push({ x: x + j * side, y, s: side, step: i });
        else squares.push({ x, y: y + j * side, s: side, step: i });
      }
      if (w >= h) {
        x += q * side;
        w -= q * side;
      } else {
        y += q * side;
        h -= q * side;
      }
    });
    return { squares, W, H };
  }, [run, a, b]);

  const setPreset = (v: string) => {
    const [x, y] = v.split(',');
    setAText(x);
    setBText(y);
  };

  const zeroInput = !errA && !errB && (a === 0 || b === 0);
  let callout: React.ReactNode;
  if (!run) callout = zeroInput ? 'Both numbers must be at least 1: gcd(a, 0) is just a, with nothing to compute.' : 'Enter two whole numbers to begin.';
  else if (k === 0)
    callout = `Press Step. Each step divides: ${fmt(Math.max(a, b))} by ${fmt(Math.min(a, b))}. The remainder replaces the larger number, and the common divisors stay exactly the same.`;
  else if (k < run.steps.length) {
    const s = run.steps[k - 1];
    callout = (
      <>
        {fmt(s.a)} = {fmt(s.quotient)} × {fmt(s.b)} + {fmt(s.remainder)}. Anything dividing {fmt(s.a)} and {fmt(s.b)} divides {fmt(s.remainder)} = {fmt(s.a)} − {fmt(s.quotient)} × {fmt(s.b)}, and
        the other way round, so gcd({fmt(s.a)}, {fmt(s.b)}) = gcd({fmt(s.b)}, {fmt(s.remainder)}). That is the invariant.
      </>
    );
  } else
    callout = (
      <>
        Remainder 0, so the last divisor, {fmt(run.gcd)}, divides everything before it: gcd = {fmt(run.gcd)}. The {fmt(run.gcd)} × {fmt(run.gcd)} squares tile the whole rectangle.
        {sub?.finished ? ` Repeated subtraction would have needed ${fmt(sub.subtractions)} steps instead of ${run.steps.length}.` : ' Repeated subtraction would need over a million steps here.'}
      </>
    );

  return (
    <DemoFrame>
      <div ref={ref} style={{ background: INK.background }} className="p-2">
        {geometry ? (
          <PixelSvg height={(w) => Math.min(320, Math.max(140, ((w - 20) * geometry.H) / geometry.W + 20))} label={`A ${a} by ${b} rectangle cut into squares`}>
            {(w, h) => {
              const scale = Math.min((w - 20) / geometry.W, (h - 20) / geometry.H);
              const ox = (w - geometry.W * scale) / 2;
              const oy = (h - geometry.H * scale) / 2;
              const last = run!.steps.length - 1;
              return (
                <g>
                  <rect x={ox} y={oy} width={geometry.W * scale} height={geometry.H * scale} fill="none" stroke={INK.axis} />
                  {geometry.squares
                    .filter((q) => q.step < k && q.s * scale >= 0.6)
                    .map((q, i) => (
                      <rect
                        key={i}
                        x={ox + q.x * scale}
                        y={oy + q.y * scale}
                        width={q.s * scale}
                        height={q.s * scale}
                        fill={q.step === last ? INK.done : q.step === k - 1 ? INK.current : INK.itemDim}
                        fillOpacity={q.step === k - 1 || q.step === last ? 0.55 : 0.35}
                        stroke={INK.background}
                        strokeWidth={q.s * scale > 4 ? 1 : 0}
                      />
                    ))}
                  {k === 0 && (
                    <text x={w / 2} y={h / 2} textAnchor="middle" fontSize={FONT.label} fill={INK.dim}>
                      {fmt(Math.max(a, b))} × {fmt(Math.min(a, b))}
                    </text>
                  )}
                </g>
              );
            }}
          </PixelSvg>
        ) : (
          <div className="flex h-40 items-center justify-center text-sm" style={{ color: INK.dim }}>
            No rectangle to cut yet.
          </div>
        )}
        {run && k > 0 && (
          <div className="mt-2 max-h-48 overflow-y-auto px-2 font-mono text-xs sm:text-sm" style={{ color: INK.text }}>
            {run.steps.slice(0, k).map((s, i) => (
              <div key={i} style={{ color: i === k - 1 ? INK.current : INK.dim }}>
                {fmt(s.a)} = {fmt(s.quotient)} × {fmt(s.b)} + {fmt(s.remainder)}
              </div>
            ))}
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Examples" options={PRESETS} value={PRESETS.find((p) => p.value === `${aText},${bText}`)?.value ?? ''} onValueChange={setPreset} />
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="a" value={aText} onChange={setAText} error={errA} numeric />
          <TextField label="b" value={bText} onChange={setBText} error={errB} numeric />
        </div>
        <StepControls stepper={stepper} label="divisions" showSpeed={false} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat className={WRAP_STAT} value={run && stepper.finished ? fmt(run.gcd) : '…'} label="greatest common divisor" tone={run && stepper.finished ? 'emerald' : undefined} />
          <DemoStat value={run ? run.steps.length : '–'} label="division steps" />
          <DemoStat value={run ? lameBound(Math.min(a, b)) + (a < b ? 1 : 0) : '–'} label="Lamé’s limit on steps" />
          <DemoStat className={WRAP_STAT} value={sub ? (sub.finished ? fmt(sub.subtractions) : '> 10⁶') : '–'} label="subtractions instead" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Numbers up to 10¹⁵. Squares smaller than a pixel are left out of the drawing; the arithmetic is exact.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
