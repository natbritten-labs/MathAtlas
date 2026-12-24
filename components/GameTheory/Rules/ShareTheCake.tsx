'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { cutAndChoose, halfway, movingKnife, normalise, selfridgeConway, worthOf, type Piece } from '@/lib/game-theory/design';
import { Board, Caption, DragSvg, Key, list, percent } from '../shared/Kit';

import { INK, TRIO } from '../shared/palette';

const CELLS = 24;
const WHO = ['Ann', 'Bo', 'Cy'];
const hump = (at: number, wide: number, low: number) => Array.from({ length: CELLS }, (_, i) => low + Math.exp(-(((i + 0.5) / CELLS - at) ** 2) / (2 * wide * wide)));
const FIRST = [hump(0.2, 0.15, 0.1), hump(0.55, 0.12, 0.08), hump(0.45, 0.4, 0.1)];
type Way = 'cut' | 'knife' | 'conway';
const WAYS: Record<Way, { name: string; people: 2 | 3; story: string }> = {
  cut: { name: 'I cut, you choose', people: 2, story: 'Ann cuts where the two sides are worth the same to her. Bo takes the side he likes better.' },
  knife: { name: 'Moving knife', people: 3, story: 'A knife moves along the cake. Whoever first thinks the piece behind it is worth a third calls out and takes it. The other two go on.' },
  conway: { name: 'Selfridge and Conway', people: 3, story: 'Ann cuts three pieces that are equal to her. Bo trims his favourite until it ties with his second. Cy chooses, then Bo, then Ann, and the trimmings are shared by a second round of cutting and choosing.' },
};

/** Draw how much each person likes each part of a cake and divide it by three classic recipes. */
export function ShareTheCake() {
  const [raw, setRaw] = useState(FIRST);
  const [way, setWay] = useState<Way>('knife');
  const [hand, setHand] = useState(0);
  const [spot, setSpot] = useState(4);
  const [cut, setCut] = useState<number | null>(null);
  const { people, story, name } = WAYS[way];
  const tastes = useMemo(() => raw.map(normalise), [raw]);
  const at = cut ?? halfway(tastes[0]);
  const shares: Piece[] = way === 'cut' ? cutAndChoose(tastes[1], at) : way === 'knife' ? movingKnife(tastes) : selfridgeConway(tastes).shares;
  const active = Math.min(hand, people - 1);
  const worth = tastes.slice(0, people).map((t) => shares.map((p) => worthOf(t, p)));
  // Differences below a thousandth come from locating the cuts numerically.
  const short = worth.flatMap((w, i) => (w[i] < 1 / people - 1e-3 ? [WHO[i]] : []));
  const envy = worth.flatMap((w, i) => w.flatMap((v, j) => (j !== i && v > w[i] + 1e-3 ? [`${WHO[i]} would rather have ${WHO[j]}’s share`] : [])));
  const paint = (cell: number, v: number) => {
    const c = Math.min(CELLS - 1, Math.max(0, cell));
    setSpot(c);
    setRaw(raw.map((r, k) => (k === active ? r.map((u, i) => (i === c ? Math.min(1.1, Math.max(0, v)) : u)) : r)));
  };
  const flat = raw[active].every((v) => v === 0);

  return (
    <DemoFrame>
      <Board>
        <Caption>Draw what {WHO[active]} likes: higher means a tastier part of the cake</Caption>
        <DragSvg height={170} label={`${WHO[active]}’s taste, part ${spot + 1} of ${CELLS} selected.`} onDrag={(px, py, w, h) => paint(Math.floor((px / w) * CELLS), 1.1 * (1 - py / (h - 24)))} onNudge={(r, u) => (r ? setSpot(Math.min(CELLS - 1, Math.max(0, spot + r))) : paint(spot, raw[active][spot] + 0.1 * u))}>
          {(w, h) => {
            const base = h - 24;
            const step = w / CELLS;
            return (
              <>
                <rect width={w} height={base} fill={INK.panel} />
                {raw[active].map((v, i) => <rect key={i} x={i * step + 0.5} y={base - (v / 1.1) * base} width={step - 1} height={(v / 1.1) * base} fill={TRIO[active]} opacity={i === spot ? 1 : 0.6} />)}
                {raw.slice(0, people).map((r, k) => (k === active ? null : <path key={k} d={r.map((v, i) => `${i ? 'L' : 'M'}${(i + 0.5) * step},${base - (v / 1.1) * base}`).join('')} fill="none" stroke={TRIO[k]} strokeWidth={2} />))}
                {shares.slice(0, people).flatMap((p, k) => p.map(([a, b], i) => (
                  <g key={`${k}/${i}`}>
                    <rect x={a * w} y={base + 4} width={Math.max(0, (b - a) * w)} height={18} fill={TRIO[k]} stroke={INK.background} />
                    {(b - a) * w > 30 && <text x={((a + b) / 2) * w} y={base + 17} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK.background}>{WHO[k]}</text>}
                  </g>
                )))}
              </>
            );
          }}
        </DragSvg>
        <Key items={WHO.slice(0, people).map((n, i) => [TRIO[i], n] as const)} />
        <table className="w-full table-fixed text-center text-xs">
          <thead><tr style={{ color: INK.dim }}><th scope="col" className="text-left font-normal">worth of</th>{WHO.slice(0, people).map((n, j) => <th key={n} scope="col" className="font-semibold" style={{ color: TRIO[j] }}>{n}’s share</th>)}</tr></thead>
          <tbody>{worth.map((w, i) => <tr key={i} style={{ background: i % 2 ? 'transparent' : INK.panel }}><th scope="row" className="px-1 py-1.5 text-left font-semibold" style={{ color: TRIO[i] }}>to {WHO[i]}</th>{w.map((v, j) => <td key={j} className="font-mono tabular-nums" style={{ fontWeight: i === j ? 700 : 400, color: i === j ? INK.solved : INK.text }}>{percent(v)}</td>)}</tr>)}</tbody>
        </table>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Way to divide" value={way} onValueChange={(v) => { setWay(v); setCut(null); }} options={(Object.keys(WAYS) as Way[]).map((k) => ({ value: k, label: WAYS[k].name }))} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Whose taste to draw" value={active} onValueChange={setHand} options={WHO.slice(0, people).map((n, i) => ({ value: i, label: `Draw for ${n}` }))} />
          <ActionButton onClick={() => { setRaw(FIRST); setCut(null); }}>First tastes</ActionButton>
        </div>
        {way === 'cut' && <LabeledSlider label="Where Ann cuts" value={Math.round(100 * at)} displayValue={cut === null ? 'at her own halfway point' : `${cut * 100}% along`.replace(/\.\d+/, '')} min={0} max={100} onValueChange={(v) => setCut(v / 100)} />}
        <DemoCallout tone={short.length ? 'rose' : envy.length ? 'amber' : 'emerald'}>
          {story}{' '}
          {short.length
            ? `${list(short)} ends up with less than a fair share by their own reckoning.${way === 'cut' ? ' A cutter who moves off her halfway point is gambling on what the other likes.' : ''}`
            : envy.length
              ? `Everybody gets at least a fair share by their own reckoning. But ${envy.slice(0, 2).join(', and ')}.`
              : `Everybody gets at least a fair share, and nobody would swap.${worth.some((w, i) => w[i] > 1 / people + 0.02) ? ' Because tastes differ, some do better than an equal share.' : ''}`}
          {flat ? ` ${WHO[active]} likes nothing yet, so every part counts the same.` : ''}
        </DemoCallout>
        <DemoNote>{name === 'Moving knife' ? 'Dubins and Spanier, 1961. It guarantees a fair share to anyone who calls honestly, but not freedom from envy.' : name === 'I cut, you choose' ? 'With two people a fair share and freedom from envy are the same thing.' : 'Found independently by John Selfridge and John Conway around 1960. For any number of people Haris Aziz and Simon Mackenzie gave an envy-free method in 2016, with an enormous bound on the number of steps.'} The arrow keys choose a part and raise or lower it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
