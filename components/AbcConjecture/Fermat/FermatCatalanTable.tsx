'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { grouped } from '@/lib/abc/bigint';
import { checkCatalan, FERMAT_CATALAN, type CatalanSolution } from '@/lib/abc/fermat';
import { INK } from '../shared/canvas';

/**
 * The ten known solutions of x^p + y^q = z^r with 1/p + 1/q + 1/r < 1, each identity checked in
 * BigInt as the page loads, with the exponent sum and the quality of the abc triple it makes.
 */

const term = (base: string, exp: number, isOne: boolean) => (isOne ? '1' : `${base}^${exp}`);

export function FermatCatalanTable() {
  const rows = useMemo(() => FERMAT_CATALAN.map((s) => ({ s, check: checkCatalan(s) })), []);
  const [selected, setSelected] = useState(5);
  const { s, check } = rows[selected];

  return (
    <DemoFrame>
      <div className="overflow-x-auto p-4">
        <table className="w-full min-w-[520px] text-sm">
          <thead>
            <tr className="text-left text-xs text-muted-foreground">
              <th className="py-1 pr-2">#</th>
              <th className="py-1 pr-2">solution</th>
              <th className="py-1 pr-2">1/p + 1/q + 1/r</th>
              <th className="py-1 pr-2">quality</th>
              <th className="py-1">checked</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ s: r, check: c }, i) => (
              <tr
                key={i}
                onClick={() => setSelected(i)}
                className={`cursor-pointer border-t ${i === selected ? 'bg-primary/10' : 'hover:bg-muted/50'}`}
                aria-selected={i === selected}
              >
                <td className="py-1 pr-2 text-muted-foreground">{i + 1}</td>
                <td className="py-1 pr-2 font-mono">
                  <Equation s={r} />
                </td>
                <td className="py-1 pr-2 font-mono">{c.exponentSum.toFixed(3)}</td>
                <td className="py-1 pr-2 font-mono">{c.quality.toFixed(3)}</td>
                <td className="py-1" style={{ color: c.holds && c.coprime ? INK.hit : INK.rad }}>
                  {c.holds && c.coprime ? 'exact' : 'fails'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <DemoControls>
        <div className="space-y-1 rounded-lg border p-3 text-sm">
          <div className="text-xs text-muted-foreground">Solution {selected + 1}, multiplied out:</div>
          <div className="break-all font-mono">
            <span style={{ color: INK.a }}>{grouped(check.left)}</span>
          </div>
          <div className="break-all font-mono">
            + <span style={{ color: INK.b }}>{grouped(check.right)}</span>
          </div>
          <div className="break-all font-mono">
            = <span style={{ color: INK.c }}>{grouped(check.sum)}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={check.sum.toString().length} label="digits in z^r" />
          <DemoStat value={check.exponentSum.toFixed(4)} label="1/p + 1/q + 1/r" />
          <DemoStat value={grouped(check.rad)} label="rad(xyz)" tone="rose" />
          <DemoStat value={check.quality.toFixed(4)} label="abc quality" />
        </div>
        <CatalanCallout index={selected} s={s} q={check.quality} e={check.exponentSum} />
        <DemoNote>
          Every identity is multiplied out in exact BigInt arithmetic when the page loads. The quality is log z<sup>r</sup> / log rad(xyz), the
          quality of the abc triple x<sup>p</sup> + y<sup>q</sup> = z<sup>r</sup>. The list follows Darmon and Granville (1995) and Beukers (1998).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function Equation({ s }: { s: CatalanSolution }) {
  const isOne = s.x === '1';
  const pieces: [string, number | null][] = [
    [s.x, isOne ? null : s.p],
    [s.y, s.q],
    [s.z, s.r],
  ];
  return (
    <span className="whitespace-nowrap">
      {pieces.map(([base, exp], i) => (
        <React.Fragment key={i}>
          {i === 1 && ' + '}
          {i === 2 && ' = '}
          {base}
          {exp !== null && <sup>{exp}</sup>}
        </React.Fragment>
      ))}
    </span>
  );
}

function CatalanCallout({ index, s, q, e }: { index: number; s: CatalanSolution; q: number; e: number }) {
  if (index === 0)
    return (
      <DemoCallout tone="violet">
        1 + 2³ = 3², with 1 written as 1 to any power. It is also the only pair of consecutive perfect powers, Catalan’s conjecture,
        proved by Preda Mihăilescu in 2002. Its quality, {q.toFixed(4)}, makes it the first abc hit.
      </DemoCallout>
    );
  if (index >= 5)
    return (
      <DemoCallout tone="blue">
        {term(s.x, s.p, false)} + {term(s.y, s.q, false)} = {term(s.z, s.r, false)}, found by computer search. Since x<sup>p</sup>, y<sup>q</sup> and z<sup>r</sup> are
        all at most z<sup>r</sup>, rad(xyz) is at most (z<sup>r</sup>)<sup>1/p + 1/q + 1/r</sup>, so the quality is at least 1/{e.toFixed(4)} ={' '}
        {(1 / e).toFixed(4)}; here it is {q.toFixed(4)}. Every solution is a triple of quality bounded away from 1, which is why abc
        allows only finitely many.
      </DemoCallout>
    );
  return (
    <DemoCallout>
      A small solution with exponent sum {e.toFixed(4)}. It turns up in a search of perfect powers below 10⁵, which the next demo runs.
    </DemoCallout>
  );
}
