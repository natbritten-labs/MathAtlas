'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { golayDecode, golayGenerators, popcount, support } from '@/lib/sphere-packing/golay';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Noisy Channel
// ---------------------------------------------------------------------------
// A real round trip through the extended binary Golay code [24, 12, 8]. Twelve
// message bits are encoded to twenty-four, a chosen number of bits are flipped
// at random, and the receiver runs a genuine nearest-codeword search over all
// 4096 codewords. Up to three errors it always wins. At four it always knows it
// has lost. At five it is confidently, silently wrong — and the reason is the
// Steiner system, which guarantees an octad through any five positions.
// ---------------------------------------------------------------------------

const N = 24;
const K = 12;
const MAX_ERRORS = 7;
const TRIALS_PER_LEVEL = 100;

/** A random mask of exactly k of the 24 positions. */
function randomErrorMask(k: number): number {
  const positions = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  let mask = 0;
  for (let i = 0; i < k; i++) mask |= 1 << positions[i];
  return mask;
}

type Outcome = 'clean' | 'corrected' | 'detected' | 'miscorrected';

interface TrialRow {
  errors: number;
  corrected: number;
  detected: number;
  miscorrected: number;
}

interface BitCellProps {
  value: number;
  tone: 'plain' | 'message' | 'parity' | 'flipped' | 'fixed';
}

const TONES: Record<BitCellProps['tone'], string> = {
  plain: 'bg-secondary text-foreground/80',
  message: 'bg-primary/10 text-violet-800 dark:text-violet-200',
  parity: 'bg-secondary text-muted-foreground',
  flipped: 'bg-rose-500 text-white font-bold ring-2 ring-rose-300 dark:ring-rose-700',
  fixed: 'bg-emerald-500 text-white font-bold ring-2 ring-emerald-300 dark:ring-emerald-700',
};

function BitRow({
  word,
  length,
  tones,
}: {
  word: number;
  length: number;
  tones: (i: number) => BitCellProps['tone'];
}) {
  return (
    <div className="grid grid-cols-12 sm:grid-cols-[repeat(24,minmax(0,1fr))] gap-[2px]">
      {Array.from({ length }, (_, i) => (
        <div
          key={i}
          className={`text-center font-mono text-[11px] sm:text-xs leading-6 rounded-sm ${TONES[tones(i)]}`}
        >
          {(word >> i) & 1}
        </div>
      ))}
    </div>
  );
}

export function NoisyChannel() {
  const generators = useMemo(() => golayGenerators(), []);

  const encode = useCallback(
    (message: number) => {
      let word = 0;
      for (let i = 0; i < K; i++) {
        if (message & (1 << i)) word ^= generators[i];
      }
      return word;
    },
    [generators],
  );

  // Deterministic starting state — random defaults would not survive hydration.
  const [message, setMessage] = useState(0b011010110001);
  const [errorCount, setErrorCount] = useState(2);
  const [errorMask, setErrorMask] = useState((1 << 4) | (1 << 17));
  const [trials, setTrials] = useState<TrialRow[] | null>(null);
  const [running, setRunning] = useState(false);

  const sent = useMemo(() => encode(message), [encode, message]);
  const received = sent ^ errorMask;
  const decoded = useMemo(() => golayDecode(received), [received]);

  const outcome: Outcome =
    decoded === null
      ? 'detected'
      : decoded.codeword !== sent
        ? 'miscorrected'
        : errorMask === 0
          ? 'clean'
          : 'corrected';

  const repairMask = decoded === null ? 0 : decoded.codeword ^ received;
  const recoveredMessage = decoded === null ? null : decoded.codeword & 0xfff;

  const reroll = (k: number) => setErrorMask(randomErrorMask(k));

  const runTrials = () => {
    setRunning(true);
    // 800 decodes, each a scan of 4096 codewords: about 25 ms in total, so a
    // synchronous run is fine. Anything larger would need chunking.
    const rows: TrialRow[] = [];
    for (let k = 0; k <= MAX_ERRORS; k++) {
      let corrected = 0;
      let detected = 0;
      let miscorrected = 0;
      for (let t = 0; t < TRIALS_PER_LEVEL; t++) {
        const m = Math.floor(Math.random() * 4096);
        const codeword = encode(m);
        const result = golayDecode(codeword ^ randomErrorMask(k));
        if (result === null) detected++;
        else if (result.codeword === codeword) corrected++;
        else miscorrected++;
      }
      rows.push({ errors: k, corrected, detected, miscorrected });
    }
    setTrials(rows);
    setRunning(false);
  };

  const banner = {
    clean: {
      text: 'No noise — the codeword arrived exactly as sent.',
      className: 'bg-secondary text-foreground/80',
    },
    corrected: {
      text: `${errorCount} error${errorCount === 1 ? '' : 's'} flipped, ${errorCount} error${errorCount === 1 ? '' : 's'} repaired. The original 12-bit message is back, exactly.`,
      className: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-200',
    },
    detected: {
      text: `${errorCount} errors put the received word outside every sphere. The receiver knows the block is corrupt and refuses to guess — a clean failure, and the best possible one.`,
      className: 'bg-amber-50 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200',
    },
    miscorrected: {
      text: `${errorCount} errors carried the word into a different sphere. The decoder repaired it with total confidence — into the wrong message. This is the dangerous failure.`,
      className: 'bg-rose-50 dark:bg-rose-900/30 text-rose-800 dark:text-rose-200',
    },
  }[outcome];

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="p-4 space-y-5">
        {/* Message */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h4 className="text-sm font-semibold text-foreground">
              1 · The message — 12 bits
            </h4>
            <ActionButton primary onClick={() => setMessage(Math.floor(Math.random() * 4096))}>
              Random message
            </ActionButton>
          </div>
          <div className="grid grid-cols-12 gap-[2px] max-w-md">
            {Array.from({ length: K }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setMessage(message ^ (1 << i))}
                className="text-center font-mono text-xs leading-7 rounded-sm bg-primary/10 text-violet-800 dark:text-violet-200 hover:bg-violet-200 dark:hover:bg-violet-800/60 transition-colors"
                aria-label={`Toggle message bit ${i}`}
              >
                {(message >> i) & 1}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Click any bit to change the message. All 4,096 of them are legal.
          </p>
        </div>

        {/* Encode */}
        <div>
          <h4 className="text-sm font-semibold text-foreground mb-2">
            2 · Encoded — 24 bits sent down the channel
          </h4>
          <BitRow
            word={sent}
            length={N}
            tones={(i) => (i < K ? 'message' : 'parity')}
          />
          <p className="mt-1 text-xs text-muted-foreground">
            The code is systematic: the first twelve bits{' '}
            <span className="text-module">are</span> the
            message, and the last twelve are check bits built from the quadratic
            residues mod 11. Any two of the 4,096 codewords differ in at least 8
            places.
          </p>
        </div>

        {/* Noise */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h4 className="text-sm font-semibold text-foreground">
              3 · The channel flips {errorCount} bit{errorCount === 1 ? '' : 's'}
            </h4>
            <ActionButton primary tone="rose" onClick={() => reroll(errorCount)}>
              Re-roll the noise
            </ActionButton>
          </div>
          <RangeInput
            min={0}
            max={MAX_ERRORS}
            step={1}
            value={errorCount}
            onChange={(e) => {
              const k = Number(e.target.value);
              setErrorCount(k);
              reroll(k);
            }}
            className="w-full"
            aria-label="Number of bit errors"
          />
          <div className="flex justify-between text-[10px] font-mono text-muted-foreground px-0.5">
            {Array.from({ length: MAX_ERRORS + 1 }, (_, i) => (
              <span key={i} className={i === errorCount ? 'text-rose-500 font-bold' : undefined}>
                {i}
              </span>
            ))}
          </div>
          <div className="mt-3">
            <BitRow
              word={received}
              length={N}
              tones={(i) => ((errorMask >> i) & 1 ? 'flipped' : i < K ? 'message' : 'parity')}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Received word. Flipped positions:{' '}
              <span className="font-mono text-rose-600 dark:text-rose-400">
                {errorMask === 0 ? 'none' : support(errorMask).join(', ')}
              </span>
            </p>
          </div>
        </div>

        {/* Decode */}
        <div>
          <h4 className="text-sm font-semibold text-foreground mb-2">
            4 · Decode — find the nearest of the 4,096 sphere centres
          </h4>
          {decoded === null ? (
            <div className="rounded-md border border-dashed border-amber-400 dark:border-amber-600 p-4 text-center">
              <p className="font-mono text-sm text-amber-600 dark:text-amber-400">
                no codeword within distance 3
              </p>
            </div>
          ) : (
            <>
              <BitRow
                word={decoded.codeword}
                length={N}
                tones={(i) =>
                  (repairMask >> i) & 1 ? 'fixed' : i < K ? 'message' : 'parity'
                }
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Nearest codeword, {decoded.errors} flip
                {decoded.errors === 1 ? '' : 's'} away. Recovered message{' '}
                <span
                  className={`font-mono ${
                    recoveredMessage === message
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {Array.from({ length: K }, (_, i) => ((recoveredMessage ?? 0) >> i) & 1).join('')}
                </span>{' '}
                versus sent{' '}
                <span className="font-mono text-foreground/80">
                  {Array.from({ length: K }, (_, i) => (message >> i) & 1).join('')}
                </span>
                {recoveredMessage !== message && (
                  <span className="text-rose-600 dark:text-rose-400">
                    {' '}
                    — {popcount((recoveredMessage ?? 0) ^ message)} message bits wrong
                  </span>
                )}
              </p>
            </>
          )}
          <div className={`mt-3 rounded-md p-3 text-xs leading-relaxed ${banner.className}`}>
            {banner.text}
            {errorCount === 5 && outcome === 'miscorrected' && (
              <span>
                {' '}
                Five errors always do this, and never by chance: any five of the
                24 positions lie inside exactly one octad, and that octad is a
                codeword sitting three flips from the received word.
              </span>
            )}
          </div>
        </div>

        {/* Trials */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h4 className="text-sm font-semibold text-foreground">
              5 · The cliff
            </h4>
            <ActionButton primary onClick={runTrials} disabled={running}>
              Run {TRIALS_PER_LEVEL} trials at each error count
            </ActionButton>
          </div>
          {trials === null ? (
            <p className="text-xs text-muted-foreground">
              800 random transmissions, 800 honest nearest-codeword searches. The
              boundary between 3 and 4 is not a slope; it is a wall.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-muted-foreground text-left">
                    <th className="py-1 pr-3 font-medium">Errors</th>
                    <th className="py-1 pr-3 font-medium">Recovered</th>
                    <th className="py-1 pr-3 font-medium">Detected only</th>
                    <th className="py-1 pr-3 font-medium">Silently wrong</th>
                    <th className="py-1 font-medium w-1/3">Success</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {trials.map((row) => (
                    <tr
                      key={row.errors}
                      className="border-t border-gray-100 dark:border-gray-800"
                    >
                      <td className="py-1 pr-3 text-foreground/80">{row.errors}</td>
                      <td className="py-1 pr-3 text-emerald-600 dark:text-emerald-400">
                        {row.corrected}
                      </td>
                      <td className="py-1 pr-3 text-amber-600 dark:text-amber-400">
                        {row.detected}
                      </td>
                      <td className="py-1 pr-3 text-rose-600 dark:text-rose-400">
                        {row.miscorrected}
                      </td>
                      <td className="py-1">
                        <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full bg-emerald-500"
                            style={{ width: `${(row.corrected / TRIALS_PER_LEVEL) * 100}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="p-4 border-t border-border bg-muted/50">
        <p className="text-xs text-muted-foreground leading-relaxed">
          The decoder here is deliberately unsophisticated: it compares the
          received word against all 4,096 codewords and keeps the closest one,
          which is precisely the geometric picture of &ldquo;which sphere did
          this land in?&rdquo;. Real hardware uses syndrome tables instead and
          gets the same answer thousands of times faster — the geometry is what
          decides the outcome, not the algorithm.
        </p>
      </div>
    </div>
  );
}
