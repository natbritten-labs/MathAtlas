'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

/**
 * RLCCircuitDemo - RLC circuit oscillation visualization.
 * Left: Animated circuit schematic with current flow.
 * Right: Voltage across capacitor over time.
 */
export function RLCCircuitDemo() {
  const circuitCanvasRef = useRef<HTMLCanvasElement>(null);
  const plotCanvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const stateRef = useRef({
    time: 0,
    trail: [] as { t: number; v: number }[],
    running: true,
  });

  const [resistance, setResistance] = useState(1.0);
  const [inductance, setInductance] = useState(1.0);
  const [capacitance, setCapacitance] = useState(0.5);
  const [running, setRunning] = useState(true);
  const [resetKey, setResetKey] = useState(0);

  const CIRC_W = 300;
  const CIRC_H = 300;
  const PLOT_W = 400;
  const PLOT_H = 300;

  const getRegime = useCallback((R: number, L: number, C: number) => {
    const disc = R * R - 4 * L / C;
    if (Math.abs(disc) < 0.05) return 'critically damped';
    if (disc < 0) return 'underdamped';
    return 'overdamped';
  }, []);

  // Solve Lq'' + Rq' + q/C = V0 (step input V0=1), with q(0)=0, q'(0)=0
  // Voltage across capacitor: Vc = q/C
  const solve = useCallback((t: number, R: number, L: number, C: number): number => {
    const gamma = R / (2 * L);
    const omega0sq = 1 / (L * C);
    const disc = gamma * gamma - omega0sq;
    const V0 = 1; // step voltage

    if (Math.abs(disc) < 0.001) {
      // Critically damped
      return V0 * (1 - (1 + gamma * t) * Math.exp(-gamma * t));
    } else if (disc < 0) {
      // Underdamped
      const wd = Math.sqrt(-disc);
      return V0 * (1 - Math.exp(-gamma * t) * (Math.cos(wd * t) + (gamma / wd) * Math.sin(wd * t)));
    } else {
      // Overdamped
      const sqrtDisc = Math.sqrt(disc);
      const r1 = -gamma + sqrtDisc;
      const r2 = -gamma - sqrtDisc;
      return V0 * (1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1));
    }
  }, []);

  useEffect(() => {
    const circCanvas = circuitCanvasRef.current;
    const plotCanvas = plotCanvasRef.current;
    if (!circCanvas || !plotCanvas) return;
    const cCtx = circCanvas.getContext('2d');
    const pCtx = plotCanvas.getContext('2d');
    if (!cCtx || !pCtx) return;

    stateRef.current.time = 0;
    stateRef.current.trail = [];
    stateRef.current.running = running;

    const dt = 1 / 60;
    const TIME_WINDOW = 15;
    const regime = getRegime(resistance, inductance, capacitance);

    const regimeColor =
      regime === 'underdamped' ? '#22d3ee' :
      regime === 'critically damped' ? '#f97316' :
      '#ef4444';

    const draw = () => {
      if (stateRef.current.running) {
        stateRef.current.time += dt;
      }
      const t = stateRef.current.time;
      const v = solve(t, resistance, inductance, capacitance);
      const current = stateRef.current.running
        ? (solve(t + 0.01, resistance, inductance, capacitance) - v) / 0.01 * capacitance
        : 0;

      if (stateRef.current.running) {
        stateRef.current.trail.push({ t, v });
        if (stateRef.current.trail.length > 2000) {
          stateRef.current.trail = stateRef.current.trail.slice(-1500);
        }
      }

      // === CIRCUIT SCHEMATIC ===
      cCtx.fillStyle = '#0a0a1a';
      cCtx.fillRect(0, 0, CIRC_W, CIRC_H);

      const glow = cCtx.createRadialGradient(150, 150, 0, 150, 150, 150);
      glow.addColorStop(0, 'rgba(14, 165, 233, 0.04)');
      glow.addColorStop(1, 'rgba(10, 10, 26, 0)');
      cCtx.fillStyle = glow;
      cCtx.fillRect(0, 0, CIRC_W, CIRC_H);

      // Circuit rectangle corners
      const cx1 = 50, cy1 = 60;   // top-left
      const cx2 = 250;  // top-right
      const cy3 = 240; // bottom-right
      const cx4 = 50, cy4 = 240;  // bottom-left

      // Draw wires
      cCtx.strokeStyle = '#475569';
      cCtx.lineWidth = 2;

      // Top wire (battery to R)
      cCtx.beginPath();
      cCtx.moveTo(cx1, cy1);
      cCtx.lineTo(cx1 + 50, cy1);
      cCtx.stroke();

      // Resistor (zigzag)
      const rStart = cx1 + 50;
      const rEnd = cx1 + 130;
      cCtx.beginPath();
      cCtx.moveTo(rStart, cy1);
      const zigCount = 5;
      const zigLen = (rEnd - rStart) / (zigCount * 2);
      for (let i = 0; i < zigCount; i++) {
        cCtx.lineTo(rStart + zigLen * (i * 2 + 1), cy1 - 10);
        cCtx.lineTo(rStart + zigLen * (i * 2 + 2), cy1 + 10);
      }
      cCtx.lineTo(rEnd, cy1);
      cCtx.strokeStyle = '#f97316';
      cCtx.lineWidth = 2;
      cCtx.stroke();

      // Label R
      cCtx.fillStyle = '#f97316';
      cCtx.font = 'bold 12px sans-serif';
      cCtx.textAlign = 'center';
      cCtx.fillText(`R=${resistance.toFixed(1)}`, (rStart + rEnd) / 2, cy1 - 18);

      // Wire from R to inductor
      cCtx.strokeStyle = '#475569';
      cCtx.lineWidth = 2;
      cCtx.beginPath();
      cCtx.moveTo(rEnd, cy1);
      cCtx.lineTo(cx2, cy1);
      cCtx.stroke();

      // Right wire (top to inductor section)
      cCtx.beginPath();
      cCtx.moveTo(cx2, cy1);
      cCtx.lineTo(cx2, cy1 + 30);
      cCtx.stroke();

      // Inductor (loops)
      const lStart = cy1 + 30;
      const lEnd = cy3 - 60;
      cCtx.strokeStyle = '#a855f7';
      cCtx.lineWidth = 2;
      const loopCount = 4;
      const loopH = (lEnd - lStart) / loopCount;
      for (let i = 0; i < loopCount; i++) {
        const ly = lStart + i * loopH;
        cCtx.beginPath();
        cCtx.arc(cx2, ly + loopH / 2, loopH / 2, -Math.PI / 2, Math.PI / 2);
        cCtx.stroke();
      }

      // Label L
      cCtx.fillStyle = '#a855f7';
      cCtx.font = 'bold 12px sans-serif';
      cCtx.textAlign = 'left';
      cCtx.fillText(`L=${inductance.toFixed(1)}`, cx2 + 15, (lStart + lEnd) / 2 + 4);

      // Wire from inductor to bottom-right
      cCtx.strokeStyle = '#475569';
      cCtx.lineWidth = 2;
      cCtx.beginPath();
      cCtx.moveTo(cx2, lEnd);
      cCtx.lineTo(cx2, cy3);
      cCtx.stroke();

      // Bottom wire
      cCtx.beginPath();
      cCtx.moveTo(cx2, cy3);
      cCtx.lineTo(cx4 + 70, cy3);
      cCtx.stroke();

      // Capacitor
      const capX = cx4 + 70;
      const capGap = 8;
      cCtx.strokeStyle = '#22d3ee';
      cCtx.lineWidth = 3;
      cCtx.beginPath();
      cCtx.moveTo(capX, cy3 - 15);
      cCtx.lineTo(capX, cy3 + 15);
      cCtx.stroke();
      cCtx.beginPath();
      cCtx.moveTo(capX - capGap, cy3 - 15);
      cCtx.lineTo(capX - capGap, cy3 + 15);
      cCtx.stroke();

      // Label C
      cCtx.fillStyle = '#22d3ee';
      cCtx.font = 'bold 12px sans-serif';
      cCtx.textAlign = 'center';
      cCtx.fillText(`C=${capacitance.toFixed(2)}`, capX - capGap / 2, cy3 + 30);

      // Wire from capacitor to bottom-left
      cCtx.strokeStyle = '#475569';
      cCtx.lineWidth = 2;
      cCtx.beginPath();
      cCtx.moveTo(capX - capGap, cy3);
      cCtx.lineTo(cx4, cy3);
      cCtx.stroke();

      // Left wire (battery)
      cCtx.beginPath();
      cCtx.moveTo(cx4, cy3);
      cCtx.lineTo(cx4, cy4 - 70);
      cCtx.stroke();

      // Battery symbol
      const batY = (cy1 + cy4) / 2;
      cCtx.strokeStyle = '#22c55e';
      cCtx.lineWidth = 3;
      cCtx.beginPath();
      cCtx.moveTo(cx4 - 12, batY - 8);
      cCtx.lineTo(cx4 + 12, batY - 8);
      cCtx.stroke();
      cCtx.lineWidth = 1.5;
      cCtx.beginPath();
      cCtx.moveTo(cx4 - 6, batY + 2);
      cCtx.lineTo(cx4 + 6, batY + 2);
      cCtx.stroke();

      cCtx.fillStyle = '#22c55e';
      cCtx.font = '11px sans-serif';
      cCtx.textAlign = 'center';
      cCtx.fillText('V', cx4 - 18, batY);

      // Wire from battery to top-left
      cCtx.strokeStyle = '#475569';
      cCtx.lineWidth = 2;
      cCtx.beginPath();
      cCtx.moveTo(cx4, batY - 15);
      cCtx.lineTo(cx4, cy1);
      cCtx.stroke();
      cCtx.beginPath();
      cCtx.moveTo(cx4, batY + 8);
      cCtx.lineTo(cx4, cy4 - 70);
      cCtx.stroke();

      // Animate moving dots for current
      const speed = Math.abs(current) * 30;
      const dotPhase = (t * speed) % 40;
      const dotColor = current > 0 ? '#22d3ee' : '#f97316';
      cCtx.fillStyle = dotColor;
      cCtx.shadowColor = dotColor;
      cCtx.shadowBlur = 6;

      // Dots along top wire
      for (let d = dotPhase; d < 200; d += 40) {
        const dx = cx1 + d;
        if (dx < cx2) {
          cCtx.beginPath();
          cCtx.arc(dx, cy1, 3, 0, Math.PI * 2);
          cCtx.fill();
        }
      }
      // Dots along right wire
      for (let d = dotPhase; d < 180; d += 40) {
        cCtx.beginPath();
        cCtx.arc(cx2, cy1 + d, 3, 0, Math.PI * 2);
        cCtx.fill();
      }
      // Dots along bottom wire
      for (let d = dotPhase; d < 200; d += 40) {
        const dx = cx2 - d;
        if (dx > cx4) {
          cCtx.beginPath();
          cCtx.arc(dx, cy3, 3, 0, Math.PI * 2);
          cCtx.fill();
        }
      }
      // Dots along left wire
      for (let d = dotPhase; d < 180; d += 40) {
        cCtx.beginPath();
        cCtx.arc(cx4, cy3 - d, 3, 0, Math.PI * 2);
        cCtx.fill();
      }
      cCtx.shadowBlur = 0;

      // Regime label
      cCtx.fillStyle = regimeColor;
      cCtx.font = 'bold 12px sans-serif';
      cCtx.textAlign = 'center';
      cCtx.fillText(regime.toUpperCase(), CIRC_W / 2, 25);

      // Current display
      cCtx.fillStyle = '#94a3b8';
      cCtx.font = '11px monospace';
      cCtx.textAlign = 'center';
      cCtx.fillText(`Vc = ${v.toFixed(3)}V`, CIRC_W / 2, CIRC_H - 10);

      // === VOLTAGE PLOT ===
      const pPad = 50;
      const pL = pPad;
      const pR = PLOT_W - 15;
      const pT = 35;
      const pB = PLOT_H - 35;
      const pW = pR - pL;
      const pH = pB - pT;

      pCtx.fillStyle = '#0a0a1a';
      pCtx.fillRect(0, 0, PLOT_W, PLOT_H);

      const glow2 = pCtx.createRadialGradient(PLOT_W / 2, PLOT_H / 2, 0, PLOT_W / 2, PLOT_H / 2, 200);
      glow2.addColorStop(0, 'rgba(14, 165, 233, 0.03)');
      glow2.addColorStop(1, 'rgba(10, 10, 26, 0)');
      pCtx.fillStyle = glow2;
      pCtx.fillRect(0, 0, PLOT_W, PLOT_H);

      // Grid
      pCtx.strokeStyle = '#1a1a3a';
      pCtx.lineWidth = 0.5;
      for (let i = 0; i <= 4; i++) {
        const y = pT + (pH / 4) * i;
        pCtx.beginPath();
        pCtx.moveTo(pL, y);
        pCtx.lineTo(pR, y);
        pCtx.stroke();
      }

      // Steady-state line V=1
      pCtx.strokeStyle = '#22c55e44';
      pCtx.lineWidth = 1;
      pCtx.setLineDash([4, 4]);
      pCtx.beginPath();
      pCtx.moveTo(pL, pT + pH * 0.1);
      pCtx.lineTo(pR, pT + pH * 0.1);
      pCtx.stroke();
      pCtx.setLineDash([]);
      pCtx.fillStyle = '#22c55e';
      pCtx.font = '10px sans-serif';
      pCtx.textAlign = 'right';
      pCtx.fillText('V=1', pR, pT + pH * 0.1 - 4);

      // Axes
      pCtx.strokeStyle = '#475569';
      pCtx.lineWidth = 1;
      pCtx.beginPath();
      pCtx.moveTo(pL, pT);
      pCtx.lineTo(pL, pB);
      pCtx.lineTo(pR, pB);
      pCtx.stroke();

      // Draw trail
      const trail = stateRef.current.trail;
      if (trail.length > 1) {
        const tMax2 = Math.max(trail[trail.length - 1].t, TIME_WINDOW);
        const tMin = tMax2 - TIME_WINDOW;
        // Scale: 0 to ~1.5 maps to plot height
        const scaleV = pH / 1.5;

        pCtx.beginPath();
        pCtx.strokeStyle = regimeColor;
        pCtx.lineWidth = 2;
        let started = false;
        for (const pt of trail) {
          if (pt.t < tMin) continue;
          const px = pL + ((pt.t - tMin) / TIME_WINDOW) * pW;
          const py = pB - pt.v * scaleV;
          if (!started) { pCtx.moveTo(px, py); started = true; }
          else pCtx.lineTo(px, py);
        }
        pCtx.stroke();

        // Current point
        const last = trail[trail.length - 1];
        const cpx = pL + ((last.t - tMin) / TIME_WINDOW) * pW;
        const cpy = pB - last.v * scaleV;
        pCtx.beginPath();
        pCtx.arc(cpx, cpy, 4, 0, Math.PI * 2);
        pCtx.fillStyle = regimeColor;
        pCtx.fill();
      }

      // Labels
      pCtx.fillStyle = '#e2e8f0';
      pCtx.font = 'bold 13px sans-serif';
      pCtx.textAlign = 'left';
      pCtx.fillText('Capacitor Voltage Vc(t)', pL, 20);

      pCtx.fillStyle = '#94a3b8';
      pCtx.font = '11px sans-serif';
      pCtx.textAlign = 'center';
      pCtx.fillText('Time (t)', pL + pW / 2, PLOT_H - 6);

      pCtx.textAlign = 'right';
      pCtx.font = '10px sans-serif';
      pCtx.fillText('1.5', pL - 4, pT + 4);
      pCtx.fillText('0', pL - 4, pB + 4);

      pCtx.fillStyle = '#64748b';
      pCtx.font = '11px monospace';
      pCtx.textAlign = 'right';
      pCtx.fillText(`t = ${t.toFixed(1)}s`, pR, PLOT_H - 6);

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [resistance, inductance, capacitance, resetKey, running, solve, getRegime]);

  useEffect(() => {
    stateRef.current.running = running;
  }, [running]);

  const handleReset = () => {
    stateRef.current.time = 0;
    stateRef.current.trail = [];
    setRunning(true);
    setResetKey((k) => k + 1);
  };

  const regime = getRegime(resistance, inductance, capacitance);
  const regimeColor =
    regime === 'underdamped' ? '#22d3ee' :
    regime === 'critically damped' ? '#f97316' :
    '#ef4444';

  return (
    <div>
      <div className="flex flex-wrap gap-4 justify-center">
        <canvas
          ref={circuitCanvasRef}
          width={CIRC_W}
          height={CIRC_H}
          className="rounded-lg"
          style={{ maxWidth: '100%' }}
        />
        <canvas
          ref={plotCanvasRef}
          width={PLOT_W}
          height={PLOT_H}
          className="rounded-lg"
          style={{ maxWidth: '100%' }}
        />
      </div>
      <div className="mt-3 border border-border rounded-lg p-4 bg-white dark:bg-gray-800/50">
        <div className="flex flex-wrap gap-6 mb-3">
          <label className="flex flex-col gap-1 text-sm text-foreground/80">
            <span>Resistance <em>R</em> = {resistance.toFixed(1)}</span>
            <RangeInput
              min={0.1}
              max={5}
              step={0.1}
              value={resistance}
              onChange={(e) => setResistance(parseFloat(e.target.value))}
              className="w-36"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-foreground/80">
            <span>Inductance <em>L</em> = {inductance.toFixed(1)}</span>
            <RangeInput
              min={0.1}
              max={3}
              step={0.1}
              value={inductance}
              onChange={(e) => setInductance(parseFloat(e.target.value))}
              className="w-36"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-foreground/80">
            <span>Capacitance <em>C</em> = {capacitance.toFixed(2)}</span>
            <RangeInput
              min={0.05}
              max={2}
              step={0.05}
              value={capacitance}
              onChange={(e) => setCapacitance(parseFloat(e.target.value))}
              className="w-36"
            />
          </label>
        </div>
        <div className="flex items-center gap-3">
          <ActionButton
            primary
            tone="blue"
            size="default"
            onClick={() => setRunning(!running)}
            className="gap-1.5"
          >
            {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={handleReset} size="default" className="gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </ActionButton>
          <span
            className="ml-auto text-xs font-semibold px-2 py-1 rounded"
            style={{ color: regimeColor, borderColor: regimeColor, border: '1px solid' }}
          >
            {regime}
          </span>
        </div>
      </div>
    </div>
  );
}
