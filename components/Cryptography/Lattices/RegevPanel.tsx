'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { REGEV_DEMO, regevDecrypt, regevEncrypt, regevFailureProbability, regevKeygen, regevNoise, type RegevCiphertext } from '@/lib/crypto/lattices';
import { fromUtf8, utf8 } from '@/lib/crypto/bytes';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { INK, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Dark, SMALL, drawCells, shade } from './shared';

/**
 * Tab (b): Regev's encryption of single bits. The public key is a matrix A with b = As + e (a heat map);
 * each bit is encrypted by adding up a random subset of the rows and adding ⌊q/2⌋ for a 1. Decryption
 * puts v − ⟨u, s⟩ on a circle of circumference q: near the top means 0, near the bottom means 1. The
 * error slider shows the dots spreading until they cross the line at ±q/4.
 */

const { n: N, m: M, q: Q } = REGEV_DEMO;
const HALF = Math.floor(Q / 2);
const ETAS = [0, 1, 2, 4, 8, 16, 32, 64, 100, 150, 200, 300, 400];
const MAX_CHARS = 16;
const TEST_BITS = 2000;

/** The bits of some bytes, most significant first. */
function toBits(bytes: Uint8Array): (0 | 1)[] {
  const out: (0 | 1)[] = [];
  for (const byte of bytes) for (let i = 7; i >= 0; i--) out.push(((byte >> i) & 1) as 0 | 1);
  return out;
}

function fromBits(bits: readonly number[]): Uint8Array {
  const out = new Uint8Array(Math.floor(bits.length / 8));
  for (let i = 0; i < out.length; i++) for (let j = 0; j < 8; j++) out[i] = (out[i] << 1) | bits[8 * i + j];
  return out;
}

function formatProbability(p: number): string {
  if (!Number.isFinite(p)) return '—';
  if (p === 0) return '0';
  if (p < 1e-4) {
    const e = Math.floor(Math.log10(p));
    const mant = p / 10 ** e;
    return `${mant.toFixed(1)} × 10^${e < 0 ? `−${-e}` : e}`;
  }
  return `${(p * 100).toFixed(p < 0.01 ? 3 : 1)}%`;
}

export function RegevPanel() {
  const [text, setText] = useState('LWE');
  const [etaIndex, setEtaIndex] = useState(2);
  const [keySeed, setKeySeed] = useState(5);
  const [encSeed, setEncSeed] = useState(6);
  const [selected, setSelected] = useState(0);
  const eta = ETAS[etaIndex];
  const deferredText = useDeferredValue(text);
  const deferredEta = useDeferredValue(eta);

  const key = useMemo(() => regevKeygen(seededRng(keySeed), { ...REGEV_DEMO, eta: deferredEta }), [keySeed, deferredEta]);
  const bits = useMemo(() => toBits(utf8(deferredText)), [deferredText]);
  const run = useMemo(() => {
    const rng = seededRng(encSeed);
    const cts: RegevCiphertext[] = bits.map((bit) => regevEncrypt(key, bit, rng));
    const outs = cts.map((ct) => regevDecrypt(key, ct));
    return { cts, outs };
  }, [bits, key, encSeed]);
  const failure = useMemo(() => regevFailureProbability({ ...REGEV_DEMO, eta: deferredEta }), [deferredEta]);
  const measured = useMemo(() => {
    const rng = seededRng(encSeed + 1);
    let wrong = 0;
    for (let i = 0; i < TEST_BITS; i++) {
      const bit = (i % 2) as 0 | 1;
      if (regevDecrypt(key, regevEncrypt(key, bit, rng)).bit !== bit) wrong++;
    }
    return wrong;
  }, [key, encSeed]);

  const sel = bits.length ? Math.min(selected, bits.length - 1) : -1;
  const selCt = sel >= 0 ? run.cts[sel] : null;
  const selOut = sel >= 0 ? run.outs[sel] : null;
  const decodedBits = run.outs.map((o) => o.bit);
  const wrongBits = decodedBits.filter((b, i) => b !== bits[i]).length;
  const decoded = fromUtf8(fromBits(decodedBits));
  const sigma = Math.sqrt(M * deferredEta) / 2;

  const keyRef = useCanvas(
    (ctx, w, h) => {
      const top = 18;
      const left = 18;
      const gridW = w - left - 6;
      const gridH = h - top - 4;
      const cols = N + 2;
      const used = new Set(selCt?.rows ?? []);
      drawCells(ctx, M, cols, left, top, gridW, gridH, (i, j) => {
        if (j === N) return 'rgba(0,0,0,0)';
        const v = j < N ? key.A[i][j] : key.b[i];
        const base = shade(INK.public, 0.15 + 0.85 * (v / (Q - 1)));
        return base;
      });
      const cw = gridW / cols;
      const ch = gridH / M;
      // Mark the rows added up for the selected bit.
      ctx.fillStyle = INK.secret;
      for (const i of used) ctx.fillRect(left - 8, top + i * ch + ch * 0.15, 5, Math.max(1, ch * 0.7));
      label(ctx, `A: ${M} rows × ${N} columns`, left, 8, INK.public, 'left', SMALL);
      label(ctx, 'b', left + (N + 1.5) * cw, 8, INK.public, 'center', SMALL);
    },
    [key, selCt],
  );

  const circleRef = useCanvas(
    (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2 + 4;
      const r = Math.max(30, Math.min(w, h) / 2 - 30);
      ctx.save();
      // Halves of the circle: the top half decodes to 0, the bottom to 1.
      ctx.fillStyle = 'rgba(56, 189, 248, 0.07)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, Math.PI, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.06)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, 2 * Math.PI);
      ctx.stroke();
      // The decision line through ±q/4.
      ctx.strokeStyle = INK.measured;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(cx - r - 10, cy);
      ctx.lineTo(cx + r + 10, cy);
      ctx.stroke();
      ctx.restore();
      label(ctx, '0', cx, cy - r - 12, INK.text, 'center', SMALL);
      label(ctx, `${HALF} ≈ q/2`, cx, cy + r + 12, INK.text, 'center', SMALL);
      label(ctx, 'q/4', cx + r + 12, cy - 9, INK.measured, 'right', SMALL);
      label(ctx, '−q/4', cx - r - 12, cy - 9, INK.measured, 'left', SMALL);
      label(ctx, 'reads as 0', cx, cy - r * 0.45, 'rgba(56, 189, 248, 0.7)', 'center', SMALL);
      label(ctx, 'reads as 1', cx, cy + r * 0.45, INK.dim, 'center', SMALL);
      const pos = (value: number, jitter: number): [number, number] => {
        const angle = (2 * Math.PI * value) / Q;
        const rr = r + jitter;
        return [cx + rr * Math.sin(angle), cy - rr * Math.cos(angle)];
      };
      run.outs.forEach((o, i) => {
        const ok = o.bit === bits[i];
        const jitter = ((i * 37) % 9) - 4;
        const [x, y] = pos(o.value, jitter);
        ctx.fillStyle = ok ? INK.plain : INK.attack;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(x, y, ok ? 2.6 : 3.4, 0, 2 * Math.PI);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      if (selOut) {
        const [x, y] = pos(selOut.value, 0);
        ctx.strokeStyle = INK.changed;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, 2 * Math.PI);
        ctx.stroke();
      }
      if (bits.length === 0) label(ctx, 'type a message to encrypt', cx, cy + 22, INK.dim, 'center', SMALL);
    },
    [run, bits, selOut],
  );

  return (
    <>
      <Dark>
        <div className="grid gap-3 sm:grid-cols-2">
          <canvas ref={keyRef} className="h-[300px] w-full rounded-md" aria-label="The public key: the matrix A and the column b as a heat map" />
          <canvas ref={circleRef} className="h-[300px] w-full rounded-md" aria-label="Each decrypted value placed on a circle of circumference q" />
        </div>
        <Legend>
          <Key colour={INK.public}>public key (A, b): brighter means larger mod {Q}</Key>
          <Key colour={INK.secret}>rows added up for the ringed bit</Key>
          <Key colour={INK.plain}>bits that decrypt correctly</Key>
          <Key colour={INK.attack}>bits that decrypt wrongly</Key>
        </Legend>
        {selCt && selOut && (
          <div className="space-y-1 rounded-lg border border-slate-700 p-3 font-mono text-xs leading-relaxed text-slate-300">
            <div>
              bit {sel + 1} is <span style={{ color: INK.plain }}>{bits[sel]}</span>: add up {selCt.rows.length} rows of the public key
              {bits[sel] ? `, then add ${HALF} to the last entry` : ''}.
            </div>
            <div className="break-all">
              ciphertext: u = (<span style={{ color: INK.cipher }}>{selCt.u.join(', ')}</span>), v = <span style={{ color: INK.cipher }}>{selCt.v}</span>
            </div>
            <div>
              decrypt: v − ⟨u, s⟩ ≡ <span style={{ color: INK.changed }}>{selOut.value < 0 ? `−${-selOut.value}` : selOut.value}</span>, which is{' '}
              {selOut.bit ? 'nearer q/2: read 1' : 'nearer 0: read 0'}. The error in it was {regevNoise(key, selCt) < 0 ? `−${-regevNoise(key, selCt)}` : regevNoise(key, selCt)}.
            </div>
          </div>
        )}
        <div className="text-sm text-slate-200">
          Decrypted: <span className="break-all font-mono" style={{ color: wrongBits ? INK.attack : INK.plain }}>{bits.length ? decoded : '—'}</span>
        </div>
      </Dark>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs text-muted-foreground">
            Message (up to {MAX_CHARS} characters, sent as UTF-8 bytes)
            <input
              value={text}
              onChange={(e) => setText(Array.from(e.target.value).slice(0, MAX_CHARS).join(''))}
              className="mt-1 w-full rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground"
              aria-label="Message to encrypt"
            />
          </label>
          <LabeledSlider
            label="Error size η (each error is a sum of η coin flips minus η more)"
            aria-label="Error size eta"
            value={etaIndex}
            displayValue={`η = ${eta}`}
            min={0}
            max={ETAS.length - 1}
            onValueChange={setEtaIndex}
          />
          <LabeledSlider
            label="Look at bit"
            value={Math.max(0, sel)}
            displayValue={bits.length ? `${sel + 1} of ${bits.length}` : '—'}
            min={0}
            max={Math.max(0, bits.length - 1)}
            onValueChange={setSelected}
            disabled={bits.length === 0}
          />
          <div className="flex flex-wrap items-end gap-2">
            <ActionButton onClick={() => setKeySeed(freshSeed())}>New key</ActionButton>
            <ActionButton onClick={() => setEncSeed(freshSeed())}>Encrypt again</ActionButton>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${bits.length}`} label="bits encrypted, one ciphertext each" />
          <DemoStat value={`${wrongBits}`} label="bits that decrypted wrongly" tone="rose" alarming={wrongBits > 0} />
          <DemoStat value={formatProbability(failure)} label="chance a bit fails (exact, over all keys)" tone="teal" />
          <DemoStat value={`${measured} of ${TEST_BITS}`} label="failures in a test run with this key" tone="teal" alarming={measured > 0} />
        </div>
        <DemoCallout>
          {eta === 0
            ? 'With no error at all, every dot sits exactly at 0 or q/2, but then A and b are exact equations and elimination finds s at once (the first tab).'
            : failure < 1e-9
              ? `The error in each ciphertext has a spread of about ${sigma.toFixed(1)}, far inside the ±${(Q / 4).toFixed(0)} margin, so the dots stay in two tight clusters and every bit comes back.`
              : `The error spread is now about ${sigma.toFixed(1)} against a margin of ±${(Q / 4).toFixed(0)}: dots leak across the line and those bits flip. Real schemes choose the error small enough that this almost never happens.`}
        </DemoCallout>
        <DemoNote>
          Here n = {N} unknowns, m = {M} equations and q = {Q}, sizes Eve could break in a moment; the error comes from the centred binomial distribution used in
          Kyber. A ciphertext adds up the errors of the rows it uses, so its error is larger than any one row’s. Keys come from a seeded generator here; real keys
          come from a secure one.
        </DemoNote>
      </DemoControls>
    </>
  );
}
