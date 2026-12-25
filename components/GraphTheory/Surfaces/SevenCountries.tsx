'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import type { Pt } from '@/lib/graph-theory/graph';
import { heawood, sevenCountries, sevenOnTorus } from '@/lib/graph-theory/surfaces';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { DemoCallout, INK, cssPoint, letter, piece, useCanvas } from '../shared/kit';
import { TorusView, stageName } from './TorusView';

const GRID = 256;
const { at: CAPITALS } = sevenOnTorus();
let land: Uint8Array | null = null;
/** Which country each small square of the sheet belongs to, worked out once. */
const countries = () => (land ??= Uint8Array.from({ length: GRID * GRID }, (_, i) => sevenCountries(((i % GRID) + 0.5) / GRID, (Math.floor(i / GRID) + 0.5) / GRID)));
const wrap = (v: number) => ((v % GRID) + GRID) % GRID;
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Pairs of countries that share a border, found by looking at the map. */
export function borders(): Set<string> {
  const c = countries();
  const out = new Set<string>();
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) for (const o of [c[y * GRID + wrap(x + 1)], c[wrap(y + 1) * GRID + x]]) {
    const a = c[y * GRID + x];
    if (a !== o) out.add(`${Math.min(a, o)},${Math.max(a, o)}`);
  }
  return out;
}

export function SevenCountries() {
  const [paint, setPaint] = useState<readonly number[]>([0, 1, 2, 3, 4, 5, 0]);
  const [brush, setBrush] = useState(6);
  const [stage, setStage] = useState(2);
  const [handles, setHandles] = useState(1);
  const [pick, setPick] = useState(-1);
  const clash = useMemo(() => {
    for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) if (paint[a] >= 0 && paint[a] === paint[b]) return [a, b];
    return null;
  }, [paint]);
  const used = new Set(paint.filter((c) => c >= 0)).size;
  /** The map as pixels, with borders dark, and rose where two countries of one colour meet. */
  const tile = useMemo(() => {
    const c = countries();
    const out = new Uint8ClampedArray(4 * GRID * GRID);
    const inks = paint.map((k) => (k < 0 ? [51, 65, 85] : rgb(piece(k))));
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
      const a = c[y * GRID + x];
      let edge = -1;
      for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) {
        const o = c[wrap(y + dy) * GRID + wrap(x + dx)];
        if (o !== a) edge = Math.max(edge, paint[o] >= 0 && paint[o] === paint[a] ? 1 : 0);
      }
      const ink = edge === 1 ? [255, 255, 255] : edge === 0 ? [10, 10, 26] : inks[a];
      const i = 4 * (y * GRID + x);
      [out[i], out[i + 1], out[i + 2], out[i + 3]] = [ink[0], ink[1], ink[2], 255];
    }
    return out;
  }, [paint]);
  const sheet = useCallback(
    (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, names: number) => {
      const small = document.createElement('canvas');
      small.width = small.height = GRID;
      const s = small.getContext('2d');
      if (!s) return;
      const image = s.createImageData(GRID, GRID);
      image.data.set(tile);
      s.putImageData(image, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(small, x, y, size, size);
      ctx.font = `700 ${names}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      CAPITALS.forEach(([u, v], k) => {
        for (const du of [-1, 0, 1]) for (const dv of [-1, 0, 1]) {
          const [px, py] = [x + (u + du) * size, y + (v + dv) * size];
          if (px < x - names || py < y - names || px > x + size + names || py > y + size + names) continue;
          ctx.fillStyle = paint[k] < 0 ? '#e2e8f0' : '#0a0a1a';
          ctx.fillText(letter(k), px, py);
        }
      });
    },
    [tile, paint],
  );
  const seat = (w: number, h: number) => {
    const S = Math.min(w, h) - 36;
    return { S, x: (w - S) / 2, y: (h - S) / 2 };
  };
  const canvas = useCanvas((ctx, w, h) => {
    const { S, x, y } = seat(w, h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, S, S);
    ctx.clip();
    sheet(ctx, x, y, S, 16);
    ctx.restore();
    if (pick >= 0) CAPITALS.slice(pick, pick + 1).forEach(([u, v]: Pt) => {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x + u * S, y + v * S, 16, 0, 2 * Math.PI);
      ctx.stroke();
    });
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK.pick;
    ctx.strokeRect(x, y, S, 0);
    ctx.strokeRect(x, y + S, S, 0);
    ctx.strokeStyle = '#a78bfa';
    ctx.strokeRect(x, y, 0, S);
    ctx.strokeRect(x + S, y, 0, S);
  }, [sheet, pick]);
  const colour = (k: number) => setPaint(paint.map((c, i) => (i === k ? (c === brush ? -1 : brush) : c)));
  const tap = useSinglePointerDrag<number>({
    onStart: (e) => {
      const el = e.currentTarget;
      const [px, py] = cssPoint(e);
      const { S, x, y } = seat(el.clientWidth, el.clientHeight);
      const [u, v] = [(px - x) / S, (py - y) / S];
      return u < 0 || v < 0 || u >= 1 || v >= 1 ? null : sevenCountries(u, v);
    },
    onMove: () => {},
    onEnd: colour,
  });
  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={canvas}
          {...tap}
          tabIndex={0}
          data-keyboard-scope
          role="application"
          aria-label="A map of seven countries on a sheet whose opposite sides are joined. Arrow keys choose a country, Enter paints it."
          onKeyDown={(e) => {
            const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
            if (d) setPick((k) => (k < 0 ? 0 : (k + d + 7) % 7));
            else if ((e.key === 'Enter' || e.key === ' ') && pick >= 0) colour(pick);
            else return;
            e.preventDefault();
          }}
          onBlur={() => setPick(-1)}
          className="block h-[340px] w-full cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 sm:h-[430px]"
          style={{ background: INK.background, touchAction: 'pinch-zoom' }}
        />
        <TorusView version={sheet} stage={stage} height={380} label="The same map on the sheet rolled up into a torus." paint={(ctx, size) => sheet(ctx, 0, 0, size, 44)} />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Colour to paint with"
          value={brush}
          onValueChange={setBrush}
          options={Array.from({ length: 7 }, (_, k) => ({ value: k, label: <span className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block h-3 w-3 rounded-full" style={{ background: piece(k) }} /><span className="sr-only">Colour </span>{k + 1}</span> }))}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setPaint(Array(7).fill(-1))}>Wipe the map</ActionButton>
          <ActionButton onClick={() => setPaint([0, 1, 2, 3, 4, 5, 6])}>Paint it with seven</ActionButton>
        </div>
        <LabeledSlider label="Roll the sheet up" value={stage} displayValue={stageName(stage)} min={0} max={2} step={0.02} onValueChange={setStage} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={used} label={used === 1 ? 'colour in use' : 'colours in use'} />
          <DemoStat value={clash ? `${letter(clash[0])} and ${letter(clash[1])}` : 'none'} label="neighbours with the same colour" alarming={!!clash} />
        </div>
        <DemoCallout tone={clash ? 'rose' : undefined}>
          {clash
            ? `${letter(clash[0])} and ${letter(clash[1])} share a border, drawn in white, and have the same colour. Pick another colour and tap a country. ${used === 6 ? 'With six colours this happens however you paint.' : ''}`
            : paint.includes(-1)
              ? 'Pick a colour and tap a country. Those that leave the sheet on one side come back on the opposite one.'
              : 'Seven countries, seven colours. Every country touches the six others, so no colour can be used twice.'}
        </DemoCallout>
        <LabeledSlider label="A surface with more handles" value={handles} displayValue={`${handles}`} min={0} max={20} step={1} onValueChange={setHandles} />
        <DemoStat value={heawood(handles)} label={`colours are enough for every map on a surface with ${handles === 1 ? 'one handle' : `${handles} handles`}, and some map needs them all`} />
      </DemoControls>
    </DemoFrame>
  );
}
