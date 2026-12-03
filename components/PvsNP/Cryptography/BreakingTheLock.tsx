'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  advancePollardRho,
  advanceTrialDivision,
  createPollardRho,
  createTrialDivision,
  decodeMessage,
  digitsForBits,
  encodeMessage,
  generateRsaKey,
  makeFactorOracle,
  numberFieldSieveLog10Ops,
  pollardRhoLog10Ops,
  privateExponent,
  rsaDecrypt,
  rsaEncrypt,
  smallestFactorByOracle,
  trialDivisionLog10Ops,
  type PollardRho,
  type RsaKey,
  type TrialDivision,
} from '@/lib/pnp/crypto';
import { GROWTH, INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Num, SquaringChain, UNIVERSE_LOG10_OPS, count, fromLog10, grouped, groupedBig, timeForLog10Ops } from './shared';

/**
 * Textbook RSA from key generation to decryption, then three attackers who
 * hold only the public key: brute-force factoring, a counted oracle for an NP
 * question, and (as a note) a quantum computer.
 */

const RHO_COLOR = '#f472b6';
const MAX_MESSAGE = 24;
const EXPONENTS = [3, 17, 65537] as const;
type Attacker = 'brute' | 'oracle' | 'quantum';

const keyFor = (digits: number, e: number, seed: number): RsaKey => generateRsaKey(digits, mulberry32(seed * 17 + digits * 1000 + e), BigInt(e));

const bitsOf = (n: bigint) => n.toString(2).length;
/** A possibly negative whole number with a proper minus sign. */
const signed = (value: bigint) => value.toString().replace('-', '−');

/** What an attacker who has learned one prime factor can do: rebuild the private key and read the message. */
function breakWith(factor: bigint, key: RsaKey, cipher: readonly bigint[]) {
  const other = key.n / factor;
  const secret = privateExponent(key.e, factor, other);
  if (!secret) return null;
  return { other, d: secret.d, steps: secret.steps.length, text: decodeMessage(cipher.map((c) => rsaDecrypt(c, { d: secret.d, n: key.n }))) };
}

function Recovered({ factor, publicKey, cipher }: { factor: bigint; publicKey: RsaKey; cipher: readonly bigint[] }) {
  const broken = breakWith(factor, publicKey, cipher);
  if (!broken) return null;
  return (
    <div className="rounded-lg border p-3 text-xs leading-5" style={{ borderColor: INK.hard, background: INK.hardSoft, color: INK.text }}>
      p = <Num value={factor} color={INK.witness} />, so q = N ÷ p = <Num value={broken.other} color={INK.witness} />, and {broken.steps} divisions
      of Euclid’s algorithm give d = <Num value={broken.d} color={INK.witness} />. The intercepted message reads{' '}
      <span className="font-mono" style={{ color: INK.hard }}>
        “{broken.text}”
      </span>
      .
    </div>
  );
}

// ---------------------------------------------------------------------------
// Attacker (a): factor N
// ---------------------------------------------------------------------------

function BruteForce({ publicKey, cipher }: { publicKey: RsaKey; cipher: readonly bigint[] }) {
  const searchRef = useRef<{ trial: TrialDivision; rho: PollardRho } | null>(null);
  if (searchRef.current === null) searchRef.current = { trial: createTrialDivision(publicKey.n), rho: createPollardRho(publicKey.n) };
  const [view, setView] = useState({ trialOps: 0, rhoOps: 0, trialFactor: null as bigint | null, rhoFactor: null as bigint | null });
  const [running, setRunning] = useState(true);
  const [bits, setBits] = useState(2048);

  useChunkedLoop(
    (budgetMs) => {
      const search = searchRef.current;
      if (!search) return false;
      const began = performance.now();
      while (performance.now() - began < budgetMs / 2 && advanceTrialDivision(search.trial, 20000));
      const middle = performance.now();
      while (performance.now() - middle < budgetMs / 2 && advancePollardRho(search.rho, 2048));
      setView({ trialOps: search.trial.ops, rhoOps: search.rho.ops, trialFactor: search.trial.factor, rhoFactor: search.rho.factor });
      return !(search.trial.done && search.rho.done);
    },
    running,
    { budgetMs: 12, onDone: () => setRunning(false) },
  );

  const digits = digitsForBits(bits);
  const estimates = [
    { name: 'trial division', color: INK.hard, tone: 'rose' as const, f: trialDivisionLog10Ops },
    { name: 'Pollard’s rho', color: RHO_COLOR, tone: 'rose' as const, f: pollardRhoLog10Ops },
    { name: 'number field sieve (formula)', color: GROWTH.subExponential, tone: 'amber' as const, f: numberFieldSieveLog10Ops },
  ];
  const keyBits = bitsOf(publicKey.n);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, 4096], [0, 640], { left: 56, right: 14, top: 14, bottom: 40 });
      drawAxes(ctx, plot, width < 500 ? [0, 1024, 2048, 4096] : [0, 512, 1024, 2048, 3072, 4096], [0, 200, 400, 600], {
        fmtY: (v) => (v === 0 ? '1' : `10^${v}`),
        xLabel: 'key size: bits of N',
        yLabel: 'operations to break (estimated)',
      });
      ctx.strokeStyle = INK.open;
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(UNIVERSE_LOG10_OPS));
      ctx.lineTo(plot.left + plot.width, plot.y(UNIVERSE_LOG10_OPS));
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, 'age of the universe at a billion operations a second', plot.left + plot.width - 6, plot.y(UNIVERSE_LOG10_OPS) - 8, INK.dim, 'right');
      const sample = (f: (d: number) => number): [number, number][] => {
        const out: [number, number][] = [];
        for (let b = 24; b <= 4096; b += 24) out.push([b, f(digitsForBits(b))]);
        return out;
      };
      for (const estimate of estimates) drawCurve(ctx, plot, sample(estimate.f), estimate.color, 2, [7, 5]);
      drawCurve(ctx, plot, sample((d) => Math.log10(d / Math.log10(2) + 1)), INK.easy, 2.5);
      label(ctx, 'trial division', plot.x(3900), plot.y(trialDivisionLog10Ops(digitsForBits(3900))) - 12, INK.hard, 'right');
      label(ctx, 'Pollard’s rho', plot.x(3900), plot.y(pollardRhoLog10Ops(digitsForBits(3900))) - 12, RHO_COLOR, 'right');
      label(ctx, 'number field sieve', plot.x(4000), plot.y(numberFieldSieveLog10Ops(digitsForBits(4000))) - 12, GROWTH.subExponential, 'right');
      label(ctx, 'questions to an NP oracle', plot.x(2300), plot.y(0) - 10, INK.easy, 'right');
      const px = plot.x(bits);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, plot.top);
      ctx.lineTo(px, plot.top + plot.height);
      ctx.stroke();
      for (const estimate of estimates) disc(ctx, px, plot.y(Math.min(640, estimate.f(digits))), 4, estimate.color);
      // The key actually on the bench.
      disc(ctx, plot.x(keyBits), plot.y(0), 4, INK.yes);
      label(ctx, `this key: ${keyBits} bits`, plot.x(keyBits) + 8, plot.y(0) - 26, INK.yes, 'left');
    },
    [bits, digits, keyBits],
  );

  const factor = view.rhoFactor ?? view.trialFactor;
  return (
    <div className="space-y-3">
      <div className="space-y-2 text-xs leading-5" style={{ color: INK.text }} aria-live="polite">
        <div style={{ color: INK.hard }}>
          Trial division: {count(view.trialOps)} divisions{view.trialFactor !== null ? ', factor found.' : running ? '…' : '.'}
        </div>
        <div style={{ color: RHO_COLOR }}>
          Pollard’s rho: {count(view.rhoOps)} operations{view.rhoFactor !== null ? ', factor found.' : running ? '…' : '.'}
        </div>
        {factor !== null && <Recovered factor={factor} publicKey={publicKey} cipher={cipher} />}
      </div>
      <canvas
        ref={canvasRef}
        className="block w-full rounded-lg"
        style={{ height: 280 }}
        role="img"
        aria-label={`Estimated operations to factor an RSA modulus against its size in bits, on a log scale. At ${bits} bits: trial division about ${fromLog10(
          trialDivisionLog10Ops(digits),
        )}, Pollard's rho about ${fromLog10(pollardRhoLog10Ops(digits))}, the number field sieve formula about ${fromLog10(numberFieldSieveLog10Ops(digits))}.`}
      />
      <div className="rounded-lg bg-card p-3 text-card-foreground">
        <LabeledSlider label="Key size to estimate (bits of N)" value={bits} displayValue={`${grouped(bits)} bits, ${digits} digits`} min={32} max={4096} step={32} onValueChange={setBits} />
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {estimates.map((estimate) => (
            <DemoStat
              key={estimate.name}
              tone={estimate.tone}
              value={fromLog10(estimate.f(digits))}
              label={`operations by ${estimate.name}: ${timeForLog10Ops(estimate.f(digits))}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Attacker (b): an oracle for an NP question
// ---------------------------------------------------------------------------

function OracleAttack({ publicKey, cipher }: { publicKey: RsaKey; cipher: readonly bigint[] }) {
  const { n } = publicKey;
  const transcript = useMemo(() => smallestFactorByOracle(n, makeFactorOracle(n)), [n]);
  const total = transcript.questions.length;
  const [asked, setAsked] = useState(0);
  const [playing, setPlaying] = useState(true);
  const clock = useRef(0);

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.12) return;
    clock.current = 0;
    const next = Math.min(total, asked + 1);
    setAsked(next);
    if (next >= total) setPlaying(false);
  }, playing && asked < total);

  const log2 = (value: bigint) => Math.log2(Number(value));
  const top = log2(n);
  const shown = transcript.questions.slice(0, asked);
  const done = asked === total;
  const factor = transcript.factor;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const left = 14;
      const span = width - 28;
      const at = (value: bigint) => left + (log2(value) / top) * span;
      const rowHeight = (height - 34) / total;
      label(ctx, '2', left, height - 10, INK.dim, 'left');
      label(ctx, 'N', left + span, height - 10, INK.dim, 'right');
      label(ctx, 'where the smallest factor can still be (log scale)', left + span / 2, height - 10, INK.dim, 'center');
      // Before any question: anywhere from 2 to N − 1.
      ctx.fillStyle = INK.grid;
      ctx.fillRect(left, 4, span, Math.max(1, rowHeight - 1));
      shown.forEach((question, i) => {
        const x0 = at(question.low);
        const x1 = at(question.high);
        ctx.fillStyle = question.answer ? INK.yes : INK.no;
        ctx.fillRect(x0, 4 + (i + 1) * rowHeight, Math.max(2, x1 - x0), Math.max(1, rowHeight - 1));
      });
      if (done && factor !== null) {
        const px = at(factor);
        ctx.strokeStyle = INK.witness;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, height - 22);
        ctx.stroke();
        label(ctx, `p = ${groupedBig(factor)}`, px + (px > width / 2 ? -8 : 8), 14, INK.witness, px > width / 2 ? 'right' : 'left');
      }
    },
    [shown.length, total, top, done, factor],
  );

  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-2">
        <canvas
          ref={canvasRef}
          className="block w-full rounded-lg"
          style={{ height: 240 }}
          role="img"
          aria-label={`Each question to the oracle halves the range in which the smallest factor of N can lie. ${asked} of ${total} questions asked.`}
        />
        <div className="max-h-60 overflow-y-auto rounded-lg border border-white/10 p-2 font-mono text-[11px] leading-5" style={{ background: INK.panel, color: INK.dim }} aria-live="polite">
          {shown.length === 0 && <div>No questions asked yet.</div>}
          {[...shown].reverse().map((question, i) => (
            <div key={shown.length - i} className="flex flex-wrap gap-x-2 border-b border-white/5 py-0.5">
              <span style={{ color: INK.muted }}>{shown.length - i}.</span>
              <span style={{ color: INK.text }}>A factor below {groupedBig(question.k)}?</span>
              <span style={{ color: question.answer ? INK.yes : INK.hard }}>{question.answer ? 'yes' : 'no'}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <ActionButton primary onClick={() => setPlaying(!playing)} disabled={done}>
          {playing ? 'Pause' : 'Play'}
        </ActionButton>
        <ActionButton
          onClick={() => {
            setPlaying(false);
            setAsked(Math.min(total, asked + 1));
          }}
          disabled={done}
        >
          Ask one question
        </ActionButton>
        <ActionButton
          onClick={() => {
            setPlaying(false);
            setAsked(0);
          }}
          disabled={asked === 0}
        >
          Reset
        </ActionButton>
        <span className="text-xs" style={{ color: INK.dim }}>
          {asked} of {total} questions asked (the bound for this N is {bitsOf(n - BigInt(1)) + 1}).
        </span>
      </div>
      {done && factor !== null && <Recovered factor={factor} publicKey={publicKey} cipher={cipher} />}
      <div className="rounded-lg border p-3 text-xs leading-5" style={{ borderColor: INK.easy, background: INK.easySoft, color: INK.text }}>
        “Does N have a factor below k?” is a question in NP: a yes comes with a short certificate, the factor itself,
        checked by one division. If P = NP, the box stops being magic and becomes a real polynomial-time algorithm.
        Then a 2,048-bit key falls to at most 2,049 questions, each answered quickly, and the private key follows by
        Euclid’s algorithm. The box in this demo is not such an algorithm: it factors N the slow way and only then
        answers.
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The demo
// ---------------------------------------------------------------------------

export function BreakingTheLock() {
  const [digits, setDigits] = useState(4);
  const [e, setE] = useState<number>(17);
  const [seed, setSeed] = useState(1);
  const [message, setMessage] = useState('Meet at noon');
  const [block, setBlock] = useState(0);
  const [attacker, setAttacker] = useState<Attacker>('brute');

  const key = useMemo(() => keyFor(digits, e, seed), [digits, e, seed]);
  const secret = useMemo(() => privateExponent(key.e, key.p, key.q), [key]);
  const blocks = useMemo(() => encodeMessage(message, key.n), [message, key]);
  const cipher = useMemo(() => blocks.map((m) => rsaEncrypt(m, key)), [blocks, key]);
  const decrypted = useMemo(() => cipher.map((c) => rsaDecrypt(c, key)), [cipher, key]);
  const chosen = Math.min(block, Math.max(0, blocks.length - 1));
  const steps = secret?.steps ?? [];
  const last = steps.length >= 2 ? steps[steps.length - 2] : null;
  const attackKey = `${key.n}-${key.e}`;

  return (
    <DemoFrame>
      <div className="space-y-4 p-4" style={{ background: INK.background, color: INK.text }}>
        {/* Key generation */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: INK.dim }}>
              1. Make a key
            </div>
            <div className="rounded-lg border border-white/10 p-3 text-xs leading-6" style={{ background: INK.panel }}>
              <div>
                <span style={{ color: INK.witness }}>Secret</span> primes p = <Num value={key.p} color={INK.witness} />, q ={' '}
                <Num value={key.q} color={INK.witness} />
              </div>
              <div>
                <span style={{ color: INK.easy }}>Public</span> modulus N = p × q = <Num value={key.n} color={INK.easy} /> ({bitsOf(key.n)} bits)
              </div>
              <div>
                <span style={{ color: INK.easy }}>Public</span> exponent e = <Num value={key.e} color={INK.easy} />
              </div>
              <div>
                (p − 1)(q − 1) = <Num value={key.phi} color={INK.witness} />
              </div>
              <div>
                <span style={{ color: INK.witness }}>Private</span> exponent d = <Num value={key.d} color={INK.witness} />, the inverse of e modulo
                (p − 1)(q − 1)
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: INK.dim }}>
              Finding d: Euclid’s algorithm on (p − 1)(q − 1) and e
            </div>
            <div className="max-h-48 overflow-auto rounded-lg border border-white/10 p-3" style={{ background: INK.panel }}>
              <table className="w-full border-collapse font-mono text-[11px] tabular-nums" style={{ color: INK.dim }}>
                <thead>
                  <tr className="text-left">
                    <th className="py-0.5 pr-3 font-normal">division</th>
                    <th className="py-0.5 font-normal">remainder = s·(p − 1)(q − 1) + t·e</th>
                  </tr>
                </thead>
                <tbody>
                  {steps.map((step, i) => (
                    <tr key={i} className="border-t border-white/5">
                      <td className="whitespace-nowrap py-0.5 pr-3">
                        {step.a.toString()} = {step.quotient.toString()} × {step.b.toString()} + <span style={{ color: INK.text }}>{step.remainder.toString()}</span>
                      </td>
                      <td className="whitespace-nowrap py-0.5">
                        s = {signed(step.s)}, t = <span style={{ color: step === last ? INK.witness : undefined }}>{signed(step.t)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="text-[11px] leading-5" style={{ color: INK.dim }}>
              {last && (
                <>
                  The remainder reaches 1 with t = {signed(last.t)}, so e × t leaves remainder 1, and d is t reduced modulo (p − 1)(q − 1). {steps.length}{' '}
                  divisions.
                </>
              )}
            </div>
          </div>
        </div>

        {/* Encrypt and decrypt */}
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: INK.dim }}>
            2. Send a message
          </div>
          <label className="block text-xs" style={{ color: INK.dim }}>
            Message (up to {MAX_MESSAGE} characters)
            <input
              type="text"
              value={message}
              maxLength={MAX_MESSAGE}
              onChange={(event) => {
                setMessage(event.target.value);
                setBlock(0);
              }}
              className="mt-1 block w-full rounded-md border border-white/20 bg-transparent px-3 py-2 font-mono text-sm outline-none focus:border-indigo-400"
              style={{ color: INK.text }}
              spellCheck={false}
            />
          </label>
          {blocks.length === 0 ? (
            <div className="text-xs" style={{ color: INK.dim }}>
              Type something to encrypt.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto rounded-lg border border-white/10" style={{ background: INK.panel }}>
                <table className="w-full border-collapse font-mono text-[11px] tabular-nums" style={{ color: INK.dim }}>
                  <thead>
                    <tr className="text-left">
                      <th className="px-3 py-1 font-normal">block</th>
                      <th className="px-3 py-1 font-normal">text</th>
                      <th className="px-3 py-1 font-normal">as a number m</th>
                      <th className="px-3 py-1 font-normal">
                        sent: m<sup>e</sup> mod N
                      </th>
                      <th className="px-3 py-1 font-normal">
                        received: c<sup>d</sup> mod N
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {blocks.map((m, i) => (
                      <tr
                        key={i}
                        className="cursor-pointer border-t border-white/5"
                        style={i === chosen ? { background: INK.accentSoft } : undefined}
                        onClick={() => setBlock(i)}
                      >
                        <td className="px-3 py-1">
                          <button type="button" className="underline decoration-dotted" aria-pressed={i === chosen} aria-label={`Show the working for block ${i + 1}`}>
                            {i + 1}
                          </button>
                        </td>
                        <td className="whitespace-pre px-3 py-1" style={{ color: INK.text }}>
                          “{decodeMessage([m])}”
                        </td>
                        <td className="px-3 py-1" style={{ color: INK.text }}>
                          {m.toString()}
                        </td>
                        <td className="px-3 py-1" style={{ color: INK.easy }}>
                          {cipher[i].toString()}
                        </td>
                        <td className="px-3 py-1" style={{ color: decrypted[i] === m ? INK.yes : INK.hard }}>
                          {decrypted[i].toString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <SquaringChain
                  base={blocks[chosen]}
                  exp={key.e}
                  modulus={key.n}
                  color={INK.easy}
                  caption={
                    <>
                      Encrypting block {chosen + 1} with the public key: {blocks[chosen].toString()}
                      <sup>e</sup> mod N
                    </>
                  }
                />
                <SquaringChain
                  base={cipher[chosen]}
                  exp={key.d}
                  modulus={key.n}
                  color={INK.yes}
                  caption={
                    <>
                      Decrypting it with the private key: {cipher[chosen].toString()}
                      <sup>d</sup> mod N
                    </>
                  }
                />
              </div>
              <div className="text-xs" style={{ color: INK.dim }}>
                The receiver reads{' '}
                <span className="font-mono" style={{ color: INK.yes }}>
                  “{decodeMessage(decrypted)}”
                </span>
                . Tap a row to see that block’s working.
              </div>
            </>
          )}
        </div>

        {/* Attackers */}
        <div className="space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: INK.dim }}>
            3. Attack it, knowing only N, e and the numbers sent
          </div>
          <div className="rounded-lg bg-card p-2 text-card-foreground">
            <OptionGroup<Attacker>
              aria-label="Attacker"
              value={attacker}
              onValueChange={setAttacker}
              options={[
                { value: 'brute', label: 'Factor N by brute force' },
                { value: 'oracle', label: 'Ask an NP oracle' },
                { value: 'quantum', label: 'A quantum computer' },
              ]}
            />
          </div>
          {blocks.length > 0 && attacker === 'brute' && <BruteForce key={attackKey} publicKey={key} cipher={cipher} />}
          {blocks.length > 0 && attacker === 'oracle' && <OracleAttack key={attackKey} publicKey={key} cipher={cipher} />}
          {attacker === 'quantum' && (
            <div className="rounded-lg border p-3 text-xs leading-5" style={{ borderColor: INK.open, background: INK.panel, color: INK.text }}>
              Factoring is one of the few problems where a quantum computer is known to do dramatically better: Peter
              Shor’s algorithm (1994) factors N in a number of steps polynomial in its number of digits. Running it on
              a real key needs a large, error-corrected quantum computer, which nobody has built so far. This is a fact about
              factoring, not about NP: quantum computers are not known, or believed, to solve NP-complete problems in
              polynomial time. See also:{' '}
              <Link href="/p-versus-np/quantum" className="underline" style={{ color: INK.accent }}>
                Would a Quantum Computer Help?
              </Link>
            </div>
          )}
        </div>
      </div>

      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Digits in each prime"
            value={digits}
            min={3}
            max={8}
            onValueChange={(value) => {
              setDigits(value);
              if (value < 4 && e === 65537) setE(17);
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Public exponent e</span>
            <OptionGroup<number>
              aria-label="Public exponent"
              value={e}
              onValueChange={setE}
              options={EXPONENTS.map((value) => ({ value, label: grouped(value), disabled: value === 65537 && digits < 4 }))}
            />
            <ActionButton primary onClick={() => setSeed(seed + 1)}>
              New key
            </ActionButton>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${bitsOf(key.n)} bits`} label="size of this key’s modulus N" tone="cyan" />
          <DemoStat value={steps.length} label="divisions to find d, knowing p and q" tone="amber" />
          <DemoStat value={blocks.length} label="blocks in the message" tone="cyan" />
          <DemoStat value={fromLog10(numberFieldSieveLog10Ops(617))} label="operations to factor a real 2,048-bit N, by the best known formula" tone="rose" />
        </div>
        <DemoCallout tone="indigo">
          Anyone may know N and e, and anyone can encrypt. Decrypting needs d, and computing d needs p and q. So the
          whole secret is the factorisation of a public number. At this size an attacker factors N at once. The same
          attack on a 2,048-bit key is the chart’s story: every known classical method is hopeless, and a
          polynomial-time answer to one NP question would finish it in a couple of thousand steps.
        </DemoCallout>
        <DemoNote>
          Amber: secrets. Sky: what is public. Rose: an attacker’s work. This is textbook RSA with tiny primes and no
          padding. It is insecure in other ways too: equal blocks encrypt to equal numbers, a short message with e = 3
          can be read by taking an ordinary cube root, and with blocks this small an attacker could simply encrypt
          every possible block and compare. Real RSA uses primes of 300 digits or more and randomised padding. The
          demo is here to show the mathematics. Characters outside plain ASCII are sent as “?”.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
