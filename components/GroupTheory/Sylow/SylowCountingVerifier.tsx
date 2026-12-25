'use client';

import React, { useMemo, useState } from 'react';
import { ARGUMENTS, SIMPLE_ORDERS, allowedCounts, factorise, notSimple, primePart, type Argument, type Reason } from '@/lib/group-theory/sylow';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, ToggleButton, count, listed, mark, several } from '../shared/kit';
import { Space } from '../shared/Space';
import { tiles } from '../Actions/NecklaceCounter';

const COLOUR: Record<Argument, string> = { 'prime-power': '#818cf8', one: '#2dd4bf', crowded: '#fbbf24', 'small-action': '#fb7185' };
const NAME: Record<Argument, string> = { 'prime-power': 'Power of a prime', one: 'Only one allowed', crowded: 'Not enough room', 'small-action': 'Too few to act on' };

const because = (n: number, r: Reason): React.ReactNode => {
  switch (r.kind) {
    case 'prime-power': return <>{n} is a power of {r.p}. Such a group always has a centre larger than the identity, and the centre is normal.</>;
    case 'one': return <>There can be only one Sylow {r.p}-subgroup, of order {primePart(n, r.p)}. Conjugating it can only give itself back, so it is normal.</>;
    case 'small-action': return <>If the group were simple it would have at most {r.count} Sylow {r.p}-subgroups, and it would permute them without any element but <em>e</em> doing nothing, and evenly. Then {n} would divide half of {r.count}!, and it does not.</>;
    case 'crowded': return <>With more than one Sylow subgroup for each prime there would be at least {listed(r.parts.map((x) => `${count(x.elements)} elements of order ${x.p}`))}. With the rest that makes {count(r.needed)} or more, and there is only room for {n}.</>;
  }
};

/** Cross out the orders that no simple group can have, one argument at a time. */
export function SylowCountingVerifier() {
  const [use, setUse] = useState<readonly Argument[]>(['prime-power', 'one']);
  const [most, setMost] = useState(200);
  const [n, setN] = useState(56);
  const chosen = Math.min(n, most);
  const why = useMemo(() => {
    const s = new Set(use);
    return Array.from({ length: most }, (_, i) => notSimple(i + 1, s));
  }, [use, most]);
  const f = factorise(chosen);
  const isPrime = (v: number) => v > 1 && factorise(v)[0][0] === v;
  const left = why.flatMap((r, i) => (!r && i > 0 && !isPrime(i + 1) ? [i + 1] : []));
  const reason = why[chosen - 1];
  const real = SIMPLE_ORDERS.includes(chosen);

  return (
    <DemoFrame>
      <Space
        still
        height={440}
        label={`Orders from 1 to ${most}. Not yet crossed out: ${left.join(', ') || 'none'}. Chosen: ${chosen}.`}
        draw={(ctx, { width: w, height: h }) => {
          const { columns, size } = tiles(most, w - 12, h - 12);
          const [x0, y0] = [(w - columns * size) / 2, (h - Math.ceil(most / columns) * size) / 2];
          for (let v = 1; v <= most; v++) {
            const [x, y] = [x0 + ((v - 1) % columns) * size, y0 + Math.floor((v - 1) / columns) * size];
            const r = why[v - 1];
            const plain = v === 1 || isPrime(v);
            const lit = !r && !plain;
            ctx.globalAlpha = r ? 0.42 : 1;
            ctx.fillStyle = r ? COLOUR[r.kind] : plain ? '#1e293b' : INK.home;
            ctx.beginPath();
            ctx.roundRect(x + 1, y + 1, size - 2, size - 2, Math.min(6, size / 6));
            ctx.fill();
            ctx.globalAlpha = 1;
            if (size > String(v).length * 6.2 + 3) mark(ctx, String(v), x + size / 2, y + size / 2, Math.max(10, Math.min(15, size * 0.4)), lit ? '#020617' : r ? 'rgba(248, 250, 252, 0.8)' : 'rgba(148, 163, 184, 0.75)');
            if (v === chosen) {
              ctx.strokeStyle = INK.home;
              ctx.lineWidth = 3;
              ctx.strokeRect(x, y, size, size);
              ctx.strokeStyle = '#020617';
              ctx.lineWidth = 1;
              ctx.strokeRect(x + 2, y + 2, size - 4, size - 4);
            }
          }
        }}
        onTap={(x, y, { width: w, height: h }) => {
          const { columns, size } = tiles(most, w - 12, h - 12);
          const [c, r] = [Math.floor((x - (w - columns * size) / 2) / size), Math.floor((y - (h - Math.ceil(most / columns) * size) / 2) / size)];
          const v = r * columns + c + 1;
          if (c >= 0 && c < columns && v >= 1 && v <= most) setN(v);
        }}
        onKey={(k) => {
          if (k !== 'ArrowLeft' && k !== 'ArrowRight') return false;
          setN(Math.max(1, Math.min(most, chosen + (k === 'ArrowRight' ? 1 : -1))));
          return true;
        }}
      />
      <DemoControls>
        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">Arguments to use</p>
          <div className="flex flex-wrap gap-2">
            {ARGUMENTS.map((a) => (
              <ToggleButton key={a} pressed={use.includes(a)} onPressedChange={(v) => setUse(v ? [...use, a] : use.filter((b) => b !== a))}>
                <span aria-hidden className="mr-1.5 inline-block size-2.5 rounded-sm" style={{ background: COLOUR[a] }} />{NAME[a]}
              </ToggleButton>
            ))}
          </div>
        </div>
        <OptionGroup aria-label="Orders up to" options={[100, 200, 500].map((v) => ({ value: v, label: `Up to ${v}` }))} value={most} onValueChange={setMost} />
        <LabeledSlider label="Order" value={chosen} min={1} max={most} onValueChange={setN} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={left.length} label={`orders left, of ${most}`} />
          {f.slice(0, 3).map(([p, k]) => <DemoStat key={p} value={allowedCounts(chosen, p).join(', ')} label={`Sylow subgroups of order ${p ** k} allowed`} />)}
        </div>
        <DemoCallout>
          <span className="block">
            <strong>{chosen}</strong>{f.length > 0 && !isPrime(chosen) && <> = {f.map(([p, k], i) => <React.Fragment key={p}>{i > 0 && ' × '}{p}{k > 1 && <sup>{k}</sup>}</React.Fragment>)}</>}.{' '}
            {chosen === 1 ? 'The group with one element does not count as simple.' : isPrime(chosen) ? 'Prime, so the only group of this order is cyclic, and it is simple.' : reason ? because(chosen, reason) : real ? 'No argument can cross this out, because there is a simple group of this order.' : use.length === ARGUMENTS.length ? 'There is no simple group of this order, but these four arguments are not enough to show it.' : 'Not crossed out by the arguments you are using.'}
          </span>
          {left.length === 0 ? 'Nothing is left.' : left.length <= 24 ? `Still standing: ${listed(left)}.` : `${several(left.length, 'order')} are still standing.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
