'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { crackCaesar, type CaesarCandidate } from '@/lib/crypto/classical';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { TextBox } from './shared';

/**
 * Eve's view of a Caesar cipher: she sees only the ciphertext. She decrypts it with all 26 shifts and
 * measures how English each result looks, by letter counts (chi-squared) or by four-letter runs
 * (quadgram score). The best fit is her answer; the true shift is shown beside it only at the end.
 */

type Measure = 'chi' | 'quad';

/** Rows tried per second when the search is replayed. */
const RATE = 16;

export function EveShiftPanel({ ciphertext, trueShift, letters }: { ciphertext: string; trueShift: number; letters: number }) {
  const [measure, setMeasure] = useState<Measure>('chi');
  const [tried, setTried] = useState(26);
  const running = tried < 26;
  useAnimationLoop((dt) => setTried((t) => Math.min(26, t + dt * RATE)), running);

  const ranked = useMemo(() => crackCaesar(ciphertext), [ciphertext]);
  const quadgrams = Math.max(0, letters - 3);
  const usable = ranked !== null && (measure === 'chi' || quadgrams > 0);

  const rows = useMemo(() => {
    if (!ranked) return null;
    const byShift = [...ranked].sort((a, b) => a.shift - b.shift);
    // Fit on a 0–1 scale, 1 for the best: chi-squared on a log scale (it spans orders of magnitude), quadgrams linearly.
    const values = byShift.map((c) => (measure === 'chi' ? -Math.log10(c.chiSquared + 1) : c.quadgram));
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    return byShift.map((c, i) => ({ c, fit: hi > lo ? (values[i] - lo) / (hi - lo) : 1 }));
  }, [ranked, measure]);

  const done = Math.floor(tried);
  const rankOf = (c: CaesarCandidate) => (measure === 'chi' ? c.chiRank : c.quadgramRank);
  // Best among the rows tried so far.
  const bestSoFar = useMemo(() => {
    if (!rows || done === 0) return null;
    let best = rows[0].c;
    for (let i = 1; i < done; i++) if (rankOf(rows[i].c) < rankOf(best)) best = rows[i].c;
    return best;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, done, measure]);
  const runnerUp = ranked ? ranked.find((c) => rankOf(c) === 2) ?? null : null;

  const value = (c: CaesarCandidate) =>
    measure === 'chi' ? `χ² ${Math.round(c.chiSquared).toLocaleString('en-GB')}` : quadgrams > 0 ? `${(c.quadgram / quadgrams).toFixed(2).replace('-', '−')}` : '—';

  return (
    <DemoControls className="border-t-0">
      <TextBox title="What Eve sees: the ciphertext, nothing else" colour={INK.cipher}>
        {ciphertext || <span className="text-muted-foreground">(no ciphertext: the message is empty)</span>}
      </TextBox>
      <div className="flex flex-wrap items-center gap-2">
        <OptionGroup<Measure>
          aria-label="How Eve measures English"
          options={[
            { value: 'chi', label: 'Letter counts (χ²)' },
            { value: 'quad', label: 'Four-letter runs (quadgrams)' },
          ]}
          value={measure}
          onValueChange={setMeasure}
        />
        <ActionButton primary onClick={() => setTried(0)} disabled={running || !ranked} tone="rose">
          Watch Eve try every shift
        </ActionButton>
      </div>

      {!rows || !usable ? (
        <DemoCallout tone="rose">
          {!rows
            ? 'There are no letters in the ciphertext, so there is nothing to measure: Eve sees no pattern because there is none.'
            : 'Fewer than four letters: there are no four-letter runs to score. Switch to letter counts, or use a longer message.'}
        </DemoCallout>
      ) : (
        <div className="relative max-h-[420px] overflow-y-auto rounded-lg border border-border/60" role="list" aria-label="All 26 decryptions">
          {rows.map(({ c, fit }, i) => {
            const isTried = i < done;
            const isBest = bestSoFar !== null && c.shift === bestSoFar.shift;
            const isCurrent = running && i === done;
            return (
              <div
                key={c.shift}
                role="listitem"
                className="grid grid-cols-[3.2rem_minmax(0,1fr)_5.5rem] items-center gap-2 border-b border-border/40 px-2 py-1 text-xs last:border-b-0 sm:grid-cols-[3.2rem_minmax(0,1fr)_9rem]"
                style={{
                  background: isBest ? INK.attackSoft : isCurrent ? 'rgba(148, 163, 184, 0.12)' : undefined,
                }}
              >
                <span className="font-mono tabular-nums" style={{ color: isBest ? INK.attack : INK.key }}>
                  k = {c.shift}
                </span>
                <span className="truncate font-mono" style={{ color: isBest ? INK.attack : isTried ? undefined : 'transparent' }}>
                  {isTried ? c.text.replace(/\s+/g, ' ').slice(0, 80) : '…'}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="relative h-2.5 flex-1 overflow-hidden rounded-sm bg-muted/40">
                    {isTried && (
                      <span
                        className="absolute inset-y-0 left-0 rounded-sm"
                        style={{ width: `${Math.max(3, fit * 100)}%`, background: isBest ? INK.attack : INK.measured, opacity: isBest ? 1 : 0.55 }}
                      />
                    )}
                  </span>
                  <span className="hidden w-16 text-right font-mono tabular-nums text-muted-foreground sm:inline">{isTried ? value(c) : ''}</span>
                </span>
              </div>
            );
          })}
        </div>
      )}

      {rows && usable && !running && bestSoFar && (
        <DemoCallout tone={bestSoFar.shift === trueShift ? 'rose' : 'amber'}>
          <span className="font-semibold" style={{ color: INK.attack }}>
            Eve’s pick: shift {bestSoFar.shift}
          </span>
          {measure === 'chi'
            ? `, the decryption whose letter counts fit English best (χ² = ${Math.round(bestSoFar.chiSquared).toLocaleString('en-GB')}${runnerUp ? `, against ${Math.round(runnerUp.chiSquared).toLocaleString('en-GB')} for the runner-up` : ''}).`
            : `, the decryption whose four-letter runs look most like English (${(bestSoFar.quadgram / quadgrams).toFixed(2).replace('-', '−')} per run${runnerUp ? `, against ${(runnerUp.quadgram / quadgrams).toFixed(2).replace('-', '−')} for the runner-up` : ''}).`}{' '}
          {letters < 20 && 'With so few letters the counts are a weak guide, and several shifts fit almost as well: Eve would read them all, which with 26 takes seconds. '}
          <span className="mt-1 block">
            Check against the disc: the true shift was {trueShift}.{' '}
            {bestSoFar.shift === trueShift
              ? 'Eve has the message, from the ciphertext alone.'
              : 'Eve’s measure picked the wrong shift this time, because the message is too short or too unusual for its statistics; reading the 26 lines would still find it.'}
          </span>
        </DemoCallout>
      )}

      <div className="grid grid-cols-3 gap-3">
        <DemoStat value={`${done} / 26`} label="shifts tried" tone="rose" />
        <DemoStat value={letters.toLocaleString('en-GB')} label="letters Eve can count" tone="rose" />
        <DemoStat value={!running && bestSoFar ? bestSoFar.shift : '—'} label="shift Eve recovers" tone="rose" />
      </div>
      <Legend>
        <Key colour={INK.cipher}>ciphertext</Key>
        <Key colour={INK.attack}>Eve’s best fit so far</Key>
        <Key colour={INK.measured}>fit to English (longer bar = more English)</Key>
      </Legend>
      <DemoNote>
        χ² compares the letter counts with English frequencies (smaller is better; bars use a log scale). The quadgram figure is the average
        log₁₀ probability of each four-letter run under a model of English (closer to zero is better). Change the message or shift in the first
        view and come back.
      </DemoNote>
    </DemoControls>
  );
}
