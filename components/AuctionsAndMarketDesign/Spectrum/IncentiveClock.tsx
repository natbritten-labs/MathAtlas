'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { TINY } from '@/components/EmergentEconomies/shared/sim';
import { fillLabel } from '../Reserve/chart';
import {
  interferenceGraph,
  makeStations,
  repack,
  runReverseClock,
  startReverseClock,
  tickReverseClock,
  type ClockState,
} from '@/lib/auctions-and-market-design/spectrum';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK, SERIES, dollars } from '../shared/ink';

/**
 * The reverse clock of the FCC's 2016–17 incentive auction, in miniature.
 * Twenty-two TV stations; stations joined by a line interfere and cannot
 * share a channel. The clock offers every station money to go off air,
 * falling round by round. A station whose offer drops below what staying
 * on air is worth declines and stays, provided it can still be fitted into
 * the channels left after the clearing target. Once a station can no longer
 * fit, its offer freezes and it is bought.
 */

const COUNT = 22;
const RADIUS = 0.27;
const TOTAL_CHANNELS = 6;
const STEP = 0.01;

export function IncentiveClock() {
  const [channels, setChannels] = useState(3);
  const [layout, setLayout] = useState(5);
  const stations = useMemo(() => makeStations(mulberry32(layout * 7 + 1), COUNT), [layout]);
  const graph = useMemo(() => interferenceGraph(stations, RADIUS), [stations]);
  const [state, setState] = useState<ClockState>(() => startReverseClock(stations));
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setState(startReverseClock(stations));
    setPlaying(false);
  }, [stations, channels]);

  const done = !state.status.includes('bidding');
  const clock = useRef(0);
  useAnimationFrame((dt) => {
    clock.current += dt;
    if (clock.current < 0.05) return;
    clock.current = 0;
    setState((s) => (s.status.includes('bidding') ? tickReverseClock(stations, graph, channels, s, STEP) : s));
  }, playing && !done);

  useEffect(() => {
    if (done && playing) setPlaying(false);
  }, [done, playing]);

  const onAir = state.status.flatMap((x, i) => (x === 'on-air' ? [i] : []));
  const assignment = useMemo(() => repack(onAir, graph, channels), [onAir.join(','), graph, channels]); // eslint-disable-line react-hooks/exhaustive-deps
  const bought = state.status.filter((x) => x === 'frozen').length;
  const cost = state.payment.reduce((a, b) => a + b, 0);
  const finalCost = useMemo(() => {
    const out: number[] = [];
    for (let c = 1; c <= TOTAL_CHANNELS; c++) out.push(runReverseClock(stations, graph, c, STEP).payment.reduce((a, b) => a + b, 0));
    return out;
  }, [stations, graph]);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const pad = 18;
      const mapH = height - 40;
      const sx = (x: number) => pad + x * (width - 2 * pad);
      const sy = (y: number) => 30 + y * (mapH - 20);
      drawScreenText(ctx, `Clock price: ${Math.round(state.base * 100)}% of the opening offers`, 10, 8, { color: INK.price, font: 'bold 13px ui-sans-serif, system-ui, sans-serif' });
      // interference edges
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 1;
      graph.forEach((nbrs, i) =>
        nbrs.forEach((j) => {
          if (j < i) return;
          ctx.beginPath();
          ctx.moveTo(sx(stations[i].x), sy(stations[i].y));
          ctx.lineTo(sx(stations[j].x), sy(stations[j].y));
          ctx.stroke();
        })
      );
      stations.forEach((st, i) => {
        const x = sx(st.x);
        const y = sy(st.y);
        const r = 7 + 5 * (st.volume - 0.5);
        const status = state.status[i];
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        if (status === 'on-air') {
          const ch = assignment?.get(i) ?? 0;
          ctx.fillStyle = SERIES[ch % SERIES.length];
          ctx.fill();
          fillLabel(ctx, `${ch + 1}`, x, y, { color: INK.background, font: 'bold 10px ui-sans-serif, system-ui, sans-serif' });
        } else if (status === 'frozen') {
          ctx.fillStyle = INK.you;
          ctx.fill();
          fillLabel(ctx, '$', x, y, { color: INK.background, font: 'bold 11px ui-sans-serif, system-ui, sans-serif' });
          drawScreenText(ctx, `${dollars(state.payment[i])}m`, x, y + r + 2, { color: INK.you, align: 'center', font: TINY });
        } else {
          ctx.strokeStyle = INK.muted;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          drawScreenText(ctx, `${dollars(state.base * st.volume)}`, x, y + r + 2, { color: INK.muted, align: 'center', font: TINY });
        }
      });
      drawScreenText(ctx, width < 560 ? 'grey: bidding · numbered: on air · amber: bought' : 'grey: still bidding · numbered: on air, on that channel · amber: bought off air', 10, height - 16, { color: INK.muted, font: TINY });
    },
    [state, stations, graph, assignment]
  );

  const cleared = TOTAL_CHANNELS - channels;
  let story;
  if (state.base === 1) {
    story = (
      <>
        {cleared} of {TOTAL_CHANNELS} channels are to be cleared, so the stations that stay on air must fit into {channels}. Every
        station starts with a generous offer, bigger for bigger stations. Press Play.
      </>
    );
  } else if (!done) {
    story = (
      <>
        As the offers fall, stations that value broadcasting more than the offer drop out and are given a channel. Each time, the
        auction checks by exact graph colouring that everyone still on air fits. {bought > 0 ? `${bought} station${bought > 1 ? 's' : ''} could no longer fit and ${bought > 1 ? 'have' : 'has'} been frozen and bought.` : ''}
      </>
    );
  } else {
    story = (
      <>
        Done. {bought} station{bought === 1 ? '' : 's'} bought for {dollars(cost, 1)}m in total; {onAir.length} stay on air in{' '}
        {channels} channel{channels === 1 ? '' : 's'}. Clearing one more channel would cost {channels > 1 ? `${dollars(finalCost[channels - 2], 1)}m` : 'more than there is'};
        clearing one fewer, {channels < TOTAL_CHANNELS ? `${dollars(finalCost[channels], 1)}m` : 'nothing'}.
      </>
    );
  }

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 380 }} role="img" aria-label={`${bought} stations bought, ${onAir.length} on air in ${channels} channels.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${bought}`} label="stations bought off air" tone="amber" />
          <DemoStat value={`${dollars(cost, 1)}m`} label="paid to broadcasters so far" />
          <DemoStat value={`${onAir.length}`} label="stations repacked on air" tone="emerald" />
        </div>
        <DemoCallout>{story}</DemoCallout>
        <LabeledSlider
          label="Channels left for TV after clearing"
          value={channels}
          displayValue={`${channels} of ${TOTAL_CHANNELS}`}
          min={1}
          max={TOTAL_CHANNELS}
          step={1}
          onValueChange={setChannels}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (done ? (setState(startReverseClock(stations)), setPlaying(true)) : setPlaying(!playing))}>
            {playing ? 'Pause' : done ? 'Run again' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => setState((s) => (s.status.includes('bidding') ? tickReverseClock(stations, graph, channels, s, STEP) : s))} disabled={done}>
            One tick
          </ActionButton>
          <ActionButton onClick={() => setState(runReverseClock(stations, graph, channels, STEP))} disabled={done}>
            Skip to the end
          </ActionButton>
          <ActionButton onClick={() => setLayout((l) => l + 1)}>New map</ActionButton>
        </div>
        <DemoNote>
          Offers are the clock price times a station’s “volume” (its size, shown by the circle); the current offer, in millions of
          dollars, is shown under each grey station. Values are random. Feasibility is checked by exact backtracking search over channel
          assignments; the real auction checked millions of such problems with SAT solvers.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
