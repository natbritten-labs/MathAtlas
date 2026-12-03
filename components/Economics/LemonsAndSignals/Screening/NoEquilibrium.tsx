'use client';

import { useEffect, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawLabel, drawPoint, drawSegment, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  bestPoolingForLow,
  chooseContract,
  creamSkim,
  endowment,
  equilibriumExists,
  existenceThreshold,
  indifferenceC2,
  pooledProbability,
  profit,
  separatingMenu,
  type Contract,
} from '@/lib/economics/lemons-and-signals/screening';
import { Playback } from '@/components/Economics/EmergentEconomies/shared/Playback';
import { useOnScreen } from '@/components/Economics/EmergentEconomies/shared/sim';
import { BAD_TYPE, GOOD_SOFT, GOOD_TYPE, MONEY } from '../shared/colors';
import { MARKET, drawIndifference, drawPlane, kd } from './plane';

/**
 * When the separating menu is not an equilibrium. The white dashed line is
 * every pooling contract that breaks even on the whole population. If it
 * reaches above the safe customers’ indifference curve (the shaded sliver),
 * an entrant can lure both types with a pooling contract; but a pooling
 * contract can itself be cream-skimmed. Play the story and watch the market
 * chase its tail.
 */

const HEIGHT = 460;
const PER_TYPE = 10;
const THRESHOLD = existenceThreshold(MARKET);

interface Act {
  menu: { k: Contract; label: string }[];
  caption: string;
}

export function NoEquilibrium() {
  const [shareHigh, setShareHigh] = useState(0.1);
  const [act, setAct] = useState(0);
  const [playing, setPlaying] = useState(false);
  const clockRef = useRef(0);
  const m = { ...MARKET, shareHigh };
  const sep = separatingMenu(m);
  const x = bestPoolingForLow(m);
  const y = creamSkim(m, x);
  const exists = equilibriumExists(m);
  const pbar = pooledProbability(m);

  const acts: Act[] = [
    { menu: [{ k: sep.high, label: 'H' }, { k: sep.low, label: 'L' }], caption: 'The separating menu: each type takes its own contract.' },
    { menu: [{ k: sep.high, label: 'H' }, { k: sep.low, label: 'L' }, { k: x, label: 'X' }], caption: 'An entrant offers pooling contract X, priced for the average customer.' },
    { menu: [{ k: sep.high, label: 'H' }, { k: sep.low, label: 'L' }, { k: x, label: 'X' }, { k: y, label: 'Y' }], caption: 'A second entrant offers Y, a little less cover for a little less money.' },
  ];
  const current = acts[act];
  const ks = current.menu.map((o) => o.k);
  // when a pooling contract has been undercut, the losing contract X is withdrawn
  const choiceHigh = chooseContract(m, m.pHigh, ks);
  const choiceLow = chooseContract(m, m.pLow, ks);
  const contractProfit = (i: number) =>
    (choiceHigh === i ? PER_TYPE * shareHigh * 2 * profit(m, m.pHigh, ks[i]) : 0) + (choiceLow === i ? PER_TYPE * (1 - shareHigh) * 2 * profit(m, m.pLow, ks[i]) : 0);

  const dotsRef = useRef<[number, number][]>(Array.from({ length: 2 * PER_TYPE }, () => [sep.low.c1, sep.low.c2]));
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const nHigh = Math.max(1, Math.round(2 * PER_TYPE * shareHigh));
  const targets = Array.from({ length: 2 * PER_TYPE }, (_, i) => {
    const c = i < nHigh ? choiceHigh : choiceLow;
    const k = c < 0 ? endowment(m) : ks[c];
    const a = (i * 2.399963) % (Math.PI * 2);
    const r = 0.8 + 1.3 * Math.sqrt(((i * 7) % 20) / 20);
    return [k.c1 + r * Math.cos(a), k.c2 + r * Math.sin(a)] as [number, number];
  });

  useEffect(() => setAct(0), [shareHigh]);
  const [, setVersion] = useState(0);
  const moving = dotsRef.current.some(([a, b], i) => Math.hypot(a - targets[i][0], b - targets[i][1]) > 0.05);

  useAnimationFrame((dt) => {
    let still = true;
    dotsRef.current = dotsRef.current.map(([px, py], i) => {
      const f = Math.min(1, dt * (2 + (i % 5) * 0.4));
      const next: [number, number] = [px + (targets[i][0] - px) * f, py + (targets[i][1] - py) * f];
      if (Math.hypot(next[0] - targets[i][0], next[1] - targets[i][1]) > 0.05) still = false;
      return next;
    });
    if (still && !playing) setVersion((v) => v + 1);
    if (playing) {
      clockRef.current += dt;
      if (clockRef.current > 2.6) {
        clockRef.current = 0;
        setAct((a) => (a + 1) % acts.length);
      }
    }
    redraw();
  }, visible && (playing || moving));

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const view = drawPlane(ctx, m, { x: 0, y: 0, w: width, h: height });
      const e = endowment(m);
      const poolC2 = (c1: number) => e.c2 + ((1 - pbar) / pbar) * (e.c1 - c1);
      // the sliver of pooling contracts safe customers prefer to their separating one
      ctx.fillStyle = GOOD_SOFT;
      ctx.beginPath();
      let open = false;
      const pts: [number, number][] = [];
      for (let i = 0; i <= 200; i++) {
        const c1 = view.xMin + ((e.c1 - view.xMin) * i) / 200;
        const top = poolC2(c1);
        const curve = indifferenceC2(m.pLow, sep.low, c1);
        if (top > curve) {
          pts.push([c1, curve]);
          open = true;
        }
      }
      if (open) {
        const back = pts.map(([c1]) => [c1, poolC2(c1)] as [number, number]).reverse();
        [...pts, ...back].forEach(([a, b], i) => (i ? ctx.lineTo(view.sx(a), view.sy(b)) : ctx.moveTo(view.sx(a), view.sy(b))));
        ctx.closePath();
        ctx.fill();
      }
      drawSegment(ctx, view, e.c1, e.c2, view.xMin, poolC2(view.xMin), { color: 'rgba(248, 250, 252, 0.8)', width: 1.5, dash: [7, 5] });
      drawLabel(ctx, view, 'break-even for a pool', view.xMin + 6, poolC2(view.xMin + 6), { color: '#f8fafc', dy: -6, font: '10px ui-sans-serif, system-ui, sans-serif' });
      drawIndifference(ctx, view, m.pLow, sep.low, GOOD_TYPE, 2);
      drawIndifference(ctx, view, m.pHigh, sep.high, 'rgba(251, 113, 133, 0.6)');
      dotsRef.current.forEach(([a, b], i) => drawPoint(ctx, view, a, b, { color: i < nHigh ? BAD_TYPE : GOOD_TYPE, r: 3.2, ring: false }));
      current.menu.forEach((o, i) => {
        drawPoint(ctx, view, o.k.c1, o.k.c2, { color: MONEY, r: 8 });
        drawLabel(ctx, view, o.label, o.k.c1, o.k.c2, { color: '#0a0a1a', dx: 0, dy: 0, align: 'center', baseline: 'middle', font: 'bold 10px ui-sans-serif, system-ui, sans-serif' });
        const p = contractProfit(i);
        const sold = choiceHigh === i || choiceLow === i;
        if (o.label === 'X' || o.label === 'Y')
          drawLabel(ctx, view, sold ? `${p >= -0.005 ? 'profit' : 'loss'} ${kd(Math.abs(p))}` : 'no buyers', o.k.c1, o.k.c2, {
            color: !sold ? ECON.muted : p >= -0.005 ? ECON.glut : ECON.shortage,
            dx: 12,
            dy: o.label === 'Y' ? 14 : -8,
            baseline: o.label === 'Y' ? 'top' : 'bottom',
            font: '11px ui-sans-serif, system-ui, sans-serif',
          });
      });
    },
    [shareHigh, act]
  );

  const name = (i: number) => (i < 0 ? 'nothing' : current.menu[i].label);
  let story: string;
  if (act === 0) story = exists ? 'No pooling contract on the white line beats the safe customers’ own contract: the menu is safe.' : 'But look at the shaded sliver: pooling contracts that safe customers prefer and that break even.';
  else if (act === 1)
    story =
      choiceLow === 2
        ? `Everyone moves to X. The menu that separated the types has lost all its customers.`
        : `Safe customers stay with L; X attracts ${choiceHigh === 2 ? 'only the high-risk and loses money' : 'nobody'}. The separating menu survives.`;
  else
    story =
      choiceLow === 3 && choiceHigh !== 3
        ? `Safe customers jump to Y; X is left with only high-risk customers and loses money. Once X is withdrawn we are back to the separating menu, which X broke. No set of contracts is stable.`
        : `Y does not change anything here: ${choiceLow === 3 ? 'both types take it' : 'it attracts no one profitable'}.`;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`${Math.round(shareHigh * 100)}% high-risk customers. ${exists ? 'The separating equilibrium exists.' : 'No equilibrium exists.'} ${current.caption} High-risk choose ${name(choiceHigh)}, low-risk choose ${name(choiceLow)}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={exists ? 'exists' : 'none'} label="Rothschild–Stiglitz equilibrium" alarming={!exists} tone="cyan" />
          <DemoStat value={`${Math.round(THRESHOLD * 100)}%`} label="high-risk share needed for it" />
          <DemoStat value={`Act ${act + 1} of 3`} label="in the story" />
        </div>
        <DemoCallout>
          <strong>{current.caption}</strong> {story}
        </DemoCallout>
        <LabeledSlider
          label="Share of high-risk customers"
          value={shareHigh}
          displayValue={`${Math.round(shareHigh * 100)}%`}
          min={0.04}
          max={0.6}
          step={0.01}
          onValueChange={setShareHigh}
          tone="rose"
        />
        <Playback
          playing={playing}
          onPlayingChange={setPlaying}
          onStep={() => setAct((a) => (a + 1) % acts.length)}
          stepLabel="Next act"
          onReset={() => {
            setPlaying(false);
            setAct(0);
          }}
        />
        <DemoNote>
          Same customers as above, but with a varying share of high-risk ones (dots are drawn in proportion). X is the pooling
          contract safe customers like best among those that break even across everyone; Y slides along the safe customers’
          indifference curve to less cover and adds a small sweetener. Profits are per twenty customers.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
