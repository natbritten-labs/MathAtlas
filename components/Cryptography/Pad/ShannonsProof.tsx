'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  TOY_SIZE,
  TOY_WORDS,
  ciphertextDistribution,
  consistentKeys,
  entropyBits,
  interceptToy,
  mutualInformation,
  posteriorAfterCiphertext,
  toyCipher,
  toyEncrypt,
  toyIndex,
  toyName,
  toyPrior,
  type ToyCipherId,
} from '@/lib/crypto/pad';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { INK, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { ProbGrid } from './ProbGrid';

/**
 * Shannon's theorem in a world small enough to enumerate: every two-letter message, a prior the reader
 * sets, four ciphers. Eve picks an intercepted ciphertext and Bayes' rule, computed exactly over all
 * keys, gives her posterior. For the one-time pad it is the prior, cell for cell; for every cipher that
 * breaks one of the pad's conditions it moves.
 */

const CIPHERS: { value: ToyCipherId; label: string; blurb: string }[] = [
  { value: 'otp', label: 'One-time pad', blurb: 'two independent random key letters: 676 equally likely keys' },
  { value: 'caesar', label: 'Short key, reused', blurb: 'one random shift used for both letters (Caesar): 26 keys' },
  { value: 'biased', label: 'Biased key', blurb: 'key letters from a bad generator that only outputs A–M: 169 keys' },
  { value: 'seeded', label: 'Pad from a small seed', blurb: 'a pad stretched from a 4-bit seed: only 16 keys' },
];

const NAMED = TOY_WORDS.map((w) => toyIndex(w)!);
const NONE: number[] = [];
const DEFAULT_WEIGHTS = [40, 30, 20];
const DEFAULT_REST = 10;
const pct = (p: number) => (p >= 0.001 ? `${(p * 100).toFixed(1)}%` : p > 0 ? '< 0.1%' : '0%');

/** Prior and posterior side by side for the messages that matter most. */
function CompareBars({ prior, posterior }: { prior: Float64Array; posterior: Float64Array | null }) {
  const rows = useMemo(() => {
    const chosen = new Set<number>(NAMED);
    if (posterior) {
      const order = Array.from({ length: TOY_SIZE }, (_, m) => m).sort((a, b) => posterior[b] - posterior[a]);
      for (const m of order) {
        if (chosen.size >= 7) break;
        if (posterior[m] > 0) chosen.add(m);
      }
    }
    return Array.from(chosen);
  }, [posterior]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 40;
      const right = 54;
      const top = 8;
      const rowH = (height - top - 6) / rows.length;
      const barW = width - left - right;
      rows.forEach((m, i) => {
        const y = top + i * rowH;
        label(ctx, toyName(m), left - 8, y + rowH / 2, NAMED.includes(m) ? INK.text : INK.dim, 'right');
        const h = Math.max(3, rowH * 0.32);
        const p0 = prior[m];
        const p1 = posterior ? posterior[m] : 0;
        ctx.fillStyle = INK.panel;
        ctx.fillRect(left, y + rowH / 2 - h - 1, barW, h);
        ctx.fillRect(left, y + rowH / 2 + 1, barW, h);
        ctx.fillStyle = INK.plain;
        ctx.fillRect(left, y + rowH / 2 - h - 1, Math.max(p0 > 0 ? 1 : 0, p0 * barW), h);
        if (posterior) {
          ctx.fillStyle = INK.attack;
          ctx.fillRect(left, y + rowH / 2 + 1, Math.max(p1 > 0 ? 1 : 0, p1 * barW), h);
        }
        label(ctx, pct(p0), left + barW + 6, y + rowH / 2 - h / 2 - 1, INK.plain);
        label(ctx, posterior ? pct(p1) : '—', left + barW + 6, y + rowH / 2 + h / 2 + 2, INK.attack);
      });
    },
    [rows, prior, posterior],
  );
  return (
    <canvas
      ref={ref}
      className="h-[260px] w-full bg-background"
      role="img"
      aria-label="Bars for the named messages and the most likely messages after the interception: prior probability above, posterior below."
    />
  );
}

export function ShannonsProof() {
  const [cipherId, setCipherId] = useState<ToyCipherId>('otp');
  const [weights, setWeights] = useState<number[]>(DEFAULT_WEIGHTS);
  const [rest, setRest] = useState(DEFAULT_REST);
  /** The last interception: the message Alice sent and which key (by position in the cipher's list). */
  const [sent, setSent] = useState<{ m: number; keyIndex: number }>({ m: NAMED[0], keyIndex: 123 });
  /** A ciphertext Eve picked from the grid instead, if any. */
  const [picked, setPicked] = useState<number | null>(null);
  const [reveal, setReveal] = useState(false);

  const cipher = useMemo(() => toyCipher(cipherId), [cipherId]);
  const userPrior = useMemo(() => toyPrior(weights, rest), [weights, rest]);
  // With every weight at zero there is no prior; fall back to all 676 messages equally likely.
  const prior = useMemo(() => userPrior ?? toyPrior([1, 1, 1], TOY_SIZE - 3)!, [userPrior]);
  const pc = useMemo(() => ciphertextDistribution(prior, cipher), [prior, cipher]);
  const info = useMemo(() => mutualInformation(prior, cipher), [prior, cipher]);
  const hm = useMemo(() => entropyBits(prior), [prior]);

  const c = picked ?? toyEncrypt(sent.m, cipher.keys[sent.keyIndex % cipher.keys.length]);
  const posterior = useMemo(() => posteriorAfterCiphertext(prior, cipher, c), [prior, cipher, c]);
  const keysFit = consistentKeys(prior, cipher, c);
  const possibleBefore = prior.reduce((s, p) => s + (p > 0 ? 1 : 0), 0);
  const possibleAfter = posterior ? posterior.reduce((s, p) => s + (p > 0 ? 1 : 0), 0) : 0;

  // The biggest change any message's probability makes.
  const shift = useMemo(() => {
    if (!posterior) return null;
    let best = 0;
    let at = 0;
    for (let m = 0; m < TOY_SIZE; m++) {
      const d = Math.abs(posterior[m] - prior[m]);
      if (d > best) {
        best = d;
        at = m;
      }
    }
    return { m: at, d: best };
  }, [posterior, prior]);

  const intercept = () => {
    const r = interceptToy(seededRng(freshSeed()), prior, cipher);
    setSent({ m: r.m, keyIndex: cipher.keys.indexOf(r.key) });
    setPicked(null);
  };

  const setWeight = (i: number, v: number) => setWeights((w) => w.map((x, j) => (j === i ? v : x)));
  const blurb = CIPHERS.find((x) => x.value === cipherId)!.blurb;

  return (
    <DemoFrame>
      <div className="grid gap-2 p-3 sm:grid-cols-3" style={{ background: INK.background }}>
        <div>
          <div className="text-xs font-semibold" style={{ color: INK.cipher }}>
            Ciphertexts Eve might intercept, P(C)
          </div>
          <div className="text-[10px] text-muted-foreground">tap a cell to intercept that one</div>
          <ProbGrid
            probs={pc}
            colour={INK.cipher}
            marked={NONE}
            selected={c}
            onPick={(m) => setPicked(m)}
            ariaLabel="A 26 by 26 grid of every two-letter ciphertext, bright where it is likely. Tap a cell to choose the intercepted ciphertext."
          />
        </div>
        <div>
          <div className="text-xs font-semibold" style={{ color: INK.plain }}>
            Before: Eve’s prior, P(M)
          </div>
          <div className="text-[10px] text-muted-foreground">row = first letter, column = second; NO, GO, OK outlined</div>
          <ProbGrid probs={prior} colour={INK.plain} marked={NAMED} ariaLabel="Every two-letter message, bright where the prior makes it likely." />
        </div>
        <div>
          <div className="text-xs font-semibold" style={{ color: INK.attack }}>
            After: P(M | C = {toyName(c)})
          </div>
          <div className="text-[10px] text-muted-foreground">
            {posterior ? 'the same grid, after Bayes’ rule' : 'this ciphertext cannot occur'}
          </div>
          <ProbGrid
            probs={posterior}
            colour={INK.attack}
            marked={NAMED}
            ariaLabel="Every two-letter message, bright where it is likely after seeing the ciphertext."
          />
        </div>
      </div>
      <div className="px-3 pb-3" style={{ background: INK.background }}>
        <CompareBars prior={prior} posterior={posterior} />
      </div>
      <DemoControls>
        <OptionGroup<ToyCipherId>
          aria-label="Cipher"
          options={CIPHERS.map(({ value, label: l }) => ({ value, label: l }))}
          value={cipherId}
          onValueChange={(v) => {
            setCipherId(v);
            setPicked(null);
          }}
        />
        <p className="text-xs text-muted-foreground">{blurb}.</p>
        <div className="grid gap-3 sm:grid-cols-4">
          {TOY_WORDS.map((w, i) => (
            <LabeledSlider
              key={w}
              label={`weight of ${w}`}
              value={weights[i]}
              displayValue={pct(prior[NAMED[i]])}
              min={0}
              max={100}
              onValueChange={(v) => setWeight(i, Math.round(v))}
            />
          ))}
          <LabeledSlider
            label="all 673 others"
            value={rest}
            displayValue={pct(prior[toyIndex('AA')!] * (TOY_SIZE - 3))}
            min={0}
            max={100}
            onValueChange={(v) => setRest(Math.round(v))}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={intercept}>
            Intercept a new message
          </ActionButton>
          <ToggleButton pressed={reveal} onPressedChange={setReveal} disabled={picked !== null}>
            Show what Alice sent
          </ToggleButton>
          <ActionButton
            onClick={() => {
              setWeights(DEFAULT_WEIGHTS);
              setRest(DEFAULT_REST);
            }}
          >
            Reset the prior
          </ActionButton>
          <span className="font-mono text-sm">
            <span style={{ color: INK.cipher }}>intercepted {toyName(c)}</span>
            {picked === null && reveal && <span style={{ color: INK.plain }}> · Alice sent {toyName(sent.m)}</span>}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${info.toFixed(info < 1e-9 ? 0 : 3)} bits`} label="I(M; C): what a ciphertext tells Eve on average" tone="rose" alarming={info > 1e-9} />
          <DemoStat value={`${hm.toFixed(2)} bits`} label="H(M): her uncertainty before" tone="blue" />
          <DemoStat value={`${keysFit} of ${cipher.keys.length}`} label={`keys that decrypt ${toyName(c)} to an allowed message`} tone="amber" />
          <DemoStat value={posterior ? `${possibleAfter} of ${possibleBefore}` : '—'} label="messages still possible" />
        </div>
        <DemoCallout tone={info < 1e-9 ? 'emerald' : 'rose'}>
          {!userPrior
            ? 'Every weight is zero, so there is no prior: the grids show all 676 messages equally likely instead. '
            : ''}
          {!posterior
            ? `With this cipher and prior, ${toyName(c)} can never be sent: no allowed message and key produce it. Intercept a new message or tap a brighter cell.`
            : cipherId === 'otp'
              ? `The posterior is the prior, cell for cell: every one of the 676 keys is equally likely and exactly one takes each message to ${toyName(c)}. Seeing the ciphertext changes nothing, whatever the prior.`
              : shift && shift.d > 1e-9
                ? `Seeing ${toyName(c)} moves Eve’s belief: ${toyName(shift.m)} goes from ${pct(prior[shift.m])} to ${pct(posterior[shift.m])}, and only ${possibleAfter} of ${possibleBefore} messages remain possible. On average a ciphertext gives her ${info.toFixed(2)} of the ${hm.toFixed(2)} bits she was missing.`
                : `This particular ciphertext happens to leave the prior unchanged, but others do not: on average a ciphertext gives Eve ${info.toFixed(2)} bits.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.cipher}>ciphertext probabilities</Key>
          <Key colour={INK.plain}>prior (before)</Key>
          <Key colour={INK.attack}>posterior (after)</Key>
          <Key colour={INK.changed}>the intercepted ciphertext</Key>
        </Legend>
        <DemoNote>
          Every number is computed exactly by going through all keys: P(M = m | C = c) is P(m) times the total probability of the keys that
          take m to c, divided by P(c). Brightness is on a log scale from 0.01% (dark) to 100%; an empty cell has probability exactly 0. Each
          cipher shifts each letter by a key letter (A = 0, …, Z = 25), mod 26.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
