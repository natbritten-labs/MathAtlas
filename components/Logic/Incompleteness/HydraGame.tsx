'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { HYDRAS, choose, compare, cut, headSpots, heads, height, nodes, ordinal, type Hydra, type OrdinalPart, type Spot, type Strategy } from '@/lib/logic/hydra';
import { Board, Caption, INK, PixelSvg, plural, pressable, reduced } from '../shared/kit';

const MOST = 700;
type Growth = 'two' | 'more';
interface Turn {
  h: Hydra;
  cuts: number;
}

function Ordinal({ parts }: { parts: readonly OrdinalPart[] }) {
  if (!parts.length) return <>0</>;
  return (
    <>
      {parts.slice(0, 6).map((p, i) => (
        <React.Fragment key={i}>
          {i > 0 && ' + '}
          {p.power === null ? p.times : <>ω{p.power.length === 1 && p.power[0].power === null && p.power[0].times === 1 ? null : <sup><Ordinal parts={p.power} /></sup>}{p.times > 1 && `·${p.times}`}</>}
        </React.Fragment>
      ))}
      {parts.length > 6 && ' + …'}
    </>
  );
}

export function HydraGame() {
  const [id, setId] = useState('young');
  const [growth, setGrowth] = useState<Growth>('two');
  const [past, setPast] = useState<Turn[]>([{ h: HYDRAS.young.hydra, cuts: 0 }]);
  const [auto, setAuto] = useState<Strategy | null>(null);
  const [stopped, setStopped] = useState(false);
  const { h, cuts } = past[past.length - 1];
  const copies = growth === 'two' ? 2 : cuts + 1;
  const dead = !h.length;
  const turn = (t: Turn, s: Spot): Turn | null => {
    const n = cut(t.h, s, growth === 'two' ? 2 : t.cuts + 1);
    return nodes(n) > MOST ? null : { h: n, cuts: t.cuts + 1 };
  };
  const chop = (s: Spot) => {
    setAuto(null);
    const n = turn(past[past.length - 1], s);
    if (n) setPast([...past.slice(-60), n]);
    setStopped(!n);
  };
  const start = (k: string) => {
    setId(k);
    setPast([{ h: HYDRAS[k].hydra, cuts: 0 }]);
    setAuto(null);
    setStopped(false);
  };
  useEffect(() => {
    if (!auto || dead) return;
    const t = setTimeout(() => {
      let now = past[past.length - 1];
      let full = false;
      const since = performance.now();
      // Go faster as the fight drags on, and all at once without motion.
      for (let i = 0; i < (reduced() ? 400 : 1 + Math.floor(now.cuts / 25)); i++) {
        if (performance.now() - since > 80) break;
        const s = choose(now.h, auto, growth === 'two' ? 2 : now.cuts + 1);
        if (!s) break;
        const n = turn(now, s);
        if (!n) {
          full = true;
          break;
        }
        now = n;
      }
      setPast((p) => [...p.slice(-60), now]);
      if (full) {
        setAuto(null);
        setStopped(true);
      }
    }, 220);
    return () => clearTimeout(t);
    // `turn` depends only on `growth`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, past, dead, growth]);
  const spots = useMemo(() => headSpots(h), [h]);
  const ord = useMemo(() => ordinal(h), [h]);
  const before = past.length > 1 ? past[past.length - 2].h : null;
  const grew = before ? heads(h) - heads(before) : 0;
  return (
    <DemoFrame>
      <Board>
        <Caption>Press a head to cut it off. If its neck was joined to a neck below, that lower neck grows {plural(copies, 'copy', 'copies')} of what is left above it.</Caption>
        <PixelSvg height={(w) => (w < 560 ? 340 : 380)} label={dead ? 'The hydra is dead' : `A hydra with ${plural(spots.length, 'head')}, ${height(h)} necks high`}>
          {(w, hh) => {
            const ground = hh - 26;
            const wide = Math.max(1, spots.length);
            const tall = Math.max(2, height(h));
            const up = (ground - 40) / tall;
            const r = Math.max(2.5, Math.min(17, (w / wide) * 0.36));
            const out: React.ReactNode[] = [];
            const tops: React.ReactNode[] = [];
            let leaf = 0;
            const go = (n: Hydra, path: Spot): number => {
              const y = ground - path.length * up;
              const xs = n.map((c, i) => go(c, [...path, i]));
              const x = xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : path.length ? ((leaf++ + 0.5) / wide) * (w - 20) + 10 : w / 2;
              xs.forEach((c, i) => out.push(<path key={`${path.join('.')}-${i}`} d={`M${x},${y}C${x},${y - up * 0.55} ${c},${y - up * 0.45} ${c},${y - up}`} stroke="#4d9d6e" strokeWidth={Math.max(1.5, Math.min(11, r * 0.75))} fill="none" strokeLinecap="round" />));
              if (!n.length && path.length)
                tops.push(
                  <g key={path.join('.')} transform={`translate(${x},${y})`} {...(spots.length <= 60 ? pressable(`Cut the head at height ${path.length}`, () => chop(path)) : { onClick: () => chop(path), className: 'cursor-pointer' })}>
                    <circle r={Math.max(r + 5, 11)} fill="transparent" />
                    <ellipse rx={r * 1.05} ry={r * 0.85} fill="#7bd49b" />
                    {r > 6 && <><circle cx={-r * 0.35} cy={-r * 0.15} r={r * 0.2} fill="#0a0a1a" /><circle cx={r * 0.35} cy={-r * 0.15} r={r * 0.2} fill="#0a0a1a" /><path d={`M${-r * 0.4},${r * 0.35}l${r * 0.2},${r * 0.22}l${r * 0.2},${-r * 0.22}l${r * 0.2},${r * 0.22}l${r * 0.2},${-r * 0.22}`} stroke="#0a0a1a" strokeWidth={1.4} fill="none" /></>}
                  </g>,
                );
              return x;
            };
            const root = go(h, []);
            return (
              <>
                <rect x={0} y={ground} width={w} height={26} fill="#2b2115" />
                {out}
                {tops}
                <circle cx={root} cy={ground} r={9} fill="#4d9d6e" />
                {dead && <text x={w / 2} y={hh / 2} textAnchor="middle" fontSize={24} fontWeight={700} fill={INK.good}>The hydra is dead.</text>}
              </>
            );
          }}
        </PixelSvg>
        <div className="rounded-lg p-3" style={{ background: INK.panel }}>
          <Caption>The hydra’s size as an infinite number. It drops with every cut.</Caption>
          <p className="min-h-10 text-xl leading-loose [overflow-wrap:anywhere]" style={{ color: INK.picked }}><Ordinal parts={ord} /></p>
        </div>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {([['nearest', 'Cut the lowest heads'], ['greedy', 'Cut where it hurts most'], ['furthest', 'Cut the highest heads']] as const).map(([k, t]) => <ActionButton key={k} primary={auto === k && !dead} disabled={dead} onClick={() => { setStopped(false); setAuto(auto === k ? null : k); }}>{auto === k && !dead ? 'Pause' : t}</ActionButton>)}
          <ActionButton disabled={past.length < 2} onClick={() => { setAuto(null); setStopped(false); setPast(past.slice(0, -1)); }}>Take back</ActionButton>
          <ActionButton onClick={() => start(id)}>New fight</ActionButton>
        </div>
        <OptionGroup aria-label="Hydra" value={id} onValueChange={start} options={Object.entries(HYDRAS).map(([k, x]) => ({ value: k, label: x.name }))} />
        <OptionGroup aria-label="How it grows" value={growth} onValueChange={(g) => { setGrowth(g as Growth); start(id); }} options={[{ value: 'two', label: 'Always two copies' }, { value: 'more', label: 'One more copy each turn' }]} />
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={cuts} label={cuts === 1 ? 'cut' : 'cuts'} />
          <DemoStat value={spots.length} label={spots.length === 1 ? 'head' : 'heads'} />
          <DemoStat value={before ? (compare(h, before) < 0 ? 'down' : 'same') : '–'} label="the infinite number after the last cut" />
        </div>
        <DemoCallout tone={dead ? 'emerald' : stopped ? 'rose' : grew > 0 ? 'rose' : undefined}>
          {dead ? <>Dead after {plural(cuts, 'cut')}. You could not have lost, whatever you did. The numbers on the board can only go down, and such numbers cannot go down for ever.</> : stopped ? <>That cut would give the hydra more than {MOST} knots, which is all the page can draw. You would still win in the end. It might take longer than the age of the universe.</> : grew > 0 ? <>{plural(grew, 'more head')} than before. It looks bad. But compare the infinite number: it went down.</> : cuts ? <>No more heads than before, and the infinite number went down.</> : <>Make the first cut. Heads close to the ground are easy. What happens if you go for a high one?</>}
        </DemoCallout>
        <DemoNote>ω stands for the first number after all of 0, 1, 2, … . Each neck counts as a power of ω, and what grows above it is the exponent.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
