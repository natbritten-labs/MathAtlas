'use client';

import React, { useMemo, useRef, useState } from 'react';
import { StabiliserChain } from '@/lib/group-theory/chain';
import { dealt, orderOfTwo, perfectShuffle, recipe, shufflesToRestore } from '@/lib/group-theory/shuffles';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, alpha, count, ease, label, shade, several, useStill } from '../shared/kit';
import { Space } from '../shared/Space';

type Kind = 'in' | 'out';
const MOST = 120;
const start = (n: number) => Array.from({ length: n }, (_, i) => i);

/** The deck after each perfect shuffle, drawn as strands running from one deck to the next. */
export function PerfectShuffles() {
  const [n, setN] = useState(52);
  const [done, setDone] = useState<Kind[]>(() => new Array<Kind>(8).fill('out'));
  const [card, setCard] = useState(17);
  const [target, setTarget] = useState(12);
  const still = useStill();
  const shown = useRef(done.length);
  const decks = useMemo(() => {
    const out = [start(n)];
    for (const k of done) out.push(dealt(out.at(-1)!, perfectShuffle(n, k)));
    return out;
  }, [n, done]);
  const order = useMemo(() => new StabiliserChain(n, [perfectShuffle(n, 'in'), perfectShuffle(n, 'out')]).order, [n]);
  const need = { in: shufflesToRestore(n, 'in'), out: shufflesToRestore(n, 'out') };
  const now = decks.at(-1)!;
  const home = now.every((c, i) => c === i);
  const picked = Math.min(card, n - 1);
  const send = Math.min(target, n - 1);

  const add = (more: Kind[]) => {
    const kept = done.length + more.length > MOST ? [] : done;
    shown.current = kept.length;
    setDone([...kept, ...more]);
  };
  const fresh = (more: Kind[]) => {
    shown.current = 0;
    setDone(more);
  };
  const plan = recipe(send);
  const followed = done.length > 0 && done.join() === plan.join();
  const wide = Math.max(done.length, 6);

  return (
    <DemoFrame>
      <Space
        still
        height={400}
        label={`${done.length} perfect shuffles of ${n} cards. ${home ? 'The deck is in its original order.' : 'The deck is out of order.'}`}
        frame={(dt) => {
          if (shown.current >= done.length) return false;
          shown.current = still ? done.length : Math.min(done.length, shown.current + dt * Math.max(1.4, (done.length - shown.current) * 0.9));
          return true;
        }}
        draw={(ctx, { width: w, height: h }) => {
          const [x0, x1, y0, y1] = [18, w - 18, 34, h - 28];
          const X = (k: number) => x0 + ((x1 - x0) * k) / wide;
          const Y = (place: number) => y0 + ((y1 - y0) * (place + 0.5)) / n;
          const part = shown.current - Math.floor(shown.current);
          const until = X(Math.floor(shown.current) + ease(part));
          const thick = Math.max(1.1, Math.min(4, ((y1 - y0) / n) * 0.62));
          const strand = (c: number, width: number, colour: string) => {
            ctx.beginPath();
            decks.forEach((d, k) => {
              if (k > Math.ceil(shown.current)) return;
              const y = Y(d.indexOf(c));
              if (!k) return ctx.moveTo(X(0), y);
              const before = Y(decks[k - 1].indexOf(c));
              const m = (X(k - 1) + X(k)) / 2;
              ctx.bezierCurveTo(m, before, m, y, X(k), y);
            });
            ctx.strokeStyle = colour;
            ctx.lineWidth = width;
            ctx.stroke();
          };
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, until + 1, h);
          ctx.clip();
          for (let c = 0; c < n; c++) if (c !== picked) strand(c, thick, alpha(tint(c, n), 0.62));
          strand(picked, thick + 5, INK.background);
          strand(picked, thick + 1.5, INK.home);
          ctx.restore();
          decks.forEach((d, k) => {
            if (k > shown.current + 1e-6) return;
            const cw = Math.min(9, ((x1 - x0) / wide) * 0.5);
            d.forEach((c, i) => {
              ctx.fillStyle = c === picked ? INK.home : tint(c, n);
              ctx.fillRect(X(k) - cw / 2, Y(i) - Math.max(0.8, ((y1 - y0) / n) * 0.42), cw, Math.max(1.6, ((y1 - y0) / n) * 0.84));
            });
            const every = Math.ceil(24 / ((x1 - x0) / wide));
            if (k % every === 0 && k > 0) label(ctx, String(k), X(k), h - 13, INK.dim, 'center', '12px ui-sans-serif, system-ui, sans-serif');
            if (k > 0 && (x1 - x0) / wide > 30) label(ctx, done[k - 1], (X(k) + X(k - 1)) / 2, 17, done[k - 1] === 'in' ? INK.b : INK.a, 'center', '600 12px ui-sans-serif, system-ui, sans-serif');
          });
        }}
        onTap={(x, y, { width: w, height: h }) => {
          const place = Math.max(0, Math.min(n - 1, Math.floor(((y - 34) / (h - 62)) * n)));
          const k = Math.max(0, Math.min(done.length, Math.round(((x - 18) / (w - 36)) * wide)));
          setCard(decks[k][place]);
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => add(['out'])}>Out-shuffle</ActionButton>
          <ActionButton onClick={() => add(['in'])}>In-shuffle</ActionButton>
          <ActionButton primary onClick={() => fresh(new Array<Kind>(need.out).fill('out'))}>Out-shuffle until home</ActionButton>
          <ActionButton primary onClick={() => fresh(new Array<Kind>(need.in).fill('in'))}>In-shuffle until home</ActionButton>
          <ActionButton onClick={() => fresh([])} disabled={!done.length}>New deck</ActionButton>
        </div>
        <LabeledSlider label="Cards in the deck" value={n} min={4} max={104} step={2} onValueChange={(v) => {
          setN(v);
          shown.current = 0;
          setDone(new Array<Kind>(shufflesToRestore(v, 'out')).fill('out'));
        }} />
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-52 flex-1">
            <LabeledSlider label="Send the top card down this many places" value={send} min={1} max={n - 1} onValueChange={setTarget} />
          </div>
          <ActionButton onClick={() => {
            setCard(0);
            fresh(plan);
          }}>Do it</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={several(need.out, 'shuffle')} label="out-shuffles to bring the deck home" />
          <DemoStat value={several(need.in, 'shuffle')} label="in-shuffles to bring the deck home" />
        </div>
        <DemoCallout>
          {followed ? (
            <>
              In binary, {send} is {send.toString(2)}. Read a 1 as an in-shuffle and a 0 as an out-shuffle, and the top card has gone down {several(send, 'place')}.
            </>
          ) : done.length && home ? (
            <>After {several(done.length, 'perfect shuffle')} all {n} cards are back in order. Nothing about it was random.</>
          ) : (
            <>
              An out-shuffle keeps the top card on top and an in-shuffle makes it second. The count for out-shuffles is the first power of 2 that leaves remainder 1 on division by {n - 1}, which is 2<sup>{orderOfTwo(n - 1)}</sup>.
            </>
          )}
          <span className="mt-1 block">
            Mixing the two kinds freely, a deck of {n} can reach exactly <strong className="break-words">{count(order)}</strong> orders.
            {n === 24 && <> That is 2<sup>11</sup> times 95,040, the size of a sporadic simple group called M<sub>12</sub>. No other deck does this.</>}
            {n > 4 && (n & (n - 1)) === 0 && <> That is very few, and only decks whose size is a power of two are so limited.</>}
          </span>
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
const tint = (c: number, n: number) => shade(Math.floor((c / n) * 36), 48);
