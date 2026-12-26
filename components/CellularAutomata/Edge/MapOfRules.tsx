'use client';

import React, { useMemo, useState } from 'react';
import { family, historyRing, stepRing, type Row } from '@/lib/cellular-automata/elementary';
import { mulberry } from '@/lib/cellular-automata/random';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, GROUND, INK, LabeledSlider, ToggleButton, disc, label, rgb, share, useCanvas, useWide } from '../shared/Kit';

const N = 200;
const COLOURS = [GROUND, rgb(INK.live)];
interface Place {
  rule: number;
  /** How far apart two rows are after 200 steps if they began with one cell different. */
  damage: number;
  /** Variety of the blocks of four cells, from 0 to 1. */
  variety: number;
}
let known: Place[] | null = null;
function places(): Place[] {
  if (known) return known;
  known = Array.from({ length: 256 }, (_, rule) => {
    let [damage, variety] = [0, 0];
    for (let s = 1; s <= 4; s++) {
      const random = mulberry(s);
      let a: Row = Uint8Array.from({ length: N }, () => (random() < 0.5 ? 1 : 0));
      let b: Row = a.slice();
      b[N >> 1] ^= 1;
      const seen = new Float64Array(16);
      for (let t = 0; t < N; t++) {
        a = stepRing(rule, a);
        b = stepRing(rule, b);
        if (t >= N / 2) for (let x = 0; x < N; x++) seen[a[x] * 8 + a[(x + 1) % N] * 4 + a[(x + 2) % N] * 2 + a[(x + 3) % N]]++;
        if (t >= N - 20) for (let x = 0; x < N; x++) damage += (a[x] ^ b[x]) / (80 * N);
      }
      for (const c of seen) if (c) variety -= ((c / (N * N * 0.5)) * Math.log2(c / (N * N * 0.5))) / 16;
    }
    return { rule, damage, variety };
  });
  return known;
}

export function MapOfRules() {
  const all = useMemo(places, []);
  const [rule, setRule] = useState(110);
  const [one, setOne] = useState(false);
  const [seed, setSeed] = useState(1);
  const wide = useWide();
  const width = wide ? 240 : 140;
  const rows = 120;
  const p = all[rule];
  const kin = family(rule);
  const place = (w: number, h: number, q: Place): [number, number] => [44 + (w - 60) * (q.damage / 0.56), h - 40 - (h - 72) * q.variety];
  const ref = useCanvas(
    (ctx, w, h) => {
      ctx.strokeStyle = INK.grid;
      ctx.strokeRect(38, 24, w - 48, h - 56);
      label(ctx, 'variety of the patterns', 6, 12, INK.text);
      label(ctx, 'how much one changed cell matters', w / 2 + 14, h - 12, INK.text, 'center');
      label(ctx, 'low', 6, h - 40, INK.dim);
      label(ctx, 'high', 6, 36, INK.dim);
      for (const q of all) {
        const [x, y] = place(w, h, q);
        ctx.globalAlpha = 0.75;
        disc(ctx, x, y, 4, INK.other);
        ctx.globalAlpha = 1;
      }
      for (const r of kin) {
        const [x, y] = place(w, h, all[r]);
        disc(ctx, x, y, r === rule ? 8 : 5.5, INK.live);
      }
      const [x, y] = place(w, h, p);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, 2 * Math.PI);
      ctx.stroke();
      const flip = x > w - 90;
      label(ctx, `Rule ${rule}`, x + (flip ? -10 : 10), y + (y > h - 70 ? -18 : 20), '#fff', flip ? 'right' : 'left');
      for (const r of [30, 90, 184, 4, 54]) {
        if (kin.includes(r)) continue;
        const [a, b] = place(w, h, all[r]);
        // The name of the chosen rule comes first.
        if (Math.abs(a - x) < 80 && Math.abs(b - y) < 34) continue;
        const side = a > w - 60;
        label(ctx, String(r), a + (side ? -8 : 8), b + 2, INK.dim, side ? 'right' : 'left');
      }
    },
    [rule, all],
  );
  const cells = useMemo(() => {
    const random = mulberry(seed);
    const first: Row = Uint8Array.from({ length: width }, (_, i) => (one ? (i === width >> 1 ? 1 : 0) : random() < 0.5 ? 1 : 0));
    const out = new Uint8Array(width * rows);
    historyRing(rule, first, rows - 1).forEach((r, j) => out.set(r, j * width));
    return out;
  }, [rule, one, seed, width]);
  const choose = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const [px, py] = [e.clientX - r.left, e.clientY - r.top];
    const far = (q: Place) => {
      const [x, y] = place(r.width, r.height, q);
      return Math.hypot(x - px, y - py);
    };
    // Rules can lie on the same spot: tapping again goes to the next of them.
    const near = [...all].sort((a, b) => far(a) - far(b));
    const close = near.filter((q) => far(q) < far(near[0]) + 4).map((q) => q.rule).sort((a, b) => a - b);
    if (far(near[0]) < 40) setRule(close[(close.indexOf(rule) + 1) % close.length]);
  };
  const says = p.variety < 0.05 ? 'Every random row soon becomes one colour, or all of it flips together.' : p.damage < 0.035 ? 'A changed cell stays a local matter: the rows settle into stripes that stand still, move along or blink.' : p.damage > 0.33 ? 'A changed cell alters a large part of the row, and the rows look like noise.' : 'It lies between the two crowds: a change spreads, but not everywhere at once.';
  return (
    <DemoFrame>
      <canvas ref={ref} role="img" aria-label="All 256 elementary rules placed by how much a change spreads and how varied their patterns are" className="block w-full cursor-pointer" style={{ height: 340, background: INK.background }} onPointerDown={choose} />
      <CellBoard width={width} height={rows} read={() => cells} colours={COLOURS} redraw={cells} label={`Rule ${rule}`} />
      <DemoControls>
        <LabeledSlider label="Rule" min={0} max={255} value={rule} onValueChange={setRule} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={one} onPressedChange={setOne}>Start from one cell</ToggleButton>
          {!one && <ActionButton onClick={() => setSeed(seed + 1)}>Another random row</ActionButton>}
        </div>
        <DemoCallout>
          <strong>Rule {rule}.</strong> {says} Changing one cell alters {share(p.damage)} of the row 200 steps later, on average. {kin.length > 1 ? `In a mirror, or with the colours exchanged, it is rule ${kin.filter((r) => r !== rule).join(' or ')}, marked in amber too.` : 'Mirroring it or exchanging the colours gives the same rule again.'}
        </DemoCallout>
        <DemoNote>Tap a dot, or use the slider. Measured on rings of 200 cells from four random rows. The dots form crowds, but there are no walls between them, and other measures would draw another map.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
