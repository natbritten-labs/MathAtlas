'use client';

import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { applySubstitution, createSolver, letterAccuracy, randomKey, type Solver } from '@/lib/crypto/classical';
import { ALPHABET, englishQuadgramAverage, lettersOnly, quadgramScorePerQuadgram } from '@/lib/crypto/english';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { MessagePicker, OWN, RunText, TextBox, cleanText, cutAfterLetters, sampleText } from './shared';
import { ScorePlot } from './ScorePlot';

/**
 * Climbing to the Message. The hill-climbing solver from lib/crypto/classical runs live on a
 * substitution ciphertext: each trial swaps two letters of the decryption key and keeps the swap if the
 * text looks more like English (higher quadgram score). Letters that change flash; the score is plotted
 * against trials with restarts marked; the current key is shown as two alphabet rows.
 */

const MAX_LENGTH = 1500;
const MIN_LETTERS = 60;
const DEFAULT_KEY_SEED = 1843;
const DEFAULT_SOLVER_SEED = 7;
/** How long a changed letter stays highlighted, in seconds. */
const FLASH = 0.6;

type Speed = 'slow' | 'medium' | 'fast';
const TRIALS_PER_FRAME: Record<Speed, number> = { slow: 2, medium: 40, fast: 800 };

interface Snapshot {
  key: string;
  plaintext: string;
  trials: number;
  accepted: number;
  restarts: number;
  score: number;
  bestScore: number;
  settled: boolean;
  lastTrial: Solver['lastTrial'];
  /** Bumped on every update so the plot redraws. */
  version: number;
}

const snap = (s: Solver, version: number): Snapshot => ({
  key: s.key,
  plaintext: s.plaintext,
  trials: s.trials,
  accepted: s.accepted,
  restarts: s.restarts,
  score: s.score,
  bestScore: s.bestScore,
  settled: s.settled,
  lastTrial: s.lastTrial,
  version,
});

export function ClimbingToTheMessage() {
  const [source, setSource] = useState('mary');
  const [own, setOwn] = useState('');
  const [keySeed, setKeySeed] = useState(DEFAULT_KEY_SEED);
  const [solverSeed, setSolverSeed] = useState(DEFAULT_SOLVER_SEED);
  const [speed, setSpeed] = useState<Speed>('medium');
  const [running, setRunning] = useState(false);
  const [lengthChoice, setLengthChoice] = useState<number | null>(null);

  const typed = source === OWN ? cleanText(own, MAX_LENGTH) : sampleText(source);
  const message = useDeferredValue(typed);
  const totalLetters = useMemo(() => lettersOnly(message).length, [message]);
  const maxLetters = Math.max(totalLetters, 1);
  const length = Math.min(lengthChoice ?? totalLetters, totalLetters);
  const key = useMemo(() => randomKey(seededRng(keySeed)), [keySeed]);

  // The ciphertext the solver sees, cut after the first `length` letters, and the truth to check against.
  const { cipher, truth } = useMemo(() => {
    const cut = cutAfterLetters(message, length);
    const plain = message.slice(0, cut);
    return { cipher: applySubstitution(plain, key), truth: plain };
  }, [message, length, key]);

  const solverRef = useRef<Solver | null>(null);
  const versionRef = useRef(0);
  const [state, setState] = useState<Snapshot | null>(null);
  const flashRef = useRef<{ at: Float64Array; clock: number }>({ at: new Float64Array(0), clock: 0 });

  const restart = useCallback(
    (seed: number) => {
      const s = createSolver(cipher, seed);
      solverRef.current = s;
      flashRef.current = { at: new Float64Array(cipher.length).fill(-Infinity), clock: 0 };
      versionRef.current++;
      setState(snap(s, versionRef.current));
      setRunning(false);
    },
    [cipher],
  );
  useEffect(() => restart(solverSeed), [restart, solverSeed]);

  const advance = (n: number, dt: number) => {
    const s = solverRef.current;
    if (!s) return;
    const before = s.plaintext;
    const more = s.step(n);
    const after = s.plaintext;
    const f = flashRef.current;
    f.clock += dt;
    if (f.at.length !== after.length) f.at = new Float64Array(after.length).fill(-Infinity);
    for (let i = 0; i < after.length; i++) if (after[i] !== before[i]) f.at[i] = f.clock;
    versionRef.current++;
    setState(snap(s, versionRef.current));
    if (!more) setRunning(false);
  };

  useAnimationLoop((dt) => advance(TRIALS_PER_FRAME[speed], dt), running);

  const englishAverage = useMemo(() => englishQuadgramAverage(), []);
  const trueScore = useMemo(() => quadgramScorePerQuadgram(truth), [truth]);
  const quadgrams = Math.max(0, length - 3);
  const tooShort = totalLetters < 4;
  const accuracy = state?.settled ? letterAccuracy(state.plaintext, truth) : null;
  const perQuad = (x: number) => (quadgrams > 0 ? x / quadgrams : null);
  const fmt = (x: number | null) => (x === null || !Number.isFinite(x) ? '—' : x.toFixed(2).replace('-', '−'));

  const used = useMemo(() => {
    const set = new Set<number>();
    for (const c of lettersOnly(cipher)) set.add(c.charCodeAt(0) - 65);
    return set;
  }, [cipher]);

  const flash = flashRef.current;
  const last = state?.lastTrial;

  return (
    <DemoFrame>
      <ScorePlot
        solver={solverRef.current}
        version={state?.version ?? 0}
        englishAverage={englishAverage}
        trueScore={state?.settled ? trueScore : null}
      />
      <DemoControls>
        <TextBox title="The current decryption: letters that just changed flash yellow">
          {state && state.plaintext ? (
            <RunText
              text={state.plaintext}
              styleOf={(i) => {
                const c = state.plaintext[i];
                if (!/[A-Za-z]/.test(c)) return 'other';
                if (flash.clock - (flash.at[i] ?? -Infinity) < FLASH) return 'changed';
                if (state.settled && accuracy !== null) return c.toUpperCase() === truth[i]?.toUpperCase() ? 'right' : 'wrong';
                return 'guess';
              }}
              styles={{
                other: { color: INK.dim },
                changed: { color: INK.background, background: INK.changed },
                guess: { color: INK.attack },
                right: { color: INK.attack },
                wrong: { color: INK.changed, textDecoration: 'underline wavy' },
              }}
            />
          ) : (
            <span className="text-muted-foreground">(nothing to decrypt)</span>
          )}
        </TextBox>

        <KeyRows keyGuess={state?.key ?? ALPHABET} used={used} truthKey={key} checked={!!state?.settled} />

        <SimButtons
          running={running}
          onToggle={() => {
            if (state?.settled) {
              restart(solverSeed);
              setRunning(true);
            } else setRunning((r) => !r);
          }}
          onStep={() => advance(1, 1)}
          onReset={() => restart(solverSeed)}
        >
          <ActionButton
            onClick={() => {
              setKeySeed(freshSeed());
              setSolverSeed(freshSeed());
            }}
          >
            New key
          </ActionButton>
        </SimButtons>
        {last && (
          <div className="text-xs text-muted-foreground">
            Last trial: swap what ciphertext <span style={{ color: INK.cipher }}>{ALPHABET[last.a]}</span> and{' '}
            <span style={{ color: INK.cipher }}>{ALPHABET[last.b]}</span> decrypt to: score{' '}
            {last.delta >= 0 ? '+' : '−'}
            {Math.abs(last.delta).toFixed(2)},{' '}
            <span style={{ color: last.accepted ? INK.attack : undefined }}>{last.accepted ? 'kept' : 'undone'}</span>.
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={(state?.trials ?? 0).toLocaleString('en-GB')} label="swaps tried" tone="rose" />
          <DemoStat value={(state?.accepted ?? 0).toLocaleString('en-GB')} label="swaps kept" tone="rose" />
          <DemoStat value={state?.restarts ?? 0} label="restarts from a random key" tone="rose" />
          <DemoStat
            value={accuracy === null ? '—' : `${Math.round(accuracy * 100)}%`}
            label={state?.settled ? 'letters correct (checked against the true key)' : 'letters correct: checked once it settles'}
            tone="rose"
          />
          <DemoStat value={fmt(state ? perQuad(state.score) : null)} label="score per quadgram, current climb" tone="rose" />
          <DemoStat value={fmt(state ? perQuad(state.bestScore) : null)} label="best score per quadgram so far" tone="rose" />
          <DemoStat value={fmt(englishAverage)} label="typical English (the sample passages)" tone="cyan" />
          <DemoStat value={`${length.toLocaleString('en-GB')}`} label="ciphertext letters used" tone="cyan" />
        </div>

        <Outcome state={state} accuracy={accuracy} trueScore={trueScore} quadgrams={quadgrams} length={length} tooShort={tooShort} />

        <LabeledSlider
          label="Letters of ciphertext used"
          value={length}
          min={Math.min(MIN_LETTERS, maxLetters)}
          max={maxLetters}
          disabled={totalLetters <= MIN_LETTERS}
          onValueChange={(v) => setLengthChoice(v >= totalLetters ? null : v)}
          tone="rose"
        />
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<Speed>
            aria-label="Speed"
            options={[
              { value: 'slow', label: 'Slow (2 swaps a frame)' },
              { value: 'medium', label: 'Medium (40)' },
              { value: 'fast', label: 'Fast (800)' },
            ]}
            value={speed}
            onValueChange={setSpeed}
          />
        </div>
        <MessagePicker
          label="Plaintext to encrypt"
          source={source}
          onSource={(id) => {
            setSource(id);
            setLengthChoice(null);
          }}
          own={own}
          onOwn={(t) => {
            setOwn(t);
            setLengthChoice(null);
          }}
          maxLength={MAX_LENGTH}
          placeholder="Paste at least 150 letters of ordinary English; it is encrypted with a random key and the solver sees only the ciphertext"
        />
        {source === OWN && totalLetters < 150 && (
          <DemoCallout tone="amber">
            {totalLetters === 0
              ? 'Paste some English above: the solver needs text to work on.'
              : `${totalLetters} letters so far. Below about 150 the solver often settles on a wrong key: try it and see, then add more.`}
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.cipher}>ciphertext letters</Key>
          <Key colour={INK.attack}>the solver’s decryption and score</Key>
          <Key colour={INK.changed}>just changed, or wrong once checked</Key>
          <Key colour={INK.plain} dashed>
            typical English score
          </Key>
        </Legend>
        <DemoNote>
          The score is the sum of log₁₀ probabilities of every run of four letters under a model of English trained on about 21,700 letters
          of text; shown per run, closer to zero is more English. The solver sees only the ciphertext; the true key is used only to check
          the letters once it settles. Keys come from a seeded generator, not a secure one.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** The decryption key as two alphabet rows: each ciphertext letter above the plaintext letter the solver now thinks it stands for. */
function KeyRows({ keyGuess, used, truthKey, checked }: { keyGuess: string; used: Set<number>; truthKey: string; checked: boolean }) {
  // truthDecrypt[j]: the real plaintext letter for ciphertext letter j.
  const truthDecrypt = useMemo(() => {
    const t = new Array<string>(26);
    for (let i = 0; i < 26; i++) t[truthKey.charCodeAt(i) - 65] = ALPHABET[i];
    return t;
  }, [truthKey]);
  return (
    <div className="relative overflow-x-auto rounded-lg border border-border/60 p-3">
      <div className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground">
        The current key: each ciphertext letter above its guessed plaintext letter (faint: not in the ciphertext)
      </div>
      <div className="grid min-w-[26rem] grid-cols-[repeat(26,minmax(0,1fr))] text-center font-mono text-xs">
        {ALPHABET.split('').map((c, j) => (
          <span key={c} style={{ color: INK.cipher, opacity: used.has(j) ? 1 : 0.35 }}>
            {c}
          </span>
        ))}
        {keyGuess.split('').map((c, j) => {
          const wrong = checked && used.has(j) && c !== truthDecrypt[j];
          return (
            <span
              key={j}
              style={{
                color: wrong ? INK.changed : INK.attack,
                opacity: used.has(j) ? 1 : 0.35,
                textDecoration: wrong ? 'line-through' : undefined,
              }}
            >
              {c.toLowerCase()}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function Outcome({
  state,
  accuracy,
  trueScore,
  quadgrams,
  length,
  tooShort,
}: {
  state: Snapshot | null;
  accuracy: number | null;
  trueScore: number | null;
  quadgrams: number;
  length: number;
  tooShort: boolean;
}) {
  if (tooShort) return <DemoCallout tone="amber">Fewer than four letters: there are no four-letter runs to score, so there is nothing to climb.</DemoCallout>;
  if (!state) return null;
  if (!state.settled) {
    return (
      <DemoCallout tone="rose">
        {state.trials === 0
          ? 'The starting key matches letter frequencies: the commonest ciphertext letter is read as e, the next as t, and so on. Press Play to start swapping.'
          : 'Climbing: each kept swap makes the text a little more English. When a climb stops improving, the solver restarts from a random key and keeps the best it has seen; it settles when three climbs agree on the same summit, or after 100,000 swaps.'}
      </DemoCallout>
    );
  }
  const found = state.bestScore / Math.max(1, quadgrams);
  if (accuracy !== null && accuracy >= 0.95) {
    return (
      <DemoCallout tone="rose">
        Solved after {state.trials.toLocaleString('en-GB')} swaps and {state.restarts} restart{state.restarts === 1 ? '' : 's'}: the
        decryption scores like English, and the check shows {Math.round(accuracy * 100)}% of the letters right
        {accuracy < 1 ? ' (a rare letter the text barely uses can stay swapped without hurting the score)' : ''}. Each swap tried is one
        key looked at, out of about 4 × 10<sup>26</sup>.
      </DemoCallout>
    );
  }
  const beatsTruth = trueScore !== null && found >= trueScore - 1e-9;
  return (
    <DemoCallout tone="amber">
      Settled on a wrong key ({accuracy === null ? '—' : `${Math.round(accuracy * 100)}%`} of letters right).{' '}
      {beatsTruth
        ? `Its decryption scores ${found.toFixed(2).replace('-', '−')} per quadgram, at least as well as the true message (${trueScore!.toFixed(2).replace('-', '−')}): with only ${length} letters, the model of English cannot tell them apart. More text is the only fix.`
        : `The true message would score ${trueScore === null ? '—' : trueScore.toFixed(2).replace('-', '−')} per quadgram, better than the ${found.toFixed(2).replace('-', '−')} found, but no climb reached it: with ${length} letters the landscape is rough and full of false peaks. A longer text, or more restarts, would help.`}
    </DemoCallout>
  );
}
