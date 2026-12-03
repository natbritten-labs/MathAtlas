'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { chunks, pkcs7Pad, printable, utf8 } from '@/lib/crypto/bytes';
import { blockRepeats, cbcEncrypt, ecbEncrypt, type BlockRepeats } from '@/lib/crypto/modes';
import { freshSeed, randomBytes, seededRng } from '@/lib/crypto/random';
import { INK } from '../shared/canvas';
import { groupColour, hex2, soft } from './shared';

/**
 * Type a message and see it in 16-byte blocks: the plaintext (UTF-8, PKCS#7 padded), its ECB
 * encryption and its CBC encryption. Blocks with an exact twin are outlined in the same colour.
 */

const LIMIT = 320;
const PRESETS = [
  { label: 'YELLOW SUBMARINE × 3', text: 'YELLOW SUBMARINE'.repeat(3) },
  { label: 'ATTACK AT DAWN! × 4', text: 'ATTACK AT DAWN! '.repeat(4) },
  { label: 'ATTACK AT DAWN × 8', text: 'ATTACK AT DAWN'.repeat(8) },
  { label: 'A table of salaries', text: 'name: ALICE     pay: 4000       name: BOB       pay: 4000       name: EVE       pay: 9000       ' },
];

function BlockList({
  title,
  colour,
  data,
  repeats,
  showText,
}: {
  title: string;
  colour: string;
  data: Uint8Array;
  repeats: BlockRepeats;
  showText: boolean;
}) {
  const blocks = chunks(data, 16);
  return (
    <div className="min-w-0">
      <div className="mb-1 text-xs font-semibold" style={{ color: colour }}>
        {title}
      </div>
      <div className="space-y-1">
        {blocks.map((b, i) => {
          const g = repeats.group[i];
          const c = g >= 0 ? groupColour(g) : undefined;
          return (
            <div
              key={i}
              className="flex items-baseline gap-2 rounded border px-1.5 py-0.5 text-[11px] leading-snug"
              style={{ borderColor: c ?? 'transparent', background: c ? soft(c, 0.12) : undefined }}
            >
              <span className="w-4 shrink-0 text-right text-muted-foreground">{i + 1}</span>
              <span className="min-w-0 flex-1 break-all font-mono" style={{ color: colour }}>
                {Array.from(b, hex2).join(' ')}
                {showText && <span className="ml-2 whitespace-pre text-muted-foreground">{Array.from(b, printable).join('')}</span>}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function RepeatsTextPanel() {
  const [text, setText] = useState(PRESETS[0].text);
  const [seed, setSeed] = useState(1);
  const deferred = useDeferredValue(text);
  const key = useMemo(() => randomBytes(seededRng(seed + 500), 16), [seed]);
  const iv = useMemo(() => randomBytes(seededRng(seed * 13 + 900), 16), [seed]);

  const result = useMemo(() => {
    const bytes = utf8(deferred);
    const padded = pkcs7Pad(bytes);
    const ecb = ecbEncrypt(bytes, key);
    const cbc = cbcEncrypt(bytes, key, iv);
    return {
      bytes,
      padded,
      ecb,
      cbc,
      plainRepeats: blockRepeats(padded),
      ecbRepeats: ecb ? blockRepeats(ecb) : null,
      cbcRepeats: cbc ? blockRepeats(cbc) : null,
    };
  }, [deferred, key, iv]);

  const nonAscii = /[^\x00-\x7f]/.test(deferred);
  const { plainRepeats, ecbRepeats, cbcRepeats } = result;

  return (
    <>
      <div className="space-y-3 p-4">
        <label className="block text-xs text-muted-foreground">
          <span className="mb-1 flex justify-between">
            <span>Message (up to {LIMIT} characters)</span>
            <span className="tabular-nums">
              {deferred.length} characters, {result.bytes.length} bytes
            </span>
          </span>
          <textarea
            value={text}
            maxLength={LIMIT}
            rows={3}
            spellCheck={false}
            onChange={(e) => setText(e.target.value.slice(0, LIMIT))}
            className="w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm text-foreground"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => setText(p.text)}>
              {p.label}
            </ActionButton>
          ))}
          <ActionButton onClick={() => setSeed(freshSeed())}>New key and IV</ActionButton>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <BlockList title="plaintext blocks (padded)" colour={INK.plain} data={result.padded} repeats={plainRepeats} showText />
          {result.ecb && ecbRepeats ? (
            <BlockList title="ECB ciphertext blocks" colour={INK.cipher} data={result.ecb} repeats={ecbRepeats} showText={false} />
          ) : (
            <div className="text-xs text-muted-foreground">—</div>
          )}
          {result.cbc && cbcRepeats ? (
            <BlockList title="CBC ciphertext blocks" colour={INK.cipher} data={result.cbc} repeats={cbcRepeats} showText={false} />
          ) : (
            <div className="text-xs text-muted-foreground">—</div>
          )}
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={plainRepeats.blocks} label="blocks, including padding" />
          <DemoStat value={plainRepeats.repeated} label="plaintext blocks with a twin" tone="cyan" />
          <DemoStat value={ecbRepeats ? ecbRepeats.repeated : '—'} label="ECB blocks with a twin" tone="rose" alarming={!!ecbRepeats && ecbRepeats.repeated > 0} />
          <DemoStat value={cbcRepeats ? cbcRepeats.repeated : '—'} label="CBC blocks with a twin" tone="emerald" />
        </div>
        <DemoCallout>
          {deferred.length === 0
            ? 'An empty message is still one block: sixteen bytes of padding, each 10 in hex.'
            : plainRepeats.repeated === 0
              ? 'No two plaintext blocks are equal, so ECB shows no repeats either. Repeats only line up when the repeated text starts on a block boundary: try ATTACK AT DAWN, which is 14 bytes and needs eight copies before its blocks line up again.'
              : `Eve does not know the key, but she can see which ECB blocks are equal (${describeGroups(ecbRepeats)}), so she knows those plaintext blocks are equal too. CBC hides it: the same plaintext block gives a different ciphertext block each time.`}
        </DemoCallout>
        <DemoNote>
          Text is turned into bytes as UTF-8 (letters with accents and emoji take two to four bytes each), then padded with PKCS#7: n
          bytes each of value n, from 1 to 16. Outlines of the same colour mark blocks that are exactly equal. Hex bytes are shown in order,
          with the printable characters of each plaintext block beside it (· for anything else).
          {nonAscii && ' This message has characters outside ASCII, shown as · in the text column.'}
        </DemoNote>
      </DemoControls>
    </>
  );
}

function describeGroups(r: BlockRepeats | null): string {
  if (!r || r.repeated === 0) return '—';
  const groups: number[][] = r.groupSizes.map(() => []);
  r.group.forEach((g, i) => {
    if (g >= 0) groups[g].push(i + 1);
  });
  const shown = groups.slice(0, 3).map((g) => `blocks ${g.join(' = ')}`);
  return shown.join('; ') + (groups.length > 3 ? '; and more' : '');
}
