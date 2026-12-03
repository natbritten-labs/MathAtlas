'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { generateHiggsHistogramData } from '@/lib/particle-physics/cross-sections';
import { MASSES } from '@/lib/particle-physics/constants';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

const WIDTH = 700;
const HEIGHT = 520;

// Plot margins
const MARGIN = { top: 60, right: 30, bottom: 70, left: 70 };
const PLOT_W = WIDTH - MARGIN.left - MARGIN.right;
const PLOT_H = HEIGHT - MARGIN.top - MARGIN.bottom;

// Histogram range
const MASS_MIN = 100; // GeV
const MASS_MAX = 160; // GeV
const N_BINS = 60;
const BIN_WIDTH = (MASS_MAX - MASS_MIN) / N_BINS;

// Higgs region for highlight
const HIGGS_LOW = 120;
const HIGGS_HIGH = 130;

interface HistogramState {
  bins: number[];
  eventsAdded: number;
  totalEvents: number;
  allMasses: number[];
}

function massToBinIndex(m: number): number {
  return Math.floor((m - MASS_MIN) / BIN_WIDTH);
}

function binToX(bin: number): number {
  return MARGIN.left + (bin / N_BINS) * PLOT_W;
}

function countToY(count: number, maxCount: number): number {
  if (maxCount === 0) return MARGIN.top + PLOT_H;
  return MARGIN.top + (1 - count / maxCount) * PLOT_H;
}

/**
 * InvariantMassHistogram -- Build up an m_{\gamma\gamma} histogram event by event
 * and discover the Higgs boson bump at 125 GeV above exponential background.
 * Controls for speed, event count, and signal fraction.
 */
export function InvariantMassHistogram() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [nEvents, setNEvents] = useState(10000);
  const [signalFraction, setSignalFraction] = useState(0.03);
  const [speed, setSpeed] = useState(50); // events per frame
  const [isRunning, setIsRunning] = useState(true);
  const [resetKey, setResetKey] = useState(0);

  // Pre-generate all data
  const histStateRef = useRef<HistogramState | null>(null);

  // Initialize / reset
  useEffect(() => {
    const masses = generateHiggsHistogramData(nEvents, signalFraction);
    // Shuffle for animation
    for (let i = masses.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [masses[i], masses[j]] = [masses[j], masses[i]];
    }
    histStateRef.current = {
      bins: new Array(N_BINS).fill(0),
      eventsAdded: 0,
      totalEvents: masses.length,
      allMasses: masses,
    };
  }, [nEvents, signalFraction, resetKey]);

  const handleReset = useCallback(() => {
    setResetKey((k) => k + 1);
    setIsRunning(true);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    let discoveryAnnounced = false;
    let discoveryTime = 0;

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const state = histStateRef.current;
      if (!state) {
        animRef.current = requestAnimationFrame(draw);
        return;
      }

      // Add events if running
      if (isRunning && state.eventsAdded < state.totalEvents) {
        const toAdd = Math.min(speed, state.totalEvents - state.eventsAdded);
        for (let i = 0; i < toAdd; i++) {
          const m = state.allMasses[state.eventsAdded + i];
          const bin = massToBinIndex(m);
          if (bin >= 0 && bin < N_BINS) {
            state.bins[bin]++;
          }
        }
        state.eventsAdded += toAdd;
      }

      const maxCount = Math.max(1, ...state.bins);

      // Plot area background
      ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
      ctx.fillRect(MARGIN.left, MARGIN.top, PLOT_W, PLOT_H);

      // Grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 0.5;
      for (let m = MASS_MIN; m <= MASS_MAX; m += 5) {
        const x = MARGIN.left + ((m - MASS_MIN) / (MASS_MAX - MASS_MIN)) * PLOT_W;
        ctx.beginPath();
        ctx.moveTo(x, MARGIN.top);
        ctx.lineTo(x, MARGIN.top + PLOT_H);
        ctx.stroke();
      }
      for (let i = 0; i <= 5; i++) {
        const y = MARGIN.top + (i / 5) * PLOT_H;
        ctx.beginPath();
        ctx.moveTo(MARGIN.left, y);
        ctx.lineTo(MARGIN.left + PLOT_W, y);
        ctx.stroke();
      }

      // Draw histogram bars
      for (let b = 0; b < N_BINS; b++) {
        const count = state.bins[b];
        if (count === 0) continue;

        const x = binToX(b);
        const barW = PLOT_W / N_BINS - 1;
        const barH = (count / maxCount) * PLOT_H;
        const y = MARGIN.top + PLOT_H - barH;

        const binCenter = MASS_MIN + (b + 0.5) * BIN_WIDTH;
        const inHiggsRegion = binCenter >= HIGGS_LOW && binCenter <= HIGGS_HIGH;

        if (inHiggsRegion) {
          // Rose highlight for Higgs region
          const grad = ctx.createLinearGradient(x, y, x, MARGIN.top + PLOT_H);
          grad.addColorStop(0, 'rgba(244, 63, 94, 0.9)');
          grad.addColorStop(0.5, 'rgba(244, 63, 94, 0.6)');
          grad.addColorStop(1, 'rgba(244, 63, 94, 0.3)');
          ctx.fillStyle = grad;
        } else {
          // Blue for background
          const grad = ctx.createLinearGradient(x, y, x, MARGIN.top + PLOT_H);
          grad.addColorStop(0, 'rgba(59, 130, 246, 0.8)');
          grad.addColorStop(0.5, 'rgba(59, 130, 246, 0.5)');
          grad.addColorStop(1, 'rgba(59, 130, 246, 0.25)');
          ctx.fillStyle = grad;
        }

        ctx.fillRect(x, y, barW, barH);

        // Subtle border
        ctx.strokeStyle = inHiggsRegion ? 'rgba(244, 63, 94, 0.4)' : 'rgba(59, 130, 246, 0.3)';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(x, y, barW, barH);
      }

      // Draw expected background curve (smooth exponential)
      if (state.eventsAdded > 100) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();

        const bgFraction = 1 - signalFraction;
        for (let b = 0; b < N_BINS; b++) {
          const binCenter = MASS_MIN + (b + 0.5) * BIN_WIDTH;
          // Expected background: from the generation formula m = 100 + 60*u^0.5
          // Derivative dm/du = 30/sqrt(u), so density ~ sqrt(u)/30 * nEvents
          // Inverting: u = ((m - 100)/60)^2

          // Simple approximation: fit to non-signal bins
          const approxCount = state.eventsAdded * bgFraction * BIN_WIDTH * 2 * Math.sqrt((binCenter - MASS_MIN) / (MASS_MAX - MASS_MIN)) / (MASS_MAX - MASS_MIN);

          const x = binToX(b) + (PLOT_W / N_BINS) / 2;
          const y = countToY(approxCount, maxCount);
          if (b === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Background curve label
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('expected bkg', MARGIN.left + PLOT_W - 80, MARGIN.top + 20);
      }

      // Check for statistical significance of the bump
      // Simple: sum signal region bins vs expected background
      let signalBinSum = 0;
      let bgEstimate = 0;
      for (let b = 0; b < N_BINS; b++) {
        const binCenter = MASS_MIN + (b + 0.5) * BIN_WIDTH;
        if (binCenter >= HIGGS_LOW && binCenter <= HIGGS_HIGH) {
          signalBinSum += state.bins[b];
          // Background estimate from neighbors
          const bgCount = state.eventsAdded * (1 - signalFraction) * BIN_WIDTH * 2 *
            Math.sqrt((binCenter - MASS_MIN) / (MASS_MAX - MASS_MIN)) / (MASS_MAX - MASS_MIN);
          bgEstimate += bgCount;
        }
      }

      const excess = signalBinSum - bgEstimate;
      const significance = bgEstimate > 0 ? excess / Math.sqrt(bgEstimate) : 0;
      const isDiscovery = significance >= 5;

      if (isDiscovery && !discoveryAnnounced) {
        discoveryAnnounced = true;
        discoveryTime = time;
      }

      // Higgs region bracket
      const higgsLeftX = MARGIN.left + ((HIGGS_LOW - MASS_MIN) / (MASS_MAX - MASS_MIN)) * PLOT_W;
      const higgsRightX = MARGIN.left + ((HIGGS_HIGH - MASS_MIN) / (MASS_MAX - MASS_MIN)) * PLOT_W;

      // Subtle highlight band
      ctx.fillStyle = 'rgba(244, 63, 94, 0.05)';
      ctx.fillRect(higgsLeftX, MARGIN.top, higgsRightX - higgsLeftX, PLOT_H);

      // Higgs mass line
      const higgsMassX = MARGIN.left + ((MASSES.higgs - MASS_MIN) / (MASS_MAX - MASS_MIN)) * PLOT_W;
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.4)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(higgsMassX, MARGIN.top);
      ctx.lineTo(higgsMassX, MARGIN.top + PLOT_H);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(244, 63, 94, 0.7)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      fillMathText(ctx, `m_H = ${MASSES.higgs} GeV`, higgsMassX, MARGIN.top - 6);

      // Axes
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(MARGIN.left, MARGIN.top + PLOT_H);
      ctx.lineTo(MARGIN.left + PLOT_W, MARGIN.top + PLOT_H);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(MARGIN.left, MARGIN.top);
      ctx.lineTo(MARGIN.left, MARGIN.top + PLOT_H);
      ctx.stroke();

      // X axis labels
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      for (let m = MASS_MIN; m <= MASS_MAX; m += 10) {
        const x = MARGIN.left + ((m - MASS_MIN) / (MASS_MAX - MASS_MIN)) * PLOT_W;
        ctx.fillText(m.toString(), x, MARGIN.top + PLOT_H + 16);
        ctx.beginPath();
        ctx.moveTo(x, MARGIN.top + PLOT_H);
        ctx.lineTo(x, MARGIN.top + PLOT_H + 4);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      fillMathText(ctx, 'm_\u03B3\u03B3 (GeV)', MARGIN.left + PLOT_W / 2, MARGIN.top + PLOT_H + 40);

      // Y axis labels
      ctx.textAlign = 'right';
      ctx.font = '10px monospace';
      const ySteps = 5;
      for (let i = 0; i <= ySteps; i++) {
        const count = Math.round((i / ySteps) * maxCount);
        const y = MARGIN.top + (1 - i / ySteps) * PLOT_H;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.fillText(count.toString(), MARGIN.left - 8, y + 4);
        ctx.beginPath();
        ctx.moveTo(MARGIN.left - 4, y);
        ctx.lineTo(MARGIN.left, y);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.stroke();
      }

      // Y axis title
      ctx.save();
      ctx.translate(16, MARGIN.top + PLOT_H / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Events / bin', 0, 0);
      ctx.restore();

      // Title
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(59, 130, 246, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('H \u2192 \u03B3\u03B3 Invariant Mass', 16, 28);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px sans-serif';
      ctx.fillText('Discover the Higgs boson bump at 125 GeV', 16, 46);

      // Stats
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`Events: ${state.eventsAdded} / ${state.totalEvents}`, WIDTH - 16, 28);

      // Significance
      const sigColor = significance >= 5 ? '#f43f5e' : significance >= 3 ? '#fbbf24' : 'rgba(255,255,255,0.5)';
      ctx.fillStyle = sigColor;
      ctx.font = '11px monospace';
      ctx.fillText(`Significance: ${significance.toFixed(1)}\u03C3`, WIDTH - 16, 44);

      // Progress bar
      const progressFrac = state.eventsAdded / state.totalEvents;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(MARGIN.left, MARGIN.top + PLOT_H + 52, PLOT_W, 4);
      ctx.fillStyle = 'rgba(59, 130, 246, 0.6)';
      ctx.fillRect(MARGIN.left, MARGIN.top + PLOT_H + 52, PLOT_W * progressFrac, 4);

      // Discovery announcement
      if (isDiscovery) {
        const flashAge = time - discoveryTime;
        const flashAlpha = Math.min(1, flashAge * 2) * (0.8 + 0.2 * Math.sin(time * 3));

        // Glow behind text
        const discGlow = ctx.createRadialGradient(WIDTH / 2, MARGIN.top + PLOT_H / 2, 0, WIDTH / 2, MARGIN.top + PLOT_H / 2, 200);
        discGlow.addColorStop(0, `rgba(244, 63, 94, ${flashAlpha * 0.15})`);
        discGlow.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = discGlow;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        // Banner
        const bannerAlpha = Math.min(1, flashAge * 3);
        ctx.fillStyle = `rgba(10, 10, 30, ${bannerAlpha * 0.85})`;
        const bannerY = MARGIN.top + PLOT_H / 2 - 30;
        ctx.beginPath();
        ctx.roundRect(WIDTH / 2 - 140, bannerY, 280, 60, 8);
        ctx.fill();

        ctx.strokeStyle = `rgba(244, 63, 94, ${bannerAlpha * 0.6})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(WIDTH / 2 - 140, bannerY, 280, 60, 8);
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = `rgba(244, 63, 94, ${flashAlpha})`;
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText('Discovery!', WIDTH / 2, bannerY + 26);

        ctx.fillStyle = `rgba(255, 255, 255, ${bannerAlpha * 0.7})`;
        ctx.font = '12px sans-serif';
        ctx.fillText(`Higgs boson at ${MASSES.higgs} GeV \u2014 ${significance.toFixed(1)}\u03C3 excess`, WIDTH / 2, bannerY + 46);
      }

      // 3-sigma and 5-sigma reference lines
      if (state.eventsAdded > 500) {
        ctx.textAlign = 'left';
        const sigLabels = [
          { val: 3, label: '3\u03C3 evidence', color: '#fbbf24' },
          { val: 5, label: '5\u03C3 discovery', color: '#f43f5e' },
        ];
        sigLabels.forEach((sl) => {
          ctx.fillStyle = significance >= sl.val ? sl.color : 'rgba(255,255,255,0.25)';
          ctx.font = '10px monospace';
          // Show as status indicators
        });
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [isRunning, speed, signalFraction, nEvents, resetKey]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex flex-wrap items-center gap-4 text-sm">
        <ActionButton
          primary
          tone={isRunning ? 'amber' : 'blue'}
          onClick={() => setIsRunning((r) => !r)}
        >
          {isRunning ? 'Pause' : 'Resume'}
        </ActionButton>
        <ActionButton onClick={handleReset}>
          Reset
        </ActionButton>
        <label className="text-gray-300 flex items-center gap-2">
          <span className="text-xs">Speed</span>
          <RangeInput
            min={1}
            max={200}
            value={speed}
            onChange={(e) => setSpeed(parseInt(e.target.value))}
            className="w-20"
          />
          <span className="text-gray-400 font-mono text-xs w-8">{speed}</span>
        </label>
        <label className="text-gray-300 flex items-center gap-2">
          <span className="text-xs">Events</span>
          <RangeInput
            min={1000}
            max={50000}
            step={1000}
            value={nEvents}
            onChange={(e) => { setNEvents(parseInt(e.target.value)); setResetKey((k) => k + 1); }}
            className="w-20"
          />
          <span className="text-gray-400 font-mono text-xs w-12">{nEvents}</span>
        </label>
        <label className="text-gray-300 flex items-center gap-2">
          <span className="text-xs">Signal %</span>
          <RangeInput
            min={0.005}
            max={0.1}
            step={0.005}
            value={signalFraction}
            onChange={(e) => { setSignalFraction(parseFloat(e.target.value)); setResetKey((k) => k + 1); }}
            className="w-20"
          />
          <span className="text-gray-400 font-mono text-xs w-10">{(signalFraction * 100).toFixed(1)}%</span>
        </label>
      </div>
    </div>
  );
}
