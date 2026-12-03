'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { KYBER_Q, ML_KEM, centred, decryptionNoise, kemDecaps, kemEncaps, kemKeyGen, type Poly } from '@/lib/crypto/lattices';
import { bytesEqual, toHex } from '@/lib/crypto/bytes';
import { freshSeed, randomBytes, seededRng } from '@/lib/crypto/random';
import { ALICE, BOB, INK, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Dark, SMALL, shade, signedShade } from './shared';

/**
 * Tab (c): a toy ML-KEM with the real parameters (n = 256, q = 3329, k = 2, 3 or 4) and the same
 * structure as FIPS 203, without its exact encoding (SHA-256 stands in for SHA-3 and SHAKE). Alice makes
 * a key pair, Bob encapsulates a random 32-byte secret, Alice decapsulates; the histogram shows the
 * 256 decryption errors against the ±q/4 line. A noise slider pushes η past the standard to show
 * decryption failing, which the re-encryption check turns into keys that do not match.
 */

const NOISE_LEVELS = [0, 4, 6, 8, 10, 12, 14, 16, 20];
const QUARTER = KYBER_Q / 4;

function Strips({ rows, height }: { rows: { name: string; colour: string; polys: Poly[]; signed?: number }[]; height: number }) {
  const ref = useCanvas(
    (ctx, w) => {
      const left = 34;
      const right = 6;
      const total = rows.reduce((a, r) => a + r.polys.length, 0);
      const gap = 3;
      const groupGap = 10;
      const usable = height - 4 - groupGap * (rows.length - 1);
      const sh = Math.max(4, Math.min(14, (usable - gap * total) / Math.max(1, total)));
      let y = 2;
      for (const row of rows) {
        const startY = y;
        for (const p of row.polys) {
          const cw = (w - left - right) / p.length;
          for (let i = 0; i < p.length; i++) {
            ctx.fillStyle = row.signed ? signedShade(centred(p[i], KYBER_Q), row.signed, row.colour, INK.secret) : shade(row.colour, 0.12 + 0.88 * (p[i] / (KYBER_Q - 1)));
            ctx.fillRect(left + i * cw, y, Math.max(0.6, cw), sh);
          }
          y += sh + gap;
        }
        label(ctx, row.name, 4, (startY + y - gap) / 2, row.colour, 'left', SMALL);
        y += groupGap - gap;
      }
    },
    [rows, height],
  );
  return <canvas ref={ref} className="w-full rounded-md" style={{ height }} aria-label="Polynomial coefficients as heat strips" />;
}

function SizeRow({ name, ours, official }: { name: string; ours: number; official: number }) {
  return (
    <tr>
      <td className="pr-3 text-slate-400">{name}</td>
      <td className="pr-3 text-right">{ours.toLocaleString('en-GB')}</td>
      <td className="text-right" style={{ color: ours === official ? INK.public : INK.attack }}>
        {official.toLocaleString('en-GB')}
      </td>
    </tr>
  );
}

export function MlKemPanel() {
  const [setIndex, setSetIndex] = useState(1);
  const [noiseIndex, setNoiseIndex] = useState(0);
  const [keySeed, setKeySeed] = useState(17);
  const [msgSeed, setMsgSeed] = useState(18);
  const p = ML_KEM[setIndex];
  const deferredNoise = useDeferredValue(noiseIndex);
  const eta = NOISE_LEVELS[deferredNoise];
  const noise = eta ? { eta1: eta, eta2: eta } : undefined;

  const result = useMemo(() => {
    const krng = seededRng(keySeed);
    const keys = kemKeyGen(randomBytes(krng, 32), randomBytes(krng, 32), p, noise);
    const m = randomBytes(seededRng(msgSeed), 32);
    const enc = kemEncaps(keys.ek, m, p, noise);
    const dec = kemDecaps(keys.dk, enc.c, p, noise);
    const errors = decryptionNoise(dec.w, m);
    return { keys, m, enc, dec, errors };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keySeed, msgSeed, setIndex, eta]);

  const { keys, m, enc, dec, errors } = result;
  const agree = bytesEqual(enc.K, dec.K);
  const maxError = Math.max(...errors.map(Math.abs));
  const crossing = errors.filter((x) => Math.abs(x) > QUARTER).length;

  const histRef = useCanvas(
    (ctx, w, h) => {
      const left = 30;
      const right = 10;
      const top = 18;
      const bottom = 26;
      const bins = 52;
      const lo = -KYBER_Q / 2;
      const width = KYBER_Q / bins;
      const counts = new Array(bins).fill(0);
      for (const e of errors) counts[Math.min(bins - 1, Math.max(0, Math.floor((e - lo) / width)))]++;
      const peak = Math.max(1, ...counts);
      const px = (v: number) => left + ((v - lo) / KYBER_Q) * (w - left - right);
      const baseY = h - bottom;
      for (let i = 0; i < bins; i++) {
        const v0 = lo + i * width;
        const centre = v0 + width / 2;
        const bh = (counts[i] / peak) * (baseY - top);
        ctx.fillStyle = Math.abs(centre) > QUARTER ? INK.attack : INK.lattice;
        ctx.fillRect(px(v0) + 0.5, baseY - bh, Math.max(1, px(v0 + width) - px(v0) - 1), bh);
      }
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(left, baseY);
      ctx.lineTo(w - right, baseY);
      ctx.stroke();
      ctx.save();
      ctx.strokeStyle = INK.attack;
      ctx.setLineDash([5, 4]);
      for (const x of [-QUARTER, QUARTER]) {
        ctx.beginPath();
        ctx.moveTo(px(x), top - 6);
        ctx.lineTo(px(x), baseY);
        ctx.stroke();
      }
      ctx.restore();
      label(ctx, '−q/4', px(-QUARTER), baseY + 12, INK.attack, 'center', SMALL);
      label(ctx, 'q/4', px(QUARTER), baseY + 12, INK.attack, 'center', SMALL);
      label(ctx, '0', px(0), baseY + 12, INK.dim, 'center', SMALL);
      label(ctx, `−${Math.floor(KYBER_Q / 2)}`, left, baseY + 12, INK.dim, 'left', SMALL);
      label(ctx, `${Math.floor(KYBER_Q / 2)}`, w - right, baseY + 12, INK.dim, 'right', SMALL);
      label(ctx, 'error in each of the 256 recovered coefficients', left, 8, INK.lattice, 'left', SMALL);
    },
    [errors],
  );

  const k = p.k;
  const aliceRows = useMemo(
    () => [
      { name: 's', colour: INK.secret, polys: keys.pke.s, signed: Math.max(2, eta || p.eta1) },
      { name: 't', colour: INK.public, polys: keys.pke.t },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [keys],
  );
  const bobRows = useMemo(
    () => [
      { name: 'u', colour: INK.cipher, polys: enc.enc.u },
      { name: 'v', colour: INK.cipher, polys: [enc.enc.v] },
    ],
    [enc],
  );

  return (
    <>
      <Dark>
        <div className="grid gap-3 lg:grid-cols-3">
          <div className="space-y-2 rounded-lg border border-slate-700 p-3">
            <div className="text-xs font-semibold" style={{ color: ALICE.colour }}>
              1. {ALICE.name} makes a key pair
            </div>
            <Strips rows={aliceRows} height={k * 2 * 15 + 18} />
            <p className="text-[11px] leading-snug text-slate-400">
              Secret s: {k} polynomials with small coefficients. Public t = A·s + e, where A ({k} × {k} polynomials) comes from a public seed. Public key:{' '}
              {keys.ek.length.toLocaleString('en-GB')} bytes.
            </p>
          </div>
          <div className="space-y-2 rounded-lg border border-slate-700 p-3">
            <div className="text-xs font-semibold" style={{ color: BOB.colour }}>
              2. {BOB.name} encapsulates a random secret
            </div>
            <Strips rows={bobRows} height={(k + 1) * 15 + 18} />
            <p className="break-all font-mono text-[11px] text-slate-300">
              secret m: <span style={{ color: INK.key }}>{toHex(m, 4)}</span>
            </p>
            <p className="break-all font-mono text-[11px] text-slate-300">
              {BOB.name}’s key: <span style={{ color: INK.key }}>{toHex(enc.K, 4)}</span>
            </p>
            <p className="text-[11px] leading-snug text-slate-400">Ciphertext (u, v), compressed: {enc.c.length.toLocaleString('en-GB')} bytes.</p>
          </div>
          <div className="space-y-2 rounded-lg border border-slate-700 p-3">
            <div className="text-xs font-semibold" style={{ color: ALICE.colour }}>
              3. {ALICE.name} decapsulates
            </div>
            <p className="text-[11px] leading-snug text-slate-400">
              She computes v − sᵀu, reads each of the 256 coefficients as 0 or 1 by whether it is nearer 0 or q/2, then re-encrypts to check the ciphertext.
            </p>
            <p className="break-all font-mono text-[11px] text-slate-300">
              recovered m: <span style={{ color: bytesEqual(dec.m, m) ? INK.key : INK.attack }}>{toHex(dec.m, 4)}</span>
            </p>
            <p className="break-all font-mono text-[11px] text-slate-300">
              {ALICE.name}’s key: <span style={{ color: agree ? INK.key : INK.attack }}>{toHex(dec.K, 4)}</span>
            </p>
            <p className="text-xs font-semibold" style={{ color: agree ? INK.public : INK.attack }}>
              {agree ? 'The keys match.' : dec.accepted ? 'The keys differ.' : 'Re-encryption check failed: the keys differ.'}
            </p>
          </div>
        </div>
        <canvas ref={histRef} className="h-[170px] w-full rounded-md" aria-label="Histogram of the decryption errors against the plus or minus q over 4 threshold" />
        <Legend>
          <Key colour={INK.secret}>private values</Key>
          <Key colour={INK.public}>public key</Key>
          <Key colour={INK.cipher}>ciphertext</Key>
          <Key colour={INK.key}>the shared key</Key>
          <Key colour={INK.lattice}>decryption errors</Key>
        </Legend>
        <div className="overflow-x-auto relative">
          <table className="font-mono text-xs text-slate-200">
            <thead>
              <tr className="text-[10px] text-slate-400">
                <th className="pr-3 text-left font-normal">sizes in bytes</th>
                <th className="pr-3 text-right font-normal">this toy</th>
                <th className="text-right font-normal">FIPS 203</th>
              </tr>
            </thead>
            <tbody>
              <SizeRow name="public key" ours={keys.ek.length} official={p.officialEk} />
              <SizeRow name="ciphertext" ours={enc.c.length} official={p.officialCt} />
              <SizeRow name="private key" ours={keys.dk.length} official={p.officialDk} />
            </tbody>
          </table>
        </div>
      </Dark>
      <DemoControls>
        <OptionGroup<number>
          aria-label="Parameter set"
          options={ML_KEM.map((x, i) => ({ value: i, label: `${x.name} (k = ${x.k})` }))}
          value={setIndex}
          onValueChange={setSetIndex}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="Noise η (toy: raise it past the standard to see failures)"
            aria-label="Noise eta"
            value={noiseIndex}
            displayValue={NOISE_LEVELS[noiseIndex] === 0 ? `standard (η₁ = ${p.eta1}, η₂ = ${p.eta2})` : `η₁ = η₂ = ${NOISE_LEVELS[noiseIndex]}`}
            min={0}
            max={NOISE_LEVELS.length - 1}
            onValueChange={setNoiseIndex}
          />
          <div className="flex flex-wrap items-end gap-2">
            <ActionButton onClick={() => setKeySeed(freshSeed())}>New key pair</ActionButton>
            <ActionButton onClick={() => setMsgSeed(freshSeed())}>New secret</ActionButton>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${maxError}`} label={`largest error, against q/4 ≈ ${Math.floor(QUARTER)}`} tone="teal" alarming={maxError > QUARTER} />
          <DemoStat value={`${crossing}`} label="coefficients past ±q/4 (bits flipped)" tone="rose" alarming={crossing > 0} />
          <DemoStat value={agree ? 'yes' : 'no'} label="shared keys agree" tone="amber" alarming={!agree} />
          <DemoStat value={`NIST category ${p.category}`} label={`pegged to ${p.comparable}`} />
        </div>
        <DemoCallout>
          {agree && !eta
            ? `With the real ${p.name} noise, the largest of the 256 errors is ${maxError}, well inside ±${Math.floor(QUARTER)}: every bit of m comes back and both sides derive the same key. Real decryption failures are possible but have negligible probability.`
            : agree
              ? `Larger noise, but every error is still inside ±${Math.floor(QUARTER)}, so the keys agree. Push η higher.`
              : `With η = ${eta}, ${crossing} error${crossing === 1 ? '' : 's'} crossed ±q/4, so ${crossing === 1 ? 'a bit' : 'bits'} of m flipped. Re-encrypting the wrong m does not reproduce the ciphertext, so ${ALICE.name} gets an unrelated key: the exchange fails safely rather than silently.`}
        </DemoCallout>
        <DemoNote>
          The polynomials, the noise, the compression and the sizes are those of ML-KEM (FIPS 203, August 2024), but the hashing and encoding are simplified, so these
          keys are not interchangeable with a real implementation’s. Products are computed the slow schoolbook way rather than with the number-theoretic transform.
          Keys here come from a seeded generator; real ones come from a secure generator.
        </DemoNote>
      </DemoControls>
    </>
  );
}
