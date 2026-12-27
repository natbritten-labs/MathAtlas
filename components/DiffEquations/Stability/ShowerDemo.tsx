'use client';

import { useRef, useState } from 'react';
import { lateRoot, lateStep } from '@/lib/diff-equations/balance';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, gauge, INK, Key, label, LabeledSlider, Legend, line, OptionGroup, pieces, PlayButtons, Row, SMALL, Stage, Stats, useRunning, useSimLoop } from '../shared/kit';

const H = 0.02;
const GOAL = 38;
const [COLD, HOT] = [10, 60];
const SPAN = 50;
/** Longest delay plus what the chart shows. */
const KEEP = Math.round((SPAN + 10) / H);
const heat = (T: number, alpha = 1) => {
  const s = clamp((T - COLD) / (HOT - COLD), 0, 1);
  const mix = (a: number, b: number, c: number) => Math.round(s < 0.56 ? a + ((b - a) * s) / 0.56 : b + ((c - b) * (s - 0.56)) / 0.44);
  return `rgba(${mix(56, 250, 248)}, ${mix(130, 204, 72)}, ${mix(246, 130, 72)}, ${alpha})`;
};
function run(past: number[], k: number, delay: number) {
  lateStep(past, k, delay, H);
  past[past.length - 1] = clamp(past[past.length - 1], COLD - GOAL, HOT - GOAL);
  if (past.length > KEEP + 400) past.splice(0, 400);
}
const fresh = (k: number, delay: number) => {
  const past = Array.from({ length: KEEP }, () => -18);
  for (let i = 0; i < 38 / H; i++) run(past, k, delay);
  return past;
};
/** A shower whose water needs time to come up the pipe: the same rule calms or scalds, depending on the delay. */
export function ShowerDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [who, setWho] = useState<'rule' | 'you'>('rule');
  const [k, setK] = useState(0.45);
  const [delay, setDelay] = useState(2.5);
  const [hand, setHand] = useState(30);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const rest = useRef(0);
  /** Errors at the tap, from long ago to now. */
  const past = useRef<number[] | null>(null);
  past.current ??= fresh(0.45, 2.5);
  const p = past.current;
  useSimLoop((dt) => {
    pieces(rest, dt * 1.6, H, () => {
      if (who === 'rule') return run(p, k, delay);
      p.push(hand - GOAL);
      if (p.length > KEEP + 400) p.splice(0, 400);
    }, 12);
    tick((v) => (v + 1) % 1e6);
  }, running, box);
  const ago = (t: number) => GOAL + p[Math.max(0, Math.round(p.length - 1 - t / H))];
  const [tap, felt] = [ago(0), ago(delay)];
  const kt = k * delay;
  const [fade, beat] = lateRoot(k, delay);
  const worst = (() => {
    let m = 0;
    for (let t = 0; t < 10; t += 0.1) m = Math.max(m, Math.abs(ago(delay + t) - GOAL));
    return m;
  })();
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label={`A shower. The water at the head is ${fmt(felt, 0)} degrees, the water at the tap ${fmt(tap, 0)}.`}
          height={(w) => (w < 520 ? 260 : 290)}
          draw={(ctx, w, h) => {
            const [x0, x1] = [w * 0.12, w * 0.74];
            const [low, high] = [h - 44, 40];
            const wide = 15;
            // The pipe: along the floor, up the wall, over to the head. Each place shows water that left the tap some time ago.
            const legs: [number, number][] = [[x0, low], [x1, low], [x1, high], [x1 - Math.min(110, w * 0.2), high]];
            const lens = legs.slice(1).map((q, i) => Math.hypot(q[0] - legs[i][0], q[1] - legs[i][1]));
            const total = lens.reduce((a, b) => a + b, 0);
            const at = (s: number): [number, number] => {
              let d = s * total;
              for (let i = 0; i < lens.length; i++) {
                if (d <= lens[i]) return [legs[i][0] + ((legs[i + 1][0] - legs[i][0]) * d) / lens[i], legs[i][1] + ((legs[i + 1][1] - legs[i][1]) * d) / lens[i]];
                d -= lens[i];
              }
              return legs[legs.length - 1];
            };
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
            ctx.lineWidth = wide + 5;
            ctx.beginPath();
            legs.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
            ctx.stroke();
            const n = 150;
            ctx.lineWidth = wide;
            for (let i = 0; i < n; i++) {
              const [a, b] = [at(i / n), at((i + 1) / n)];
              line(ctx, a[0], a[1], b[0], b[1], heat(ago((i / n) * delay)), wide);
            }
            ctx.lineCap = 'butt';
            const [hx, hy] = at(1);
            // The head and its jets.
            ctx.fillStyle = INK.wall;
            ctx.beginPath();
            ctx.moveTo(hx - 26, hy + 24);
            ctx.lineTo(hx + 26, hy + 24);
            ctx.lineTo(hx + 9, hy + 4);
            ctx.lineTo(hx - 9, hy + 4);
            ctx.fill();
            const phase = (p.length * H * 90) % 18;
            for (let i = -4; i <= 4; i++) {
              ctx.setLineDash([9, 9]);
              ctx.lineDashOffset = -phase - i * 5;
              line(ctx, hx + i * 5.5, hy + 27, hx + i * 9, low - 16, heat(felt, 0.9), 2.4);
              ctx.setLineDash([]);
            }
            // Someone under it.
            const [sx, sy] = [hx, hy + 78];
            ctx.fillStyle = felt > 45 ? '#fb7185' : felt < 28 ? '#93c5fd' : '#e2e8f0';
            ctx.beginPath();
            ctx.arc(sx, sy, 13, 0, 2 * Math.PI);
            ctx.fill();
            ctx.beginPath();
            ctx.roundRect?.(sx - 15, sy + 16, 30, Math.max(20, low - 14 - sy - 18), 12);
            ctx.fill();
            // The tap, turned by the temperature it lets out.
            const turn = -2.2 + (4.4 * (tap - COLD)) / (HOT - COLD);
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = INK.start;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(x0, low, 20, 0, 2 * Math.PI);
            ctx.fill();
            ctx.stroke();
            line(ctx, x0, low, x0 + 17 * Math.sin(turn), low - 17 * Math.cos(turn), INK.start, 4);
            label(ctx, `tap ${fmt(tap, 0)} °C`, x0, low - 34, INK.start, 'center', SMALL);
            label(ctx, `${fmt(felt, 0)} °C`, hx - 46, hy + 80, heat(felt), 'right', '600 17px system-ui, sans-serif');
            label(ctx, felt > 45 ? 'too hot' : felt < 32 ? 'too cold' : Math.abs(felt - GOAL) < 2 ? 'just right' : 'nearly', hx - 46, hy + 98, INK.dim, 'right', SMALL);
          }}
        />
        <Stage
          label="Temperatures of the last fifty seconds"
          height={() => 210}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [-SPAN, 0], y: [COLD - 3, HOT + 3], xTicks: [-50, -40, -30, -20, -10, 0], yTicks: [10, 20, 30, 40, 50, 60], xText: (v) => (v ? String(v).replace('-', '−') : 'now'), xName: 'seconds', yName: '°C', left: 30, bottom: 36 });
            c.level(GOAL, INK.good, [5, 5], 1.6);
            const series = (d: number) => Array.from({ length: 401 }, (_, i) => [-SPAN + (SPAN * i) / 400, ago(SPAN - (SPAN * i) / 400 + d)] as const);
            c.curve(series(0), INK.start, 1.8, [5, 4]);
            c.curve(series(delay), INK.path, 2.8);
          }}
        />
        {who === 'rule' && (
          <Stage
            label={`Eagerness times delay is ${fmt(kt, 2)}. Below 0.37 there is no swinging, above 1.57 the swings grow.`}
            height={() => 62}
            draw={(ctx, w) => {
              const [a, b] = [16, w - 32];
              gauge(ctx, a, 28, b, kt / 3, kt > Math.PI / 2 ? INK.warn : INK.good, '');
              label(ctx, 'eagerness × delay', a, 12, INK.dim, 'left', SMALL);
              for (const [v, t] of [[1 / Math.E, '1/e'], [Math.PI / 2, 'π/2']] as const) {
                line(ctx, a + (b * v) / 3, 25, a + (b * v) / 3, 38, INK.exact, 2);
                label(ctx, t, a + (b * v) / 3, 48, INK.text, 'center', SMALL);
              }
            }}
          />
        )}
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.start} dashed>at the tap</Key>
          <Key colour={INK.path}>at your skin</Key>
          <Key colour={INK.good} dashed>wanted, {GOAL} °C</Key>
        </Legend>
        <OptionGroup aria-label="Who turns the tap" options={[{ value: 'rule', label: 'A rule turns the tap' }, { value: 'you', label: 'You turn it' }]} value={who} onValueChange={(v) => { setWho(v); setHand(Math.round(tap)); }} />
        {who === 'rule' ? (
          <LabeledSlider label="Eagerness k of the rule" value={k} min={0.05} max={1.5} step={0.01} displayValue={`${fmt(k, 2)}/s`} onValueChange={setK} />
        ) : (
          <LabeledSlider label="Your tap" value={hand} min={COLD} max={HOT} step={1} displayValue={`${hand} °C`} onValueChange={setHand} />
        )}
        <LabeledSlider label="Delay in the pipe" value={delay} min={0.2} max={6} step={0.1} displayValue={`${fmt(delay, 1)} s`} onValueChange={setDelay} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <Row>
          <ActionButton primary onClick={() => { for (let i = 1; i <= 1 / H; i++) p[p.length - i] = clamp(p[p.length - i] - 15, COLD - GOAL, HOT - GOAL); tick((v) => v + 1); }}>A gush of cold water</ActionButton>
          <ActionButton onClick={() => { setWho('rule'); setK(Math.min(1.5, Math.floor(100 / Math.E / delay) / 100)); }}>As fast as possible without swinging</ActionButton>
        </Row>
        <Stats>
          <DemoStat value={`${fmt(worst, 1)} °C`} label="largest error at your skin in the last 10 s" />
          {who === 'rule' && <DemoStat value={fmt(kt, 2)} label="eagerness × delay" />}
          {who === 'rule' && <DemoStat value={beat ? `${fmt((2 * Math.PI) / beat, 1)} s` : 'none'} label="time for one swing, by formula" />}
        </Stats>
        <Callout>
          {who === 'you'
            ? 'What you do now is felt only later. If you turn until it feels right, you have already turned too far. Try to be patient, then try with a longer pipe.'
            : kt > Math.PI / 2
              ? 'Too eager for this delay. By the time the water feels right, too much hot water is already on its way. Each swing is larger than the one before, until the tap hits its stops.'
              : kt > 1 / Math.E
                ? `It overshoots and swings, but each swing is smaller. The error shrinks to a tenth in about ${fmt(Math.log(10) / -fade, 0)} seconds. A less eager rule would not swing at all.`
                : 'Calm: this rule brings the water to the right warmth without swinging. The delay is still there, but the tap moves slowly enough for the news to arrive.'}
        </Callout>
        <DemoNote>e′(t) = −k·e(t − τ), where e is how much too warm the water is and τ is the delay. The eagerness k is how fast the tap is turned for each degree. The tap stops at {COLD} and at {HOT} °C.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
