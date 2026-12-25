'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { JEANDEL_RAO, tilePatch, type Tile } from '@/lib/logic/wang';
import { useJob } from '../shared/useJob';
import { Board, Caption, INK, PixelSvg, Presets, plural } from '../shared/kit';

const COLORS = ['#e2e8f0', '#3b82f6', '#f59e0b', '#be185d', '#10b981'] as const;
const WORDS = ['white', 'blue', 'amber', 'crimson', 'green'] as const;
const SIDES = ['top', 'right', 'bottom', 'left'] as const;
const SETS: Record<string, readonly Tile[]> = {
  'eleven that never repeat': JEANDEL_RAO,
  'a staircase': [[0, 1, 0, 2], [0, 2, 0, 3], [0, 3, 0, 1]],
  'three rows and no more': [[0, 0, 1, 0], [1, 0, 2, 0], [2, 0, 3, 0]],
  weave: [[1, 2, 3, 4], [3, 4, 1, 2], [1, 4, 3, 2], [3, 2, 1, 4]],
};
const REPEAT = 6;
const MOST = 12;
/** Quick enough to lay without a worker. */
const atOnce = (ts: readonly Tile[], n: number) => n <= 8 || (ts === JEANDEL_RAO && n <= 18);
const keyOf = (ts: readonly Tile[], n: number) => `${ts.map((t) => t.join('')).join()}|${n}`;

function Square({ t, x, y, s, digits = false }: { t: Tile; x: number; y: number; s: number; digits?: boolean }) {
  const c = s / 2;
  const at = [[c, s * 0.2], [s * 0.82, c], [c, s * 0.82], [s * 0.18, c]];
  return (
    <g transform={`translate(${x},${y})`}>
      <path d={`M0,0H${s}L${c},${c}z`} fill={COLORS[t[0]]} />
      <path d={`M${s},0V${s}L${c},${c}z`} fill={COLORS[t[1]]} />
      <path d={`M0,${s}H${s}L${c},${c}z`} fill={COLORS[t[2]]} />
      <path d={`M0,0V${s}L${c},${c}z`} fill={COLORS[t[3]]} />
      <path d={`M0,0L${s},${s}M${s},0L0,${s}`} stroke="#0a0a1a" strokeWidth={Math.max(0.5, s / 40)} opacity={0.5} />
      <rect width={s} height={s} fill="none" stroke="#0a0a1a" strokeWidth={Math.max(0.8, s / 26)} />
      {digits && at.map(([a, b], i) => <text key={i} x={a} y={b + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={t[i] === 0 || t[i] === 2 ? '#0a0a1a' : '#ffffff'}>{t[i]}</text>)}
    </g>
  );
}

export function WangTiles() {
  const [tiles, setTiles] = useState<readonly Tile[]>(JEANDEL_RAO);
  const [n, setN] = useState(14);
  const [pick, setPick] = useState(0);
  const job = useJob('tile');
  const again = useJob('repeat');
  const key = keyOf(tiles, n);
  // Small squares are laid at once; the worker takes the rest.
  const quick = useMemo(() => (atOnce(tiles, n) ? tilePatch(tiles, n, n) : null), [tiles, n]);
  const state = job.state?.key === key ? job.state : null;
  const patch = quick ?? state?.value?.patch ?? null;
  const block = again.state?.key === keyOf(tiles, REPEAT) ? again.state : null;
  const run = (ts: readonly Tile[], size: number) => {
    if (!atOnce(ts, size)) job.start(keyOf(ts, size), { tiles: ts.map((t) => [...t] as unknown as Tile), size });
  };
  const change = (ts: readonly Tile[]) => {
    setTiles(ts);
    setPick(Math.min(pick, Math.max(0, ts.length - 1)));
    run(ts, n);
  };
  const turn = (i: number, side: number) => change(tiles.map((t, j) => (j === i ? (t.map((c, k) => (k === side ? (c + 1) % COLORS.length : c)) as unknown as Tile) : t)));
  const used = patch?.status === 'tiled' ? new Set(patch.cells.flat()).size : 0;
  const at = Math.min(pick, tiles.length - 1);
  const unsettled = block?.value?.unsettled ?? 0;
  const found = block?.value?.block ?? null;
  return (
    <DemoFrame>
      <Board>
        <Caption>Your tiles. Edges that touch must have the same color, and tiles may not be turned. Press a tile to pick it.</Caption>
        <div className="flex flex-wrap gap-2">
          {tiles.map((t, i) => <button key={i} type="button" aria-pressed={i === at} aria-label={`Tile ${i + 1}: ${t.map((c, k) => `${SIDES[k]} ${WORDS[c]}`).join(', ')}`} onClick={() => setPick(i)} className="rounded p-1" style={{ outline: i === at ? `3px solid ${INK.picked}` : undefined }}><svg width={54} height={54} viewBox="0 0 54 54" aria-hidden="true"><Square t={t} x={0} y={0} s={54} digits /></svg></button>)}
          {!tiles.length && <p className="text-sm">No tiles yet. Add one below.</p>}
        </div>
        <PixelSvg height={(w) => Math.min(w, 520)} label={patch?.status === 'tiled' ? `A square of ${n} by ${n} tiles, with all edges matching` : patch?.status === 'impossible' ? `No square of ${n} by ${n} can be tiled` : 'No tiling yet'}>
          {(w, h) => {
            const s = Math.min(w, h) / n;
            const x0 = (w - s * n) / 2;
            if (patch?.status === 'tiled') return patch.cells.map((row, r) => row.map((t, c) => <Square key={`${r}:${c}`} t={tiles[t]} x={x0 + c * s} y={r * s} s={s} />));
            return (
              <>
                {Array.from({ length: n + 1 }, (_, i) => <path key={i} d={`M${x0},${i * s}h${s * n}M${x0 + i * s},0v${s * n}`} stroke={INK.faint} />)}
                <rect x={w / 2 - 130} y={h / 2 - 24} width={260} height={48} rx={8} fill={INK.background} stroke={patch?.status === 'impossible' ? INK.bad : INK.slate} />
                <text x={w / 2} y={h / 2 + 6} textAnchor="middle" fontSize={16} fontWeight={700} fill={INK.text}>{patch?.status === 'impossible' ? 'Cannot be done' : patch?.status === 'gave-up' ? 'Gave up' : state?.status === 'running' ? 'Laying tiles …' : 'Not laid yet'}</text>
              </>
            );
          }}
        </PixelSvg>
      </Board>
      <DemoControls>
        <Presets items={Object.keys(SETS).map((k) => [k] as const)} onPick={(k) => { setTiles(SETS[k]); setPick(0); run(SETS[k], n); }} />
        <LabeledSlider label="Side of the square" value={n} min={2} max={24} step={1} onValueChange={(v) => { setN(v); run(tiles, v); }} displayValue={plural(n, 'tile')} />
        {tiles[at] && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">Repaint tile {at + 1}:</span>
            {SIDES.map((s, k) => <button key={s} type="button" onClick={() => turn(at, k)} className="flex min-h-10 items-center gap-2 rounded-md border bg-background px-2 hover:bg-accent"><span className="h-4 w-4 rounded border border-black/40" style={{ background: COLORS[tiles[at][k]] }} />{s}: {WORDS[tiles[at][k]]}</button>)}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <ActionButton disabled={tiles.length >= MOST} onClick={() => { change([...tiles, tiles[at] ?? [0, 0, 0, 0]]); setPick(tiles.length); }}>{tiles.length ? 'Copy this tile' : 'Add a tile'}</ActionButton>
          <ActionButton disabled={!tiles.length} onClick={() => change(tiles.filter((_, i) => i !== at))}>Remove it</ActionButton>
          {state?.status === 'stopped' || state?.status === 'failed' || (!patch && !state) ? <ActionButton primary onClick={() => run(tiles, n)}>Lay the tiles</ActionButton> : null}
          <ActionButton primary disabled={!tiles.length || block?.status === 'running'} onClick={() => again.start(keyOf(tiles, REPEAT), { tiles: tiles.map((t) => [...t] as unknown as Tile), max: REPEAT })}>Look for a pattern that repeats</ActionButton>
        </div>
        <DemoCallout tone={found ? 'emerald' : patch?.status === 'impossible' ? 'rose' : undefined}>
          {!tiles.length ? <>With no tiles there is nothing to lay.</> : patch?.status === 'impossible' ? <>A search shows that no {n} × {n} square can be tiled. So these tiles cannot cover the plane, and that is certain.</> : found ? <>A block of {found.w} × {found.h} tiles fits together with copies of itself. So these tiles cover the whole plane, and that is certain too.</> : block?.status === 'running' ? <>Looking for a block that fits its own copies …</> : block?.status === 'done' ? <>{unsettled ? `No repeating block was found, but the search gave up on ${plural(unsettled, 'size')} after 3,000 dead ends each.` : `No block with sides up to ${REPEAT} repeats.`} {tiles === JEANDEL_RAO ? 'None of any size does. Emmanuel Jeandel and Michaël Rao proved in 2015 that these tiles cover the plane, but never in a repeating pattern. No smaller set of tiles does that.' : 'A larger one might. Or the tiles cover the plane without ever repeating. Or some larger square is impossible, and then nothing covers the plane. The page cannot tell which.'}</> : patch?.status === 'tiled' ? <>The square is covered, using {used} of {plural(tiles.length, 'kind')}. That says nothing yet about the whole plane. A larger square might be impossible.</> : patch?.status === 'gave-up' ? <>The search gave up after 20,000 dead ends, so nothing is known about this size.</> : state?.status === 'failed' ? <>The search broke down. Try a smaller square.</> : state?.status === 'running' ? <>Laying the tiles …</> : <>Press “Lay the tiles”.</>}
        </DemoCallout>
        <DemoNote>The squares are laid by a SAT solver, and every edge is checked afterwards.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
