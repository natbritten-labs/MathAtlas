'use client';

import React, { useMemo, useState } from 'react';
import { averageOver, variance } from '@/lib/measure-theory/spread';
import { Board, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, ToggleButton, fmt, label, percent, pixels } from '../shared/kit';

const N = 32;
const SCENE = Float64Array.from({ length: N * N }, (_, i) => {
  const [x, y] = [(i % N) / (N - 1), Math.floor(i / N) / (N - 1)];
  const sun = Math.max(0, 1 - Math.hypot(x - 0.7, y - 0.72) / 0.2) ** 0.5;
  const hill = y < 0.32 + 0.14 * Math.sin(6 * x + 0.6) ? 0.72 - 0.9 * y : 0;
  return Math.min(1, Math.max(sun, hill, 0.1 + 0.16 * (1 - y)));
});
type Cells = 'nothing' | 'columns' | 'rows' | 'eight' | 'four' | 'two' | 'rings';
const block = (s: number) => (x: number, y: number) => Math.floor(x / s) + N * Math.floor(y / s);
const KNOWN: Record<Cells, { name: string; tells: string; cell: (x: number, y: number) => number }> = {
  nothing: { name: 'Nothing', tells: 'nothing', cell: () => 0 },
  columns: { name: 'The column', tells: 'its column', cell: (x) => x },
  rows: { name: 'The row', tells: 'its row', cell: (_, y) => y },
  rings: { name: 'The distance from the middle', tells: 'its distance from the middle', cell: (x, y) => Math.round(Math.hypot(x - 15.5, y - 15.5)) },
  eight: { name: 'A large block', tells: 'its block of 8 by 8', cell: block(8) },
  four: { name: 'A block', tells: 'its block of 4 by 4', cell: block(4) },
  two: { name: 'A small block', tells: 'its block of 2 by 2', cell: block(2) },
};

export function BestGuess() {
  const [values, setValues] = useState(SCENE);
  const [known, setKnown] = useState<Cells>('four');
  const [bright, setBright] = useState(true);
  const cells = useMemo(() => Array.from({ length: N * N }, (_, i) => KNOWN[known].cell(i % N, Math.floor(i / N))), [known]);
  const guess = useMemo(() => averageOver(values, cells), [values, cells]);
  const spread = variance(values);
  const seen = variance(guess);
  const left = values.reduce((s, v, i) => s + (v - guess[i]) ** 2, 0) / values.length;
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  const paint = (x: number, y: number) => {
    const [cx, cy] = [x * N, y * N];
    if (cx < -1 || cy < -1 || cx > N + 1 || cy > N + 1) return;
    setValues((old) => old.map((v, i) => (Math.hypot((i % N) + 0.5 - cx, Math.floor(i / N) + 0.5 - cy) < 1.9 ? (bright ? 1 : 0) : v)));
  };
  const show = (v: ArrayLike<number>, title: string) => ({ ctx, x, y }: Pen) => {
    const img = pixels(N, N, (i, j, data, k) => {
      const t = v[(N - 1 - j) * N + i];
      data[k] = 18 + 237 * t;
      data[k + 1] = 16 + 190 * t ** 1.5;
      data[k + 2] = 48 + 90 * t ** 0.7 * (1 - 0.4 * t);
      data[k + 3] = 255;
    });
    if (img) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, x(0), y(1), x(1) - x(0), y(0) - y(1));
    }
    label(ctx, title, x(0), y(1) - 12, INK.text);
  };
  return (
    <DemoFrame>
      <div className="grid grid-cols-2">
        <Board view={[0, 1, 0, 1]} aspect={0.94} even margin={{ left: 10, right: 6, top: 28, bottom: 8 }} draw={show(values, 'f: paint here')} onPaint={paint} cursorStep={1 / N} label="A picture that you can paint" />
        <Board view={[0, 1, 0, 1]} aspect={0.94} even margin={{ left: 6, right: 10, top: 28, bottom: 8 }} draw={show(guess, 'best guess')} label="The best guess at the brightness of each point" />
      </div>
      <DemoControls>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">A point is picked. You are told</p>
          <OptionGroup aria-label="What you are told" value={known} onValueChange={setKnown} options={(Object.keys(KNOWN) as Cells[]).map((value) => ({ value, label: KNOWN[value].name }))} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={bright} onPressedChange={setBright} aria-label="Paint bright">{bright ? 'Painting bright' : 'Painting dark'}</ToggleButton>
          <ActionButton onClick={() => setValues(SCENE)}>The landscape</ActionButton>
          <ActionButton onClick={() => setValues(new Float64Array(N * N).map((_, i) => ((i % N) + Math.floor(i / N)) % 2))}>A chessboard</ActionButton>
          <ActionButton onClick={() => setValues(new Float64Array(N * N))}>All dark</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(mean, 4)} label="mean brightness of both pictures" />
          <DemoStat value={spread < 1e-12 ? '—' : percent(seen / spread)} label="of the variance is caught by the guess" />
          <DemoStat value={fmt(left, 4)} label="mean square error that is left" />
        </div>
        <DemoCallout>
          {spread < 1e-12
            ? 'All points are alike, so there is nothing to guess. Paint something.'
            : `Told ${KNOWN[known].tells}, the best guess is the mean over all points of which you would have been told the same. It has the right total on every one of those sets. The variance splits exactly: ${fmt(seen, 4)} caught, ${fmt(left, 4)} left, ${fmt(spread, 4)} in all.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
