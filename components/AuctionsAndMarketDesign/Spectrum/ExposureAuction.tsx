'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { FONT, TINY, panel } from '@/components/EmergentEconomies/shared/sim';
import { runSaa, type Holder } from '@/lib/auctions-and-market-design/spectrum';
import { INK, dollars } from '../shared/ink';
import { axes, line, niceTicks, xy } from '../Reserve/chart';

/**
 * A simultaneous ascending auction for two regional licences, A and B.
 * A national bidder (amber) values the pair at $160 million but one licence
 * alone at only $30 million. Two local bidders (sky) each want one licence.
 * Prices rise round by round on every licence where someone is outbid.
 */

const SINGLE = 0.3;
const PAIR = 1.6;
const INC = 0.02;

const holderColor = (h: Holder) => (h === 'national' ? INK.you : h === 'local' ? INK.rival : INK.muted);
const m = (v: number) => `${dollars(v)}m`;

export function ExposureAuction() {
  const [limit, setLimit] = useState(1.6);
  const [localA, setLocalA] = useState(0.4);
  const [localB, setLocalB] = useState(1.3);
  const [shown, setShown] = useState(0);
  const [playing, setPlaying] = useState(false);
  const run = useMemo(() => runSaa({ single: SINGLE, pair: PAIR, localA, localB, limit, increment: INC }), [limit, localA, localB]);
  const total = run.rounds.length;
  const k = Math.min(shown, total - 1);
  const s = run.rounds[k];
  const done = k >= total - 1;

  useEffect(() => {
    setShown(0);
    setPlaying(false);
  }, [limit, localA, localB]);

  const clock = useRef(0);
  useAnimationFrame((dt) => {
    clock.current += dt;
    if (clock.current > 0.06) {
      clock.current = 0;
      setShown((x) => Math.min(total - 1, x + 1));
    }
  }, playing);

  useEffect(() => {
    if (done && playing) setPlaying(false);
  }, [done, playing]);

  const yMax = Math.max(1.8, limit, localA, localB) * 1.05;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const cardW = (width - 24) / 2;
      (['A', 'B'] as const).forEach((lic, i) => {
        const price = lic === 'A' ? s.priceA : s.priceB;
        const holder = lic === 'A' ? s.holderA : s.holderB;
        const box = panel(ctx, { x: 8 + i * (cardW + 8), y: 8, w: cardW, h: 86 }, `Licence ${lic}`, { padLeft: 10, padBottom: 6 });
        drawScreenText(ctx, m(price), box.x, box.y + 4, { color: INK.price, font: 'bold 20px ui-sans-serif, system-ui, sans-serif' });
        drawScreenText(ctx, holder === null ? 'no bids yet' : holder === 'national' ? 'held by the national bidder' : `held by local ${lic}`, box.x, box.y + 34, {
          color: holderColor(holder),
          font: FONT,
        });
      });
      const b = panel(ctx, { x: 8, y: 102, w: width - 16, h: height - 110 }, 'Prices round by round', { padLeft: 46, padBottom: 26 });
      const p = xy(b, 0, Math.max(10, total - 1), 0, yMax);
      axes(ctx, p, niceTicks(0, Math.max(10, total - 1), 5), niceTicks(0, yMax, 4), (v) => `${v}`, (v) => m(v), { xLabel: 'round' });
      // reference lines
      const refs: [number, string, string][] = [
        [limit, INK.you, `national limit for A + B ${m(limit)}`],
        [localA, INK.rival, `local A’s value ${m(localA)}`],
        [localB, INK.rival, `local B’s value ${m(localB)}`],
      ];
      refs.sort((x, y) => y[0] - x[0]);
      let lastY = -100;
      for (const [v, c, label] of refs) {
        const y = p.sy(v);
        ctx.strokeStyle = c;
        ctx.setLineDash([3, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.box.x, y);
        ctx.lineTo(p.box.x + p.box.w, y);
        ctx.stroke();
        ctx.setLineDash([]);
        const ly = Math.max(y - 13, lastY + 12);
        drawScreenText(ctx, label, p.box.x + p.box.w - 4, ly, { color: c, align: 'right', font: TINY });
        lastY = ly;
      }
      const upto = run.rounds.slice(0, k + 1);
      line(ctx, p, upto.map((r, i) => [i, r.priceA] as [number, number]), INK.price, { width: 2.25 });
      line(ctx, p, upto.map((r, i) => [i, r.priceB] as [number, number]), INK.supply, { width: 2.25 });
      line(ctx, p, upto.map((r, i) => [i, r.priceA + r.priceB] as [number, number]), INK.you, { width: 1.5, dash: [6, 3] });
      if (k > 0) {
        drawScreenText(ctx, 'A', p.sx(k) + 4, p.sy(s.priceA) - 6, { color: INK.price, font: TINY });
        drawScreenText(ctx, 'B', p.sx(k) + 4, p.sy(s.priceB) - 6, { color: INK.supply, font: TINY });
        drawScreenText(ctx, 'A + B', p.sx(k) + 4, p.sy(s.priceA + s.priceB) - 6, { color: INK.you, font: TINY });
      }
    },
    [s, k, total, run, limit, localA, localB, yMax]
  );

  let story;
  if (k === 0) {
    story = (
      <>
        The national bidder needs both licences: together they are worth {m(PAIR)} to her, one alone only {m(SINGLE)}. To win the
        pair she must outbid both locals. Press Play.
      </>
    );
  } else if (!done) {
    story = <>Round {k}: anyone outbid on a licence raises it by {m(INC)}. Watch for the moment one local gives up and the other does not.</>;
  } else if (run.exposed) {
    story = (
      <>
        Exposed. The national bidder chased the pair to her limit, but local {s.holderA === 'local' ? 'A' : 'B'} outlasted her. She is
        stuck with one licence at {m(s.holderA === 'national' ? s.priceA : s.priceB)}, worth only {m(SINGLE)} to her alone: a loss
        of {m(-run.nationalProfit)}.
      </>
    );
  } else if (s.holderA === 'national' && s.holderB === 'national') {
    story = <>She won both licences for {m(s.priceA + s.priceB)} and keeps {m(run.nationalProfit)}. Raise local B’s value to see the risk she ran.</>;
  } else if (s.holderA === 'local' && s.holderB === 'local') {
    story = (
      <>
        The locals won both. {run.welfare < run.bestWelfare - 1e-9 ? `That wastes ${m(run.bestWelfare - run.welfare)}: the pair was worth more to the national bidder, but her limit was too cautious.` : 'Here that is the efficient outcome.'}
      </>
    );
  } else {
    story = <>She holds one licence and made {m(run.nationalProfit)}.</>;
  }

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 380 }} role="img" aria-label={`Round ${k}: licence A ${m(s.priceA)}, licence B ${m(s.priceB)}.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={done ? m(run.nationalProfit) : '—'} label="national bidder’s profit" tone="amber" alarming={done && run.nationalProfit < 0} />
          <DemoStat value={done ? m(run.welfare) : '—'} label="value created" />
          <DemoStat value={m(run.bestWelfare)} label="best possible value" tone="emerald" />
        </div>
        <DemoCallout>{story}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="National bidder’s limit for A + B" value={limit} displayValue={m(limit)} min={0} max={2} step={0.02} onValueChange={setLimit} />
          <LabeledSlider label="Local A’s value" value={localA} displayValue={m(localA)} min={0} max={1.6} step={0.02} onValueChange={setLocalA} tone="cyan" />
          <LabeledSlider label="Local B’s value" value={localB} displayValue={m(localB)} min={0} max={1.6} step={0.02} onValueChange={setLocalB} tone="cyan" />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (done ? (setShown(0), setPlaying(true)) : setPlaying(!playing))}>
            {playing ? 'Pause' : done ? 'Replay' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => setShown((x) => Math.min(total - 1, x + 1))} disabled={done}>
            One round
          </ActionButton>
          <ActionButton onClick={() => setShown(total - 1)} disabled={done}>
            Skip to the end
          </ActionButton>
        </div>
        <DemoNote>
          Locals bid straightforwardly: if outbid, they raise the price by the increment while it stays within their value. The
          national bidder raises any licence she is not winning while the total of both prices stays within her limit. Standing high
          bids are binding, so when she stops she keeps whatever she is winning.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
