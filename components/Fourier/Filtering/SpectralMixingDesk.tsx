'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  DemoNote,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { INK, useCanvas } from '@/components/Calculus/shared/plot';
import { useLoop, pointerFraction } from '@/components/Fourier/shared/kit';
import { fft } from '@/lib/fourier/fft';
import {
  binGains,
  filterSpectrum,
  logFrequency,
  logPosition,
  presetGain,
  type FilterKind,
  type GainCurve,
} from '@/lib/fourier/filter';
import { normalize, resample, synthesize, type SoundId } from '@/lib/fourier/signals';

/**
 * Spectral Mixing Desk: a sound, its spectrum, and a gain curve you draw
 * over the spectrum with a finger. The filtered sound is the inverse FFT
 * of spectrum × gain, played through WebAudio so you can flip between the
 * original and the filtered version while it loops.
 */

const SR = 16384;
const N = 32768; // two seconds
const F_MIN = 40;
const F_MAX = SR / 2;
const POINTS = 160;
const DB_FLOOR = -90;
const TRACE = 768; // samples in the time-domain window (about 47 ms)

type Source = SoundId | 'mic';

const SOURCES: { value: Source; label: string }[] = [
  { value: 'voice', label: 'Voice “ah”' },
  { value: 'chord', label: 'Chord' },
  { value: 'noisy', label: 'Noisy sine' },
  { value: 'mic', label: 'Microphone' },
];

const PRESETS: { value: FilterKind; label: string }[] = [
  { value: 'flat', label: 'Flat' },
  { value: 'lowpass', label: 'Low-pass' },
  { value: 'highpass', label: 'High-pass' },
  { value: 'bandpass', label: 'Band-pass' },
  { value: 'notch', label: 'Notch' },
];

const DEFAULT_CUTOFF: Record<FilterKind, number> = { flat: 1000, lowpass: 600, highpass: 1500, bandpass: 1100, notch: 440 };

const curveFor = (kind: FilterKind, cutoff: number): GainCurve =>
  presetGain(kind, cutoff, { fMin: F_MIN, fMax: F_MAX, points: POINTS, width: kind === 'notch' ? 0.35 : 1.2, softness: 0.5 });

/** Peak dB of the spectrum in `bands` log-spaced bands, for drawing. */
function bandLevels(re: Float64Array, im: Float64Array, bands: number): Float64Array {
  const out = new Float64Array(bands).fill(DB_FLOOR);
  const ref = N / 4; // a full-scale sine reads about 0 dB
  for (let k = 1; k < N / 2; k++) {
    const f = (k * SR) / N;
    if (f < F_MIN) continue;
    const b = Math.min(bands - 1, Math.floor(logPosition(f, F_MIN, F_MAX) * bands));
    const db = 20 * Math.log10(Math.hypot(re[k], im[k]) / ref + 1e-12);
    if (db > out[b]) out[b] = db;
  }
  return out;
}

function fmtHz(f: number): string {
  return f >= 1000 ? `${(f / 1000).toFixed(f >= 10000 ? 0 : 1)} kHz` : `${Math.round(f)} Hz`;
}

export function SpectralMixingDesk() {
  const [source, setSource] = useState<Source>('voice');
  const [mic, setMic] = useState<Float64Array | null>(null);
  const [micStatus, setMicStatus] = useState<string | null>(null);
  const [preset, setPreset] = useState<FilterKind | 'custom'>('lowpass');
  const [cutoff, setCutoff] = useState(DEFAULT_CUTOFF.lowpass);
  const [curve, setCurve] = useState<GainCurve>(() => curveFor('lowpass', DEFAULT_CUTOFF.lowpass));
  const [playing, setPlaying] = useState(false);
  const [listen, setListen] = useState<'original' | 'filtered'>('filtered');
  const [playhead, setPlayhead] = useState(0.5); // seconds, where the trace window sits

  const frameRef = useRef<HTMLDivElement>(null);

  const signal = useMemo(() => {
    if (source === 'mic') return mic ?? new Float64Array(N);
    return synthesize(source, N, SR);
  }, [source, mic]);
  const spectrum = useMemo(() => fft(signal), [signal]);
  const levels = useMemo(() => bandLevels(spectrum.re, spectrum.im, 360), [spectrum]);

  // the filtered signal follows the curve, at most once per frame while drawing
  const [filtered, setFiltered] = useState<Float64Array>(() => new Float64Array(N));
  useEffect(() => {
    const id = requestAnimationFrame(() => setFiltered(filterSpectrum(spectrum.re, spectrum.im, binGains(curve, N, SR))));
    return () => cancelAnimationFrame(id);
  }, [spectrum, curve]);

  const applyPreset = (kind: FilterKind, f = DEFAULT_CUTOFF[kind]) => {
    setPreset(kind);
    setCutoff(f);
    setCurve(curveFor(kind, f));
  };

  // ---- drawing the gain curve ----
  const last = useRef<[number, number] | null>(null);
  const paint = useCallback((u: number, v: number) => {
    const g = Math.min(1, Math.max(0, 1 - (v * 1.0 - 0.06) / 0.86));
    setCurve((c) => {
      const gains = Float64Array.from(c.gains);
      const prev = last.current ?? [u, g];
      const i0 = Math.round(prev[0] * (POINTS - 1));
      const i1 = Math.round(Math.min(1, Math.max(0, u)) * (POINTS - 1));
      const lo = Math.max(0, Math.min(i0, i1));
      const hi = Math.min(POINTS - 1, Math.max(i0, i1));
      for (let i = lo; i <= hi; i++) gains[i] = i1 === i0 ? g : prev[1] + ((g - prev[1]) * (i - i0)) / (i1 - i0);
      last.current = [Math.min(1, Math.max(0, u)), g];
      return { ...c, gains };
    });
    setPreset('custom');
  }, []);

  const { canvasRef: specCanvas } = useCanvas(
    (ctx, w, h) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      const top = h * 0.06;
      const plotH = h * 0.86;
      const sy = (db: number) => top + ((0 - db) / -DB_FLOOR) * plotH;
      const gy = (g: number) => top + (1 - g) * plotH;

      // frequency grid
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.textBaseline = 'bottom';
      ctx.textAlign = 'center';
      for (const f of [50, 100, 200, 500, 1000, 2000, 5000]) {
        const x = Math.round(logPosition(f, F_MIN, F_MAX) * w) + 0.5;
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x, top + plotH);
        ctx.stroke();
        ctx.fillStyle = INK.muted;
        ctx.fillText(fmtHz(f), x, h - 1);
      }

      // spectra: original in grey, filtered in violet (filtering adds 20·log₁₀ g to each band)
      const bands = levels.length;
      const drawSpectrum = (gain: boolean, fill: string, stroke: string) => {
        ctx.beginPath();
        ctx.moveTo(0, sy(DB_FLOOR));
        for (let b = 0; b < bands; b++) {
          const u = (b + 0.5) / bands;
          const g = gain ? curve.gains[Math.round(u * (POINTS - 1))] : 1;
          const db = Math.max(DB_FLOOR, levels[b] + 20 * Math.log10(g + 1e-9));
          ctx.lineTo(u * w, sy(db));
        }
        ctx.lineTo(w, sy(DB_FLOOR));
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1;
        ctx.stroke();
      };
      drawSpectrum(false, 'rgba(148, 163, 184, 0.16)', 'rgba(148, 163, 184, 0.45)');
      drawSpectrum(true, 'rgba(168, 85, 247, 0.35)', 'rgba(192, 132, 252, 0.95)');

      // the gain curve
      ctx.beginPath();
      for (let i = 0; i < POINTS; i++) {
        const x = (i / (POINTS - 1)) * w;
        const y = gy(curve.gains[i]);
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = 'rgba(251, 191, 36, 0.6)';
      ctx.shadowBlur = 8;
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = INK.text;
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      ctx.fillText('Draw the gain curve here', 8, 4);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('gain 1', w - 6, gy(1) + 2);
      ctx.textBaseline = 'bottom';
      ctx.fillText('gain 0', w - 6, gy(0) - 2);
    },
    [levels, curve],
  );

  const { canvasRef: traceCanvas } = useCanvas(
    (ctx, w, h) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      const mid = h / 2;
      ctx.strokeStyle = INK.grid;
      ctx.beginPath();
      ctx.moveTo(0, mid + 0.5);
      ctx.lineTo(w, mid + 0.5);
      ctx.stroke();
      const start = Math.min(N - TRACE, Math.max(0, Math.floor(playhead * SR) - TRACE / 2));
      const draw = (x: Float64Array, color: string, width: number) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        for (let i = 0; i < TRACE; i++) {
          const px = (i / (TRACE - 1)) * w;
          const py = mid - x[start + i] * (h * 0.55);
          if (i) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
        }
        ctx.stroke();
      };
      draw(signal, 'rgba(148, 163, 184, 0.6)', 1.25);
      draw(filtered, '#c084fc', 2);
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
      ctx.fillText('original', 8, 4);
      ctx.fillStyle = '#c084fc';
      ctx.fillText('filtered', 64, 4);
      ctx.fillStyle = INK.muted;
      ctx.textAlign = 'right';
      ctx.fillText(`${((TRACE / SR) * 1000).toFixed(0)} ms at t = ${(start / SR).toFixed(2)} s`, w - 6, 4);
    },
    [signal, filtered, playhead],
  );

  // ---- audio ----
  const audio = useRef<{
    ctx: AudioContext;
    sources: AudioBufferSourceNode[];
    gains: GainNode[];
    startedAt: number;
  } | null>(null);
  const listenRef = useRef(listen);
  listenRef.current = listen;

  const stopSources = () => {
    const a = audio.current;
    if (!a) return;
    a.sources.forEach((s) => {
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
      s.disconnect();
    });
    a.gains.forEach((g) => g.disconnect());
    a.sources = [];
    a.gains = [];
  };

  // Create and unlock the context inside a click handler: iOS Safari only allows
  // audio to start from a user gesture, not from the debounced timer below.
  const ensureAudio = useCallback(() => {
    if (!audio.current) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audio.current = { ctx: new Ctx(), sources: [], gains: [], startedAt: 0 };
    }
    void audio.current.ctx.resume();
    return audio.current;
  }, []);

  const startSources = useCallback((orig: Float64Array, filt: Float64Array, offset: number) => {
    const a = ensureAudio();
    stopSources();
    const { ctx } = a;
    const when = ctx.currentTime + 0.03;
    [orig, filt].forEach((data, i) => {
      const buf = ctx.createBuffer(1, N, SR);
      buf.getChannelData(0).set(Float32Array.from(data, (v) => Math.max(-1, Math.min(1, v))));
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const g = ctx.createGain();
      const on = (i === 0) === (listenRef.current === 'original');
      g.gain.value = on ? 0.9 : 0;
      src.connect(g).connect(ctx.destination);
      src.start(when, offset % (N / SR));
      a.sources.push(src);
      a.gains.push(g);
    });
    a.startedAt = when - offset;
  }, [ensureAudio]);

  const currentOffset = () => {
    const a = audio.current;
    return a ? (((a.ctx.currentTime - a.startedAt) % (N / SR)) + N / SR) % (N / SR) : 0;
  };

  // restart with fresh buffers when the sound or filter changes mid-play (debounced while drawing)
  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => startSources(signal, filtered, currentOffset()), 120);
    return () => clearTimeout(id);
  }, [playing, signal, filtered, startSources]);

  useEffect(() => {
    if (!playing) stopSources();
  }, [playing]);

  useEffect(() => {
    const a = audio.current;
    if (!a || a.gains.length < 2) return;
    const t = a.ctx.currentTime;
    a.gains[0].gain.setTargetAtTime(listen === 'original' ? 0.9 : 0, t, 0.015);
    a.gains[1].gain.setTargetAtTime(listen === 'filtered' ? 0.9 : 0, t, 0.015);
  }, [listen]);

  useEffect(
    () => () => {
      stopSources();
      void audio.current?.ctx.close();
      audio.current = null;
    },
    [],
  );

  useLoop(frameRef, playing, () => setPlayhead(currentOffset()));

  // stop when scrolled away, so a forgotten loop does not keep playing
  useEffect(() => {
    const el = frameRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) setPlaying(false);
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // ---- microphone ----
  const recordMic = async () => {
    setPlaying(false);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicStatus('This browser cannot record audio here.');
      return;
    }
    try {
      setMicStatus('Recording 2 seconds… say “aaah” or whistle.');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      const done = new Promise<void>((resolve) => (rec.onstop = () => resolve()));
      rec.start();
      await new Promise((r) => setTimeout(r, 2200));
      rec.stop();
      await done;
      stream.getTracks().forEach((t) => t.stop());
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const decodeCtx = new Ctx();
      const decoded = await decodeCtx.decodeAudioData(await new Blob(chunks).arrayBuffer());
      void decodeCtx.close();
      const raw = resample(decoded.getChannelData(0), decoded.sampleRate, SR, N);
      setMic(normalize(raw, 0.8, SR));
      setSource('mic');
      setMicStatus('Recorded. Draw on the spectrum and press play.');
    } catch {
      setMicStatus('Microphone unavailable or permission denied.');
    }
  };

  const chooseSource = (s: Source) => {
    if (s === 'mic' && !mic) {
      void recordMic();
      return;
    }
    setSource(s);
  };

  const showCutoff = preset !== 'custom' && preset !== 'flat';

  return (
    <DemoFrame>
      <div ref={frameRef} className="bg-[#0a0a1a]">
        <canvas
          ref={specCanvas}
          className="h-[260px] w-full cursor-crosshair touch-none sm:h-[300px]"
          role="img"
          aria-label="Spectrum of the sound with a drawable gain curve"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            last.current = null;
            paint(...pointerFraction(e));
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) paint(...pointerFraction(e));
          }}
          onPointerUp={() => (last.current = null)}
        />
        <canvas ref={traceCanvas} className="h-[120px] w-full border-t border-white/5" role="img" aria-label="Original and filtered waveforms" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup aria-label="Sound" options={SOURCES} value={source} onValueChange={chooseSource} />
          {mic && (
            <ActionButton onClick={() => void recordMic()} size="sm">
              Record again
            </ActionButton>
          )}
        </div>
        {micStatus && source === 'mic' && <p className="text-xs text-muted-foreground">{micStatus}</p>}
        {micStatus && source !== 'mic' && !mic && <p className="text-xs text-muted-foreground">{micStatus}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Filter preset"
            options={PRESETS}
            value={preset === 'custom' ? ('' as FilterKind) : preset}
            onValueChange={(k) => applyPreset(k)}
          />
          {preset === 'custom' && <span className="text-xs text-muted-foreground">Custom curve</span>}
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <ActionButton
            primary
            onClick={() => {
              if (!playing) ensureAudio();
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Stop' : 'Play'}
          </ActionButton>
          <OptionGroup
            aria-label="Listen to"
            options={[
              { value: 'original' as const, label: 'Hear original' },
              { value: 'filtered' as const, label: 'Hear filtered' },
            ]}
            value={listen}
            onValueChange={setListen}
          />
          {showCutoff && (
            <LabeledSlider
              className="min-w-[200px] flex-1"
              label={preset === 'lowpass' || preset === 'highpass' ? 'Cutoff' : 'Centre'}
              value={logPosition(cutoff, F_MIN, F_MAX)}
              displayValue={fmtHz(cutoff)}
              min={0.05}
              max={0.95}
              step={0.002}
              onValueChange={(u) => applyPreset(preset as FilterKind, logFrequency(u, F_MIN, F_MAX))}
            />
          )}
        </div>
        <DemoNote>
          The whole two-second clip is transformed at once ({N.toLocaleString()}-point FFT at {SR.toLocaleString()} samples
          per second). Each frequency bin is multiplied by the curve&apos;s gain, and its negative-frequency mirror by the same
          gain, then an inverse FFT gives the filtered sound. Because the gain is applied to the whole clip, the filter has
          no delay: it sees the future as well as the past, which a live filter cannot.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
