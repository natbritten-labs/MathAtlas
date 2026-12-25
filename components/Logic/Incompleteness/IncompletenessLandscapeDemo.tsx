'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, ToggleButton } from '@/components/shared/DemoControls';
import { Board, Caption, INK, Key, PixelSvg } from '../shared/kit';

export interface Changes {
  /** Multiplication is part of the language. */
  times: boolean;
  /** How often “this theory is consistent” was added. */
  con: number;
  /** “Peano arithmetic is inconsistent” was added. */
  doom: boolean;
  /** Every true sentence was added at once. */
  truths: boolean;
  /** 0 = 1 was added. */
  absurd: boolean;
}
export const PEANO: Changes = { times: true, con: 0, doom: false, truths: false, absurd: false };
export function judge(c: Changes) {
  const consistent = !c.absurd && !(c.times && c.doom && (c.con > 0 || c.truths));
  const listed = !consistent || !(c.times && c.truths);
  const complete = !consistent || !c.times || c.truths;
  return { consistent, listed, arithmetic: c.times, complete };
}
const name = (c: Changes): string => {
  const base = c.times ? 'Peano arithmetic' : 'Arithmetic with + only';
  const extra = [c.times && c.truths && 'every true sentence', c.times && c.con > 0 && `${c.con === 1 ? 'its consistency' : `consistency, ${c.con} times over`}`, c.times && c.doom && '“Peano arithmetic is inconsistent”', c.absurd && '0 = 1'].filter(Boolean);
  return extra.length ? `${base} with ${extra.join(' and ')}` : base;
};

export function IncompletenessLandscapeDemo() {
  const [c, setC] = useState<Changes>(PEANO);
  const j = judge(c);
  const set = (d: Partial<Changes>) => setC({ ...c, ...d });
  const middle = j.consistent && j.listed && j.arithmetic;
  return (
    <DemoFrame>
      <Board>
        <Caption>Three circles, three conditions. Your theory is the disk. Change its axioms and see where it moves.</Caption>
        <PixelSvg height={(w) => Math.min(470, Math.max(350, w * 0.8))} label={`${name(c)}: ${j.consistent ? 'consistent' : 'inconsistent'}, ${j.listed ? 'axioms can be listed' : 'axioms cannot be listed'}, ${j.arithmetic ? 'enough arithmetic' : 'too little arithmetic'}; ${j.complete ? 'complete' : 'incomplete'}`}>
          {(w, h) => {
            const r = Math.min(w * 0.3, h * 0.3);
            const cx = w / 2;
            const cy = h / 2 + r * 0.02;
            const d = r * 0.62;
            const on = [j.consistent, j.listed, j.arithmetic];
            const mid = [0, 1, 2].map((i) => ({ x: cx + d * Math.sin((2 * Math.PI * i) / 3), y: cy - d * Math.cos((2 * Math.PI * i) / 3) }));
            const ink = [INK.blue, INK.pink, INK.no];
            const inside = mid.filter((_, i) => on[i]);
            const outside = mid.filter((_, i) => !on[i]);
            // Towards the circles it lies in, away from the others.
            let p = { x: inside.reduce((s, m) => s + m.x, 0) / (inside.length || 1), y: inside.reduce((s, m) => s + m.y, 0) / (inside.length || 1) };
            if (outside.length && inside.length) {
              const q = { x: outside.reduce((s, m) => s + m.x, 0) / outside.length, y: outside.reduce((s, m) => s + m.y, 0) / outside.length };
              const l = Math.hypot(p.x - q.x, p.y - q.y) || 1;
              p = { x: p.x + ((p.x - q.x) / l) * r * 0.33, y: p.y + ((p.y - q.y) / l) * r * 0.33 };
            }
            if (middle) p = { x: p.x, y: p.y + r * 0.12 * (1 - 0.75 ** c.con) };
            const label = [['It is consistent', cx, mid[0].y - r - 10, 'middle'], ['A program can', Math.min(w - 4, mid[1].x + r * 0.95), mid[1].y + r + 4, 'end'], ['It can add', Math.max(4, mid[2].x - r * 0.95), mid[2].y + r + 4, 'start']] as const;
            return (
              <>
                {mid.map((m, i) => <circle key={i} cx={m.x} cy={m.y} r={r} fill={ink[i]} fillOpacity={on[i] ? 0.17 : 0.05} stroke={ink[i]} strokeWidth={on[i] ? 3 : 1.5} strokeDasharray={on[i] ? undefined : '6 5'} />)}
                {label.map(([t, x, y, a], i) => <text key={i} x={x} y={y} textAnchor={a} fontSize={14} fontWeight={700} fill={ink[i]}>{t}{i > 0 && <tspan x={x} dy={17}>{i === 1 ? 'list its axioms' : 'and multiply'}</tspan>}</text>)}
                <text x={cx} y={cy - r * 0.16} textAnchor="middle" fontSize={12} fill={INK.text}>always</text>
                <text x={cx} y={cy - r * 0.16 + 14} textAnchor="middle" fontSize={12} fill={INK.text}>incomplete</text>
                <g style={{ transform: `translate(${p.x}px, ${p.y + (middle ? r * 0.17 : 0)}px)`, transition: 'transform 500ms ease' }} className="motion-reduce:!transition-none">
                  <circle r={17} fill={j.complete ? INK.good : INK.background} stroke={j.complete ? INK.good : INK.picked} strokeWidth={4} />
                  {j.complete ? <path d="M-7,0l5,6l9,-11" stroke={INK.background} strokeWidth={4} fill="none" /> : <text y={6} textAnchor="middle" fontSize={17} fontWeight={700} fill={INK.picked}>?</text>}
                </g>
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.good, '✓ settles every sentence of its language'], [INK.picked, '? leaves some sentence open']]} />
        <p className="text-center font-semibold">{name(c)}</p>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!c.times || c.con >= 9} onClick={() => set({ con: c.con + 1 })}>Add “this theory is consistent”</ActionButton>
          <ToggleButton pressed={c.truths} onPressedChange={() => set({ truths: !c.truths })}>Add every true sentence</ToggleButton>
          <ToggleButton pressed={!c.times} onPressedChange={() => set({ times: !c.times })}>Forget multiplication</ToggleButton>
          <ToggleButton pressed={c.doom} disabled={!c.times} onPressedChange={() => set({ doom: !c.doom })}>Add “Peano arithmetic is inconsistent”</ToggleButton>
          <ToggleButton pressed={c.absurd} onPressedChange={() => set({ absurd: !c.absurd })}>Add 0 = 1</ToggleButton>
          <ActionButton onClick={() => setC(PEANO)}>Back to Peano arithmetic</ActionButton>
        </div>
        <DemoCallout tone={!j.consistent ? 'rose' : j.complete ? 'emerald' : undefined}>
          {!j.consistent ? <>{c.absurd ? 'From 0 = 1 everything follows.' : 'Now the axioms contradict each other.'} The theory settles every sentence, by proving it and its denial too. It is complete and worthless.</> : !c.times ? <>Without multiplication there is less to say, and a program can settle every sentence. Mojżesz Presburger proved that in 1929. So incompleteness needs enough arithmetic.</> : c.truths ? <>Now every sentence is settled, by decree. But no program can list these axioms, so nobody can tell whether a claimed axiom really is one. A proof can no longer be checked.</> : c.doom ? <>A strange theory. It is consistent, provided that Peano arithmetic is. Yet it proves a false sentence, the one you just added. It is still incomplete.</> : c.con ? <>The new axiom settles one open sentence. But the new theory has a consistency statement of its own, and cannot prove it. {c.con > 2 ? 'You can go on like this for ever and never leave the middle.' : 'Add that one too.'}</> : <>Peano arithmetic is consistent (it is true of the whole numbers), its axioms can be listed, and it can add and multiply. So some sentence is neither proved nor refuted by it. Can you repair that?</>}
        </DemoCallout>
        <DemoNote>Enough arithmetic means at least that of the short list of axioms known as Q. The theorem says nothing about theories outside the middle.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
