'use client';

import { useMemo, useRef, useState } from 'react';
import { brusselator, settledLoop } from '@/lib/diff-equations/flows';
import { step2, type Box } from '@/lib/diff-equations/plane';
import { Flow } from '../shared/flow';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, label, LabeledSlider, Legend, Pair, Panel, pieces, PlayButtons, restMark, Row, SMALL, Stage, Stats, useRunning, useSimLoop } from '../shared/kit';

const H = 0.01;
const SPAN = 40;
const TOP = 3.4;
interface Mix {
  x: number;
  y: number;
  log: [number, number][];
}
function go(m: Mix, a: number, b: number) {
  [m.x, m.y] = step2(brusselator(a, b), m.x, m.y, H);
  m.log.push([m.x, m.y]);
  if (m.log.length > SPAN / H + 200) m.log.splice(0, 200);
}
const fresh = (a: number, b: number): Mix => {
  const m: Mix = { x: a + 0.3, y: b / a, log: [] };
  for (let i = 0; i < SPAN / H; i++) go(m, a, b);
  return m;
};
/** From amber to violet, by the share of the first substance. */
const tint = (x: number, y: number, alpha = 1) => {
  const s = clamp(x / (x + y || 1), 0, 1) ** 0.8;
  return `rgba(${Math.round(70 + 185 * s)}, ${Math.round(70 + 80 * s)}, ${Math.round(210 - 160 * s)}, ${alpha})`;
};
/** A chemical clock: past a critical supply the steady mixture gives way to a beat. */
export function HopfBifurcationDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [a, setA] = useState(1);
  const [b, setB] = useState(2.5);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const rest = useRef(0);
  const flow = useRef<Flow | null>(null);
  flow.current ??= new Flow(900);
  const mix = useRef<Mix | null>(null);
  mix.current ??= fresh(1, 2.5);
  const m = mix.current;
  useSimLoop((dt) => {
    pieces(rest, dt * 2.4, H, () => go(m, a, b), 30);
    tick((v) => (v + 1) % 1e6);
  }, running, box);
  const law = useMemo(() => brusselator(a, b), [a, b]);
  const edge = 1 + a * a;
  const half = Math.max(5, Math.ceil(b / a + 2));
  const VIEW: Box = useMemo(() => ({ x0: 0, x1: 5, y0: 0, y1: half }), [half]);
  const loop = useMemo(() => (b > edge + 0.02 ? settledLoop(law, a + 0.3, b / a, 0.01, 300, [a, b / a]) : null), [law, a, b, edge]);
  // Largest and smallest x in the end, for every supply.
  const branch = useMemo(() => {
    const out: [number, number, number][] = [[edge, a, a]];
    for (let q = edge + 0.04; q <= TOP + 1e-9; q += 0.09) {
      const l = settledLoop(brusselator(a, q), a + 0.4, q / a, 0.02, 160, [a, q / a]);
      if (l) out.push([q, Math.min(...l.loop.map((p) => p[0])), Math.max(...l.loop.map((p) => p[0]))]);
    }
    return out;
  }, [a, edge]);
  const recent = m.log.slice(-Math.round(8 / H));
  const swing = Math.max(...recent.map((p) => p[0])) - Math.min(...recent.map((p) => p[0]));
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The beaker, and the last 40 units of time">
            <Stage
              label={`Beaker of chemicals, ${b > edge ? 'changing colour in a steady beat' : 'with a colour that settles'}`}
              height={(w) => clamp(w * 0.85, 290, 370)}
              draw={(ctx, w, h) => {
                const [bw, bh] = [Math.min(120, w * 0.3), 118];
                const [x0, y0] = [(w - bw) / 2, 12];
                ctx.fillStyle = tint(m.x, m.y);
                ctx.beginPath();
                ctx.roundRect?.(x0 + 3, y0 + 26, bw - 6, bh - 28, [0, 0, 12, 12]);
                ctx.fill();
                ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.moveTo(x0 - 5, y0);
                ctx.lineTo(x0, y0 + 4);
                ctx.lineTo(x0, y0 + bh - 12);
                ctx.quadraticCurveTo(x0, y0 + bh, x0 + 12, y0 + bh);
                ctx.lineTo(x0 + bw - 12, y0 + bh);
                ctx.quadraticCurveTo(x0 + bw, y0 + bh, x0 + bw, y0 + bh - 12);
                ctx.lineTo(x0 + bw, y0 + 4);
                ctx.lineTo(x0 + bw + 5, y0);
                ctx.stroke();
                // A record of the colours, like a strip of paper.
                const n = 160;
                const cut = m.log.slice(-Math.round(SPAN / H));
                const left = 30;
                const wide = (w - left - 14) / n;
                for (let i = 0; i < n; i++) {
                  const p = cut[Math.min(cut.length - 1, Math.floor((i / n) * cut.length))];
                  ctx.fillStyle = tint(p[0], p[1]);
                  ctx.fillRect(left + i * wide, y0 + bh + 10, wide + 0.6, 16);
                }
                ctx.save();
                ctx.translate(0, y0 + bh + 28);
                const c = chart(ctx, w, h - y0 - bh - 28, { x: [-SPAN, 0], y: [0, 5], xTicks: [-40, -30, -20, -10, 0], yTicks: [0, 2, 4], xText: (v) => (v ? String(v).replace('-', '−') : 'now'), xName: 'time', left, right: 14, top: 10, bottom: 34 });
                const line = (k: 0 | 1) => cut.filter((_, i) => i % 10 === 0).map((p, i, l) => [-SPAN + (SPAN * i) / (l.length - 1), p[k]] as const);
                c.curve(line(1), INK.other, 1.8);
                c.curve(line(0), INK.path, 2.6);
                ctx.restore();
              }}
            />
          </Panel>
          <Panel title="The two amounts against each other">
            <Stage
              label="Phase plane of the reaction with its rest point and loop"
              height={(w) => clamp(w * 0.85, 290, 370)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, 5], y: [0, half], xTicks: [0, 1, 2, 3, 4, 5], yTicks: [0, 2, 4, 6, 8].filter((v) => v <= half), xName: 'amount of X', yName: 'amount of Y', left: 28, bottom: 36 });
                flow.current!.show(`${a}|${b}|${w}`, law, VIEW);
                flow.current!.draw(ctx, c, law, VIEW, running);
                if (loop) c.curve(loop.loop, INK.good, 2.4);
                c.curve(m.log.slice(-Math.round(7 / H)).filter((_, i) => i % 5 === 0), INK.path, 2);
                c.inside(() => restMark(ctx, c.X(a), c.Y(b / a), b < edge ? 'spiral sink' : b === edge ? 'centre' : 'spiral source'));
                c.dot(m.x, m.y, INK.path, 6.5);
              }}
            />
          </Panel>
        </Pair>
        <Stage
          label="Range of X in the end, against the supply b"
          height={() => 170}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0.5, TOP], y: [0, 6], xTicks: [1, 2, 3], yTicks: [0, 2, 4, 6], xName: 'supply b', yName: 'X in the end', left: 28, right: 14, bottom: 34 });
            c.inside(() => {
              ctx.fillStyle = INK.goodSoft;
              ctx.beginPath();
              branch.forEach(([q, , hi], i) => (i ? ctx.lineTo(c.X(q), c.Y(hi)) : ctx.moveTo(c.X(q), c.Y(hi))));
              [...branch].reverse().forEach(([q, lo]) => ctx.lineTo(c.X(q), c.Y(lo)));
              ctx.fill();
            });
            c.curve(branch.map(([q, lo]) => [q, lo] as const), INK.good, 2.2);
            c.curve(branch.map(([q, , hi]) => [q, hi] as const), INK.good, 2.2);
            c.curve([[0.5, a], [Math.min(edge, TOP), a]], INK.good, 2.6);
            c.curve([[edge, a], [TOP, a]], INK.warn, 2, [6, 5]);
            c.upright(b, INK.start, [], 2);
            if (edge < TOP) label(ctx, `beat begins at ${fmt(edge, 2)}`, clamp(c.X(edge) - 6, 120, w - 10), c.top + 12, INK.dim, 'right', SMALL);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.path}>X</Key>
          <Key colour={INK.other}>Y</Key>
          <Key colour={INK.good}>what holds in the end</Key>
          <Key colour={INK.warn} dashed>the steady mixture, giving way</Key>
        </Legend>
        <LabeledSlider label="Supply b" value={b} min={0.5} max={TOP} step={0.01} displayValue={fmt(b, 2)} onValueChange={setB} />
        <LabeledSlider label="Supply a" value={a} min={0.6} max={1.4} step={0.01} displayValue={fmt(a, 2)} onValueChange={setA} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <Row>
          <ActionButton primary onClick={() => { m.x += 1; tick((v) => v + 1); }}>Add a drop of X</ActionButton>
          <ActionButton onClick={() => setB(Number((edge - 0.15).toFixed(2)))}>Just before the beat</ActionButton>
          <ActionButton onClick={() => setB(Number((edge + 0.1).toFixed(2)))}>Just after</ActionButton>
        </Row>
        <Stats>
          <DemoStat value={fmt((b - edge) / 2, 2)} label="growth rate of a small swing" />
          <DemoStat value={loop ? fmt(loop.period, 1) : '—'} label="time for one beat of the loop" />
          <DemoStat value={fmt(swing, 2)} label="swing of X just now" />
        </Stats>
        <Callout>
          {Math.abs(b - edge) < 0.005
            ? 'You are exactly at the critical supply. A small swing neither grows nor fades at a steady rate, and everything takes very long.'
            : b < edge
              ? `Below b = 1 + a² = ${fmt(edge, 2)} every small swing dies out, and the colour settles. Add a drop and watch it ring.${edge - b < 0.25 ? ' So near the edge it rings for a long time.' : ''}`
              : `Above b = 1 + a² = ${fmt(edge, 2)} the steady mixture gives way. The swing grows until it reaches the loop and stays there: a clock, made of nothing but chemicals.${b - edge < 0.2 ? ' Just past the edge the beat is small and slow to build up.' : ''}`}
        </Callout>
        <DemoNote>The Brusselator, a model reaction from Brussels (1968): X′ = a − (b + 1)X + X²Y, Y′ = bX − X²Y. The colours are invented. Real mixtures that beat like this are the Belousov–Zhabotinsky reactions.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
