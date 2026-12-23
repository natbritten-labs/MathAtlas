'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { thetaEntry } from '@/lib/poincare/exotic';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Where each version of the Poincaré conjecture stands (as of 23 December 2026): rows are dimensions, columns the
 * topological, piecewise-linear and smooth versions. Tap a cell for who settled it and when. The
 * smooth counts in dimensions 5, 6 and 7 come from the same Θₙ computation as the first demo. The two
 * dimension 4 cells changed in December 2026: two Lean proofs, sharing no code and both re-checked by
 * Andrew Sutherland (math.mit.edu/~drew/exotic4sphere), show that exotic 4-spheres exist. The
 * accompanying papers are not yet refereed, so the cells carry their own status, `lean`.
 */

type Status = 'true' | 'false' | 'lean' | 'mixed';
type Version = 'top' | 'pl' | 'smooth';

interface Cell {
  status: Status;
  short: string;
  detail: React.ReactNode;
}

const VERSIONS: { id: Version; label: string; question: string }[] = [
  { id: 'top', label: 'Topological', question: 'Is every homotopy sphere homeomorphic to the sphere?' },
  { id: 'pl', label: 'Piecewise linear', question: 'Is every PL homotopy sphere PL-homeomorphic to the sphere?' },
  { id: 'smooth', label: 'Smooth', question: 'Is every smooth homotopy sphere diffeomorphic to the standard sphere?' },
];

const theta = (n: number) => thetaEntry(n)?.order?.toString() ?? '—';

const ROWS: { dim: string; cells: Record<Version, Cell> }[] = [
  {
    dim: '1',
    cells: {
      top: { status: 'true', short: 'classical', detail: 'A closed connected curve is a circle. Nothing to prove beyond the classification of 1-manifolds.' },
      pl: { status: 'true', short: 'classical', detail: 'In dimension 1 the three versions say the same thing: there is one circle.' },
      smooth: { status: 'true', short: 'classical', detail: 'The circle has only one smooth structure.' },
    },
  },
  {
    dim: '2',
    cells: {
      top: {
        status: 'true',
        short: 'classical',
        detail: 'The classification of surfaces (nineteenth century, made rigorous in the early twentieth): a simply connected closed surface is a sphere.',
      },
      pl: { status: 'true', short: 'classical', detail: 'Every surface can be triangulated (Radó, 1925), in essentially one way, so the PL version is the same statement.' },
      smooth: { status: 'true', short: 'classical', detail: 'Every surface has exactly one smooth structure, so there are no exotic 2-spheres.' },
    },
  },
  {
    dim: '3',
    cells: {
      top: {
        status: 'true',
        short: 'Perelman 2003',
        detail:
          'Grigori Perelman, in three arXiv papers of 2002 and 2003, by Ricci flow with surgery, completing Hamilton’s programme. Checked in detail by 2006. The subject of this whole module.',
      },
      pl: {
        status: 'true',
        short: 'Perelman 2003',
        detail: 'Moise proved in 1952 that every 3-manifold can be triangulated, in essentially one way, so the PL version follows from the topological one.',
      },
      smooth: {
        status: 'true',
        short: 'Perelman 2003',
        detail: 'Each 3-manifold has exactly one smooth structure, a consequence of Moise’s work and later smoothing theory, so in dimension 3 all three versions agree: Θ₃ is trivial.',
      },
    },
  },
  {
    dim: '4',
    cells: {
      top: {
        status: 'true',
        short: 'Freedman 1982',
        detail:
          'Michael Freedman, 1982: a closed 4-manifold homotopy equivalent to S⁴ is homeomorphic to it. Part of his classification of simply connected closed topological 4-manifolds, for which he received the Fields Medal in 1986.',
      },
      pl: {
        status: 'lean',
        short: 'Lean, Dec 2026',
        detail: 'False, by the same Lean proofs as the smooth version. In dimension 4 the PL and smooth categories match (every PL 4-manifold has exactly one smooth structure), so this is the same question as the smooth one.',
      },
      smooth: {
        status: 'lean',
        short: 'Lean, Dec 2026',
        detail:
          'False, by computer-checked proof: exotic 4-spheres exist. Two Lean proofs that share no code, one posted by OpenAI on 4 December 2026 and one produced by Levent Alpöge at Anthropic and posted by Ciprian Manolescu on 7 December, were both re-checked independently by Andrew Sutherland. The accompanying papers are not yet refereed, and how many smooth 4-spheres there are is not settled by the Lean proofs. Before that, several candidates, such as some of the Cappell–Shaneson spheres, had turned out to be standard.',
      },
    },
  },
  {
    dim: '5',
    cells: {
      top: {
        status: 'true',
        short: 'Smale 1961',
        detail:
          'Stephen Smale (1961), for smooth and PL homotopy spheres of dimension 5 and up, by handle cancellation; the general topological case followed from Max Newman’s engulfing theorem (1966). Smale received the Fields Medal in 1966.',
      },
      pl: { status: 'true', short: 'Smale, Zeeman', detail: 'Smale (1961); Christopher Zeeman also proved the PL version in dimensions 5 and 6, and John Stallings in dimensions 7 and up.' },
      smooth: { status: 'true', short: 'Kervaire–Milnor 1963', detail: `Kervaire and Milnor (1963): |Θ₅| = ${theta(5)}, so the 5-sphere has only its standard smooth structure.` },
    },
  },
  {
    dim: '6',
    cells: {
      top: { status: 'true', short: 'Smale 1961', detail: 'The same theorems as in dimension 5 (Smale 1961; Newman 1966 for topological manifolds).' },
      pl: { status: 'true', short: 'Smale, Zeeman', detail: 'Smale (1961) and Zeeman.' },
      smooth: {
        status: 'true',
        short: 'Kervaire–Milnor 1963',
        detail: `Kervaire and Milnor (1963): |Θ₆| = ${theta(6)}. The stable homotopy group in dimension 6 has two elements, but the non-trivial one has Kervaire invariant one and so does not give a sphere.`,
      },
    },
  },
  {
    dim: '7',
    cells: {
      top: { status: 'true', short: 'Smale 1961', detail: 'Smale (1961), and Stallings (1960) by a different method. Every exotic 7-sphere is still a topological sphere.' },
      pl: { status: 'true', short: 'Smale, Stallings', detail: 'Smale (1961) and Stallings (1960).' },
      smooth: {
        status: 'false',
        short: 'Milnor 1956',
        detail: `False. John Milnor (1956) found smooth 7-manifolds that are homeomorphic to S⁷ but not diffeomorphic to it, built as 3-sphere bundles over the 4-sphere. Kervaire and Milnor (1963) counted them: |Θ₇| = ${theta(7)}. Milnor received the Fields Medal in 1962.`,
      },
    },
  },
  {
    dim: '8 and up',
    cells: {
      top: { status: 'true', short: 'Smale 1961', detail: 'True in every dimension from 5 up (Smale 1961; Newman 1966).' },
      pl: { status: 'true', short: 'Smale, Stallings', detail: 'True in every dimension from 5 up (Smale 1961; Stallings 1960).' },
      smooth: {
        status: 'mixed',
        short: 'mostly false',
        detail:
          'Decided dimension by dimension by the size of Θₙ, which needs the stable homotopy groups of spheres. It is false in most dimensions (all of 8 to 11 and 13 to 20, as the first demo shows) and true in a few, such as 12. Guozhen Wang and Zhouli Xu proved in 2017 that 61 is the last odd dimension with only one smooth sphere: in odd dimensions it holds exactly in 1, 3, 5 and 61.',
      },
    },
  },
];

const STATUS_STYLE: Record<Status, { colour: string; soft: string; word: string }> = {
  true: { colour: INK.good, soft: INK.goodSoft, word: 'true' },
  false: { colour: INK.bad, soft: INK.badSoft, word: 'false' },
  lean: { colour: INK.flow, soft: 'rgba(167, 139, 250, 0.14)', word: 'false (Lean)' },
  mixed: { colour: INK.bad, soft: 'rgba(248, 113, 113, 0.12)', word: 'depends on n' },
};

const NEXT: { id: string; title: string; detail: string }[] = [
  {
    id: 'brendle-schoen',
    title: 'The differentiable sphere theorem (Brendle and Schoen, 2009)',
    detail:
      'Simon Brendle and Richard Schoen used Ricci flow to prove that a closed manifold whose sectional curvatures are all positive and pinched within a factor of 4 (strictly quarter-pinched) is diffeomorphic to a sphere or a quotient of one. The topological version had been known since the 1960s; Ricci flow gave the smooth one.',
  },
  {
    id: 'agol',
    title: 'The virtual Haken conjecture (Agol, 2012)',
    detail:
      'Geometrisation says most 3-manifolds are hyperbolic. Ian Agol, building on work of Daniel Wise, proved in 2012 that every closed hyperbolic 3-manifold has a finite cover that contains an embedded incompressible surface, and indeed one that fibres over the circle. It answered several of the questions Thurston posed about hyperbolic 3-manifolds in 1982.',
  },
];

export function WhereEachVersionStands() {
  const [sel, setSel] = useState<{ row: number; version: Version }>({ row: 3, version: 'smooth' });
  const [next, setNext] = useState<string | null>(null);
  const row = ROWS[sel.row];
  const cell = row.cells[sel.version];
  const version = VERSIONS.find((v) => v.id === sel.version)!;
  const style = STATUS_STYLE[cell.status];
  const nextItem = NEXT.find((x) => x.id === next) ?? null;

  return (
    <DemoFrame>
      <div className="space-y-4 p-3 sm:p-4">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[320px] border-separate border-spacing-1 text-sm">
            <thead>
              <tr>
                <th className="w-16 text-left text-xs font-medium text-muted-foreground">dimension</th>
                {VERSIONS.map((v) => (
                  <th key={v.id} className="text-center text-xs font-semibold text-foreground">
                    {v.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r, i) => (
                <tr key={r.dim}>
                  <th scope="row" className="text-left font-mono text-sm text-foreground">
                    {r.dim}
                  </th>
                  {VERSIONS.map((v) => {
                    const c = r.cells[v.id];
                    const st = STATUS_STYLE[c.status];
                    const active = sel.row === i && sel.version === v.id;
                    return (
                      <td key={v.id} className="p-0">
                        <button
                          type="button"
                          onClick={() => setSel({ row: i, version: v.id })}
                          aria-pressed={active}
                          aria-label={`Dimension ${r.dim}, ${v.label.toLowerCase()} version: ${st.word}, ${c.short}`}
                          className="w-full rounded-md px-1 py-1.5 text-center leading-tight transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          style={{
                            background: st.soft,
                            border: `${active ? 2 : 1}px solid ${active ? INK.accent : st.colour}`,
                            color: INK.text,
                          }}
                        >
                          <span className="block text-[11px] font-semibold" style={{ color: st.colour }}>
                            {st.word}
                          </span>
                          <span className="block text-[10px] text-muted-foreground">{c.short}</span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-lg border p-3 text-sm" style={{ borderColor: style.colour, background: style.soft }}>
          <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
            <strong className="text-foreground">
              Dimension {row.dim}, {version.label.toLowerCase()} version
            </strong>
            <span className="text-xs font-semibold" style={{ color: style.colour }}>
              {style.word}
            </span>
          </div>
          <p className="mb-2 text-xs text-muted-foreground">{version.question}</p>
          <p className="text-foreground">{cell.detail}</p>
        </div>

        <Legend>
          <Key colour={INK.good}>true</Key>
          <Key colour={INK.bad}>false</Key>
          <Key colour={INK.flow}>false, by a Lean proof not yet refereed</Key>
        </Legend>

        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-foreground">What Perelman’s methods did next</h4>
          <div className="flex flex-wrap gap-2">
            {NEXT.map((x) => (
              <button
                key={x.id}
                type="button"
                onClick={() => setNext(next === x.id ? null : x.id)}
                aria-pressed={next === x.id}
                className="rounded-md border px-3 py-2 text-left text-xs text-foreground transition-colors"
                style={{ borderColor: next === x.id ? INK.accent : INK.grid, background: next === x.id ? INK.accentSoft : 'transparent' }}
              >
                {x.title}
              </button>
            ))}
          </div>
          {nextItem && <DemoCallout>{nextItem.detail}</DemoCallout>}
        </div>

        <DemoNote>
          Tap any cell for who settled it and when. A homotopy sphere is a closed manifold with the same homotopy groups as a sphere; the three versions differ in what
          “the same as the sphere” means. Status as of 23 December 2026.
        </DemoNote>
      </div>
    </DemoFrame>
  );
}
