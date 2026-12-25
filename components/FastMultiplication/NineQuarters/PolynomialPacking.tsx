'use client';

import Link from 'next/link';
import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { multiplyPolys, pack, type EpsPoly } from '@/lib/fast-multiplication/packing';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Board, Caption, Key } from '../shared/Kit';
import { INK } from '../shared/palette';

/** A polynomial in z, written out: 3 − z + 2z². */
function Poly({ c, shift = 0 }: { c: readonly number[]; shift?: number }) {
  const terms = c.map((v, i) => [v, i + shift] as const).filter(([v]) => v !== 0);
  if (!terms.length) return <span>0</span>;
  return (
    <span className="font-mono">
      {terms.map(([v, p], t) => {
        const size = Math.abs(v);
        const sign = v < 0 ? (t ? ' − ' : '−') : t ? ' + ' : '';
        const number = size === 1 && p > 0 ? '' : String(size);
        return (
          <span key={t}>
            {sign}
            {number}
            {p > 0 && 'z'}
            {p > 1 && <sup>{p}</sup>}
          </span>
        );
      })}
    </span>
  );
}

function EpsLine({ e }: { e: EpsPoly }) {
  return (
    <>
      <Poly c={e.plain} />
      {e.eps.some((x) => x) && (
        <span style={{ color: INK.b }}>
          {' '}+ ε(<Poly c={e.eps} />)
        </span>
      )}
    </>
  );
}

const A_LEN = 2;
const B_LEN = 2;

/**
 * Rafael Pass's form of the packing behind ω ≤ 9/4: c products of slightly longer polynomials, each carrying a small
 * extra piece times ε, give c + 1 ordinary products exactly, and one more product in the ε parts.
 */
export function PolynomialPacking() {
  const [c, setC] = useState(4);
  const [seed, setSeed] = useState(2);
  const data = useMemo(() => {
    const r = makeRandom(seed * 31 + c);
    const small = () => Math.floor(r() * 7) - 3;
    const A = Array.from({ length: A_LEN }, small);
    if (A.every((x) => !x)) A[0] = 1;
    const P = Array.from({ length: c + 1 }, () => Array.from({ length: B_LEN }, small));
    const Q = Array.from({ length: A_LEN + B_LEN - 1 }, small);
    return pack(A, P, Q);
  }, [c, seed]);
  const direct = data.P.map((p) => multiplyPolys(data.A, p));
  const allRight = data.recovered.every((r, j) => r.every((x, i) => x === (direct[j][i] ?? 0)));
  const qRight = multiplyPolys(data.A, data.Q).every((x, i) => x === data.aq[i]);

  return (
    <DemoFrame>
      <Board>
        <Caption>
          The task: multiply A by each of P<sub>0</sub> to P<sub>{c}</sub>, and also by Q. That is {c + 2} polynomial products. The packing does it with {c}.
        </Caption>
        <div className="grid gap-3 text-xs sm:grid-cols-2">
          <div className="space-y-1">
            <p style={{ color: INK.dim }}>Given</p>
            <p>
              <span style={{ color: INK.a }}>A</span> = <Poly c={data.A} />
            </p>
            {data.P.map((p, j) => (
              <p key={j}>
                P<sub>{j}</sub> = <Poly c={p} />
              </p>
            ))}
            <p>
              <span style={{ color: INK.b }}>Q</span> = <Poly c={data.Q} />
            </p>
          </div>
          <div className="space-y-1">
            <p style={{ color: INK.dim }}>
              The {c} products computed: A times E<sub>j</sub> = P<sub>j</sub> − zP<sub>j+1</sub> + εq<sub>j</sub>z<sup>{B_LEN}</sup>
            </p>
            {data.products.map((p, j) => (
              <p key={j}>
                <span style={{ color: INK.product }}>A·E<sub>{j}</sub></span> = <EpsLine e={p} />
              </p>
            ))}
          </div>
        </div>
        <div className="space-y-1 text-xs">
          <p style={{ color: INK.dim }}>Read off, and checked against multiplying directly</p>
          {data.recovered.map((r, j) => (
            <p key={j}>
              A·P<sub>{j}</sub> = <Poly c={r} /> {r.every((x, i) => x === (direct[j][i] ?? 0)) ? <span style={{ color: INK.c }}>✓</span> : <span style={{ color: INK.wrong }}>✗</span>}
            </p>
          ))}
          <p>
            <span style={{ color: INK.b }}>A·Q</span> = <Poly c={data.aq} /> <span style={{ color: qRight ? INK.c : INK.wrong }}>{qRight ? '✓' : '✗'}</span>
          </p>
        </div>
        <Key items={[[INK.product, 'the products actually computed'], [INK.b, 'the ε parts, which carry A·Q']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="c, the number of products" value={c} min={3} max={6} onValueChange={setC} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New polynomials</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={c} label="products computed" tone="violet" />
          <DemoStat value={c + 2} label="products obtained" />
          <DemoStat value={allRight && qRight ? 'exact' : 'wrong'} label="checked" tone={allRight && qRight ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout>
          Add up z<sup>j</sup>·A·E<sub>j</sub>: the middle terms cancel in pairs, leaving A·P<sub>0</sub> at the bottom, A·P<sub>{c}</sub> pushed up by z<sup>{c}</sup>, and εz<sup>{B_LEN}</sup>·A·Q. Then A·P<sub>1</sub>, A·P<sub>2</sub>, … follow one by one. {c}{' '}
          products did the work of {c + 2}.
        </DemoCallout>
        <DemoNote>
          Q is cut into its single coefficients q<sub>0</sub>, q<sub>1</sub>, …, one for each product, which is why c must be at least as long as A·Q. Exact arithmetic with ε means keeping two numbers for each coefficient, the plain part and
          the ε part. In the tensor language this is a degeneration, like the border rank of <Link href="/fast-multiplication/almost-is-good-enough" className="underline">Almost Is Good Enough</Link>.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
