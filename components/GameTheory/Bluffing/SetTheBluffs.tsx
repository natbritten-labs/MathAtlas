'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { KUHN, KUHN_VALUE, exploit, kuhnEquilibrium, policyValue, publicTree, type Policy } from '@/lib/game-theory/poker';
import { Bars, Board, Caption, Key, Panels, percent, plain, signed } from '../shared/Kit';
import { INK } from '../shared/palette';

const at = Object.fromEntries(publicTree(KUHN).nodes.map((n) => [n.history, n.id]));
/** Five free choices in percent; everything else in Kuhn poker is either forced or plainly wrong. */
interface Rates { bluff: number; value: number; hold: number; steal: number; catch: number }
function policyOf(r: Rates): Policy {
  const p = kuhnEquilibrium(0);
  const set = (history: string, rank: number, brave: number) => { p[at[history]][rank] = [1 - brave / 100, brave / 100]; };
  set('', 0, r.bluff);
  set('', 2, r.value);
  set('kb', 1, r.hold);
  set('k', 0, r.steal);
  set('b', 1, r.catch);
  return p;
}
const EVEN: Rates = { bluff: 20, value: 60, hold: 53, steal: 33, catch: 33 };

/** Kuhn poker by hand: set how often each side bluffs and calls, and see who can be taken advantage of. */
export function SetTheBluffs() {
  const [r, setR] = useState<Rates>({ bluff: 0, value: 100, hold: 50, steal: 0, catch: 50 });
  const set = (k: keyof Rates) => (v: number) => setR({ ...r, [k]: v });
  const { value, first, second } = useMemo(() => {
    const p = policyOf(r);
    // How much more the other side could win by adjusting to this strategy.
    return { value: policyValue(KUHN, p), second: exploit(KUHN, p, 1).value + KUHN_VALUE, first: exploit(KUHN, p, 0).value - KUHN_VALUE };
  }, [r]);
  const calm = first < 0.004 && second < 0.004;
  const why = r.bluff === 0 && r.value === 0
    ? 'The first player never opens with a bet, so the second player’s queen is never asked to call.'
    : calm
    ? 'The first player bluffs about a third as often as they bet the king, so the queen gains nothing by calling or by folding.'
    : r.bluff === 0
    ? 'The first player bets only with the king and never bluffs, so a bet gives the hand away and the queen never needs to pay to see it.'
    : r.bluff > r.value / 3 + 3
      ? 'The first player bluffs with the jack more than a third as often as they bet the king, so calling with the queen pays.'
      : r.bluff < r.value / 3 - 3
        ? 'The first player bluffs with the jack less than a third as often as they bet the king, so the queen should fold to a bet.'
        : 'The first player bluffs about a third as often as they bet the king, so the queen gains nothing by calling or by folding.';

  return (
    <DemoFrame>
      <Board>
        <Caption>Three cards: jack, queen, king. Each player puts in one chip and gets one card. There is a single bet of one chip, and the higher card wins.</Caption>
        <Panels>
          <div className="space-y-1">
            <Caption>First player’s plan (yellow: one of the equilibria)</Caption>
            <Bars rows={[{ name: 'bet the jack (a bluff)', value: r.bluff / 100, colour: INK.you, mark: 0.2 }, { name: 'bet the king', value: r.value / 100, colour: INK.you, mark: 0.6 }, { name: 'check the queen, then call', value: r.hold / 100, colour: INK.you, mark: 8 / 15 }]} format={percent} />
          </div>
          <div className="space-y-1">
            <Caption>Second player’s plan (yellow: the only equilibrium)</Caption>
            <Bars rows={[{ name: 'after a check, bet the jack (a bluff)', value: r.steal / 100, colour: INK.other, mark: 1 / 3 }, { name: 'after a bet, call with the queen', value: r.catch / 100, colour: INK.other, mark: 1 / 3 }]} format={percent} />
          </div>
        </Panels>
        <Panels>
          <div className="space-y-1">
            <Caption>Chips a hand the other side could gain by adjusting</Caption>
            <Bars top={0.25} rows={[{ name: 'from the first player’s plan', value: second, colour: INK.bad }, { name: 'from the second player’s plan', value: first, colour: INK.bad }]} format={(v) => plain(v, 3)} />
          </div>
          <Key items={[[INK.you, 'first player'], [INK.other, 'second player'], [INK.bad, 'what the plan leaves open']]} />
        </Panels>
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="First: bet the jack" value={r.bluff} displayValue={`${r.bluff}%`} min={0} max={100} onValueChange={set('bluff')} />
          <LabeledSlider label="First: bet the king" value={r.value} displayValue={`${r.value}%`} min={0} max={100} onValueChange={set('value')} />
          <LabeledSlider label="First: call with the queen" value={r.hold} displayValue={`${r.hold}%`} min={0} max={100} onValueChange={set('hold')} />
          <LabeledSlider label="Second: bluff the jack after a check" value={r.steal} displayValue={`${r.steal}%`} min={0} max={100} onValueChange={set('steal')} />
          <LabeledSlider label="Second: call a bet with the queen" value={r.catch} displayValue={`${r.catch}%`} min={0} max={100} onValueChange={set('catch')} />
        </div>
        <ActionButton primary onClick={() => setR(EVEN)}>Use equilibrium rates</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={signed(value, 3)} label="chips a hand to the first player, with these plans" />
          <DemoStat value="−1/18" label="at every equilibrium (about −0.056)" tone="amber" />
        </div>
        <DemoCallout tone={calm ? 'amber' : 'rose'}>
          {calm ? 'Neither side can gain anything worth mentioning, although each knows the other’s plan exactly. ' : ''}{why}{' '}
          {calm ? 'Bluffing here is not about nerve. It is what makes honest bets worth calling.' : second > first ? 'The first player has the bigger leak.' : 'The second player has the bigger leak.'}
        </DemoCallout>
        <DemoNote>Harold Kuhn solved this game in 1950. The first player may bluff the jack at any rate up to a third, as long as they bet the king three times as often and call with the queen at the bluffing rate plus a third. The second player has one right answer. Whole percentages leave a tiny leak.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
