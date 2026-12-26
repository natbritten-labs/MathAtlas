'use client';

import React, { useMemo, useState } from 'react';
import { blockCodes, historyRing, type Row } from '@/lib/cellular-automata/elementary';
import { mulberry } from '@/lib/cellular-automata/random';
import { CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, GROUND, INK, LabeledSlider, OptionGroup, count, rgb } from '../shared/Kit';

const COLOURS = [GROUND, rgb(INK.live), rgb(INK.other)];
const PICKS: [number, number, number][] = [[94, 4, 90], [122, 2, 90], [148, 2, 184], [54, 4, 128], [161, 2, 165]];
/** Marks one row of cells. Thin rows get a little room above and below. */
const frameRow = (ctx: CanvasRenderingContext2D, y: number, cell: number, w: number) => {
  const pad = cell < 8 ? 2 : 0;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(1, y - pad + 0.5, w - 2, cell + 2 * pad - 1);
};
const DULL = new Set([0, 255]);
const bitsOf = (v: number, size: number) => Array.from({ length: size }, (_, i) => (v >> (size - 1 - i)) & 1);

export function RuleInsideRule() {
  const [host, setHost] = useState(94);
  const [size, setSize] = useState(4);
  const [want, setWant] = useState(90);
  const [row, setRow] = useState(6);
  const codes = useMemo(() => blockCodes(host, size).filter((c) => !DULL.has(c.guest)), [host, size]);
  const guests = [...new Set(codes.map((c) => c.guest))].sort((a, b) => a - b);
  const guest = guests.includes(want) ? want : guests[0];
  const code = codes.find((c) => c.guest === guest);
  const blocks = 33;
  const guestRows = 17;
  const width = blocks * size;
  const rows = (guestRows - 1) * size + 1;
  const seen = useMemo(() => {
    const random = mulberry(5);
    const g: Row = Uint8Array.from({ length: blocks }, (_, i) => (guest === 90 || guest === 165 ? (i === blocks >> 1 ? 1 : 0) : random() < 0.5 ? 1 : 0));
    const small = historyRing(guest ?? 0, g, guestRows - 1);
    const first: Row = code ? Uint8Array.from([...g].flatMap((v) => bitsOf(v ? code.one : code.zero, size))) : Uint8Array.from({ length: width }, () => (random() < 0.5 ? 1 : 0));
    const big = historyRing(host, first, rows - 1);
    // The blocks must spell out the guest's rows, one every `size` steps.
    const agree = !!code && small.every((r, j) => r.every((v, i) => bitsOf(v ? code.one : code.zero, size).every((b, k) => big[j * size][i * size + k] === b)));
    const flat = (list: Row[], w: number) => {
      const out = new Uint8Array(list.length * w);
      list.forEach((r, j) => out.set(r, j * w));
      return out;
    };
    return { small: flat(small, blocks), big: flat(big, width), agree };
  }, [host, size, guest, code, width, rows]);
  const line = Math.min(row, guestRows - 1);
  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2" style={{ background: INK.background }}>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">First picture: rule {host} at work, {code ? `started from blocks of ${size}` : 'started at random'}</p>
          <CellBoard width={width} height={rows} read={() => seen.big} colours={COLOURS} redraw={[host, size, guest, line].join()} label={`Rule ${host}`} overlay={code && ((ctx, cell, w) => frameRow(ctx, line * size * cell, cell, w))} />
        </div>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Second picture: {code ? `one square for each block, every ${size} steps` : 'no rule to show'}</p>
          {code ? (
            <CellBoard width={blocks} height={guestRows} read={() => seen.small.map((v) => 2 * v)} colours={COLOURS} redraw={[host, size, guest, line].join()} label={`Rule ${guest}, read from the blocks`} overlay={(ctx, cell, w) => frameRow(ctx, line * cell, cell, w)} />
          ) : (
            <div className="flex items-center justify-center rounded border border-dashed text-sm text-muted-foreground" style={{ aspectRatio: `${blocks} / ${guestRows}` }}>nothing found</div>
          )}
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Examples" value={`${host}/${size}/${guest}`} onValueChange={(v) => { const [h, s, g] = v.split('/').map(Number); setHost(h); setSize(s); setWant(g); }} options={PICKS.map(([h, s, g]) => ({ value: `${h}/${s}/${g}`, label: `${g} in ${h}` }))} />
        <LabeledSlider label="Host rule" min={0} max={255} value={host} onValueChange={setHost} />
        <OptionGroup aria-label="Block size" value={size} onValueChange={setSize} options={[2, 3, 4, 5].map((s) => ({ value: s, label: `Blocks of ${s}` }))} />
        {guests.length > 0 && (
          <label className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-xs text-muted-foreground">Rules found inside</span>
            <select value={guest} onChange={(e) => setWant(+e.target.value)} className="rounded-md border bg-background px-2 py-1 text-base sm:text-sm">
              {guests.map((g) => <option key={g} value={g}>rule {g}</option>)}
            </select>
          </label>
        )}
        {code && <LabeledSlider label="Row to compare, framed in both pictures" min={0} max={guestRows - 1} value={line} displayValue={count(line)} onValueChange={setRow} />}
        {code && (
          <p className="text-sm">
            0 is written <code className="font-mono text-amber-300">{bitsOf(code.zero, size).join('')}</code> and 1 is written <code className="font-mono text-amber-300">{bitsOf(code.one, size).join('')}</code>
          </p>
        )}
        <DemoCallout>
          {code
            ? `Rule ${host} does ${size} steps while rule ${guest} does one. Read the framed row of the first picture in blocks of ${size}, and you get the framed row of the second${seen.agree ? '. The page has checked this for every row here' : ''}.`
            : `The search tried every pair of blocks of ${size} cells and found no rule inside rule ${host}, apart from ones that turn everything to one colour.`}
        </DemoCallout>
        <DemoNote>The code has to work for all eight neighbourhoods of the guest, and the search checks every one. Ends joined.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
