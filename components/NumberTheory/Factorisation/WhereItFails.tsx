'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { factorisationsZ, isAtom, mulZ, normZ, ofNorm, showZ, type Z } from '@/lib/number-theory/rings';
import { Board, Caption, Key, Reading, Readings, Stage, clamp, dot, segment, text } from '../shared/Kit';
import { INK, alpha, piece } from '../shared/palette';

/** Multiply in the plane of x + y√−d and watch factorisation come apart. */
export function WhereItFails() {
  const [d, setD] = useState(5);
  const [z, setZ] = useState<Z>([6, 0]);
  const ways = useMemo(() => factorisationsZ(d, z), [d, z]);
  const [shown, setShown] = useState(0);
  const way = ways[Math.min(shown, ways.length - 1)] ?? [];
  const norm = normZ(d, z);
  const missing = useMemo(() => {
    const out: number[] = [];
    for (let m = 2; m * m <= norm; m++) if (norm % m === 0 && ofNorm(d, m).length === 0) out.push(m);
    return out;
  }, [d, norm]);
  const span = 11.5;
  const pick = (x: number, y: number) => {
    const next: Z = [clamp(Math.round(x), -11, 11) || 0, clamp(Math.round(y), -Math.floor(11 / Math.sqrt(d)), Math.floor(11 / Math.sqrt(d))) || 0];
    if (next[0] !== z[0] || next[1] !== z[1]) { setZ(next); setShown(0); }
  };
  const unit = norm === 1;
  const brackets = (v: Z) => (v[0] && v[1] ? `(${showZ(d, v)})` : showZ(d, v));
  const sign = (list: Z[]) => {
    const p = list.reduce<Z>((v, w) => mulZ(d, v, w), [1, 0]);
    if (p[0] === z[0] && p[1] === z[1]) return '';
    return p[0] === -z[0] && p[1] === -z[1] ? '−' : 'unit · ';
  };

  return (
    <DemoFrame>
      <Board>
        <Stage
          height="clamp(300px, 60vw, 460px)"
          label={`Numbers x plus y root minus ${d}. Chosen: ${showZ(d, z)}, with ${ways.length} factorisations.`}
          deps={[d, z, shown]}
          onDrag={(p) => { const s = Math.min(p.w / 2, p.h / 2) / span; pick((p.x - p.w / 2) / s, (p.h / 2 - p.y) / s / Math.sqrt(d)); }}
          onNudge={(r, u) => pick(z[0] + r, z[1] + u)}
          draw={(ctx, w, h) => {
            const s = Math.min(w / 2, h / 2) / span;
            const root = Math.sqrt(d);
            const X = (v: Z) => [w / 2 + v[0] * s, h / 2 - v[1] * root * s] as const;
            const wide = Math.ceil(w / 2 / s);
            const tall = Math.ceil(h / 2 / s / root);
            segment(ctx, 0, h / 2, w, h / 2, INK.faint);
            segment(ctx, w / 2, 0, w / 2, h, INK.faint);
            for (let x = -wide; x <= wide; x++) for (let y = -tall; y <= tall; y++) {
              const [px, py] = X([x, y]);
              const n = normZ(d, [x, y]);
              const atom = n > 1 && n < 400 && isAtom(d, [x, y]);
              dot(ctx, px, py, atom ? 4 : 2.2, atom ? alpha(INK.prime, 0.85) : INK.axis);
            }
            // Rings of the norms of the factors in use.
            way.forEach((v, i) => {
              ctx.beginPath();
              ctx.arc(w / 2, h / 2, Math.sqrt(normZ(d, v)) * s, 0, 7);
              ctx.strokeStyle = alpha(piece(i + 1), 0.55);
              ctx.lineWidth = 1.5;
              ctx.stroke();
              segment(ctx, w / 2, h / 2, ...X(v), piece(i + 1), 3);
            });
            segment(ctx, w / 2, h / 2, ...X(z), alpha(INK.white, 0.6), 2, [5, 4]);
            way.forEach((v, i) => {
              const [px, py] = X(v);
              dot(ctx, px, py, 7, piece(i + 1), INK.background);
              text(ctx, showZ(d, v), px, py + (i % 2 ? 19 : -17), { size: 13, colour: piece(i + 1), halo: true });
            });
            const [px, py] = X(z);
            dot(ctx, px, py, 8, INK.white, INK.background);
            text(ctx, showZ(d, z), px, py - 19, { size: 14, halo: true });
          }}
        />
        <Key items={[[INK.white, 'the number you chose'], [INK.prime, 'numbers that cannot be split']]} />
        <Readings>
          <Reading name="Your number">{showZ(d, z)}</Reading>
          <Reading name={`Its norm, x² + ${d === 1 ? '' : d}y²`}>{norm}</Reading>
          <Reading name="Ways to factor it" colour={ways.length > 1 ? INK.bad : INK.good}>{ways.length || '—'}</Reading>
          <Reading name="Norms nothing has">{missing.length ? missing.slice(0, 6).join(', ') : 'none that matter'}</Reading>
        </Readings>
        {ways.length > 0 && (
          <div className="space-y-1">
            <Caption>{ways.length > 1 ? 'Touch a line to draw it.' : 'Its one factorisation'}</Caption>
            {ways.map((list, i) => (
              <button key={i} type="button" aria-pressed={list === way} onClick={() => setShown(i)} className="block min-h-9 w-full rounded px-2 py-1 text-left font-mono text-sm" style={{ background: list === way ? alpha(INK.prime, 0.16) : INK.panel }}>
                {showZ(d, z)} = {sign(list)}{list.map((v, k) => <React.Fragment key={k}>{k > 0 && ' · '}<span style={{ color: list === way ? piece(k + 1) : undefined }}>{brackets(v)}</span></React.Fragment>)}
              </button>
            ))}
          </div>
        )}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Which numbers" value={d} options={[1, 2, 3, 5, 6, 10].map((v) => ({ value: v, label: v === 1 ? 'x + yi' : `x + y√−${v}` }))} onValueChange={(v) => { setD(v); setZ(v === 3 ? [4, 0] : v === 10 ? [10, 0] : [6, 0]); setShown(0); }} />
        <DemoCallout tone={ways.length > 1 ? 'rose' : 'emerald'}>
          {norm < 2
            ? unit ? 'This number divides everything, so it counts for nothing in a factorisation. Move away from the centre.' : 'Zero has no factorisation. Move away from the centre.'
            : ways.length > 1
              ? `${showZ(d, z)} splits in ${ways.length} different ways into pieces that cannot be split further. ${missing.length ? `To reconcile them you would need numbers of norm such as ${missing[0]}, and there are none here.` : ''}`
              : ways[0]?.length === 1
                ? `${showZ(d, z)} cannot be split. A factor would need a norm that divides ${norm}, and nothing suitable has one.`
                : d <= 2
                  ? 'One way only. With d = 1 or 2 that is true of every number on the board.'
                  : 'One way only, for this number. Keep looking: others on this board have more.'}
        </DemoCallout>
        <DemoNote>Factorisations that differ only by order, by a sign or by the unit i count as the same. The norm of a product is the product of the norms, so rings show which sizes of factor are possible.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
