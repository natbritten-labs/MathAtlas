'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { copies, localCode, raid, rebuild, recoverable, reedSolomonStorage, store, survivalCount } from '@/lib/codes/storage';
import { makeRng } from '@/lib/codes/random';
import { Board, Caption, Cells, Key, TextField, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const K = 6;
const SCHEMES = [
  { ...copies(K, 2), short: 'Two copies' },
  { ...raid(K, 5), short: 'RAID 5' },
  { ...raid(K, 6), short: 'RAID 6' },
  { ...reedSolomonStorage(K, 3), short: 'Reed–Solomon 6 + 3' },
  { ...localCode(K), short: 'Local groups 6 + 2 + 2' },
];
const MOST = 60;
const encoder = new TextEncoder();

/** Text striped over disks. Disks are lost until it can no longer be rebuilt. */
export function LoseSomeDisks() {
  const [text, setText] = useState('Every disk fails in the end. This sentence need not.');
  const [id, setId] = useState('rs-6-3');
  const [lost, setLost] = useState<ReadonlySet<number>>(new Set([1, 4]));
  const scheme = SCHEMES.find((s) => s.id === id)!;
  const n = scheme.rows.length;
  const { bytes, disks } = useMemo(() => {
    const b = [...encoder.encode(text)];
    while (b.length % K || b.length === 0) b.push(32);
    const stripes = Array.from({ length: b.length / K }, (_, s) => store(scheme, b.slice(s * K, (s + 1) * K)));
    return { bytes: b, disks: stripes };
  }, [scheme, text]);
  const ok = recoverable(scheme, lost);
  const rebuilt = useMemo(() => {
    if (!ok) return null;
    return new TextDecoder().decode(new Uint8Array(disks.flatMap((d) => rebuild(scheme, d, lost)!)));
  }, [disks, lost, ok, scheme]);
  // Without a rebuild, only what sits untouched on a surviving disk can be read. Blocks are bytes; a cut character shows as a gap.
  const direct = bytes.map((b, i) => {
    const copiesOf = scheme.rows.flatMap((r, d) => (r[i % K] === 1 && r.filter(Boolean).length === 1 ? [d] : []));
    return copiesOf.some((d) => !lost.has(d)) ? (b < 128 ? String.fromCharCode(b) : '?') : null;
  });
  const counts = useMemo(() => [1, 2, 3, 4].map((c) => survivalCount(scheme, c)), [scheme]);
  const flip = (i: number) => setLost((s) => { const t = new Set(s); if (!t.delete(i)) t.add(i); return t; });
  const another = () => {
    const left = Array.from({ length: n }, (_, i) => i).filter((i) => !lost.has(i));
    if (left.length) flip(left[Math.floor(makeRng(lost.size * 97 + left.reduce((a, b) => a + b * b, 3))() * left.length)]);
  };
  const guaranteed = counts.filter((c, i) => counts.slice(0, i + 1).every((d) => d.survived === d.total)).length;

  return (
    <DemoFrame>
      <Board>
        <Caption>{n} disks. Press one to destroy it or bring it back.</Caption>
        <Cells
          size={52}
          label="Disks"
          onPick={flip}
          cells={scheme.rows.map((row, i) => {
            const parity = row.filter(Boolean).length > 1;
            return {
              text: lost.has(i) ? '✕' : i + 1,
              colour: lost.has(i) ? INK.erased : parity ? INK.check : INK.data,
              below: lost.has(i) ? 'lost' : parity ? 'check' : i >= K ? 'copy' : 'data',
              label: `Disk ${i + 1}, ${parity ? 'check' : i >= K ? 'copy' : 'data'}, ${lost.has(i) ? 'lost. Press to restore' : 'working. Press to destroy'}`,
            };
          })}
        />
        <Caption>{ok ? 'Rebuilt from the disks that are left:' : 'Only what can still be read directly:'}</Caption>
        <p className="min-h-12 whitespace-pre-wrap [overflow-wrap:anywhere] rounded p-2 font-mono text-base" style={{ background: INK.panel, color: ok ? INK.fixed : INK.data }}>
          {ok ? rebuilt : direct.map((c, i) => (c === null ? <span key={i} style={{ color: INK.erased }}>▒</span> : c))}
        </p>
        <Key items={[[INK.data, 'data or a copy of it'], [INK.check, 'check disk'], [INK.erased, 'lost'], [INK.fixed, 'rebuilt text']]} />
      </Board>
      <DemoControls>
        <TextField label="Text to store" value={text} onChange={setText} maxLength={MOST} mono={false} />
        <OptionGroup aria-label="Scheme" value={id} onValueChange={(v) => { setId(v); setLost(new Set()); }} options={SCHEMES.map((s) => ({ value: s.id, label: s.short }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={lost.size === n} onClick={another}>Destroy one more</ActionButton>
          <ActionButton onClick={() => setLost(new Set())}>Restore all</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {counts.map((c, i) => <DemoStat key={i} value={`${c.survived.toLocaleString('en-US')} of ${c.total.toLocaleString('en-US')}`} label={`ways to lose ${i + 1} that can be repaired`} tone={c.survived === c.total ? 'emerald' : c.survived ? 'amber' : 'rose'} />)}
        </div>
        <DemoCallout tone={ok ? (lost.size ? 'emerald' : undefined) : 'rose'}>
          {lost.size === 0
            ? `${scheme.name}: ${scheme.note}. It needs ${(n / K).toFixed(2)} times the space of the data alone. Destroy a few disks.`
            : ok
              ? `${plural(lost.size, 'disk')} gone and nothing lost. ${lost.size > guaranteed ? 'You were lucky: some other losses of this size cannot be repaired.' : `This scheme can repair any ${guaranteed === 1 ? 'single loss' : `${guaranteed} losses`}.`}`
              : `${n - lost.size < K ? `Only ${n - lost.size} disks are left, and ${K} disks’ worth of data cannot fit on them.` : `${plural(n - lost.size, 'disk')} are left, but what they hold overlaps too much to work out the rest.`}`}
        </DemoCallout>
        <DemoNote>A missing disk is an erasure: the system knows which one is gone. That makes each check worth twice as much as it is against errors in unknown places.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
