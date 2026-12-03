'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { formatBig } from '@/lib/set-theory/counting';
import { cwAncestors, cwAt, cwBreadthFirst, cwLocate, gcd, newmanNext, rationalIndex, sternUpTo, type Frac } from '@/lib/set-theory/countable';
import { INK, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useWalk } from './useWalk';

/**
 * Demo 3, "Every fraction, exactly once": the Calkin–Wilf tree. Each a/b has children a/(a + b) and
 * (a + b)/b. Play / Step fills in the breadth-first list 1, 1/2, 2, 1/3, 3/2, 2/3, 3, … with each
 * fraction lit where it sits in the tree, and Newman's formula and Stern's sequence produce the same
 * next term with no tree at all. Typing a fraction (or tapping a node or a list entry) climbs from it
 * to the root by subtracting the smaller part from the larger, and gives its exact place in the list.
 */

const DEPTH = 5;
const NODES = 2 ** (DEPTH + 1) - 1;
const H = 340;
const TOP = 30;
const ROW = 52;
/** The tree is laid out at least this wide and scaled down to fit narrower boxes. */
const LAYOUT_W = 900;
/** Below this the canvas stops shrinking and scrolls sideways instead, so labels stay readable. */
const MIN_W = 720;
const scaleFor = (width: number) => Math.min(1, width / LAYOUT_W);
const CHAIN = 40;

const nodePos = (n: number, width: number): [number, number] => {
  const d = 31 - Math.clz32(n);
  const i = n - 2 ** d;
  return [((i + 0.5) / 2 ** d) * (width - 16) + 8, TOP + d * ROW];
};

const fracText = ([a, b]: Frac) => (b === 1 ? String(a) : `${a}/${b}`);
const signedText = (p: number, q: number) => (p < 0 ? `−${fracText([-p, q])}` : fracText([p, q]));

type Parsed = { p: number; q: number; note: string | null } | { error: string };

function parse(text: string): Parsed {
  const m = /^\s*([−–-]?)\s*(\d{1,15})\s*(?:\/\s*(\d{1,15}))?\s*$/.exec(text);
  if (!m) return { error: 'Type a fraction such as 355/113, or a whole number, with up to 15 digits in each part.' };
  let p = Number(m[2]);
  let q = m[3] === undefined ? 1 : Number(m[3]);
  if (q === 0) return { error: 'A denominator of 0 does not name a number.' };
  if (!Number.isSafeInteger(p) || !Number.isSafeInteger(q)) return { error: 'That is too large to handle exactly; use at most 15 digits in each part.' };
  if (m[1] && p !== 0) p = -p;
  const d = gcd(p, q);
  const note = d > 1 ? `${signedText(p, q)} is not in lowest terms: it is the same number as ${signedText(p / d, q / d)}, so that is what the list holds.` : null;
  p /= d;
  q /= d;
  return { p, q, note };
}

/** "about 10^k" in real markup, for positions too long to print. */
function About({ log10 }: { log10: number }) {
  return (
    <>
      about 10<sup>{formatBig(Math.floor(log10))}</sup>
    </>
  );
}

export function CalkinWilf() {
  const walk = useWalk(NODES, 7, 2.5);
  const [typed, setTyped] = useState('355/113');

  const list = useMemo(() => cwBreadthFirst(NODES + 1), []);
  const stern = useMemo(() => sternUpTo(NODES + 2), []);
  const parsed = useMemo(() => parse(typed), [typed]);
  const loc = useMemo(() => ('p' in parsed && parsed.p !== 0 ? cwLocate(Math.abs(parsed.p), parsed.q) : null), [parsed]);
  const chain = useMemo(() => ('p' in parsed && parsed.p !== 0 ? cwAncestors(Math.abs(parsed.p), parsed.q, CHAIN) : []), [parsed]);

  // The nodes on the typed fraction's path inside the drawn tree, root first.
  const pathNodes = useMemo(() => {
    if (!loc) return [];
    const nodes = [1];
    let n = 1;
    for (const { dir, count } of loc.runs)
      for (let i = 0; i < count && nodes.length <= DEPTH; i++) {
        n = 2 * n + (dir === 'R' ? 1 : 0);
        nodes.push(n);
      }
    return nodes;
  }, [loc]);
  const onPath = useMemo(() => new Set(pathNodes), [pathNodes]);

  const ref = useCanvas(
    (ctx, cssWidth) => {
      const s = scaleFor(cssWidth);
      const width = cssWidth / s;
      ctx.save();
      ctx.scale(s, s);
      // Edges first.
      for (let n = 2; n <= NODES; n++) {
        const [x0, y0] = nodePos(n >> 1, width);
        const [x1, y1] = nodePos(n, width);
        const hi = onPath.has(n) && onPath.has(n >> 1);
        ctx.strokeStyle = hi ? INK.good : INK.grid;
        ctx.lineWidth = hi ? 2.5 : 1;
        ctx.beginPath();
        ctx.moveTo(x0, y0 + 9);
        ctx.lineTo(x1, y1 - 9);
        ctx.stroke();
      }
      const [rx0, ry0] = nodePos(1, width);
      const [lx, ly] = nodePos(2, width);
      const [rx, ry] = nodePos(3, width);
      label(ctx, 'a/(a + b)', (rx0 + lx) / 2 - 20, (ry0 + ly) / 2, INK.muted, 'right');
      label(ctx, '(a + b)/b', (rx0 + rx) / 2 + 20, (ry0 + ry) / 2, INK.muted, 'left');

      // Nodes.
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let n = 1; n <= NODES; n++) {
        const [x, y] = nodePos(n, width);
        const d = 31 - Math.clz32(n);
        const listed = n <= walk.step;
        const current = n === walk.step;
        const text = fracText(list[n - 1]);
        ctx.font = `${current ? 'bold ' : ''}${d >= 5 ? 10 : 12}px ui-monospace, monospace`;
        const w = ctx.measureText(text).width + 6;
        ctx.fillStyle = current ? INK.result : listed ? INK.resultSoft : INK.panel;
        ctx.fillRect(x - w / 2, y - 9, w, 18);
        if (onPath.has(n)) {
          ctx.strokeStyle = INK.good;
          ctx.lineWidth = 2;
          ctx.strokeRect(x - w / 2, y - 9, w, 18);
        }
        ctx.fillStyle = current ? INK.background : listed ? INK.text : INK.muted;
        ctx.fillText(text, x, y + 0.5);
      }
      ctx.textBaseline = 'alphabetic';
      // A deep path carries on below the drawn tree.
      if (loc && loc.depth > DEPTH) {
        const [x, y] = nodePos(pathNodes[pathNodes.length - 1], width);
        ctx.strokeStyle = INK.good;
        ctx.setLineDash([3, 4]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y + 10);
        ctx.lineTo(x, y + 30);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, `${formatBig(loc.depth - DEPTH)} more steps down`, x, y + 42, INK.good, 'center');
      }
      ctx.restore();
    },
    [walk.step, onPath, loc, pathNodes],
  );

  const tap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cssWidth = e.currentTarget.getBoundingClientRect().width;
    const s = scaleFor(cssWidth);
    const width = cssWidth / s;
    const [cx, cy] = pointerPos(e);
    const px = cx / s;
    const py = cy / s;
    let best = 0;
    let bestD = 22;
    for (let n = 1; n <= NODES; n++) {
      const [x, y] = nodePos(n, width);
      const dist = Math.hypot(px - x, (py - y) * 1.5);
      if (dist < bestD) {
        bestD = dist;
        best = n;
      }
    }
    if (best) setTyped(fracText(list[best - 1]));
  };

  const k = walk.step;
  const x = list[k - 1];
  const next = x ? newmanNext(x) : null;
  const floor = x ? Math.floor(x[0] / x[1]) : 0;

  let positionView: React.ReactNode = '—';
  let positionNote = '';
  let check: string | null = null;
  if (loc) {
    if (loc.position !== null) {
      const digits = loc.position.toString().length;
      positionView = digits <= 40 ? formatBig(loc.position) : <About log10={digits - 1} />;
      positionNote = digits <= 40 ? `its place n in the list, counting 1/1 as number 1` : `its place: an exact number with ${formatBig(digits)} digits`;
      if (loc.position <= BigInt(2 ** 50)) {
        const back = cwAt(Number(loc.position));
        check = `Reading n = ${formatBig(loc.position)} in binary as a path (after the leading 1, each 0 a left step and each 1 a right step) leads back to ${fracText(back)}.`;
      }
    } else {
      positionView = <About log10={loc.depth * Math.log10(2)} />;
      positionNote = `its place: between 2^${loc.depth} and 2^${loc.depth + 1}`;
    }
  }
  const signed = 'p' in parsed ? rationalIndex(parsed.p, parsed.q) : null;
  const runs = loc?.runs.map((r) => `${formatBig(r.count)} ${r.dir === 'R' ? 'right' : 'left'}`).join(', ');

  return (
    <DemoFrame>
      <div className="overflow-x-auto" style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="block w-full cursor-pointer"
          style={{ height: H, minWidth: MIN_W }}
          onPointerDown={tap}
          role="img"
          aria-label={`The Calkin–Wilf tree to depth ${DEPTH}, rooted at 1/1. ${k} fractions of the breadth-first list lit so far.${loc ? ` The path of ${'p' in parsed ? signedText(Math.abs(parsed.p), parsed.q) : ''} is highlighted.` : ''}`}
        />
      </div>
      <DemoControls>
        <SimButtons running={walk.running} onToggle={walk.toggle} onStep={walk.stepOnce} onReset={walk.reset} />
        <div className="flex max-h-28 flex-wrap gap-1 overflow-y-auto" aria-label="The breadth-first list so far">
          {list.slice(0, k).map((f, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setTyped(fracText(f))}
              aria-label={`Number ${i + 1} in the list: ${fracText(f)}. Find its path.`}
              className={`rounded px-1.5 py-0.5 font-mono text-xs ${i === k - 1 ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground hover:bg-muted/70'}`}
            >
              {fracText(f)}
            </button>
          ))}
          {k === 0 && <span className="text-sm text-muted-foreground">Press Play or Step to fill in the list.</span>}
        </div>
        {x && next && (
          <DemoCallout>
            Number {k} is x = {fracText(x)}. Without the tree: Newman’s formula gives the next one as 1/(2⌊x⌋ − x + 1) = 1/(2·{floor} − {fracText(x)} + 1) ={' '}
            <strong>{fracText(next)}</strong>
            {k < list.length ? (fracText(list[k]) === fracText(next) ? ', the next fraction in the tree’s list.' : '.') : '.'} And Stern’s sequence agrees: s({k})/s(
            {k + 1}) = {stern[k]}/{stern[k + 1]}.
          </DemoCallout>
        )}
        <label className="flex flex-wrap items-center gap-2 text-sm">
          <span>Find a fraction:</span>
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            className="w-40 rounded-md border bg-background px-2 py-1 font-mono text-sm"
            aria-label="A fraction to find in the list, such as 355/113"
          />
        </label>
        {'error' in parsed ? (
          <DemoNote>{parsed.error}</DemoNote>
        ) : (
          <div className="space-y-3">
            {parsed.note && <DemoNote>{parsed.note}</DemoNote>}
            {parsed.p === 0 ? (
              <DemoCallout>0 is not positive, so it is not in the tree; in the list of all of ℚ it comes first, as r₀ = 0.</DemoCallout>
            ) : (
              <>
                <DemoCallout tone="emerald">
                  <span className="break-words">
                    Climbing to the root, subtract the smaller part from the larger each time:{' '}
                    {chain.map(fracText).join(' → ')}
                    {loc && loc.depth + 1 > chain.length ? (loc.depth === chain.length ? ' → 1' : ` → … (${formatBig(loc.depth - chain.length)} more) → 1`) : ''}. That is Euclid’s algorithm, and it always ends at
                    1/1 because the parts have no common factor. Read downwards, the path from 1/1 is: {runs || 'none, it is the root'}.
                  </span>
                </DemoCallout>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <DemoStat value={positionView} label={positionNote} tone="emerald" />
                  <DemoStat value={loc ? formatBig(loc.depth) : '—'} label="its level in the tree (1/1 is level 0)" />
                  <DemoStat
                    value={signed !== null ? (signed.toString().length <= 40 ? formatBig(signed) : <About log10={signed.toString().length - 1} />) : '—'}
                    label={`place of ${signedText(parsed.p, parsed.q)} in the list of all ℚ: 0, 1, −1, 1/2, −1/2, … (from 0)`}
                  />
                </div>
                {check && <DemoNote>{check}</DemoNote>}
              </>
            )}
          </div>
        )}
        <Legend>
          <Key colour={INK.result}>listed so far (brightest: the latest)</Key>
          <Key colour={INK.good}>the path of the fraction you asked about</Key>
        </Legend>
        <DemoNote>
          The tree is drawn to level {DEPTH} ({NODES} fractions) and scrolls sideways on a narrow screen; tap a node or a list entry to find it. The list is numbered from 1
          in this demo, as in Stern’s formula; the signed list of ℚ starts at 0 with r₀ = 0.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
