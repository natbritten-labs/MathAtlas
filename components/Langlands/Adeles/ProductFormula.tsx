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
} from '@/components/shared/DemoControls';
import {
  PADIC_SEQUENCES,
  type Place,
  type Rational,
  logAbs,
  padicAbs,
  primeExponents,
  productOfAbsoluteValues,
  rational,
  realAbs,
  sequenceTerm,
} from '@/lib/langlands/local-global';
import { FONT, INK, MONO, drawAxes, drawCurve, disc, label, makePlot, superscript, useAnimationLoop, useCanvas } from '../shared/canvas';
import { formatFixed, formatRational, formatSigned, placeName } from './format';

/**
 * Top: a rational number x measured at every place. One column per place (∞,
 * then the primes), with a bar of height log |x|_v going up when x is big
 * there and down when it is small. The bars always cancel: the product
 * formula. Bottom: a sequence that runs away on the number line and converges
 * p-adically.
 */

const BARS_HEIGHT = 340;
const SEQUENCE_HEIGHT = 280;
const BASE_PRIMES = [2, 3, 5, 7, 11, 13];
const STEP_PRIMES = [2, 3, 5, 7];
const LIMIT = 1_000_000_000;
const PRESETS: ReadonlyArray<[number, number]> = [
  [360, 1],
  [1, 1024],
  [75, 98],
  [1001, 1024],
];

const placeKey = (place: Place) => String(place);
const placeColour = (place: Place) => (place === 'inf' ? INK.automorphic : INK.galois);

interface Move {
  p: number;
  times: boolean;
}

function clampInteger(value: number, low: number): number | null {
  if (!Number.isFinite(value)) return null;
  const v = Math.round(value);
  if (Math.abs(v) > LIMIT || Math.abs(v) < low) return null;
  return v;
}

export function ProductFormula() {
  const [num, setNum] = useState(360);
  const [den, setDen] = useState(1);
  const [numText, setNumText] = useState('360');
  const [denText, setDenText] = useState('1');
  const [move, setMove] = useState<Move | null>(null);

  const [seqId, setSeqId] = useState(PADIC_SEQUENCES[0].id);
  const [n, setN] = useState(6);
  const [playing, setPlaying] = useState(false);

  const x: Rational = useMemo(() => rational(num, den), [num, den]);
  const exponents = useMemo(() => primeExponents(x), [x]);
  const places: Place[] = useMemo(() => {
    const primes = new Set<number>(BASE_PRIMES);
    for (const [p] of exponents) primes.add(p);
    return ['inf', ...[...primes].sort((a, b) => a - b)];
  }, [exponents]);
  const targets = useMemo(() => new Map(places.map((v) => [placeKey(v), logAbs(x, v)])), [places, x]);
  const product = useMemo(() => productOfAbsoluteValues(x), [x]);
  const finiteProduct = useMemo(() => rational(x.den, Math.abs(x.num)), [x]);

  // The bars glide to their new heights, so a multiplication is seen to move two of them.
  const shownRef = useRef(new Map<string, number>());
  const [animating, setAnimating] = useState(false);
  const [frame, setFrame] = useState(0);
  useEffect(() => setAnimating(true), [targets]);
  useAnimationLoop((dt) => {
    let moving = false;
    const shown = shownRef.current;
    for (const [key, target] of targets) {
      const current = shown.get(key) ?? 0;
      const next = current + (target - current) * Math.min(1, dt * 9);
      if (Math.abs(target - next) > 0.004) {
        shown.set(key, next);
        moving = true;
      } else {
        shown.set(key, target);
      }
    }
    setFrame((f) => f + 1);
    if (!moving) setAnimating(false);
  }, animating);

  const setValue = (a: number, b: number, how: Move | null) => {
    const r = rational(a, b);
    setNum(r.num);
    setDen(r.den);
    setNumText(String(r.num));
    setDenText(String(r.den));
    setMove(how);
  };

  const canApply = (p: number, times: boolean) => {
    const r = times ? rational(x.num * p, x.den) : rational(x.num, x.den * p);
    return Math.abs(r.num) <= LIMIT && r.den <= LIMIT;
  };
  const apply = (p: number, times: boolean) => {
    if (!canApply(p, times)) return;
    if (times) setValue(x.num * p, x.den, { p, times });
    else setValue(x.num, x.den * p, { p, times });
  };

  const barsRef = useCanvas(
    (ctx, width, height) => {
      const shown = shownRef.current;
      const value = (place: Place) => shown.get(placeKey(place)) ?? 0;
      const stripHeight = 58;
      const top = 30;
      const bottom = height - stripHeight - 26;
      const mid = (top + bottom) / 2;
      const half = (bottom - top) / 2 - 16;
      let biggest = 2.2;
      for (const place of places) biggest = Math.max(biggest, Math.abs(value(place)), Math.abs(targets.get(placeKey(place)) ?? 0));
      const scale = half / biggest;
      const left = 12;
      const colWidth = (width - 2 * left) / places.length;
      const barWidth = Math.max(10, Math.min(46, colWidth * 0.5));
      const small = colWidth < 56;

      // guide lines at whole multiples of log 10
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (let k = 1; k * Math.LN10 <= biggest; k++) {
        for (const sign of [-1, 1]) {
          const y = mid - sign * k * Math.LN10 * scale;
          ctx.beginPath();
          ctx.moveTo(left, y);
          ctx.lineTo(width - left, y);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(left, mid);
      ctx.lineTo(width - left, mid);
      ctx.stroke();
      label(ctx, 'big ↑', left, top - 14, INK.dim, 'left');
      label(ctx, 'small ↓', left, bottom + 2, INK.dim, 'left');
      label(ctx, 'size 1', width - left, mid - 9, INK.dim, 'right');

      places.forEach((place, i) => {
        const cx = left + (i + 0.5) * colWidth;
        const v = value(place);
        const h = v * scale;
        const colour = placeColour(place);
        const moved = move && (place === 'inf' || place === move.p);
        ctx.fillStyle = colour;
        ctx.globalAlpha = Math.abs(v) < 1e-9 ? 0.35 : 0.9;
        if (Math.abs(h) < 1.5) ctx.fillRect(cx - barWidth / 2, mid - 1.5, barWidth, 3);
        else ctx.fillRect(cx - barWidth / 2, Math.min(mid, mid - h), barWidth, Math.abs(h));
        ctx.globalAlpha = 1;
        if (moved) {
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2;
          ctx.strokeRect(cx - barWidth / 2 - 3, Math.min(mid, mid - h) - 3, barWidth + 6, Math.max(6, Math.abs(h) + 6));
        }
        // the exact size at this place, at the tip of the bar
        const exact = place === 'inf' ? realAbs(x) : padicAbs(x, place);
        const text = formatRational(exact);
        const tipY = h >= 0 ? mid - h - 11 : mid - h + 11;
        const font = small || text.length > 7 ? '10px ui-monospace, SFMono-Regular, Menlo, monospace' : MONO;
        label(ctx, text, cx, tipY, colour, 'center', font);
        label(ctx, small ? placeName(place) : `|x|_${placeName(place)}`, cx, bottom + 16, INK.text, 'center', FONT);
      });

      // the balance: everything pushing up against everything pushing down
      const stripTop = height - stripHeight + 4;
      const rowHeight = 14;
      const stripLeft = small ? 58 : 96;
      const stripWidth = width - stripLeft - 14;
      const ups = places.filter((place) => value(place) > 1e-6);
      const downs = places.filter((place) => value(place) < -1e-6);
      const totalUp = ups.reduce<number>((s, place) => s + value(place), 0);
      const totalDown = downs.reduce<number>((s, place) => s - value(place), 0);
      const unit = stripWidth / Math.max(totalUp, totalDown, 1e-9);
      const row = (list: Place[], y: number, sign: number, caption: string) => {
        label(ctx, caption, stripLeft - 8, y + rowHeight / 2, INK.dim, 'right');
        ctx.fillStyle = INK.panel;
        ctx.fillRect(stripLeft, y, stripWidth, rowHeight);
        let at = stripLeft;
        for (const place of list) {
          const w = sign * value(place) * unit;
          ctx.fillStyle = placeColour(place);
          ctx.globalAlpha = 0.85;
          ctx.fillRect(at + 1, y, Math.max(1, w - 2), rowHeight);
          ctx.globalAlpha = 1;
          if (w > 22) label(ctx, placeName(place), at + w / 2, y + rowHeight / 2, INK.background, 'center', 'bold 11px ui-sans-serif, system-ui, sans-serif');
          at += w;
        }
      };
      row(ups, stripTop, 1, small ? 'up' : 'pushing up');
      row(downs, stripTop + rowHeight + 6, -1, small ? 'down' : 'pushing down');
      label(
        ctx,
        animating ? 'the two rows stay the same length' : 'the two rows are exactly the same length: the logs add up to 0',
        stripLeft,
        stripTop + 2 * rowHeight + 15,
        INK.match,
        'left',
      );
    },
    [places, targets, frame, move, x, animating],
  );

  // ---- the sequence panel ----
  const seq = PADIC_SEQUENCES.find((s) => s.id === seqId) ?? PADIC_SEQUENCES[0];
  const terms = useMemo(() => Array.from({ length: seq.maxN }, (_, i) => sequenceTerm(seq, i + 1)), [seq]);
  const shownN = Math.min(n, seq.maxN);
  const term = terms[shownN - 1];

  const clock = useRef(0);
  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.3) return;
    clock.current = 0;
    setN((k) => {
      if (k >= seq.maxN) {
        setPlaying(false);
        return k;
      }
      return k + 1;
    });
  }, playing);

  const seqRef = useCanvas(
    (ctx, width, height) => {
      const last = terms[terms.length - 1];
      const top = last.logReal / Math.LN10;
      const bottom = last.logPadic / Math.LN10;
      const plot = makePlot(width, height, [0.5, seq.maxN + 0.5], [bottom * 1.08, top * 1.08], {
        left: 44,
        right: 14,
        top: 24,
        bottom: 38,
      });
      const xTicks: number[] = [];
      for (let k = seq.maxN >= 30 ? 5 : 2; k <= seq.maxN; k += seq.maxN >= 30 ? 5 : 2) xTicks.push(k);
      const stepY = Math.max(2, Math.round((top - bottom) / 8 / 2) * 2);
      const yTicks: number[] = [];
      for (let v = Math.ceil(bottom / stepY) * stepY; v <= top; v += stepY) yTicks.push(v);
      drawAxes(ctx, plot, xTicks, yTicks, {
        xLabel: 'term number n',
        fmtY: (v) => (v === 0 ? '1' : `10${superscript(v)}`),
      });
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(0));
      ctx.lineTo(plot.left + plot.width, plot.y(0));
      ctx.stroke();
      const seen = terms.slice(0, shownN);
      drawCurve(ctx, plot, terms.map((t) => [t.n, t.logReal / Math.LN10]), INK.automorphicSoft, 1.5, [4, 4]);
      drawCurve(ctx, plot, terms.map((t) => [t.n, t.logPadic / Math.LN10]), INK.galoisSoft, 1.5, [4, 4]);
      drawCurve(ctx, plot, seen.map((t) => [t.n, t.logReal / Math.LN10]), INK.automorphic, 2);
      drawCurve(ctx, plot, seen.map((t) => [t.n, t.logPadic / Math.LN10]), INK.galois, 2);
      for (const t of seen) {
        disc(ctx, plot.x(t.n), plot.y(t.logReal / Math.LN10), t.n === shownN ? 4.5 : 2.5, INK.automorphic);
        disc(ctx, plot.x(t.n), plot.y(t.logPadic / Math.LN10), t.n === shownN ? 4.5 : 2.5, INK.galois);
      }
      ctx.strokeStyle = INK.accent;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(plot.x(shownN), plot.top);
      ctx.lineTo(plot.x(shownN), plot.top + plot.height);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, 'size of xₙ on the number line', plot.left + 8, plot.top + 12, INK.automorphic, 'left');
      label(
        ctx,
        `${seq.p}-adic distance from xₙ to ${seq.limitLabel}`,
        plot.left + 8,
        plot.top + plot.height - 12,
        INK.galois,
        'left',
      );
    },
    [seq, terms, shownN],
  );

  const digits = term.digits
    .slice()
    .reverse()
    .join(seq.p > 9 ? ' ' : '');
  const limitDigits = `…${'1'.repeat(Math.min(12, shownN + 3))}`;
  const moveText = move
    ? move.times
      ? `Multiplying by ${move.p} made x exactly ${move.p} times bigger on the number line and exactly ${move.p} times smaller ${move.p}-adically. No other bar moved.`
      : `Dividing by ${move.p} made x exactly ${move.p} times smaller on the number line and exactly ${move.p} times bigger ${move.p}-adically. No other bar moved.`
    : null;

  return (
    <DemoFrame>
      <canvas
        ref={barsRef}
        className="block w-full"
        style={{ height: BARS_HEIGHT }}
        aria-label={`The size of ${formatRational(x)} at each place: ${places
          .map((place) => `${placeName(place)}: ${formatRational(place === 'inf' ? realAbs(x) : padicAbs(x, place))}`)
          .join(', ')}. The product of all of them is 1.`}
      />

      <DemoControls>
        <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            x =
            <input
              type="number"
              inputMode="numeric"
              value={numText}
              onChange={(e) => {
                setNumText(e.target.value);
                const v = clampInteger(Number(e.target.value), 1);
                if (v !== null && e.target.value !== '') {
                  const r = rational(v, den);
                  setNum(r.num);
                  setDen(r.den);
                  setMove(null);
                }
              }}
              onBlur={() => {
                setNumText(String(num));
                setDenText(String(den));
              }}
              aria-label="Numerator"
              className="h-8 w-28 rounded-md border bg-background px-2 font-mono text-sm text-foreground"
            />
          </label>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            /
            <input
              type="number"
              inputMode="numeric"
              min={1}
              value={denText}
              onChange={(e) => {
                setDenText(e.target.value);
                const v = clampInteger(Number(e.target.value), 1);
                if (v !== null && v > 0 && e.target.value !== '') {
                  const r = rational(num, v);
                  setNum(r.num);
                  setDen(r.den);
                  setMove(null);
                }
              }}
              onBlur={() => {
                setNumText(String(num));
                setDenText(String(den));
              }}
              aria-label="Denominator"
              className="h-8 w-28 rounded-md border bg-background px-2 font-mono text-sm text-foreground"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Try</span>
            {PRESETS.map(([a, b]) => (
              <ActionButton key={`${a}/${b}`} onClick={() => setValue(a, b, null)}>
                {b === 1 ? formatSigned(a) : `${a}/${b}`}
              </ActionButton>
            ))}
            <ActionButton onClick={() => setValue(-x.num, x.den, null)}>Change sign</ActionButton>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Multiply</span>
          {STEP_PRIMES.map((p) => (
            <ActionButton key={`t${p}`} primary onClick={() => apply(p, true)} disabled={!canApply(p, true)}>
              × {p}
            </ActionButton>
          ))}
          <span className="ml-2 text-xs text-muted-foreground">Divide</span>
          {STEP_PRIMES.map((p) => (
            <ActionButton key={`d${p}`} onClick={() => apply(p, false)} disabled={!canApply(p, false)}>
              ÷ {p}
            </ActionButton>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={formatRational(x)} label="the number x, in lowest terms" tone="violet" />
          <DemoStat value={formatRational(realAbs(x))} label={
              <>
                its ordinary size |x|<sub>∞</sub>
              </>
            } tone="cyan" />
          <DemoStat value={formatRational(finiteProduct)} label="its sizes at all the primes, multiplied together" tone="amber" />
          <DemoStat value={formatRational(product)} label="all the sizes multiplied together" tone="emerald" />
        </div>

        <DemoCallout tone="emerald">
          {moveText ? <>{moveText} </> : null}
          {exponents.length === 0 ? (
            <>x = ±1 has size 1 at every place.</>
          ) : (
            <>
              x = {x.num < 0 ? '−' : ''}
              {exponents.map(([p, e], i) => (
                <React.Fragment key={p}>
                  {i > 0 ? ' · ' : ''}
                  {p}
                  {e !== 1 ? <sup>{formatSigned(e)}</sup> : null}
                </React.Fragment>
              ))}
              , so it is big on the number line exactly as much as it is small at its primes: the product of every
              size is {formatRational(product)}, whatever x is.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          One column for each way of measuring: sky for the ordinary absolute value, written |x|<sub>∞</sub>, and amber
          for each prime p, where |x|<sub>p</sub> is 1 divided by the exact power of p in x. Bar heights are logarithms, so a bar twice
          as tall means the size is squared, and faint lines mark factors of 10. Primes not shown have size 1. Whole
          numbers up to a billion are accepted.
        </DemoNote>
      </DemoControls>

      <div className="border-t">
        <div className="px-4 pt-4 text-sm font-medium">One sequence, two verdicts</div>
        <canvas
          ref={seqRef}
          className="mt-2 block w-full"
          style={{ height: SEQUENCE_HEIGHT }}
          aria-label={`Term ${shownN} of the sequence ${seq.formula} is ${formatSigned(term.value)}. Its ordinary size grows without bound while its ${seq.p}-adic distance to ${seq.limitLabel} is ${seq.p} to the power minus ${term.closeness}.`}
        />
        <DemoControls className="border-t-0">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <OptionGroup
              aria-label="Sequence"
              options={PADIC_SEQUENCES.map((s) => ({ value: s.id, label: s.formula }))}
              value={seqId}
              onValueChange={(id) => {
                setPlaying(false);
                setSeqId(id);
                setN(6);
              }}
            />
            <ActionButton
              primary
              onClick={() => {
                if (!playing && shownN >= seq.maxN) setN(1);
                setPlaying((s) => !s);
              }}
            >
              {playing ? 'Pause' : 'Play'}
            </ActionButton>
            <ActionButton onClick={() => setN(Math.min(seq.maxN, shownN + 1))} disabled={shownN >= seq.maxN}>
              Next term
            </ActionButton>
            <ActionButton
              onClick={() => {
                setPlaying(false);
                setN(1);
              }}
            >
              Reset
            </ActionButton>
          </div>
          <LabeledSlider
            label="Term number n"
            value={shownN}
            min={1}
            max={seq.maxN}
            onValueChange={(v) => {
              setPlaying(false);
              setN(v);
            }}
          />
          <div className="overflow-x-auto rounded-lg border p-3 font-mono text-xs" style={{ background: INK.background, color: INK.text }}>
            <div className="whitespace-nowrap">
              <span style={{ color: INK.dim }}>x{subscriptDigits(shownN)} in base {seq.p}: </span>
              <span style={{ color: INK.galois }}>{digits}</span>
            </div>
            <div className="whitespace-nowrap">
              <span style={{ color: INK.dim }}>{seq.limitLabel} in base {seq.p}: </span>
              <span style={{ color: INK.match }}>{limitDigits}</span>
              <span style={{ color: INK.dim }}> (the digits go on for ever to the left)</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={formatSigned(term.value)} label={`term ${shownN} of the sequence`} tone="violet" />
            <DemoStat
              value={term.logReal / Math.LN10 < 6 ? formatSigned(term.value) : `≈ 10${superscript(Math.round(term.logReal / Math.LN10))}`}
              label="its size on the number line"
              tone="cyan"
            />
            <DemoStat
              value={`1/${seq.p}${superscript(term.closeness)}`}
              label={`its ${seq.p}-adic distance from ${seq.limitLabel}`}
              tone="amber"
            />
            <DemoStat
              value={formatFixed(term.logPadic / Math.LN10, 1)}
              label="that distance as a power of 10"
              tone="amber"
            />
          </div>
          <DemoNote>
            The same terms, measured two ways on a logarithmic scale. In sky, the ordinary size, which grows without
            limit. In amber, the {seq.p}-adic size of the difference between the term and {seq.limitLabel}: it is
            divided by {seq.p} at every step, so {seq.p}-adically the sequence converges to {seq.limitLabel}. Written
            in base {seq.p}, each term agrees with the limit in one more digit, counting from the right.
          </DemoNote>
        </DemoControls>
      </div>
    </DemoFrame>
  );
}

const SUBSCRIPT_DIGITS = '₀₁₂₃₄₅₆₇₈₉';

/** The index n as a Unicode subscript, for a label in a line of monospace text. */
function subscriptDigits(n: number): string {
  return String(n)
    .split('')
    .map((d) => SUBSCRIPT_DIGITS[Number(d)])
    .join('');
}
