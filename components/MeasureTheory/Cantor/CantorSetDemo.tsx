'use client';

import React, { useMemo, useRef, useState } from 'react';
import { piecesInWindow, removedInRound, ternary } from '@/lib/measure-theory/cantor';
import { readFraction, show } from '@/lib/measure-theory/fraction';
import { Board, box, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, TextBox, clamp, count, label, useSimLoop } from '../shared/kit';
import { sci } from '@/components/QuantumMechanics/shared/kit';
import { DEEPEST, TARGETS, useDeepZoom } from './useDeepZoom';

const ROWS = 7;

export function CantorSetDemo() {
  const view = useDeepZoom();
  const [diving, setDiving] = useState(false);
  const [text, setText] = useState('1/4');
  const holder = useRef<HTMLDivElement>(null);
  const { z, from, size } = view;
  useSimLoop((dt) => {
    view.setZ(Math.min(DEEPEST, z + 0.7 * dt));
    if (z >= DEEPEST) setDiving(false);
  }, diving, holder);
  const first = Math.floor(z);
  const rows = useMemo(() => Array.from({ length: ROWS }, (_, j) => piecesInWindow(from, size, first + j, 0.0015)), [from, size, first]);
  const draw = (pen: Pen) => {
    const { ctx, x } = pen;
    rows.forEach(({ kept, gaps }, j) => {
      const [top, low] = [-j, -j - 0.72];
      // The finest row fades in as the window closes on it.
      ctx.globalAlpha = j === ROWS - 1 ? clamp(z - first, 0.15, 1) : 1;
      for (const g of gaps) if (g.round === first + j) box(pen, clamp(g.a, 0, 1), top, clamp(g.b, 0, 1), low, 'rgba(56,189,248,0.10)');
      for (const p of kept) {
        const a = x(clamp(p.a, 0, 1));
        ctx.fillStyle = INK.set;
        ctx.fillRect(a, pen.y(top), Math.max(0.8, x(clamp(p.b, 0, 1)) - a), pen.y(low) - pen.y(top));
      }
      ctx.globalAlpha = 1;
      label(ctx, `round ${first + j}`, x(0) + 4, pen.y(low) + 6, INK.dim, 'left', '10px ui-sans-serif, system-ui, sans-serif');
    });
  };
  const read = readFraction(text);
  let verdict = '';
  let complaint = read.error;
  if (read.value) {
    if (read.value.n < BigInt(0) || read.value.n > read.value.d) complaint = 'Give a number from 0 to 1.';
    else {
      const t = ternary(read.value);
      const r = removedInRound(read.value);
      if (!t || r === null) complaint = 'Its base-three digits take too long to repeat. Try a smaller denominator.';
      else {
        const digits = `0.${t.head.join('')}${t.cycle.length ? `(${t.cycle.join('')})` : ''}`;
        const short = digits.length > 40 ? `${digits.slice(0, 38)}…` : digits;
        verdict = r ? `${show(read.value)} is ${short} in base three. The first unavoidable 1 is in place ${r}, so round ${r} removes it.` : `${show(read.value)} is ${short} in base three${t.cycle.length ? ', with the digits in brackets repeating' : ''}. There is no 1, so it is never removed.`;
      }
    }
  }
  return (
    <DemoFrame>
      <div ref={holder}>
        <Board view={[0, 1, -ROWS, 0]} height={360} margin={{ left: 0, right: 0, top: 8, bottom: 8 }} draw={draw} label="Rounds of the Cantor set in a small window" onZoom={(x, _, f) => (setDiving(false), view.zoom(x, f))} onPan={(dx) => (setDiving(false), view.pan(-dx))} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary={!diving} onClick={() => (z >= DEEPEST && view.setZ(0), setDiving(!diving))}>{diving ? 'Pause' : 'Dive'}</ActionButton>
          <OptionGroup aria-label="Dive towards" value={view.free ? 'own' : view.target} onValueChange={view.aim} options={[...Object.keys(TARGETS).map((t) => ({ value: t, label: `towards ${t}` })), { value: 'own', label: 'where you are' }]} />
        </div>
        <LabeledSlider label="Depth, in factors of three" displayValue={z.toFixed(1)} value={Number(z.toFixed(2))} min={0} max={DEEPEST} step={0.01} onValueChange={(v) => (setDiving(false), view.setZ(v))} />
        <TextBox label="Is this fraction ever removed?" value={text} onChange={setText} error={complaint} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={z < 0.01 ? '1' : sci(3 ** z)} label="magnification" />
          <DemoStat value={first + ROWS - 1 <= 40 ? count(2 ** (first + ROWS - 1)) : sci(2 ** (first + ROWS - 1))} label="pieces in the whole of the last round" />
          <DemoStat value={sci((2 / 3) ** (first + ROWS - 1))} label="their total length" />
        </div>
        <DemoCallout>
          {verdict || 'Every point that is never removed can be written in base three without the digit 1.'}{' '}
          {z > 34 ? 'You are now deeper than ordinary computer numbers can go. The window is kept in exact fractions, and the picture is still the same.' : ''}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
