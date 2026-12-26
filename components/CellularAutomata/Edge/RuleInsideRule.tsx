'use client';

import React, { useMemo, useState } from 'react';
import { blockCodes, historyRing, type Row } from '@/lib/cellular-automata/elementary';
import { mulberry } from '@/lib/cellular-automata/random';
import { CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, GROUND, INK, LabeledSlider, OptionGroup, ToggleButton, rgb } from '../shared/Kit';

const COLOURS = [GROUND, rgb(INK.live), rgb(INK.other)];
const PICKS: [number, number, number][] = [[94, 4, 90], [122, 2, 90], [148, 2, 184], [54, 4, 128], [161, 2, 165]];
const DULL = new Set([0, 255]);
const bitsOf = (v: number, size: number) => Array.from({ length: size }, (_, i) => (v >> (size - 1 - i)) & 1);

export function RuleInsideRule() {
  const [host, setHost] = useState(94);
  const [size, setSize] = useState(4);
  const [want, setWant] = useState(90);
  const [reduce, setReduce] = useState(false);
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
  const shown = useMemo(() => {
    if (!reduce || !code) return seen.big;
    return seen.big.map((_, i) => {
      const [x, y] = [i % width, Math.floor(i / width)];
      return seen.small[Math.min(guestRows - 1, Math.floor(y / size)) * blocks + Math.floor(x / size)] ? 2 : 0;
    });
  }, [reduce, code, seen, width, size]);
  return (
    <DemoFrame>
      <CellBoard width={width} height={rows} read={() => shown} colours={COLOURS} redraw={shown} label={reduce ? `Rule ${guest} read from the blocks` : `Rule ${host}`} />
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
        <ToggleButton pressed={reduce} onPressedChange={setReduce} disabled={!code}>Show one square per block</ToggleButton>
        {code && (
          <p className="text-sm">
            0 is written <code className="font-mono text-amber-300">{bitsOf(code.zero, size).join('')}</code> and 1 is written <code className="font-mono text-amber-300">{bitsOf(code.one, size).join('')}</code>
          </p>
        )}
        <DemoCallout>
          {code
            ? reduce
              ? `Each square now stands for ${size} cells of rule ${host} and ${size} of its steps. What you see is rule ${guest}${seen.agree ? ', and every block agrees with it' : ''}.`
              : `This is rule ${host}, started from a row written in blocks of ${size}. Squint, or press the button below the controls, and rule ${guest} appears.`
            : `The search tried every pair of blocks of ${size} cells and found no rule inside rule ${host}, apart from ones that turn everything to one colour.`}
        </DemoCallout>
        <DemoNote>The code has to work for all eight neighbourhoods of the guest, and the search checks every one. Ends joined.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
