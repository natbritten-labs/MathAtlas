'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { BAD, FONT, GOOD, TINY, useOnScreen, useThrottle } from '@/components/Economics/EmergentEconomies/shared/sim';
import { Playback } from '@/components/Economics/EmergentEconomies/shared/Playback';
import { DEFAULT_BANK, bankOutcome, breakEven, createBankRun, stepBankRun, waitingPayout, type BankRun, type Protection } from '@/lib/economics/bubbles-and-panics/bank-runs';
import { CASH, IMPATIENT, PANICKED, PATIENT, PROJECT } from '../shared/colors';

/**
 * A day at a Diamond–Dybvig bank. Sixty depositors live in town; a quarter
 * of them (gold) genuinely need their money today and walk to the door. The
 * rest could leave their savings where they are, and will, unless the line
 * they see, plus their own nervousness, plus the general level of panic,
 * makes them fear the bank will run out. The gauge on the right is
 * everything the bank could pay today: its cash on top of what its
 * long-term project would fetch in a fire sale. A little panic changes
 * nothing; a little more, and each nervous depositor joining the line
 * persuades the next, until the bank sells everything and shuts. Deposit
 * insurance or suspension of convertibility sends the worried home.
 */

const HEIGHT = 420;
const N = 60;
type Speed = 'normal' | 'fast';
/** ticks per second */
const RATE: Record<Speed, number> = { normal: 3, fast: 9 };
const SPEEDS = [
  { value: 'normal' as const, label: 'Normal' },
  { value: 'fast' as const, label: 'Fast' },
];
const PROTECTIONS = [
  { value: 'none' as const, label: 'No protection' },
  { value: 'insurance' as const, label: 'Deposit insurance' },
  { value: 'suspension' as const, label: 'Suspend payments' },
];

interface Layout {
  home: (i: number) => [number, number];
  queue: (j: number) => [number, number];
  door: [number, number];
  bank: { x: number; y: number; w: number; h: number };
  gauge: { x: number; y: number; w: number; h: number };
  street: number;
}

function layout(width: number, height: number): Layout {
  const street = height - 54;
  const gauge = { x: width - 38, y: 64, w: 22, h: street - 64 };
  const bw = Math.min(210, width * 0.34);
  const bank = { x: gauge.x - 22 - bw, y: 58, w: bw, h: street - 66 };
  const townW = bank.x - 30;
  const cols = 10;
  const rows = N / cols;
  const door: [number, number] = [bank.x + bw / 2, street - 10];
  return {
    home: (i) => [18 + ((i % cols) + 0.5) * (townW / cols), 62 + (Math.floor(i / cols) + 0.5) * ((street - 96) / rows)],
    queue: (j) => {
      const per = Math.max(4, Math.floor((door[0] - 24) / 12));
      return [door[0] - 14 - (j % per) * 12, street + 8 + Math.floor(j / per) * 16];
    },
    door,
    bank,
    gauge,
    street,
  };
}

export function BankDoor() {
  const [panic, setPanic] = useState(0);
  const [protection, setProtection] = useState<Protection>('none');
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('normal');
  const seedRef = useRef(3);
  const runRef = useRef<BankRun>(createBankRun({ n: N, seed: 3 }));
  const posRef = useRef<Float32Array | null>(null);
  const clockRef = useRef(0);
  const [, setVersion] = useState(0);
  const throttle = useThrottle(0.2);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const timeRef = useRef(0);

  useAnimationFrame((dt) => {
    timeRef.current += dt;
    clockRef.current += dt * RATE[speed];
    while (clockRef.current >= 1) {
      clockRef.current -= 1;
      stepBankRun(runRef.current, { panic, protection });
    }
    throttle(dt, () => setVersion((v) => v + 1));
    redraw(dt);
  }, playing && visible);

  const { canvasRef, redraw: paint } = useCanvas((ctx, width, height) => draw(ctx, width, height), [protection, panic]);
  const dtRef = useRef(0);
  function redraw(dt: number) {
    dtRef.current = dt;
    paint();
  }

  function draw(ctx: CanvasRenderingContext2D, width: number, height: number) {
    const dt = dtRef.current;
    dtRef.current = 0;
    const run = runRef.current;
    const L = layout(width, height);
    ctx.fillStyle = ECON.background;
    ctx.fillRect(0, 0, width, height);
    // street
    ctx.fillStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.fillRect(0, L.street, width, height - L.street);
    drawScreenText(ctx, 'Town', 18, 12, { color: ECON.muted, font: FONT });
    // the bank
    const { bank } = L;
    const failed = run.failed;
    const status = failed ? 'CLOSED' : run.halted ? 'PAYMENTS SUSPENDED' : run.queue.some((i) => !run.depositors[i].impatient) ? 'RUN' : 'OPEN';
    const pulse = 0.5 + 0.5 * Math.sin(timeRef.current * 6);
    const glow = failed ? BAD : status === 'RUN' ? PANICKED : run.halted ? CASH : GOOD;
    const stone = failed ? 'rgba(148, 163, 184, 0.25)' : 'rgba(226, 232, 240, 0.75)';
    ctx.save();
    ctx.strokeStyle = stone;
    ctx.fillStyle = failed ? 'rgba(148, 163, 184, 0.04)' : 'rgba(226, 232, 240, 0.05)';
    ctx.lineWidth = 1.5;
    // pediment
    ctx.beginPath();
    ctx.moveTo(bank.x - 8, bank.y + 34);
    ctx.lineTo(bank.x + bank.w / 2, bank.y);
    ctx.lineTo(bank.x + bank.w + 8, bank.y + 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // columns
    const colTop = bank.y + 40;
    const colBottom = bank.y + bank.h - 10;
    const dw = Math.min(46, bank.w * 0.26);
    const roomy = (bank.w - 20) / 3 - 12 > dw + 4;
    for (let c = 0; c < 4; c++) {
      if (!roomy && (c === 1 || c === 2)) continue;
      const cx = bank.x + 10 + (c * (bank.w - 20)) / 3;
      ctx.strokeRect(cx - 6, colTop, 12, colBottom - colTop);
    }
    ctx.strokeRect(bank.x - 4, colTop - 6, bank.w + 8, 6);
    ctx.strokeRect(bank.x - 8, colBottom, bank.w + 16, 5);
    ctx.strokeRect(bank.x - 12, colBottom + 5, bank.w + 24, 5);
    // door
    const dh = (colBottom - colTop) * 0.62;
    ctx.fillStyle = failed ? 'rgba(244, 63, 94, 0.18)' : run.halted ? 'rgba(251, 191, 36, 0.15)' : 'rgba(253, 230, 138, 0.12)';
    ctx.fillRect(L.door[0] - dw / 2, colBottom - dh, dw, dh);
    ctx.strokeRect(L.door[0] - dw / 2, colBottom - dh, dw, dh);
    if (failed) {
      ctx.strokeStyle = BAD;
      ctx.beginPath();
      ctx.moveTo(L.door[0] - dw / 2, colBottom - dh);
      ctx.lineTo(L.door[0] + dw / 2, colBottom);
      ctx.moveTo(L.door[0] + dw / 2, colBottom - dh);
      ctx.lineTo(L.door[0] - dw / 2, colBottom);
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = status === 'RUN' ? 10 + 14 * pulse : 12;
    drawScreenText(ctx, 'BANK', bank.x + bank.w / 2, bank.y + 14, { color: failed ? 'rgba(148, 163, 184, 0.6)' : ECON.text, align: 'center', font: 'bold 13px ui-sans-serif, system-ui, sans-serif' });
    drawScreenText(ctx, status, bank.x + bank.w / 2, colTop + 14, { color: glow, align: 'center', font: 'bold 12px ui-sans-serif, system-ui, sans-serif' });
    ctx.restore();
    // liquidity gauge: cash on top of fire-sale value of the project
    const { gauge } = L;
    const b = run.b;
    const full = N * (b.reserves + (1 - b.reserves) * b.L);
    const cashH = (run.cash / full) * gauge.h;
    const projH = ((run.invested * b.L) / full) * gauge.h;
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.4)';
    ctx.strokeRect(gauge.x + 0.5, gauge.y + 0.5, gauge.w, gauge.h);
    ctx.fillStyle = PROJECT;
    ctx.globalAlpha = 0.7;
    ctx.fillRect(gauge.x + 2, gauge.y + gauge.h - projH, gauge.w - 3, projH);
    ctx.fillStyle = CASH;
    ctx.fillRect(gauge.x + 2, gauge.y + gauge.h - projH - cashH, gauge.w - 3, cashH);
    ctx.globalAlpha = 1;
    // what the people in line are owed
    const owed = (run.queue.length * b.r1) / full;
    if (owed > 0) {
      const y = gauge.y + gauge.h - Math.min(1.05, owed) * gauge.h;
      ctx.strokeStyle = PANICKED;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gauge.x - 6, y);
      ctx.lineTo(gauge.x + gauge.w + 4, y);
      ctx.stroke();
      drawScreenText(ctx, 'line', gauge.x - 8, y, { color: PANICKED, align: 'right', baseline: 'middle', font: TINY });
    }
    drawScreenText(ctx, 'can pay', gauge.x + gauge.w / 2, gauge.y - 26, { color: ECON.muted, align: 'center', font: TINY });
    drawScreenText(ctx, 'today', gauge.x + gauge.w / 2, gauge.y - 14, { color: ECON.muted, align: 'center', font: TINY });
    // depositors glide toward where their state puts them
    if (!posRef.current) {
      posRef.current = new Float32Array(N * 2);
      for (let i = 0; i < N; i++) [posRef.current[2 * i], posRef.current[2 * i + 1]] = L.home(i);
    }
    const pos = posRef.current;
    const qIndex = new Map(run.queue.map((i, j) => [i, j]));
    // a plain redraw (resize, slider) leaves everyone where they are
    const k = 1 - Math.exp(-dt * 6);
    for (let i = 0; i < N; i++) {
      const d = run.depositors[i];
      const j = qIndex.get(i);
      const [tx, ty] = j !== undefined ? L.queue(j) : L.home(i);
      pos[2 * i] += (tx - pos[2 * i]) * k;
      pos[2 * i + 1] += (ty - pos[2 * i + 1]) * k;
      const x = pos[2 * i];
      const y = pos[2 * i + 1];
      const color = d.state === 'refused' ? BAD : d.impatient ? IMPATIENT : d.state === 'queue' ? PANICKED : d.state === 'paid' ? PANICKED : PATIENT;
      person(ctx, x, y, color, d.state === 'paid' || d.state === 'refused' ? 0.75 : 1);
      if (d.state === 'paid') {
        ctx.fillStyle = CASH;
        ctx.beginPath();
        ctx.arc(x + 6, y - 9, 2.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.state === 'refused') {
        drawScreenText(ctx, '✕', x + 7, y - 10, { color: BAD, align: 'center', baseline: 'middle', font: TINY });
      }
    }
    drawScreenText(ctx, '● needs money today   ● can wait   ● panicked   ● paid', 18, height - 16, { color: ECON.muted, font: TINY });
    // colour the legend's dots
    ctx.font = TINY;
    const parts = ['● needs money today   ', '● can wait   ', '● panicked   ', '● paid'];
    const cols = [IMPATIENT, PATIENT, PANICKED, CASH];
    let lx = 18;
    parts.forEach((p, idx) => {
      drawScreenText(ctx, '●', lx, height - 16, { color: cols[idx], font: TINY });
      lx += ctx.measureText(p).width;
    });
  }

  const run = runRef.current;
  const inLine = run.queue.length;
  const impatientLeft = run.depositors.some((d) => d.impatient && (d.state === 'home' || d.state === 'queue'));
  const patientWithdrawn = run.depositors.filter((d) => !d.impatient && (d.state === 'paid' || d.state === 'queue')).length;
  const fStar = breakEven(DEFAULT_BANK);
  const canPay = run.cash + run.invested * run.b.L;

  function reset() {
    seedRef.current++;
    runRef.current = createBankRun({ n: N, seed: seedRef.current });
    posRef.current = null;
    clockRef.current = 0;
    setVersion((v) => v + 1);
  }

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`A bank and ${N} depositors. ${run.paid} paid, ${inLine} in line. ${
            run.failed ? 'The bank has failed.' : run.halted ? 'Payments are suspended.' : patientWithdrawn > 0 ? `${patientWithdrawn} patient depositors have joined the run.` : 'No patient depositor has withdrawn.'
          }`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={run.paid} label="paid out" tone="amber" />
          <DemoStat value={inLine} label="in line" alarming={patientWithdrawn > 0} />
          <DemoStat value={canPay.toFixed(1)} label="could still pay today" tone="teal" />
          <DemoStat
            value={run.failed ? 'failed' : run.halted ? 'suspended' : impatientLeft || inLine ? 'open' : `${waitingPayout(run).toFixed(2)}`}
            label={run.failed || run.halted || impatientLeft || inLine ? 'bank' : 'tomorrow, per patient saver'}
            alarming={run.failed}
            tone="emerald"
          />
        </div>
        <DemoCallout>
          {run.failed ? (
            <>
              The bank has sold its project at 60 cents on the dollar and still could not pay the line. It was sound: had only
              the {Math.round(DEFAULT_BANK.pi * 100)}% who needed cash come, everyone who waited would have received{' '}
              {bankOutcome(DEFAULT_BANK, DEFAULT_BANK.pi).wait.toFixed(2)} tomorrow for every 1 deposited. The run made its own prophecy come true. Reset and try
              deposit insurance.
            </>
          ) : run.halted ? (
            <>
              The bank paid out exactly what the impatient need, then stopped. The run is pointless now: whoever waits is sure
              to be paid in full tomorrow. The cost is that anyone who truly needed cash and arrived late is turned away.
            </>
          ) : protection === 'insurance' ? (
            <>
              Deposits are insured, so a patient depositor gets their money whatever the others do. No one has a reason to
              queue, and the bank never has to sell anything. The insurance costs nothing because it is never used.
            </>
          ) : patientWithdrawn > 0 ? (
            <>
              {patientWithdrawn} depositors who don’t need their money are in line or already paid. Each one makes the line
              longer, which makes the next nervous person fear the worst. Once more than about {Math.round(fStar * 100)}% of
              deposits are withdrawn, waiting really is worse than running.
            </>
          ) : run.tick === 0 ? (
            <>Press Play to open the bank for the day. Then slowly raise the panic.</>
          ) : (
            <>
              Only those who need their cash are coming. Patient depositors see a short line and stay home, and the bank pays
              from its cash reserve without selling anything. Raise the panic slowly and watch for the moment it tips.
            </>
          )}
        </DemoCallout>
        <LabeledSlider
          label="Panic: how many more withdrawals people fear than they see"
          value={panic}
          displayValue={`+${Math.round(panic * 100)} points`}
          min={0}
          max={0.2}
          step={0.01}
          tone="rose"
          onValueChange={setPanic}
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Policy</span>
          <OptionGroup options={PROTECTIONS} value={protection} onValueChange={setProtection} aria-label="Policy" />
        </div>
        <Playback
          playing={playing}
          onPlayingChange={setPlaying}
          onStep={() => {
            stepBankRun(runRef.current, { panic, protection });
            setVersion((v) => v + 1);
            redraw(0.2);
          }}
          stepLabel="One tick"
          onReset={() => {
            setPlaying(false);
            reset();
          }}
          resetLabel="New day"
          speed={speed}
          speeds={SPEEDS}
          onSpeedChange={setSpeed}
        />
        <DemoNote>
          Illustrative numbers: each deposit is 1, a quarter of depositors need cash today, the bank keeps 0.275 in cash and
          invests the rest in a project returning 1.5 tomorrow or 0.6 if sold today, and promises 1.1 on demand. Each patient
          depositor joins the line if the share they expect to withdraw, plus the panic, plus their own nervousness, passes the
          break-even {Math.round(fStar * 100)}%.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function person(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y - 6, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x - 3, y - 2, 6, 9, 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}
