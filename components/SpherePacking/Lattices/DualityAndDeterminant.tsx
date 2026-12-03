'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { latticeDensity } from '@/lib/sphere-packing/highdim';
import {
  Basis,
  PRESET_BASES,
  determinant,
  latticePointsInRect,
  minimumDistance,
  scale as scaleVec,
} from './lattice2d';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// What the Determinant Means
// ---------------------------------------------------------------------------
// Grow a window over a lattice and the point count times the determinant chases
// the window's area. That is the whole content of the determinant: it is the
// area each lattice point is responsible for. The scale slider then shows the
// other half of the story — stretching a lattice changes its determinant and
// its minimum distance, and leaves its density exactly where it was.
// ---------------------------------------------------------------------------

const MIN_WINDOW = 1.6;
const MAX_WINDOW = 34;
const GROWTH_PER_SECOND = 0.55; // multiplicative
const HISTORY_LIMIT = 900;

type PresetName = 'square' | 'hexagonal' | 'skewed';

const PRESET_LABEL: Record<PresetName, string> = {
  square: 'Square',
  hexagonal: 'Hexagonal',
  skewed: 'Skewed',
};

export function DualityAndDeterminant() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const windowRef = useRef<number>(MIN_WINDOW);
  const historyRef = useRef<Array<[number, number]>>([]);
  const growingRef = useRef<boolean>(true);
  const frameCountRef = useRef<number>(0);

  const [preset, setPreset] = useState<PresetName>('hexagonal');
  const [scaleFactor, setScaleFactor] = useState(1);
  const [growing, setGrowing] = useState(true);
  const [windowSide, setWindowSide] = useState(MIN_WINDOW);
  const [pointCount, setPointCount] = useState(0);
  const [canvasH, setCanvasH] = useState(420);

  const basis: Basis = {
    v1: scaleVec(PRESET_BASES[preset].v1, scaleFactor),
    v2: scaleVec(PRESET_BASES[preset].v2, scaleFactor),
  };
  const basisRef = useRef<Basis>(basis);
  basisRef.current = basis;

  const det = Math.abs(determinant(basis));
  const minDist = minimumDistance(basis);
  const density = latticeDensity(2, det, minDist);
  const windowArea = windowSide * windowSide;
  const estimate = pointCount * det;
  const ratio = windowArea > 0 ? estimate / windowArea : 0;

  useEffect(() => {
    growingRef.current = growing;
  }, [growing]);

  const restart = useCallback(() => {
    windowRef.current = MIN_WINDOW;
    historyRef.current = [];
    setWindowSide(MIN_WINDOW);
    setGrowing(true);
  }, []);

  const choosePreset = (name: PresetName) => {
    setPreset(name);
    restart();
  };

  // ---- rendering ----------------------------------------------------------

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapEl = wrapRef.current;
    if (!canvas || !wrapEl) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;

    const resize = () => {
      w = Math.max(200, wrapEl.clientWidth);
      h = Math.round(Math.min(Math.max(w * 0.7, 340), 480));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      setCanvasH(h);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrapEl);

    const frame = (now: number) => {
      animRef.current = requestAnimationFrame(frame);
      if (w === 0 || h === 0) return;

      const dt = lastTimeRef.current ? Math.min((now - lastTimeRef.current) / 1000, 0.05) : 0;
      lastTimeRef.current = now;

      const b = basisRef.current;
      const d = Math.abs(determinant(b));

      if (growingRef.current) {
        const next = windowRef.current * Math.exp(GROWTH_PER_SECOND * dt);
        windowRef.current = Math.min(next, MAX_WINDOW);
      }
      const L = windowRef.current;
      const halfL = L / 2;

      // Panels: lattice above, convergence graph below.
      const graphH = Math.round(Math.min(120, h * 0.3));
      const mainH = h - graphH;

      // Keep the window occupying a constant share of the panel.
      const s = (Math.min(w, mainH) * 0.72) / L;
      const ox = w / 2;
      const oy = mainH / 2;
      const sx = (x: number) => ox + x * s;
      const sy = (y: number) => oy - y * s;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0a0a16';
      ctx.fillRect(0, 0, w, h);

      // Draw a little beyond the window so the frame is visibly cutting through
      // a lattice that continues, but never so far that the point count explodes.
      const halfWorldW = Math.min(w / (2 * s), halfL * 1.3);
      const halfWorldH = Math.min(mainH / (2 * s), halfL * 1.3);
      const points = latticePointsInRect(b, halfWorldW, halfWorldH, 0.5);

      let inside = 0;
      const rPx = (minimumDistance(b) / 2) * s;
      const drawDiscs = rPx > 2;

      for (const p of points) {
        const within = Math.abs(p.x) <= halfL && Math.abs(p.y) <= halfL;
        if (within) inside++;
        const px = sx(p.x);
        const py = sy(p.y);
        if (drawDiscs) {
          ctx.beginPath();
          ctx.arc(px, py, rPx, 0, Math.PI * 2);
          ctx.fillStyle = within ? 'rgba(139,92,246,0.32)' : 'rgba(100,116,139,0.14)';
          ctx.fill();
          ctx.strokeStyle = within ? 'rgba(167,139,250,0.8)' : 'rgba(100,116,139,0.35)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(px, py, drawDiscs ? 2 : 1.4, 0, Math.PI * 2);
        ctx.fillStyle = within ? '#ddd6fe' : 'rgba(148,163,184,0.4)';
        ctx.fill();
      }

      // The window itself.
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx(-halfL), sy(halfL), L * s, L * s);
      ctx.fillStyle = 'rgba(52,211,153,0.05)';
      ctx.fillRect(sx(-halfL), sy(halfL), L * s, L * s);

      ctx.font = '11px ui-monospace, monospace';
      ctx.fillStyle = 'rgba(148,163,184,0.8)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`window side ${L.toFixed(2)}`, 12, 10);
      ctx.fillText(`${inside} points inside`, 12, 26);

      const currentRatio = L > 0 ? (inside * d) / (L * L) : 0;
      const history = historyRef.current;
      if (
        history.length === 0 ||
        L > history[history.length - 1][0] * 1.002
      ) {
        history.push([L, currentRatio]);
        if (history.length > HISTORY_LIMIT) history.shift();
      }

      // ---- convergence graph ----
      const gTop = mainH + 8;
      const gBottom = h - 22;
      const gLeft = 44;
      const gRight = w - 12;
      const yLo = 0.55;
      const yHi = 1.45;
      const gy = (value: number) =>
        gBottom - ((value - yLo) / (yHi - yLo)) * (gBottom - gTop);
      const gx = (value: number) =>
        gLeft +
        ((Math.log(value) - Math.log(MIN_WINDOW)) /
          (Math.log(MAX_WINDOW) - Math.log(MIN_WINDOW))) *
          (gRight - gLeft);

      ctx.strokeStyle = 'rgba(148,163,184,0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(gLeft, gTop);
      ctx.lineTo(gLeft, gBottom);
      ctx.lineTo(gRight, gBottom);
      ctx.stroke();

      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(52,211,153,0.7)';
      ctx.beginPath();
      ctx.moveTo(gLeft, gy(1));
      ctx.lineTo(gRight, gy(1));
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(148,163,184,0.75)';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('1.0', gLeft - 6, gy(1));
      ctx.fillText('1.4', gLeft - 6, gy(1.4));
      ctx.fillText('0.6', gLeft - 6, gy(0.6));

      if (history.length > 1) {
        ctx.strokeStyle = '#a78bfa';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i < history.length; i++) {
          const [hx, hy] = history[i];
          const py = gy(Math.min(Math.max(hy, yLo), yHi));
          if (i === 0) ctx.moveTo(gx(hx), py);
          else ctx.lineTo(gx(hx), py);
        }
        ctx.stroke();
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = 'rgba(148,163,184,0.7)';
      ctx.fillText(
        '(points × determinant) ÷ window area,  window side on a log scale',
        (gLeft + gRight) / 2,
        h - 6,
      );

      // Throttle the React readouts; the canvas is already showing every frame.
      frameCountRef.current += 1;
      if (frameCountRef.current % 4 === 0) {
        setWindowSide(L);
        setPointCount(inside);
        if (L >= MAX_WINDOW && growingRef.current) setGrowing(false);
      }
    };

    animRef.current = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(animRef.current);
      observer.disconnect();
      lastTimeRef.current = 0;
    };
  }, []);

  const scaledLabel = scaleFactor.toFixed(2);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-sm font-mono text-muted-foreground">
          Determinant = area per lattice point
        </span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-violet-600 text-violet-50">
          ratio {ratio.toFixed(3)}
        </span>
      </div>

      <div ref={wrapRef} className="w-full bg-[#0a0a16]">
        <canvas
          ref={canvasRef}
          className="block w-full touch-none"
          style={{ height: canvasH }}
        />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div>
            <div className="text-xs text-muted-foreground">
              Points inside
            </div>
            <div className="font-mono text-lg text-foreground">
              {pointCount}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              Points × det
            </div>
            <div className="font-mono text-lg text-module">
              {estimate.toFixed(2)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              Window area
            </div>
            <div className="font-mono text-lg text-emerald-600 dark:text-emerald-400">
              {windowArea.toFixed(2)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Ratio</div>
            <div className="font-mono text-lg font-semibold text-foreground">
              {ratio.toFixed(3)}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <ActionButton primary size="default" onClick={() => setGrowing((g) => !g)}>
            {growing ? 'Pause' : 'Grow the window'}
          </ActionButton>
          <ActionButton onClick={restart} size="default">
            Restart
          </ActionButton>
          {(Object.keys(PRESET_LABEL) as PresetName[]).map((name) => (
            <ToggleButton
              pressed={preset === name}
              onPressedChange={() => choosePreset(name)}
              size="default"
              key={name}
            >
              {PRESET_LABEL[name]}
            </ToggleButton>
          ))}
        </div>

        <div className="rounded-lg border border-border p-3 space-y-3">
          <label className="block text-sm font-medium text-foreground/80">
            Scale the lattice: s = {scaledLabel}
          </label>
          <RangeInput
            min={0.5}
            max={2}
            step={0.01}
            value={scaleFactor}
            onChange={(e) => setScaleFactor(Number(e.target.value))}
            className="w-full"
          />
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <div className="text-xs text-muted-foreground">
                Determinant (× s²)
              </div>
              <div className="font-mono text-base text-foreground">
                {det.toFixed(4)}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">
                Minimum distance (× s)
              </div>
              <div className="font-mono text-base text-emerald-600 dark:text-emerald-400">
                {minDist.toFixed(4)}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">
                Density (unchanged)
              </div>
              <div className="font-mono text-base font-semibold text-module">
                {(density * 100).toFixed(2)}%
              </div>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Sweep the slider end to end. The determinant moves by a factor of 16 and the
            minimum distance by a factor of 4; the density does not move at all. In n
            dimensions the sphere volume scales by sⁿ and the determinant scales by sⁿ
            too, so they cancel exactly — a packing has no size, only a shape.
          </p>
        </div>

        <p className="text-xs text-muted-foreground">
          A small window is dominated by its edge: whether a lattice point lands just
          inside or just outside is an accident of where the frame falls, and the ratio
          jumps around. As the window grows, the boundary&rsquo;s share fades like 1/L
          and the count settles onto area ÷ determinant. That is the sense in which the
          determinant is the area per point — and it is why one sphere per fundamental
          cell is all the bookkeeping a lattice packing needs.
        </p>
      </div>
    </div>
  );
}
