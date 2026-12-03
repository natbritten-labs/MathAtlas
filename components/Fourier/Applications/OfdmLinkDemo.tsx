'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { INK, useCanvas } from '@/components/Calculus/shared/plot';
import { useLoop } from '@/components/Fourier/shared/kit';
import { BITS_PER_SYMBOL, constellation, simulateLink, type Modulation } from '@/lib/fourier/ofdm';

/**
 * An OFDM radio link in five panels: the bits of one symbol, the
 * constellation point each subcarrier carries, the time signal made by an
 * inverse FFT (with its cyclic prefix), the same signal after an echo and
 * noise, and the receiver's constellation after the FFT.
 */

const SYMBOLS = 40;
const ECHO_DELAY = 3;
const ECHO_GAIN = 0.55;

const FONT = '11px ui-sans-serif, system-ui, sans-serif';

function title(ctx: CanvasRenderingContext2D, text: string, step: number) {
  ctx.font = FONT;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#a78bfa';
  ctx.fillText(`${step}`, 8, 6);
  ctx.fillStyle = INK.text;
  ctx.fillText(text, 22, 6);
}

export function OfdmLinkDemo() {
  const [modulation, setModulation] = useState<Modulation>('qpsk');
  const [subcarriers, setSubcarriers] = useState(16);
  const [snrDb, setSnrDb] = useState(18);
  const [echo, setEcho] = useState(false);
  const [prefixOn, setPrefixOn] = useState(true);
  const [equalize, setEqualize] = useState(true);
  const [seed, setSeed] = useState(1);
  const [shown, setShown] = useState(1); // symbols sent so far in this frame
  const [playing, setPlaying] = useState(true);
  const frameRef = useRef<HTMLDivElement>(null);

  const prefix = prefixOn ? subcarriers / 4 : 0;
  const frame = useMemo(
    () =>
      simulateLink({
        modulation,
        subcarriers,
        prefix,
        snrDb: snrDb >= 40 ? Infinity : snrDb,
        echoDelay: echo ? ECHO_DELAY : 0,
        echoGain: ECHO_GAIN,
        equalize,
        symbols: SYMBOLS,
        seed,
      }),
    [modulation, subcarriers, prefix, snrDb, echo, equalize, seed],
  );
  const k = BITS_PER_SYMBOL[modulation];
  const current = shown - 1;
  const n = subcarriers;
  const len = n + prefix;

  const shownRef = useRef(shown);
  shownRef.current = shown;
  const carry = useRef(0);
  useLoop(frameRef, playing, (dt) => {
    carry.current += dt * 3;
    if (carry.current < 1) return;
    carry.current -= 1;
    if (shownRef.current >= SYMBOLS) {
      setSeed((s) => s + 1);
      setShown(1);
    } else setShown(shownRef.current + 1);
  });

  // bit errors among the symbols sent so far
  let errors = 0;
  for (let i = 0; i < shown * n * k; i++) if (frame.bits[i] !== frame.decoded[i]) errors++;
  const ber = errors / (shown * n * k);

  // 1: bits, grouped by subcarrier
  const { canvasRef: bitsCanvas } = useCanvas(
    (ctx, w, h) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      title(ctx, `Bits: ${n * k} per symbol, ${k} per subcarrier`, 1);
      const cols = n;
      const cw = w / cols;
      const top = 26;
      const ch = Math.min(18, (h - top - 8) / k);
      for (let c = 0; c < n; c++) {
        for (let b = 0; b < k; b++) {
          const idx = (current * n + c) * k + b;
          const bit = frame.bits[idx];
          const wrong = frame.decoded[idx] !== bit;
          ctx.fillStyle = bit ? '#e2e8f0' : '#1e293b';
          ctx.fillRect(c * cw + 1, top + b * ch + 1, cw - 2, ch - 2);
          if (wrong) {
            ctx.strokeStyle = '#f43f5e';
            ctx.lineWidth = 2;
            ctx.strokeRect(c * cw + 2, top + b * ch + 2, cw - 4, ch - 4);
          }
        }
      }
    },
    [frame, current, n, k],
  );

  // 2: each subcarrier's constellation point, as I and Q stems
  const { canvasRef: subCanvas } = useCanvas(
    (ctx, w, h) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      title(ctx, 'Subcarriers: one point each (I up, Q down)', 2);
      const top = 26;
      const mid = top + (h - top) / 2;
      const amp = (h - top) / 2 - 6;
      const cw = w / n;
      ctx.strokeStyle = INK.gridStrong;
      ctx.beginPath();
      ctx.moveTo(0, mid + 0.5);
      ctx.lineTo(w, mid + 0.5);
      ctx.stroke();
      for (let c = 0; c < n; c++) {
        const z = frame.tx[current * n + c];
        const x = c * cw + cw / 2;
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x - cw * 0.3, mid, cw * 0.28, -z.re * amp);
        ctx.fillStyle = '#f472b6';
        ctx.fillRect(x + cw * 0.02, mid, cw * 0.28, z.im * amp);
      }
    },
    [frame, current, n],
  );

  // 3 and 4: time signal before and after the channel
  const drawTime = (ctx: CanvasRenderingContext2D, w: number, h: number, after: boolean) => {
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, w, h);
    title(ctx, after ? `Channel: ${echo ? 'echo + ' : ''}noise at ${snrDb >= 40 ? '∞' : snrDb} dB` : 'Inverse FFT → time signal (real part)', after ? 4 : 3);
    const top = 26;
    const mid = top + (h - top) / 2;
    const amp = (h - top) / 2 / 2.6;
    // show the current symbol with a little of its neighbours
    const start = Math.max(0, current * len - 4);
    const end = Math.min(frame.txTime.re.length, (current + 1) * len + 4);
    const sx = (i: number) => ((i - start) / (end - start - 1)) * w;
    if (prefix > 0) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
      ctx.fillRect(sx(current * len), top, sx(current * len + prefix) - sx(current * len), h - top);
      ctx.fillStyle = '#fbbf24';
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.fillText('prefix', sx(current * len) + 3, h - 14);
    }
    ctx.strokeStyle = 'rgba(148,163,184,0.3)';
    ctx.beginPath();
    ctx.moveTo(sx(current * len), top);
    ctx.lineTo(sx(current * len), h);
    ctx.moveTo(sx((current + 1) * len), top);
    ctx.lineTo(sx((current + 1) * len), h);
    ctx.stroke();
    const plot = (data: Float64Array, color: string, width: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let i = start; i < end; i++) (i === start ? ctx.moveTo : ctx.lineTo).call(ctx, sx(i), mid - data[i] * amp);
      ctx.stroke();
    };
    if (after) {
      plot(frame.txTime.re, 'rgba(56, 189, 248, 0.35)', 1.25);
      plot(frame.rxTime.re, '#f8fafc', 1.5);
    } else plot(frame.txTime.re, '#38bdf8', 1.75);
  };
  const { canvasRef: txCanvas } = useCanvas((ctx, w, h) => drawTime(ctx, w, h, false), [frame, current, len, prefix]);
  const { canvasRef: rxCanvas } = useCanvas((ctx, w, h) => drawTime(ctx, w, h, true), [frame, current, len, prefix, echo, snrDb]);

  // 5: received constellation
  const ideal = useMemo(() => constellation(modulation), [modulation]);
  const { canvasRef: constCanvas } = useCanvas(
    (ctx, w, h) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      title(ctx, 'FFT → received points', 5);
      const top = 24;
      const size = Math.min(w, h - top) - 12;
      const cx = w / 2;
      const cy = top + (h - top) / 2;
      const scale = size / 2 / 1.7;
      ctx.strokeStyle = INK.gridStrong;
      ctx.beginPath();
      ctx.moveTo(cx - size / 2, cy);
      ctx.lineTo(cx + size / 2, cy);
      ctx.moveTo(cx, cy - size / 2);
      ctx.lineTo(cx, cy + size / 2);
      if (modulation === '16qam') {
        const d = (2 / Math.sqrt(10)) * scale;
        for (const o of [-d, d]) {
          ctx.moveTo(cx + o, cy - size / 2);
          ctx.lineTo(cx + o, cy + size / 2);
          ctx.moveTo(cx - size / 2, cy + o);
          ctx.lineTo(cx + size / 2, cy + o);
        }
      }
      ctx.stroke();
      for (let s = 0; s < shown; s++) {
        const fresh = s === current;
        for (let c = 0; c < n; c++) {
          const i = s * n + c;
          const z = frame.rx[i];
          let wrong = false;
          for (let b = 0; b < k; b++) if (frame.bits[i * k + b] !== frame.decoded[i * k + b]) wrong = true;
          ctx.fillStyle = wrong ? 'rgba(244, 63, 94, 0.85)' : fresh ? '#f8fafc' : 'rgba(52, 211, 153, 0.55)';
          const px = cx + Math.max(-1.7, Math.min(1.7, z.re)) * scale;
          const py = cy - Math.max(-1.7, Math.min(1.7, z.im)) * scale;
          ctx.beginPath();
          ctx.arc(px, py, fresh ? 3 : 1.8, 0, 2 * Math.PI);
          ctx.fill();
        }
      }
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 1.5;
      for (const { point } of ideal) {
        ctx.beginPath();
        ctx.arc(cx + point.re * scale, cy - point.im * scale, 6, 0, 2 * Math.PI);
        ctx.stroke();
      }
    },
    [frame, shown, current, n, k, ideal, modulation],
  );

  const panel = 'w-full rounded-md bg-[#0a0a1a]';

  return (
    <DemoFrame>
      <div ref={frameRef} className="grid gap-2 bg-[#0a0a1a] p-2 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="grid gap-2">
          <canvas ref={bitsCanvas} className={`${panel} h-[96px]`} role="img" aria-label="Bits of the current symbol" />
          <canvas ref={subCanvas} className={`${panel} h-[96px]`} role="img" aria-label="Subcarrier values" />
          <canvas ref={txCanvas} className={`${panel} h-[110px]`} role="img" aria-label="Transmitted time signal" />
          <canvas ref={rxCanvas} className={`${panel} h-[110px]`} role="img" aria-label="Received time signal" />
        </div>
        <canvas ref={constCanvas} className={`${panel} h-[300px] md:h-full md:min-h-[300px]`} role="img" aria-label="Received constellation" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Modulation"
            options={[
              { value: 'qpsk' as const, label: 'QPSK (2 bits)' },
              { value: '16qam' as const, label: '16-QAM (4 bits)' },
            ]}
            value={modulation}
            onValueChange={setModulation}
          />
          <OptionGroup
            aria-label="Subcarriers"
            options={[
              { value: 16, label: '16 subcarriers' },
              { value: 64, label: '64 subcarriers' },
            ]}
            value={subcarriers}
            onValueChange={setSubcarriers}
          />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider
            className="min-w-[180px] flex-1"
            label="Signal-to-noise ratio"
            value={snrDb}
            displayValue={snrDb >= 40 ? 'no noise' : `${snrDb} dB`}
            min={0}
            max={40}
            onValueChange={setSnrDb}
          />
          <ToggleButton pressed={echo} onPressedChange={setEcho} tone="amber">
            Echo off a wall
          </ToggleButton>
          <ToggleButton pressed={prefixOn} onPressedChange={setPrefixOn}>
            Cyclic prefix
          </ToggleButton>
          <ToggleButton pressed={equalize} onPressedChange={setEqualize}>
            Equaliser
          </ToggleButton>
          <ActionButton onClick={() => setPlaying((p) => !p)}>{playing ? 'Pause' : 'Send'}</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${shown} / ${SYMBOLS}`} label="OFDM symbols sent" />
          <DemoStat value={errors === 0 ? '0' : ber.toExponential(1)} label={`bit error rate (${errors} wrong)`} alarming={ber > 0.01} />
          <DemoStat value={`${((n * k) / len).toFixed(2)}`} label="bits per sample, prefix included" />
        </div>
        <DemoNote>
          Each symbol: {n * k} random bits → {n} constellation points → one {n}-point inverse FFT → {prefix ? `a ${prefix}-sample cyclic prefix copied from the end, then ` : ''}the
          channel → drop the prefix → FFT → {equalize ? 'divide each subcarrier by the channel’s response → ' : ''}nearest point.
          Red marks bits that came out wrong. The echo arrives {ECHO_DELAY} samples late at {Math.round(ECHO_GAIN * 100)}% strength.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
