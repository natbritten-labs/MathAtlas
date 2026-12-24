'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { backwardInduction } from '@/lib/game-theory/tree';
import { riverGame } from '@/lib/game-theory/unfold';
import { Board, Key, plain, signed } from '../shared/Kit';
import { TreeView } from '../shared/TreeView';
import { INK } from '../shared/palette';

type How = 'keep' | 'seen' | 'secret';

/** Removing one of your own moves can leave you better off, if the other side sees you do it. */
export function BurnTheBridge() {
  const [how, setHow] = useState<How>('keep');
  const [fighting, setFighting] = useState(-2);
  const burnt = how !== 'keep';
  const tree = riverGame(fighting, burnt);
  const open = backwardInduction(riverGame(fighting, false));
  // The army decides on what it can see: a secret fire changes nothing for it.
  const seen = backwardInduction(riverGame(fighting, how === 'seen'));
  const real = backwardInduction(tree);
  const attack = seen.best.get('army')!;
  const pays = attack.includes(1) && attack.length === 1 ? (real.best.get('you')!.includes(0) && !burnt ? [4, 0] : [-3, fighting]) : [0, 5];
  const willFight = fighting > 0;

  return (
    <DemoFrame>
      <Board>
        <TreeView tree={tree} chosen={(info) => (info === 'army' ? [attack[0]] : [real.best.get('you')![0]])} names={['Their army', 'You']} label={`They ${attack[0] === 1 ? 'attack' : 'stay away'}. You get ${plain(pays[1])}.`} />
        <Key items={[[INK.you, 'their payoff'], [INK.other, 'yours'], [INK.solved, 'what happens']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="The bridge behind you" value={how} onValueChange={setHow} options={[{ value: 'keep', label: 'Keep the bridge' }, { value: 'seen', label: 'Burn it in plain sight' }, { value: 'secret', label: 'Burn it in secret' }]} />
        <LabeledSlider label="Your payoff from a battle" value={fighting} displayValue={plain(fighting)} min={-6} max={2} onValueChange={setFighting} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={plain(pays[1])} label="you get" tone="orange" />
          <DemoStat value={signed(pays[1] - open.pays[1])} label="compared with keeping the bridge" tone={pays[1] > open.pays[1] ? 'emerald' : pays[1] < open.pays[1] ? 'rose' : undefined} />
        </div>
        <DemoCallout tone={how === 'keep' ? undefined : pays[1] > open.pays[1] ? 'emerald' : pays[1] < open.pays[1] ? 'rose' : 'amber'}>
          {willFight
            ? 'A battle is now worth more to you than retreating, so you would fight anyway. They know it and stay away, bridge or no bridge.'
            : fighting === 0
              ? 'At exactly 0 you do not mind whether you fight or retreat, and the working-back rests on which you would pick. The drawing assumes you retreat if you can.'
              : how === 'keep'
                ? `If they attack you will retreat, because 0 beats ${plain(fighting)}. They can see that, so they attack. Saying that you will fight changes nothing.`
                : how === 'seen'
                  ? 'You have thrown away a move and gained by it. They see that you can only fight, so an attack would cost them 3, and they stay away. You never have to fight.'
                  : `They do not know that the bridge is gone. They expect you to retreat, attack, and get a battle nobody wanted. A commitment works only through the other side’s eyes.`}
        </DemoCallout>
        <DemoNote>Thomas Schelling made commitment a central theme of The Strategy of Conflict (1960). The same reasoning covers deposits you lose if you quit and laws that tie a government’s hands. It fails if the other side cannot see the commitment or has already made one of its own.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
