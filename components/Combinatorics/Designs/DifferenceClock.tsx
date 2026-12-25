'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PERFECT_CLOCKS, completeMarks, differences } from '@/lib/combinatorics/designs';
import { DemoCallout, INK, Key, Legend, Stage, Words, pressable, several } from '../shared/kit';

const SIZES: Record<number, number> = { 7: 3, 13: 4, 21: 5, 31: 6 };

/** Marks on a clock whose differences are each wanted once, and a copy of them that can be turned. */
export function DifferenceClock() {
  const [hours, setHours] = useState(13);
  const [marks, setMarks] = useState<readonly number[]>([0, 1, 4]);
  const [turn, setTurn] = useState(3);
  const [note, setNote] = useState('');
  const want = SIZES[hours];
  const counts = useMemo(() => differences(hours, marks), [hours, marks]);
  const repeated = counts.filter((v, d) => d > 0 && v > 1).length;
  const absent = counts.filter((v, d) => d > 0 && !v).length;
  const perfect = repeated === 0 && absent === 0;
  const turned = marks.map((m) => (m + turn) % hours);
  const shared = turned.filter((m) => marks.includes(m));
  const centre = useRef({ x: 0, y: 0, r: 1 });
  const hourAt = (x: number, y: number) => {
    const { x: cx, y: cy } = centre.current;
    return ((Math.round((Math.atan2(x - cx, cy - y) / (2 * Math.PI)) * hours) % hours) + hours) % hours;
  };
  const toggle = (h: number) => {
    setNote('');
    setMarks(marks.includes(h) ? marks.filter((m) => m !== h) : marks.length < 8 ? [...marks, h].sort((a, b) => a - b) : marks);
  };
  const change = (v: number) => {
    setHours(v);
    setMarks(v === 13 ? [0, 1, 4] : [0, 1]);
    setTurn(3);
    setNote('');
  };
  const finish = () => {
    const done = marks.length <= want ? completeMarks(hours, want, marks) : null;
    setNote(done ? '' : 'These marks cannot be completed. Take one away and ask again.');
    if (done) setMarks([...done].sort((a, b) => a - b));
  };
  const bars = (w: number, h: number) => {
            const n = hours - 1;
            const top = Math.max(2, ...counts);
            const [left, base] = [26, h - 30];
            const step = (w - left - 12) / n;
            const Y = (v: number) => base - (v * (base - 44)) / top;
            return (
              <>
                <Words x={10} y={16} anchor="start" size={11.5} colour={INK.dim}>times each difference occurs</Words>
                {Array.from({ length: top + 1 }, (_, v) => (
                  <g key={v}>
                    <line x1={left} x2={w - 8} y1={Y(v)} y2={Y(v)} stroke={v === 1 ? INK.good : INK.grid} strokeDasharray={v === 1 ? '6 4' : undefined} />
                    <Words x={14} y={Y(v)} size={11} colour={INK.dim}>{String(v)}</Words>
                  </g>
                ))}
                {counts.slice(1).map((v, i) => {
                  const d = i + 1;
                  const x = left + i * step;
                  return (
                    <g key={d}>
                      {v > 0 && <rect x={x + step * 0.12} y={Y(v)} width={step * 0.76} height={base - Y(v)} fill={v > 1 ? INK.warn : INK.good} />}
                      {d === turn && <rect x={x + 0.5} y={36} width={step - 1} height={base - 34} fill="none" stroke={INK.point} strokeWidth={1.5} />}
                      {(step > 15 || d % 5 === 0 || d === 1) && <Words x={x + step / 2} y={base + 13} size={10.5} colour={d === turn ? INK.point : INK.dim}>{String(d)}</Words>}
                    </g>
                  );
                })}
              </>
            );
  };
  return (
    <DemoFrame>
        <Stage<number>
          height={(w) => (w < 620 ? w + 230 : 430)}
          label={`A clock with ${hours} hours and marks at ${marks.join(', ')}. The copy is turned by ${turn} and has marks at ${turned.join(', ')}. Differences seen: ${counts.slice(1).map((v, i) => `${i + 1}: ${v}`).join(', ')}.`}
          drag={{
            start: (x, y) => {
              const { x: cx, y: cy, r } = centre.current;
              const d = Math.hypot(x - cx, y - cy);
              // Inside the ring of hours, the copy can be taken hold of and turned.
              if (d > r * 0.84 || d < 14) return null;
              return hourAt(x, y) - turn;
            },
            move: (x, y, grip) => setTurn((((hourAt(x, y) - grip) % hours) + hours) % hours),
          }}
        >
          {(full, tall) => {
            const narrow = full < 620;
            const [w, h] = narrow ? [full, full] : [full * 0.58, tall];
            const r = Math.min(w, h) / 2 - 24;
            centre.current = { x: w / 2, y: h / 2, r };
            const at = (hour: number, k: number): [number, number] => [w / 2 + r * k * Math.sin((2 * Math.PI * hour) / hours), h / 2 - r * k * Math.cos((2 * Math.PI * hour) / hours)];
            const dot = Math.min(17, (r * 2.4) / hours + 4);
            const inner = 0.66;
            return (
              <>
                <circle cx={w / 2} cy={h / 2} r={r * 0.8} fill={INK.panel} />
                <polygon points={marks.map((m) => at(m, 1).join()).join(' ')} fill={INK.mainSoft} stroke={INK.main} strokeWidth={2} strokeLinejoin="round" />
                <polygon points={turned.map((m) => at(m, inner).join()).join(' ')} fill={INK.otherSoft} stroke={INK.other} strokeWidth={2} strokeLinejoin="round" strokeDasharray="6 4" />
                {shared.map((m) => {
                  const [a, b] = [at(m, inner), at(m, 1)];
                  return <line key={m} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK.point} strokeWidth={6} />;
                })}
                {turned.map((m) => {
                  const [x, y] = at(m, inner);
                  return <circle key={m} cx={x} cy={y} r={8} fill={INK.other} stroke={INK.background} strokeWidth={2} />;
                })}
                {Array.from({ length: hours }, (_, i) => {
                  const [x, y] = at(i, 1);
                  const on = marks.includes(i);
                  return (
                    <g key={i} {...pressable(`Hour ${i}${on ? ', marked' : ''}`, () => toggle(i), { pressed: on })}>
                      <circle cx={x} cy={y} r={Math.max(dot, 17)} fill="transparent" />
                      <circle cx={x} cy={y} r={dot} fill={on ? INK.main : INK.background} stroke={on ? INK.main : INK.muted} strokeWidth={1.5} />
                      <text x={x} y={y} fontSize={hours > 21 ? 10.5 : 13} fontWeight={600} fill={on ? '#0a0a1a' : INK.text} textAnchor="middle" dominantBaseline="central" style={{ pointerEvents: 'none' }}>{i}</text>
                    </g>
                  );
                })}
                <Words x={w / 2} y={h / 2} size={12} colour={INK.other}>{turn ? `turned by ${turn}` : 'not turned'}</Words>
                <g transform={narrow ? `translate(0 ${w})` : `translate(${w} 0)`}>{bars(narrow ? full : full - w, narrow ? 230 : tall)}</g>
              </>
            );
          }}
        </Stage>
      <DemoControls>
        <Legend>
          <Key colour={INK.main}>your marks</Key>
          <Key colour={INK.other} dashed>the copy, turned</Key>
          <Key colour={INK.point}>marks they share</Key>
        </Legend>
        <OptionGroup aria-label="Hours on the clock" value={hours} onValueChange={change} options={[7, 13, 21, 31].map((v) => ({ value: v, label: `${v} hours` }))} />
        <LabeledSlider label="Turn the copy" min={0} max={hours - 1} value={turn} onValueChange={setTurn} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={finish}>Complete my marks</ActionButton>
          <ActionButton onClick={() => { setMarks([0, 1]); setNote(''); }}>Start again</ActionButton>
          <ActionButton onClick={() => { setMarks(PERFECT_CLOCKS[hours]); setNote(''); }}>Show a perfect set</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${marks.length} of ${want}`} label="marks" />
          <DemoStat value={hours - 1 - absent - repeated} label={`differences seen once, of ${hours - 1}`} tone="teal" />
          <DemoStat value={turn ? shared.length : '–'} label="marks shared with the copy" tone="amber" />
        </div>
        <DemoCallout>
          {note
            ? note
            : perfect
              ? `Perfect. Every difference from 1 to ${hours - 1} occurs exactly once, so the copy shares exactly one mark with the original however far you turn it. Read the ${hours} positions of the copy as lines: any two lines meet in one point, and you have a projective plane with ${hours} points.`
              : repeated
                ? `${several(repeated, 'difference')} ${repeated === 1 ? 'occurs' : 'occur'} more than once (rose bars). Turn the copy by one of those, and it shares more than one mark with the original.`
                : `${turn ? `The number of shared marks is the height of the bar at ${turn}: ${counts[turn]}. ` : ''}${marks.length} marks make ${marks.length * (marks.length - 1)} differences, going both ways round. With ${want} marks there would be ${want * (want - 1)}, just enough for all ${hours - 1}.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
