'use client';

import React, { useMemo, useRef, useState } from 'react';
import { breakKey, keyStream, type Row } from '@/lib/cellular-automata/elementary';
import { mulberry } from '@/lib/cellular-automata/random';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, GROUND, INK, LabeledSlider, ToggleButton, count, rgb, useSimLoop, useTick } from '../shared/Kit';

const N = 48;
const COLOURS = [GROUND, rgb(INK.live)];
const OTHER = [GROUND, rgb(INK.other)];
/** A small drawing of our own to start with: a house under a sun. */
function house(): Uint8Array {
  const out = new Uint8Array(N * N);
  const on = (x: number, y: number) => { if (x >= 0 && y >= 0 && x < N && y < N) out[y * N + x] = 1; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (Math.hypot(x - 38, y - 9) < 5) on(x, y);
    if (y >= 14 && y < 26 && Math.abs(x - 19) <= y - 13) on(x, y);
    const wall = x >= 9 && x <= 29 && y >= 26 && y <= 41;
    const door = x >= 17 && x <= 21 && y >= 33;
    const pane = y >= 29 && y <= 32 && ((x >= 11 && x <= 14) || (x >= 24 && x <= 27));
    if (wall && !door && !pane) on(x, y);
    if (y === 42 || y === 43) on(x, y);
  }
  return out;
}
const keyFor = (width: number, seed: number): Row => {
  const r = mulberry(seed * 101 + width);
  return Uint8Array.from({ length: width }, () => (r() < 0.5 ? 1 : 0));
};

export function SecretPicture() {
  const [plain, setPlain] = useState(house);
  const [width, setWidth] = useState(26);
  const [seed, setSeed] = useState(1);
  const [open, setOpen] = useState(false);
  const key = useMemo(() => keyFor(width, seed), [width, seed]);
  const stream = useMemo(() => keyStream(key, N * N), [key]);
  const cipher = useMemo(() => plain.map((v, i) => v ^ stream[i]), [plain, stream]);
  /** The attacker is given the start of the first rows of the picture: enough bits to pin the key down. */
  const given = width + 24;
  const attack = useRef<{ run: ReturnType<typeof breakKey>; tried: number; found: Row | null; key: Row; over: boolean } | null>(null);
  if (attack.current && attack.current.key !== key) attack.current = null;
  const [, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const a = attack.current;
  const total = 2 ** Math.floor(width / 2);
  useSimLoop(
    () => {
      const until = performance.now() + 14;
      while (a && !a.over && performance.now() < until) {
        const n = a.run.next();
        if (n.done) {
          a.over = true;
          if (n.value) {
            a.found = n.value.ring;
            a.tried = n.value.tried;
          }
        } else a.tried = n.value;
      }
      redraw();
    },
    !!a && !a.over,
    box,
  );
  const guess = useMemo(() => {
    if (!a?.found) return null;
    const s = keyStream(a.found, N * N);
    return cipher.map((v, i) => v ^ s[i]);
  }, [a?.found, cipher]);
  const wrongKey = useMemo(() => {
    const k = key.slice();
    k[0] ^= 1;
    const s = keyStream(k, N * N);
    return cipher.map((v, i) => v ^ s[i]);
  }, [key, cipher]);
  const third = guess ?? (open ? plain : wrongKey);
  const letters = (r: Row) => [...r].join('');
  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-1 gap-3 p-3 min-[360px]:grid-cols-2 sm:grid-cols-3" style={{ background: INK.background }}>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">1. Your picture. Draw on it.</p>
          <CellBoard width={N} height={N} read={() => plain} colours={COLOURS} redraw={plain} label="The picture to hide" onPaint={(x, y, first) => setPlain((p) => { const c = p.slice(); c[y * N + x] = first ? (c[y * N + x] ? 0 : 1) : 1; return c; })} />
        </div>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">2. What is sent</p>
          <CellBoard width={N} height={N} read={() => cipher} colours={OTHER} redraw={cipher} label="The picture after encryption" />
        </div>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">3. {guess ? 'What the attacker reads' : open ? 'Opened with the right key' : 'Opened with one key bit wrong'}</p>
          <CellBoard width={N} height={N} read={() => third} colours={COLOURS} redraw={third} label="The picture after decryption" />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Cells in the secret ring" min={12} max={36} value={width} onValueChange={setWidth} />
        <p className="break-all font-mono text-xs text-muted-foreground">key {letters(key)}</p>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={open} onPressedChange={setOpen} disabled={!!guess}>Use the right key</ToggleButton>
          <ActionButton onClick={() => setSeed(seed + 1)}>New key</ActionButton>
          <ActionButton primary disabled={!!a && !a.over} onClick={() => { attack.current = { run: breakKey(stream.slice(0, given), width), tried: 0, found: null, key, over: false }; redraw(); }}>Attack</ActionButton>
        </div>
        <DemoCallout>
          {!a
            ? `The key is the first row of a ring of ${width} cells. Rule 30 runs, one cell of the ring gives a bit at every step, and the bit flips a pixel or leaves it. Press “Attack” to see how safe that is.`
            : !a.over
              ? `The attacker has tried ${count(a.tried)} of ${count(total)} halves of the key.`
              : a.found
                ? `Broken after ${count(a.tried)} tries. Knowing ${given} pixels of the picture was enough. Trying every key could take ${count(2 ** width)} tries, but half of the ring decides the rest, so there are only ${count(total)}.`
                : 'The attack found no key.'}
        </DemoCallout>
        <DemoNote>Never protect anything real this way. The attacker is assumed to know the first {given} pixels, as when every message starts with the same heading.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
