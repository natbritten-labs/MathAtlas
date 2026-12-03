'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { blumCoinFlip } from '@/lib/crypto/zero-knowledge';
import { freshSeed, randomBytes, seededRng } from '@/lib/crypto/random';
import { ALICE, BOB, INK } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { Field, Hex, Ladder, shortHex, useSteps, type LadderMessage } from './shared';

/**
 * Blum's coin flip by telephone (1981): Alice commits to a bit, Bob announces his, Alice opens, and
 * the coin is the XOR. Without the commitment whoever speaks second chooses the result; with it,
 * neither can. Alice can also try to switch her bit after hearing Bob's, and the opening fails.
 */

type Mode = 'commit' | 'plain';

const FACE = ['heads', 'tails'];

export function CoinFlipPanel() {
  const [mode, setMode] = useState<Mode>('commit');
  const [aliceBit, setAliceBit] = useState(0);
  const [bobBit, setBobBit] = useState(1);
  const [aliceSwitches, setAliceSwitches] = useState(false);
  const [seed, setSeed] = useState(21);
  const steps = useSteps(3, 0.8);

  const nonce = useMemo(() => randomBytes(seededRng(seed), 16), [seed]);
  // Without a commitment Bob hears Alice's bit first and picks his to make the coin land heads (0).
  const bobSays = mode === 'plain' ? aliceBit : bobBit;
  // A switching Alice reveals whichever bit makes the coin land tails (1), her preferred face.
  const revealed = mode === 'commit' && aliceSwitches ? 1 ^ bobSays : aliceBit;
  const run = useMemo(() => blumCoinFlip(aliceBit, nonce, bobSays, revealed), [aliceBit, nonce, bobSays, revealed]);
  const switched = revealed !== aliceBit;

  const messages: LadderMessage[] = useMemo(
    () =>
      mode === 'commit'
        ? [
            { from: 'left', text: 'commitment to my bit', sub: shortHex(run.commitment), colour: INK.hash },
            { from: 'right', text: `my bit is ${bobSays}`, colour: INK.public },
            {
              from: 'left',
              text: `my bit was ${revealed}; here is the nonce`,
              sub: switched ? 'a different bit from the one sealed' : 'the bit sealed in the commitment',
              colour: switched ? INK.attack : INK.plain,
            },
          ]
        : [
            { from: 'left', text: `my bit is ${aliceBit}`, colour: INK.plain },
            { from: 'right', text: `my bit is ${bobSays}`, sub: `chosen after hearing Alice: ${aliceBit} ⊕ ${bobSays} = 0`, colour: INK.attack },
            { from: 'left', text: '(nothing to open)', colour: INK.dim },
          ],
    [mode, run.commitment, bobSays, revealed, switched, aliceBit],
  );

  const verdict =
    mode === 'plain'
      ? { text: `coin = ${aliceBit} ⊕ ${bobSays} = 0: heads, as Bob wanted`, colour: INK.attack }
      : run.coin === null
        ? { text: 'the opening does not match: Bob refuses the result', colour: INK.attack }
        : { text: `opening checks; coin = ${revealed} ⊕ ${bobSays} = ${run.coin}: ${FACE[run.coin]}`, colour: INK.public };

  const left = useMemo(
    () => ({ name: ALICE.name, colour: ALICE.colour, notes: [{ text: `bit ${aliceBit}`, colour: INK.plain }] }),
    [aliceBit],
  );
  const right = useMemo(() => ({ name: BOB.name, colour: BOB.colour, notes: [{ text: 'wants heads', colour: INK.dim }] }), []);

  return (
    <>
      <Ladder
        left={left}
        right={right}
        messages={messages}
        t={steps.t}
        verdict={verdict}
        ariaLabel="Alice commits to a bit, Bob announces his bit, Alice opens her commitment, and the coin is the exclusive or of the two bits."
      />
      <DemoControls>
        <SimButtons running={steps.running} onToggle={steps.toggle} onStep={steps.step} onReset={steps.reset}>
          <ActionButton
            onClick={() => {
              setSeed(freshSeed());
              steps.replay();
            }}
          >
            New nonce
          </ActionButton>
        </SimButtons>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<Mode>
            aria-label="Protocol"
            options={[
              { value: 'commit', label: 'With a commitment' },
              { value: 'plain', label: 'Alice just says her bit' },
            ]}
            value={mode}
            onValueChange={(v) => {
              setMode(v);
              steps.finish();
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Alice’s bit</span>
          <OptionGroup<number>
            aria-label="Alice’s bit"
            options={[
              { value: 0, label: '0' },
              { value: 1, label: '1' },
            ]}
            value={aliceBit}
            onValueChange={(v) => {
              setAliceBit(v);
              steps.finish();
            }}
          />
          {mode === 'commit' && (
            <>
              <span className="text-xs text-muted-foreground">Bob’s bit</span>
              <OptionGroup<number>
                aria-label="Bob’s bit"
                options={[
                  { value: 0, label: '0' },
                  { value: 1, label: '1' },
                ]}
                value={bobBit}
                onValueChange={(v) => {
                  setBobBit(v);
                  steps.finish();
                }}
              />
              <ToggleButton
                pressed={aliceSwitches}
                onPressedChange={(v) => {
                  setAliceSwitches(v);
                  steps.finish();
                }}
                tone="rose"
              >
                Alice cheats: she wants tails
              </ToggleButton>
            </>
          )}
        </div>
        {mode === 'commit' && (
          <div className="space-y-1 rounded-lg border p-3">
            <Field name="commitment =">
              <Hex bytes={run.commitment} colour={INK.hash} />
            </Field>
            <Field name="nonce (revealed in the last message) =">
              <Hex bytes={nonce} colour={INK.secret} />
            </Field>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={mode === 'plain' ? '0' : run.coin === null ? '—' : String(run.coin)} label="the coin (0 heads, 1 tails)" />
          <DemoStat
            value={mode === 'plain' ? 'nothing to check' : run.opened ? 'yes' : 'no'}
            label="Alice’s opening matches"
            alarming={mode === 'commit' && !run.opened}
          />
          <DemoStat value={mode === 'plain' ? 'Bob' : switched ? 'no one: refused' : 'no one'} label="who controls the coin" />
        </div>
        <DemoCallout tone={mode === 'plain' || !run.opened ? 'rose' : 'emerald'}>
          {mode === 'plain'
            ? 'Said aloud, Alice’s bit lets Bob pick his to set the coin however he likes. Whoever speaks second wins.'
            : switched
              ? 'Alice heard Bob’s bit and wanted to flip her own, but the commitment binds her: the bit she now reveals does not open it.'
              : aliceSwitches
                ? 'Alice wanted tails and her sealed bit already gives tails, so she has no reason to switch this time.'
                : 'Bob chose his bit without knowing Alice’s, and Alice cannot change hers: if either picks at random, the coin is fair.'}
        </DemoCallout>
        <DemoNote>
          Violet is a commitment, sky blue Alice’s bit, emerald what Bob says, red a cheat. Alice’s bit is sealed as SHA-256(nonce ‖ bit), the
          scheme of the first tab. The coin is the exclusive or (⊕) of the two bits.
        </DemoNote>
      </DemoControls>
    </>
  );
}
