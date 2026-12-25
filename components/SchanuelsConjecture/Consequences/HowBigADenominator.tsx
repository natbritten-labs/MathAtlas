'use client';

import React, { useMemo, useState } from 'react';
import { possibleFractions } from '@/lib/schanuel/fractions';
import { isRational } from '@/lib/schanuel/algebraic';
import { asAlg, isRealForm } from '@/lib/schanuel/tower';
import { bigText, Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, NumberField, Plot, pathThrough, readExact, Stat, useExact, Verdict, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

/** A fraction with a 40-digit denominator, whose digits look like any other number's. */
const DISGUISE = '3141592653589793238462643383279502884197/1618033988749894848204586834365638117720';
const EXAMPLES = ['e+pi', 'e*pi', 'pi^e', '355/113', DISGUISE];
const NAMES = ['e + π', 'eπ', 'π^e', '355/113', 'a disguised fraction'];
const [STEP, MOST] = [5, 200];
const COMPARE = possibleFractions(readExact(DISGUISE).num!, MOST, STEP);

/** The more digits you know, the larger the denominator would have to be. */
export function HowBigADenominator() {
  const [source, setSource] = useState('e+pi');
  const [digits, setDigits] = useState(60);
  const read = useExact(source);
  const real = read.num && isRealForm(read.num) ? read.num : null;
  const result = useMemo(() => {
    if (!real) return null;
    try {
      return possibleFractions(real, MOST, STEP);
    } catch {
      return null;
    }
  }, [real]);
  const size = (d: bigint) => String(d).length;
  const at = result?.find((r) => r.digits === digits);
  const alg = real && asAlg(real);
  const truth = alg ? isRational(alg) : null;
  const found = at && truth && at.best.n === truth.n && at.best.d === truth.d;
  const error = read.error ?? (read.num && !real ? 'Use a real number here' : !result ? 'That number is too large here' : null);
  return (
    <DemoFrame>
      <Board>
        <Plot height={270} label="Digits known against the length of the smallest denominator still possible" x={[0, MOST]} y={[0, 105]} xLabel="digits known" yLabel="digits in the smallest possible denominator">
          {(s) => (
            <g>
              {source !== DISGUISE && <path d={pathThrough(COMPARE.map((r): [number, number] => [s.x(r.digits), s.y(size(r.best.d))]))} fill="none" stroke={INK.slate} strokeWidth={2} strokeDasharray="6 5" />}
              {result && <path d={pathThrough(result.map((r): [number, number] => [s.x(r.digits), s.y(size(r.best.d))]))} fill="none" stroke={INK.path} strokeWidth={2.5} />}
              {result?.map((r) => <circle key={r.digits} cx={s.x(r.digits)} cy={s.y(size(r.best.d))} r={2.6} fill={INK.path} />)}
              <line x1={s.x(digits)} x2={s.x(digits)} y1={s.box.top} y2={s.box.bottom} stroke={INK.input} strokeWidth={2} strokeDasharray="5 4" />
              {at && <circle cx={s.x(digits)} cy={s.y(size(at.best.d))} r={7} fill={INK.input} stroke={INK.background} strokeWidth={2} />}
            </g>
          )}
        </Plot>
        <Key items={[[INK.path, 'smallest denominator still possible'], [INK.input, 'digits you have looked at'], ...(source === DISGUISE ? [] : [[INK.slate, 'the same for a fraction with a 40-digit denominator'] as [string, string]])]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Numbers to try">
          {EXAMPLES.map((e, i) => <button key={e} type="button" aria-pressed={e === source} onClick={() => setSource(e)} className={`min-h-8 rounded-full border px-3 py-1 text-xs ${e === source ? 'border-primary bg-primary/15' : 'text-muted-foreground hover:bg-muted'}`}>{withMath(NAMES[i])}</button>)}
        </div>
        <NumberField label="Real number" value={source} onChange={setSource} error={error} />
        <LabeledSlider label="Digits known" value={digits} min={STEP} max={MOST} step={STEP} onValueChange={setDigits} />
        {at && !error && <Stat value={at.best.d === BigInt(1) ? bigText(at.best.n) : <>{bigText(at.best.n)} / {bigText(at.best.d)}</>} label="simplest fraction that fits all these digits" />}
        <DemoCallout>
          {error || !at ? (
            <>Type a real number to begin.</>
          ) : found ? (
            <><Verdict good>The curve has gone flat.</Verdict> The same fraction keeps fitting, however many digits you add. That is what a true fraction looks like. It takes an exact argument, and not more digits, to be sure.</>
          ) : truth ? (
            <><Verdict good={null}>Not found yet.</Verdict> So far the simplest fit is wrong, and the climb looks just like that of <i>e</i> + π. Add digits.</>
          ) : (
            <>If this number is a fraction, its denominator has at least {size(at.best.d)} {size(at.best.d) === 1 ? 'digit' : 'digits'}. The curve keeps climbing. But the gray fraction climbs in the same way for about 80 digits before it goes flat, and another could wait longer than any number of digits.</>
          )}
        </DemoCallout>
        <DemoNote>With {digits} digits you can only rule out denominators of up to about {Math.round(digits / 2)} digits. The bound is exact: the page keeps upper and lower limits for the number and finds the simplest fraction between them.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
