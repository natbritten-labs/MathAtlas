'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Algorithms/shared/TextField';
import { HashTable, TOMBSTONE, collidingKeys, type Collision, type OpResult } from '@/lib/data-structures/hash-table';
import { STRING_HASHES, stringHash, type StringHashName } from '@/lib/data-structures/hashing';
import { aliceWords } from '@/lib/data-structures/trie';
import { Cells } from '../shared/Cells';
import { INK } from '../shared/palette';

const CAPACITY = 16;

type Last = { op: 'insert' | 'find' | 'delete'; key: string; r: OpResult; path: number[] };

/**
 * A 16-slot hash table of words. Type a word to insert, find or delete; the hash picks a home
 * slot, and a collision is resolved by chaining or by linear probing. The attack button inserts
 * keys built to collide under the chosen hash.
 */
export function HashTableDemo() {
  const [collision, setCollision] = useState<Collision>('linear');
  const [hash, setHash] = useState<StringHashName>('fnv1a');
  const table = useRef(new HashTable({ collision: 'linear', hash: 'fnv1a', capacity: CAPACITY, maxLoad: null }));
  const [, setVersion] = useState(0);
  const [key, setKey] = useState('rabbit');
  const [last, setLast] = useState<Last | null>(null);
  const [fed, setFed] = useState(0);
  const t = table.current;
  const reset = (c: Collision, h: StringHashName) => {
    table.current = new HashTable({ collision: c, hash: h, capacity: CAPACITY, maxLoad: null });
    setLast(null);
    setFed(0);
    setVersion((v) => v + 1);
  };
  const k = key.trim().toLowerCase().slice(0, 16);
  const valid = /^[a-z’'-]+$/.test(k);
  const pathOf = (word: string, r: OpResult) => (collision === 'linear' ? Array.from({ length: r.probes }, (_, i) => (r.home + i) % CAPACITY) : [r.home]);
  const run = (op: Last['op'], word: string) => {
    const r = op === 'insert' ? t.insert(word) : op === 'find' ? t.find(word) : t.delete(word);
    setLast({ op, key: word, r, path: pathOf(word, r) });
    setVersion((v) => v + 1);
  };
  const feed = (count: number) => {
    const words = aliceWords();
    let i = fed;
    let r: OpResult | null = null;
    let w = '';
    for (let added = 0; added < count && i < words.length && t.size < CAPACITY - (collision === 'linear' ? 1 : -64); i++) {
      if (t.has(words[i])) continue;
      w = words[i];
      r = t.insert(w);
      added++;
    }
    setFed(i);
    if (r) setLast({ op: 'insert', key: w, r, path: pathOf(w, r) });
    setVersion((v) => v + 1);
  };
  const attack = () => {
    reset(collision, hash);
    const keys = collidingKeys(hash, collision === 'linear' ? CAPACITY - 1 : 12, CAPACITY);
    let r: OpResult | null = null;
    for (const w of keys) r = table.current.insert(w);
    const w = keys[keys.length - 1];
    if (r) setLast({ op: 'insert', key: w, r, path: pathOf(w, r) });
    setVersion((v) => v + 1);
  };
  const onPath = new Set(last?.path ?? []);
  const lastSlot = last?.r.at ?? null;
  const tone = (i: number, filled: boolean) => (last && i === lastSlot && last.r.ok ? INK.done : onPath.has(i) ? (i === last?.r.home ? INK.current : INK.moving) : filled ? INK.item : INK.empty);
  const avg = t.size ? t.averageProbes() : { hit: 0, miss: 0 };
  const longest = t.clusterLengths().reduce((m, l) => Math.max(m, l), 0);
  let callout: string;
  if (!last) callout = 'Type a word and insert it, or add the opening words of Alice in Wonderland. The hash of the word, modulo 16, is its home slot.';
  else {
    const h = stringHash(hash, last.key);
    const what = `${hash === 'sum' ? 'Sum of letters' : hash === 'poly31' ? 'The polynomial hash' : 'FNV-1a'} gives “${last.key}” hash ${h}, and ${h} mod ${CAPACITY} = ${last.r.home}.`;
    if (last.r.full) callout = `${what} Every slot is taken: open addressing cannot store more keys than slots. A real table would have resized long before.`;
    else if (last.op === 'insert' && !last.r.ok) callout = `${what} It is already in the table.`;
    else if (last.op === 'insert')
      callout =
        collision === 'linear'
          ? last.r.at === last.r.home && last.r.probes > 1
            ? `${what} That slot held a tombstone. It checked ${last.r.probes} slots to be sure the word was not stored further along, then reused slot ${last.r.at}.`
            : last.r.probes === 1
            ? `${what} The slot was free: stored at once.`
            : `${what} Slot ${last.r.home} was taken, so it probed onward (orange) for ${last.r.probes} probes in all and stored the word in slot ${last.r.at}.`
          : `${what} It joins the chain in bucket ${last.r.home}, ${last.r.probes === 0 ? 'which was empty' : `after comparing with the ${last.r.probes} key${last.r.probes === 1 ? '' : 's'} already there`}.`;
    else if (last.op === 'find') callout = `${what} ${last.r.ok ? `Found after ${last.r.probes} probe${last.r.probes === 1 ? '' : 's'}.` : `Not there: ${collision === 'chaining' ? 'the chain ran out' : t.slots.includes(null) ? 'the search stops at the first empty slot' : 'with no empty slot to stop at, the search checked them all'}, after ${last.r.probes} probe${last.r.probes === 1 ? '' : 's'}.`}`;
    else callout = `${what} ${last.r.ok ? (collision === 'linear' ? `Deleted, leaving a tombstone (†) in slot ${last.r.at}: an empty slot there would cut the run and hide keys stored beyond it.` : 'Removed from its chain.') : 'It was not in the table.'}`;
  }
  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        {collision === 'linear' ? (
          <Cells
            cells={t.slots.map((s, i) => ({
              text: s === null ? '' : s === TOMBSTONE ? '†' : s.length > 5 ? s.slice(0, 4) + '…' : s,
              fill: s === TOMBSTONE ? (onPath.has(i) ? tone(i, true) : INK.panelLight) : tone(i, s !== null),
              ink: s === TOMBSTONE && !onPath.has(i) ? INK.wrong : INK.background,
            }))}
            label="The table's 16 slots"
            minCell={44}
            maxCell={56}
          />
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-xs sm:grid-cols-4" aria-label="The table's 16 buckets and their chains">
            {t.buckets.map((b, i) => (
              <div key={i} className="flex min-w-0 items-center gap-1">
                <span className="w-5 shrink-0 text-right" style={{ color: onPath.has(i) ? INK.current : INK.faint }}>
                  {i}
                </span>
                <span className="flex min-w-0 flex-wrap gap-0.5">
                  {b.length === 0 && <span style={{ color: INK.faint }}>·</span>}
                  {b.map((w, j) => (
                    <span key={j} className="rounded px-1" style={{ background: last && last.key === w && onPath.has(i) ? INK.done : INK.item, color: INK.background }}>
                      {w.length > 7 ? w.slice(0, 6) + '…' : w}
                    </span>
                  ))}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <OptionGroup
            aria-label="Collision handling"
            value={collision}
            onValueChange={(c) => {
              setCollision(c);
              reset(c, hash);
            }}
            options={[
              { value: 'linear', label: 'Linear probing' },
              { value: 'chaining', label: 'Chaining' },
            ]}
          />
          <OptionGroup
            aria-label="Hash function"
            value={hash}
            onValueChange={(h) => {
              setHash(h);
              reset(collision, h);
            }}
            options={STRING_HASHES.map((h) => ({ value: h.value, label: h.label }))}
          />
        </div>
        <TextField label="Word (letters only, up to 16)" value={key} onChange={setKey} error={valid ? null : 'type a word made of letters'} maxLength={16} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => run('insert', k)} disabled={!valid}>
            Insert
          </ActionButton>
          <ActionButton onClick={() => run('find', k)} disabled={!valid}>
            Find
          </ActionButton>
          <ActionButton onClick={() => run('delete', k)} disabled={!valid}>
            Delete
          </ActionButton>
          <ActionButton onClick={() => feed(4)} disabled={fed >= aliceWords().length}>
            Add 4 words of Alice
          </ActionButton>
          <ActionButton onClick={attack}>Attack: keys that collide</ActionButton>
          <ActionButton onClick={() => reset(collision, hash)}>Empty</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${t.size} / ${CAPACITY}`} label="keys / slots" />
          <DemoStat value={(t.size / CAPACITY).toFixed(2)} label="load factor α" />
          <DemoStat value={t.size ? avg.hit.toFixed(2) : '–'} label="average probes to find a key" alarming={avg.hit > 4} />
          <DemoStat value={longest} label={collision === 'linear' ? 'longest run' : 'longest chain'} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Yellow: the home slot. Orange: further slots probed. Green: where the key went or was found. † is a tombstone. This table never resizes, so you can fill it; real ones grow
          when α passes about 0.7 (probing) or 1 (chaining).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
