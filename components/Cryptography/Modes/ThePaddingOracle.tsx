'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { printable, utf8 } from '@/lib/crypto/bytes';
import { cbcEncrypt, createPaddingOracle, createPaddingOracleAttack, ORACLE_SECRETS, type PaddingOracleAttack } from '@/lib/crypto/modes';
import { freshSeed, randomBytes, randomInt, seededRng } from '@/lib/crypto/random';
import { INK, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { GuessGrid, REPLY_ERROR, REPLY_OK, type GuessMark } from './GuessGrid';
import { cipherRgb, hex2 } from './shared';

/**
 * Vaudenay's padding-oracle attack on CBC, animated. The server holds a key and answers each request
 * (IV, ciphertext) with one bit: was the padding valid? Eve takes each ciphertext block C_b in turn,
 * sends a forged block C′ in front of it, and cycles C′[j] through 0 … 255 until the server says yes.
 * Then I[j] = g ⊕ pad and the plaintext byte is P[j] = g ⊕ pad ⊕ C_(b−1)[j].
 */

const SPEEDS = [
  { value: 4, label: 'Slow' },
  { value: 30, label: 'Medium' },
  { value: 250, label: 'Fast' },
  { value: 4000, label: 'Fast-forward' },
];
const HISTORY = 48;

interface Recovered {
  block: number;
  position: number;
  guess: number;
  pad: number;
  previous: number;
  value: number;
  queries: number;
}

interface Run {
  secret: Uint8Array;
  iv: Uint8Array;
  ct: Uint8Array;
  attack: PaddingOracleAttack;
  /** What happened to each guess for the current byte. */
  marks: GuessMark[];
  /** Clear `marks` before the next query (a byte was just found; its grid stays on screen until then). */
  clearMarks: boolean;
  replies: boolean[];
  lastReply: boolean | null;
  last: Recovered | null;
  carry: number;
}

function makeRun(seed: number): Run {
  const rng = seededRng(seed);
  const secret = utf8(ORACLE_SECRETS[randomInt(rng, ORACLE_SECRETS.length)]);
  const key = randomBytes(rng, 16);
  const iv = randomBytes(rng, 16);
  const ct = cbcEncrypt(secret, key, iv)!;
  return {
    secret,
    iv,
    ct,
    attack: createPaddingOracleAttack(iv, ct, createPaddingOracle(key)),
    marks: new Array<GuessMark>(256).fill('untried'),
    clearMarks: false,
    replies: [],
    lastReply: null,
    last: null,
    carry: 0,
  };
}

/** One oracle query, with the bookkeeping the pictures need. */
function queryOnce(run: Run) {
  const a = run.attack;
  if (a.phase !== 'running') return;
  if (run.clearMarks) {
    run.marks = new Array<GuessMark>(256).fill('untried');
    run.clearMarks = false;
  }
  const before = { block: a.block, position: a.position, previous: a.previous[a.position], pad: a.pad, queries: a.queries };
  const e = a.step();
  let reply: boolean | null = null;
  if (e.kind === 'reject') {
    run.marks[e.guess] = 'rejected';
    reply = false;
  } else if (e.kind === 'accept') {
    run.marks[e.guess] = 'checking';
    reply = true;
  } else if (e.kind === 'false-positive') {
    run.marks[e.guess] = 'false';
    reply = false;
  } else if (e.kind === 'recovered') {
    run.marks[e.guess] = 'accepted';
    reply = true;
    const spent = a.queriesPerByte[a.queriesPerByte.length - 1] ?? a.queries - before.queries;
    run.last = { block: e.block, position: e.position, guess: e.guess, pad: before.pad, previous: before.previous, value: e.value, queries: spent };
    run.clearMarks = true;
  }
  if (reply !== null) {
    run.lastReply = reply;
    run.replies.push(reply);
    if (run.replies.length > HISTORY) run.replies.shift();
  }
}

function sub(n: number) {
  return String(n)
    .split('')
    .map((d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)])
    .join('');
}

export function ThePaddingOracle() {
  const [run, setRun] = useState(() => makeRun(1));
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(30);
  const [, setTick] = useState(0);
  const a = run.attack;
  const done = a.phase !== 'running';
  const redraw = () => setTick((t) => (t + 1) % 1_000_000);

  useAnimationLoop((dt) => {
    const budget = speed * dt + run.carry;
    const n = Math.min(4000, Math.floor(budget));
    run.carry = budget - n;
    for (let i = 0; i < n && run.attack.phase === 'running'; i++) queryOnce(run);
    if (run.attack.phase !== 'running') setRunning(false);
    redraw();
  }, running && !done);

  const reset = (seed: number) => {
    setRun(makeRun(seed));
    setRunning(false);
  };

  const stepByte = () => {
    const start = a.queriesPerByte.length;
    let guard = 0;
    while (a.phase === 'running' && a.queriesPerByte.length === start && guard++ < 1024) queryOnce(run);
    redraw();
  };

  const finish = () => {
    let guard = 0;
    while (a.phase === 'running' && guard++ < 100_000) queryOnce(run);
    setRunning(false);
    redraw();
  };

  const blocks = a.blocks;
  const total = run.ct.length;
  const knownCount = a.known.filter(Boolean).length;
  const avg = a.queriesPerByte.length ? a.queries / a.queriesPerByte.length : null;
  const plain = a.plaintext();
  const matches = plain !== null && plain.length === run.secret.length && plain.every((b, i) => b === run.secret[i]);

  const mainRef = useCanvas(
    (ctx, width) => {
      const cell = Math.max(16, Math.min(30, Math.floor((width - 16) / 16)));
      const x0 = Math.round((width - 16 * cell) / 2);
      const font = `${cell >= 24 ? 12 : 10}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      const cur = done ? blocks : a.block;
      const pos = done ? -1 : a.position;

      // Overview: every block Eve has, IV first.
      const gap = 6;
      const boxW = (width - 16 - gap * blocks) / (blocks + 1);
      const mini = boxW / 16;
      for (let b = 0; b <= blocks; b++) {
        const bx = 8 + b * (boxW + gap);
        const by = 22;
        for (let k = 0; k < 16; k++) {
          const v = b === 0 ? run.iv[k] : run.ct[(b - 1) * 16 + k];
          const [r, g, bl] = cipherRgb(v);
          ctx.fillStyle = `rgb(${r}, ${g}, ${bl})`;
          ctx.fillRect(bx + k * mini, by, Math.max(1, mini - 0.5), 12);
        }
        const isTarget = !done && b === cur;
        const isPrev = !done && b === cur - 1;
        if (isTarget || isPrev) {
          ctx.strokeStyle = isTarget ? INK.cipher : INK.measured;
          ctx.lineWidth = 2;
          ctx.strokeRect(bx - 1.5, by - 1.5, boxW + 3, 15);
        }
        label(ctx, b === 0 ? 'IV' : `C${sub(b)}`, bx + boxW / 2, 11, isTarget ? INK.cipher : isPrev ? INK.measured : INK.dim, 'center');
      }

      const rowAt = (i: number) => 58 + i * (cell + 22);
      const drawRow = (
        i: number,
        title: string,
        titleColour: string,
        cellFor: (k: number) => { text: string; fill: string; colour: string; outline?: string; under?: string },
      ) => {
        const y = rowAt(i);
        label(ctx, title, x0, y - 8, titleColour);
        for (let k = 0; k < 16; k++) {
          const c = cellFor(k);
          const cx = x0 + k * cell;
          ctx.fillStyle = c.fill;
          ctx.fillRect(cx + 1, y + 1, cell - 2, cell - 2);
          if (c.outline) {
            ctx.strokeStyle = c.outline;
            ctx.lineWidth = 2;
            ctx.strokeRect(cx + 1.5, y + 1.5, cell - 3, cell - 3);
          }
          ctx.font = font;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = c.colour;
          ctx.fillText(c.text, cx + cell / 2, y + cell / 2 + (c.under ? -4 : 1));
          if (c.under) {
            ctx.font = '9px ui-monospace, SFMono-Regular, Menlo, monospace';
            ctx.fillText(c.under, cx + cell / 2, y + cell - 6);
          }
        }
      };

      const blockIndex = done ? blocks : a.block;
      const prevName = blockIndex - 1 === 0 ? 'IV' : `C${sub(blockIndex - 1)}`;
      const targetName = `C${sub(blockIndex)}`;

      if (done) {
        if (a.phase !== 'done') {
          label(ctx, 'attack stopped: no guess was accepted', width / 2, rowAt(0) + cell / 2, INK.muted, 'center');
          return;
        }
        for (let b = 1; b <= blocks; b++) {
          drawRow(b - 1, `P${sub(b)}: block ${b} of the plaintext, recovered`, INK.attack, (k) => {
            const v = a.recovered[(b - 1) * 16 + k];
            return { text: hex2(v), fill: 'rgba(248, 113, 113, 0.22)', colour: INK.attack, under: printable(v) };
          });
        }
      } else {
        drawRow(0, `C′: Eve’s forged block, sent in place of ${prevName}`, INK.attack, (k) => {
          const v = a.crafted[k];
          if (k === pos) return { text: hex2(a.verifying ? v : Math.min(255, a.guess)), fill: 'rgba(250, 204, 21, 0.18)', colour: INK.changed, outline: INK.changed };
          if (k > pos) return { text: hex2(v), fill: 'rgba(248, 113, 113, 0.16)', colour: INK.attack };
          return { text: hex2(v), fill: INK.panel, colour: INK.dim };
        });
        drawRow(1, `${targetName}: the block under attack, sent unchanged`, INK.cipher, (k) => ({
          text: hex2(a.target[k]),
          fill: 'rgba(251, 113, 133, 0.14)',
          colour: INK.cipher,
        }));
        drawRow(2, `padding Eve aims for: ${a.pad} byte${a.pad === 1 ? '' : 's'} of ${hex2(a.pad)}`, INK.measured, (k) =>
          k >= pos ? { text: hex2(a.pad), fill: INK.panel, colour: k === pos ? INK.changed : INK.measured } : { text: '', fill: INK.background, colour: INK.dim },
        );
        drawRow(3, `I = D(${targetName}): learned by Eve one byte at a time`, INK.attack, (k) =>
          a.intermediateKnown[k] ? { text: hex2(a.intermediate[k]), fill: 'rgba(248, 113, 113, 0.16)', colour: INK.attack } : { text: '??', fill: INK.panel, colour: INK.dim },
        );
        drawRow(4, `${prevName}: the real previous block`, INK.measured, (k) => ({ text: hex2(a.previous[k]), fill: INK.panel, colour: INK.measured }));
        const base = (blockIndex - 1) * 16;
        drawRow(5, `P = I ⊕ ${prevName}: the recovered plaintext`, INK.attack, (k) =>
          a.known[base + k]
            ? { text: hex2(a.recovered[base + k]), fill: 'rgba(248, 113, 113, 0.22)', colour: INK.attack, under: printable(a.recovered[base + k]) }
            : { text: '··', fill: INK.panel, colour: INK.dim },
        );
      }
    },
    [run, a.queries, done, blocks],
  );

  const last = run.last;
  const prevLabel = (b: number) => (b - 1 === 0 ? <>IV</> : <>C<sub>{b - 1}</sub></>);
  const fmt = (n: number) => n.toLocaleString('en-US');

  return (
    <DemoFrame>
      <div className="grid gap-px bg-border md:grid-cols-[3fr_2fr]">
        <canvas
          ref={mainRef}
          className="h-[390px] w-full bg-background"
          role="img"
          aria-label="The attack on one block: Eve's forged block with the byte being guessed highlighted, the block under attack, the padding she is aiming for, the intermediate bytes she has learned, the real previous block, and the plaintext recovered so far."
        />
        <GuessGrid
          marks={run.marks}
          current={done ? null : a.verifying ? null : Math.min(255, a.guess)}
          replies={run.replies}
          lastReply={run.lastReply}
          verifying={a.verifying}
          position={done ? null : a.position}
          queries={a.queries}
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running && !done}
          onToggle={() => {
            if (done) {
              setRun(makeRun(freshSeed()));
              setRunning(true);
            } else setRunning((r) => !r);
          }}
          onStep={() => {
            queryOnce(run);
            redraw();
          }}
          onReset={() => reset(1)}
        >
          <ActionButton onClick={stepByte} disabled={done || running}>
            Step one byte
          </ActionButton>
          <ActionButton onClick={finish} disabled={done}>
            Finish now
          </ActionButton>
          <ActionButton onClick={() => reset(freshSeed())}>New secret</ActionButton>
        </SimButtons>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Speed</span>
          <OptionGroup<number> aria-label="Queries per second" options={SPEEDS} value={speed} onValueChange={setSpeed} />
          <span className="text-xs text-muted-foreground">{fmt(speed)} queries a second</span>
        </div>

        <div>
          <div className="mb-1 text-xs text-muted-foreground">Recovered so far ({blocks} blocks; padding bytes shown in hex)</div>
          <div className="flex flex-wrap gap-y-1 font-mono text-sm">
            {Array.from({ length: total }, (_, i) => {
              const isKnown = a.known[i];
              const v = a.recovered[i];
              const padLen = run.ct.length - run.secret.length;
              const isPad = i >= total - padLen;
              return (
                <span
                  key={i}
                  className={`inline-block w-[1.15rem] text-center ${i % 16 === 15 ? 'mr-2' : ''}`}
                  style={{ color: isKnown ? (isPad ? INK.dim : INK.attack) : INK.dim }}
                >
                  {!isKnown ? '·' : isPad ? <span className="text-[9px]">{hex2(v)}</span> : v === 0x20 ? ' ' : printable(v)}
                </span>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(a.queries)} label="queries to the server" tone="rose" />
          <DemoStat value={`${knownCount} of ${total}`} label="bytes recovered (with padding)" tone="rose" />
          <DemoStat value={avg !== null ? avg.toFixed(1) : '—'} label="average queries per byte (128 expected)" />
          <DemoStat value={done ? '—' : `C_${a.block}, byte ${a.position}`} label="block and byte under attack" />
        </div>

        <DemoCallout tone={a.phase === 'done' ? (matches ? 'emerald' : 'rose') : undefined}>
          {a.phase === 'done' && plain !== null ? (
            <>
              Recovered: “{Array.from(plain, printable).join('')}”, from {fmt(a.queries)} yes-or-no answers and no key. The secret the
              server held: “{Array.from(run.secret, printable).join('')}”: {matches ? 'the same, byte for byte.' : 'they differ.'}
            </>
          ) : a.phase === 'failed' ? (
            <>No guess was accepted for this byte, which a consistent server never does; the attack stops here.</>
          ) : last ? (
            <>
              Byte {last.position} of block {last.block}: the server accepted g = {hex2(last.guess)} with padding {hex2(last.pad)}, so I[
              {last.position}] = g ⊕ pad = {hex2(last.guess)} ⊕ {hex2(last.pad)} = {hex2(last.guess ^ last.pad)}, and P[{last.position}] = I[
              {last.position}] ⊕ {prevLabel(last.block)}[{last.position}] = {hex2(last.guess ^ last.pad)} ⊕ {hex2(last.previous)} ={' '}
              {hex2(last.value)} (“{printable(last.value)}”). It took {last.queries} {last.queries === 1 ? 'query' : 'queries'}.
              {a.verifying && ' Now checking an accepted guess for the last byte.'}
            </>
          ) : a.verifying ? (
            <>
              The server accepted a guess for the last byte. It might have made the padding 01, or by chance 02 02: Eve changes byte 14 of
              C′ and asks again. Real 01 padding does not depend on byte 14.
            </>
          ) : (
            <>
              Eve wants the last byte of block 1 to decrypt to 01, valid padding. She tries every value g in byte 15 of C′; when the server
              says yes, I[15] ⊕ g = 01. Press Play or Step.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.changed}>the guess g being tried</Key>
          <Key colour={INK.attack}>forged or recovered by Eve</Key>
          <Key colour={INK.cipher}>ciphertext</Key>
          <Key colour={REPLY_OK}>padding OK</Key>
          <Key colour={REPLY_ERROR}>padding error</Key>
          <Key colour="#fb923c">a yes that failed its check (02 02)</Key>
        </Legend>
        <DemoNote>
          The server decrypts with AES-128 in CBC mode and answers only &ldquo;padding OK&rdquo; or &ldquo;padding error&rdquo;. Bytes are
          numbered 0 to 15 within a block. For byte j, Eve sets the bytes after j so they decrypt to pad = 16 − j and tries g = 0, 1, …,
          255 in byte j; a yes means I[j] = g ⊕ pad, and P[j] = g ⊕ pad ⊕ (byte j of the real previous block). Eve never touches the
          key: a byte costs 128 queries on average and at most 256, plus a check for each yes on the last byte of a block.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
