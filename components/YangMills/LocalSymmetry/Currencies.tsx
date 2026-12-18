'use client';

import { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { loopGain, rateBetween, redenominate, type Trade } from '@/lib/yang-mills/gauge-graph';
import { arrowHead, Stage } from '../shared/Chart';
import { C } from '../shared/palette';

const NAMES = ['Aldon', 'Brava', 'Corin', 'Delve'];
const COINS = ['ald', 'bra', 'cor', 'del'];
const PLACES: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
// Fair rates from made-up prices of one common good, with one trade mispriced by `bias`.
const PRICES = [1, 4, 0.5, 20];
const TRADES: readonly Trade[] = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]].map(([from, to]) => ({ from, to, rate: PRICES[to] / PRICES[from] }));

const show = (v: number) => (v >= 1000 || v < 0.01 ? v.toExponential(1).replace('e+', '×10^').replace('e-', '×10^-') : `${+v.toPrecision(3)}`);

/** Exchange rates as a gauge field: redenominating a currency changes rates, never the profit round a loop. */
export function Currencies() {
  const [trades, setTrades] = useState<readonly Trade[]>(TRADES);
  const [bias, setBias] = useState(1.1);
  const [route, setRoute] = useState<number[]>([0, 1, 2]);
  const [changes, setChanges] = useState(0);
  // The mispricing sits on the trade from Brava to Corin.
  const live = trades.map((t) => (t.from === 1 && t.to === 2 ? { ...t, rate: t.rate * bias } : t));
  const closed = route.length > 2 && route.every((c, i) => Number.isFinite(rateBetween(live, c, route[(i + 1) % route.length])));
  const gain = closed ? loopGain(live, route) : NaN;

  const visit = (i: number) => {
    setRoute((r) => {
      if (r.includes(i)) return r.length === 1 ? r : r.filter((x) => x !== i);
      return [...r, i];
    });
  };

  return (
    <DemoFrame>
      <Stage height={320} label="Four countries joined by exchange rates">
        {(w, h) => {
          const at = (i: number) => [w / 2 + PLACES[i][0] * Math.min(w * 0.33, 210), h / 2 + PLACES[i][1] * 105] as const;
          return (
            <>
              {live.map((t, k) => {
                const [x1, y1] = at(t.from);
                const [x2, y2] = at(t.to);
                const onRoute = closed && route.some((c, i) => {
                  const n = route[(i + 1) % route.length];
                  return (c === t.from && n === t.to) || (c === t.to && n === t.from);
                });
                const a = Math.atan2(y2 - y1, x2 - x1);
                const diagonal = t.from === 0 && t.to === 2;
                const f = diagonal ? 0.3 : 0.5;
                const mx = x1 + (x2 - x1) * f;
                const my = y1 + (y2 - y1) * f;
                const text = `1 ${COINS[t.from]} = ${show(t.rate)} ${COINS[t.to]}`.replace('^-', '⁻').replace(/\^(\d)/, (_, d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]);
                return (
                  <g key={k}>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={onRoute ? C.gauge : C.faint} strokeWidth={onRoute ? 3 : 2} />
                    <path d={arrowHead(x2 - 30 * Math.cos(a), y2 - 30 * Math.sin(a), a, 9)} fill={onRoute ? C.gauge : C.dim} />
                    <rect x={mx - 58} y={my - 10} width={116} height={20} rx={4} fill={C.background} />
                    <text x={mx} y={my + 4} fontSize={11} textAnchor="middle" fill={C.text}>{text}</text>
                  </g>
                );
              })}
              {NAMES.map((n, i) => {
                const [x, y] = at(i);
                const k = route.indexOf(i);
                return (
                  <g key={n}>
                    <circle cx={x} cy={y} r={22} fill={k >= 0 ? C.matter : '#1e293b'} stroke={C.text} />
                    <text x={x} y={y + 4} textAnchor="middle" fontSize={13} fontWeight={600} fill={k >= 0 ? '#0a0a1a' : C.text}>{k >= 0 ? k + 1 : ''}</text>
                    <text x={x} y={PLACES[i][1] < 0 ? y - 28 : y + 38} textAnchor="middle" fontSize={12} fill={C.text}>{n}</text>
                  </g>
                );
              })}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Your trading route: press a country to add or drop it.</p>
          <div className="flex flex-wrap gap-2">
            {NAMES.map((n, i) => (
              <ActionButton key={n} primary={route.includes(i)} tone="blue" onClick={() => visit(i)}>{n}</ActionButton>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Change the money. One new coin replaces ten old ones:</p>
          <div className="flex flex-wrap gap-2">
            {NAMES.map((n, i) => (
              <ActionButton key={n} disabled={changes > 40} onClick={() => { setTrades((t) => redenominate(t, i, 0.1)); setChanges((c) => c + 1); }}>New {COINS[i]}</ActionButton>
            ))}
            <ActionButton onClick={() => { setTrades(TRADES); setChanges(0); }}>Old money back</ActionButton>
          </div>
        </div>
        <LabeledSlider label="Mispricing between Brava and Corin" value={bias} displayValue={`${bias > 1 ? '+' : ''}${((bias - 1) * 100).toFixed(0)}%`} min={0.7} max={1.3} step={0.01} onValueChange={setBias} />
        <div className="grid grid-cols-2 gap-4">
          <DemoStat value={closed ? gain.toFixed(4) : 'no route'} label="one coin becomes, after the round trip" tone={closed && Math.abs(gain - 1) > 5e-5 ? undefined : 'emerald'} />
          <DemoStat value={changes} label="changes of money so far" tone="blue" />
        </div>
        <DemoCallout>
          {!closed ? (
            <><strong>This route does not close.</strong> Pick at least three countries that trade with each other in order, such as Aldon, Brava, Corin.</>
          ) : Math.abs(gain - 1) < 5e-5 ? (
            <><strong>This loop is flat.</strong> You come home with what you took, so no trip round it earns anything. {bias === 1 ? 'With no mispricing, every loop is flat, and some choice of money would make every rate exactly 1.' : 'The mispriced trade is not on your route.'}</>
          ) : (
            <><strong>The loop multiplies your money by {gain.toFixed(4)}.</strong> {changes === 0 ? 'Now issue some new money and watch which numbers move.' : `You have changed the money ${changes} ${changes === 1 ? 'time' : 'times'}. Rates have moved by powers of ten, and this number has not moved at all.`}</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
