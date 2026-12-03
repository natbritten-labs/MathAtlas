'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { bitLength, formatBig, iroot } from '@/lib/crypto/bigint';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { keyGenSteps, wienerAttack, wienerVulnerableKey, type RsaKey } from '@/lib/crypto/rsa';
import { INK, disc, drawAxes, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { Reveal } from './attack';
import { EveSees, Line, Num, TheFix, Working, useGenerated } from './shared';

/**
 * Wiener's attack. Eve expands e/n as a continued fraction; when d < n^(1/4)/3 one of its
 * convergents k/d has the true d as denominator (because ed − 1 = kφ(n) and φ(n) is close to n).
 * Each convergent gives a guess φ = (ed − 1)/k, and the right guess makes
 * x² − (n − φ + 1)x + n factor into (x − p)(x − q). The picture plots the size of each
 * convergent's denominator, which climbs steadily; Wiener's bound is the dashed line.
 */

const SIZES = [256, 512, 1024];
type Kind = 'small' | 'normal';

function* makeKey(kind: Kind, bits: number, seed: number): Generator<unknown, RsaKey, void> {
  const rng = seededRng(seed * 31 + bits + (kind === 'small' ? 0 : 7));
  if (kind === 'small') return wienerVulnerableKey(rng, bits);
  const { key } = yield* keyGenSteps(rng, bits);
  return key;
}

export function WienerPanel() {
  const [bits, setBits] = useState(256);
  const [kind, setKind] = useState<Kind>('small');
  const [seed, setSeed] = useState(1);
  const gen = useGenerated(() => makeKey(kind, bits, seed), `${kind}:${bits}:${seed}`);
  const key = gen.value;
  const result = useMemo(() => (key ? wienerAttack(key.e, key.n) : null), [key]);
  const [shown, setShown] = useState(0);
  const [running, setRunning] = useState(true);
  const [clock, setClock] = useState(0);
  const total = result ? result.tried.length : 0;
  const perStep = total ? Math.min(0.25, 7 / total) : 0.2;
  const done = total > 0 && shown >= total;

  useAnimationLoop((dt) => {
    if (!result) return;
    let t = clock + dt;
    let next = shown;
    while (t >= perStep && next < total) {
      t -= perStep;
      next++;
    }
    setClock(t);
    if (next !== shown) setShown(next);
    if (next >= total) setRunning(false);
  }, running && !!result);

  const restart = (play: boolean) => {
    setShown(0);
    setClock(0);
    setRunning(play);
  };

  const bound = key ? iroot(key.n, 4) / BigInt(3) : null;
  const boundBits = bound !== null ? bitLength(bound) : 0;
  const visible = result ? result.tried.slice(0, shown) : [];
  const last = visible.slice(-6).reverse();

  const canvasRef = useCanvas(
    (ctx, w, h) => {
      if (!result || !key) return;
      const maxBits = Math.max(8, ...result.tried.map((s) => bitLength(s.d)), bitLength(key.d)) + 4;
      const plot = makePlot(w, h, [0, Math.max(4, total + 1)], [0, maxBits], { left: 44, right: 12, top: 14, bottom: 34 });
      const step = Math.max(1, Math.ceil(total / 6 / 5) * 5);
      const xt: number[] = [];
      for (let x = 0; x <= total; x += step) xt.push(x);
      const yStep = maxBits > 200 ? 100 : maxBits > 80 ? 40 : 16;
      const yt: number[] = [];
      for (let y = 0; y <= maxBits; y += yStep) yt.push(y);
      drawAxes(ctx, plot, xt, yt, { xLabel: 'convergent number', yLabel: 'bits in the denominator' });
      // Wiener's bound n^(1/4)/3.
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = INK.measured;
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(boundBits));
      ctx.lineTo(plot.left + plot.width, plot.y(boundBits));
      ctx.stroke();
      ctx.restore();
      label(ctx, 'Wiener’s bound n^{1/4}/3', plot.left + 6, plot.y(boundBits) - 9, INK.measured);
      if (done) {
        ctx.save();
        ctx.setLineDash([2, 3]);
        ctx.strokeStyle = INK.secret;
        ctx.beginPath();
        ctx.moveTo(plot.left, plot.y(bitLength(key.d)));
        ctx.lineTo(plot.left + plot.width, plot.y(bitLength(key.d)));
        ctx.stroke();
        ctx.restore();
        label(ctx, 'true d (revealed)', plot.left + plot.width - 6, plot.y(bitLength(key.d)) + 10, INK.secret, 'right');
      }
      visible.forEach((s, i) => {
        const x = plot.x(i + 1);
        const y = plot.y(bitLength(s.d));
        if (s.success) disc(ctx, x, y, 6, INK.attack);
        else disc(ctx, x, y, s.phi !== null ? 3.5 : 2.5, s.phi !== null ? INK.key : INK.muted);
      });
      const success = visible.find((s) => s.success);
      if (success) label(ctx, 'factors n', plot.x(visible.length) + 8, plot.y(bitLength(success.d)) - 10, INK.attack);
    },
    [result, key, shown, done, total, boundBits],
  );

  if (!key || !result) {
    return (
      <div style={{ background: INK.background }}>
        <Working>Making a {bits}-bit key…</Working>
      </div>
    );
  }

  const found = done ? result.found : null;

  return (
    <>
      <div className="space-y-3 p-4" style={{ background: INK.background }}>
        <EveSees>
          <Line name="n =">
            <Num value={key.n} colour={INK.public} max={70} />
          </Line>
          <Line name="e =">
            <Num value={key.e} colour={INK.public} max={70} />
            <span className="text-slate-500"> ({bitLength(key.e)} bits)</span>
          </Line>
          <div className="text-[11px] text-slate-400">
            An e almost as large as n is a hint: the key may have been made by choosing a small d first.
          </div>
        </EveSees>
        <canvas ref={canvasRef} className="h-[220px] w-full rounded-md" aria-label="Sizes of the convergents' denominators, with Wiener's bound" />
        <div className="relative overflow-x-auto">
          <table className="w-full font-mono text-[11px]">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="pr-2 font-normal">#</th>
                <th className="pr-2 font-normal">k</th>
                <th className="pr-2 font-normal">d guess</th>
                <th className="font-normal">outcome</th>
              </tr>
            </thead>
            <tbody>
              {last.map((s) => {
                const i = visible.indexOf(s);
                return (
                  <tr key={i} style={{ color: s.success ? INK.attack : s.phi !== null ? INK.key : '#cbd5e1' }}>
                    <td className="pr-2 align-top">{i + 1}</td>
                    <td className="break-all pr-2 align-top">{formatBig(s.k, 18)}</td>
                    <td className="break-all pr-2 align-top">{formatBig(s.d, 18)}</td>
                    <td className="align-top font-sans">{s.note}</td>
                  </tr>
                );
              })}
              {last.length === 0 && (
                <tr>
                  <td colSpan={4} className="font-sans text-slate-500">
                    Press Play to try the convergents of e/n one by one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {done && (
          <div className="space-y-2 rounded-lg border p-3 text-xs" style={{ borderColor: found ? INK.attack : INK.muted }}>
            {found ? (
              <>
                <div className="font-semibold" style={{ color: INK.attack }}>
                  Convergent {result.tried.length} gives φ(n), and x² − (n − φ + 1)x + n = 0 has the roots p and q:
                </div>
                <Line name="p =">
                  <Num value={found.p} colour={INK.attack} max={50} />
                </Line>
                <Line name="q =">
                  <Num value={found.q} colour={INK.attack} max={50} />
                </Line>
              </>
            ) : (
              <div className="text-slate-300">{result.reason}</div>
            )}
            <Reveal
              recovered={found ? `d = ${formatBig(found.d, 50)}` : '— nothing'}
              truth={`d = ${formatBig(key.d, 50)} (${bitLength(key.d)} bits)`}
              same={!!found && found.d === key.d}
            />
          </div>
        )}
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && done) restart(true);
            else setRunning((r) => !r);
          }}
          onStep={() => {
            setRunning(false);
            setShown((s) => (s >= total ? 1 : s + 1));
          }}
          onReset={() => restart(false)}
        >
          <ActionButton
            onClick={() => {
              setSeed(freshSeed());
              restart(true);
            }}
          >
            New key
          </ActionButton>
        </SimButtons>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<Kind>
            aria-label="Kind of key"
            options={[
              { value: 'small', label: 'small d (weak)' },
              { value: 'normal', label: 'normal key, e = 65537' },
            ]}
            value={kind}
            onValueChange={(k) => {
              setKind(k);
              restart(true);
            }}
          />
          <OptionGroup<number>
            aria-label="Size of n"
            options={SIZES.map((b) => ({ value: b, label: `${b} bits` }))}
            value={bits}
            onValueChange={(b) => {
              setBits(b);
              restart(true);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${shown} of ${total}`} label="convergents tried" tone="rose" />
          <DemoStat value={`${boundBits} bits`} label="Wiener’s bound n^(1/4)/3" />
          <DemoStat value={done ? `${bitLength(key.d)} bits` : '—'} label="true d (revealed at the end)" />
          <DemoStat value={done ? (found ? 'factored' : 'failed') : '…'} label="attack" tone={found ? 'rose' : undefined} />
        </div>
        <DemoCallout>
          Each convergent costs Eve one division and one square root, so even a 1024-bit key falls in a few hundred steps when d is small. With a normal key,
          d is about as large as n and no convergent works.
        </DemoCallout>
        <TheFix>
          Use the standard e = 65537 and let d be whatever it comes out as, about the size of n. To speed up decryption, use the CRT method rather than a small d:
          Boneh and Durfee showed that any d below n<sup>0.292</sup> is unsafe.
        </TheFix>
        <DemoNote>
          Red marks the convergent that factors n; amber ones gave a whole-number φ guess that failed the quadratic; grey ones failed sooner. The weak key is built on
          purpose: d is chosen first, below n<sup>1/4</sup>/3, and e = d<sup>−1</sup> mod φ(n).
        </DemoNote>
      </DemoControls>
    </>
  );
}
