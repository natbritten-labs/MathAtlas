'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  PREDICTOR_KINDS,
  attendanceSeries,
  createBar,
  playWeek,
  trustedPredictors,
  type Bar,
  type BarOptions,
  type PredictorKind,
} from '@/lib/economics/emergent-economies/el-farol';
import { Playback } from '../shared/Playback';
import { FONT, TINY, panel, series, useOnScreen, useThrottle, yTicks, type Box } from '../shared/sim';

/**
 * Inside the crowd's heads. The stacked band shows which kind of rule of
 * thumb people are trusting week by week; the scoreboard ranks the kinds by
 * followers and recent accuracy. Rules rise while they forecast well, and
 * their success is what undoes them: once many people follow the same rule,
 * they all make the same choice and the rule starts to miss. Make everyone
 * hold the same rules, or shrink the variety in the pool, and the bar lurches
 * between empty and packed.
 */

const HEIGHT = 450;
const WINDOW = 120;
const KIND_LABEL: Record<PredictorKind, string> = {
  repeat: 'same as last week',
  cycle: 'same as k weeks ago',
  mirror: 'mirror of a past week',
  average: 'average of recent weeks',
  trend: 'recent trend',
  mix: 'weighted mix',
};
const KIND_COLOR: Record<PredictorKind, string> = {
  repeat: '#f472b6',
  cycle: '#a78bfa',
  mirror: '#fb923c',
  average: '#34d399',
  trend: '#38bdf8',
  mix: '#fde68a',
};
type Speed = 'normal' | 'fast';
const RATE: Record<Speed, number> = { normal: 6, fast: 30 };
const SPEEDS = [
  { value: 'normal' as const, label: 'Normal' },
  { value: 'fast' as const, label: 'Fast' },
];

export function PredictorScoreboard() {
  const [mixes, setMixes] = useState(120);
  const [perPerson, setPerPerson] = useState(6);
  const [identical, setIdentical] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('normal');
  const [initial] = useState(() => createBar({ seed: 8 }));
  const barRef = useRef<Bar>(initial);
  /** share of people trusting each kind, one entry per week */
  const mixRef = useRef<number[][]>([]);
  const accRef = useRef(0);
  const seedRef = useRef(8);
  const [, setVersion] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const throttle = useThrottle();

  function week() {
    const bar = barRef.current;
    const w = playWeek(bar);
    const shares = PREDICTOR_KINDS.map(() => 0);
    for (let i = 0; i < bar.n; i++) shares[PREDICTOR_KINDS.indexOf(bar.pool[w.trusted[i]].kind)] += 1 / bar.n;
    mixRef.current.push(shares);
    if (mixRef.current.length > WINDOW) mixRef.current.shift();
  }

  function rebuild(opts: Partial<BarOptions>) {
    seedRef.current++;
    barRef.current = createBar({ seed: seedRef.current, mixes, perPerson, identical, ...opts });
    mixRef.current = [];
    setVersion((v) => v + 1);
    redraw();
  }

  useAnimationFrame((dt) => {
    accRef.current += dt * RATE[speed];
    while (accRef.current >= 1) {
      week();
      accRef.current -= 1;
    }
    redraw();
    throttle(dt, () => setVersion((v) => v + 1));
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const bar = barRef.current;
      const wide = width >= 620;
      const boardW = wide ? Math.min(300, width * 0.38) : width - 20;
      const left: Box = wide ? { x: 10, y: 10, w: width - boardW - 30, h: height - 20 } : { x: 10, y: 10, w: width - 20, h: height * 0.55 - 15 };
      const board: Box = wide ? { x: width - boardW - 10, y: 10, w: boardW, h: height - 20 } : { x: 10, y: height * 0.55 + 5, w: width - 20, h: height * 0.45 - 15 };
      // stacked band of trusted kinds (top) and attendance (bottom)
      const sBox: Box = { ...left, h: left.h * 0.55 - 5 };
      const aBox: Box = { ...left, y: left.y + left.h * 0.55 + 5, h: left.h * 0.45 - 5 };
      const sb = panel(ctx, sBox, 'Which kind of rule people trust', { padLeft: 30, padBottom: 10 });
      yTicks(ctx, sb, [0, 0.5, 1], 0, 1, (v) => `${Math.round(v * 100)}%`);
      const weeks = mixRef.current;
      const colW = sb.w / WINDOW;
      for (let j = 0; j < weeks.length; j++) {
        let y = sb.y + sb.h;
        for (let k = 0; k < PREDICTOR_KINDS.length; k++) {
          const h = weeks[j][k] * sb.h;
          if (h <= 0) continue;
          ctx.fillStyle = KIND_COLOR[PREDICTOR_KINDS[k]];
          ctx.fillRect(sb.x + j * colW, y - h, colW + 0.5, h);
          y -= h;
        }
      }
      const ab = panel(ctx, aBox, 'Attendance', { padLeft: 30, padBottom: 10 });
      yTicks(ctx, ab, [0, 50, 100], 0, 100, (v) => String(v));
      const cy = ab.y + ab.h - (bar.capacity / 100) * ab.h;
      ctx.strokeStyle = ECON.price;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(ab.x, cy);
      ctx.lineTo(ab.x + ab.w, cy);
      ctx.stroke();
      ctx.setLineDash([]);
      const att = attendanceSeries(bar).slice(-WINDOW);
      series(ctx, { ...ab, w: ab.w * (Math.max(1, att.length - 1) / (WINDOW - 1)) }, att, 0, 100, { color: '#e2e8f0', width: 1.75 });
      // scoreboard: followers now and recent average error, by kind
      const bb = panel(ctx, board, 'Scoreboard', { padLeft: 10, padBottom: 8 });
      const trusted = trustedPredictors(bar);
      const followers = PREDICTOR_KINDS.map(() => 0);
      for (let i = 0; i < bar.n; i++) followers[PREDICTOR_KINDS.indexOf(bar.pool[trusted[i]].kind)]++;
      const errSum = PREDICTOR_KINDS.map(() => 0);
      const errN = PREDICTOR_KINDS.map(() => 0);
      const held = new Set(bar.holdings);
      bar.pool.forEach((p, idx) => {
        if (!held.has(idx)) return;
        const k = PREDICTOR_KINDS.indexOf(p.kind);
        errSum[k] += bar.error[idx];
        errN[k]++;
      });
      const order = PREDICTOR_KINDS.map((_, k) => k).sort((a, b) => followers[b] - followers[a]);
      const rowH = Math.min(36, bb.h / PREDICTOR_KINDS.length);
      drawScreenText(ctx, 'followers · average miss', bb.x + bb.w, board.y + 8, { color: ECON.muted, align: 'right', font: TINY });
      order.forEach((k, row) => {
        const kind = PREDICTOR_KINDS[k];
        const y = bb.y + row * rowH;
        drawScreenText(ctx, KIND_LABEL[kind], bb.x, y + 2, { color: KIND_COLOR[kind], font: FONT });
        const barW = (followers[k] / bar.n) * (bb.w - 70);
        ctx.fillStyle = KIND_COLOR[kind];
        ctx.globalAlpha = 0.8;
        ctx.fillRect(bb.x, y + 17, Math.max(errN[k] ? 1 : 0, barW), 8);
        ctx.globalAlpha = 1;
        const miss = errN[k] ? (errSum[k] / errN[k]).toFixed(0) : '–';
        drawScreenText(ctx, `${followers[k]} · ${miss}`, bb.x + bb.w, y + 14, { color: ECON.text, align: 'right', font: FONT });
      });
    },
    []
  );

  const bar = barRef.current;
  const recent = attendanceSeries(bar).slice(-60);
  const mean = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : 0;
  const sd = recent.length ? Math.sqrt(recent.reduce((a, b) => a + (b - mean) ** 2, 0) / recent.length) : 0;
  const crowded = recent.filter((a) => a > bar.capacity).length;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Rules of thumb trusted by the El Farol crowd after ${bar.week} weeks. Recent attendance averages ${mean.toFixed(0)} and typically strays ${sd.toFixed(0)} from that.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={recent.length ? mean.toFixed(1) : '–'} label="average attendance, last 60 weeks" tone="amber" />
          <DemoStat value={recent.length ? `±${sd.toFixed(1)}` : '–'} label="typical swing (standard deviation)" alarming={sd > 25} />
          <DemoStat value={recent.length ? `${crowded} of ${recent.length}` : '–'} label="crowded weeks" />
        </div>
        <DemoCallout>
          {bar.week === 0 ? (
            <>Press Play and watch the colours shift: no kind of rule stays on top for long.</>
          ) : identical ? (
            <>
              Everyone holds the same rules, so everyone trusts the same one and makes the same choice: the bar is either empty
              or packed, and whichever rule they follow is always wrong. Diversity of opinion is what made the bar work.
            </>
          ) : sd > 20 ? (
            <>Too little variety: large groups trust the same rule and move together, so attendance lurches. Widen the pool.</>
          ) : (
            <>
              Followers flock to whatever rule has been forecasting well, and then their own flocking makes it miss. The mix of
              beliefs keeps changing, yet attendance stays near {bar.capacity}: an ecology of forecasts that no forecast can win.
            </>
          )}
        </DemoCallout>
        <div className="grid items-end gap-3 sm:grid-cols-3">
          <LabeledSlider
            label="Variety: weighted-mix rules in the pool"
            value={mixes}
            min={0}
            max={300}
            step={10}
            disabled={identical}
            onValueChange={(v) => {
              setMixes(v);
              rebuild({ mixes: v });
            }}
          />
          <LabeledSlider
            label="Rules held by each person"
            value={perPerson}
            min={1}
            max={12}
            step={1}
            onValueChange={(v) => {
              setPerPerson(v);
              rebuild({ perPerson: v });
            }}
          />
          <ToggleButton
            pressed={identical}
            onPressedChange={(p) => {
              setIdentical(p);
              rebuild({ identical: p });
            }}
          >
            Everyone holds the same rules
          </ToggleButton>
        </div>
        <Playback
          playing={playing}
          onPlayingChange={setPlaying}
          onStep={() => {
            week();
            setVersion((v) => v + 1);
            redraw();
          }}
          stepLabel="One week"
          onReset={() => {
            setPlaying(false);
            rebuild({});
          }}
          speed={speed}
          speeds={SPEEDS}
          onSpeedChange={setSpeed}
        />
        <DemoNote>
          The pool always contains the 20 classic rules (repeats, cycles, mirrors, averages, trends) plus the chosen number of
          weighted mixes of the last three weeks with random weights. A rule’s miss is its recent average forecast error in
          people; the scoreboard averages over the rules someone actually holds. Capacity is 60.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
