'use client';

import Link from 'next/link';
import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { SECP256K1 } from '@/lib/crypto/ec';
import { biasedNonce, randomScalar } from '@/lib/crypto/ecdsa';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { INK, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * A subtler flaw: nonces that never repeat but always have their top few bits zero. The picture shows
 * the nonces themselves (which Eve never sees) on a line from 0 to n beside healthy ones, and the
 * readouts count how much each signature gives away. The lattice attack that collects those leaks is
 * described, not run: see the Lattices lesson.
 */

const N = SECP256K1.n as bigint;
const KEY_BITS = 256;

/** Position of k on [0, 1) from its leading bits (exact enough for a picture). */
const position = (k: bigint) => Number(k >> BigInt(200)) / Number(N >> BigInt(200));

export function BiasedNoncePanel() {
  const [bias, setBias] = useState(4);
  const [count, setCount] = useState(60);
  const [seed, setSeed] = useState(9);
  const nonces = useMemo(() => {
    const rng = seededRng(seed);
    const healthy: number[] = [];
    const biased: number[] = [];
    for (let i = 0; i < count; i++) {
      healthy.push(position(randomScalar(rng, N)));
      biased.push(position(biasedNonce(rng, N, bias)));
    }
    return { healthy, biased };
  }, [seed, count, bias]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 18;
      const right = width - 18;
      const span = right - left;
      const rows: { y: number; title: string; values: number[]; colour: string }[] = [
        { y: height * 0.3, title: 'healthy nonces: anywhere from 1 to n − 1', values: nonces.healthy, colour: INK.secret },
        { y: height * 0.72, title: `flawed nonces: top ${bias} bit${bias === 1 ? '' : 's'} always 0`, values: nonces.biased, colour: INK.attack },
      ];
      for (const row of rows) {
        label(ctx, row.title, left, row.y - 30, row.colour, 'left', '12px ui-sans-serif, system-ui, sans-serif');
        ctx.save();
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(left, row.y);
        ctx.lineTo(right, row.y);
        ctx.stroke();
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = row.colour;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (const v of row.values) {
          const x = left + Math.min(1, Math.max(0, v)) * span;
          ctx.moveTo(x, row.y - 12);
          ctx.lineTo(x, row.y + 12);
        }
        ctx.stroke();
        ctx.restore();
        label(ctx, '0', left, row.y + 22, INK.dim, 'left', '10px ui-monospace, SFMono-Regular, Menlo, monospace');
        label(ctx, 'n', right, row.y + 22, INK.dim, 'right', '10px ui-monospace, SFMono-Regular, Menlo, monospace');
      }
      // The region a flawed nonce never reaches.
      const cut = left + span / 2 ** bias;
      const y = rows[1].y;
      ctx.save();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.fillRect(cut, y - 16, right - cut, 32);
      ctx.restore();
      if (right - cut > 120) label(ctx, 'never used', (cut + right) / 2, y + 22, INK.dim, 'center', '11px ui-sans-serif, system-ui, sans-serif');
    },
    [nonces, bias],
  );

  const leaked = bias * count;
  const needed = Math.ceil(KEY_BITS / bias);

  return (
    <>
      <canvas
        ref={ref}
        className="h-[220px] w-full"
        aria-label="Two number lines from 0 to n. Healthy nonces are spread along the whole line; flawed nonces all fall in the first part, because their top bits are zero."
      />
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Top bits forced to 0" value={bias} min={1} max={8} onValueChange={setBias} tone="rose" />
          <LabeledSlider label="Signatures Eve collects" value={count} min={10} max={300} step={10} onValueChange={setCount} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed(freshSeed())}>New nonces</ActionButton>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DemoStat label="known bits per signature" value={bias} alarming />
          <DemoStat label="known bits, all signatures" value={leaked.toLocaleString('en-GB')} alarming />
          <DemoStat label={`signatures whose known bits add up to ${KEY_BITS}`} value={needed} />
        </div>
        <DemoCallout>
          No nonce repeats, so the previous tab’s trick fails. But each signature is an equation s·k ≡ h + r·d (mod n) in which Eve knows
          that k is small: a little information about d per signature. Gathered over enough signatures, it pins d down. The tool that does
          the gathering is lattice reduction; see{' '}
          <Link href="/cryptography/lattices" className="text-primary underline underline-offset-2">
            Lattices
          </Link>
          .
        </DemoCallout>
        <Legend>
          <Key colour={INK.secret}>healthy nonces</Key>
          <Key colour={INK.attack}>flawed nonces</Key>
        </Legend>
        <DemoNote>
          The picture shows the nonces themselves, which Eve never sees; she sees only signatures. Counting known bits is a rough guide to
          how many signatures carry enough information: practical attacks need more, and how many depends on the bias and the method. The
          attack itself is not run here. secp256k1 order n, seeded nonces.
        </DemoNote>
      </DemoControls>
    </>
  );
}
