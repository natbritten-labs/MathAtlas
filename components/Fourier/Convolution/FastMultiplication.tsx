'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { fmt } from '@/components/Fourier/shared/plot';
import { MathText } from '@/components/shared/MathText';
import { convolveDirect, maxDifference, multiplicationCosts, multiplyDigits, multiplyPolynomials, parseCoefficients, parseDigits } from '@/lib/fourier/convolution';
import { seededRandom } from '@/lib/fourier/random';

/**
 * Multiplying is convolving. The digits of two integers, lowest first, are the coefficients of
 * two polynomials evaluated at x = 10; multiplying the polynomials convolves the digit lists,
 * and carrying finishes the job. The FFT does the convolution in O(N log N), the result is
 * rounded to integers and carried, and BigInt checks it. Polynomials work the same way without
 * the carrying.
 */

type Mode = 'integers' | 'polynomials';
const MAX_DIGITS = 2000;
const MAX_TERMS = 64;

function randomDigits(count: number, seed: number): string {
  const r = seededRandom(seed);
  let s = String(1 + Math.floor(r() * 9));
  for (let i = 1; i < count; i++) s += Math.floor(r() * 10);
  return s;
}

const shorten = (s: string, keep = 60) => (s.length <= 2 * keep + 5 ? s : `${s.slice(0, keep)} … ${s.slice(-keep)}`);

function polyText(c: readonly number[]): string {
  const terms: string[] = [];
  c.forEach((v, i) => {
    if (v === 0) return;
    const mag = Math.abs(v);
    const num = Number.isInteger(mag) ? String(mag) : fmt(mag, 3);
    const coeff = mag === 1 && i > 0 ? '' : num;
    const pow = i === 0 ? '' : i === 1 ? 'x' : `x^${i}`;
    terms.push(`${v < 0 ? '−' : '+'} ${coeff}${pow}`);
  });
  if (terms.length === 0) return '0';
  const s = terms.join(' ');
  return s.startsWith('+ ') ? s.slice(2) : `−${s.slice(2)}`;
}

export function FastMultiplication() {
  const [mode, setMode] = useState<Mode>('integers');
  const [a, setA] = useState('31415926535897932384626433832795');
  const [b, setB] = useState('27182818284590452353602874713527');
  const [p, setP] = useState('1, 1');
  const [q, setQ] = useState('1, 2, 1');
  const [seed, setSeed] = useState(1);

  const intResult = useMemo(() => {
    const da = parseDigits(a, MAX_DIGITS);
    const db = parseDigits(b, MAX_DIGITS);
    if (!da || !db) return null;
    const res = multiplyDigits(da, db);
    const check = (BigInt(a.replace(/[\s,_]/g, '')) * BigInt(b.replace(/[\s,_]/g, ''))).toString();
    return { da, db, res, ok: res.product === check, costs: multiplicationCosts(da.length, db.length) };
  }, [a, b]);

  const polyResult = useMemo(() => {
    const cp = parseCoefficients(p, MAX_TERMS);
    const cq = parseCoefficients(q, MAX_TERMS);
    if (!cp || !cq) return null;
    const viaFFT = multiplyPolynomials(cp, cq);
    const direct = convolveDirect(cp, cq);
    return { cp, cq, viaFFT, gap: maxDifference(viaFFT, direct) };
  }, [p, q]);

  // Bars: the digit convolution before carrying.
  const raw = intResult?.res.raw ?? [];
  const shown = raw.slice(0, 160);
  const maxRaw = Math.max(1, ...shown);
  const W = 560;
  const H = 140;
  const bw = (W - 20) / Math.max(1, shown.length);

  let message: string;
  if (mode === 'integers') {
    if (!intResult) message = `Type two whole numbers, digits only, up to ${MAX_DIGITS.toLocaleString('en-GB')} digits each.`;
    else {
      const { da, db, res, costs } = intResult;
      message = `Convolving the digit lists gives the blue columns: column k is Σ aᵢ·bₖ₋ᵢ, the sum of all digit products that land in place k, up to ${Math.max(...res.raw)} here. Carrying turns them into the ${res.product.length}-digit product. Schoolbook multiplication needs ${costs.schoolbook.toLocaleString('en-GB')} digit products; the FFT route about ${costs.fft.toLocaleString('en-GB')} operations${da.length * db.length > costs.fft ? ', fewer' : ', more at this size: the FFT only wins for long numbers'}.`;
    }
  } else if (!polyResult) message = `Type coefficients separated by commas, lowest power first, up to ${MAX_TERMS} terms.`;
  else message = `Multiplying polynomials convolves their coefficient lists: the coefficient of xᵏ in the product is Σ pᵢ·qₖ₋ᵢ. The FFT result matches the direct sum to ${polyResult.gap.toExponential(0)}.`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <OptionGroup
          aria-label="Mode"
          options={[
            { value: 'integers', label: 'Big integers' },
            { value: 'polynomials', label: 'Polynomials' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        {mode === 'integers' ? (
          <div className="grid gap-2">
            <label className="text-xs text-muted-foreground">
              a
              <textarea value={a} onChange={(e) => setA(e.target.value.slice(0, MAX_DIGITS + 200))} rows={2} spellCheck={false} className="mt-1 block w-full break-all rounded border border-border bg-background p-2 font-mono text-xs text-foreground" />
            </label>
            <label className="text-xs text-muted-foreground">
              b
              <textarea value={b} onChange={(e) => setB(e.target.value.slice(0, MAX_DIGITS + 200))} rows={2} spellCheck={false} className="mt-1 block w-full break-all rounded border border-border bg-background p-2 font-mono text-xs text-foreground" />
            </label>
            {intResult && (
              <>
                <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The digit convolution before carrying, lowest place first">
                  {shown.map((v, i) => (
                    <rect key={i} x={10 + i * bw} y={H - 18 - ((H - 32) * v) / maxRaw} width={Math.max(0.5, bw - 1)} height={((H - 32) * v) / maxRaw} fill={INK.spectrum} />
                  ))}
                  <text x={10} y={14} fontSize={10} fill={INK.dim}>
                    digit convolution before carrying (place 0 on the left{raw.length > shown.length ? `, first ${shown.length} of ${raw.length} places` : ''})
                  </text>
                  <text x={10} y={H - 5} fontSize={10} fill={INK.dim}>
                    ones
                  </text>
                </svg>
                <div className="rounded border border-border p-2">
                  <p className="text-xs text-muted-foreground">a × b ({intResult.res.product.length} digits)</p>
                  <p className="break-all font-mono text-xs text-foreground">{shorten(intResult.res.product)}</p>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="text-xs text-muted-foreground">
              p, coefficients from the constant term up
              <input value={p} onChange={(e) => setP(e.target.value.slice(0, 600))} className="mt-1 block w-full rounded border border-border bg-background p-2 font-mono text-xs text-foreground" />
            </label>
            <label className="text-xs text-muted-foreground">
              q, coefficients from the constant term up
              <input value={q} onChange={(e) => setQ(e.target.value.slice(0, 600))} className="mt-1 block w-full rounded border border-border bg-background p-2 font-mono text-xs text-foreground" />
            </label>
            {polyResult && (
              <div className="rounded border border-border p-2 font-mono text-xs text-foreground sm:col-span-2">
                <p className="break-words">
                  p(x) = <MathText>{polyText(polyResult.cp)}</MathText>
                </p>
                <p className="break-words">
                  q(x) = <MathText>{polyText(polyResult.cq)}</MathText>
                </p>
                <p className="break-words text-module">
                  p(x)·q(x) = <MathText>{polyText(polyResult.viaFFT)}</MathText>
                </p>
              </div>
            )}
          </div>
        )}
      </div>
      <DemoControls>
        {mode === 'integers' ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={intResult ? `${intResult.da.length} × ${intResult.db.length}` : '—'} label="digits" />
            <DemoStat value={intResult ? intResult.res.fftSize.toLocaleString('en-GB') : '—'} label="FFT length" />
            <DemoStat value={intResult ? intResult.res.roundingError.toExponential(1) : '—'} label="furthest FFT output from a whole number" />
            <DemoStat value={intResult ? (intResult.ok ? 'exact' : 'wrong') : '—'} label="checked against BigInt" tone={intResult?.ok ? 'emerald' : 'rose'} />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={polyResult ? polyResult.viaFFT.length - 1 : '—'} label="degree of the product" />
            <DemoStat value={polyResult ? polyResult.gap.toExponential(1) : '—'} label="largest gap, FFT vs direct" tone="emerald" />
          </div>
        )}
        <DemoCallout tone={(mode === 'integers' ? !intResult : !polyResult) ? 'amber' : undefined}>{message}</DemoCallout>
        {mode === 'integers' && (
          <div className="flex flex-wrap gap-2">
            <ActionButton
              onClick={() => {
                setA(randomDigits(200, seed * 2));
                setB(randomDigits(200, seed * 2 + 1));
                setSeed((s) => s + 1);
              }}
            >
              Random 200-digit pair
            </ActionButton>
            <ActionButton
              onClick={() => {
                setA(randomDigits(MAX_DIGITS, seed * 2));
                setB(randomDigits(MAX_DIGITS, seed * 2 + 1));
                setSeed((s) => s + 1);
              }}
            >
              Random 2,000-digit pair
            </ActionButton>
            <ActionButton
              onClick={() => {
                setA('9'.repeat(40));
                setB('9'.repeat(40));
              }}
            >
              Nines (lots of carrying)
            </ActionButton>
          </div>
        )}
        <DemoNote>
          Floating-point FFTs make small errors, so each output is rounded to the nearest whole number before carrying. The furthest any output lies from a
          whole number shows how much room there is; it stays far below 0.5 for numbers this long. Numbers are capped at {MAX_DIGITS.toLocaleString('en-GB')}{' '}
          digits, polynomials at {MAX_TERMS} terms.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
