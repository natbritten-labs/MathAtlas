'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
} from '@/components/shared/DemoControls';
import { outerPeriod, regularPolygon } from '@/lib/billiards/outer';
import { INK, pointerPos, prepareCanvas } from '../shared/canvas';

/**
 * Colour every point outside a regular pentagon by how many outer-billiard
 * jumps it takes to come home. Points with the same period form polygonal
 * tiles; between them is a fractal of points that never come home at all —
 * the picture Tabachnikov analysed. Click to zoom in.
 */

const HEIGHT = 460;
const CELL = 2;
const PENTAGON = regularPolygon(5, 1);

function colourFor(period: number): [number, number, number] {
  if (!period) return [10, 10, 26];
  // golden-angle hue walk so neighbouring periods look different
  const h = (period * 137.508) % 360;
  const l = 0.38 + 0.22 * Math.exp(-period / 60);
  const s = 0.75;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(255 * f(0)), Math.round(255 * f(8)), Math.round(255 * f(4))];
}

interface Frame {
  cx: number;
  cy: number;
  /** World units per CSS pixel. */
  scale: number;
}

const HOME: Frame = { cx: 0, cy: 0, scale: 0 };

export function PentagonFractal() {
  const [frame, setFrame] = useState<Frame>(HOME);
  const [maxPeriod, setMaxPeriod] = useState(400);
  const [progress, setProgress] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<{ img: ImageData; cols: number; rows: number; periods: Int32Array } | null>(null);

  const frameFor = useCallback(
    (width: number, height: number): Frame => (frame.scale ? frame : { cx: 0, cy: 0, scale: 9 / Math.min(width, height * 1.6) }),
    [frame]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prepared = prepareCanvas(canvas);
    if (!prepared) return;
    const { width, height } = prepared;
    const f = frameFor(width, height);
    const cols = Math.ceil(width / CELL);
    const rows = Math.ceil(height / CELL);
    const img = new ImageData(cols, rows);
    const periods = new Int32Array(cols * rows);
    imageRef.current = { img, cols, rows, periods };
    let row = 0;
    let id = 0;
    const render = () => {
      const p = prepareCanvas(canvas);
      if (!p) return;
      const off = document.createElement('canvas');
      off.width = cols;
      off.height = rows;
      off.getContext('2d')!.putImageData(img, 0, 0);
      p.ctx.imageSmoothingEnabled = false;
      p.ctx.fillStyle = INK.background;
      p.ctx.fillRect(0, 0, p.width, p.height);
      p.ctx.drawImage(off, 0, 0, cols * CELL, rows * CELL);
      // the pentagon itself
      p.ctx.beginPath();
      PENTAGON.forEach((v, i) => {
        const x = width / 2 + (v.x - f.cx) / f.scale;
        const y = height / 2 - (v.y - f.cy) / f.scale;
        if (i) p.ctx.lineTo(x, y);
        else p.ctx.moveTo(x, y);
      });
      p.ctx.closePath();
      p.ctx.fillStyle = '#e2e8f0';
      p.ctx.fill();
    };
    const tick = () => {
      const t0 = performance.now();
      while (row < rows && performance.now() - t0 < 24) {
        for (let i = 0; i < cols; i++) {
          const x = f.cx + ((i + 0.5) * CELL - width / 2) * f.scale;
          const y = f.cy - ((row + 0.5) * CELL - height / 2) * f.scale;
          const per = outerPeriod(PENTAGON, { x, y }, maxPeriod, 1e-9);
          periods[row * cols + i] = per;
          const [r, g, b] = colourFor(per);
          const o = 4 * (row * cols + i);
          img.data[o] = r;
          img.data[o + 1] = g;
          img.data[o + 2] = b;
          img.data[o + 3] = 255;
        }
        row++;
      }
      setProgress(row / rows);
      render();
      if (row < rows) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [frameFor, maxPeriod]);

  const zoomTo = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const [x, y] = pointerPos(e);
    const f = frameFor(r.width, r.height);
    setFrame({ cx: f.cx + (x - r.width / 2) * f.scale, cy: f.cy - (y - r.height / 2) * f.scale, scale: f.scale / 2.5 });
  };

  const zoom = frame.scale ? 9 / Math.min(canvasRef.current?.clientWidth ?? 1, (canvasRef.current?.clientHeight ?? 1) * 1.6) / frame.scale : 1;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-zoom-in"
        style={{ height: HEIGHT }}
        aria-label="Points around a regular pentagon coloured by their outer billiards period; click to zoom"
        onClick={zoomTo}
        onMouseMove={(e) => {
          const data = imageRef.current;
          if (!data) return;
          const [x, y] = pointerPos(e);
          const i = Math.floor(x / CELL);
          const j = Math.floor(y / CELL);
          if (i >= 0 && i < data.cols && j >= 0 && j < data.rows) setHover(data.periods[j * data.cols + i]);
        }}
        onMouseLeave={() => setHover(null)}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${Math.round(progress * 100)}%`} label="computed" />
          <DemoStat value={hover === null ? '—' : hover ? hover.toLocaleString() : `> ${maxPeriod}`} label="period under the pointer" />
          <DemoStat value={`×${zoom.toFixed(zoom < 10 ? 1 : 0)}`} label="zoom" />
        </div>
        <LabeledSlider label="Give up after this many jumps" value={maxPeriod} min={100} max={3000} step={100} onValueChange={setMaxPeriod} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setFrame(HOME)}>Zoom out</ActionButton>
        </div>
        <DemoNote>
          Each pixel is a starting point; its colour is the number of jumps until the orbit first
          returns. Black: not back within the limit — near the fractal boundary between tiles, periods
          grow without bound, and on the fractal itself orbits never return yet stay bounded. Click to
          zoom in by 2.5×; the same pentagonal patterns reappear at smaller and smaller scales.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
