'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { audioOutput, playSamples, useMuted, useSound } from '@/components/Fourier/shared/audio';
import { MAGMA, useLoop } from '@/components/Fourier/shared/kit';
import { INK } from '@/components/Fourier/shared/palette';
import { fmt } from '@/components/Fourier/shared/plot';
import { autocorrelationPitch, magnitudeSpectrum, spectrogram, toDb } from '@/lib/fourier/pitch';
import { DEMO_SOUNDS, demoSound, nearestNote, noteName, type DemoSoundId } from '@/lib/fourier/synth';

/**
 * A spectrogram: time across, frequency up, loudness as colour. It is drawn from built-in sounds
 * (always available) or, only after a click and the browser's permission prompt, from the
 * microphone. Microphone audio is analysed frame by frame in the page and then discarded.
 */

const ROWS = 200;
const MAX_HZ = 5000;
const SR = 22050;
const FRAME = 1024;
const HOP = 256;
const MIC_COLUMNS = 300;
const DB_FLOOR = -90;

type Status = 'idle' | 'playing' | 'listening' | 'denied' | 'unsupported';

/** Colour for a level in dB. */
function shade(db: number): [number, number, number] {
  const t = Math.min(255, Math.max(0, Math.round(((db - DB_FLOOR) / -DB_FLOOR) * 255))) * 3;
  return [MAGMA[t], MAGMA[t + 1], MAGMA[t + 2]];
}

/** Paint one spectrum (magnitudes in dB per bin) as column x of an RGBA image of height ROWS. */
function paintColumn(img: ImageData, x: number, levels: ArrayLike<number>, binHz: number) {
  for (let row = 0; row < ROWS; row++) {
    const f = ((ROWS - 1 - row + 0.5) / ROWS) * MAX_HZ;
    const k = Math.min(levels.length - 1, Math.round(f / binHz));
    const [r, g, b] = shade(levels[k]);
    const o = (row * img.width + x) * 4;
    img.data[o] = r;
    img.data[o + 1] = g;
    img.data[o + 2] = b;
    img.data[o + 3] = 255;
  }
}

const rowOf = (hz: number) => Math.round(ROWS - 1 - (hz / MAX_HZ) * ROWS);

export function LiveSpectrogram() {
  const [source, setSource] = useState<DemoSoundId>('vowels');
  const [status, setStatus] = useState<Status>('idle');
  const [playhead, setPlayhead] = useState(0);
  const [micPitch, setMicPitch] = useState<{ f: number; clarity: number }>({ f: 0, clarity: 0 });
  const [muted, setMuted] = useMuted();
  const ref = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sound = useSound(ref);
  const started = useRef(0);
  const mic = useRef<{ stream: MediaStream; nodes: AudioNode[]; analyser: AnalyserNode; buffer: Float32Array<ArrayBuffer>; rate: number } | null>(null);
  const micImage = useRef<ImageData | null>(null);
  // Whether the demo is mounted and on screen, checked again once the permission prompt returns.
  const present = useRef({ mounted: true, onScreen: true });

  const sound0 = useMemo(() => demoSound(source, SR), [source]);
  const sg = useMemo(() => spectrogram(sound0.samples, SR, FRAME, HOP), [sound0]);
  const duration = sound0.samples.length / SR;
  // Pitch track from every third frame, found by autocorrelation.
  const track = useMemo(() => {
    const out: { frame: number; f: number }[] = [];
    for (let f = 0; f < sg.frames; f += 3) {
      const p = autocorrelationPitch(sound0.samples.subarray(f * HOP, f * HOP + FRAME), SR, 80, 5000);
      if (p.clarity > 0.8) out.push({ frame: f, f: p.frequency });
    }
    return out;
  }, [sg, sound0]);

  // The whole spectrogram of the built-in sound, as an image.
  const synthImage = useMemo(() => {
    if (typeof ImageData === 'undefined' || sg.frames === 0) return null;
    const img = new ImageData(sg.frames, ROWS);
    for (let f = 0; f < sg.frames; f++) paintColumn(img, f, sg.data.subarray(f * sg.bins, (f + 1) * sg.bins), SR / FRAME);
    return img;
  }, [sg]);

  const drawSynth = useCallback(
    (head: number) => {
      const c = canvas.current;
      const ctx = c?.getContext('2d');
      if (!c || !ctx || !synthImage) return;
      if (c.width !== synthImage.width) c.width = synthImage.width;
      if (c.height !== ROWS) c.height = ROWS;
      ctx.putImageData(synthImage, 0, 0);
      const x = Math.round(head * synthImage.width);
      ctx.fillStyle = 'rgba(10, 10, 26, 0.82)';
      if (head < 1) ctx.fillRect(x, 0, synthImage.width - x, ROWS);
      ctx.fillStyle = INK.highlight;
      for (const p of track) if (p.frame <= x) ctx.fillRect(p.frame - 1, rowOf(p.f) - 1, 2, 2);
      if (head > 0 && head < 1) {
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.fillRect(x, 0, 1, ROWS);
      }
    },
    [synthImage, track],
  );

  const stopMic = useCallback(() => {
    const m = mic.current;
    mic.current = null;
    if (m) {
      m.stream.getTracks().forEach((t) => t.stop());
      m.nodes.forEach((n) => {
        try {
          n.disconnect();
        } catch {
          // already disconnected
        }
      });
    }
  }, []);

  useEffect(() => {
    const state = present.current;
    state.mounted = true;
    return () => {
      state.mounted = false;
      stopMic();
    };
  }, [stopMic]);

  // Release the microphone when the demo scrolls out of view.
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => {
      present.current.onScreen = entry.isIntersecting;
      if (!entry.isIntersecting && mic.current) {
        stopMic();
        setStatus('idle');
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [stopMic]);

  useEffect(() => {
    if (status !== 'listening') drawSynth(status === 'playing' ? playhead : playhead > 0 ? playhead : 1);
  }, [drawSynth, status, playhead]);

  useLoop(ref, status === 'playing' || status === 'listening', () => {
    if (status === 'playing') {
      const head = Math.min(1, (performance.now() - started.current) / 1000 / duration);
      setPlayhead(head);
      if (head >= 1) setStatus('idle');
      return;
    }
    const m = mic.current;
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!m || !c || !ctx) return;
    m.analyser.getFloatTimeDomainData(m.buffer);
    const levels = Array.from(magnitudeSpectrum(m.buffer, m.buffer.length), (v) => toDb(v));
    let img = micImage.current;
    if (!img || img.width !== MIC_COLUMNS) {
      img = new ImageData(MIC_COLUMNS, ROWS);
      for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
      micImage.current = img;
    }
    // scroll left by one column and paint the newest spectrum on the right
    for (let row = 0; row < ROWS; row++) {
      const o = row * MIC_COLUMNS * 4;
      img.data.copyWithin(o, o + 4, o + MIC_COLUMNS * 4);
    }
    paintColumn(img, MIC_COLUMNS - 1, levels, m.rate / m.buffer.length);
    // pitch from the frame, decimated by two to halve the work
    const half = new Float64Array(m.buffer.length / 2);
    for (let i = 0; i < half.length; i++) half[i] = (m.buffer[2 * i] + m.buffer[2 * i + 1]) / 2;
    const p = autocorrelationPitch(half, m.rate / 2, 70, 1000);
    if (p.clarity > 0.85 && p.frequency < MAX_HZ) {
      const row = rowOf(p.frequency);
      for (let dy = -1; dy <= 0; dy++) {
        const o = ((row + dy) * MIC_COLUMNS + MIC_COLUMNS - 1) * 4;
        if (o >= 0 && o < img.data.length) img.data.set([253, 224, 71, 255], o);
      }
    }
    setMicPitch({ f: p.clarity > 0.85 ? p.frequency : 0, clarity: p.clarity });
    if (c.width !== MIC_COLUMNS) c.width = MIC_COLUMNS;
    if (c.height !== ROWS) c.height = ROWS;
    ctx.putImageData(img, 0, 0);
  });

  const play = () => {
    stopMic();
    if (!muted) sound.play((ctx, out) => playSamples(ctx, out, sound0.samples, SR, { onEnded: sound.ended }));
    started.current = performance.now();
    setPlayhead(0);
    setStatus('playing');
  };

  const listen = async () => {
    sound.stop();
    const md = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
    const audio = audioOutput();
    if (!md?.getUserMedia || !audio) {
      setStatus('unsupported');
      return;
    }
    try {
      const stream = await md.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      // The reader may have left, or scrolled away, while the browser was asking: release it at once.
      if (!present.current.mounted || !present.current.onScreen) {
        stream.getTracks().forEach((t) => t.stop());
        if (present.current.mounted) setStatus('idle');
        return;
      }
      stopMic();
      const src = audio.ctx.createMediaStreamSource(stream);
      const analyser = audio.ctx.createAnalyser();
      analyser.fftSize = 2048;
      src.connect(analyser); // to the analyser only: nothing goes to the speakers
      mic.current = { stream, nodes: [src, analyser], analyser, buffer: new Float32Array(analyser.fftSize), rate: audio.ctx.sampleRate || 48000 };
      micImage.current = null;
      setStatus('listening');
    } catch {
      setStatus('denied');
    }
  };

  const describe: Record<DemoSoundId, string> = {
    whistle: 'A whistle is nearly one pure frequency, so it draws a single bright line that rises and falls with the tune. The yellow dots are the pitch found by autocorrelation, and they sit on the line.',
    chords: 'Each chord is a stack of horizontal lines: every note contributes its fundamental and a few harmonics above it. When the chord changes, the whole stack jumps at once.',
    vowels: 'A sung vowel is a comb of evenly spaced harmonics, all multiples of the pitch. The brighter bands across the comb are the formants, and they jump when the vowel changes while the comb hardly moves.',
    birdsong: 'Each chirp falls by about 1,400 hertz in a sixth of a second, a steep stroke. Fast sweeps smear slightly: a 1024-sample window cannot be sharp in both time and frequency.',
  };

  let message: string;
  if (status === 'listening')
    message =
      micPitch.f > 0
        ? `Hearing a pitch of ${fmt(micPitch.f, 0)} Hz, near ${noteName(nearestNote(micPitch.f).midi)}. Hum, whistle or sing a vowel and watch the harmonics; speak and watch the formants move.`
        : 'Listening. Hum or whistle a steady note and a yellow pitch trace will appear; noise and consonants spread across all frequencies with no comb.';
  else if (status === 'denied') message = 'The microphone was not made available, so nothing is being heard. The built-in sounds below work without it.';
  else if (status === 'unsupported') message = 'This browser does not offer microphone access to pages. The built-in sounds below work without it.';
  else if (status === 'playing' || playhead > 0) message = describe[source];
  else message = 'Press Play to draw the built-in sound as it plays, or use your microphone. Time runs left to right, frequency upwards, and brighter means louder.';

  const freqTicks = [0, 1000, 2000, 3000, 4000, 5000];

  return (
    <DemoFrame>
      <div ref={ref} className="p-3 sm:p-4">
        <div className="relative pl-9">
          <canvas ref={canvas} width={sg.frames || MIC_COLUMNS} height={ROWS} className="block h-[220px] w-full rounded sm:h-[260px]" style={{ background: INK.background }} role="img" aria-label="Spectrogram: time to the right, frequency upwards, loudness as brightness; yellow dots mark the detected pitch" />
          {freqTicks.map((f) => (
            <span key={f} className="absolute left-0 -translate-y-1/2 font-mono text-[10px] text-muted-foreground" style={{ top: `${100 - (f / MAX_HZ) * 100}%` }}>
              {f === 0 ? '0' : `${f / 1000}k`}
            </span>
          ))}
        </div>
        <p className="mt-1 pl-9 text-[11px] text-muted-foreground">{status === 'listening' ? 'the last few seconds, newest on the right; hertz up the side' : `${fmt(duration, 1)} seconds across; hertz up the side`}</p>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={status === 'listening' ? (micPitch.f > 0 ? `${fmt(micPitch.f, 0)} Hz` : '—') : `${fmt((SR / FRAME), 1)} Hz`} label={status === 'listening' ? 'pitch now' : 'frequency step per row of the FFT'} />
          <DemoStat value={status === 'listening' ? (micPitch.f > 0 ? noteName(nearestNote(micPitch.f).midi) : '—') : `${fmt((1000 * FRAME) / SR, 0)} ms`} label={status === 'listening' ? 'nearest note' : 'window length'} />
          <DemoStat value={status === 'listening' ? 'on' : 'off'} label="microphone" tone={status === 'listening' ? 'rose' : undefined} />
        </div>
        <DemoCallout tone={status === 'denied' || status === 'unsupported' ? 'rose' : undefined}>{message}</DemoCallout>
        <OptionGroup
          aria-label="Built-in sound"
          options={DEMO_SOUNDS}
          value={source}
          onValueChange={(s) => {
            sound.stop();
            setSource(s);
            setPlayhead(0);
            if (status === 'playing') setStatus('idle');
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={play}>
            {status === 'playing' ? 'Restart' : 'Play'}
          </ActionButton>
          {status === 'listening' ? (
            <ActionButton
              onClick={() => {
                stopMic();
                setStatus('idle');
              }}
            >
              <MicOff className="mr-1 h-4 w-4" />
              Stop the microphone
            </ActionButton>
          ) : (
            <ActionButton onClick={() => void listen()}>
              <Mic className="mr-1 h-4 w-4" />
              Use my microphone
            </ActionButton>
          )}
          <ToggleButton pressed={muted} onPressedChange={setMuted} aria-label={muted ? 'Unmute sound' : 'Mute sound'}>
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            <span className="ml-1">{muted ? 'Muted' : 'Sound on'}</span>
          </ToggleButton>
        </div>
        <DemoNote>
          The microphone is only switched on when you press its button and your browser asks for permission. Nothing is recorded, stored or sent anywhere: each
          fraction of a second is turned into one column of colour inside this page and then thrown away. Built-in sounds are synthesised at 22 050 samples a
          second; each column is a Hann-windowed FFT of {FRAME} samples, stepped every {HOP}. Muted, the built-in sounds still draw.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
