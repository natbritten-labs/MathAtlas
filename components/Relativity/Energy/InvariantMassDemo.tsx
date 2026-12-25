'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { add4, mass, unpackPairs, type FourMomentum } from '@/lib/relativity/particles';
import { arrow, BOLD, Callout, clamp, disc, fmt, INK, Key, label, Legend, line, makePlot, Pair, Panel, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const LO = Math.log10(2);
const HI = Math.log10(200);
const BINS = 100;
const KNOWN = [
  { m: 3.097, name: 'J/ψ', what: 'the J/ψ, a charm quark bound to its antiquark, at 3.10 GeV' },
  { m: 9.46, name: 'Υ', what: 'the Υ family, bottom quarks bound to their antiquarks, from 9.46 GeV up' },
  { m: 91.19, name: 'Z', what: 'the Z boson, carrier of the weak force, at 91.2 GeV' },
];

/** Real muon pairs from the Large Hadron Collider: add their arrows, take the length, and particles stand out. */
export function InvariantMassDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [pairs, setPairs] = useState<[FourMomentum, FourMomentum][] | null>(null);
  const [failed, setFailed] = useState(false);
  const [n, setN] = useState(900);
  const [what, setWhat] = useState<'mass' | 'energy'>('mass');
  const [at, setAt] = useState(Math.log10(30));
  const [running, setRunning] = useRunning(false);
  useEffect(() => {
    let live = true;
    import('@/lib/relativity/data/dimuons')
      .then((d) => live && setPairs(unpackPairs(d.DIMUONS, d.DIMUON_UNIT, d.DIMUON_COUNT)))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);
  const total = pairs?.length ?? 0;
  useSimLoop((dt) => setN((v) => {
    if (v >= total) { setRunning(false); return total; }
    // Slow at first, one event at a time, then faster.
    return Math.min(total, v + Math.max(4, v * 0.9) * dt);
  }), running && total > 0, box);
  const shown = Math.min(total, Math.floor(n));
  const values = useMemo(() => (pairs ?? []).map(([a, b]) => { const s = add4(a, b); return Math.log10(what === 'mass' ? mass(s) : s.e); }), [pairs, what]);
  const bins = useMemo(() => {
    const out = new Array<number>(BINS).fill(0);
    for (let i = 0; i < shown; i++) {
      const k = Math.floor(((values[i] - LO) / (HI - LO)) * BINS);
      if (k >= 0 && k < BINS) out[k]++;
    }
    return out;
  }, [values, shown]);
  const k = clamp(Math.floor(((at - LO) / (HI - LO)) * BINS), 0, BINS - 1);
  const near = bins.slice(Math.max(0, k - 1), k + 2).reduce((a, b) => a + b, 0);
  const sides = [...bins.slice(Math.max(0, k - 7), Math.max(0, k - 3)), ...bins.slice(k + 4, k + 8)];
  const background = sides.length ? (3 * sides.reduce((a, b) => a + b, 0)) / sides.length : 0;
  const excess = background > 0 || near > 0 ? (near - background) / Math.sqrt(Math.max(1, background)) : 0;
  const gev = 10 ** at;
  const known = KNOWN.find((q) => Math.abs(Math.log10(q.m) - at) < (q.name === 'Υ' ? 0.045 : 0.035));
  const event = pairs?.[Math.max(0, shown - 1)];
  const margin = { left: 40, right: 14, top: 26, bottom: 40 };

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={shown ? `Collision ${shown.toLocaleString('en-US')}, looking along the beam` : 'Looking along the beam'}>
            <Stage
              label="Tracks of two muons curving through the detector"
              height={() => 310}
              draw={(ctx, w, h) => {
                const R = Math.min(w, h) * 0.46;
                const [cx, cy] = [w / 2, h / 2];
                for (const [k0, c] of [[1, 'rgba(56,189,248,0.10)'], [0.62, 'rgba(56,189,248,0.10)'], [0.34, 'rgba(56,189,248,0.14)']] as const) disc(ctx, cx, cy, R * k0, c);
                if (!event) return;
                event.forEach((p, i) => {
                  // Radius of curvature goes with the momentum across the beam; charges bend opposite ways.
                  const pt = Math.hypot(p.x, p.y);
                  const phi = Math.atan2(p.y, p.x);
                  const bend = ((i ? 1 : -1) * 1.9) / Math.max(1.2, pt);
                  const pts = Array.from({ length: 40 }, (_, j) => {
                    const s = j / 39;
                    const a = phi + bend * s * 0.5;
                    return [cx + s * R * Math.cos(a), cy - s * R * Math.sin(a)] as [number, number];
                  });
                  polyline(ctx, pts, INK.data, 2.6);
                  const e = pts[39];
                  label(ctx, `${fmt(p.e, 0)} GeV`, clamp(e[0], 30, w - 30), clamp(e[1] + (e[1] < cy ? -10 : 12), 14, h - 10), INK.data, 'center', BOLD);
                });
                disc(ctx, cx, cy, 4, INK.light);
              }}
            />
          </Panel>
          <Panel title="Its two arrows, added" tone={INK.mass}>
            <Stage
              label="Energy against momentum for the two muons and their sum"
              height={() => 310}
              draw={(ctx, w, h) => {
                if (!event) return;
                const [a, b] = event;
                const s = add4(a, b);
                const M = mass(s);
                const q = Math.sqrt(s.x ** 2 + s.y ** 2 + s.z ** 2) || 1;
                const along = (p: FourMomentum) => (p.x * s.x + p.y * s.y + p.z * s.z) / q;
                const reach = Math.max(s.e * 1.08, 1);
                const u = Math.min((h - 50) / reach, (w - 60) / reach);
                const X = (p: number) => Math.min(w * 0.3, 60) + p * u;
                const Y = (e: number) => h - 28 - e * u;
                line(ctx, X(0), Y(0), w, Y(0), INK.axis);
                line(ctx, X(0), Y(0), X(0), 8, INK.axis);
                line(ctx, X(0), Y(0), X(reach * 2), Y(reach * 2), INK.light, 1.2, [5, 4]);
                polyline(ctx, Array.from({ length: 60 }, (_, i) => (i / 59) * reach * 1.2).map((p) => [X(p), Y(Math.hypot(M, p))]), INK.mass, 1.4, [3, 4]);
                arrow(ctx, X(0), Y(0), X(along(a)), Y(a.e), INK.data, 2.4);
                arrow(ctx, X(along(a)), Y(a.e), X(along(s)), Y(s.e), INK.data, 2.4);
                arrow(ctx, X(0), Y(0), X(along(s)), Y(s.e), INK.mass, 3);
                label(ctx, 'energy ↑', X(0) + 6, 12, INK.dim, 'left', SMALL);
                label(ctx, 'momentum →', w - 6, h - 12, INK.dim, 'right', SMALL);
                label(ctx, `mass ${fmt(M, M < 10 ? 2 : 1)} GeV`, X(0) + 8, Y(M) + (Y(M) < 40 ? 16 : -8), INK.mass, 'left', BOLD);
              }}
            />
          </Panel>
        </Pair>
        <Stage
          label="Histogram of the pairs, with a marker to drag"
          height={() => 280}
          draw={(ctx, w, h) => {
            const top = Math.max(4, ...bins) * 1.12;
            const p = makePlot(w, h, [LO, HI], [0, top], margin);
            for (const g of [2, 3, 5, 10, 20, 50, 100, 200]) {
              const x = p.x(Math.log10(g));
              line(ctx, x, p.top, x, p.top + p.height, INK.grid);
              label(ctx, String(g), x, p.top + p.height + 13, INK.dim, 'center', SMALL);
            }
            label(ctx, what === 'mass' ? 'mass of the pair, GeV' : 'energy of the pair, GeV', p.left + p.width / 2, h - 9, INK.text, 'center', SMALL);
            label(ctx, 'pairs', 8, 12, INK.dim, 'left', SMALL);
            const step = top > 400 ? 200 : top > 150 ? 100 : top > 40 ? 20 : top > 10 ? 5 : 1;
            for (let v = 0; v < top; v += step) label(ctx, String(v), p.left - 6, p.y(v), INK.dim, 'right', SMALL);
            const bw = p.width / BINS;
            bins.forEach((v, i) => {
              ctx.fillStyle = Math.abs(i - k) <= 1 ? INK.mass : INK.data;
              ctx.fillRect(p.left + i * bw, p.y(v), Math.max(1, bw - 0.6), p.top + p.height - p.y(v));
            });
            const x = p.x(at);
            line(ctx, x, p.top, x, p.top + p.height, INK.event, 1.4);
            label(ctx, `${fmt(gev, gev < 10 ? 2 : 1)} GeV`, clamp(x, 44, w - 44), p.top - 11, INK.event, 'center', BOLD);
            if (!pairs) label(ctx, failed ? 'The data did not load. Reload the page to try again.' : 'loading 5,000 collisions…', w / 2, h / 2, INK.text, 'center');
          }}
          pointer={{
            start: (x, _y, w) => {
              const p = makePlot(w, 280, [LO, HI], [0, 1], margin);
              setAt(clamp(p.xInv(x), LO, HI));
              return true;
            },
            move: (x, _y, _s, w) => setAt(clamp(makePlot(w, 280, [LO, HI], [0, 1], margin).xInv(x), LO, HI)),
          }}
          onKeyDown={(e) => {
            const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (!d) return;
            e.preventDefault();
            setAt((v) => clamp(v + (d * (HI - LO)) / BINS, LO, HI));
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.data}>muons, as measured by the CMS detector</Key>
          <Key colour={INK.mass}>the pair as a whole; your three bins</Key>
          <Key colour={INK.light} dashed>massless</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => { if (shown >= total) setN(1); setRunning(!running); }} />
          <ActionButton disabled={!total} onClick={() => { setRunning(false); setN((v) => Math.min(total, Math.floor(v) + 1)); }}>One more collision</ActionButton>
          <ActionButton disabled={!total} onClick={() => { setRunning(false); setN(total); }}>All {total ? total.toLocaleString('en-US') : ''}</ActionButton>
          <OptionGroup aria-label="Plot" value={what} onValueChange={setWhat} options={[{ value: 'mass', label: 'Mass of the pair' }, { value: 'energy', label: 'Plain energy' }]} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={shown.toLocaleString('en-US')} label="collisions so far" />
          <DemoStat value={near} label="in the three bins at your marker" />
          <DemoStat value={fmt(background, 0)} label="expected there from the bins to either side" />
        </div>
        <Callout>
          {!pairs ? (
            <>Fetching the recorded collisions.</>
          ) : what === 'energy' ? (
            <>Adding up the energies alone shows a smooth hump. Whatever made these pairs was flying at all sorts of speeds, and its energy tells you little about what it was.</>
          ) : shown < 400 ? (
            <>With {shown} collisions there is hardly a pattern. Let more come in, and drag the marker to any place where they pile up.</>
          ) : excess > 4 && known ? (
            <>
              A pile of {near} where about {fmt(background, 0)} were expected. You have found {known.what}. It lived far too briefly to leave a track; only the mass of what it turned into gives it away, and that is the same however fast it flew.
            </>
          ) : excess > 4 ? (
            <>There is an excess at your marker. Move it to the very top of the pile to read off the mass.</>
          ) : (
            <>No pile here: {near} pairs, where the bins to either side suggest {fmt(background, 0)}. There are three clear piles. Drag the marker to each of them.</>
          )}
        </Callout>
        <DemoNote>
          CMS collaboration, Run2011A, proton collisions at 7 TeV: the first 5,000 suitable events of CERN Open Data record 545 (T. McCauley), public domain (CC0). Tracks are drawn from the measured momenta, with the bending exaggerated.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
