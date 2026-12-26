'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { useWheelZoom } from '@/hooks/useWheelZoom';
import { textQ } from '@/lib/real-analysis/rational';
import { decimals, DEEPEST, digitsAt, halfWidth, readPlace, sharedDigits, shifted, simplest, starPlace, STARS, within, type Place, type Star } from '@/lib/number-systems/line';
import { arrowKey, Callout, clamp, fade, glow, INK, Key, label, LabeledSlider, Legend, line, PlayButtons, SMALL, Stage, tags, TextField, useSimLoop } from '../shared/kit';

const TONE: Record<Star['kind'], string> = { fraction: INK.good, algebraic: INK.two, transcendental: INK.out, unknown: INK.exact };
const KIND: Record<Star['kind'], string> = { fraction: 'fractions', algebraic: 'algebraic, not a fraction', transcendental: 'transcendental', unknown: 'the number you typed' };
const sup = (n: number) => <>10<sup>{String(n).replace('-', '−')}</sup></>;
export function ZoomDemo() {
  const [goal, setGoal] = useState('root2');
  const [typed, setTyped] = useState('sqrt(2)+sqrt(3)');
  const [depth, setDepth] = useState(1.2);
  const [away, setAway] = useState<Place>(BigInt(0));
  const [diving, setDiving] = useState(false);
  const box = useRef<HTMLCanvasElement>(null);
  const live = useRef(1.2);
  const own = useMemo(() => (goal === 'own' ? readPlace(typed.trim()) : null), [goal, typed]);
  const last = useRef<Place>(starPlace(STARS[0]));
  const star = STARS.find((s) => s.id === goal);
  const aim: Place = star ? starPlace(star) : typeof own === 'bigint' ? own : last.current;
  last.current = aim;
  const centre = aim + away;
  const half = halfWidth(depth);
  const reach = (d: number) => clamp(d, 0, DEEPEST);
  const go = (d: number) => { live.current = reach(d); setDepth(live.current); };
  useSimLoop((dt) => { go(live.current + 1.4 * dt); if (live.current >= DEEPEST) setDiving(false); }, diving, box);
  /** Zoom with the point at `at` (−1 to 1) held where it is. */
  const zoomAt = (d: number, at: number) => { const h2 = halfWidth(reach(d)); setAway(shifted(shifted(centre, half, at), h2, -at) - aim); go(d); };
  useWheelZoom(box, ({ factor, x }) => {
    const next = depth + Math.log10(factor);
    if ((next <= 0 && depth <= 0) || (next >= DEEPEST && depth >= DEEPEST)) return false;
    setDiving(false);
    zoomAt(next, (2 * x) / Math.max(1, box.current?.clientWidth ?? 1) - 1);
    return true;
  });
  const marks = useMemo(() => simplest(centre, half, 4), [centre, half]);
  const ticks = useMemo(() => decimals(centre, half, depth), [centre, half, depth]);
  const digits = sharedDigits(centre, half, DEEPEST + 6);
  const settled = Math.max(0, digits.length - 1 - digits.indexOf('.'));
  const seen: { s: Star; at: number }[] = [...STARS.map((s) => ({ s, at: within(starPlace(s), centre, half) })), ...(typeof own === 'bigint' ? [{ s: { id: 'own', source: '', text: 'yours', kind: 'unknown' as const, why: 'the number you typed' }, at: within(own, centre, half) }] : [])].filter((v) => Math.abs(v.at) <= 1);
  const smallest = marks.find((m) => m.rank === 0);
  const longest = smallest ? String(smallest.value.d).length : 0;
  const onFraction = star?.kind === 'fraction' && seen.some((v) => v.s.id === star.id);
  const inView = seen.some((v) => v.s.id === goal);
  return (
    <DemoFrame>
      <Stage<{ x: number }>
        canvasRef={box}
        height={() => 330}
        label={`The number line, magnified by 10 to the power ${depth.toFixed(1)}. All points in view begin ${digits.slice(0, 24)}.`}
        onKeyDown={(e) => {
          if (e.key === '+' || e.key === '=') { e.preventDefault(); setDiving(false); zoomAt(depth + 0.25, 0); return; }
          if (e.key === '-') { e.preventDefault(); setDiving(false); zoomAt(depth - 0.25, 0); return; }
          const d = arrowKey(e);
          if (!d) return;
          setDiving(false);
          if (d[0]) setAway(shifted(centre, half, 0.08 * d[0]) - aim); else zoomAt(depth + 0.2 * d[1], 0);
        }}
        pointer={{ start: (x) => { setDiving(false); return { x }; }, move: (x, _y, s, w) => { setAway(shifted(centre, half, (-2 * (x - s.x)) / w) - aim); s.x = x; } }}
        draw={(ctx, w, h) => {
          const base = 246;
          const X = (at: number) => ((at + 1) / 2) * w;
          // The strip above is ten times wider, with this window marked on it.
          const strip = 34;
          line(ctx, 0, strip, w, strip, INK.faint, 1.5);
          const wide = halfWidth(depth - 1);
          for (const t of decimals(centre, wide, depth - 1)) line(ctx, X(t.at), strip - (t.bold ? 7 : 4), X(t.at), strip + (t.bold ? 7 : 4), INK.faint);
          ctx.fillStyle = fade(INK.one, 0.09);
          ctx.beginPath();
          ctx.moveTo(X(-0.1), strip);
          ctx.lineTo(X(0.1), strip);
          ctx.lineTo(w, base);
          ctx.lineTo(0, base);
          ctx.fill();
          line(ctx, X(-0.1), strip, X(0.1), strip, INK.one, 4);
          label(ctx, 'the view ten times wider', 8, 13, INK.dim, 'left', SMALL);
          const put = tags(ctx, w);
          line(ctx, 0, base, w, base, INK.exact, 2);
          for (const v of seen) {
            const c = TONE[v.s.kind];
            line(ctx, X(v.at), base - 150, X(v.at), base + 8, fade(c, 0.9), 2);
            glow(ctx, X(v.at), base - 150, 5, c);
            put(v.s.text, X(v.at), base - 168, c, 'center', '600 17px ui-sans-serif, system-ui, sans-serif');
          }
          for (const m of marks) {
            const tall = [96, 70, 48, 30][m.rank];
            line(ctx, X(m.at), base, X(m.at), base - tall, fade(INK.good, 0.95 - 0.18 * m.rank), 2.4 - 0.4 * m.rank);
          }
          for (const m of marks) {
            const text = textQ(m.value);
            const tall = [96, 70, 48, 30][m.rank];
            if (text.length <= 13) put(text, X(m.at), base - tall - 9, INK.good, 'center');
            else if (m.rank === 0) put(`denominator with ${String(m.value.d).length} digits`, X(m.at), base - tall - 9, INK.good, 'center');
          }
          for (const t of ticks) line(ctx, X(t.at), base, X(t.at), base + (t.bold ? 13 : 7), INK.axis, t.bold ? 2 : 1);
          for (const pass of [true, false]) for (const t of ticks) {
            if (t.bold !== pass) continue;
            const text = t.text.length > 9 ? `…${t.text.slice(-5)}` : t.text;
            put(text, X(t.at), base + 25, pass ? INK.text : INK.dim, 'center');
          }
          label(ctx, `width of the view: 8 × 10`, 8, h - 12, INK.dim, 'left', SMALL);
          ctx.font = SMALL;
          const wideText = ctx.measureText('width of the view: 8 × 10').width;
          label(ctx, (-depth).toFixed(1).replace('-', '−'), 10 + wideText, h - 17, INK.dim, 'left', '10px ui-sans-serif, system-ui, sans-serif');
        }}
      />
      <Legend>
        <Key colour={INK.good}>the simplest fractions in view</Key>
        <Key colour={INK.two}>{KIND.algebraic}</Key>
        <Key colour={INK.out}>{KIND.transcendental}</Key>
        {typeof own === 'bigint' ? <Key colour={INK.exact}>{KIND.unknown}</Key> : null}
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Dive towards" value={goal} onValueChange={(v) => { setGoal(v); setAway(BigInt(0)); setDiving(false); }} options={[...STARS.map((s) => ({ value: s.id, label: s.text })), { value: 'own', label: 'my own' }]} />
        {goal === 'own' ? <TextField label="A number, such as sqrt(2)+sqrt(3), pi^2 or e^pi" value={typed} onChange={(v) => { setTyped(v); setAway(BigInt(0)); }} problem={typeof own === 'string' ? own : null} mono /> : null}
        <PlayButtons running={diving} onToggle={() => { if (live.current >= DEEPEST) go(0); setDiving(!diving); }} onReset={() => { setDiving(false); setAway(BigInt(0)); go(0); }} resetLabel="Surface">
          <ActionButton onClick={() => setAway(BigInt(0))} disabled={away === BigInt(0)}>Back on target</ActionButton>
        </PlayButtons>
        <LabeledSlider label="Magnified by ten to the power" value={depth} min={0} max={DEEPEST} step={0.1} displayValue={depth.toFixed(1)} onValueChange={(v) => { setDiving(false); go(v); }} />
        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">Digits that every point in view shares: {settled} after the point</p>
          <p className="mt-1 break-all font-mono text-sm">{digits || digitsAt(centre, 1)}<span className="text-muted-foreground">…</span></p>
        </div>
        <Callout>
          {!inView ? 'You have moved off the target. There are fractions wherever you go. Between any two points, however close, there is always another one.'
            : onFraction ? `${star!.text} is ${star!.why}. ${smallest && textQ(smallest.value) === star!.text ? 'By now it is the simplest fraction in view, and it stays so however far you go down.' : 'There are still simpler fractions in view. Go further down, and it will be the simplest one from some depth on.'}`
              : <>{star ? <>{star.text} is {star.why}.</> : 'This is the number that you typed.'} {star ? `The view is now ${longest > 1 ? `so narrow that the simplest fraction in it has a denominator with ${longest} digits` : 'wide enough to hold simple fractions'}, and still none of them stands on the bright line. None ever will: ${star.text} is not a fraction.` : `The simplest fraction in view has a denominator with ${longest} ${longest === 1 ? 'digit' : 'digits'}. If the number were a fraction, the same green mark would stand on it at every depth from some point on.`}</>}
        </Callout>
        <DemoNote>
          Drag to move, use the wheel or the slider to magnify, or focus the picture and use the arrow keys. Every place on this line is held exactly to 760 binary digits, enough for {sup(DEEPEST)}. The dive stops there because the demo does. The line does not. An atom magnified {sup(37)} times would be larger than the part of the universe that we can see.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
