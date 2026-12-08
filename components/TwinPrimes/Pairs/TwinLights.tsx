'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { classify, ulamCoords, type NumberKind } from '@/lib/twin-primes/pairs';
import { INK, pointerPos, useCanvas } from '../shared/canvas';

/**
 * The numbers 1..N on an Ulam spiral or in rows, with primes in sky and twin primes in purple.
 * Click a dot to read it.
 */

type View = 'spiral' | 'rows';
const ROW_WIDTH = 60;

function layout(view: View, N: number) {
  if (view === 'rows') {
    const rows = Math.ceil(N / ROW_WIDTH);
    return { cols: ROW_WIDTH, rows, pos: (n: number): [number, number] => [(n - 1) % ROW_WIDTH, Math.floor((n - 1) / ROW_WIDTH)] };
  }
  const k = Math.ceil((Math.sqrt(N) - 1) / 2);
  const side = 2 * k + 1;
  return {
    cols: side,
    rows: side,
    pos: (n: number): [number, number] => {
      const [x, y] = ulamCoords(n);
      return [x + k, k - y];
    },
  };
}

export function TwinLights() {
  const [view, setView] = useState<View>('spiral');
  const [t, setT] = useState(Math.log10(10_000));
  const N = view === 'rows' ? Math.min(3600, Math.round(10 ** Math.min(t, Math.log10(3600)))) : Math.round(10 ** t);
  const kinds = useMemo(() => classify(N), [N]);
  const [picked, setPicked] = useState<number | null>(null);
  const shown = picked !== null && picked <= N ? picked : null;
  const geo = useMemo(() => layout(view, N), [view, N]);

  const stats = useMemo(() => {
    let primes = 0;
    let twinPrimes = 0;
    let pairs = 0;
    for (let n = 2; n <= N; n++) {
      if (kinds[n] === 'prime' || kinds[n] === 'twin') primes++;
      if (kinds[n] === 'twin') {
        twinPrimes++;
        if (n + 2 <= N && kinds[n + 2] === 'twin') pairs++;
      }
    }
    return { primes, twinPrimes, pairs };
  }, [kinds, N]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const cell = Math.min(width / geo.cols, height / geo.rows);
      const ox = (width - cell * geo.cols) / 2;
      const oy = (height - cell * geo.rows) / 2;
      const r = Math.max(0.6, cell * 0.42);
      for (let n = 1; n <= N; n++) {
        const kind: NumberKind = kinds[n];
        if (kind === 'composite' || kind === 'unit') {
          if (cell >= 6) {
            const [cx, cy] = geo.pos(n);
            ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
            ctx.fillRect(ox + cx * cell + cell / 2 - 0.5, oy + cy * cell + cell / 2 - 0.5, 1, 1);
          }
          continue;
        }
        const [cx, cy] = geo.pos(n);
        ctx.fillStyle = kind === 'twin' ? INK.twin : 'rgba(56, 189, 248, 0.55)';
        const x = ox + cx * cell + cell / 2;
        const y = oy + cy * cell + cell / 2;
        if (cell < 3) ctx.fillRect(x - cell / 2, y - cell / 2, Math.max(1, cell), Math.max(1, cell));
        else {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (shown !== null) {
        const [cx, cy] = geo.pos(shown);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        const s = Math.max(6, cell * 1.6);
        ctx.strokeRect(ox + cx * cell + cell / 2 - s / 2, oy + cy * cell + cell / 2 - s / 2, s, s);
      }
    },
    [kinds, geo, N, shown]
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const rect = e.currentTarget.getBoundingClientRect();
    const cell = Math.min(rect.width / geo.cols, rect.height / geo.rows);
    const ox = (rect.width - cell * geo.cols) / 2;
    const oy = (rect.height - cell * geo.rows) / 2;
    const cx = Math.floor((px - ox) / cell);
    const cy = Math.floor((py - oy) / cell);
    // Find the number at that cell (search a small neighbourhood for a prime, which is what people aim at).
    let best: number | null = null;
    let bestD = Infinity;
    for (let n = 1; n <= N; n++) {
      if (kinds[n] !== 'twin' && kinds[n] !== 'prime') continue;
      const [x, y] = geo.pos(n);
      const d = Math.abs(x - cx) + Math.abs(y - cy);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    if (best !== null && bestD <= 3) setPicked(best);
  };

  const share = stats.primes ? stats.twinPrimes / stats.primes : 0;

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
        <canvas
          ref={ref}
          className="aspect-square w-full max-w-[560px] cursor-pointer touch-none rounded"
          onPointerDown={onPointer}
          role="img"
          aria-label={`The numbers 1 to ${N} with primes and twin primes lit`}
        />
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={grouped(stats.primes)} label={`primes up to ${grouped(N)}`} tone="cyan" />
            <DemoStat value={grouped(stats.pairs)} label="twin pairs" />
            <DemoStat value={`${(share * 100).toFixed(1)}%`} label="of primes are in a twin pair" />
            <DemoStat value={shown ?? '—'} label="selected" />
          </div>
          {shown !== null && <PickedCard n={shown} />}
          <Legend>
            <Key colour={INK.twin}>twin prime</Key>
            <Key colour={INK.prime}>other prime</Key>
          </Legend>
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Layout"
          options={[
            { value: 'spiral', label: 'Ulam spiral' },
            { value: 'rows', label: `rows of ${ROW_WIDTH}` },
          ]}
          value={view}
          onValueChange={setView}
        />
        <LabeledSlider
          label="numbers shown, N (log scale)"
          min={2}
          max={view === 'rows' ? Math.log10(3600) : 5}
          step={0.01}
          value={Math.min(t, view === 'rows' ? Math.log10(3600) : 5)}
          displayValue={grouped(N)}
          onValueChange={setT}
        />
        <DemoCallout>
          {N <= 200
            ? `Up to ${grouped(N)}, ${stats.twinPrimes} of the ${stats.primes} primes belong to a twin pair. Small primes are crowded, so pairs are everywhere.`
            : `Up to ${grouped(N)}, ${(share * 100).toFixed(1)}% of the primes belong to a twin pair, against 60% below 100. The share falls as N grows, because twins thin out faster than primes, by roughly another factor of log N, but the purple never runs out in any range anyone has checked.`}
          {view === 'rows' && ' In rows of 60 the primes line up in columns: 60 is a multiple of 6, and only 16 of the 60 columns are coprime to 60.'}
        </DemoCallout>
        <DemoNote>Primes are found by a sieve of Eratosthenes up to N + 2, so the last pair is not cut off. The spiral starts at 1 in the centre and winds anticlockwise.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function isPrime(n: number): boolean {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}

function PickedCard({ n }: { n: number }) {
  const partner = isPrime(n + 2) ? n + 2 : isPrime(n - 2) ? n - 2 : null;
  const lo = partner === null ? n : Math.min(n, partner);
  return (
    <div className="rounded border border-border p-3 text-sm">
      {partner !== null ? (
        <span>
          <span className="font-mono" style={{ color: INK.twin }}>
            ({lo}, {lo + 2})
          </span>{' '}
          is a twin pair{lo > 3 ? `; between them sits ${lo + 1} = 6 × ${(lo + 1) / 6}.` : '.'}
        </span>
      ) : (
        <span>
          <span className="font-mono" style={{ color: INK.prime }}>
            {n}
          </span>{' '}
          is prime, but neither {n - 2} nor {n + 2} is.
        </span>
      )}
    </div>
  );
}
