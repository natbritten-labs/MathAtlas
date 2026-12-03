'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { generateInspiralWaveform } from '@/lib/relativity/waves';
import type { WaveformPoint } from '@/lib/relativity/types';
import { RangeInput } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Inspiral Chirp Signal
// ---------------------------------------------------------------------------
// Plots h(t) showing the inspiral chirp: frequency and amplitude increase
// as coalescence approaches. Sonifies the chirp using Web Audio API.
// ---------------------------------------------------------------------------

function drawWaveform(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  waveform: WaveformPoint[],
  playbackProgress: number, // -1 if not playing, else 0..1
) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0a0a1a';
  ctx.fillRect(0, 0, W, H);

  if (waveform.length < 2) {
    ctx.fillStyle = '#6b7280';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('No waveform data', W / 2, H / 2);
    return;
  }

  const pad = { top: 30, right: 20, bottom: 50, left: 55 };
  const plotW = W - pad.left - pad.right;
  const plotH = (H - pad.top - pad.bottom) * 0.48;

  // Strain plot (top)
  const strainTop = pad.top;
  const strainMid = strainTop + plotH / 2;

  // Frequency plot (bottom)
  const freqTop = strainTop + plotH + 30;
  const freqH = plotH;

  const tMin = waveform[0].t;
  const tMax = waveform[waveform.length - 1].t;

  // Find amplitude and frequency ranges
  let maxAmp = 0;
  let maxFreq = 0;
  for (const pt of waveform) {
    const absH = Math.abs(pt.hPlus);
    if (absH > maxAmp) maxAmp = absH;
    if (pt.frequency > maxFreq) maxFreq = pt.frequency;
  }
  if (maxAmp === 0) maxAmp = 1;
  if (maxFreq === 0) maxFreq = 1;

  const toX = (t: number) => pad.left + ((t - tMin) / (tMax - tMin)) * plotW;
  const toYStrain = (h: number) => strainMid - (h / maxAmp) * (plotH * 0.45);
  const toYFreq = (f: number) => freqTop + freqH - (f / maxFreq) * freqH * 0.9;

  // Grid lines
  ctx.strokeStyle = '#1e1e3a';
  ctx.lineWidth = 1;

  // Strain zero line
  ctx.beginPath();
  ctx.moveTo(pad.left, strainMid);
  ctx.lineTo(W - pad.right, strainMid);
  ctx.stroke();

  // Frequency zero line
  ctx.beginPath();
  ctx.moveTo(pad.left, freqTop + freqH);
  ctx.lineTo(W - pad.right, freqTop + freqH);
  ctx.stroke();

  // Axes
  ctx.strokeStyle = '#374151';
  ctx.lineWidth = 1;
  // Strain Y axis
  ctx.beginPath();
  ctx.moveTo(pad.left, strainTop);
  ctx.lineTo(pad.left, strainTop + plotH);
  ctx.stroke();
  // Freq Y axis
  ctx.beginPath();
  ctx.moveTo(pad.left, freqTop);
  ctx.lineTo(pad.left, freqTop + freqH);
  ctx.stroke();
  // X axes
  ctx.beginPath();
  ctx.moveTo(pad.left, strainTop + plotH);
  ctx.lineTo(W - pad.right, strainTop + plotH);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(pad.left, freqTop + freqH);
  ctx.lineTo(W - pad.right, freqTop + freqH);
  ctx.stroke();

  // ---------------------------------------------------------------------------
  // Draw strain waveform h+(t)
  // ---------------------------------------------------------------------------
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < waveform.length; i++) {
    const pt = waveform[i];
    const px = toX(pt.t);
    const py = toYStrain(pt.hPlus);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // h_cross as a fainter line
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < waveform.length; i++) {
    const pt = waveform[i];
    const px = toX(pt.t);
    const py = toYStrain(pt.hCross);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // ---------------------------------------------------------------------------
  // Draw frequency evolution f(t)
  // ---------------------------------------------------------------------------
  ctx.strokeStyle = '#a855f7';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < waveform.length; i++) {
    const pt = waveform[i];
    const px = toX(pt.t);
    const py = toYFreq(pt.frequency);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // ---------------------------------------------------------------------------
  // Playback cursor
  // ---------------------------------------------------------------------------
  if (playbackProgress >= 0 && playbackProgress <= 1) {
    const cursorT = tMin + playbackProgress * (tMax - tMin);
    const cx = toX(cursorT);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(cx, strainTop);
    ctx.lineTo(cx, freqTop + freqH);
    ctx.stroke();
    ctx.setLineDash([]);

    // Find closest waveform point
    const idx = Math.min(
      waveform.length - 1,
      Math.floor(playbackProgress * waveform.length),
    );
    const pt = waveform[idx];

    // Dot on strain curve
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, toYStrain(pt.hPlus), 3, 0, Math.PI * 2);
    ctx.fill();

    // Dot on freq curve
    ctx.beginPath();
    ctx.arc(cx, toYFreq(pt.frequency), 3, 0, Math.PI * 2);
    ctx.fill();

    // Readout
    ctx.fillStyle = '#f59e0b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`f = ${pt.frequency.toFixed(3)}`, cx + 6, freqTop + 12);
  }

  // ---------------------------------------------------------------------------
  // Labels
  // ---------------------------------------------------------------------------
  ctx.fillStyle = '#f59e0b';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Strain h(t)', W / 2, strainTop - 10);

  ctx.fillStyle = '#a855f7';
  ctx.fillText('Frequency f(t)', W / 2, freqTop - 8);

  // Y axis labels
  ctx.fillStyle = '#9ca3af';
  ctx.font = '10px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('h+', pad.left - 8, strainMid + 4);
  ctx.fillText('f', pad.left - 8, freqTop + freqH / 2);

  // X axis label
  ctx.textAlign = 'center';
  ctx.fillText('time', W / 2, H - 8);

  // Legend (top right)
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f59e0b';
  ctx.fillText('h+', W - pad.right - 5, strainTop + 12);
  ctx.fillStyle = 'rgba(34, 211, 238, 0.7)';
  ctx.fillText('hx', W - pad.right - 5, strainTop + 24);

  // Merger label
  ctx.fillStyle = '#ef4444';
  ctx.font = '9px sans-serif';
  ctx.textAlign = 'center';
  const mergerX = toX(tMax);
  ctx.fillText('merger', mergerX - 20, strainTop + plotH + 12);
}

export function InspiralChirpSignal() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const playStartRef = useRef<number>(0);
  const playDurationRef = useRef<number>(3); // seconds

  const [m1, setM1] = useState(30);
  const [m2, setM2] = useState(30);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(-1);

  // Generate waveform
  const [waveform, setWaveform] = useState<WaveformPoint[]>([]);

  useEffect(() => {
    const wf = generateInspiralWaveform(m1, m2, 0.01, 100, 2000);
    setWaveform(wf);
  }, [m1, m2]);

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio, 2);
    const w = parent.clientWidth;
    const h = 460;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    function draw() {
      animRef.current = requestAnimationFrame(draw);
      drawWaveform(ctx!, w, h, waveform, playbackProgress);
    }

    draw();

    return () => {
      cancelAnimationFrame(animRef.current);
    };
  }, [waveform, playbackProgress]);

  // Sonification: play the chirp through Web Audio API
  const playSonification = useCallback(() => {
    if (waveform.length < 2) return;

    // Create or resume audio context
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext();
    }
    const audioCtx = audioCtxRef.current;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    // Stop any existing playback
    if (oscillatorRef.current) {
      try { oscillatorRef.current.stop(); } catch { /* ignore */ }
    }

    const oscillator = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    oscillator.connect(gain);
    gain.connect(audioCtx.destination);

    oscillator.type = 'sine';

    // Map waveform frequency to audible range (100-1000 Hz)
    // and amplitude to gain
    const duration = playDurationRef.current;
    const now = audioCtx.currentTime;

    // Find frequency range in waveform
    let fMin = Infinity;
    let fMax = 0;
    let aMax = 0;
    for (const pt of waveform) {
      if (pt.frequency < fMin) fMin = pt.frequency;
      if (pt.frequency > fMax) fMax = pt.frequency;
      const absH = Math.abs(pt.hPlus);
      if (absH > aMax) aMax = absH;
    }

    // Schedule frequency changes
    const nSteps = Math.min(waveform.length, 200);
    for (let i = 0; i < nSteps; i++) {
      const idx = Math.floor((i / nSteps) * waveform.length);
      const pt = waveform[idx];
      const t = now + (i / nSteps) * duration;

      // Map frequency: waveform freq -> 80-800 Hz (audible chirp)
      const fNorm = fMax > fMin ? (pt.frequency - fMin) / (fMax - fMin) : 0;
      const audibleFreq = 80 + fNorm * 720;
      oscillator.frequency.setValueAtTime(audibleFreq, t);

      // Map amplitude to gain (0 to 0.3)
      const ampNorm = aMax > 0 ? Math.abs(pt.hPlus) / aMax : 0;
      gain.gain.setValueAtTime(ampNorm * 0.3, t);
    }

    // Fade out at end
    gain.gain.setValueAtTime(0.3, now + duration - 0.05);
    gain.gain.linearRampToValueAtTime(0, now + duration);

    oscillator.start(now);
    oscillator.stop(now + duration);

    oscillatorRef.current = oscillator;
    gainRef.current = gain;
    playStartRef.current = Date.now();

    setIsPlaying(true);

    // Update playback progress
    const progressInterval = setInterval(() => {
      const elapsed = (Date.now() - playStartRef.current) / 1000;
      const progress = elapsed / duration;
      if (progress >= 1) {
        clearInterval(progressInterval);
        setIsPlaying(false);
        setPlaybackProgress(-1);
      } else {
        setPlaybackProgress(progress);
      }
    }, 30);

    oscillator.onended = () => {
      clearInterval(progressInterval);
      setIsPlaying(false);
      setPlaybackProgress(-1);
    };
  }, [waveform]);

  const stopSonification = useCallback(() => {
    if (oscillatorRef.current) {
      try { oscillatorRef.current.stop(); } catch { /* ignore */ }
      oscillatorRef.current = null;
    }
    setIsPlaying(false);
    setPlaybackProgress(-1);
  }, []);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (oscillatorRef.current) {
        try { oscillatorRef.current.stop(); } catch { /* ignore */ }
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
      }
    };
  }, []);

  // Compute chirp mass for display
  const totalMass = m1 + m2;
  const chirpMassVal = Math.pow(m1 * m2, 3 / 5) / Math.pow(totalMass, 1 / 5);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]">
        <canvas ref={canvasRef} className="w-full" style={{ height: 460 }} />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        {/* Mass sliders */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              m<sub>1</sub>: {m1} M<sub>&#x2609;</sub>
            </label>
            <RangeInput
              min={5}
              max={80}
              step={1}
              value={m1}
              onChange={(e) => setM1(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              m<sub>2</sub>: {m2} M<sub>&#x2609;</sub>
            </label>
            <RangeInput
              min={5}
              max={80}
              step={1}
              value={m2}
              onChange={(e) => setM2(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        {/* Playback controls */}
        <div className="flex gap-3 items-center">
          <button
            onClick={isPlaying ? stopSonification : playSonification}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              isPlaying
                ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                : 'bg-amber-500/20 text-amber-400 hover:bg-amber-500/30'
            }`}
          >
            {isPlaying ? 'Stop' : 'Play Chirp'}
          </button>

          {isPlaying && (
            <span className="text-xs text-amber-400 font-mono animate-pulse">
              Playing...
            </span>
          )}
        </div>

        {/* Info readout */}
        <div className="grid grid-cols-3 gap-2 text-xs font-mono bg-gray-100 dark:bg-gray-900/60 rounded p-2">
          <div>
            <span className="text-gray-500 block">M<sub>total</sub></span>
            <span className="text-white">{totalMass} M&#x2609;</span>
          </div>
          <div>
            <span className="text-gray-500 block">M<sub>chirp</sub></span>
            <span className="text-amber-400">{chirpMassVal.toFixed(2)} M&#x2609;</span>
          </div>
          <div>
            <span className="text-gray-500 block">Points</span>
            <span className="text-white">{waveform.length}</span>
          </div>
        </div>

        <p className="text-xs text-gray-500">
          The gravitational wave &quot;chirp&quot; signal from a compact binary inspiral. As the two objects
          spiral closer, the orbital frequency and wave amplitude increase until coalescence.
          Click &quot;Play Chirp&quot; to hear a sonified version mapped to audible frequencies.
          The chirp mass M<sub>c</sub> = (m<sub>1</sub>m<sub>2</sub>)<sup>3/5</sup> / (m<sub>1</sub>+m<sub>2</sub>)<sup>1/5</sup> determines the evolution.
        </p>
      </div>
    </div>
  );
}
