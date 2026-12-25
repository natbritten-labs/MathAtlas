'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, ToggleButton } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { Board, Caption, INK, Key, PixelSvg } from '../shared/kit';
import { holdStill } from '@/components/Functions/shared/Plot';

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
  /** A new word P was added, with one axiom for each number, following a set that no program can list. */
  secret?: boolean;
}
export const PEANO: Changes = { times: true, con: 0, doom: false, truths: false, absurd: false };
export function judge(c: Changes) {
  const consistent = !c.absurd && !(c.times && c.doom && (c.con > 0 || c.truths));
  const listed = !consistent || !((c.times && c.truths) || c.secret);
  const complete = !consistent || (!c.secret && (!c.times || c.truths));
  return { consistent, listed, arithmetic: c.times, complete };
}
/** A theory for each region of the picture, by consistent, listed, arithmetic. Two regions are empty. */
export function resident(consistent: boolean, listed: boolean, arithmetic: boolean): Changes | null {
  if (!consistent) return listed ? { ...PEANO, times: arithmetic, absurd: true } : null;
  if (arithmetic) return listed ? PEANO : { ...PEANO, truths: true };
  return { ...PEANO, times: false, secret: !listed };
}
const name = (c: Changes): string => {
  const base = c.times ? 'Peano arithmetic' : 'Arithmetic with + only';
  const extra = [c.times && c.truths && 'every true sentence', c.times && c.con > 0 && `${c.con === 1 ? 'its consistency' : `consistency, ${c.con} times over`}`, c.times && c.doom && '“Peano arithmetic is inconsistent”', c.secret && 'a secret word P', c.absurd && '0 = 1'].filter(Boolean);
  return extra.length ? `${base}, plus ${extra.join(' and ')}` : base;
};

export function IncompletenessLandscapeDemo() {
  const [c, setC] = useState<Changes>(PEANO);
  const [held, setHeld] = useState<{ x: number; y: number } | null>(null);
  const [empty, setEmpty] = useState(false);
  const spots = useRef<{ mid: { x: number; y: number }[]; r: number }>({ mid: [], r: 1 });
  const j = judge(c);
  const settle = (next: Changes) => {
    setEmpty(false);
    setC(next);
  };
  const set = (d: Partial<Changes>) => settle({ ...c, secret: false, ...d });
  const lies = (p: { x: number; y: number }) => spots.current.mid.map((m) => Math.hypot(p.x - m.x, p.y - m.y) < spots.current.r);
  const place = (e: React.PointerEvent<SVGGElement>) => {
    const b = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
    return { x: Math.max(18, Math.min(b.width - 18, e.clientX - b.left)), y: Math.max(18, Math.min(b.height - 18, e.clientY - b.top)) };
  };
  const drag = useSinglePointerDrag<{ at: { x: number; y: number } | null }, SVGGElement>({
    onStart: () => ({ at: null }),
    onMove: (e, s) => {
      s.at = place(e);
      setHeld(s.at);
    },
    onEnd: (s) => {
      setHeld(null);
      if (!s.at) return;
      const [consistent, listed, arithmetic] = lies(s.at);
      const next = resident(consistent, listed, arithmetic);
      if (next) settle(next);
      else setEmpty(true);
    },
    onCancel: () => setHeld(null),
  });
  const middle = j.consistent && j.listed && j.arithmetic;
  return (
    <DemoFrame>
      <Board>
        <Caption>Three circles, three conditions. Your theory is the disk. Drag it somewhere else to find a theory that lives there, or change its axioms below and see where it moves.</Caption>
        <PixelSvg height={(w) => Math.min(470, Math.max(350, w * 0.8))} label={`${name(c)}: ${j.consistent ? 'consistent' : 'inconsistent'}, ${j.listed ? 'axioms can be listed' : 'axioms cannot be listed'}, ${j.arithmetic ? 'enough arithmetic' : 'too little arithmetic'}; ${j.complete ? 'complete' : 'incomplete'}`}>
          {(w, h) => {
            const r = Math.min(w * 0.3, h * 0.275);
            const cx = w / 2;
            const cy = h / 2 + 8;
            const d = r * 0.62;
            const on = [j.consistent, j.listed, j.arithmetic];
            const mid = [0, 1, 2].map((i) => ({ x: cx + d * Math.sin((2 * Math.PI * i) / 3), y: cy - d * Math.cos((2 * Math.PI * i) / 3) }));
            const ink = [INK.blue, INK.pink, INK.no];
            spots.current = { mid, r };
            const over = held ? lies(held) : on;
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
            const label = [['It is consistent', cx, mid[0].y - r - 10, 'middle'], ['A program can', Math.min(w - 4, mid[1].x + r * 0.95), mid[1].y + r + 19, 'end'], ['It can add', Math.max(4, mid[2].x - r * 0.95), mid[2].y + r + 19, 'start']] as const;
            return (
              <>
                {mid.map((m, i) => <circle key={i} cx={m.x} cy={m.y} r={r} fill={ink[i]} fillOpacity={over[i] ? 0.17 : 0.05} stroke={ink[i]} strokeWidth={over[i] ? 3 : 1.5} strokeDasharray={over[i] ? undefined : '6 5'} />)}
                {label.map(([t, x, y, a], i) => <text key={i} x={x} y={y} textAnchor={a} fontSize={14} fontWeight={700} fill={ink[i]} stroke={INK.background} strokeWidth={4} paintOrder="stroke">{t}{i > 0 && <tspan x={x} dy={17}>{i === 1 ? 'list its axioms' : 'and multiply'}</tspan>}</text>)}
                <text x={cx} y={cy - r * 0.25} textAnchor="middle" fontSize={12} fill={INK.text}>always</text>
                <text x={cx} y={cy - r * 0.25 + 14} textAnchor="middle" fontSize={12} fill={INK.text}>incomplete</text>
                <g ref={holdStill} {...drag} style={{ transform: held ? `translate(${held.x}px, ${held.y}px)` : `translate(${p.x}px, ${p.y + (middle ? r * 0.17 : 0)}px)`, transition: held ? undefined : 'transform 500ms ease', touchAction: 'none' }} className="cursor-grab active:cursor-grabbing motion-reduce:!transition-none">
                  <circle r={26} fill="transparent" />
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
          <ActionButton onClick={() => settle(PEANO)}>Back to Peano arithmetic</ActionButton>
        </div>
        <DemoCallout tone={empty ? undefined : !j.consistent ? 'rose' : j.complete ? 'emerald' : undefined}>
          {empty ? <>Nothing lives there. A theory that contradicts itself proves every sentence, so the one axiom 0 = 1 would do for it. A program can list that.</> : c.secret ? <>Here is an odd one. Take addition only and a new word P. For each number, one axiom says whether P is true of it, following a set that no program can list. The theorem has nothing to say about such a theory.</> : !j.consistent ? <>{c.absurd ? 'From 0 = 1 everything follows.' : 'Now the axioms contradict each other.'} The theory settles every sentence, by proving it and its denial too. It is complete and worthless.</> : !c.times ? <>Without multiplication there is less to say, and a program can settle every sentence. Mojżesz Presburger proved that in 1929. So incompleteness needs enough arithmetic.</> : c.truths ? <>Now every sentence is settled, by decree. But no program can list these axioms, so nobody can tell whether a claimed axiom really is one. A proof can no longer be checked.</> : c.doom ? <>A strange theory. It is consistent, provided that Peano arithmetic is. Yet it proves a false sentence, the one you just added. It is still incomplete.</> : c.con ? <>The new axiom settles one open sentence. But the new theory has a consistency statement of its own, and cannot prove it. {c.con > 2 ? 'You can go on like this for ever and never leave the middle.' : 'Add that one too.'}</> : <>Peano arithmetic is consistent (it is true of the whole numbers), its axioms can be listed, and it can add and multiply. So some sentence is neither proved nor refuted by it. Can you repair that?</>}
        </DemoCallout>
        <DemoNote>Enough arithmetic means at least that of the short list of axioms known as Q. The theorem says nothing about theories outside the middle.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
