'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Lattice, ISING_TC, createLattice, sweep, wolffStep } from '@/lib/thermo/ising';
import { agreement, coarsen } from '@/lib/thermo/criticality';
import { INK, label, useChunkedLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { useVisible } from '../Gas/shared';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { DOWN, UNITS, UP, squareIn, useTile } from '../Ising/shared';

/** One large lattice seen at four magnifications. */

const L = 512;
/** Blocks across each of the four pictures. */
const VIEW = 64;
const LEVELS = [0, 1, 2, 3];
const SETTLE = 25;
const T_LO = 1.8;
const T_HI = 3.4;

/** A VIEW × VIEW window on an m × m square, opposite edges joined, centred on the point (cx, cy) given as fractions of the side. */
function crop(s: Int8Array, m: number, cx: number, cy: number, out: Int8Array): void {
  const x0 = Math.round(cx * m - VIEW / 2) + m;
  const y0 = Math.round(cy * m - VIEW / 2) + m;
  for (let y = 0; y < VIEW; y++) {
    const row = m * ((y0 + y) % m);
    for (let x = 0; x < VIEW; x++) out[x + VIEW * y] = s[row + ((x0 + x) % m)];
  }
}

export function ZoomPanel() {
  const [T, setT] = useState(ISING_TC);
  const [centre, setCentre] = useState<[number, number]>([0.4, 0.55]);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const wholeTile = useTile();
  const viewTile = useTile();
  const sim = useRef<{ lat: Lattice; T: number; turned: number; frame: number; levels: Int8Array[]; shares: number[]; ready: boolean } | null>(null);
  sim.current ??= { lat: createLattice(L, 11, 'random'), T, turned: 0, frame: 0, levels: [], shares: [], ready: false };
  const s = sim.current;
  const window64 = useRef(new Int8Array(VIEW * VIEW));
  if (s.T !== T) {
    s.T = T;
    s.turned = 0;
    s.ready = false;
  }

  const look = () => {
    s.levels = [s.lat.s];
    for (let k = 1; k < LEVELS.length; k++) s.levels.push(coarsen(s.levels[k - 1], L >> (k - 1)));
  };
  useChunkedLoop(
    (budget) => {
      const deadline = performance.now() + budget;
      if (s.turned < SETTLE * L * L) {
        while (s.turned < SETTLE * L * L && performance.now() < deadline) for (let k = 0; k < 20 && s.turned < SETTLE * L * L && performance.now() < deadline; k++) s.turned += wolffStep(s.lat, s.T);
        if (s.frame++ % 6 === 0 || s.turned >= SETTLE * L * L) {
          look();
          redraw();
        }
        return true;
      }
      if (!running && s.ready) return true;
      // Once it is settled, the lattice goes on shimmering by single spins.
      sweep(s.lat, { T: s.T });
      look();
      if (!s.ready || s.frame % 8 === 0) s.shares = s.levels.map((v, k) => agreement(v, L >> k));
      s.ready = true;
      s.frame++;
      redraw();
      return true;
    },
    visible && (running || !s.ready),
    { budgetMs: 9 },
  );

  const wholeRef = useCanvas(
    (ctx, w, h) => {
      const f = squareIn(w, h, 6);
      wholeTile.current.draw(ctx, s.lat.s, L, L, f.x, f.y, f.side, f.side);
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(f.x, f.y, f.side, f.side);
      ctx.save();
      ctx.beginPath();
      ctx.rect(f.x, f.y, f.side, f.side);
      ctx.clip();
      for (const k of LEVELS.slice(0, 3)) {
        const side = (f.side * VIEW * 2 ** k) / L;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.lineWidth = 2;
        ctx.strokeRect(f.x + centre[0] * f.side - side / 2, f.y + centre[1] * f.side - side / 2, side, side);
      }
      ctx.restore();
      if (!s.ready) label(ctx, `settling: ${Math.min(100, Math.round((100 * s.turned) / (SETTLE * L * L)))}%`, f.x + f.side / 2, f.y + f.side / 2, INK.text, 'center');
    },
    [tick, centre, T],
  );
  const drag = useDrag((px, py) => {
    const el = wholeRef.current;
    if (!el) return;
    const f = squareIn(el.clientWidth, el.clientHeight, 6);
    setCentre([clamp((px - f.x) / f.side, 0, 1), clamp((py - f.y) / f.side, 0, 1)]);
  });

  const viewsRef = useCanvas(
    (ctx, w, h) => {
      if (!s.levels.length) return;
      const gap = 10;
      const caption = 18;
      const side = Math.max(10, Math.min((w - 3 * gap) / 2, (h - 3 * gap) / 2 - caption));
      const x0 = (w - 2 * side - gap) / 2;
      LEVELS.forEach((k) => {
        const x = x0 + (k % 2) * (side + gap);
        const y = gap + Math.floor(k / 2) * (side + caption + gap);
        crop(s.levels[k], L >> k, centre[0], centre[1], window64.current);
        viewTile.current.draw(ctx, window64.current, VIEW, VIEW, x, y, side, side);
        ctx.strokeStyle = INK.axis;
        ctx.strokeRect(x, y, side, side);
        label(ctx, k === 0 ? 'single spins' : `blocks of ${2 ** k} × ${2 ** k}`, x + side / 2, y + side + 10, INK.dim, 'center', SMALL);
      });
    },
    [tick, centre, T],
  );

  const shares = s.ready ? s.shares : [];
  const drift = shares.length ? shares[3] - shares[0] : 0;
  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={wholeRef} className="h-[350px] w-full cursor-move touch-none md:h-[460px]" role="img" aria-label={`A lattice of ${L} by ${L} spins at temperature ${fixed(T, 3)}, with three nested squares. Drag to move them.`} {...drag} />
        <canvas ref={viewsRef} className="h-[410px] w-full md:h-[460px]" role="img" aria-label="The same spot at four magnifications, each 64 blocks across." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setT(2.22)} primary={T === 2.22}>
            Just below (2.22)
          </ActionButton>
          <ActionButton onClick={() => setT(ISING_TC)} primary={T === ISING_TC}>
            At the critical temperature
          </ActionButton>
          <ActionButton onClick={() => setT(2.34)} primary={T === 2.34}>
            Just above (2.34)
          </ActionButton>
          <ActionButton onClick={() => setRunning((v) => !v)}>{running ? 'Pause' : 'Play'}</ActionButton>
        </div>
        <LabeledSlider label="Temperature, J/k (critical: 2.269)" value={T} displayValue={fixed(T, 3)} min={T_LO} max={T_HI} step={0.01} onValueChange={setT} tone="rose" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {LEVELS.map((k) => (
            <DemoStat key={k} value={shares.length ? `${fixed(100 * shares[k], 1)}%` : '—'} label={k === 0 ? 'of neighbouring spins agree' : `of neighbouring ${2 ** k} × ${2 ** k} blocks agree`} />
          ))}
        </div>
        <DemoCallout>
          {!shares.length
            ? 'Settling at the new temperature.'
            : Math.abs(drift) < 0.035
              ? 'Cover the captions and you could not say which picture is which. There are patches of every size, so nothing in a picture gives away its scale, and the share of neighbours that agree stays put as you zoom out.'
              : drift < 0
                ? 'Zoom out and it looks hotter. There is a largest size of patch, and once the blocks are bigger than that they are as good as independent: noise, and in the end half of neighbours agree, by chance.'
                : 'Zoom out and it looks colder. The islands are of limited size, and a vote over a block larger than an island outvotes it. Far enough out there is a single colour.'}
        </DemoCallout>
        <Legend>
          <Key colour={UP}>spin up</Key>
          <Key colour={DOWN}>spin down</Key>
        </Legend>
        <DemoNote>
          {UNITS} A lattice of {L} × {L} with opposite edges joined, settled with Wolff’s clusters until {SETTLE} times as many spins have turned over as there are, and then left to flicker by single spins. A 2 × 2 block takes the colour of most of its
          spins; a tied vote goes to its first. White squares: what each picture shows (the last shows everything). At the critical temperature the percentages wander by a point or two, and creep up at the coarsest level, where the square is only 64 blocks
          across.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
