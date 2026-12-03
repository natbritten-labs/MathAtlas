'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { ALICE, BOB, EVE, INK } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { PAINT_BASE, PAINT_SWATCHES, mixPaint } from './paint';
import { ProtocolCanvas, PROTOCOL_END, STAGE_TEXT, stageIndex, useProtocol, type ProtocolTokens } from './protocol';

/**
 * The paint version: each person mixes a secret colour into the public yellow, they swap the
 * mixtures, and each mixes in their own secret again. Both pots then hold yellow + Alice's colour +
 * Bob's colour. Eve has the two mixtures, and pouring them together gives too much yellow.
 */

function Swatch({ hex }: { hex: string }) {
  return <span aria-hidden className="mr-1.5 inline-block h-3 w-3 rounded-sm border border-white/30 align-[-1px]" style={{ background: hex }} />;
}

const options = PAINT_SWATCHES.map((s) => ({
  value: s.name,
  label: (
    <span>
      <Swatch hex={s.hex} />
      {s.name}
    </span>
  ),
}));

export function PaintPanel() {
  const [alice, setAlice] = useState('crimson');
  const [bob, setBob] = useState('blue');
  const protocol = useProtocol();
  const aHex = PAINT_SWATCHES.find((s) => s.name === alice)!.hex;
  const bHex = PAINT_SWATCHES.find((s) => s.name === bob)!.hex;
  const base = PAINT_BASE.hex;

  const colours = useMemo(
    () => ({
      aliceSends: mixPaint([base, aHex]),
      bobSends: mixPaint([base, bHex]),
      shared: mixPaint([base, aHex, bHex]),
      // Bob's mixture poured into Alice's pot, the other way round: the same ingredients.
      sharedOtherOrder: mixPaint([bHex, base, aHex]),
      eve: mixPaint([base, aHex, base, bHex]),
    }),
    [base, aHex, bHex],
  );

  const tokens: ProtocolTokens = useMemo(
    () => ({
      base: { fill: base, ring: INK.public, caption: 'yellow' },
      aliceSecret: { fill: aHex, ring: INK.secret, caption: 'secret' },
      bobSecret: { fill: bHex, ring: INK.secret, caption: 'secret' },
      aliceSends: { fill: colours.aliceSends, ring: INK.public, caption: 'mixture' },
      bobSends: { fill: colours.bobSends, ring: INK.public, caption: 'mixture' },
      aliceFinal: { fill: colours.shared, ring: INK.key, caption: 'shared' },
      bobFinal: { fill: colours.sharedOtherOrder, ring: INK.key, caption: 'shared' },
      eveGuess: { fill: colours.eve, ring: INK.attack, caption: 'Eve’s mix', sub: 'not the same' },
    }),
    [base, aHex, bHex, colours],
  );

  const stage = stageIndex(protocol.t);
  const done = protocol.t >= PROTOCOL_END;

  return (
    <>
      <ProtocolCanvas
        tokens={tokens}
        t={protocol.t}
        ariaLabel={`Alice mixes ${alice} into the public yellow and Bob mixes ${bob}. They swap mixtures over a public channel that Eve copies, and each mixes in their own secret again to get the same colour.`}
      />
      <DemoControls>
        <SimButtons running={protocol.running} onToggle={protocol.toggle} onStep={protocol.step} onReset={protocol.reset} />
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <div className="mb-1 text-xs" style={{ color: ALICE.colour }}>
              Alice’s secret colour
            </div>
            <OptionGroup<string>
              aria-label="Alice’s secret colour"
              options={options}
              value={alice}
              onValueChange={(v) => {
                setAlice(v);
                protocol.restart();
              }}
            />
          </div>
          <div>
            <div className="mb-1 text-xs" style={{ color: BOB.colour }}>
              Bob’s secret colour
            </div>
            <OptionGroup<string>
              aria-label="Bob’s secret colour"
              options={options}
              value={bob}
              onValueChange={(v) => {
                setBob(v);
                protocol.restart();
              }}
            />
          </div>
        </div>
        <DemoCallout tone={done ? 'emerald' : undefined}>
          <strong>Step {stage + 1} of 4.</strong> {STAGE_TEXT[stage]}
          {done && (
            <>
              {' '}
              Both pots hold yellow, {alice} and {bob} in equal parts. <span style={{ color: EVE.colour }}>Eve</span> poured the two mixtures
              she copied together and got two parts yellow: a different colour. To get the shared one she would have to take the yellow back
              out of a mixture.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Rings show what each pot is: orange for a secret, emerald for something sent in public, amber for the shared result, red for
          Eve’s attempt. Paint is only an analogy: unmixing paint is hard in practice, while undoing a power modulo a prime is the actual
          hard problem, shown in the Numbers tab. The colours mix as equal parts, so the order of pouring makes no difference.
        </DemoNote>
      </DemoControls>
    </>
  );
}
