'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { factorB, isPrimeB, parseBig, showBig } from '@/lib/number-theory/big';
import { rhoMeeting, rhoPath, rhoRun } from '@/lib/number-theory/factoring';
import { Board, Caption, Key, PixelSvg, Reading, Readings, Stage, TextField, count, dot, text, useLoop, useStill } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const PRESETS = [{ value: '8051', label: '8051' }, { value: '603089', label: '603,089' }, { value: '4294967297', label: '2^32 + 1' }, { value: '1000036000099', label: '13 digits' }, { value: '1000000016000000063', label: '19 digits' }];
const CHOICES = Array.from({ length: 32 }, (_, i) => i + 1);
const ONE = BigInt(1);
/** The walk is given up after this many steps. */
const STEPS = 60_000;

/** The walk x → x² + c, seen on the hidden prime's own clock, where it draws the letter ρ. */
export function PollardsRho() {
  const box = useRef<HTMLDivElement>(null);
  const still = useStill();
  const [typed, setTyped] = useState('603089');
  const [n, setN] = useState(BigInt(603089));
  const [c, setC] = useState(1);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(true);
  const check = (text: string) => {
    const r = parseBig(text, 19);
    if ('error' in r) return { why: r.error };
    if (r.value < BigInt(15) || !(r.value & ONE)) return { why: 'use an odd number of at least 15' };
    if (isPrimeB(r.value)) return { why: 'that is prime, so there is nothing to find' };
    if (factorB(r.value).left !== ONE) return { why: 'that one is too hard for this page' };
    return { value: r.value };
  };
  const [why, setWhy] = useState<string | null>(null);
  const type = (s: string) => { setTyped(s); const r = check(s); setWhy(r.why ?? null); if (r.value) { setN(r.value); setC(1); setT(0); setRunning(true); } };
  const run = useMemo(() => rhoRun(n, c, 2, STEPS), [n, c]);
  const primes = useMemo(() => factorB(n).factors.map((f) => Number(f.p)), [n]);
  // Draw the clock on which the dots meet first. It is usually the smallest prime, but luck may favour another.
  const p = primes.find((q) => run.factor !== null && run.factor % BigInt(q) === BigInt(0)) ?? primes[0];
  const path = useMemo(() => rhoPath(p, c), [p, c]);
  const total = run.steps.length;
  // The bars fill in one after another, a few milliseconds at a time, because long numbers take thousands of steps each.
  const [tries, setTries] = useState<number[]>([]);
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const done: number[] = [];
    const work = () => {
      const until = performance.now() + 8;
      do done.push(primes.reduce((most, q) => rhoMeeting(q, done.length + 1, most), STEPS)); while (done.length < CHOICES.length && performance.now() < until);
      setTries([...done]);
      if (done.length < CHOICES.length) id = setTimeout(work, 0);
    };
    id = setTimeout(work, 0);
    return () => clearTimeout(id);
  }, [primes]);
  const now = still && running ? total : Math.min(total, Math.floor(t));
  useLoop(box, running && !still && t < total, (dt) => setT((v) => Math.min(total, v + dt * Math.max(3, total / 7))));
  const { tail, loop } = path;
  // Where step k of the walk lies: the stem first, then round and round the loop.
  const place = (k: number) => (k < tail ? k : tail + ((k - tail) % loop));
  const step = now ? run.steps[now - 1] : null;
  const root = Math.sqrt(primes[0]);
  return (
    <DemoFrame>
      <Board boardRef={box}>
        <Caption>The walk 2 → 2² + {c} → …, reduced by the hidden prime {count(p)}</Caption>
        <Stage
          height="clamp(300px, 54vw, 440px)"
          label={`A path with a stem of ${tail} steps and a loop of ${loop}.`}
          deps={[path, now]}
          draw={(ctx, w, h) => {
            // One unit per step: the loop is a circle and the stem hangs from its first point.
            const pad = 26;
            // Beside a very long stem the loop would vanish, so it is never drawn smaller than SMALL.
            const SMALL = 44;
            const radius = (u: number) => Math.max(SMALL, (loop * u) / (2 * Math.PI));
            const height = (u: number) => radius(u) + Math.max(radius(u), tail * u);
            let u = 1e6;
            while (u > 1e-4 && (height(u) > h - 2 * pad || 2 * radius(u) > w - 2 * pad - 30)) u *= 0.97;
            const R = radius(u);
            const stretched = R > (loop * u) / (2 * Math.PI) + 0.5;
            const [cx, cy] = [w / 2 + 10, (h - height(u)) / 2 + R];
            const spot = (k: number): [number, number] => {
              if (k < tail) return [cx - R, cy + (tail - k) * u];
              const a = Math.PI + ((k - tail) / loop) * 2 * Math.PI;
              return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
            };
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = alpha(INK.other, 0.65);
            ctx.beginPath();
            ctx.moveTo(...spot(0));
            ctx.lineTo(cx - R, cy);
            ctx.arc(cx, cy, R, Math.PI, 3 * Math.PI);
            ctx.stroke();
            const reached = Math.min(tail + loop, 2 * now);
            if (u >= 5) path.points.forEach((v, k) => {
              const [x, y] = spot(k);
              dot(ctx, x, y, Math.min(6, u * 0.32), k <= reached ? INK.other : INK.background, INK.other);
              if (u >= 24) text(ctx, String(v), x + (k < tail ? -12 : (x - cx) / R * 20), y + (k < tail ? 0 : (y - cy) / R * 14), { size: 11, colour: INK.dim, align: k < tail ? 'right' : 'center' });
            });
            const [slow, fast] = [spot(place(now)), spot(place(2 * now))];
            dot(ctx, ...slow, 11, INK.prime, INK.background);
            dot(ctx, ...fast, 7, INK.white, INK.background);
            if (stretched) {
              ['stem ' + count(tail), 'loop ' + count(loop), '(loop drawn larger', 'than its share)'].forEach((s, i) => text(ctx, s, cx + R + 16, cy - 27 + 18 * i, { size: 13, align: 'left', colour: i === 1 ? INK.other : INK.dim }));
            } else if (R > 60) {
              text(ctx, `stem ${count(tail)}`, cx, cy - 11, { size: 14, colour: INK.dim });
              text(ctx, `loop ${count(loop)}`, cx, cy + 11, { size: 14, colour: INK.other });
            }
          }}
        />
        <Key items={[[INK.prime, 'large dot: one step at a time'], [INK.white, 'small dot: two steps at a time']]} />
        <Readings>
          <Reading name="Step">{count(now)}</Reading>
          <Reading name="Slow, mod n">{step ? showBig(step.slow) : '2'}</Reading>
          <Reading name="Fast, mod n">{step ? showBig(step.fast) : '2'}</Reading>
          <Reading name="Common factor of the gap and n" colour={step && step.g !== ONE ? INK.good : INK.text}>{step ? showBig(step.g) : '—'}</Reading>
        </Readings>
        <Caption>Steps needed for each choice of c. The dashed line is √{count(primes[0])} ≈ {count(Math.round(root))}. Touch a bar.</Caption>
        <PixelSvg height={92} label="Steps to a meeting for c from 1 to 32" onPointer={(q) => { if (q?.down) { const i = Math.floor((q.x / (box.current?.querySelector('svg')?.clientWidth || 600)) * CHOICES.length); if (CHOICES[i]) { setC(CHOICES[i]); setT(0); setRunning(true); } } }}>
          {(w, h) => { const most = Math.max(...tries, root); return (
            <>
              {tries.map((v, i) => <rect key={i} x={(i * w) / 32 + 1} width={w / 32 - 2} y={h - (v / most) * (h - 6)} height={(v / most) * (h - 6)} fill={CHOICES[i] === c ? INK.prime : alpha(INK.other, 0.5)} rx={1.5} />)}
              <line x1={0} x2={w} y1={h - (root / most) * (h - 6)} y2={h - (root / most) * (h - 6)} stroke={INK.white} strokeDasharray="5 4" />
            </>
          ); }}
        </PixelSvg>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Numbers to factor" value={typed} options={PRESETS} onValueChange={type} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Or type an odd number, up to 19 digits" value={typed} onChange={type} error={why} />
          <LabeledSlider label="The added number c" value={c} min={1} max={32} onValueChange={(v) => { setC(v); setT(0); setRunning(true); }} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { if (now >= total) { setT(0); setRunning(!still); } else setRunning((r) => !r); }}>{now >= total ? 'Start again' : running ? 'Pause' : 'Go'}</ActionButton>
          <ActionButton onClick={() => { setRunning(false); setT(Math.min(total, now + 1)); }} disabled={now >= total}>One step</ActionButton>
        </div>
        <DemoCallout tone={now >= total && run.factor ? 'emerald' : now >= total ? 'rose' : undefined}>
          {now < total
            ? `The dots never see ${count(p)}. They are kept as remainders on division by ${showBig(n)}. When they coincide on the hidden clock, their gap is a multiple of ${count(p)}, and one greatest common divisor gives it away.`
            : run.factor
              ? `They met after ${count(total)} steps, and ${showBig(n)} = ${showBig(run.factor)} × ${showBig(n / run.factor)}. Trying primes one by one up to ${count(primes[0])} would have taken about ${count(Math.max(1, Math.round(primes[0] / Math.max(1, Math.log(primes[0])))))} divisions.`
              : run.capped ? `No meeting within ${count(total)} steps. Try another c.` : `All its prime factors closed their loops at the same step, so the gap is a multiple of all of ${showBig(n)} and nothing is learned. Choose another c.`}
        </DemoCallout>
        <DemoNote>Remainders repeat after roughly √p steps, for the same reason that 23 people often share a birthday. John Pollard published the method in 1975. 2<sup>32</sup> + 1 is the number Fermat believed prime and Euler split in 1732.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
