'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { LOOP, MAX_EXPLICIT_STATES, explicitBracket, jones, kauffmanBracket } from '@/lib/knots/bracket';
import { type Diagram, writhe } from '@/lib/knots/diagram';
import { tangledUnknot } from '@/lib/knots/examples';
import { drawDiagram, pathData } from '@/lib/knots/layout';
import { type Laurent, ZERO, add, equals, format, mono, mul, pow } from '@/lib/knots/poly';
import { seifert, seifertPicture, type Vec2 } from '@/lib/knots/seifert';
import { diagramOf, findKnot } from '@/lib/knots/table';
import { Knot } from '../shared/Knot';
import { formatJones, minus } from '../shared/format';
import { COLOURS, INK } from '../shared/palette';

/**
 * Kauffman's state sum, one state at a time. Each crossing is smoothed one of two ways (A or B); a
 * state leaves some loops, and contributes A^(a − b)·d^(loops − 1) with d = −A² − A⁻². The running sum
 * reaches the bracket ⟨D⟩ after all 2ⁿ states. Listing states is capped at 12 crossings (4,096
 * states); the module computes the bracket of bigger diagrams by contracting crossings one at a time.
 */

const OPTIONS = ['3_1', '4_1', '5_1', '5_2', '6_1', '6_3', '7_4', 'unknot'] as const;
type Option = (typeof OPTIONS)[number];

function diagramFor(o: Option): Diagram {
  return o === 'unknot' ? tangledUnknot(3, 7) : diagramOf(findKnot(o)!);
}

const fmtA = (p: Laurent) => format(p, 'A');

export function StateSum() {
  const [option, setOption] = useState<Option>('3_1');
  const d = useMemo(() => diagramFor(option), [option]);
  const n = d.x.length;
  const tooBig = n > MAX_EXPLICIT_STATES;
  const drawing = useMemo(() => drawDiagram(d), [d]);
  const pic = useMemo(() => seifertPicture(d, seifert(d), drawing), [d, drawing]);
  const listed = useMemo(() => (tooBig ? null : explicitBracket(d)), [d, tooBig]);
  const total = listed ? listed.states.length : 0;
  const prefix = useMemo(() => {
    if (!listed) return [];
    const out: Laurent[] = [];
    let acc = ZERO;
    for (const s of listed.states) {
      acc = add(acc, mul(mono(s.aMinusB), pow(LOOP, s.loops - 1)));
      out.push(acc);
    }
    return out;
  }, [listed]);
  const [k, setK] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [touched, setTouched] = useState(false);
  const idx = Math.min(k, Math.max(total - 1, 0));
  useEffect(() => {
    if (!playing || !total) return;
    const ms = Math.max(30, Math.min(700, 16000 / total));
    const t = setInterval(() => setK((v) => Math.min(v + 1, total - 1)), ms);
    return () => clearInterval(t);
  }, [playing, total]);
  useEffect(() => {
    if (playing && idx >= total - 1) setPlaying(false);
  }, [playing, idx, total]);

  const state = listed?.states[idx];
  const fast = useMemo(() => kauffmanBracket(d), [d]);
  const V = useMemo(() => jones(d), [d]);
  const w = writhe(d);

  // Loops of the current state, to colour them.
  const loopOf = useMemo(() => {
    const parent = new Map<number, number>();
    const find = (e: number): number => {
      while (parent.get(e) !== e) e = parent.get(e)!;
      return e;
    };
    for (const e of new Set(d.x.flat())) parent.set(e, e);
    const union = (a: number, b: number) => parent.set(find(a), find(b));
    d.x.forEach(([a, b, c, e], i) => {
      if (state?.choice[i] === 'B') {
        union(a, e);
        union(b, c);
      } else {
        union(a, b);
        union(c, e);
      }
    });
    const ids = new Map<number, number>();
    const out = new Map<number, number>();
    for (const e of parent.keys()) {
      const r = find(e);
      if (!ids.has(r)) ids.set(r, ids.size);
      out.set(e, ids.get(r)!);
    }
    return out;
  }, [d, state]);

  const flip = (i: number) => {
    if (!listed) return;
    setPlaying(false);
    setTouched(true);
    setK(idx ^ (1 << i));
  };

  const VIEW = 300, PAD = 22, scale = (VIEW - 2 * PAD) / 2;
  const toScreen = (p: Vec2): Vec2 => [VIEW / 2 + p[0] * scale, VIEW / 2 - p[1] * scale];
  const arc = (a: Vec2, b: Vec2, X: Vec2) => {
    const ctrl: Vec2 = [(a[0] + b[0]) / 4 + X[0] / 2, (a[1] + b[1]) / 4 + X[1] / 2];
    const pts: Vec2[] = Array.from({ length: 9 }, (_, j) => {
      const t = j / 8;
      return [(1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * ctrl[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * ctrl[1] + t * t * b[1]];
    });
    return pathData(pts.map(toScreen));
  };

  return (
    <DemoFrame>
      <div className="grid gap-0 lg:grid-cols-[1fr_17rem]">
        <div className="p-2">
          <svg viewBox={`0 0 ${VIEW} ${VIEW}`} role="img" aria-label={`State ${idx + 1} of ${total}: ${state?.choice.join('') ?? ''}, ${state?.loops ?? 0} loops`} className="mx-auto block w-full" style={{ height: 340, background: INK.background }}>
            {[...pic.runs].map(([e, pts]) => (
              <path key={`r${e}`} d={pathData(pts.map(toScreen))} fill="none" stroke={COLOURS[(loopOf.get(e) ?? 0) % COLOURS.length]} strokeWidth={3.2} strokeLinecap="round" />
            ))}
            {d.x.map((q, i) => {
              const E = pic.ends[i];
              const X = pic.centres[i];
              const B = state?.choice[i] === 'B';
              const pairs: [number, number][] = B ? [[0, 3], [1, 2]] : [[0, 1], [2, 3]];
              const [cx, cy] = toScreen(X);
              return (
                <g key={`x${i}`}>
                  {pairs.map(([p1, p2]) => (
                    <path key={p1} d={arc(E[p1], E[p2], X)} fill="none" stroke={COLOURS[(loopOf.get(q[p1]) ?? 0) % COLOURS.length]} strokeWidth={3.2} strokeLinecap="round" />
                  ))}
                  <text x={cx} y={cy + 4} textAnchor="middle" fontSize="12" fontWeight={700} fill={B ? INK.negative : INK.positive} pointerEvents="none">
                    {B ? 'B' : 'A'}
                  </text>
                  <circle cx={cx} cy={cy} r={13} fill="transparent" className="cursor-pointer" role="button" aria-label={`Crossing ${i + 1}: smoothed ${B ? 'B' : 'A'}; click to switch`} onClick={() => flip(i)} />
                </g>
              );
            })}
          </svg>
        </div>
        <div className="grid grid-cols-2 content-start gap-3 p-4 lg:grid-cols-1">
          <DemoStat value={listed ? `${idx + 1} of ${total}` : '–'} label={`State (2^${n} in all)`} />
          <DemoStat value={state ? state.loops : '–'} label="Loops in this state" tone="rose" />
          <DemoStat value={state ? fmtA(mul(mono(state.aMinusB), pow(LOOP, state.loops - 1))) : '–'} label="This state adds A^(a−b) d^(loops−1)" tone="amber" />
          <div>
            <div className="break-words font-mono text-sm font-bold tabular-nums text-cyan-300">{listed ? fmtA(prefix[idx]) : '–'}</div>
            <div className="text-[10px] leading-tight text-muted-foreground">Running sum over states 1 to {idx + 1}</div>
          </div>
        </div>
      </div>
      <div className="grid gap-3 px-4 pb-3 sm:grid-cols-2">
        <div>
          <div className="break-words font-mono text-sm tabular-nums">⟨D⟩ = {fmtA(fast)}</div>
          <div className="text-[10px] text-muted-foreground">The bracket, by fast contraction{listed && equals(prefix[total - 1], fast) ? ': the same as the full state sum' : ''}</div>
        </div>
        <div>
          <div className="break-words font-mono text-sm tabular-nums">V(t) = {formatJones(V)}</div>
          <div className="text-[10px] text-muted-foreground">
            (−A³)<sup>−w</sup>·⟨D⟩ with writhe w = {minus(w)} and A = t<sup>−1/4</sup>
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Knot"
            options={OPTIONS.map((o) => ({ value: o, label: o === 'unknot' ? 'Tangled unknot' : <Knot name={o} /> }))}
            value={option}
            onValueChange={(o) => {
              setOption(o);
              setK(0);
              setPlaying(false);
              setTouched(false);
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={playing} onPressedChange={(p) => { if (p && idx >= total - 1) setK(0); setPlaying(p); setTouched(true); }}>
            {playing ? 'Pause' : 'Play through the states'}
          </ToggleButton>
          <ActionButton onClick={() => { setPlaying(false); setTouched(true); setK((v) => Math.min(v + 1, total - 1)); }}>Next state</ActionButton>
          <ActionButton onClick={() => { setPlaying(false); setK(total - 1); setTouched(true); }}>Jump to the end</ActionButton>
        </div>
        {total > 1 && (
          <LabeledSlider label="State" value={idx} min={0} max={total - 1} step={1} displayValue={idx + 1} onValueChange={(v) => { setPlaying(false); setTouched(true); setK(v); }} />
        )}
        <DemoCallout>
          {!state ? (
            <>This diagram has more than {MAX_EXPLICIT_STATES} crossings, too many states to list.</>
          ) : !touched ? (
            <>
              Every crossing can be split apart in two ways, A or B, and a choice at every crossing is a <strong>state</strong>. This diagram has {n} crossings, so{' '}
              {total} states. Each state leaves some loops (coloured) and adds A<sup>a−b</sup>d<sup>loops−1</sup> to the sum, where a and b count the A and B
              splits and d = −A² − A<sup>−2</sup>. Press play, or click a crossing to switch it.
            </>
          ) : idx < total - 1 ? (
            <>
              State {idx + 1}: {state.choice.filter((c) => c === 'A').length} A and {state.choice.filter((c) => c === 'B').length} B splits leave {state.loops}{' '}
              {state.loops === 1 ? 'loop' : 'loops'}. Many terms cancel as the sum goes on, so the running total jumps about before it settles.
            </>
          ) : (
            <>
              All {total} states added: the running sum is the Kauffman bracket, and it matches the fast method that never lists the states. Multiplying by
              (−A³)<sup>−w</sup> undoes the effect of kinks, and A = t<sup>−1/4</sup> turns it into the Jones polynomial.{' '}
              {option === 'unknot' ? 'For this tangled unknot every term conspires to give V(t) = 1.' : <>For <Knot name={option} /> that is V(t) = {formatJones(V)}.</>}
            </>
          )}
        </DemoCallout>
        <p className="text-xs text-muted-foreground">
          States are listed only up to {MAX_EXPLICIT_STATES} crossings ({(2 ** MAX_EXPLICIT_STATES).toLocaleString('en-GB')} states). Bigger diagrams, like the views of
          the 3D knot below, use the fast method, which absorbs one crossing at a time.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}
