'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { generators, isField, mod, mulPlane, orbit, squaresOn, type Cell } from '@/lib/number-systems/finite';
import { Callout, disc, fade, glow, Grip, INK, Keep, Key, label, LabeledSlider, Legend, line, PlayButtons, polyline, Row, Rows, SMALL, stamp, Stage, useSimLoop } from '../shared/kit';

const PRIMES = [3, 5, 7, 11, 13, 17];
const say = ([a, b]: Cell) => (!b ? String(a) : `${a ? `${a} + ` : ''}${b === 1 ? '' : b}i`);
/** The smallest number that no square on the clock equals, −1 first when that will do. */
const choice = (p: number): number => (isField(p, -1) ? p - 1 : Array.from({ length: p }, (_, c) => c).find((c) => c > 1 && isField(p, c))!);
export function FinitePlaneDemo() {
  const [p, setP] = useState(7);
  const [c, setC] = useState(6);
  const [g, setG] = useState<Cell>([2, 1]);
  const [t, setT] = useState(48);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLCanvasElement>(null);
  const run = useMemo(() => orbit(p, c, g), [p, c, g]);
  const gens = useMemo(() => generators(p, c), [p, c]);
  const total = run.cells.length;
  const at = Math.min(t, total);
  const field = isField(p, c);
  useSimLoop((dt) => { const v = Math.min(total, at + dt * Math.max(5, total / 6)); setT(v); if (v >= total) setRunning(false); }, running, box);
  const pick = (q: number) => { setP(q); const k = choice(q); setC(k); const gs = generators(q, k); setG(gs[0]); setT(q * q); setRunning(false); };
  const geo = (w: number, h: number) => { const s = Math.min((w - 34) / p, (h - 34) / p); return { s, X: (a: number) => 26 + s * (a + 0.5) + (w - 34 - s * p) / 2, Y: (b: number) => h - 26 - s * (b + 0.5) }; };
  const set = (a: number, b: number) => { setG([mod(a, p), mod(b, p)]); setT(p * p); setRunning(false); };
  const shown = run.cells.slice(0, Math.max(1, Math.floor(at)));
  const isGen = gens.some(([a, b]) => a === g[0] && b === g[1]);
  const square = c === p - 1 ? '−1' : String(c);
  const roots = field ? [] : Array.from({ length: p }, (_, x) => x).filter((x) => (x * x) % p === c);
  return (
    <DemoFrame>
      <Stage
        canvasRef={box}
        height={(w) => Math.min(440, w)}
        label={`A plane of ${p * p} numbers. The powers of ${say(g)} reach ${total} of them.`}
        draw={(ctx, w, h) => {
          const { s, X, Y } = geo(w, h);
          for (let a = 0; a < p; a++) {
            label(ctx, String(a), X(a), h - 10, INK.dim, 'center', SMALL);
            label(ctx, a ? (a === 1 ? 'i' : `${a}i`) : '0', 13, Y(a), INK.dim, 'center', SMALL);
            for (let b = 0; b < p; b++) { ctx.fillStyle = '#1e293b'; ctx.fillRect(X(a) - s / 2 + 1, Y(b) - s / 2 + 1, s - 2, s - 2); }
          }
          polyline(ctx, shown.map(([a, b]) => [X(a), Y(b)]), fade(INK.exact, total > 80 ? 0.28 : 0.45), 1.4);
          shown.forEach(([a, b], k) => {
            const u = k / Math.max(1, total - 1);
            ctx.fillStyle = `hsl(${190 + 150 * u}, 85%, ${62 - 8 * u}%)`;
            ctx.fillRect(X(a) - s / 2 + 1, Y(b) - s / 2 + 1, s - 2, s - 2);
            if (s > 19) stamp(ctx, String(k), X(a), Y(b) + 0.5, '#0a0a1a', s > 30 ? SMALL : '10px ui-sans-serif, system-ui, sans-serif');
          });
          disc(ctx, X(0), Y(0), Math.min(5, s / 4), INK.bad);
          const e = shown[shown.length - 1];
          if (at < total) glow(ctx, X(e[0]), Y(e[1]), 5, INK.exact);
          line(ctx, 22, 2, 22, h - 22, INK.axis);
          line(ctx, 22, h - 22, w - 2, h - 22, INK.axis);
        }}
        overlay={(w, h) => { const { s, X, Y } = geo(w, h); return <Grip x={X(g[0])} y={Y(g[1])} colour={INK.two} name="g" value={say(g)} onMove={(x, y) => { const a = Math.round((x - X(0)) / s); const b = Math.round((Y(0) - y) / s); if (a >= 0 && b >= 0 && a < p && b < p && (a || b)) set(a, b); }} onNudge={(x, y) => { const n: Cell = [mod(g[0] + x, p), mod(g[1] + y, p)]; if (n[0] || n[1]) set(n[0], n[1]); }} />; }}
      />
      <Legend>
        <Key colour="hsl(190, 85%, 62%)">early powers of g</Key>
        <Key colour="hsl(340, 85%, 54%)">late powers</Key>
        <Key colour={INK.two}>ring: g</Key>
        <Key colour={INK.bad}>0</Key>
      </Legend>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2"><span className="text-sm text-muted-foreground">Hours on the clock</span><OptionGroup aria-label="Hours on the clock" value={p} onValueChange={pick} options={PRIMES.map((v) => ({ value: v, label: String(v) }))} /></div>
        <LabeledSlider label="i²" value={c} min={0} max={p - 1} displayValue={c === p - 1 ? `${c}, which is −1` : String(c)} onValueChange={(v) => { setC(v); setT(p * p); setRunning(false); }} />
        <PlayButtons running={running} onToggle={() => { if (at >= total) setT(0); setRunning(!running); }} onReset={() => { setRunning(false); setT(0); }} resetLabel="Back to 1">
          <ActionButton disabled={!gens.length} onClick={() => { const k = gens.findIndex(([a, b]) => a === g[0] && b === g[1]); const n = gens[(k + 1) % gens.length]; set(n[0], n[1]); }}>{isGen ? 'Another that reaches all' : 'Find one that reaches all'}</ActionButton>
        </PlayButtons>
        <Callout tone={field ? 'emerald' : 'rose'}>
          {field ? <>{isGen ? <strong>The powers of {say(g)} run through every number of this plane except 0, all {p * p - 1} of them, and then come back to 1.</strong> : <>The powers of {say(g)} come back to 1 after {total} steps, and {total} divides {p * p - 1}.</>} In this plane you can divide by everything but 0.</>
            : <><strong>With i² = {square} this is no field.</strong> {c === 0 ? 'Here i · i = 0, so you cannot divide by i.' : `On this clock ${square} already has a square root, ${roots[0]}. So (i − ${roots[0]})(i + ${roots[0]}) = 0, and neither factor is 0.`} {run.returns ? '' : 'The powers of g never come back to 1.'}</>}
        </Callout>
        <Rows>
          <Row name="g · g">{say(mulPlane(p, c, g, g))}</Row>
          <Row name="squares on this clock">{squaresOn(p).join(', ')}</Row>
          <Row name="numbers that reach all">{gens.length ? `${gens.length} of ${p * p - 1}` : 'none'}</Row>
        </Rows>
        <DemoNote>Each cell stands for a + bi, with a and b taken from the clock. The number in a cell says which power of g it is. For i² = −1 you get a field on the clocks with 3, 7 and 11 hours, but not with 5, 13 or 17, where −1 has a square root.</DemoNote>
        <Keep name="g plain" value={g[0]} min={0} max={16} onRestore={(v) => setG((o) => [Math.round(v), o[1]])} />
        <Keep name="g with i" value={g[1]} min={0} max={16} onRestore={(v) => setG((o) => [o[0], Math.round(v)])} />
      </DemoControls>
    </DemoFrame>
  );
}
