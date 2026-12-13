'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MAX_N, OFF_BY, SCAN, SEQUENCES, claimedLimit, findSequence, proverAnswer, scanTail, scepticEpsilon, tailBound } from '@/lib/proofs/sequences';
import { INK } from '../shared/palette';

/**
 * “For every ε > 0 there is an N such that |aₙ − c| < ε for every n ≥ N”, played as a game. The
 * reader takes one side and the computer the other; the computer’s moves are computed from a
 * proved tail bound (as prover) or from a scan of the terms (as sceptic).
 */

type Role = 'sceptic' | 'prover';
type Claim = 'true' | 'off';

const W = 480;
const H = 220;
const PAD_L = 34;
const PAD_R = 10;
const PAD_T = 10;
const PAD_B = 32;
const Y_LO = -13;
const Y_HI = 1;

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (k: number) => (k < 0 ? '⁻' : '') + String(Math.abs(k)).replace(/\d/g, (d) => SUP[Number(d)]);

/** A short number: plain when moderate, m × 10ᵏ otherwise. */
function fmt(x: number): string {
  if (!Number.isFinite(x)) return '–';
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a >= 1e-3 && a < 1e7) return Number.isInteger(x) ? x.toLocaleString('en-US') : x.toPrecision(4);
  const k = Math.floor(Math.log10(a));
  return `${(x / 10 ** k).toFixed(2)} × 10${sup(k)}`;
}

export function EpsilonNGame() {
  const [seqId, setSeqId] = useState('alternating-reciprocal');
  const [claim, setClaim] = useState<Claim>('true');
  const [role, setRole] = useState<Role>('sceptic');
  const [epsExp, setEpsExp] = useState(-2);
  const [testExp, setTestExp] = useState(0.5);
  const [nExp, setNExp] = useState(1);
  const [rounds, setRounds] = useState<{ eps: number; N: number; violation: number | null }[]>([]);
  const seq = findSequence(seqId);
  const { c, label: claimLabel } = claimedLimit(seq, claim === 'off');
  const wrongLabel = claimedLimit(seq, true).label;

  const reset = () => {
    setRounds([]);
    setNExp(1);
  };

  // Reader as sceptic: ε from the slider, N from the computer, then a test n from the reader.
  const lastN = rounds.length ? rounds[rounds.length - 1].N : null;
  const computerEps = useMemo(() => scepticEpsilon(seq, c, lastN), [seq, c, lastN]);
  const eps = role === 'sceptic' ? 10 ** epsExp : computerEps;
  const prover = useMemo(() => proverAnswer(seq, c, eps), [seq, c, eps]);
  const readerN = Math.min(MAX_N, Math.round(10 ** nExp));
  const N = role === 'sceptic' ? (prover.kind === 'N' ? prover.N : null) : readerN;
  const testN = N === null ? null : Math.min(MAX_N, Math.round(N * 10 ** testExp));
  const testDistance = testN === null ? null : Math.abs(seq.term(testN) - c);
  const scan = useMemo(() => (role === 'sceptic' && N !== null ? scanTail(seq, c, N, eps) : null), [role, seq, c, N, eps]);
  const bound = N === null ? null : tailBound(seq, c, N);

  const answered = rounds.filter((r) => r.violation === null).map((r) => r.eps);
  const smallestAnswered = answered.length ? Math.min(...answered) : null;
  const lastRound = rounds[rounds.length - 1];
  const awaitingRetry = role === 'prover' && lastRound && lastRound.violation !== null;
  // After a lost round the sceptic keeps the same ε, so recompute it from the round before.
  const currentEps = awaitingRetry ? lastRound.eps : eps;
  const currentScan = useMemo(() => (role === 'prover' ? scanTail(seq, c, readerN, currentEps) : scan), [role, seq, c, readerN, currentEps, scan]);
  const lastCertified = lastRound ? (tailBound(seq, c, lastRound.N) ?? Infinity) < lastRound.eps : false;
  const submit = () => {
    // Judge the reader's N against the ε on screen: after a lost round that is the same ε again.
    if (!currentScan) return;
    setRounds((r) => [...r, { eps: currentEps, N: readerN, violation: currentScan.violation }].slice(-12));
  };
  const shownEps = role === 'prover' ? currentEps : eps;

  // The chart: log₁₀ of the distance |aₙ − c| against log₁₀ n.
  const xMax = Math.min(15, Math.max(3, Math.ceil(Math.log10(Math.max(N ?? 1, testN ?? 1, 10)) + 1.5)));
  const sx = (lx: number) => PAD_L + (lx / xMax) * (W - PAD_L - PAD_R);
  const sy = (ly: number) => PAD_T + ((Y_HI - Math.max(Y_LO, Math.min(Y_HI, ly))) / (Y_HI - Y_LO)) * (H - PAD_T - PAD_B);
  const points = useMemo(() => {
    const out: { n: number; d: number }[] = [];
    let last = 0;
    for (let k = 0; k <= 420; k++) {
      const n = Math.round(10 ** ((k / 420) * xMax));
      if (n === last) continue;
      last = n;
      out.push({ n, d: Math.abs(seq.term(n) - c) });
    }
    return out;
  }, [seq, c, xMax]);
  const boundPath = useMemo(() => {
    if (seq.limit === null) return '';
    return Array.from({ length: 121 }, (_, k) => {
      const lx = (k / 120) * xMax;
      const b = tailBound(seq, c, 10 ** lx)!;
      return `${k ? 'L' : 'M'}${sx(lx).toFixed(1)} ${sy(Math.log10(Math.max(b, 1e-16))).toFixed(1)}`;
    }).join(' ');
  }, [seq, c, xMax]); // eslint-disable-line react-hooks/exhaustive-deps
  const effectiveN = role === 'prover' ? readerN : N;

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Distances from aₙ to ${claimLabel} against n, with ε = ${fmt(shownEps)}.`}>
          {[0, -3, -6, -9, -12].map((ly) => (
            <g key={ly}>
              <line x1={PAD_L} x2={W - PAD_R} y1={sy(ly)} y2={sy(ly)} stroke={INK.grid} />
              <text x={PAD_L - 4} y={sy(ly) + 3} fontSize={9} fill={INK.muted} textAnchor="end">
                {`10${sup(ly)}`}
              </text>
            </g>
          ))}
          {Array.from({ length: xMax + 1 }, (_, lx) => lx)
            .filter((lx) => lx % Math.ceil(xMax / 6) === 0)
            .map((lx) => (
              <text key={lx} x={sx(lx)} y={H - 16} fontSize={9} fill={INK.muted} textAnchor="middle">
                {`10${sup(lx)}`}
              </text>
            ))}
          <text x={(PAD_L + W - PAD_R) / 2} y={H - 3} fontSize={9} fill={INK.dim} textAnchor="middle">
            n (log scale)
          </text>
          {boundPath && <path d={boundPath} fill="none" stroke={INK.second} strokeDasharray="5 3" strokeWidth={1.3} />}
          <line x1={PAD_L} x2={W - PAD_R} y1={sy(Math.log10(shownEps))} y2={sy(Math.log10(shownEps))} stroke={INK.holds} strokeWidth={1.6} />
          <text x={PAD_L + 4} y={sy(Math.log10(shownEps)) - 4} fontSize={10} fill={INK.holds}>
            ε
          </text>
          {effectiveN !== null && (
            <>
              <line x1={sx(Math.log10(effectiveN))} x2={sx(Math.log10(effectiveN))} y1={PAD_T} y2={H - PAD_B} stroke={INK.step} strokeWidth={1.6} />
              <text x={sx(Math.log10(effectiveN)) + 4} y={PAD_T + 10} fontSize={10} fill={INK.step}>
                N
              </text>
            </>
          )}
          {points.map((p) => {
            const bad = effectiveN !== null && p.n >= effectiveN && p.d >= shownEps;
            return <circle key={p.n} cx={sx(Math.log10(p.n))} cy={sy(Math.log10(Math.max(p.d, 1e-16)))} r={1.8} fill={bad ? INK.fails : INK.object} />;
          })}
          {role === 'sceptic' && testN !== null && testDistance !== null && (
            <circle cx={sx(Math.log10(testN))} cy={sy(Math.log10(Math.max(testDistance, 1e-16)))} r={5} fill="none" stroke={INK.highlight} strokeWidth={2} />
          )}
        </svg>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Sequence"
          options={SEQUENCES.map((s) => ({ value: s.id, label: s.label }))}
          value={seqId}
          onValueChange={(v) => {
            setSeqId(v);
            reset();
          }}
        />
        <div className="flex flex-wrap gap-3">
          <OptionGroup
            aria-label="Claimed limit"
            options={
              seq.limit === null
                ? [
                    { value: 'true', label: 'claim: the limit is 0' },
                    { value: 'off', label: 'claim: the limit is 1' },
                  ]
                : [
                    { value: 'true', label: `claim: the limit is ${seq.limitLabel}` },
                    { value: 'off', label: `claim: the limit is ${wrongLabel}` },
                  ]
            }
            value={claim}
            onValueChange={(v) => {
              setClaim(v);
              reset();
            }}
          />
          <OptionGroup
            aria-label="Your role"
            options={[
              { value: 'sceptic', label: 'You are the sceptic' },
              { value: 'prover', label: 'You are the prover' },
            ]}
            value={role}
            onValueChange={(v) => {
              setRole(v);
              reset();
            }}
          />
        </div>
        {role === 'sceptic' ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <LabeledSlider label="Your ε" value={epsExp} min={-9} max={0} step={0.1} displayValue={fmt(eps)} onValueChange={setEpsExp} />
            <LabeledSlider
              label="Your test: n = N × 10^t, t ="
              value={testExp}
              min={0}
              max={4}
              step={0.05}
              displayValue={testN === null ? 'no N to test' : fmt(testN)}
              onValueChange={setTestExp}
              disabled={N === null}
            />
          </div>
        ) : (
          <div className="flex flex-wrap items-end gap-3">
            <LabeledSlider className="min-w-[200px] flex-1" label="Your N" value={nExp} min={0} max={12} step={0.05} displayValue={fmt(readerN)} onValueChange={setNExp} />
            <ActionButton primary onClick={submit}>
              Answer with this N
            </ActionButton>
            <ActionButton onClick={reset}>Start again</ActionButton>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(shownEps)} label={role === 'sceptic' ? 'ε (yours)' : 'ε (the computer’s)'} tone="emerald" />
          <DemoStat
            value={role === 'prover' ? fmt(readerN) : prover.kind === 'N' ? fmt(prover.N) : prover.kind === 'astronomical' ? `≈ 10^${Math.round(prover.log10N)}` : 'none'}
            label={role === 'sceptic' ? 'N (the computer’s)' : 'N (yours)'}
            alarming={role === 'sceptic' && prover.kind === 'concede'}
          />
          {role === 'sceptic' ? (
            <DemoStat value={testDistance === null ? '–' : fmt(testDistance)} label={testN === null ? '|aₙ − c| at your n' : `|aₙ − c| at n = ${fmt(testN)}`} alarming={testDistance !== null && testDistance >= eps} />
          ) : (
            <DemoStat value={currentScan?.violation ? fmt(currentScan.violation) : 'none found'} label="First n ≥ N with |aₙ − c| ≥ ε" alarming={!!currentScan?.violation} />
          )}
          <DemoStat
            value={role === 'prover' ? (smallestAnswered === null ? '–' : fmt(smallestAnswered)) : bound === null ? 'none' : fmt(bound)}
            label={role === 'prover' ? 'Smallest ε you have answered' : 'Proved bound on the tail from N on'}
          />
        </div>
        <DemoCallout tone={(role === 'sceptic' && prover.kind === 'concede') || (role === 'prover' && currentScan?.violation) ? 'rose' : 'emerald'}>
          {role === 'sceptic' && prover.kind === 'N' && (
            <>
              For ε = {fmt(eps)} the computer answers N = {fmt(prover.N)}: the proved bound (amber, dashed) is below ε from there on, so every n ≥ N has |aₙ − {claimLabel}|
              &lt; ε. Your test at n = {testN === null ? '–' : fmt(testN)} gives {testDistance === null ? '–' : fmt(testDistance)}, inside the band, as it must be.
              {claim === 'off' ? ` The claim is off by ${OFF_BY}, but your ε is generous enough to forgive it; push ε down to ${OFF_BY}.` : ' Shrink ε: the prover always has an answer.'}
            </>
          )}
          {role === 'sceptic' && prover.kind === 'astronomical' && (
            <>
              The prover still wins, but its N is about 10 to the power {Math.round(prover.log10N)}: 1/ln(n + 1) does go to 0, just very slowly. “There is an N” says
              nothing about how large.
            </>
          )}
          {role === 'sceptic' && prover.kind === 'concede' && (
            <>
              The computer concedes: no N works for ε = {fmt(eps)}. Beyond every N there are terms at distance at least {fmt(prover.reach)} from {claimLabel} (the rose
              dots), and your ε is no bigger than that. One such ε is all the sceptic needs: the claim “aₙ → {claimLabel}” is false.
            </>
          )}
          {role === 'prover' && rounds.length === 0 && (
            <>
              The computer picked ε = {fmt(currentEps)}. Choose an N so that every dot to the right of the sky line lies below the green line, then answer. The computer
              will search the next {fmt(SCAN)} terms for one that breaks your N.
            </>
          )}
          {role === 'prover' && rounds.length > 0 && lastRound.violation !== null && (
            <>
              The computer found n = {fmt(lastRound.violation)} with |aₙ − {claimLabel}| ≥ ε. {claim === 'off' || seq.limit === null ? `Its ε is half of ${fmt(2 * lastRound.eps)}, the distance the terms keep returning to; no N can beat it, because the claim is false.` : 'Try a larger N.'}
            </>
          )}
          {role === 'prover' && rounds.length > 0 && lastRound.violation === null && (
            <>
              Your N = {fmt(lastRound.N)} held{lastCertified ? ' (and the proved bound covers every later n, not only the ones searched)' : ' for every term searched'}. The
              computer now presses with a smaller ε = {fmt(currentEps)}, half the largest distance it found beyond your N. It will never run out of smaller ε; a proof
              must answer all of them at once, with a formula for N in terms of ε.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The chart plots the distance |aₙ − c| on logarithmic axes; the green line is ε, the sky line N. Proved bounds: 1/n for (−1)ⁿ/n and sin(n)/n, 1/(n + 1) for
          n/(n + 1), e/(2n) for (1 + 1/n)ⁿ, 1/ln(n + 1) for itself, plus {OFF_BY} when the claim is off. The computer searches {fmt(SCAN)} terms from N.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
