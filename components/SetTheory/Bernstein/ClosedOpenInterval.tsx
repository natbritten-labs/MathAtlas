'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fCompare, fFormat, fToNumber, frac, type Fraction } from '@/lib/linear-algebra/fraction';
import { bernsteinH, endpointOrbit, inClosedUnit, parseFraction, UNIT_INTERVALS } from '@/lib/set-theory/bernstein';
import { INK, arrow, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { KIND_COLOUR } from './chainStyle';

/**
 * Demo 2, "[0, 1] and (0, 1) are the same size". A = [0, 1] (endpoints filled) on top, B = (0, 1)
 * (endpoints open) below. f(x) = x/2 + 1/4 squeezes A into [1/4, 3/4] (the shaded band), and g is
 * the inclusion. The only chains that start in A are those of 0 and 1: 0 → 1/4 → 3/8 → … and
 * 1 → 3/4 → 5/8 → …. Play / Step reveals h on them one hop at a time, each hop animated; every other
 * point is fixed. The reader drags x along the line (snapped to 1/128ths, exactly), uses the arrow
 * keys, or types any fraction, and reads h(x) exactly with the chain that decides it.
 */

const H = 330;
const PAD = 30;
const YA = 100;
const YB = 238;
const HOPS = 6;
const SNAP = 128;
const HOP_SECONDS = 0.8;
const FIXED_SAMPLES = [0.1, 0.2, 0.3, 0.6, 0.7, 0.8, 0.9];
const ORBITS = [endpointOrbit(0, HOPS + 1), endpointOrbit(1, HOPS + 1)];

export function ClosedOpenInterval() {
  const [x, setX] = useState<Fraction>(frac(3, 8));
  const [typed, setTyped] = useState('3/8');
  const [revealed, setRevealed] = useState(HOPS);
  const [progress, setProgress] = useState(1);
  const [playing, setPlaying] = useState(false);

  const result = useMemo(() => bernsteinH(UNIT_INTERVALS, x), [x]);
  const kind = result.trace.kind;

  useAnimationLoop((dt) => {
    let p = progress + dt / HOP_SECONDS;
    if (p >= 1) {
      p = 1;
      if (playing) {
        if (revealed < HOPS) {
          setRevealed(revealed + 1);
          p = 0;
        } else setPlaying(false);
      }
    }
    setProgress(p);
  }, playing || progress < 1);

  const toggle = () => {
    if (!playing && revealed >= HOPS && progress >= 1) {
      setRevealed(0);
      setProgress(1);
    }
    setPlaying(!playing);
  };
  const stepOnce = () => {
    if (revealed < HOPS) {
      setRevealed(revealed + 1);
      setProgress(0);
    }
  };
  const reset = () => {
    setPlaying(false);
    setRevealed(0);
    setProgress(1);
  };

  const px = (t: number, width: number) => PAD + t * (width - 2 * PAD);

  const ref = useCanvas(
    (ctx, width) => {
      const P = (t: number) => px(t, width);
      // f squeezes A onto [1/4, 3/4].
      ctx.fillStyle = 'rgba(56, 189, 248, 0.10)';
      ctx.beginPath();
      ctx.moveTo(P(0), YA);
      ctx.lineTo(P(1), YA);
      ctx.lineTo(P(0.75), YB);
      ctx.lineTo(P(0.25), YB);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = INK.aSoft;
      ctx.fillRect(P(0.25), YB - 7, P(0.75) - P(0.25), 14);

      // Points h leaves alone go straight down.
      ctx.setLineDash([3, 4]);
      for (const t of FIXED_SAMPLES) {
        ctx.globalAlpha = 0.45;
        arrow(ctx, P(t), YA + 8, 0, YB - YA - 16, INK.b, 1.2);
        ctx.globalAlpha = 1;
      }
      ctx.setLineDash([]);

      // The two lines.
      ctx.lineCap = 'round';
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK.a;
      ctx.beginPath();
      ctx.moveTo(P(0), YA);
      ctx.lineTo(P(1), YA);
      ctx.stroke();
      ctx.strokeStyle = INK.b;
      ctx.beginPath();
      ctx.moveTo(P(0), YB);
      ctx.lineTo(P(1), YB);
      ctx.stroke();
      disc(ctx, P(0), YA, 6, INK.a);
      disc(ctx, P(1), YA, 6, INK.a);
      for (const t of [0, 1]) {
        disc(ctx, P(t), YB, 6, INK.background);
        ctx.strokeStyle = INK.b;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(P(t), YB, 6, 0, 2 * Math.PI);
        ctx.stroke();
      }
      for (const [t, s] of [
        [0, '0'],
        [0.25, '1/4'],
        [0.5, '1/2'],
        [0.75, '3/4'],
        [1, '1'],
      ] as [number, string][]) {
        label(ctx, s, P(t), YB + 20, INK.muted, 'center');
      }
      label(ctx, 'A = [0, 1]', P(0), 22, INK.a, 'left');
      label(ctx, 'B = (0, 1)', P(0), H - 16, INK.b, 'left');
      label(ctx, 'f(A) = [1/4, 3/4]', P(1), H - 16, INK.a, 'right');

      // The hops of the two endpoint chains.
      const curvePoint = (x0: number, x1: number, t: number): [number, number] => {
        const cx = (x0 + x1) / 2;
        const cy = (YA + YB) / 2 - 10;
        const u = 1 - t;
        return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * YA + 2 * u * t * cy + t * t * YB];
      };
      for (const orbit of ORBITS) {
        for (let k = 0; k < revealed; k++) {
          const x0 = P(fToNumber(orbit[k]));
          const x1 = P(fToNumber(orbit[k + 1]));
          const latest = k === revealed - 1;
          const upto = latest ? progress : 1;
          ctx.strokeStyle = KIND_COLOUR.startsInA;
          ctx.lineWidth = latest ? 2.6 : 1.8;
          ctx.globalAlpha = latest ? 1 : 0.75;
          ctx.beginPath();
          for (let s = 0; s <= 24; s++) {
            const [qx, qy] = curvePoint(x0, x1, (s / 24) * upto);
            if (s === 0) ctx.moveTo(qx, qy);
            else ctx.lineTo(qx, qy);
          }
          ctx.stroke();
          ctx.globalAlpha = 1;
          disc(ctx, x0, YA, 4, INK.a);
          if (upto >= 1) disc(ctx, x1, YB, 4, INK.a);
          else {
            const [qx, qy] = curvePoint(x0, x1, upto);
            disc(ctx, qx, qy, 6, INK.diagonal);
          }
        }
      }
      if (revealed > 0) {
        label(ctx, `0 → 1/4`, P(0.05), YA - 16, INK.a, 'left');
        label(ctx, `1 → 3/4`, P(0.95), YA - 16, INK.a, 'right');
      }

      // The reader's point and its image.
      const xv = fToNumber(x);
      const hv = fToNumber(result.value);
      const colour = KIND_COLOUR[kind];
      const dx = P(hv) - P(xv);
      arrow(ctx, P(xv), YA + 9, dx, YB - YA - 18, colour, 3.2);
      disc(ctx, P(xv), YA, 9, INK.handle);
      disc(ctx, P(xv), YA, 4, INK.background);
      disc(ctx, P(hv), YB, 5, colour);
      label(ctx, `x = ${fFormat(x)}`, P(xv), YA - 34, INK.handle, 'center');
      label(ctx, `h(x) = ${fFormat(result.value)}`, P(hv), YB + 40, colour, 'center');
    },
    [x, revealed, progress, result, kind],
  );

  const setFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [cx] = pointerPos(e);
    const width = e.currentTarget.getBoundingClientRect().width;
    const t = Math.max(0, Math.min(1, (cx - PAD) / (width - 2 * PAD)));
    const next = frac(Math.round(t * SNAP), SNAP);
    setX(next);
    setTyped(fFormat(next));
  };

  const onKey = (e: React.KeyboardEvent) => {
    const step = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : 0;
    if (!step) return;
    e.preventDefault();
    const size = e.key === 'ArrowUp' || e.key === 'ArrowDown' ? 16 : 1;
    const k = Math.max(0, Math.min(SNAP, Math.round(fToNumber(x) * SNAP) + step * size));
    const next = frac(k, SNAP);
    setX(next);
    setTyped(fFormat(next));
  };

  const parsed = parseFraction(typed);
  const typedError =
    typed.trim() === '' ? 'Type a fraction such as 1/3 or 0.375.' : !parsed ? 'Not a fraction: try 5/8 or 0.2.' : !inClosedUnit(parsed) ? 'That is outside [0, 1].' : null;
  const onType = (text: string) => {
    setTyped(text);
    const p = parseFraction(text);
    if (p && inClosedUnit(p)) setX(p);
  };

  const path = result.trace.path;
  const start = path[path.length - 1];
  const xs = fFormat(x);
  let explain: React.ReactNode;
  if (kind === 'startsInA') {
    const orbit = ORBITS[fCompare(start.value, frac(1, 2)) < 0 ? 0 : 1];
    explain = (
      <DemoCallout tone="cyan">
        {xs} is on the chain that starts at the endpoint {fFormat(start.value)}: {orbit.slice(0, 4).map(fFormat).join(' → ')} → …, {path.length > 1 ? `${(path.length - 1) / 2} hop${path.length > 3 ? 's' : ''} from the start` : 'its very first point'}. h moves it one
        place along: h({xs}) = {xs}/2 + 1/4 = <strong>{fFormat(result.value)}</strong>.
      </DemoCallout>
    );
  } else if (kind === 'cycle') {
    explain = (
      <DemoCallout tone="emerald">
        1/2 is the one point f does not move: f(1/2) = 1/4 + 1/4 = 1/2, so its chain is a loop, 1/2 → 1/2 → …, and h(1/2) = f(1/2) = <strong>1/2</strong>.
      </DemoCallout>
    );
  } else {
    const backs = path.filter((n) => n.side === 'B').map((n) => fFormat(n.value));
    explain = (
      <DemoCallout tone="amber">
        <span className="break-words">
          {xs} is fixed: h({xs}) = <strong>{xs}</strong>. Undoing f (y ↦ 2y − 1/2) from {xs} gives {backs.slice(0, 6).join(' ← ')}
          {backs.length > 6 ? ' ← …' : ''}, and f misses {fFormat(start.value)} because it lies outside [1/4, 3/4]. So the chain starts in B, and there h = g⁻¹, which moves
          nothing.
        </span>
      </DemoCallout>
    );
  }

  const shownHops = (orbit: Fraction[]) => orbit.slice(0, revealed + 1).map(fFormat).join(' → ') + (revealed > 0 ? ' → …' : '');

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="block w-full cursor-ew-resize touch-none"
          style={{ height: H }}
          tabIndex={0}
          role="slider"
          aria-label="The point x in [0, 1]; drag or use the arrow keys"
          aria-valuemin={0}
          aria-valuemax={1}
          aria-valuenow={fToNumber(x)}
          aria-valuetext={`x = ${xs}, h(x) = ${fFormat(result.value)}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setFromPointer(e);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) setFromPointer(e);
          }}
          onKeyDown={onKey}
        />
      </div>
      <DemoControls>
        <SimButtons running={playing} onToggle={toggle} onStep={stepOnce} onReset={reset} />
        <div className="space-y-1 font-mono text-xs" style={{ color: INK.a }}>
          <div>from 0: {shownHops(ORBITS[0])}</div>
          <div>from 1: {shownHops(ORBITS[1])}</div>
        </div>
        <label className="flex flex-wrap items-center gap-2 text-sm">
          <span>Any fraction x =</span>
          <input
            value={typed}
            onChange={(e) => onType(e.target.value)}
            className="w-full max-w-[12rem] rounded-md border bg-background px-2 py-1 font-mono text-sm"
            aria-label="Type a fraction x between 0 and 1"
          />
        </label>
        {typedError && <DemoNote>{typedError}</DemoNote>}
        {explain}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={xs} label="x in [0, 1]" />
          <DemoStat value={fFormat(result.value)} label="h(x) in (0, 1)" />
          <DemoStat value={kind === 'startsInA' ? 'moved' : 'fixed'} label="by h" />
        </div>
        <Legend>
          <Key colour={INK.a}>h on the chains of 0 and 1 (h = f)</Key>
          <Key colour={INK.b} dashed>
            every other point: fixed (h = g⁻¹)
          </Key>
          <Key colour={INK.diagonal}>the hop in progress</Key>
        </Legend>
        <DemoNote>
          Dragging snaps x to multiples of 1/128 so every value is exact; type a fraction for any other point. The trick is Hilbert’s Hotel: 0 moves into 1/4’s place, 1/4
          into 3/8’s, and so on, which makes room without anyone being left out, and nothing has to land on the missing endpoints.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
