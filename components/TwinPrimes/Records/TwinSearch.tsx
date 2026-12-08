'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { digitCount, grouped } from '@/lib/abc/bigint';
import { TWIN_SEARCH_DEFAULT, createTwinSearch, runTwinSearchFor, type TwinSearch as Search } from '@/lib/twin-primes/proth';
import { INK, useCanvas, useChunkedLoop } from '../shared/canvas';

/**
 * Search for twin primes k·2ⁿ ± 1 the way PrimeGrid does: fix n, run through odd k, throw out every
 * k for which either number has a small prime factor, and test only the survivors.
 */

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const superscript = (n: number) => String(n).replace(/\d/g, (d) => SUPERSCRIPT[Number(d)]);

interface View {
  tried: number;
  sievedOut: number;
  tested: number;
  found: number[];
  k: number;
  done: boolean;
  /** The exponent and range this search was started with, which the sliders may since have changed. */
  n: number;
  kMax: number;
}

export function TwinSearch() {
  const [n, setN] = useState<number>(TWIN_SEARCH_DEFAULT.n);
  const [kMax, setKMax] = useState<number>(TWIN_SEARCH_DEFAULT.kMax);
  const ref0 = useRef<Search | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [running, setRunning] = useState(false);

  useChunkedLoop(
    (budget) => {
      const s = ref0.current;
      if (!s) return false;
      const more = runTwinSearchFor(s, budget);
      setView({ tried: s.tried, sievedOut: s.sievedOut, tested: s.tested, found: s.found.slice(), k: s.k, done: s.done, n: s.n, kMax: s.kMax });
      if (!more) setRunning(false);
      return more;
    },
    running,
    { budgetMs: 12 }
  );

  const start = () => {
    ref0.current = createTwinSearch(n, kMax);
    setView({ tried: 0, sievedOut: 0, tested: 0, found: [], k: 1, done: false, n: ref0.current.n, kMax: ref0.current.kMax });
    setRunning(true);
  };

  // Run the default search once, so the grid is never empty on arrival.
  useEffect(() => {
    start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      if (!view) return;
      const total = Math.ceil(view.kMax / 2);
      const cols = Math.ceil(Math.sqrt((total * width) / height));
      const rows = Math.ceil(total / cols);
      const cw = width / cols;
      const ch = height / rows;
      const doneCells = Math.min(total, Math.floor((view.k - 1) / 2));
      ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
      for (let i = 0; i < doneCells; i++) ctx.fillRect((i % cols) * cw, Math.floor(i / cols) * ch, Math.max(1, cw - 0.5), Math.max(1, ch - 0.5));
      for (const k of view.found) {
        const i = (k - 1) / 2;
        ctx.fillStyle = INK.twin;
        const s = Math.max(4, cw * 1.5);
        ctx.fillRect((i % cols) * cw - s / 3, Math.floor(i / cols) * ch - s / 3, s, s);
      }
    },
    [view]
  );

  const digits = digitCount(BigInt(1) << BigInt(n)) + Math.round(Math.log10(Math.max(1, kMax)) / 2);
  const kept = view && view.tried ? view.tested / view.tried : 0;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="h-[160px] w-full" role="img" aria-label="Every odd k searched, with twin primes marked" />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={view ? grouped(view.tried) : '—'} label="odd k tried" tone="cyan" />
          <DemoStat value={view ? `${(kept * 100).toFixed(1)}%` : '—'} label="survive the sieve (tested)" tone="cyan" />
          <DemoStat value={view ? view.found.length : '—'} label="twin pairs found" />
          <DemoStat value={`~${grouped(digits)}`} label="digits each" tone="cyan" />
        </div>
        <LabeledSlider label="exponent n" min={20} max={1000} step={1} value={n} onValueChange={setN} />
        <LabeledSlider label="try every odd k up to" min={1000} max={100_000} step={1000} value={kMax} displayValue={grouped(kMax)} onValueChange={setKMax} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={start} disabled={running}>
            <span>
              Search k·2<sup>{n}</sup> ± 1
            </span>
          </ActionButton>
          {running && <ActionButton onClick={() => setRunning(false)}>Stop</ActionButton>}
        </div>
        {view && view.found.length > 0 && (
          <div className="flex flex-wrap gap-1.5 font-mono text-xs">
            {view.found.slice(0, 12).map((k) => (
              <span key={k} className="rounded border px-1.5 py-0.5" style={{ borderColor: INK.twin, color: INK.twin }}>
                {k}·2<sup>{view.n}</sup> ± 1
              </span>
            ))}
          </div>
        )}
        <DemoCallout>
          {!view
            ? 'Choose an exponent and a range of k, and search.'
            : `${view.done ? 'Done' : 'Searching'}: of ${grouped(view.tried)} values of k, ${grouped(view.sievedOut)} were thrown out because k·2${superscript(view.n)} − 1 or k·2${superscript(view.n)} + 1 has a prime factor below 50,000, leaving ${grouped(view.tested)} to test. ${
                view.found.length
                  ? `${view.found.length} gave twin primes, the first at k = ${view.found[0]}.`
                  : view.done ? 'None gave twin primes.' : 'None has given twin primes yet.'
              } An odd number of this size is prime with chance about 2/log N, 1 in ${Math.round((view.n * Math.LN2) / 2)}; by Hardy–Littlewood both N − 1 and N + 1 are prime with chance about 4C₂/(log N)², 1 in ${grouped(Math.round((view.n * Math.LN2) ** 2 / 2.64))}.`}
        </DemoCallout>
        <DemoNote>
          The sieve uses the primes up to 50,000; survivors get the Riesel test for k·2ⁿ − 1 and, only if that passes, Proth’s test for k·2ⁿ + 1. Searches
          are capped at n = 1000 so a slice never takes more than a frame.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
