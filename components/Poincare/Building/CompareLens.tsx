'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { compareLens, gcd, homeomorphismClass, homotopyClass, mod } from '@/lib/poincare/lens';
import { INK, disc, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Compare two lens spaces L(p, q) and L(p, q′). The residues mod p sit round a clock: the ones
 * homeomorphic to q (±q, ±q⁻¹) are ringed in green, the further ones that are only homotopy
 * equivalent (q q′ ≡ ±n²) in amber. Tap a residue to make it q′.
 */

const HEIGHT = 300;
const MAX_P = 30;

const PRESETS: { label: string; p: number; q: number; q2: number }[] = [
  { label: 'L(7, 1) vs L(7, 2)', p: 7, q: 1, q2: 2 },
  { label: 'L(5, 1) vs L(5, 2)', p: 5, q: 1, q2: 2 },
  { label: 'L(7, 2) vs L(7, 4)', p: 7, q: 2, q2: 4 },
  { label: 'L(11, 2) vs L(11, 3)', p: 11, q: 2, q2: 3 },
];

const VERDICT: Record<string, string> = {
  homeomorphic: 'homeomorphic',
  'homotopy-equivalent': 'homotopy equivalent, not homeomorphic',
  different: 'different',
  invalid: 'not both lens spaces',
};

export function CompareLens() {
  const [p, setP] = useState(7);
  const [q, setQ] = useState(1);
  const [q2, setQ2] = useState(2);

  const result = compareLens(p, q, p, q2);
  const homeo = homeomorphismClass(p, q);
  const homotopy = homotopyClass(p, q);

  const changeP = (np: number) => {
    setP(np);
    // The old picks may not be residues mod the new p: start again from q = q′ = 1.
    setQ(1);
    setQ2(1);
  };

  const geometry = (width: number, height: number) => {
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.max(40, Math.min(width / 2 - 34, height / 2 - 30));
    const at = (k: number): [number, number] => {
      const a = -Math.PI / 2 + (2 * Math.PI * k) / p;
      return [cx + radius * Math.cos(a), cy + radius * Math.sin(a)];
    };
    return { cx, cy, radius, at };
  };

  const ref = useCanvas(
    (ctx, width, height) => {
      const { cx, cy, radius, at } = geometry(width, height);
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
      ctx.stroke();
      const dot = Math.max(4, Math.min(9, (Math.PI * radius) / p - 2));
      for (let k = 0; k < p; k++) {
        const [x, y] = at(k);
        const unit = gcd(k, p) === 1;
        if (homeo.includes(k)) {
          ctx.strokeStyle = INK.good;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(x, y, dot + 4, 0, 2 * Math.PI);
          ctx.stroke();
        } else if (homotopy.includes(k)) {
          ctx.strokeStyle = INK.loop;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(x, y, dot + 4, 0, 2 * Math.PI);
          ctx.stroke();
        }
        disc(ctx, x, y, dot, k === mod(q, p) ? INK.accent : unit ? INK.surface : INK.panel);
        if (!unit) {
          ctx.strokeStyle = INK.dim;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(x, y, dot, 0, 2 * Math.PI);
          ctx.stroke();
        }
        const lx = cx + (radius + dot + 16) * Math.cos(-Math.PI / 2 + (2 * Math.PI * k) / p);
        const ly = cy + (radius + dot + 16) * Math.sin(-Math.PI / 2 + (2 * Math.PI * k) / p);
        if (p <= 20 || k % 2 === 0 || k === mod(q2, p) || k === mod(q, p)) label(ctx, String(k), lx, ly + 4, unit ? INK.text : INK.dim, 'center');
      }
      // q′: a white ring with a pointer from the centre.
      const [x2, y2] = at(mod(q2, p));
      ctx.strokeStyle = result.verdict === 'different' ? INK.bad : INK.text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + (x2 - cx) * 0.8, cy + (y2 - cy) * 0.8);
      ctx.stroke();
      disc(ctx, cx, cy, 3, INK.text);
      label(ctx, `mod ${p}`, cx, cy + 22, INK.muted, 'center');
    },
    [p, q, q2, result.verdict]
  );

  const onTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const el = e.currentTarget;
    const { at } = geometry(el.clientWidth, el.clientHeight);
    let best = -1;
    let bestD = Infinity;
    for (let k = 0; k < p; k++) {
      const [px, py] = at(k);
      const dd = Math.hypot(px - x, py - y);
      if (dd < bestD) {
        bestD = dd;
        best = k;
      }
    }
    if (best >= 1 && bestD < 28) setQ2(best);
  };

  const tone = result.verdict === 'homeomorphic' ? 'emerald' : result.verdict === 'homotopy-equivalent' ? 'amber' : 'rose';

  return (
    <div className="space-y-0">
      <div className="border-b">
        <canvas
          ref={ref}
          className="block w-full cursor-pointer"
          style={{ height: HEIGHT }}
          onPointerDown={onTap}
          aria-label={`Residues mod ${p}: tap one to make it q′`}
        />
      </div>
      <div className="space-y-4 p-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="p" value={p} min={2} max={MAX_P} step={1} onValueChange={changeP} />
          <LabeledSlider label="q, for the first space" value={q} min={1} max={p - 1} step={1} onValueChange={setQ} />
          <LabeledSlider label="q′, for the second space" value={q2} min={1} max={p - 1} step={1} onValueChange={setQ2} />
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((pr) => (
            <ActionButton
              key={pr.label}
              size="sm"
              primary={p === pr.p && q === pr.q && q2 === pr.q2}
              onClick={() => {
                setP(pr.p);
                setQ(pr.q);
                setQ2(pr.q2);
              }}
            >
              {pr.label}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`ℤ/${p}`} label="π₁ and H₁ of both" />
          <DemoStat value={homeo.length ? homeo.join(', ') : '—'} label={`±q and ±q⁻¹ (mod ${p})`} />
          <DemoStat value={result.witness ? `${q * q2} ≡ ${result.witness.sign < 0 ? '−' : ''}${result.witness.n}²` : '—'} label={`q q′ as ±n² (mod ${p})`} />
        </div>
        <DemoCallout tone={tone}>
          <strong className="block">
            L({p}, {q}) and L({p}, {q2}): {VERDICT[result.verdict]}
          </strong>
          <span className="block space-y-1">
            {result.reasons.map((reason) => (
              <span key={reason} className="block">
                {reason}
              </span>
            ))}
          </span>
        </DemoCallout>
        <Legend>
          <Key colour={INK.accent}>q</Key>
          <Key colour={INK.good}>±q and ±q⁻¹: homeomorphic</Key>
          <Key colour={INK.loop}>q q′ ≡ ±n² only: homotopy equivalent</Key>
          <Key colour={INK.text}>the pointer: q′ (red when the spaces differ)</Key>
        </Legend>
        <DemoNote>
          Tap a residue on the clock to make it q′. Residues sharing a factor with p (hollow) do not give lens spaces. All lens spaces with the same p have the same π₁
          and the same homology, ℤ/p, so neither can tell them apart.
        </DemoNote>
      </div>
    </div>
  );
}
