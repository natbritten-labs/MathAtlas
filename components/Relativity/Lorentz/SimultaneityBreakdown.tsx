'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { lorentzBoost } from '@/lib/relativity/lorentz';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

const WIDTH = 700;
const HEIGHT = 450;

// Station geometry
const STATION_LEFT = 100;
const STATION_RIGHT = 600;
const STATION_CX = (STATION_LEFT + STATION_RIGHT) / 2;
const TRACK_Y = 260;
const TRAIN_LEN = 300;

type Frame = 'station' | 'train';

export function SimultaneityBreakdown() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);
  const [beta, setBeta] = useState(0.5);
  const [frame, setFrame] = useState<Frame>('station');
  const [playing, setPlaying] = useState(true);
  const [strikeTriggered, setStrikeTriggered] = useState(false);
  const strikeTimeRef = useRef<number | null>(null);

  const draw = useCallback(
    (t: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('Simultaneity Breakdown', 20, 28);

      // Frame label
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px monospace';
      fillMathText(ctx, frame === 'station'
          ? 'Observer: Station (S frame)'
          : 'Observer: Train (S\u2032 frame)',
        20,
        50,
      );

      // --- Timing ---
      // The train moves through the station. When the train center aligns
      // with the station center, lightning strikes both ends of the train
      // simultaneously in the station frame.
      const trainSpeed = beta * 120; // pixels/sec
      const cycleLen = WIDTH + TRAIN_LEN + 200;
      const rawX = ((t * trainSpeed) % cycleLen) - TRAIN_LEN - 100;

      // In station frame, train center
      let trainCX: number;
      if (frame === 'station') {
        trainCX = rawX + TRAIN_LEN / 2;
      } else {
        // In train frame, the train is stationary, station moves left
        trainCX = STATION_CX; // train stays centered
      }
      const trainLeft = trainCX - TRAIN_LEN / 2;

      // Determine if strikes should happen: when train center ~ station center
      const stationCXForFrame = frame === 'station' ? STATION_CX : STATION_CX;
      const rawTrainCX = rawX + TRAIN_LEN / 2;

      // Trigger strike when raw train center crosses station center
      if (!strikeTriggered && Math.abs(rawTrainCX - stationCXForFrame) < 3) {
        strikeTimeRef.current = t;
        setStrikeTriggered(true);
      }
      // Reset for next cycle
      if (strikeTriggered && rawTrainCX > stationCXForFrame + 100) {
        setStrikeTriggered(false);
        strikeTimeRef.current = null;
      }

      const timeSinceStrike =
        strikeTimeRef.current !== null ? t - strikeTimeRef.current : -1;
      const lightSpeed = 400; // pixels/sec for visual light propagation

      // --- Draw station platform ---
      let stationDrawLeft = STATION_LEFT;
      let stationDrawRight = STATION_RIGHT;
      if (frame === 'train') {
        // Station moves left in train frame
        const stationOffset = rawX + TRAIN_LEN / 2 - STATION_CX;
        stationDrawLeft = STATION_LEFT - stationOffset;
        stationDrawRight = STATION_RIGHT - stationOffset;
      }

      // Platform
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(stationDrawLeft, TRACK_Y + 20, stationDrawRight - stationDrawLeft, 30);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.strokeRect(stationDrawLeft, TRACK_Y + 20, stationDrawRight - stationDrawLeft, 30);

      // Platform label
      ctx.fillStyle = '#475569';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('STATION PLATFORM', (stationDrawLeft + stationDrawRight) / 2, TRACK_Y + 40);
      ctx.textAlign = 'left';

      // Rails
      ctx.strokeStyle = '#4b5563';
      ctx.lineWidth = 2;
      for (const dy of [-2, 2]) {
        ctx.beginPath();
        ctx.moveTo(0, TRACK_Y + dy);
        ctx.lineTo(WIDTH, TRACK_Y + dy);
        ctx.stroke();
      }

      // --- Draw train ---
      const trainDrawLeft = frame === 'station' ? rawX : trainLeft;
      const trainDrawRight = trainDrawLeft + TRAIN_LEN;
      const trainDrawCX = (trainDrawLeft + trainDrawRight) / 2;

      // Train body
      ctx.fillStyle = '#292524';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(trainDrawLeft, TRACK_Y - 50, TRAIN_LEN, 48, 6);
      ctx.fill();
      ctx.stroke();

      // Windows
      ctx.fillStyle = '#fbbf24';
      const winCount = 6;
      const winW = 20;
      const winH = 14;
      const winSpacing = (TRAIN_LEN - 40) / (winCount - 1);
      for (let i = 0; i < winCount; i++) {
        const wx = trainDrawLeft + 20 + i * winSpacing - winW / 2;
        ctx.fillRect(wx, TRACK_Y - 44, winW, winH);
      }

      // Train label
      ctx.fillStyle = '#f59e0b';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('TRAIN', trainDrawCX, TRACK_Y - 56);
      ctx.textAlign = 'left';

      // Wheels
      ctx.fillStyle = '#6b7280';
      for (const offset of [30, TRAIN_LEN - 30]) {
        ctx.beginPath();
        ctx.arc(trainDrawLeft + offset, TRACK_Y + 2, 8, 0, Math.PI * 2);
        ctx.fill();
      }

      // --- Lightning strikes & light signals ---
      // Strike positions: both ends of the train (in station frame, simultaneous)
      // In station frame: events A (left end) and B (right end) at t_strike, simultaneous
      // In train frame: they're NOT simultaneous

      // Strike positions in station frame at moment of strike
      const strikeLeftX = trainDrawLeft; // left end of train
      const strikeRightX = trainDrawRight; // right end of train

      if (timeSinceStrike >= 0 && timeSinceStrike < 3.0) {
        // Compute simultaneity offset for train frame
        // In the train frame, the two strikes do NOT happen at the same time.
        // Using Lorentz boost: strike A at (0, -L/2) and B at (0, +L/2) in station frame
        // In train frame: t'_A and t'_B differ.
        const halfL = TRAIN_LEN / 2 / 120; // convert pixels to natural units (using lightSpeed scale)
        const boostA = lorentzBoost(0, -halfL, beta);
        const boostB = lorentzBoost(0, halfL, beta);
        const timeDiffNatural = boostB.tPrime - boostA.tPrime; // in natural units

        let leftStrikeDelay = 0;
        let rightStrikeDelay = 0;
        if (frame === 'train') {
          // In train frame, right strike happens earlier (if train moves right)
          // timeDiffNatural is negative (B happens before A for positive beta)
          // Normalize to visual seconds
          const visualDelay = Math.abs(timeDiffNatural) * 0.8; // scale for visibility
          if (timeDiffNatural < 0) {
            // B (right) happens first
            leftStrikeDelay = visualDelay;
            rightStrikeDelay = 0;
          } else {
            leftStrikeDelay = 0;
            rightStrikeDelay = visualDelay;
          }
        }

        // Draw lightning bolts
        const drawLightning = (x: number, delay: number) => {
          const localT = timeSinceStrike - delay;
          if (localT < 0) return;

          // Flash
          const flashAlpha = Math.max(0, 1 - localT * 3);
          if (flashAlpha > 0) {
            ctx.fillStyle = `rgba(253, 224, 71, ${flashAlpha})`;
            ctx.beginPath();
            ctx.arc(x, TRACK_Y - 50, 15 + flashAlpha * 20, 0, Math.PI * 2);
            ctx.fill();
          }

          // Lightning bolt
          if (localT < 0.6) {
            const boltAlpha = Math.max(0, 1 - localT * 1.8);
            ctx.strokeStyle = `rgba(250, 204, 21, ${boltAlpha})`;
            ctx.lineWidth = 3;
            const boltTop = TRACK_Y - 130;
            const boltBot = TRACK_Y - 50;
            ctx.beginPath();
            ctx.moveTo(x, boltTop);
            ctx.lineTo(x - 8, boltTop + 25);
            ctx.lineTo(x + 5, boltTop + 35);
            ctx.lineTo(x - 6, boltTop + 55);
            ctx.lineTo(x + 8, boltTop + 50);
            ctx.lineTo(x - 3, boltBot);
            ctx.stroke();
          }

          // Light signal expanding from strike point
          if (localT > 0.05 && localT < 2.5) {
            const radius = localT * lightSpeed;
            const alpha = Math.max(0, 0.5 - localT * 0.2);
            ctx.strokeStyle = `rgba(245, 158, 11, ${alpha})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(x, TRACK_Y - 26, radius, 0, Math.PI * 2);
            ctx.stroke();
          }
        };

        drawLightning(strikeLeftX, leftStrikeDelay);
        drawLightning(strikeRightX, rightStrikeDelay);

        // --- Observer at center of train ---
        const observerX = trainDrawCX;
        const observerY = TRACK_Y - 26;

        // Observer dot
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.arc(observerX, observerY, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22d3ee';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('observer', observerX, observerY + 16);
        ctx.textAlign = 'left';

        // Show which light reaches observer first
        const leftDist = Math.abs(observerX - strikeLeftX);
        const rightDist = Math.abs(observerX - strikeRightX);

        // In station frame, light arrives at different times because observer is moving
        // In train frame, light arrives at different times because strikes aren't simultaneous
        const leftLightT = timeSinceStrike - leftStrikeDelay;
        const rightLightT = timeSinceStrike - rightStrikeDelay;


        // Show arrival indicators
        if (leftLightT > 0 && leftLightT * lightSpeed >= leftDist && timeSinceStrike < 2.5) {
          ctx.fillStyle = 'rgba(245, 158, 11, 0.6)';
          ctx.beginPath();
          ctx.arc(observerX - 10, observerY, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        if (rightLightT > 0 && rightLightT * lightSpeed >= rightDist && timeSinceStrike < 2.5) {
          ctx.fillStyle = 'rgba(245, 158, 11, 0.6)';
          ctx.beginPath();
          ctx.arc(observerX + 10, observerY, 4, 0, Math.PI * 2);
          ctx.fill();
        }

        // Info text about simultaneity
        if (timeSinceStrike > 0.1 && timeSinceStrike < 2.8) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(20, 80, 300, 55, 6);
          ctx.fill();
          ctx.stroke();

          ctx.font = '11px monospace';
          if (frame === 'station') {
            ctx.fillStyle = '#f59e0b';
            ctx.fillText('Station frame: strikes are simultaneous', 30, 98);
            ctx.fillStyle = '#94a3b8';
            ctx.fillText('But light reaches moving observer at', 30, 114);
            ctx.fillText('different times (observer moves right)', 30, 128);
          } else {
            ctx.fillStyle = '#22d3ee';
            ctx.fillText('Train frame: strikes are NOT simultaneous', 30, 98);
            ctx.fillStyle = '#94a3b8';
            ctx.fillText(`Right strike arrives first (\u0394t\u2032 \u2260 0)`, 30, 114);
            ctx.fillText(`Simultaneity is frame-dependent!`, 30, 128);
          }
        }
      }

      // --- Event markers on track ---
      // Mark the strike positions A and B
      for (const [label, x] of [
        ['A', strikeLeftX],
        ['B', strikeRightX],
      ] as const) {
        ctx.fillStyle = '#fbbf24';
        ctx.font = '11px monospace';
        ctx.textAlign = 'center';
        fillMathText(ctx, label, x, TRACK_Y + 16);
        ctx.textAlign = 'left';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, TRACK_Y - 3);
        ctx.lineTo(x, TRACK_Y + 6);
        ctx.stroke();
      }

      // --- Lorentz boost info ---
      const halfL = TRAIN_LEN / 2 / 120;
      const boostA = lorentzBoost(0, -halfL, beta);
      const boostB = lorentzBoost(0, halfL, beta);

      const infoX = WIDTH - 250;
      const infoY = 16;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(infoX, infoY, 234, 92, 6);
      ctx.fill();
      ctx.stroke();

      ctx.font = '11px monospace';
      const infoLines = [
        { label: 'Station: t_A = t_B', value: '(simultaneous)', color: '#f59e0b' },
        { label: `Train:  t\u2032_A`, value: boostA.tPrime.toFixed(3), color: '#22d3ee' },
        { label: `Train:  t\u2032_B`, value: boostB.tPrime.toFixed(3), color: '#22d3ee' },
        {
          label: '\u0394t\u2032 = t\u2032_B \u2212 t\u2032_A',
          value: (boostB.tPrime - boostA.tPrime).toFixed(3),
          color: '#ef4444',
        },
      ];
      infoLines.forEach((ln, i) => {
        ctx.fillStyle = '#94a3b8';
        fillMathText(ctx, ln.label, infoX + 8, infoY + 20 + i * 18);
        ctx.fillStyle = ln.color;
        ctx.textAlign = 'right';
        fillMathText(ctx, ln.value, infoX + 226, infoY + 20 + i * 18);
        ctx.textAlign = 'left';
      });

      // --- Formula ---
      ctx.fillStyle = '#64748b';
      ctx.font = '12px monospace';
      fillMathText(ctx, 't\u2032 = \u03B3(t \u2212 \u03B2x/c)  \u2014  simultaneous events (t_A=t_B) differ in S\u2032',
        20,
        HEIGHT - 16,
      );
    },
    [beta, frame, strikeTriggered],
  );

  useEffect(() => {
    if (!playing) {
      draw(timeRef.current);
      return;
    }

    let lastTs: number | null = null;

    const loop = (ts: number) => {
      if (lastTs === null) lastTs = ts;
      const dt = (ts - lastTs) / 1000;
      lastTs = ts;
      timeRef.current += dt;
      draw(timeRef.current);
      animRef.current = requestAnimationFrame(loop);
    };

    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw, playing]);

  return (
    <div className="w-full space-y-4">
      <div className="relative w-full overflow-hidden rounded-lg border border-gray-800">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full"
          style={{ imageRendering: 'auto' }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm text-gray-300">
          <span className="font-mono text-amber-400">v = <MathText>{beta.toFixed(2)}</MathText>c</span>
          <RangeInput
            min={0.1}
            max={0.9}
            step={0.01}
            value={beta}
            onChange={(e) => setBeta(parseFloat(e.target.value))}
            className="w-40"
          />
        </label>

        <div className="flex gap-1">
          <ToggleButton pressed={frame === 'station'} onPressedChange={() => setFrame('station')}>
            Station Frame
          </ToggleButton>
          <ToggleButton
            pressed={frame === 'train'}
            onPressedChange={() => setFrame('train')}
            tone="cyan"
          >
            Train Frame
          </ToggleButton>
        </div>

        <ActionButton onClick={() => setPlaying((p) => !p)}>
          {playing ? 'Pause' : 'Play'}
        </ActionButton>
        <ActionButton
          onClick={() => {
            setBeta(0.5);
            setFrame('station');
            timeRef.current = 0;
            strikeTimeRef.current = null;
            setStrikeTriggered(false);
          }}
        >
          Reset
        </ActionButton>
      </div>
    </div>
  );
}
