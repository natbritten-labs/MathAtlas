'use client';

import React, { useEffect, useRef, useState, type RefObject } from 'react';
import { usePalette } from '@/components/ComplexAnalysis/shared/usePalette';
import { makeScene, type Launch, type Scene } from '@/lib/quantum-mechanics/plane';
import { canUseGpu, cpuEngine, gpuEngine, type Coarse, type Look, type PlaneEngine } from './planeEngine';
import { useSimLoop } from './kit';

/** The box every plane demo works in, nm. */
export const BOX = { w: 40, h: 25 };
const ABSORB = { width: 4, strength: 0.35 };

export interface PlaneHandle {
  scene: Scene;
  engine: PlaneEngine;
}

/**
 * The live picture of a wave in the plane: makes the grid and the solver, on the graphics card if it
 * can, and steps it while `running`. The parent fills the scene through `build`, which runs again
 * whenever `sceneKey` changes, and starts a run by changing `launchKey`.
 */
export function PlaneView({ build, sceneKey, launch, launchKey, running, speed = 24, look, handle, onReady, onStats, label, children }: {
  build: (scene: Scene) => void;
  sceneKey: string;
  launch: Launch;
  launchKey: string;
  running: boolean;
  /** Femtoseconds shown per second. */
  speed?: number;
  look: Look;
  /** Filled with the scene and solver once they exist, for painting and for detections. */
  handle: RefObject<PlaneHandle | null>;
  onReady?: (kind: PlaneEngine['kind']) => void;
  onStats: (c: Coarse, time: number) => void;
  label: string;
  children?: React.ReactNode;
}) {
  const palette = usePalette();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [kind, setKind] = useState<PlaneEngine['kind'] | null>(null);
  const [ready, setReady] = useState(0);
  const frame = useRef(0);
  const cap = useRef(40);
  const owed = useRef(0);
  const cb = useRef({ build, onStats, onReady });
  cb.current = { build, onStats, onReady };
  const gain = useRef(1);

  useEffect(() => setKind(canUseGpu() ? 'gpu' : 'cpu'), []);

  useEffect(() => {
    const c = canvas.current;
    if (!kind || !c) return;
    const small = (box.current?.clientWidth ?? 800) < 640;
    const nx = kind === 'cpu' ? 200 : small ? 256 : 384;
    const scene = makeScene({ nx, ny: Math.round((nx * BOX.h) / BOX.w), h: BOX.w / nx, mass: 1 });
    c.width = small ? 780 : 1200;
    c.height = Math.round((c.width * BOX.h) / BOX.w);
    const engine = kind === 'gpu' ? gpuEngine(c, scene, { absorb: ABSORB }) : cpuEngine(c, scene, { absorb: ABSORB });
    if (!engine) {
      if (kind === 'gpu') setKind('cpu');
      return;
    }
    const lost = (e: Event) => {
      e.preventDefault();
      setKind('cpu');
    };
    c.addEventListener('webglcontextlost', lost);
    handle.current = { scene, engine };
    cb.current.onReady?.(kind);
    setReady((r) => r + 1);
    return () => {
      c.removeEventListener('webglcontextlost', lost);
      handle.current = null;
      engine.dispose();
    };
  }, [kind, handle]);

  const show = () => {
    const h = handle.current;
    if (!h) return;
    h.engine.draw(gain.current, look, palette);
  };
  const showRef = useRef(show);
  showRef.current = show;

  useEffect(() => {
    const h = handle.current;
    if (!h) return;
    cb.current.build(h.scene);
    h.engine.updateScene();
  }, [sceneKey, ready, handle]);

  useEffect(() => {
    const h = handle.current;
    if (!h) return;
    h.engine.launch(launch);
    owed.current = 0;
    frame.current = 0;
    // The starting packet's brightest point is over full brightness, so that it still shows once it has spread.
    gain.current = 1.5 * Math.sqrt(2 * Math.PI * launch.sx * launch.sy);
    showRef.current();
    cb.current.onStats(h.engine.coarse(), 0);
    // `launch` is described by launchKey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [launchKey, sceneKey, ready, handle]);

  useEffect(() => showRef.current(), [look, palette, ready]);

  useSimLoop(
    (dt) => {
      const h = handle.current;
      if (!h) return;
      // A slow machine takes fewer steps per frame rather than falling behind.
      if (dt > 0.045) cap.current = Math.max(4, Math.floor(cap.current * 0.8));
      else if (dt < 0.025) cap.current = Math.min(60, cap.current + 1);
      owed.current = Math.min(cap.current, owed.current + (dt * speed) / h.engine.dt);
      const n = Math.floor(owed.current);
      if (n > 0) h.engine.step(n);
      owed.current -= n;
      showRef.current();
      if (++frame.current % 12 === 0) cb.current.onStats(h.engine.coarse(), h.engine.time);
    },
    running && kind !== null,
    box,
  );

  return (
    <div ref={box} className="relative w-full overflow-hidden" style={{ aspectRatio: `${BOX.w} / ${BOX.h}`, background: '#0a0a1a' }}>
      {/* A canvas keeps the first kind of context it is given, so each kind gets its own. */}
      {kind && <canvas key={kind} ref={canvas} className="absolute inset-0 h-full w-full" role="img" aria-label={label} />}
      {children}
    </div>
  );
}
