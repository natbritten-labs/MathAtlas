'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { crc32, forgeSuffix, hex } from '@/lib/codes/crc';
import { Board, Cells, Ink, Key, TextField, WRAP_STAT } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Changing a message and then choosing four bytes so that its CRC-32 is unchanged. */
export function ForgeChecksum() {
  const [original, setOriginal] = useState('Pay the gardener 40');
  const [altered, setAltered] = useState('Pay the burglar 9000');
  const [forge, setForge] = useState(false);
  const encoder = useMemo(() => new TextEncoder(), []);
  const first = encoder.encode(original);
  const second = encoder.encode(altered);
  const target = crc32(first);
  const suffix = forgeSuffix(second, target);
  const sent = forge ? [...second, ...suffix] : [...second];
  const got = crc32(sent);
  const match = got === target;
  const bytes = (list: ArrayLike<number>, from: number) => Array.from(list, (b, i) => ({ text: hex(b, 2), colour: i < from ? INK.data : INK.hit, label: `Byte ${i + 1}: ${hex(b, 2)}` }));

  return (
    <DemoFrame>
      <Board>
        <div>
          <p className="mb-1 text-xs" style={{ color: INK.dim }}>The real message, in bytes. CRC-32: <span className="font-mono text-sm" style={{ color: INK.check }}>{hex(target, 8)}</span></p>
          <Cells label="Bytes of the real message" size={27} cells={bytes(first, 999)} />
        </div>
        <div>
          <p className="mb-1 text-xs" style={{ color: INK.dim }}>The altered message. CRC-32: <span className="font-mono text-sm" style={{ color: match ? INK.fooled : INK.hit }}>{hex(got, 8)}</span></p>
          <Cells label="Bytes of the altered message" size={27} cells={bytes(sent, second.length)} />
        </div>
        <p className="font-mono text-base"><Ink c={match ? INK.fooled : INK.fixed}>{match ? (original === altered && !forge ? 'Same message, same checksum' : 'The checksums agree: ACCEPTED') : 'The checksums differ: rejected'}</Ink></p>
        <Key items={[[INK.data, 'message bytes'], [INK.check, 'the checksum expected'], [INK.hit, 'bytes added by the forger'], [INK.fooled, 'accepted, and false']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Real message" value={original} onChange={setOriginal} maxLength={40} />
          <TextField label="Altered message" value={altered} onChange={setAltered} maxLength={40} />
        </div>
        <ToggleButton pressed={forge} onPressedChange={setForge}>Add four bytes to fix the checksum</ToggleButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={suffix.map((b) => hex(b, 2)).join(' ')} label="the four bytes that do it" tone="rose" />
          <DemoStat className={WRAP_STAT} value="1 in 4,294,967,296" label="chance that random damage passes" />
        </div>
        <DemoCallout tone={match && original !== altered ? 'amber' : undefined}>
          {match && (forge || original !== altered)
            ? 'Accepted. The four bytes were found by running the checksum backwards from the answer, with no searching at all. Whatever you type, four bytes are always enough.'
            : original === altered
              ? 'The two messages are the same, so of course the checksums agree. Change one of them.'
              : 'An honest accident is caught. Now play the attacker and add four bytes to the end.'}
        </DemoCallout>
        <DemoNote>This is the standard CRC-32 used by Ethernet, zip files and PNG pictures. It has no secret in it, so anyone can do this. To protect a message from people, use a cryptographic hash with a key or a signature.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
