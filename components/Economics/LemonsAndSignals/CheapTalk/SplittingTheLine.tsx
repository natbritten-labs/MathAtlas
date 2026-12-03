'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { mulberry32 } from '@/lib/economics/supply-and-demand/markets';
import { actions, equilibriumLoss, maxIntervals, messageFor, partition } from '@/lib/economics/lemons-and-signals/cheap-talk';
import { Playback } from '@/components/Economics/EmergentEconomies/shared/Playback';
import { FONT, TINY, useOnScreen } from '@/components/Economics/EmergentEconomies/shared/sim';
import { BAD_TYPE, GOOD_TYPE, intervalColor } from '../shared/colors';

/**
 * An adviser sees where the truth lies on a line from 0 to 1 and tells you
 * which zone it is in; you act at the middle of that zone. He always wants
 * you to go a bit higher than the truth, by his bias. Slide the bias and
 * watch the line split into fewer, more lopsided zones; play rounds to see
 * the truth fall, the advice given, and how far your action lands from it.
 */

const HEIGHT = 330;

interface Round {
  theta: number;
  message: number;
  action: number;
  age: number;
}

export function SplittingTheLine() {
  const [bias, setBias] = useState(0.05);
  const most = maxIntervals(bias, 12);
  const [wanted, setWanted] = useState<number | 'max'>('max');
  const n = wanted === 'max' ? most : Math.min(wanted, most);
  const bounds = partition(n, bias);
  const acts = actions(bounds);
  const shownRef = useRef<number[]>(bounds);
  const roundRef = useRef<Round | null>(null);
  const statsRef = useRef({ rounds: 0, loss: 0 });
  const randRef = useRef(mulberry32(3));
  const clockRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [, setVersion] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);

  // when the number of zones changes, start each new boundary from the old one nearest in rank
  if (shownRef.current.length !== bounds.length) {
    const old = shownRef.current;
    shownRef.current = bounds.map((_, j) => old[Math.round((j * (old.length - 1)) / n)]);
    statsRef.current = { rounds: 0, loss: 0 };
  }
  const moving = shownRef.current.some((v, i) => Math.abs(v - bounds[i]) > 1e-4);

  function play() {
    const theta = randRef.current();
    const message = messageFor(theta, bounds);
    const action = acts[message];
    roundRef.current = { theta, message, action, age: 0 };
    statsRef.current.rounds++;
    statsRef.current.loss += (action - theta) ** 2;
    setVersion((v) => v + 1);
  }

  useAnimationFrame((dt) => {
    shownRef.current = shownRef.current.map((v, i) => v + (bounds[i] - v) * Math.min(1, dt * 7));
    if (roundRef.current) roundRef.current.age += dt;
    if (playing) {
      clockRef.current += dt;
      if (clockRef.current > 1.3) {
        clockRef.current = 0;
        play();
      }
    }
    redraw();
    if (!playing && !moving && (roundRef.current?.age ?? 9) > 1) setVersion((v) => v + 1);
  }, visible && (playing || moving || (roundRef.current?.age ?? 9) < 1));

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const x0 = 30;
      const x1 = width - 30;
      const lineY = 150;
      const sx = (v: number) => x0 + v * (x1 - x0);
      const shown = shownRef.current;
      // zones
      for (let i = 0; i < shown.length - 1; i++) {
        ctx.fillStyle = intervalColor(i);
        ctx.globalAlpha = 0.28;
        ctx.fillRect(sx(shown[i]), lineY - 26, sx(shown[i + 1]) - sx(shown[i]), 52);
        ctx.globalAlpha = 1;
        ctx.fillStyle = intervalColor(i);
        ctx.fillRect(sx(shown[i]) + 1, lineY - 3, sx(shown[i + 1]) - sx(shown[i]) - 2, 6);
        const mid = (shown[i] + shown[i + 1]) / 2;
        if (sx(shown[i + 1]) - sx(shown[i]) > 28) drawScreenText(ctx, `“${i + 1}”`, sx(mid), lineY + 32, { color: intervalColor(i), align: 'center', font: FONT });
        // the receiver’s action for this zone
        ctx.strokeStyle = intervalColor(i);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx(mid), lineY - 8);
        ctx.lineTo(sx(mid), lineY + 8);
        ctx.stroke();
      }
      for (const b of shown) {
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx(b), lineY - 30);
        ctx.lineTo(sx(b), lineY + 30);
        ctx.stroke();
      }
      drawScreenText(ctx, '0', sx(0), lineY + 52, { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, '1', sx(1), lineY + 52, { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, 'where the truth can be', (x0 + x1) / 2, lineY + 52, { color: ECON.muted, align: 'center', font: TINY });
      // this round
      const r = roundRef.current;
      if (r) {
        const fall = Math.min(1, r.age / 0.35);
        const ty = 40 + (lineY - 40) * fall * fall;
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(sx(r.theta), ty, 6, 0, Math.PI * 2);
        ctx.fill();
        drawScreenText(ctx, 'truth', sx(r.theta), ty - 10, { color: '#f8fafc', align: 'center', baseline: 'bottom', font: TINY });
        if (r.age > 0.35) {
          const wantX = sx(Math.min(1.3, r.theta + bias));
          ctx.strokeStyle = BAD_TYPE;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(sx(r.theta), lineY - 40);
          ctx.lineTo(wantX, lineY - 40);
          ctx.stroke();
          ctx.setLineDash([]);
          drawScreenText(ctx, 'adviser wants', wantX, lineY - 44, { color: BAD_TYPE, align: 'center', baseline: 'bottom', font: TINY });
          drawScreenText(ctx, `Adviser: “It’s in zone ${r.message + 1}.”`, x0, 16, { color: intervalColor(r.message), font: 'bold 13px ui-sans-serif, system-ui, sans-serif' });
        }
        if (r.age > 0.7) {
          const ay = lineY + 70;
          ctx.fillStyle = GOOD_TYPE;
          ctx.beginPath();
          ctx.moveTo(sx(r.action), ay - 10);
          ctx.lineTo(sx(r.action) - 7, ay + 2);
          ctx.lineTo(sx(r.action) + 7, ay + 2);
          ctx.closePath();
          ctx.fill();
          drawScreenText(ctx, `you act at ${r.action.toFixed(2)}, missing by ${Math.abs(r.action - r.theta).toFixed(2)}`, sx(r.action), ay + 6, {
            color: GOOD_TYPE,
            align: sx(r.action) < width * 0.25 ? 'left' : sx(r.action) > width * 0.75 ? 'right' : 'center',
            font: TINY,
          });
        }
      } else {
        drawScreenText(ctx, 'Press Play: the truth falls somewhere on the line, and the adviser names its zone.', x0, 16, { color: ECON.muted, font: FONT });
      }
    },
    [bias, n]
  );

  const loss = equilibriumLoss(n, bias);
  const { rounds, loss: total } = statsRef.current;
  const options = Array.from({ length: most }, (_, i) => ({ value: i + 1, label: `${i + 1}` }));

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Bias ${bias.toFixed(3)}: the line is split into ${n} zones with boundaries ${bounds.map((b) => b.toFixed(2)).join(', ')}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${n} of ${most}`} label="zones used, of the most possible" tone="cyan" />
          <DemoStat value={loss.toFixed(4)} label="your expected squared miss" />
          <DemoStat value={rounds ? (total / rounds).toFixed(4) : '—'} label={`average over ${rounds} rounds`} />
        </div>
        <DemoCallout>
          {most === 1 ? (
            <>
              With a bias of {bias.toFixed(2)} or more (a quarter of the whole range), no advice can be believed. Whatever he says,
              you ignore it and act at 0.5. This is the babbling equilibrium.
            </>
          ) : (
            <>
              With a bias of {bias.toFixed(3)} the adviser can credibly name at most {most} zones. The zones grow from left to right:
              high zones must be wide, or the adviser would always claim the zone above. Each boundary is a state where he is torn
              between the two neighbouring actions.
            </>
          )}
        </DemoCallout>
        <LabeledSlider label="Adviser’s bias" value={bias} displayValue={bias.toFixed(3)} min={0} max={0.3} step={0.005} onValueChange={setBias} tone="rose" />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Zones</span>
          <OptionGroup aria-label="Number of zones" options={[...options, { value: 0, label: 'most' }]} value={wanted === 'max' ? 0 : Math.min(wanted, most)} onValueChange={(v) => setWanted(v === 0 ? 'max' : v)} />
        </div>
        <Playback playing={playing} onPlayingChange={setPlaying} onStep={play} stepLabel="One round" onReset={() => { setPlaying(false); roundRef.current = null; statsRef.current = { rounds: 0, loss: 0 }; setVersion((v) => v + 1); redraw(); }} />
        <DemoNote>
          The truth is uniform on [0, 1]. You lose the squared distance between your action and the truth; the adviser loses the
          squared distance from the truth plus his bias. With N zones the boundaries are i/N + 2b·i(i − N). The bias slider stops
          at 0.3; at zero bias the zones can be as fine as you like (capped at 12 here).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
