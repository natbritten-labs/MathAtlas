'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  SECONDS_PER_YEAR,
  exhaustiveSearchSeconds,
  formatDuration,
  groupDigits,
  scientific,
  toyKeySchedule,
  toySpnEncrypt,
  type KnownPair,
} from '@/lib/crypto/block-ciphers';
import { freshSeed, randomInt, seededRng } from '@/lib/crypto/random';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { EVE, INK, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/**
 * Exhaustive search on the toy 16-bit SPN (Heys's four-round design, with a 16-bit master key). Eve
 * knows two plaintext–ciphertext pairs and tries every key; the 256 × 256 map lights up as she goes.
 * Beside it, the same arithmetic for DES and AES at this browser's measured rate and at 10¹² and
 * 10¹⁸ keys per second.
 */

const KEYS = 0x10000;
const WATCH_RATE = 2048;

interface Secret {
  master: number;
  pairs: KnownPair[];
}

function makeSecret(seed: number): Secret {
  const rng = seededRng(seed);
  const master = randomInt(rng, KEYS);
  const keys = toyKeySchedule(master);
  const pairs = [0, 1].map(() => {
    const plaintext = randomInt(rng, KEYS);
    return { plaintext, ciphertext: toySpnEncrypt(plaintext, keys) };
  });
  return { master, pairs };
}

const DEFAULT_SECRET = makeSecret(0x5eed);
const h4 = (n: number) => n.toString(16).padStart(4, '0');

/** Status of each key in the map: 0 untried, 1 tried and wrong, 2 fits the first pair only, 3 fits both. */
type Status = Uint8Array;

const TARGETS = [
  { name: 'toy SPN', bits: 16 },
  { name: 'DES', bits: 56 },
  { name: 'AES-128', bits: 128 },
  { name: 'AES-256', bits: 256 },
];

type Speed = 'full' | 'watch';

export function BruteForcePanel() {
  const [secret, setSecret] = useState<Secret>(DEFAULT_SECRET);
  const [speed, setSpeed] = useState<Speed>('full');
  const [running, setRunning] = useState(false);
  const [, setTick] = useState(0);
  const status = useRef<Status>(new Uint8Array(KEYS));
  const next = useRef(0);
  const firstMatches = useRef(0);
  const found = useRef<number[]>([]);
  const activeMs = useRef(0);
  const fullKeys = useRef(0);
  const fullMs = useRef(0);
  const lastTick = useRef<number | null>(null);
  const [rate, setRate] = useState<number | null>(null);
  const offscreen = useRef<HTMLCanvasElement | null>(null);

  const done = next.current >= KEYS;

  const testKey = (k: number) => {
    const keys = toyKeySchedule(k);
    const [p1, p2] = secret.pairs;
    if (toySpnEncrypt(p1.plaintext, keys) !== p1.ciphertext) {
      status.current[k] = 1;
      return;
    }
    firstMatches.current++;
    if (toySpnEncrypt(p2.plaintext, keys) === p2.ciphertext) {
      status.current[k] = 3;
      found.current.push(k);
    } else status.current[k] = 2;
  };

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      const since = lastTick.current === null ? 16 : start - lastTick.current;
      lastTick.current = start;
      if (speed === 'watch') {
        const quota = Math.max(1, Math.round((WATCH_RATE * Math.min(since, 100)) / 1000));
        const end = Math.min(KEYS, next.current + quota);
        for (let k = next.current; k < end; k++) testKey(k);
        next.current = end;
        activeMs.current += Math.min(since, 100);
      } else {
        const from = next.current;
        while (next.current < KEYS && performance.now() - start < budgetMs) {
          const end = Math.min(KEYS, next.current + 512);
          for (let k = next.current; k < end; k++) testKey(k);
          next.current = end;
        }
        const ms = performance.now() - start;
        activeMs.current += ms;
        fullKeys.current += next.current - from;
        fullMs.current += ms;
        if (fullMs.current > 0) setRate((fullKeys.current / fullMs.current) * 1000);
      }
      setTick((t) => (t + 1) % 1_000_000);
      if (next.current >= KEYS) {
        setRunning(false);
        return false;
      }
      return true;
    },
    running,
    { budgetMs: 8 },
  );

  const reset = (s: Secret = secret) => {
    status.current = new Uint8Array(KEYS);
    next.current = 0;
    firstMatches.current = 0;
    found.current = [];
    activeMs.current = 0;
    lastTick.current = null;
    setSecret(s);
    setRunning(false);
    setTick((t) => (t + 1) % 1_000_000);
  };

  const toggle = () => {
    if (!running && done) reset();
    lastTick.current = null;
    setRunning((r) => !r);
  };

  const step = () => {
    const end = Math.min(KEYS, next.current + 256);
    for (let k = next.current; k < end; k++) testKey(k);
    next.current = end;
    setTick((t) => (t + 1) % 1_000_000);
  };

  const tried = next.current;
  const mapRef = useCanvas(
    (ctx, width, height) => {
      const side = Math.max(128, Math.min(width - 32, height - 36));
      const x0 = Math.floor((width - side) / 2);
      const y0 = 24;
      label(ctx, 'all 65,536 keys, 256 per row: Eve tries them in order', width / 2, 12, INK.text, 'center');
      if (!offscreen.current) {
        offscreen.current = document.createElement('canvas');
        offscreen.current.width = 256;
        offscreen.current.height = 256;
      }
      const off = offscreen.current;
      const octx = off.getContext('2d');
      if (!octx) return;
      const img = octx.createImageData(256, 256);
      const s = status.current;
      for (let k = 0; k < KEYS; k++) {
        const o = 4 * k;
        const v = s[k];
        const [r, g, b] = v === 0 ? [30, 41, 59] : v === 1 ? [71, 85, 105] : v === 2 ? [251, 191, 36] : [248, 113, 113];
        img.data[o] = r;
        img.data[o + 1] = g;
        img.data[o + 2] = b;
        img.data[o + 3] = 255;
      }
      octx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, x0, y0, side, side);
      const cell = side / 256;
      // Ring the keys that fit a pair: one pixel each is too small to see.
      for (let k = 0; k < tried; k++) {
        if (s[k] < 2) continue;
        ctx.strokeStyle = s[k] === 3 ? INK.attack : INK.key;
        ctx.lineWidth = s[k] === 3 ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.arc(x0 + ((k % 256) + 0.5) * cell, y0 + (Math.floor(k / 256) + 0.5) * cell, s[k] === 3 ? 8 : 5, 0, 2 * Math.PI);
        ctx.stroke();
      }
      if (tried < KEYS) {
        const k = tried;
        ctx.fillStyle = INK.accent;
        ctx.fillRect(x0 + (k % 256) * cell - 1, y0 + Math.floor(k / 256) * cell - 1, Math.max(3, cell + 2), Math.max(3, cell + 2));
      }
      ctx.strokeStyle = INK.grid;
      ctx.strokeRect(x0 + 0.5, y0 + 0.5, side - 1, side - 1);
    },
    // The map is drawn from refs; `tried` and the found count change whenever they do.
    [tried, found.current.length, secret],
  );

  const rates = useMemo(() => {
    const list: { name: string; rate: number; colour: string }[] = [];
    if (rate) list.push({ name: 'this browser (toy cipher)', rate, colour: INK.measured });
    list.push({ name: '10¹² keys per second', rate: 1e12, colour: INK.key });
    list.push({ name: '10¹⁸ keys per second', rate: 1e18, colour: INK.attack });
    return list;
  }, [rate]);

  const barsRef = useCanvas(
    (ctx, width, height) => {
      const lo = -14;
      const hi = 62;
      const p = makePlot(width, height, [lo, hi], [0, 1], { left: 70, right: 14, top: 46, bottom: 30 });
      const ref = [
        { at: 0, text: '1 second' },
        { at: Math.log10(SECONDS_PER_YEAR), text: '1 year' },
        { at: Math.log10(1.38e10 * SECONDS_PER_YEAR), text: 'age of the universe' },
      ];
      ref.forEach((r, i) => {
        const x = p.x(r.at);
        ctx.strokeStyle = INK.grid;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(x, p.top - 4);
        ctx.lineTo(x, p.top + p.height);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, r.text, x, 10 + i * 13, INK.dim, i === 2 ? 'left' : 'center');
      });
      const groupH = p.height / TARGETS.length;
      const barH = Math.max(4, Math.min(10, (groupH - 8) / rates.length - 2));
      TARGETS.forEach((t, g) => {
        const gy = p.top + g * groupH;
        label(ctx, t.name, 8, gy + groupH / 2 - 6, INK.text, 'left');
        label(ctx, `2^${t.bits} keys`, 8, gy + groupH / 2 + 8, INK.dim, 'left');
        rates.forEach((r, j) => {
          const s = exhaustiveSearchSeconds(t.bits, r.rate);
          if (s === null) return;
          const v = Math.max(lo, Math.min(hi, Math.log10(s)));
          ctx.fillStyle = r.colour;
          ctx.fillRect(p.x(lo), gy + 4 + j * (barH + 2), Math.max(2, p.x(v) - p.x(lo)), barH);
        });
      });
      ctx.save();
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = INK.dim;
      ctx.textAlign = 'center';
      for (const e of [-10, 0, 10, 20, 30, 40, 50, 60]) {
        if (width < 480 && e % 20 !== 0) continue;
        label(ctx, `10^${e} s`, p.x(e), p.top + p.height + 14, INK.dim, 'center');
      }
      ctx.restore();
    },
    [rates],
  );

  const recovered = found.current;
  const rateNow = speed === 'watch' ? WATCH_RATE : rate;

  return (
    <>
      <canvas ref={mapRef} className="block h-[330px] w-full" aria-label="Map of all 65,536 keys, coloured as they are tried" />
      <DemoControls>
        <div className="grid gap-2 text-sm sm:grid-cols-2">
          {secret.pairs.map((p, i) => (
            <div key={i}>
              <span className="text-muted-foreground">What {EVE.name} knows, pair {i + 1}: </span>
              <span className="font-mono" style={{ color: INK.plain }}>
                {h4(p.plaintext)}
              </span>{' '}
              →{' '}
              <span className="font-mono" style={{ color: INK.cipher }}>
                {h4(p.ciphertext)}
              </span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={toggle} onStep={step} onReset={() => reset()} />
          <OptionGroup<Speed>
            aria-label="Speed"
            options={[
              { value: 'full', label: 'Full speed' },
              { value: 'watch', label: 'Slowed to watch' },
            ]}
            value={speed}
            onValueChange={(v) => {
              setSpeed(v);
              lastTick.current = null;
            }}
          />
          <ActionButton onClick={() => reset(makeSecret(freshSeed()))}>New secret key</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={groupDigits(tried)} label="keys tried of 65,536" />
          <DemoStat value={groupDigits(firstMatches.current)} label="keys that fit pair 1 (amber)" />
          <DemoStat value={rateNow ? `${groupDigits(rateNow)}/s` : '—'} label={speed === 'watch' ? 'keys per second (slowed down)' : 'keys per second, measured here'} />
          <DemoStat value={tried === 0 ? '—' : formatDuration(activeMs.current / 1000)} label="search time so far" />
        </div>
        <DemoCallout tone={done ? 'rose' : undefined}>
          {done
            ? recovered.length === 1
              ? `${EVE.name} recovered the key ${h4(recovered[0])} after trying all 65,536. The secret key was ${h4(secret.master)}: ${recovered[0] === secret.master ? 'a match' : 'not a match, since another key also fits both pairs'}.`
              : `${recovered.length} keys fit both pairs: ${recovered.map(h4).join(', ')}. The secret key was ${h4(secret.master)}; a third pair would tell them apart.`
            : `The secret key is hidden from ${EVE.name}. A wrong key fits pair 1 by chance with probability 1 in 65,536, so about one wrong key in the whole search will; the second pair rules it out.`}
        </DemoCallout>
      </DemoControls>
      <canvas ref={barsRef} className="block h-[290px] w-full border-t" aria-label="Years to try every key, on a logarithmic scale" />
      <DemoControls>
        <Legend>
          {rates.map((r) => (
            <Key key={r.name} colour={r.colour}>
              {r.name}
            </Key>
          ))}
        </Legend>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[460px] text-left text-xs">
            <thead>
              <tr className="text-muted-foreground">
                <th className="py-1 pr-2 font-normal">time to try every key</th>
                {rates.map((r) => (
                  <th key={r.name} className="py-1 pr-2 font-normal">
                    {r.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TARGETS.map((t) => (
                <tr key={t.name} className="border-t">
                  <td className="py-1 pr-2">
                    {t.name} (2<sup>{t.bits}</sup> ≈ {scientific(Math.pow(2, t.bits))} keys)
                  </td>
                  {rates.map((r) => (
                    <td key={r.name} className="py-1 pr-2 font-mono">
                      {formatDuration(exhaustiveSearchSeconds(t.bits, r.rate))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoNote>
          Grey keys are wrong, amber keys fit the first pair, the red ring fits both. A 16-bit key is a toy: real block ciphers use 128
          or 256 bits. On average a search finds the key halfway through; the table gives the time to try them all. Seeded keys here
          are for the demo; real keys come from a secure random generator. The full-speed rate is measured in this browser after a run.
        </DemoNote>
      </DemoControls>
    </>
  );
}
