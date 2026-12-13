'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';

/**
 * Sound for the Fourier demos. One AudioContext is shared by every demo on the page and is only
 * created from a click, so nothing plays or listens until the reader asks. Everything goes
 * through one master gain, which the module-wide mute sets to zero. useSound stops a demo's
 * sound when it unmounts, when it scrolls out of view and when the reader mutes.
 */

let context: AudioContext | null = null;
let master: GainNode | null = null;

/** Master volume: demos write signals scaled to about ±1, and this keeps them comfortable. */
const MASTER_GAIN = 0.25;

type AudioContextClass = typeof AudioContext;

function contextClass(): AudioContextClass | undefined {
  if (typeof window === 'undefined') return undefined;
  return window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextClass }).webkitAudioContext;
}

/** True if this browser can make sound at all. */
export function audioSupported(): boolean {
  return contextClass() !== undefined;
}

/**
 * The shared context and its master output, created on first use. Call this only from a click
 * handler (browsers refuse to start audio otherwise). Returns null where Web Audio is missing.
 */
export function audioOutput(): { ctx: AudioContext; out: AudioNode } | null {
  const Ctx = contextClass();
  if (!Ctx) return null;
  if (!context || context.state === 'closed') {
    try {
      context = new Ctx();
    } catch {
      return null;
    }
    master = context.createGain();
    master.gain.value = muted ? 0 : MASTER_GAIN;
    master.connect(context.destination);
  }
  if (context.state === 'suspended') void context.resume();
  return { ctx: context, out: master! };
}

/* The mute switch, shared by every demo on the page. */

let muted = false;
const listeners = new Set<() => void>();

function setMutedValue(next: boolean) {
  muted = next;
  if (master && context) master.gain.setTargetAtTime(next ? 0 : MASTER_GAIN, context.currentTime, 0.01);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The module-wide mute state and its setter. */
export function useMuted(): [boolean, (next: boolean) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => muted,
    () => false,
  );
  return [value, setMutedValue];
}

/** A function that stops whatever a demo started. */
export type StopSound = () => void;

/**
 * A demo's sound. `play(start)` stops anything this demo was already playing, then calls
 * start(ctx, out) and keeps the stop function it returns. The sound stops on unmount, when the
 * element in `ref` leaves the screen, and when the reader mutes. `playing` drives the button.
 */
export function useSound(ref: RefObject<Element | null>) {
  const stopRef = useRef<StopSound | null>(null);
  const [playing, setPlaying] = useState(false);
  const [isMuted] = useMuted();

  const stop = useCallback(() => {
    const s = stopRef.current;
    stopRef.current = null;
    if (s) {
      try {
        s();
      } catch {
        // Nodes that have already stopped throw; there is nothing left to stop.
      }
    }
    setPlaying(false);
  }, []);

  const play = useCallback(
    (start: (ctx: AudioContext, out: AudioNode) => StopSound | void): boolean => {
      stop();
      const audio = audioOutput();
      if (!audio) return false;
      const s = start(audio.ctx, audio.out);
      stopRef.current = s ?? null;
      setPlaying(Boolean(s));
      return true;
    },
    [stop],
  );

  /** Mark the sound finished without calling its stop function, for sounds that end by themselves. */
  const ended = useCallback(() => {
    stopRef.current = null;
    setPlaying(false);
  }, []);

  useEffect(() => stop, [stop]);

  useEffect(() => {
    if (isMuted) stop();
  }, [isMuted, stop]);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) stop();
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, stop]);

  return { play, stop, ended, playing, supported: audioSupported() };
}

/**
 * Play a block of samples (values about ±1) once or on a loop. Returns its stop function.
 * A 10 ms fade at each end avoids clicks.
 */
export function playSamples(
  ctx: AudioContext,
  out: AudioNode,
  samples: ArrayLike<number>,
  sampleRate: number,
  { loop = false, onEnded }: { loop?: boolean; onEnded?: () => void } = {},
): StopSound {
  const n = Math.max(1, samples.length);
  const buffer = ctx.createBuffer(1, n, sampleRate);
  const data = buffer.getChannelData(0);
  const fade = loop ? 0 : Math.min(Math.floor(sampleRate * 0.01), Math.floor(n / 2));
  for (let i = 0; i < n; i++) {
    const v = Number.isFinite(samples[i]) ? Math.max(-1, Math.min(1, samples[i])) : 0;
    const edge = fade > 0 ? Math.min(1, i / fade, (n - 1 - i) / fade) : 1;
    data[i] = v * edge;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = loop;
  source.connect(out);
  if (onEnded) source.onended = onEnded;
  source.start();
  return () => {
    source.onended = null;
    source.stop();
    source.disconnect();
  };
}

/**
 * A sum of sine partials, frequencies in hertz and amplitudes summing to at most 1, held until
 * stopped. Each partial is an OscillatorNode, so frequencies can be any real number.
 */
export function playPartials(ctx: AudioContext, out: AudioNode, partials: readonly { freq: number; amp: number }[]): StopSound {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.02);
  gain.connect(out);
  const nyquist = ctx.sampleRate / 2;
  const oscillators = partials
    .filter((p) => Number.isFinite(p.freq) && p.freq > 0 && p.freq < nyquist && Number.isFinite(p.amp) && p.amp !== 0)
    .map((p) => {
      const osc = ctx.createOscillator();
      osc.frequency.value = p.freq;
      const g = ctx.createGain();
      g.gain.value = p.amp;
      osc.connect(g).connect(gain);
      osc.start();
      return osc;
    });
  return () => {
    const t = ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(gain.gain.value, t);
    gain.gain.linearRampToValueAtTime(0, t + 0.02);
    for (const osc of oscillators) osc.stop(t + 0.03);
    setTimeout(() => gain.disconnect(), 60);
  };
}
