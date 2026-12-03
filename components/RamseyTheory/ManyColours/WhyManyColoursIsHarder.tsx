'use client';

import React, { useState } from 'react';
import { edgeCount } from '@/lib/ramsey/colouring';
import { RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * Adding a colour does not make the problem easier. Three short reasons, and a
 * dial to feel the first of them.
 */

const N = 17;
const EDGES = edgeCount(N);
/** 16^(1/3): the per-colour rate of the best blow-up in this module. */
const CONSTRUCTION_RATE = Math.pow(16, 1 / 3);

function PowerOfTen({ log10 }: { log10: number }) {
  if (log10 < 6) return <><MathText>{Math.round(10 ** log10).toLocaleString()}</MathText></>;
  const exponent = Math.floor(log10);
  return (
    <>
      <MathText>{(10 ** (log10 - exponent)).toFixed(1)}</MathText> × 10<sup>{exponent}</sup>
    </>
  );
}

export function WhyManyColoursIsHarder() {
  const [k, setK] = useState(3);

  const searchSpace = EDGES * Math.log10(k);
  const previousSpace = EDGES * Math.log10(k - 1);

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="flex items-center gap-3">
        <label className="text-xs text-muted-foreground shrink-0">colours k</label>
        <RangeInput
          min={2}
          max={8}
          value={k}
          onChange={(e) => setK(parseInt(e.target.value, 10))}
          className="flex-1"
          aria-label="Number of colours"
        />
        <span className="text-xs font-mono text-muted-foreground w-8 text-right">
          {k}
        </span>
      </div>

      {/* One added colour: what each side gains. */}
      <div className="rounded-lg bg-[#12070c] p-4 space-y-3">
        <div className="text-[10px] uppercase tracking-wide text-white/50">
          What the {k}th colour buys each side
        </div>
        {[
          {
            label: 'ceiling, ×k',
            factor: k,
            colour: '#fbbf24',
            note: 'the greedy argument loses a whole factor of k per colour',
          },
          {
            label: `floor, ×${CONSTRUCTION_RATE.toFixed(2)}`,
            factor: CONSTRUCTION_RATE,
            colour: '#f43f5e',
            note: 'the best blow-up here gains 16 vertices for 3 colours, and no more',
          },
        ].map((row) => (
          <div key={row.label} className="space-y-1">
            <div className="flex justify-between text-[11px] font-mono">
              <span style={{ color: row.colour }}><MathText>{row.label}</MathText></span>
              <span className="text-white/60">×<MathText>{row.factor.toFixed(2)}</MathText></span>
            </div>
            <div className="h-2.5 rounded-full bg-white/5 overflow-hidden">
              <div
                className="h-full rounded-full transition-[width] duration-300"
                style={{
                  width: `${(row.factor / 8) * 100}%`,
                  backgroundColor: row.colour,
                }}
              />
            </div>
            <p className="text-[10px] text-white/40"><MathText>{row.note}</MathText></p>
          </div>
        ))}
        <p className="text-[11px] text-white/60">
          One side compounds a growing factor, the other compounds a fixed one.
          That is the whole shape of the problem, and no amount of cleverness
          about a single colour changes it.
        </p>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        <div className="rounded-lg bg-muted/50 p-3 space-y-1">
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
            More room to dodge
          </div>
          <div className="font-mono text-xs text-module">
            {k}
            <sup>{EDGES}</sup> = <PowerOfTen log10={searchSpace} />
          </div>
          <p className="text-[11px] text-foreground/80">
            Colourings of K<sub>{N}</sub> on {k} colours. Going from {k - 1} to {k} colours
            multiplies the adversary&rsquo;s options by{' '}
            <PowerOfTen log10={searchSpace - previousSpace} />, and every one of
            them is a fresh way to hide the triangle you are hunting.
          </p>
        </div>

        <div className="rounded-lg bg-muted/50 p-3 space-y-1">
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
            All fronts at once
          </div>
          <p className="text-[11px] text-foreground/80">
            A construction has to keep {k} colour classes triangle-free
            simultaneously, and the classes partition the same edge set. Fixing a
            triangle in one class means moving an edge into another, where it may
            close a triangle there. There is no local repair — the classes have to
            be designed together, which is why the successful constructions come
            from algebra rather than from search.
          </p>
        </div>

        <div className="rounded-lg bg-primary/10 p-3 space-y-1">
          <div className="text-[10px] uppercase tracking-wide text-module">
            Nothing to recurse on
          </div>
          <p className="text-[11px] text-foreground/80">
            Two colours have R(3,3) = 6 to build from. Three have R(3,3,3) = 17.
            Four have nothing — no exact value has ever been established past
            three colours, so a recursion that wants R<sub>k−1</sub>(3) as input
            is working from a range rather than a number, and the uncertainty
            compounds along with everything else.
          </p>
        </div>
      </div>
    </div>
  );
}
