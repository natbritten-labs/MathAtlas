'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { WANG_PRESETS, WangSearch, type Wang, type WangProgress } from '@/lib/computation/wang';
import { INK } from '../shared/palette';
import { useChunkLoop } from '../shared/useChunkLoop';

/**
 * Wang tiles placed live by a backtracking search: fill an n×n square (free boundary), or look for
 * a periodic tiling by filling a p×p torus whose edges wrap. The Jeandel–Rao set fills big squares
 * but, being aperiodic, no torus; the search proves the second exhaustively for small tori.
 */

/** Edge colours 0–4, chosen to be distinct from the module's meaning colours where possible. */
const EDGE = ['#334155', '#38bdf8', '#f472b6', '#fbbf24', '#a3e635'];

function TileShape({ t, x, y, s, dim }: { t: Wang; x: number; y: number; s: number; dim?: boolean }) {
  // Four triangles meeting at the centre: right, top, left, bottom. y grows downwards on screen.
  const cx = x + s / 2;
  const cy = y + s / 2;
  const tri = (pts: [number, number][], c: number, key: string) => <polygon key={key} points={pts.map((p) => p.join(',')).join(' ')} fill={EDGE[c % EDGE.length]} opacity={dim ? 0.35 : 1} />;
  return (
    <g>
      {tri(
        [
          [x + s, y],
          [x + s, y + s],
          [cx, cy],
        ],
        t.right,
        'r',
      )}
      {tri(
        [
          [x, y],
          [x + s, y],
          [cx, cy],
        ],
        t.top,
        't',
      )}
      {tri(
        [
          [x, y],
          [x, y + s],
          [cx, cy],
        ],
        t.left,
        'l',
      )}
      {tri(
        [
          [x, y + s],
          [x + s, y + s],
          [cx, cy],
        ],
        t.bottom,
        'b',
      )}
      {s >= 10 && <rect x={x} y={y} width={s} height={s} fill="none" stroke={INK.background} strokeWidth={0.6} />}
    </g>
  );
}

export function WangDemo({ chunk = 40_000, maxNodes = 30_000_000, autoStart = true }: { chunk?: number; maxNodes?: number; autoStart?: boolean }) {
  const [setId, setSetId] = useState('jeandel-rao');
  const [mode, setMode] = useState<'square' | 'torus'>('square');
  const [size, setSize] = useState(16);
  const tileSet = WANG_PRESETS.find((s) => s.id === setId) ?? WANG_PRESETS[0];
  const tiles = tileSet.tiles;
  const search = useRef<WangSearch | null>(null);
  const [progress, setProgress] = useState<WangProgress | null>(null);
  // The default 16×16 square takes a few milliseconds, so it is filled straight away.
  const [running, setRunning] = useState(autoStart);
  const box = useRef<HTMLDivElement>(null);
  const maxSize = mode === 'square' ? 24 : 8;
  const n = Math.min(size, maxSize);

  const reset = () => {
    search.current = null;
    setProgress(null);
    setRunning(false);
  };

  useChunkLoop(box, running, () => {
    if (!search.current) search.current = new WangSearch(tiles, n, n, mode === 'torus', maxNodes);
    const s = search.current;
    const p = s.advance(chunk);
    setProgress(p);
    if (p.status !== 'searching') {
      setRunning(false);
      return false;
    }
    return true;
  });

  const start = () => {
    if (!search.current || (progress && progress.status !== 'searching')) {
      search.current = new WangSearch(tiles, n, n, mode === 'torus', maxNodes);
      setProgress(null);
    }
    setRunning(true);
  };

  const status = progress?.status;
  const grid = progress?.grid ?? [];
  const nodes = progress?.nodes ?? 0;
  const fmt = (v: number) => v.toLocaleString('en-US');

  let tone: 'teal' | 'emerald' | 'rose' | 'orange' = 'teal';
  let callout: string;
  const what = mode === 'square' ? `a ${n}×${n} square` : `the ${n}×${n} torus (a periodic tiling with period ${n} both ways)`;
  if (!progress) callout = `${tileSet.note} Press Fill to search for ${what}, placing tiles row by row from the bottom left and backing up when nothing fits.`;
  else if (status === 'searching') callout = `Placed ${fmt(progress.filled)} of ${n * n} cells (best so far ${fmt(progress.best)}), after ${fmt(nodes)} placements. Every backtrack is a dead end the matching rules forced.`;
  else if (status === 'tiled') {
    tone = 'emerald';
    callout =
      mode === 'square'
        ? `Filled ${what} after ${fmt(nodes)} placements; every shared edge matches. ${setId === 'jeandel-rao' ? 'However large a square you fill, the pattern never settles into a repeat: no tiling by these 11 tiles is periodic.' : ''}`
        : `Filled ${what}: these tiles tile the whole plane periodically, by repeating this block.`;
  } else if (status === 'none') {
    tone = 'rose';
    callout =
      mode === 'torus'
        ? `No tiling of ${what}, checked exhaustively in ${fmt(nodes)} placements. ${setId === 'jeandel-rao' ? 'That is aperiodicity seen from below: this period fails, and Jeandel and Rao proved every period fails.' : ''}`
        : `No way to fill ${what}, checked exhaustively in ${fmt(nodes)} placements, so this set cannot tile the plane. Whether a set tiles the plane is undecidable in general (Berger 1966): no program can always say.`;
  } else {
    tone = 'orange';
    callout = `Gave up after ${fmt(nodes)} placements without finishing. That settles nothing.`;
  }

  return (
    <DemoFrame>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(w, 460)} label={`Wang tiles: ${what}, ${progress ? fmt(progress.filled) : 0} cells placed.`}>
          {(w, h) => {
            const s = Math.floor(Math.min(w - 8, h - 8) / n);
            const x0 = (w - s * n) / 2;
            const y0 = (h - s * n) / 2;
            return (
              <>
                <rect x={x0 - 1} y={y0 - 1} width={s * n + 2} height={s * n + 2} fill={INK.panel} stroke={mode === 'torus' ? INK.stack : INK.grid} strokeDasharray={mode === 'torus' ? '4 3' : undefined} />
                {grid.map((g, k) => {
                  if (g < 0) return null;
                  const cx = k % n;
                  const cy = Math.floor(k / n);
                  return <TileShape key={k} t={tiles[g]} x={x0 + cx * s} y={y0 + (n - 1 - cy) * s} s={s} dim={status === 'searching' && k === progress!.filled - 1} />;
                })}
              </>
            );
          }}
        </PixelSvg>
        <div className="flex flex-wrap justify-center gap-1.5" aria-label="The tile set">
          {tiles.map((t, i) => (
            <svg key={i} width={30} height={30} viewBox="0 0 30 30" role="img" aria-label={`Tile ${i + 1}: right ${t.right}, top ${t.top}, left ${t.left}, bottom ${t.bottom}`}>
              <TileShape t={t} x={1} y={1} s={28} />
            </svg>
          ))}
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Tile set"
          options={WANG_PRESETS.map((s) => ({ value: s.id, label: s.name }))}
          value={setId}
          onValueChange={(v) => {
            setSetId(v);
            reset();
          }}
        />
        <OptionGroup
          aria-label="Region"
          options={[
            { value: 'square', label: 'Square' },
            { value: 'torus', label: 'Torus (periodic)' },
          ]}
          value={mode}
          onValueChange={(v) => {
            setMode(v);
            setSize(v === 'square' ? 16 : 4);
            reset();
          }}
        />
        <LabeledSlider
          label={mode === 'square' ? 'Side of the square' : 'Period'}
          value={n}
          min={1}
          max={maxSize}
          onValueChange={(v) => {
            setSize(Math.round(v));
            reset();
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (running ? setRunning(false) : start())}>
            {running ? 'Pause' : status === 'searching' ? 'Continue' : 'Fill'}
          </ActionButton>
          <ActionButton onClick={reset}>Clear</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={progress ? `${fmt(progress.filled)}/${n * n}` : `0/${n * n}`} label="Cells placed" />
          <DemoStat value={fmt(nodes)} label="Placements tried" />
          <DemoStat
            value={status === 'tiled' ? 'tiled' : status === 'none' ? 'none' : status === 'gave-up' ? 'gave up' : status ? 'searching' : 'ready'}
            label="Status"
            tone={status === 'tiled' ? 'emerald' : status === 'none' ? 'rose' : status === 'gave-up' ? 'orange' : undefined}
          />
        </div>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          Each tile is drawn as four triangles, one per edge colour; tiles may not be rotated. The Jeandel–Rao tiles are as listed by Sébastien Labbé (arXiv:1808.07768). The search
          gives up after {fmt(maxNodes)} placements.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
