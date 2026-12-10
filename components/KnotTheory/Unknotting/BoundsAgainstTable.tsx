'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { type KnotRecord, diagramOf, knotsTo10, knotsTo12 } from '@/lib/knots/table';
import { bestLowerBound, fewestChanges, formatU } from '@/lib/knots/unknotting';
import { INK } from '../shared/palette';
import { Knot } from '../shared/Knot';

/**
 * Every knot in the table, squeezed between a lower bound (signature, τ, s from KnotInfo) and an upper
 * bound computed here (the fewest crossing changes on its KnotInfo diagram). Where they meet, u is
 * settled on the spot; where they do not, KnotInfo either knows the answer from other work or lists
 * only a range.
 */

type Kind = 'settled' | 'elsewhere' | 'open';
const KIND_COLOUR: Record<Kind, string> = { settled: INK.positive, elsewhere: INK.data, open: INK.open };
const KIND_LABEL: Record<Kind, string> = {
  settled: 'Bounds meet: settled here',
  elsewhere: 'Gap here, but KnotInfo knows u',
  open: 'KnotInfo gives only a range',
};
const KINDS: Kind[] = ['settled', 'elsewhere', 'open'];

interface Row {
  knot: KnotRecord;
  upper: number;
}

/** Milliseconds of searching per tick: an 11- or 12-crossing knot can take tens of milliseconds on its own. */
const TICK_MS = 25;

const listOr = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`);

export function BoundsAgainstTable() {
  const [rows, setRows] = useState<Row[]>([]);
  const [queue, setQueue] = useState<KnotRecord[]>(() => knotsTo10().slice(1));
  const [extended, setExtended] = useState(false);
  const [use, setUse] = useState({ signature: true, tau: false, rasmussen: false });
  const [picked, setPicked] = useState<{ n: number; kind: Kind } | null>(null);

  // Run the diagram search a chunk at a time so the page stays responsive.
  useEffect(() => {
    if (!queue.length) return;
    const t = window.setTimeout(() => {
      const t0 = performance.now();
      const done: Row[] = [];
      while (done.length < queue.length && performance.now() - t0 < TICK_MS) {
        const knot = queue[done.length];
        done.push({ knot, upper: fewestChanges(diagramOf(knot), { budget: 5000 }).changes?.length ?? Math.floor(knot.crossings / 2) });
      }
      setRows((r) => [...r, ...done]);
      setQueue((q) => q.slice(done.length));
    }, 0);
    return () => window.clearTimeout(t);
  }, [queue]);

  const extend = async () => {
    setExtended(true);
    const all = await knotsTo12();
    setQueue((q) => [...q, ...all.filter((k) => k.crossings >= 11)]);
  };

  const classify = useMemo(
    () => (r: Row): Kind => {
      if (Array.isArray(r.knot.unknotting)) return 'open';
      const lower = bestLowerBound({ signature: Math.abs(r.knot.signature) / 2, tau: Math.abs(r.knot.tau), rasmussen: Math.abs(r.knot.rasmussen) / 2 }, use);
      return lower === r.upper ? 'settled' : 'elsewhere';
    },
    [use],
  );

  const byN = useMemo(() => {
    const m = new Map<number, Record<Kind, Row[]>>();
    for (const r of rows) {
      const n = r.knot.crossings;
      if (!m.has(n)) m.set(n, { settled: [], elsewhere: [], open: [] });
      m.get(n)![classify(r)].push(r);
    }
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  }, [rows, classify]);

  const totals = useMemo(() => {
    const t: Record<Kind, number> = { settled: 0, elsewhere: 0, open: 0 };
    for (const [, g] of byN) for (const k of KINDS) t[k] += g[k].length;
    return t;
  }, [byN]);
  const total = rows.length;
  const busy = queue.length > 0;
  const lowerOnly = rows.filter((r) => !Array.isArray(r.knot.unknotting) && r.upper > (r.knot.unknotting as number)).map((r) => r.knot.name);
  const list = picked ? (byN.find(([n]) => n === picked.n)?.[1][picked.kind] ?? []) : [];


  return (
    <DemoFrame>
      <div className="p-4">
        <div className="space-y-1.5" role="img" aria-label="For each crossing number, the share of knots whose unknotting number the bounds settle">
          {byN.map(([n, g]) => {
            const count = KINDS.reduce((s, k) => s + g[k].length, 0);
            return (
              <div key={n} className="flex items-center gap-2">
                <span className="w-6 shrink-0 text-right font-mono text-xs text-muted-foreground">{n}</span>
                <div className="flex h-5 min-w-0 flex-1 gap-px overflow-hidden rounded">
                  {KINDS.filter((k) => g[k].length).map((k) => (
                    <button
                      key={k}
                      type="button"
                      title={`${n} crossings: ${g[k].length} of ${count}, ${KIND_LABEL[k].toLowerCase()}`}
                      aria-label={`${n} crossings: ${g[k].length} of ${count}, ${KIND_LABEL[k].toLowerCase()}`}
                      onClick={() => setPicked({ n, kind: k })}
                      className="h-full text-[10px] font-semibold text-black/70"
                      style={{
                        width: `${(100 * g[k].length) / count}%`,
                        background: KIND_COLOUR[k],
                        opacity: picked && (picked.n !== n || picked.kind !== k) ? 0.4 : 0.9,
                      }}
                    >
                      {g[k].length / count > 0.08 ? g[k].length : ''}
                    </button>
                  ))}
                </div>
                <span className="w-10 shrink-0 font-mono text-[10px] text-muted-foreground">{count}</span>
              </div>
            );
          })}
          {!byN.length && <div className="py-4 text-center text-xs text-muted-foreground">Searching…</div>}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {KINDS.map((k) => (
            <span key={k} className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: KIND_COLOUR[k] }} />
              {KIND_LABEL[k]}
            </span>
          ))}
          <span>Rows: crossing number, with the number of knots on the right. Click a bar to list its knots.</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 px-4 pb-4 sm:grid-cols-4">
        <DemoStat value={total} label={busy ? 'Knots searched so far' : 'Knots searched'} />
        <DemoStat value={totals.settled} label="Settled by these bounds" tone="emerald" />
        <DemoStat value={totals.elsewhere} label="Known from other work" tone="orange" />
        <DemoStat value={totals.open} label="Still a range" tone="violet" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Lower bounds</span>
          <ToggleButton pressed={use.signature} onPressedChange={(v) => setUse((u) => ({ ...u, signature: v }))}>
            Signature |σ|/2
          </ToggleButton>
          <ToggleButton pressed={use.tau} onPressedChange={(v) => setUse((u) => ({ ...u, tau: v }))}>
            Ozsváth–Szabó |τ|
          </ToggleButton>
          <ToggleButton pressed={use.rasmussen} onPressedChange={(v) => setUse((u) => ({ ...u, rasmussen: v }))}>
            Rasmussen |s|/2
          </ToggleButton>
          <ActionButton onClick={extend} disabled={extended}>
            {extended ? (busy ? `Searching 11 and 12 crossings… ${queue.length} left` : 'Searched to 12 crossings') : 'Extend to 12 crossings'}
          </ActionButton>
        </div>
        {picked && list.length > 0 && (
          <div className="max-h-40 overflow-y-auto rounded-md border border-border p-2 text-xs">
            <div className="mb-1 text-muted-foreground">
              {picked.n} crossings, {KIND_LABEL[picked.kind].toLowerCase()} ({list.length}): lower bound · fewest on its diagram · KnotInfo
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 sm:grid-cols-3">
              {list.slice(0, 60).map((r) => (
                <span key={r.knot.name} className="font-mono tabular-nums">
                  <Knot name={r.knot.name} />{' '}
                  {bestLowerBound({ signature: Math.abs(r.knot.signature) / 2, tau: Math.abs(r.knot.tau), rasmussen: Math.abs(r.knot.rasmussen) / 2 }, use)} · {r.upper} ·{' '}
                  {formatU(r.knot.unknotting)}
                </span>
              ))}
            </div>
            {list.length > 60 && <div className="mt-1 text-muted-foreground">and {list.length - 60} more</div>}
          </div>
        )}
        <DemoCallout>
          {!use.signature && !use.tau && !use.rasmussen ? (
            <>With no lower bound switched on, only knots whose diagram search finds 0 could be settled, and there are none. Switch a bound back on.</>
          ) : busy && total < 50 ? (
            <>Searching each knot’s diagram for the fewest crossing changes…</>
          ) : (
            <>
              Of {total} knots, the bounds settle {totals.settled}: for those, a lower bound from{' '}
              {listOr([use.signature && 'the signature', use.tau && 'τ', use.rasmussen && 's'].filter((x): x is string => Boolean(x)))} meets the fewest changes found on the
              diagram, so the unknotting number is proved in this demo. {totals.elsewhere} more are known from harder arguments, and {totals.open} are still open,
              with KnotInfo giving a range.{' '}
              {use.signature && !use.tau && !use.rasmussen
                ? 'Switch on τ and s: they help only for non-alternating knots, where they can beat the signature.'
                : 'For alternating knots τ and s are fixed by the signature, so the extra bounds only help with non-alternating ones.'}{' '}
              {lowerOnly.length === 1 ? (
                <>
                  In one case, <Knot name={lowerOnly[0]} />, the KnotInfo diagram needs more changes than the unknotting number.
                </>
              ) : lowerOnly.length > 1 ? (
                <>
                  In {lowerOnly.length} cases the KnotInfo diagram needs more changes than the unknotting number, starting with <Knot name={lowerOnly[0]} />.
                </>
              ) : null}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Lower bounds: |σ|/2, |τ| and |s|/2, using KnotInfo’s values; each bounds the four-genus, which is at most u. Upper bound: the fewest crossing changes that
          untie the knot’s KnotInfo diagram, searched here. Data: KnotInfo (Livingston and Moore).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
