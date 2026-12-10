'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import {
  decode,
  directionName,
  directions,
  evalPoly2,
  formatPoly2,
  fullLines,
  greedyComplete,
  linesInDirection,
  monomialCount,
  topPart,
  vanishingDirections,
  vanishingPolynomial,
} from '@/lib/kakeya/finite-field';
import { INK, disc, pointerPos, useCanvas } from '../shared/canvas';
import { drawLayers, fieldLayout } from './fieldGrid';

/**
 * Dvir's argument on a set S ⊆ 𝔽_q² chosen by the reader: find a nonzero polynomial of degree
 * ≤ q − 1 vanishing on S by Gaussian elimination mod q, take its top-degree part, and check that S
 * has no full line in any direction where that part is nonzero.
 */

/** k distinct numbers from 0, …, n − 1, from a seed. */
function sample(n: number, k: number, seed: number): number[] {
  let s = (seed * 2654435761) >>> 0 || 1;
  const rand = () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
  const all = [...Array(n).keys()];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all.slice(0, k).sort((a, b) => a - b);
}

const randomSet = (q: number, k: number, seed: number) => sample(q * q, k, seed);

export function DvirProof() {
  const [q, setQ] = useState(5);
  const [S, setS] = useState<number[]>(() => [...linesInDirection([1, 1], 5)[0], ...linesInDirection([0, 1], 5)[2]].filter((p, i, a) => a.indexOf(p) === i));
  const [seed, setSeed] = useState(1);
  const limit = monomialCount(q - 1);

  const result = useMemo(() => vanishingPolynomial(S, q), [S, q]);
  const P = result.poly;
  const H = useMemo(() => (P ? topPart(P) : null), [P]);
  const dirs = useMemo(() => directions(q, 2), [q]);
  const set = useMemo(() => new Set(S), [S]);
  const badDirs = useMemo(() => (H ? vanishingDirections(H, q) : []), [H, q]);
  const isBad = (d: readonly number[]) => badDirs.some((b) => b[0] === d[0] && b[1] === d[1]);
  const full = useMemo(() => dirs.map((d) => fullLines(set, d, q)), [dirs, set, q]);
  const zeros = useMemo(() => {
    if (!P) return new Set<number>();
    const z = new Set<number>();
    for (let p = 0; p < q * q; p++) {
      const [x, y] = decode(p, q, 2);
      if (evalPoly2(P, x, y, q) === 0) z.add(p);
    }
    return z;
  }, [P, q]);
  const vanishesOnS = P ? S.every((p) => zeros.has(p)) : false;
  const fullLinePoints = useMemo(() => {
    const out = new Set<number>();
    full.forEach((idx, i) => idx.forEach((j) => linesInDirection(dirs[i], q)[j].forEach((p) => out.add(p))));
    return out;
  }, [full, dirs, q]);
  // With no vanishing polynomial the theorem says nothing, so nothing can violate it.
  const violations = !P ? 0 : dirs.filter((d, i) => !isBad(d) && full[i].length > 0).length;

  const ref = useCanvas(
    (ctx, width, height) => {
      const L = fieldLayout(width, height, q, 2);
      drawLayers(ctx, L);
      const r = Math.max(3, Math.min(10, L.step * 0.28));
      for (let p = 0; p < q * q; p++) {
        const [x, y] = L.centre(p);
        if (set.has(p)) disc(ctx, x, y, r, INK.field);
        else disc(ctx, x, y, Math.max(1.5, r * 0.35), INK.muted);
        if (zeros.has(p) && !set.has(p)) {
          ctx.strokeStyle = INK.field;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, 2 * Math.PI);
          ctx.stroke();
        }
        if (fullLinePoints.has(p)) {
          ctx.strokeStyle = INK.needle;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, r + 3.5, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
      ctx.fillStyle = INK.dim;
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('(0, 0)', L.layers[0].x, L.layers[0].y + L.layers[0].size + 12);
    },
    [q, set, zeros, fullLinePoints]
  );

  const toggle = (p: number) => {
    if (p < 0) return;
    setS((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p].sort((a, b) => a - b)));
  };

  const switchQ = (nq: number) => {
    setQ(nq);
    setS(randomSet(nq, monomialCount(nq - 1) - 1, seed));
  };

  const kakeyaMinus = () => {
    // A greedy Kakeya set, thinned at random until it has fewer than C(q + 1, 2) points.
    const ds = directions(q, 2);
    const choice = greedyComplete(new Array(ds.length).fill(-1), q, 2);
    const pts = [...new Set(choice.flatMap((j, i) => linesInDirection(ds[i], q)[j]))];
    const keep = sample(pts.length, Math.min(pts.length, limit - 1), seed).map((i) => pts[i]);
    setS(keep.sort((a, b) => a - b));
    setSeed((s) => s + 1);
  };

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
        <canvas
          ref={ref}
          className="h-[320px] w-full cursor-pointer rounded"
          role="img"
          aria-label={`A set S of ${S.length} points in F_${q}^2; extra zeros of the polynomial are ringed, and full lines contained in S are ringed in fuchsia`}
          onClick={(e) => {
            const [x, y] = pointerPos(e);
            toggle(fieldLayout(e.currentTarget.clientWidth, e.currentTarget.clientHeight, q, 2).hit(x, y));
          }}
        />
        <div className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={S.length} label="points in S" tone="teal" alarming={S.length >= limit} />
            <DemoStat value={limit} label={`monomials of degree ≤ ${q - 1}`} />
          </div>
          <div>
            <div className="text-xs text-muted-foreground">1. A polynomial vanishing on S, of lowest degree</div>
            <div className="break-words font-mono text-sm" style={{ color: INK.field }}>
              {P ? `P = ${formatPoly2(P)}` : 'none of degree ≤ ' + (q - 1)}
            </div>
            {P && (
              <div className="text-xs text-muted-foreground">
                degree {result.degree}; {result.unknowns} unknowns, {result.equations} equations, rank {result.rank}; P = 0 on all of S: {vanishesOnS ? 'yes' : 'no'}
              </div>
            )}
          </div>
          {H && (
            <div>
              <div className="text-xs text-muted-foreground">2. Its top-degree part</div>
              <div className="break-words font-mono text-sm">H = {formatPoly2(H)}</div>
            </div>
          )}
          {H && (
            <div>
              <div className="text-xs text-muted-foreground">3. Directions v with H(v) = 0, and full lines of S in each direction</div>
              <div className="mt-1 flex flex-wrap gap-1">
                {dirs.map((d, i) => {
                  const bad = isBad(d);
                  const colour = bad ? INK.open : full[i].length ? INK.gap : INK.proved;
                  return (
                    <span key={i} className="rounded border px-1.5 py-0.5 font-mono text-[11px]" style={{ borderColor: colour, color: colour }} title={directionName(d)}>
                      {d[0] === 0 ? '∞' : d[1]}
                      {full[i].length ? ` ·${full[i].length}` : ''}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">q =</span>
          <OptionGroup
            aria-label="Field size"
            options={[
              { value: 5, label: '5' },
              { value: 7, label: '7' },
            ]}
            value={q}
            onValueChange={switchQ}
          />
          <ActionButton
            primary
            onClick={() => {
              setS(randomSet(q, limit - 1, seed));
              setSeed((s) => s + 1);
            }}
          >
            Random {limit - 1} points
          </ActionButton>
          <ActionButton onClick={kakeyaMinus}>A Kakeya set, thinned</ActionButton>
          <ActionButton
            onClick={() => setS([...new Set([...linesInDirection([1, 2 % q], q)[1], ...linesInDirection([1, 0], q)[q - 1], ...linesInDirection([0, 1], q)[0]])].sort((a, b) => a - b))}
          >
            Three full lines
          </ActionButton>
          <ActionButton onClick={() => setS([])} disabled={!S.length}>
            Clear
          </ActionButton>
        </div>
        <Legend>
          <Key colour={INK.field}>S, and other zeros of P (rings)</Key>
          <Key colour={INK.needle}>full lines inside S</Key>
          <Key colour={INK.open}>H(v) = 0: a line in direction v is allowed</Key>
          <Key colour={INK.proved}>H(v) ≠ 0: no full line possible</Key>
        </Legend>
        <DvirCallout
          q={q}
          size={S.length}
          limit={limit}
          found={!!P}
          degree={result.degree}
          bad={badDirs.length}
          total={dirs.length}
          fullDirs={full.filter((f) => f.length).length}
          violations={violations}
        />
        <DemoNote>
          Click points to add or remove them. The unknowns are the coefficients of the monomials xⁱyʲ with i + j ≤ d, and each point of S gives one linear equation
          mod q; degrees d = 0, 1, … are tried until the system has a nonzero solution, found by Gaussian elimination mod q. Since every exponent is below q, a
          nonzero coefficient vector is a nonzero function. The chips list the q + 1 directions by slope (∞ for vertical), with the number of full lines of S in
          each, checked by brute force.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function DvirCallout({
  q,
  size,
  limit,
  found,
  degree,
  bad,
  total,
  fullDirs,
  violations,
}: {
  q: number;
  size: number;
  limit: number;
  found: boolean;
  degree: number;
  bad: number;
  total: number;
  fullDirs: number;
  violations: number;
}) {
  if (violations > 0)
    return <DemoCallout tone="rose">A full line where H is nonzero: this should be impossible, and indicates an error.</DemoCallout>;
  if (size >= limit && !found)
    return (
      <DemoCallout tone="violet">
        S has {size} points, at least the {limit} coefficients a polynomial of degree ≤ {q - 1} has, and no nonzero one vanishes on it. The argument starts from
        counting: more unknowns than equations guarantees a solution. With {limit} or more points that guarantee is gone, which is why the theorem says “fewer than{' '}
        {limit}” and why every Kakeya set must have at least {limit} points.
      </DemoCallout>
    );
  if (size >= limit)
    return (
      <DemoCallout tone="violet">
        S has {size} points, so the counting no longer guarantees a polynomial; this S happens to have one anyway, of degree {degree}. The rest of the argument still
        applies to it: at most {degree} directions can carry a full line.
      </DemoCallout>
    );
  if (size === 0)
    return (
      <DemoCallout>
        With S empty, P = 1 works. Click points, or try a preset, and watch the polynomial and the directions change.
      </DemoCallout>
    );
  return (
    <DemoCallout tone="emerald">
      {size} points, fewer than {limit} coefficients, so a polynomial of degree {degree} ≤ {q - 1} vanishing on S was bound to exist. On any line inside S it would
      be a polynomial of degree {degree} in one variable with q = {q} zeros, so it vanishes on the line, and its leading coefficient H(v) is zero. H has degree{' '}
      {degree}, so it vanishes in at most {degree} of the {total} directions (here {bad}). S has full lines in {fullDirs} direction{fullDirs === 1 ? '' : 's'}, all
      among those {bad}: it cannot be a Kakeya set.
    </DemoCallout>
  );
}
