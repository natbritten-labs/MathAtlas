'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { convergents } from '@/lib/diophantine/cf';
import { log10Error } from '@/lib/diophantine/real';
import { showBig } from '@/lib/number-theory/big';
import { unfold, type Unfolded } from '@/lib/number-theory/unfold';
import { Board, Caption, Key, Panels, Reading, Readings, Stage, TextField, clamp, dot, segment, text } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const PRESETS = [{ value: 'pi', label: 'π' }, { value: 'e', label: 'e' }, { value: 'phi', label: 'golden ratio' }, { value: 'sqrt(2)', label: '√2' }, { value: 'sqrt(61)', label: '√61' }, { value: '415/93', label: '415/93' }];
/** Levels drawn before the picture runs out of room. */
const DEEP = 9;

/** Unfold a number into nested fractions, cut it off anywhere, and see how good the cut is. */
export function ContinuedFractionBuilder() {
  const [typed, setTyped] = useState('pi');
  const [held, setHeld] = useState(() => unfold('pi') as Unfolded);
  const [cut, setCut] = useState(3);
  const now = useMemo(() => unfold(typed), [typed]);
  const type = (s: string) => { setTyped(s); const r = unfold(s); if ('terms' in r) { setHeld(r); setCut(Math.min(3, r.terms.length - 1)); } };
  const { terms, ends, value } = held;
  const last = Math.min(terms.length - 1, 24);
  const at = Math.min(cut, last);
  const all = useMemo(() => convergents(terms.slice(0, 25)), [terms]);
  const errors = useMemo(() => all.map((f) => log10Error(value, f.p, f.q)), [all, value]);
  const { p, q } = all[at];
  const exact = ends && at === terms.length - 1;
  const next = at < terms.length - 1 ? terms[at + 1] : null;
  const digits = exact ? null : Math.max(0, Math.floor(-errors[at]));
  const shown = Math.min(DEEP, last);
  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div>
            <Caption>The number unfolded. Touch a level to cut there.</Caption>
            <Stage
              height="clamp(300px, 42vw, 400px)"
              label={`Continued fraction with terms ${terms.slice(0, at + 1).join(', ')}, cut after ${at + 1} of them.`}
              deps={[terms, at]}
              cursor="pointer"
              onDrag={(e) => setCut(clamp(Math.floor((e.y / e.h) * (shown + 1.4)), 0, shown))}
              onNudge={(r, u) => setCut(clamp(at + r - u, 0, last))}
              draw={(ctx, w, h) => {
                // Level k: "a_k + 1" over a bar, and beneath the bar the next level, further along.
                const row = h / (shown + 1.4);
                const right = w - 8;
                const start = 6;
                const dx = Math.min(46, (w * 0.62) / Math.max(1, shown));
                const size = clamp(row * 0.42, 11, 19);
                for (let k = 0; k <= shown; k++) {
                  const x = start + k * dx;
                  const y = row * (k + 0.62);
                  const on = k <= at;
                  const s = showBig(terms[k], 6);
                  if (k === at) { ctx.fillStyle = alpha(INK.prime, 0.16); ctx.fillRect(0, y - row * 0.46, w, row * 0.9); }
                  text(ctx, s, x, y, { size: size * 1.12, mono: true, align: 'left', colour: on ? INK.prime : INK.faint });
                  const wide = s.length * size * 0.68;
                  if (k < terms.length - 1 && k < shown) {
                    const colour = k < at ? INK.text : INK.faint;
                    text(ctx, '+', x + wide + 10, y, { size, align: 'center', colour });
                    segment(ctx, x + wide + 20, y + size * 0.62, right, y + size * 0.62, colour, 1.4);
                    text(ctx, '1', (x + wide + 20 + right) / 2, y - size * 0.05, { size, mono: true, colour });
                  } else if (k < terms.length - 1) text(ctx, '+ …', x + wide + 8, y, { size, align: 'left', colour: INK.faint });
                }
              }}
            />
          </div>
          <div>
            <Caption>How many decimals each cut gets right. Dots above the line are too large, dots below too small.</Caption>
            <Stage
              height="clamp(230px, 42vw, 400px)"
              label={`Accuracy after each cut. At the chosen cut the fraction is ${p}/${q}.`}
              deps={[errors, at]}
              onDrag={(e) => setCut(clamp(Math.round(((e.x - 34) / (e.w - 50)) * Math.max(1, last)), 0, last))}
              onNudge={(r) => setCut(clamp(at + r, 0, last))}
              draw={(ctx, w, h) => {
                const known = errors.slice(0, last + 1).filter(Number.isFinite).map((v) => Math.max(0, -v));
                const top = Math.max(2, ...known) * 1.12;
                const X = (k: number) => 34 + (k / Math.max(1, last)) * (w - 50);
                const mid = h / 2;
                const Y = (k: number) => { const size = Number.isFinite(errors[k]) ? Math.max(0, -errors[k]) : top; const side = k % 2 ? 1 : -1; return mid - side * (1 - size / top) * (mid - 26); };
                for (const d of [0.25, 0.5, 0.75]) for (const side of [-1, 1]) {
                  const y = mid - side * (1 - d) * (mid - 26);
                  segment(ctx, 34, y, w - 10, y, INK.grid);
                  text(ctx, String(Math.round(d * top)), 28, y, { size: 11, colour: INK.dim, align: 'right' });
                }
                text(ctx, 'decimals right', 34, 10, { size: 11, colour: INK.dim, align: 'left' });
                segment(ctx, 34, mid, w - 10, mid, INK.good, 2);
                for (let k = 0; k < last; k++) segment(ctx, X(k), Y(k), X(k + 1), Y(k + 1), INK.faint, 1.4);
                for (let k = 0; k <= last; k++) dot(ctx, X(k), Y(k), k === at ? 8 : 4, k === at ? INK.prime : Number.isFinite(errors[k]) ? INK.other : INK.good, INK.background);
              }}
            />
          </div>
        </Panels>
        <Key items={[[INK.prime, 'the cut'], [INK.good, 'the number itself']]} />
        <Readings>
          <Reading name="The number">{held.text}{!ends && '…'}</Reading>
          <Reading name={`Cut after ${at + 1} ${at ? 'terms' : 'term'}`} colour={INK.prime}>{showBig(p, 18)}/{showBig(q, 18)}</Reading>
          <Reading name="Decimals right, about">{digits === null ? 'all: exact' : digits}</Reading>
          <Reading name="Next term">{next === null ? 'none' : showBig(next, 14)}</Reading>
        </Readings>
        <p className="break-words font-mono text-sm" style={{ color: INK.dim }}>[{terms.slice(0, 25).map((t, i) => <React.Fragment key={i}>{i === 1 ? '; ' : i ? ', ' : ''}<span style={{ color: i <= at ? INK.prime : undefined }}>{showBig(t, 12)}</span></React.Fragment>)}{ends && terms.length <= 25 ? '' : ', …'}]</p>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Numbers to unfold" value={typed} options={PRESETS} onValueChange={type} />
        <TextField label="Or type a number: a fraction, a decimal or a square root" value={typed} onChange={type} error={'error' in now ? now.error : null} />
        <LabeledSlider label="Terms kept" value={at + 1} min={1} max={last + 1} onValueChange={(v) => setCut(v - 1)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setCut(at + 1)} disabled={at >= last}>One level deeper</ActionButton>
          <ActionButton onClick={() => { let best = 0; for (let k = 0; k < last; k++) if (terms[k + 1] > terms[best + 1]) best = k; setCut(best); }} disabled={last < 1}>Best place to cut</ActionButton>
        </div>
        <DemoCallout tone={exact ? 'emerald' : undefined}>
          {exact
            ? 'The expansion ends here, because the number is a fraction. Unfolding it is Euclid’s algorithm.'
            : next !== null && next >= BigInt(10)
              ? `The next term, ${showBig(next, 14)}, is large. Leaving out 1 ⁄ ${showBig(next, 14)} changes very little, so this fraction is better than its size suggests.`
              : `The next term is only ${next}, so cutting here leaves out a good deal. A fraction gains most when the term after it is large.`}
        </DemoCallout>
        <DemoNote>{ends ? 'Fractions always end.' : 'The number is worked out to 200 decimals, and every term shown is certain.'} The cuts are called convergents. Each is closer to the number than any fraction with a smaller bottom.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
