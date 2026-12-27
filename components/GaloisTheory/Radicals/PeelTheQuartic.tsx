'use client';

import { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { abs, cx, type Complex } from '@/lib/complex/arithmetic';
import { bead, Callout, clamp, cnum, drawGrid, drawPerm, fade, Grip, INK, Key, LabeledSlider, Legend, line, makeView, MIST, Pair, Panel, permText, PlayButtons, ROOTS, roundRect, Row, Rows, Stage, useRunning, useSimLoop, type P2 } from '../shared/kit';
import { factorOf, LEFT, ORDERS, PEELS, powered } from './peel';

const START: Record<string, Complex[]> = { free: [cx(-1.4, 0.7), cx(0.5, 1.2), cx(1.3, -0.4), cx(-0.6, -1.1)], real: [cx(-1.7), cx(-0.5), cx(0.6), cx(1.6)] };
const GROUP = ['S_{4}', 'A_{4}', 'V_{4}', 'C_{2}', 'nothing but the shuffle that moves nothing'];
const big = (z: Complex) => (abs(z) >= 1000 ? `${cnum(z, 0)}` : cnum(z, 3));
export function PeelTheQuartic() {
  const [z, setZ] = useState(START.free);
  const [shape, setShape] = useState('free');
  const [level, setLevel] = useState(1);
  const [sel, setSel] = useState(5);
  const [running, setRunning] = useRunning(false);
  const box = useRef<HTMLDivElement>(null);
  const clock = useRef(0);
  useSimLoop((dt) => { clock.current += dt; if (clock.current > 2) { clock.current = 0; setLevel((v) => (v + 1) % 5); } }, running, box);
  const alive = LEFT[level];
  const dropped = level ? LEFT[level - 1].filter((i) => !alive.includes(i)) : [];
  const p = ORDERS[sel];
  const cur = level ? PEELS[level - 1] : null;
  const move = (i: number, re: number, im: number) => { setShape(''); setZ(z.map((w, j) => (j === i ? cx(clamp(re, -1.9, 1.9), clamp(im, -1.9, 1.9)) : w))); };
  const f = level ? factorOf(level - 1, sel) : null;
  const grid = (w: number, h: number) => { const cols = 6; return { cols, cw: (w - 8) / cols, ch: (h - 8) / 4 }; };
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Four roots. Drag them">
            <Stage height={(w) => Math.min(390, w)} label={`Roots at ${z.map((r) => cnum(r)).join(', ')}. Shuffle ${permText(p)}`} draw={(ctx, w, h) => {
              const v = makeView(w, h, 2.1);
              drawGrid(ctx, v);
              const at = z.map((r): P2 => [v.X(r.re), v.Y(r.im)]);
              if (level === 1) at.forEach((a, i) => at.slice(i + 1).forEach((b) => line(ctx, ...a, ...b, fade(INK.one, 0.6), 2)));
              if (level === 3) { line(ctx, ...at[0], ...at[1], INK.one, 3); line(ctx, ...at[2], ...at[3], INK.one, 3, [7, 4]); }
              if (level === 4) { line(ctx, ...at[0], ...at[2], INK.one, 3); line(ctx, ...at[1], ...at[3], INK.one, 3, [7, 4]); }
              if (level === 2) [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]].forEach(([a, b, c, d], i) => { const col = [INK.one, INK.two, INK.out][i]; line(ctx, ...at[a], ...at[b], fade(col, 0.8), 2.4, [[], [8, 4], [2, 4]][i]); line(ctx, ...at[c], ...at[d], fade(col, 0.8), 2.4, [[], [8, 4], [2, 4]][i]); });
              drawPerm(ctx, at, p, { gap: 15 });
              at.forEach(([x, y], i) => bead(ctx, x, y, i, { r: 11 }));
            }} overlay={(w, h) => { const v = makeView(w, h, 2.1); return z.map((r, i) => <Grip key={i} clear x={v.X(r.re)} y={v.Y(r.im)} colour={ROOTS[i]} name={`Root ${'ABCD'[i]}`} value={cnum(r)} onMove={(x, y) => move(i, v.x(x), v.y(y))} onNudge={(x, y) => move(i, r.re + 0.05 * x, r.im + 0.05 * y)} />); }} />
          </Panel>
          <Panel title={<>All 24 shuffles. {alive.length} still possible. Tap one</>}>
            <Stage height={(w) => Math.min(390, w)} label={`${alive.length} of 24 shuffles are left`} pointer={{ start: (x, y, w, h) => { const g = grid(w, h); const i = Math.floor((y - 4) / g.ch) * g.cols + Math.floor((x - 4) / g.cw); if (i >= 0 && i < 24) setSel(i); return null; }, move: () => {} }} draw={(ctx, w, h) => {
              const g = grid(w, h);
              ORDERS.forEach((q, i) => {
                const [x, y] = [4 + (i % g.cols) * g.cw, 4 + Math.floor(i / g.cols) * g.ch];
                const on = alive.includes(i);
                const fresh = dropped.includes(i);
                ctx.fillStyle = on ? fade(INK.two, 0.24) : fresh ? fade(INK.bad, 0.16) : 'rgba(148, 163, 184, 0.05)';
                roundRect(ctx, x + 2, y + 2, g.cw - 4, g.ch - 4, 6);
                ctx.fill();
                if (i === sel) { ctx.strokeStyle = INK.exact; ctx.lineWidth = 2; ctx.stroke(); }
                const X = (k: number) => x + g.cw * (0.2 + 0.2 * k);
                const [a, b] = [y + g.ch * 0.26, y + g.ch * 0.74];
                q.forEach((j, k) => { const c = on || fresh ? fade(ROOTS[k], on ? 1 : 0.55) : fade(MIST, 0.3); line(ctx, X(k), a, X(j), b, c, on ? 2.4 : 1.4); ctx.fillStyle = c; ctx.fillRect(X(k) - 3, a - 3, 6, 6); ctx.fillRect(X(j) - 3, b - 3, 6, 6); });
                if (fresh) line(ctx, x + 6, y + g.ch - 7, x + g.cw - 6, y + 7, fade(INK.bad, 0.85), 1.6);
              });
            }} />
          </Panel>
        </Pair>
      </div>
      <Legend>
        <Key dot colour={INK.two}>still possible</Key>
        <Key colour={INK.bad}>struck out by the last root sign</Key>
        <Key colour={INK.one}>the pieces of the number just adjoined</Key>
      </Legend>
      <DemoControls>
        <LabeledSlider label="Root signs taken" value={level} displayValue={level ? `${level}: the ${['square', 'cube', 'square', 'square'][level - 1]} root ${cur!.name}` : 'none yet'} min={0} max={4} onValueChange={(v) => { setRunning(false); setLevel(v); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <OptionGroup aria-label="Starting places" value={shape} onValueChange={(v) => { setShape(v); setZ(START[v]); }} options={[{ value: 'free', label: 'Anywhere' }, { value: 'real', label: 'On the real line' }]} />
        <Callout>
          {!level ? <><strong>You know only the coefficients.</strong> They stay the same under all 24 shuffles, so nothing tells the roots apart yet.</>
            : <><strong>{cur!.name} = {cur!.text}.</strong> Its {cur!.power === 2 ? 'square' : 'cube'} is the same under all {LEFT[level - 1].length} shuffles that were left, so you know it. Take the {cur!.power === 2 ? 'square' : 'cube'} root, and only {alive.length} {alive.length === 1 ? 'is' : 'are'} left.{level === 4 ? ' Now nothing can move, and the four roots follow by sums.' : ''}</>}
        </Callout>
        <Rows>
          {cur ? <Row name={`${cur.name}, and its ${cur.power === 2 ? 'square' : 'cube'}`}>{big(cur.of(z))}, and {big(powered(level - 1, z))}</Row> : null}
          <Row name="Chain of groups">{LEFT.slice(0, level + 1).map((l) => l.length).join(' > ')}. Now: {GROUP[level]}</Row>
          <Row name={permText(p, 'ABCD')} tone={alive.includes(sel) ? 'good' : 'bad'}>{alive.includes(sel) ? 'changes nothing that you know so far' : level && f !== null && f > 0 && LEFT[level - 1].includes(sel) ? <>turns {cur!.name} into {cur!.power === 2 ? `−${cur!.name}` : f === 1 ? `ω${cur!.name}` : `ω^{2}${cur!.name}`}, so it is struck out</> : 'was struck out at an earlier step'}</Row>
        </Rows>
        <DemoNote>ω is a cube root of 1 and counts as known. If your roots stand in special places, some of these numbers can be 0. The count of shuffles is for four roots with no relation between them.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
