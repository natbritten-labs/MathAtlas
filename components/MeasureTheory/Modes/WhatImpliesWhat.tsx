'use client';

import React, { useMemo, useRef, useState } from 'react';
import { MODES, MODE_NAMES, SEQUENCES, allowed, arrows, chain, counterexample, type Mode, type Setting } from '@/lib/measure-theory/modes';
import { Board, axes, curve, inside, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, label, tick, ticks, useSimLoop, useStill } from '../shared/kit';

const PLACE: Record<Mode, [number, number]> = { uniform: [1.1, 3.4], almostUniform: [1.1, 2.1], everywhere: [1.1, 0.8], measure: [3.4, 0.8], square: [3.4, 3.4], mean: [3.4, 2.1] };
const [W, H] = [1.7, 0.52];
const SETTINGS: { value: Setting; label: string }[] = [
  { value: 'any', label: 'No conditions' },
  { value: 'finite', label: 'Finite total length' },
  { value: 'dominated', label: 'Under one integrable ceiling' },
];
/** How many members of the example are shown, and how wide a window the ones on the half-line need. */
const LAST = 32;
const WIDE = LAST + 2;
const joined = (s: Setting) => arrows(s).map(([a, b]) => [a, b] as const);

export function WhatImpliesWhat() {
  const [setting, setSetting] = useState<Setting>('any');
  const [from, setFrom] = useState<Mode>('everywhere');
  const [to, setTo] = useState<Mode>('mean');
  const path = useMemo(() => chain(setting, from, to), [setting, from, to]);
  const against = path ? null : counterexample(setting, from, to);
  const still = useStill();
  const [n, setN] = useState(4);
  const [running, setRunning] = useState(false);
  const clock = useRef(0);
  const holder = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.22) return;
    clock.current = 0;
    if (n + 1 >= LAST) setRunning(false);
    setN(Math.min(LAST, n + 1));
  }, running, holder);
  // The counterexample itself, or a sequence that obeys the arrows.
  const shown = against ?? SEQUENCES.find((s) => allowed(s, setting) && s.tends.includes(from) && s.tends.includes(to))!;
  const wide = shown.finite ? 1 : WIDE;
  const xs = useMemo(() => Array.from({ length: 1361 }, (_, i) => (wide * i) / 1360), [wide]);
  const top = 1.15 * Math.max(1, shown.sup(n));
  const example = (pen: Pen) => {
    axes(pen, ticks(0, wide, 4), ticks(0, top, 2), { yName: `${against ? 'counterexample' : 'example'}: ${shown.name}, number ${n}`, fx: tick, fy: tick });
    inside(pen, () => curve(pen, xs.map((x) => [x, shown.value(n, x)] as [number, number]), INK.set, { base: 0, fill: INK.setSoft }));
  };
  const reached = MODES.filter((m) => m !== from && chain(setting, from, m));
  const reasons = path ? path.slice(1).map((m, i) => arrows(setting).find(([a, b]) => a === path[i] && b === m)![2]) : [];
  const draw = (pen: Pen) => {
    const { ctx, x, y } = pen;
    const on = (a: Mode, b: Mode) => !!path && path.some((m, i) => m === a && path[i + 1] === b);
    for (const [a, b] of joined(setting)) {
      const [p, q] = [PLACE[a], PLACE[b]];
      // Two arrows that run opposite ways between the same boxes are set a little apart.
      const twin = joined(setting).some(([c, d]) => c === b && d === a);
      ctx.strokeStyle = ctx.fillStyle = on(a, b) ? INK.inner : INK.muted;
      ctx.lineWidth = on(a, b) ? 3 : 1.5;
      if (MODES.some((m) => m !== a && m !== b && PLACE[m][0] === p[0] && p[0] === q[0] && (PLACE[m][1] - p[1]) * (PLACE[m][1] - q[1]) < 0)) {
        // Another box stands in the way: go round it, so that the arrow does not seem to end there.
        const [side, out] = [x(p[0] + W / 2), x(p[0] + W / 2 + 0.16)];
        ctx.beginPath();
        ctx.moveTo(side, y(p[1]));
        ctx.lineTo(out, y(p[1]));
        ctx.lineTo(out, y(q[1]));
        ctx.lineTo(side + 2, y(q[1]));
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(side + 1, y(q[1]));
        ctx.lineTo(side + 10, y(q[1]) - 5);
        ctx.lineTo(side + 10, y(q[1]) + 5);
        ctx.fill();
        continue;
      }
      const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
      const size = Math.hypot(dx, dy);
      const [ox, oy] = twin ? [(-dy / size) * 0.13, (dx / size) * 0.13] : [0, 0];
      const cut = Math.min(Math.abs(W / 2 / (dx || 1e-9)), Math.abs(H / 2 / (dy || 1e-9))) + 0.03;
      const [x0, y0, x1, y1] = [x(p[0] + dx * cut + ox), y(p[1] + dy * cut + oy), x(q[0] - dx * cut + ox), y(q[1] - dy * cut + oy)];
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      const t = Math.atan2(y1 - y0, x1 - x0);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 - 11 * Math.cos(t - 0.42), y1 - 11 * Math.sin(t - 0.42));
      ctx.lineTo(x1 - 11 * Math.cos(t + 0.42), y1 - 11 * Math.sin(t + 0.42));
      ctx.fill();
    }
    for (const m of MODES) {
      const [cx, cy] = PLACE[m];
      const colour = m === from ? INK.set : m === to ? INK.inner : reached.includes(m) ? INK.mass : INK.muted;
      ctx.beginPath();
      ctx.roundRect?.(x(cx - W / 2), y(cy + H / 2), x(W) - x(0), y(0) - y(H), 9);
      ctx.fillStyle = m === from ? '#4a1626' : m === to ? '#46330a' : '#111a2e';
      ctx.fill();
      ctx.strokeStyle = colour;
      ctx.lineWidth = m === from || m === to ? 2.5 : 1.4;
      ctx.stroke();
      label(ctx, MODE_NAMES[m], x(cx), y(cy), INK.text, 'center', pen.narrow ? '12px ui-sans-serif, system-ui, sans-serif' : '14px ui-sans-serif, system-ui, sans-serif');
    }
  };
  const options = MODES.map((value) => ({ value, label: MODE_NAMES[value] }));
  const tap = (px: number, py: number) => {
    const m = MODES.find((k) => Math.abs(PLACE[k][0] - px) < W / 2 && Math.abs(PLACE[k][1] - py) < H / 2);
    if (m) setTo(m);
  };
  return (
    <DemoFrame>
      <Board view={[0, 4.5, 0.3, 3.9]} height={340} margin={{ left: 4, right: 4, top: 4, bottom: 4 }} draw={draw} onTap={tap} label="Six ways to converge, with an arrow wherever one forces another" />
      <div ref={holder}>
        <Board view={[0, wide, 0, top]} height={170} margin={{ left: 34, right: 16, top: 28, bottom: 24 }} draw={example} label={`The sequence called ${shown.name}, member ${n}`} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Conditions" value={setting} onValueChange={setSetting} options={SETTINGS} />
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Suppose it converges</p>
          <OptionGroup aria-label="Suppose it converges" value={from} onValueChange={setFrom} options={options} />
        </div>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Must it converge</p>
          <OptionGroup aria-label="Must it converge" value={to} onValueChange={setTo} options={options} />
        </div>
        <div className="flex items-end gap-3">
          <ActionButton primary onClick={() => { if (still) return setN(n >= LAST ? 1 : n + 1); if (n >= LAST) setN(1); setRunning(!running); }}>{running ? 'Pause' : still ? 'Next' : 'Run'}</ActionButton>
          <LabeledSlider className="flex-1" label="Member of the sequence shown" value={n} min={1} max={LAST} onValueChange={(v) => (setRunning(false), setN(v))} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={from === to ? 'same' : path ? 'yes' : 'no'} label="answer" />
          <DemoStat value={SEQUENCES.filter((s) => allowed(s, setting)).length} label="of the ten sequences meet the conditions" />
        </div>
        <DemoCallout>
          {from === to
            ? 'Pick two different ways to converge.'
            : path
              ? `Yes: ${path.map((m) => MODE_NAMES[m]).join(' → ')}. ${reasons.join(' ')}`
              : against
                ? `No. The sequence called “${against.name}” converges ${MODE_NAMES[from]} but not ${MODE_NAMES[to]}. ${against.note}`
                : 'No arrow leads there.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
