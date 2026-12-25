'use client';

import React, { useMemo, useState } from 'react';
import { GROUP_COUNTS, LAST_COUNTED, abelianCount, factors, holder, kindOf, type Kind } from '@/lib/group-theory/group-counts';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, INK, LabeledSlider, OptionGroup, count, label, line } from '../shared/kit';
import { Space } from '../shared/Space';

const COLOUR: Record<Kind, string> = { alone: '#64748b', squarefree: INK.chosen, rest: '#818cf8', two: INK.bad };
const WORDS: Record<Kind, string> = { alone: 'only one group', squarefree: 'no repeated prime', rest: 'a repeated prime', two: 'a power of 2' };
const FONT = '12px ui-sans-serif, system-ui, sans-serif';
const PAD = { l: 48, r: 14, t: 34, b: 30 };

const factorText = (n: number) => factors(n).map(([p, k], i) => <React.Fragment key={p}>{i > 0 && ' × '}{p}{k > 1 && <sup>{k}</sup>}</React.Fragment>);

/** How many groups there are of each order, as far as anyone has counted without a gap. */
export function GroupFamilyGallery() {
  const [n, setN] = useState(64);
  const [range, setRange] = useState(200);
  const kinds = useMemo(() => GROUP_COUNTS.map((_, i) => (i ? kindOf(i) : 'alone')), []);
  const upTo = useMemo(() => {
    let s = 0;
    return GROUP_COUNTS.map((v) => (s += v));
  }, []);
  const c = GROUP_COUNTS[n];
  const f = factors(n);
  const kind = kinds[n];
  const top = Math.ceil(Math.log10(Math.max(...GROUP_COUNTS.slice(1, range + 1))));
  const choose = (v: number) => {
    const m = Math.max(1, Math.min(LAST_COUNTED, v));
    setN(m);
    if (m > range) setRange(LAST_COUNTED);
  };
  const largest = GROUP_COUNTS.indexOf(Math.max(...GROUP_COUNTS.slice(1, range + 1)));
  const share = GROUP_COUNTS[largest] / upTo[range];

  return (
    <DemoFrame>
      <Space
        still
        height={420}
        label={`The number of groups of each order up to ${range}, on a scale of powers of ten. Order ${n}: ${count(c)}.`}
        draw={(ctx, { width: w, height: h }) => {
          const X = (v: number) => PAD.l + ((w - PAD.l - PAD.r) * (v - 0.5)) / range;
          const Y = (v: number) => h - PAD.b - ((h - PAD.t - PAD.b) * (Math.log10(v) + 0.06 * top)) / (top * 1.06);
          label(ctx, 'number of groups', 10, 14, INK.dim, 'left', FONT);
          label(ctx, 'order', w - PAD.r, h - 10, INK.dim, 'right', FONT);
          const step = top > 6 ? 2 : 1;
          for (let e = 0; e <= top; e += step) {
            line(ctx, PAD.l, Y(10 ** e), w - PAD.r, Y(10 ** e), INK.grid);
            label(ctx, e < 4 ? count(10 ** e) : `10^{${e}}`, PAD.l - 7, Y(10 ** e), INK.dim, 'right', FONT);
          }
          const tick = range > 1000 ? 500 : range > 100 ? 50 : 10;
          for (let v = tick; v < range * 0.94; v += tick) label(ctx, String(v), X(v), h - 10, INK.dim, 'center', FONT);
          const u = (w - PAD.l - PAD.r) / range;
          for (const wanted of ['alone', 'squarefree', 'rest', 'two'] as Kind[]) for (let v = 1; v <= range; v++) {
            if (kinds[v] !== wanted) continue;
            ctx.fillStyle = COLOUR[wanted];
            ctx.globalAlpha = v === n ? 1 : 0.85;
            const y = Y(GROUP_COUNTS[v]);
            const wide = Math.max(1, u * 0.7);
            ctx.fillRect(X(v) - wide / 2, y, wide, h - PAD.b - y);
            if (wanted === 'two' && range > 300) {
              ctx.beginPath();
              ctx.arc(X(v), y, 3.5, 0, 2 * Math.PI);
              ctx.fill();
            }
          }
          ctx.globalAlpha = 1;
          if (n <= range) {
            const [x, y] = [X(n), Y(c)];
            ctx.strokeStyle = INK.home;
            ctx.lineWidth = 1.5;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(x, h - PAD.b);
            ctx.lineTo(x, Math.min(y, PAD.t + 14));
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = INK.home;
            ctx.beginPath();
            ctx.arc(x, y, 5, 0, 2 * Math.PI);
            ctx.fill();
            const right = x < w * 0.6;
            label(ctx, `order ${n}: ${count(c)}`, x + (right ? 9 : -9), Math.max(PAD.t, y - 14), INK.text, right ? 'left' : 'right', '600 14px ui-sans-serif, system-ui, sans-serif');
          }
        }}
        onGrab={(x, _y, { width: w }) => {
          const at = (px: number) => setN(Math.max(1, Math.min(range, Math.round(((px - PAD.l) / (w - PAD.l - PAD.r)) * range + 0.5))));
          at(x);
          return { move: at };
        }}
        onKey={(k) => {
          if (k !== 'ArrowLeft' && k !== 'ArrowRight') return false;
          choose(n + (k === 'ArrowRight' ? 1 : -1));
          return true;
        }}
      />
      <DemoControls>
        <LabeledSlider label="Order" value={n} min={1} max={LAST_COUNTED} onValueChange={choose} />
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Show orders up to" options={[60, 200, 600, LAST_COUNTED].map((v) => ({ value: v, label: `Up to ${v}` }))} value={range} onValueChange={(v) => {
            setRange(v);
            if (n > v) setN(v);
          }} />
          <ActionButton onClick={() => setN(largest)}>Tallest here</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(c)} label={`${c === 1 ? 'group' : 'groups'} of order ${n}`} />
          <DemoStat value={count(abelianCount(n))} label="of them abelian" />
          <DemoStat value={count(upTo[n])} label={`of order up to ${n}`} />
        </div>
        <DemoCallout>
          <span className="block">
            {n === 1 ? 'The one group of order 1 is the identity by itself.' : c === 1 ? (f.length === 1 ? `${n} is prime, so by Lagrange every element but e generates everything. Only the cyclic group is possible.` : <>{n} = {factorText(n)}. No prime is repeated, and none is 1 more than a multiple of another, so the cyclic group is the only one.</>)
              : f.length === 1 && f[0][1] === 2 ? <>{n} is the square of a prime. There are always exactly two such groups, both abelian.</>
                : f.length === 1 && f[0][1] === 3 ? <>{n} is the cube of a prime. There are always exactly five such groups, three of them abelian.</>
                  : kind === 'squarefree' ? <>{n} = {factorText(n)}, with no prime repeated. Otto Hölder found a formula for such orders in 1895, and it gives {count(holder(n))}.</>
                    : kind === 'two' ? <>{n} = {factorText(n)}. Powers of 2 have by far the most groups for their size.</>
                      : <>{n} = {factorText(n)}. Repeated primes leave more ways to fit the parts together.</>}
          </span>
          {range === LAST_COUNTED ? `Of all the groups in this picture, ${(100 * share).toFixed(1)}% have order ${largest}.` : `The tallest bar in this picture is at order ${largest}, with ${count(GROUP_COUNTS[largest])}.`}
        </DemoCallout>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {(['two', 'rest', 'squarefree', 'alone'] as Kind[]).map((k) => <span key={k}><span aria-hidden className="mr-1.5 inline-block size-2.5 rounded-sm" style={{ background: COLOUR[k] }} />{WORDS[k]}</span>)}
        </div>
        <DemoNote>
          Counts from <a className="underline" href="https://oeis.org/A000001" target="_blank" rel="noreferrer">OEIS A000001</a> (CC BY-SA 4.0), after Besche, Eick and O’Brien, with the corrected number for order 1024. The number of groups of order 2048 is not known.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
