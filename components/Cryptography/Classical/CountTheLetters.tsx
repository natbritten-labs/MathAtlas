'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { applySubstitution, frequencyKey, keyspaceBits, keyspaceSize, randomKey } from '@/lib/crypto/classical';
import { ALPHABET, ENGLISH_BY_FREQUENCY, ENGLISH_FREQUENCIES, SAMPLE_TEXTS, commonBigrams, commonWords, letterCounts } from '@/lib/crypto/english';
import { formatBig } from '@/lib/crypto/bigint';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { INK, MONO, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { RunText, TextBox, sampleText } from './shared';

/**
 * Count the Letters. A sample passage under a random substitution key. Two bar charts: the ciphertext's
 * letter counts, commonest first, and English letter frequencies, commonest first. The reader pairs a
 * ciphertext letter with an English letter by tapping one bar and then the other, and the partial
 * decryption fills in. "Suggest by frequency" pairs them rank for rank; "reveal key" checks the result.
 */

const DEFAULT_SEED = 1586;
/** English pairs and three-letter words to compare with the ciphertext's. */
const ENGLISH_PAIRS = ['TH', 'HE', 'IN', 'ER', 'AN', 'RE', 'ND', 'ON'];
const ENGLISH_TRIPLES = ['THE', 'AND', 'FOR', 'WAS', 'HIS'];

type Mapping = (string | null)[];
const empty = (): Mapping => new Array<string | null>(26).fill(null);

const KEYSPACE = keyspaceSize();
const KEYSPACE_TEXT = formatBig(KEYSPACE, 30);

export function CountTheLetters() {
  const [sampleId, setSampleId] = useState('gold-bug');
  const [seed, setSeed] = useState(DEFAULT_SEED);
  const [mapping, setMapping] = useState<Mapping>(empty);
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);

  const plaintext = sampleText(sampleId);
  const key = useMemo(() => randomKey(seededRng(seed)), [seed]);
  const ciphertext = useMemo(() => applySubstitution(plaintext, key).toUpperCase(), [plaintext, key]);
  const counts = useMemo(() => letterCounts(ciphertext), [ciphertext]);
  const total = counts.reduce((a, b) => a + b, 0);
  /** Ciphertext letters, commonest first (ties alphabetical). */
  const cipherOrder = useMemo(
    () =>
      ALPHABET.split('')
        .map((_, j) => j)
        .sort((a, b) => counts[b] - counts[a] || a - b),
    [counts],
  );
  /** truth[j]: the plaintext letter that ciphertext letter j stands for. */
  const truth = useMemo(() => {
    const t = new Array<string>(26);
    for (let i = 0; i < 26; i++) t[key.charCodeAt(i) - 65] = ALPHABET[i];
    return t;
  }, [key]);

  const reset = () => {
    setMapping(empty());
    setSelected(null);
    setRevealed(false);
  };

  const assign = (cipherLetter: number, plainLetter: string) => {
    setMapping((m) => {
      const next = m.slice();
      // A plaintext letter can stand for only one ciphertext letter: free it first.
      for (let j = 0; j < 26; j++) if (next[j] === plainLetter) next[j] = null;
      next[cipherLetter] = next[cipherLetter] === plainLetter ? null : plainLetter;
      return next;
    });
    setSelected(null);
  };

  const assigned = mapping.reduce((n, p, j) => n + (p !== null && counts[j] > 0 ? 1 : 0), 0);
  const correctLetters = mapping.reduce((n, p, j) => n + (p !== null && counts[j] > 0 && p === truth[j] ? 1 : 0), 0);
  const correctText = mapping.reduce((n, p, j) => n + (p !== null && p === truth[j] ? counts[j] : 0), 0);
  const presentLetters = counts.filter((c) => c > 0).length;

  // Layout shared by drawing and tapping.
  const layout = (w: number, h: number) => {
    const left = 8;
    const col = (w - 2 * left) / 26;
    const mid = h / 2;
    return { left, col, mid, top: 30, bottom: h - 20 };
  };

  const ref = useCanvas(
    (ctx, w, h) => {
      const { left, col, mid, top, bottom } = layout(w, h);
      const maxCipher = Math.max(...counts.map((c) => c / Math.max(1, total)), ENGLISH_FREQUENCIES[4]);
      const barTop = (f: number) => (mid - 34 - top) * (f / maxCipher);
      const barBottom = (f: number) => (bottom - (mid + 34)) * (f / maxCipher);
      label(ctx, 'ciphertext letters, commonest first', left + 2, 10, INK.cipher);
      label(ctx, 'English letters, commonest first', left + 2, h - 9, INK.plain);
      const cipherX = new Map<number, number>();
      const plainX = new Map<string, number>();
      cipherOrder.forEach((j, r) => cipherX.set(j, left + (r + 0.5) * col));
      ENGLISH_BY_FREQUENCY.split('').forEach((c, r) => plainX.set(c, left + (r + 0.5) * col));
      // Pair lines between the two rows of labels.
      for (let j = 0; j < 26; j++) {
        const p = mapping[j];
        if (!p) continue;
        const wrong = revealed && p !== truth[j];
        ctx.strokeStyle = wrong ? INK.muted : INK.attack;
        ctx.lineWidth = 1.6;
        ctx.setLineDash(wrong ? [3, 3] : []);
        ctx.beginPath();
        ctx.moveTo(cipherX.get(j)!, mid - 14);
        ctx.lineTo(plainX.get(p)!, mid + 14);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      // Ciphertext bars, upwards.
      cipherOrder.forEach((j, r) => {
        const x = left + r * col;
        const f = counts[j] / Math.max(1, total);
        const hgt = barTop(f);
        const isSel = selected === j;
        ctx.fillStyle = isSel ? INK.accent : mapping[j] ? INK.cipher : 'rgba(251, 113, 133, 0.55)';
        ctx.fillRect(x + col * 0.15, mid - 30 - hgt, col * 0.7, hgt);
        if (isSel) {
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, top - 4, col - 2, mid - 20 - top);
        }
        ctx.font = MONO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isSel ? INK.accent : INK.cipher;
        ctx.fillText(ALPHABET[j], x + col / 2, mid - 20);
        const p = mapping[j];
        if (p) {
          ctx.fillStyle = revealed && p !== truth[j] ? INK.muted : INK.attack;
          ctx.fillText(p.toLowerCase(), x + col / 2, mid - 36 - hgt);
        }
      });
      // English bars, downwards.
      ENGLISH_BY_FREQUENCY.split('').forEach((c, r) => {
        const x = left + r * col;
        const f = ENGLISH_FREQUENCIES[c.charCodeAt(0) - 65];
        const hgt = barBottom(f);
        const taken = mapping.includes(c);
        ctx.fillStyle = taken ? INK.plain : 'rgba(56, 189, 248, 0.5)';
        ctx.fillRect(x + col * 0.15, mid + 30, col * 0.7, hgt);
        ctx.font = MONO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = selected !== null ? INK.text : INK.plain;
        ctx.fillText(c.toLowerCase(), x + col / 2, mid + 20);
      });
      if (selected !== null) {
        label(ctx, `now tap the English letter that ${ALPHABET[selected]} stands for`, w / 2, mid, INK.accent, 'center');
      }
    },
    [counts, total, cipherOrder, mapping, selected, revealed, truth],
  );

  const onTap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const rect = e.currentTarget.getBoundingClientRect();
    const { left, col, mid } = layout(rect.width, rect.height);
    const r = Math.floor((x - left) / col);
    if (r < 0 || r > 25) return;
    if (y < mid) {
      const j = cipherOrder[r];
      setSelected((s) => (s === j ? null : j));
    } else if (selected !== null) {
      assign(selected, ENGLISH_BY_FREQUENCY[r]);
    }
  };

  /** The ciphertext with every paired letter replaced by its guess, in lower case. */
  const partial = useMemo(
    () =>
      ciphertext.replace(/[A-Z]/g, (c) => {
        const p = mapping[c.charCodeAt(0) - 65];
        return p ? p.toLowerCase() : c;
      }),
    [ciphertext, mapping],
  );

  const cipherPairs = useMemo(() => commonBigrams(ciphertext, 8), [ciphertext]);
  const cipherTriples = useMemo(() => commonWords(ciphertext, 3, 5), [ciphertext]);
  const decode = (s: string) =>
    s
      .split('')
      .map((c) => mapping[c.charCodeAt(0) - 65]?.toLowerCase() ?? '·')
      .join('');

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        onClick={onTap}
        className="h-[320px] w-full cursor-pointer select-none"
        aria-label="Two bar charts: ciphertext letter counts, commonest first, above English letter frequencies, commonest first. Tap a ciphertext bar and then an English letter to pair them."
      />
      <DemoControls>
        <TextBox title="The partial decryption: your guesses in lower case, unsolved ciphertext in capitals">
          <RunText
            text={partial}
            styleOf={(i) => {
              const code = ciphertext.charCodeAt(i) - 65;
              if (code < 0 || code > 25) return 'other';
              const p = mapping[code];
              if (!p) return 'cipher';
              return revealed && p !== truth[code] ? 'wrong' : 'guess';
            }}
            styles={{
              other: { color: INK.dim },
              cipher: { color: INK.cipher, opacity: 0.75 },
              guess: { color: INK.attack, fontWeight: 600 },
              wrong: { color: INK.changed, textDecoration: 'line-through' },
            }}
          />
        </TextBox>
        {selected !== null && (
          <DemoCallout tone="emerald">
            Ciphertext {ALPHABET[selected]} is selected ({counts[selected]} times, {((100 * counts[selected]) / Math.max(1, total)).toFixed(1)}% of the
            letters). Tap an English letter in the lower chart to pair it, or tap {ALPHABET[selected]} again to cancel.
          </DemoCallout>
        )}
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { setMapping(frequencyKey(ciphertext).split('').map((c, j) => (counts[j] > 0 ? c : null))); setSelected(null); }}>
            Suggest by frequency
          </ActionButton>
          <ActionButton onClick={reset}>Clear guesses</ActionButton>
          <ActionButton
            onClick={() => {
              setSeed(freshSeed());
              reset();
            }}
          >
            New random key
          </ActionButton>
          <ToggleButton pressed={revealed} onPressedChange={setRevealed} tone="rose">
            {revealed ? 'Hide the key' : 'Reveal the key'}
          </ToggleButton>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            Passage
            <select
              value={sampleId}
              onChange={(e) => {
                setSampleId(e.target.value);
                reset();
              }}
              className="min-w-0 max-w-full rounded-md border border-input bg-background px-2 py-1 text-sm text-foreground"
            >
              {SAMPLE_TEXTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border/60 p-3 text-xs">
            <div className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground">Commonest pairs inside words</div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono">
              {cipherPairs.map((t) => (
                <span key={t.text}>
                  <span style={{ color: INK.cipher }}>{t.text}</span>
                  <span className="text-muted-foreground">×{t.count}</span> <span style={{ color: INK.attack }}>{decode(t.text)}</span>
                </span>
              ))}
            </div>
            <div className="mt-1 text-muted-foreground">
              In English: <span className="font-mono" style={{ color: INK.plain }}>{ENGLISH_PAIRS.join(' ').toLowerCase()}</span>
            </div>
          </div>
          <div className="rounded-lg border border-border/60 p-3 text-xs">
            <div className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground">Commonest three-letter words</div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono">
              {cipherTriples.map((t) => (
                <span key={t.text}>
                  <span style={{ color: INK.cipher }}>{t.text}</span>
                  <span className="text-muted-foreground">×{t.count}</span> <span style={{ color: INK.attack }}>{decode(t.text)}</span>
                </span>
              ))}
            </div>
            <div className="mt-1 text-muted-foreground">
              In English: <span className="font-mono" style={{ color: INK.plain }}>{ENGLISH_TRIPLES.join(' ').toLowerCase()}</span>
            </div>
          </div>
        </div>

        {revealed && (
          <div className="relative overflow-x-auto rounded-lg border border-border/60 p-3">
            <div className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground">The key: plaintext letter above, its ciphertext letter below</div>
            <div className="grid min-w-[26rem] grid-cols-[repeat(26,minmax(0,1fr))] text-center font-mono text-xs">
              {ALPHABET.split('').map((c) => (
                <span key={c} style={{ color: INK.plain }}>
                  {c.toLowerCase()}
                </span>
              ))}
              {key.split('').map((c, i) => (
                <span key={i} style={{ color: INK.key }}>
                  {c}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${assigned} / ${presentLetters}`} label="ciphertext letters paired (of those that occur)" tone="rose" />
          <DemoStat
            value={revealed ? `${correctLetters} / ${assigned}` : '—'}
            label={revealed ? 'pairings that match the key' : 'pairings that match: shown after Reveal'}
            tone="rose"
          />
          <DemoStat
            value={revealed ? `${Math.round((100 * correctText) / Math.max(1, total))}%` : '—'}
            label="of the text’s letters now right"
            tone="rose"
          />
          <DemoStat value="26! ≈ 2^88.4" label="possible keys" tone="amber" />
        </div>
        <DemoCallout tone="amber">
          <MathText>{`There are 26! = ${KEYSPACE_TEXT} ≈ 4.03 × 10^26 keys, about 2^${keyspaceBits().toFixed(1)}: more than a computer checking a billion keys a second could try in ten billion years.`}</MathText>{' '}
          Counting letters ignores almost all of them. The commonest symbol is very likely e, the next few are among t, a, o, i, n, and pairs
          and short words settle the rest.
        </DemoCallout>
        <Legend>
          <Key colour={INK.cipher}>ciphertext</Key>
          <Key colour={INK.plain}>English frequencies</Key>
          <Key colour={INK.attack}>your guesses (what the attack recovers)</Key>
          <Key colour={INK.changed}>a guess the key shows is wrong</Key>
        </Legend>
        <DemoNote>
          English frequencies are the standard published table (Lewand, 2000). Tap a ciphertext bar, then an English letter; tapping a pair
          again removes it. The key comes from a seeded generator: fine for a demo, but real keys come from a secure random source.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
