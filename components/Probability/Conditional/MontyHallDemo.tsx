'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { hostMove, montyExact, playMonty, type HostKind } from '@/lib/probability/conditional';
import { mulberry32, randInt } from '@/lib/probability/random';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * Monty Hall, played and simulated. Pick a door, watch the host open goat doors, then stick or
 * switch. Four hosts behave differently, and the answer to "should you switch?" depends on which
 * one you face. The simulation plays thousands of games of each strategy against the exact odds.
 */

const HOSTS: { value: HostKind; label: string; blurb: string }[] = [
  { value: 'knows', label: 'Classic host', blurb: 'knows where the car is and always opens goat doors, choosing at random' },
  { value: 'ignorant', label: 'Ignorant host', blurb: 'opens other doors at random; games where he reveals the car are void' },
  { value: 'lazy', label: 'Lazy host', blurb: 'knows, but always opens the lowest-numbered goat doors he can' },
  { value: 'hostile', label: 'Hostile host', blurb: 'only offers a switch when your first pick is the car' },
];

type Phase = 'pick' | 'decide' | 'done' | 'no-offer' | 'void';

interface Live {
  car: number;
  pick: number;
  opened: number[];
  phase: Phase;
  final: number;
}

export function MontyHallDemo() {
  const [host, setHost] = useState<HostKind>('knows');
  const [doors, setDoors] = useState(3);
  const [opens, setOpens] = useState(1);
  const rng = useRef(mulberry32(1990));
  const [live, setLive] = useState<Live>({ car: 2, pick: -1, opened: [], phase: 'pick', final: -1 });
  const [record, setRecord] = useState({ stayPlays: 0, stayWins: 0, swapPlays: 0, swapWins: 0 });
  const [sim, setSim] = useState({ games: 0, stay: 0, swap: 0, counted: 0 });
  const exact = montyExact(host, doors, opens);

  const newGame = () => setLive({ car: randInt(rng.current, doors), pick: -1, opened: [], phase: 'pick', final: -1 });

  const pickDoor = (d: number) => {
    if (live.phase !== 'pick') return;
    const g = hostMove(rng.current, host, doors, opens, live.car, d);
    const phase: Phase = !g.offered ? 'no-offer' : g.opened.includes(live.car) ? 'void' : 'decide';
    setLive({ car: live.car, pick: d, opened: g.opened, phase, final: -1 });
  };

  const decide = (swap: boolean) => {
    if (live.phase !== 'decide') return;
    const closed = Array.from({ length: doors }, (_, i) => i).filter((i) => i !== live.pick && !live.opened.includes(i));
    const final = swap ? closed[randInt(rng.current, closed.length)] : live.pick;
    const won = final === live.car;
    setRecord((r) =>
      swap ? { ...r, swapPlays: r.swapPlays + 1, swapWins: r.swapWins + (won ? 1 : 0) } : { ...r, stayPlays: r.stayPlays + 1, stayWins: r.stayWins + (won ? 1 : 0) },
    );
    setLive({ ...live, final, phase: 'done' });
  };

  const simulate = (n: number) => {
    let stay = 0;
    let swap = 0;
    let counted = 0;
    for (let i = 0; i < n; i++) {
      const g = playMonty(rng.current, host, doors, opens);
      if (g.void || !g.offered) continue;
      counted++;
      if (g.pick === g.car) stay++;
      if (g.switchTo === g.car) swap++;
    }
    setSim((s) => ({ games: s.games + n, stay: s.stay + stay, swap: s.swap + swap, counted: s.counted + counted }));
  };

  const resetAll = (h: HostKind, d: number, o: number) => {
    setHost(h);
    setDoors(d);
    setOpens(o);
    setSim({ games: 0, stay: 0, swap: 0, counted: 0 });
    setRecord({ stayPlays: 0, stayWins: 0, swapPlays: 0, swapWins: 0 });
    setLive({ car: randInt(rng.current, d), pick: -1, opened: [], phase: 'pick', final: -1 });
  };

  const message: Record<Phase, string> = {
    pick: 'Pick a door.',
    decide: `The host opened door${live.opened.length > 1 ? 's' : ''} ${live.opened.map((d) => d + 1).join(', ')}: ${live.opened.length > 1 ? 'goats' : 'a goat'}. Stick or switch?`,
    done: live.final === live.car ? `You won the car behind door ${live.car + 1}.` : `A goat. The car was behind door ${live.car + 1}.`,
    'no-offer': `The host did not offer a switch. You keep door ${live.pick + 1}, ${live.pick === live.car ? 'which has the car' : 'a goat'}.`,
    void: `The host opened door ${live.opened.map((d) => d + 1).join(', ')} and revealed the car. This game does not count.`,
  };

  const simStay = sim.counted ? sim.stay / sim.counted : NaN;
  const simSwap = sim.counted ? sim.swap / sim.counted : NaN;
  let callout = `Against the ${HOSTS.find((h) => h.value === host)!.label.toLowerCase()}, who ${HOSTS.find((h) => h.value === host)!.blurb}, sticking wins ${pct(exact.stay)} and switching wins ${pct(exact.swap)}.`;
  if (host === 'knows')
    callout += ` Your first pick is right ${doors === 3 ? 'one time in three' : `with chance 1/${doors}`}, and the host’s choice cannot change that. Everything else ends up behind the doors he leaves shut.`;
  if (host === 'ignorant') callout += ' When the host might have shown the car and happened not to, that is evidence for your door too, and the advantage vanishes.';
  if (host === 'lazy') callout += ' Averaged over games it is the same as the classic host, but which door he opens now carries information: if he skips a lower door, the car is behind it.';
  if (host === 'hostile') callout += ' The offer itself tells you that you already have the car.';
  if (sim.counted >= 200) callout += ` Simulated: ${pct(simStay)} sticking and ${pct(simSwap)} switching over ${int(sim.counted)} games that counted.`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <div className="flex flex-wrap justify-center gap-2">
          {Array.from({ length: doors }, (_, d) => {
            const open = live.opened.includes(d) || live.phase === 'done' || live.phase === 'no-offer';
            const isCar = d === live.car;
            const picked = d === live.pick;
            const final = d === live.final;
            return (
              <button
                key={d}
                type="button"
                onClick={() => pickDoor(d)}
                disabled={live.phase !== 'pick'}
                aria-label={`Door ${d + 1}${open ? (isCar ? ', car' : ', goat') : ''}${picked ? ', your pick' : ''}`}
                className="flex h-24 w-16 flex-col items-center justify-center rounded-md border-2 text-sm font-semibold sm:h-28 sm:w-20"
                style={{
                  borderColor: final ? INK.pick : picked ? INK.exact : 'rgba(148,163,184,0.4)',
                  background: open ? (isCar ? 'rgba(52,211,153,0.3)' : 'rgba(251,113,133,0.18)') : 'rgba(251,191,36,0.16)',
                  color: INK.text,
                }}
              >
                <span>{d + 1}</span>
                <span className="text-xs font-normal">{open ? (isCar ? 'car' : 'goat') : picked ? 'yours' : ''}</span>
              </button>
            );
          })}
        </div>
        <p className="text-center text-sm">{message[live.phase]}</p>
        <div className="flex flex-wrap justify-center gap-2">
          {live.phase === 'decide' ? (
            <>
              <ActionButton onClick={() => decide(false)}>Stick</ActionButton>
              <ActionButton primary onClick={() => decide(true)}>
                Switch
              </ActionButton>
            </>
          ) : (
            <ActionButton onClick={newGame}>New game</ActionButton>
          )}
        </div>
        <p className="text-center text-xs" style={{ color: INK.dim }}>
          Your games: stuck {record.stayPlays} times, won {record.stayWins}; switched {record.swapPlays} times, won {record.swapWins}.
        </p>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Host" options={HOSTS.map((h) => ({ value: h.value, label: h.label }))} value={host} onValueChange={(h) => resetAll(h, doors, opens)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Doors" value={doors} min={3} max={10} onValueChange={(v) => resetAll(host, Math.round(v), Math.min(opens, Math.round(v) - 2))} />
          <LabeledSlider label="Doors the host opens" value={opens} min={1} max={doors - 2} onValueChange={(v) => resetAll(host, doors, Math.round(v))} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => simulate(1000)}>Simulate 1,000 games</ActionButton>
          <ActionButton onClick={() => simulate(100_000)}>Simulate 100,000</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={pct(exact.stay)} label="stick, exact" tone="cyan" />
          <DemoStat value={pct(exact.swap)} label="switch, exact" tone="cyan" />
          <DemoStat value={sim.counted ? pct(simStay) : '—'} label="stick, simulated" />
          <DemoStat value={sim.counted ? pct(simSwap) : '—'} label="switch, simulated" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>With more than one closed door left, switching means moving to one of them at random. The simulation counts only games in which a switch was offered and the car stayed hidden.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
