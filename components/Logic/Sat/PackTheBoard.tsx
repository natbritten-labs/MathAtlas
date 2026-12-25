'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { SHAPES, type Shape } from '@/lib/logic/puzzles';
import { useJob } from '../shared/useJob';
import { Board, Caption, INK, Key, PixelSvg, Presets, plural } from '../shared/kit';
import { HUES } from '../shared/palette';
import { holdStill } from '@/components/Functions/shared/Plot';

type Id = keyof typeof SHAPES;
const corners = (n: number) => new Set([0, n * n - 1]);
const PUZZLES: Record<string, { n: number; out: (n: number) => Set<number>; tiles: Id[] }> = {
  'dominoes, two corners gone': { n: 8, out: corners, tiles: ['domino'] },
  'corners of three, one cell gone': { n: 8, out: () => new Set([18]), tiles: ['corner3'] },
  'T of four on a 6 by 6 board': { n: 6, out: () => new Set(), tiles: ['tee'] },
  'bars of three, one cell gone': { n: 8, out: () => new Set([0]), tiles: ['straight3'] },
};

function Mini({ s }: { s: Shape }) {
  return (
    <svg viewBox="0 0 34 26" className="h-6 w-8" aria-hidden>
      {s.map(([y, x]) => <rect key={`${y}${x}`} x={2 + x * 10} y={2 + y * 8} width={9} height={7} rx={1.5} fill="currentColor" />)}
    </svg>
  );
}

export function PackTheBoard() {
  const [n, setN] = useState(8);
  const [out, setOut] = useState<ReadonlySet<number>>(() => corners(8));
  const [tiles, setTiles] = useState<readonly Id[]>(['domino']);
  const painting = useRef<boolean | null>(null);
  const { state, start, stop } = useJob('pack');
  const open = useMemo(() => Array.from({ length: n * n }, (_, i) => i).filter((i) => !out.has(i)), [n, out]);
  const key = `${n}|${[...out].sort((a, b) => a - b).join()}|${[...tiles].sort().join()}`;
  const run = state?.key === key ? state : null;
  const a = run?.value;
  const dark = open.filter((c) => (Math.floor(c / n) + (c % n)) % 2 === 0).length;
  const light = open.length - dark;
  const go = () => start(key, { open, width: n, tiles: tiles.map((t) => SHAPES[t].cells) });
  const load = (k: string) => {
    const p = PUZZLES[k];
    setN(p.n);
    setOut(p.out(p.n));
    setTiles(p.tiles);
  };
  const set = (c: number, gone: boolean) => setOut((o) => {
    const next = new Set(o);
    if (gone) next.add(c);
    else next.delete(c);
    return next;
  });
  const onlyDominoes = tiles.length === 1 && tiles[0] === 'domino';
  const areas = tiles.map((t) => SHAPES[t].cells.length);
  const step = areas.length && areas.every((x) => x === areas[0]) ? areas[0] : 0;
  return (
    <DemoFrame>
      <Board>
        <Caption>Press or drag to remove cells and put them back. Then ask whether the tiles can cover what is left, without gaps or overlaps.</Caption>
        <PixelSvg height={(w) => Math.min(w, 440)} label={`Board of ${n} by ${n} with ${plural(out.size, 'cell')} removed${a?.board ? ', covered by tiles' : ''}`}>
          {(w, h) => {
            const s = Math.min(w, h) / n;
            const x0 = (w - s * n) / 2;
            return Array.from({ length: n * n }, (_, c) => {
              const [x, y] = [x0 + (c % n) * s, Math.floor(c / n) * s];
              const gone = out.has(c);
              const t = a?.board?.[c];
              const same = (d: number, ok: boolean) => ok && t !== undefined && a?.board?.[c + d] === t;
              return (
                <g key={c} ref={holdStill} role="button" tabIndex={0} aria-label={`Row ${Math.floor(c / n) + 1}, column ${(c % n) + 1}: ${gone ? 'removed' : 'open'}`} className="cursor-pointer focus:outline-none focus-visible:[outline:2px_solid_#fde047]" style={{ touchAction: 'pinch-zoom' }}
                  onPointerDown={(e) => { (e.target as Element).releasePointerCapture?.(e.pointerId); painting.current = !gone; set(c, !gone); }}
                  onPointerEnter={(e) => e.buttons > 0 && painting.current !== null && set(c, painting.current)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set(c, !gone); } }}>
                  <rect x={x + 0.5} y={y + 0.5} width={s - 1} height={s - 1} fill={gone ? '#050510' : (Math.floor(c / n) + (c % n)) % 2 ? '#475569' : '#27324a'} />
                  {gone && <path d={`M${x + s * 0.35},${y + s * 0.35}l${s * 0.3},${s * 0.3}m0,${-s * 0.3}l${-s * 0.3},${s * 0.3}`} stroke={INK.faint} strokeWidth={1.5} />}
                  {t !== undefined && !gone && (
                    <>
                      <rect x={x + 3} y={y + 3} width={s - 6 + (same(1, c % n < n - 1) ? 6 : 0)} height={s - 6} rx={3} fill={HUES[(t * 7) % (HUES.length - 1)]} opacity={0.92} />
                      {same(n, c + n < n * n) && <rect x={x + 3} y={y + 3} width={s - 6} height={s} fill={HUES[(t * 7) % (HUES.length - 1)]} opacity={0.92} />}
                    </>
                  )}
                </g>
              );
            });
          }}
        </PixelSvg>
        <Key items={[['#27324a', `dark cells: ${dark}`], ['#64748b', `light cells: ${light}`], ['#050510', `removed: ${out.size}`]]} />
      </Board>
      <DemoControls>
        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">Tiles you may use, turned and flipped as you like, as many as you need</p>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(SHAPES) as Id[]).map((t) => <ToggleButton key={t} pressed={tiles.includes(t)} onPressedChange={(on) => setTiles(on ? [...tiles, t] : tiles.filter((x) => x !== t))} aria-label={SHAPES[t].name}><Mini s={SHAPES[t].cells} />{SHAPES[t].name}</ToggleButton>)}
          </div>
        </div>
        <LabeledSlider label="Size of the board" value={n} min={3} max={12} onValueChange={(k) => { setN(k); setOut(new Set()); }} />
        <Presets items={Object.keys(PUZZLES).map((k) => [k] as const)} onPick={load} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!tiles.length || !open.length || run?.status === 'running'} onClick={go}>Can it be covered?</ActionButton>
          <ActionButton disabled={run?.status !== 'running'} onClick={stop}>Stop</ActionButton>
          <ActionButton disabled={!out.size} onClick={() => setOut(new Set())}>Put every cell back</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <DemoStat value={open.length} label="cells to cover" />
          <DemoStat value={a ? a.conflicts.toLocaleString('en-US') : '–'} label="clashes before the answer" />
        </div>
        <DemoCallout tone={a?.status === 'packed' ? 'emerald' : undefined}>
          {!tiles.length ? <>Choose at least one tile.</> : !open.length ? <>There is nothing left to cover.</> : run?.status === 'failed' ? <>The search broke down. Please try again.</> : run?.status === 'stopped' ? <>Stopped without an answer.</> : !a ? (
            run ? <>Searching …</> : <>{open.length} cells{step > 1 ? open.length % step ? `, which is not a multiple of ${step}. You can answer this one without a computer` : `, which would take ${open.length / step} tiles` : ''}. What do you think?</>
          ) : a.status === 'packed' ? <>Yes, with {plural(new Set(Object.values(a.board!)).size, 'tile')}. You can check it with your eyes.</> : a.status === 'impossible' ? (
            <>No. The solver has a proof, after {plural(a.conflicts, 'clash', 'clashes')}.{onlyDominoes && dark !== light ? <> You can have a shorter one: every domino covers one dark and one light cell, and here there are {dark} dark and {light} light. The solver knows nothing about colors.</> : step > 1 && open.length % step ? <> And no wonder: {open.length} is not a multiple of {step}.</> : ''}</>
          ) : a.status === 'gave-up' ? (
            <>The solver gave up after 60,000 clashes, so it has no answer.{onlyDominoes && dark !== light ? <> But you can have one in a line: every domino covers one dark and one light cell, and there are {dark} dark and {light} light cells.</> : ''}</>
          ) : <>Still searching: {a.conflicts.toLocaleString('en-US')} clashes so far.</>}
        </DemoCallout>
        <DemoNote>One switch for each place a tile could go, and one demand for each cell: exactly one of the tiles that touch it is used.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
