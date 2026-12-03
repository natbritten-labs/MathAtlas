'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import {
  prattCertificate,
  prattStepBound,
  smallestFactor,
  trialDivisorCount,
  verifyFactor,
  verifyPratt,
  type PrattNodeReport,
} from '@/lib/pnp/certificates';
import { INK } from '../shared/canvas';
import { count, formatBig } from './shared';

/**
 * A "no" that turns out to have a short certificate after all. "N is not
 * composite" looks as if it should need every divisor ruled out, but a Pratt
 * certificate proves primality with a tree of witnesses that is checked in a
 * number of steps polynomial in the number of digits.
 */

const LIMIT = 10 ** 12;
const EXAMPLES = [97, 1000003, 2147483647, 999999999989, 4294967297];
const ROW = 74;
const BOX_HEIGHT = 40;

interface Placed {
  report: PrattNodeReport;
  x: number;
  y: number;
  width: number;
}

/** A tidy top-down layout: each node sits above the middle of its children. */
function layoutTree(nodes: PrattNodeReport[]): { placed: Placed[]; width: number; height: number } {
  const children = nodes.map(() => [] as number[]);
  for (const node of nodes) if (node.parent >= 0) children[node.parent].push(node.id);
  const boxWidth = (node: PrattNodeReport) => Math.max(46, String(node.certificate.p).length * 7.4 + 18);
  const span = nodes.map(() => 0);
  for (let id = nodes.length - 1; id >= 0; id--) {
    span[id] = Math.max(boxWidth(nodes[id]) + 10, children[id].reduce((sum, c) => sum + span[c], 0));
  }
  const placed: Placed[] = [];
  const place = (id: number, left: number) => {
    placed[id] = { report: nodes[id], x: left + span[id] / 2, y: 14 + nodes[id].depth * ROW, width: boxWidth(nodes[id]) };
    const inner = children[id].reduce((sum, c) => sum + span[c], 0);
    let at = left + (span[id] - inner) / 2;
    for (const c of children[id]) {
      place(c, at);
      at += span[c];
    }
  };
  if (nodes.length > 0) place(0, 0);
  const depth = Math.max(0, ...nodes.map((n) => n.depth));
  return { placed, width: span[0] ?? 0, height: 14 + depth * ROW + BOX_HEIGHT + 12 };
}

function parseNumber(text: string): number | null {
  const digits = text.replace(/[\s,]/g, '');
  if (!/^\d{1,13}$/.test(digits)) return null;
  return Number(digits);
}

export function PrimePanel() {
  const [text, setText] = useState('2,147,483,647');
  /** The reader's replacement for the root witness; null means the one the certificate came with. */
  const [witnessText, setWitnessText] = useState<string | null>(null);
  /** How many nodes the verifier has finished; Infinity means all of them. */
  const [shown, setShown] = useState(Infinity);
  const [selected, setSelected] = useState<number | null>(null);

  const number = parseNumber(text);
  const valid = number !== null && number >= 2 && number <= LIMIT;
  const certificate = useMemo(() => (valid && number !== null ? prattCertificate(number) : null), [valid, number]);
  const factor = valid && number !== null && !certificate && number > 2 ? smallestFactor(number) : null;
  const witness = witnessText === null || !certificate ? (certificate?.g ?? 0) : (parseNumber(witnessText) ?? 0);
  const verdict = useMemo(() => (certificate ? verifyPratt({ ...certificate, g: witness }) : null), [certificate, witness]);
  const tree = useMemo(() => layoutTree(verdict?.nodes ?? []), [verdict]);
  const total = verdict?.nodes.length ?? 0;
  const done = Math.min(shown, total);

  useEffect(() => {
    if (done >= total) return;
    const id = window.setTimeout(() => setShown(done + 1), Math.max(90, Math.min(300, 3200 / total)));
    return () => window.clearTimeout(id);
  }, [done, total]);

  const change = (next: string) => {
    setText(next.replace(/[^\d,\s]/g, '').slice(0, 18));
    setWitnessText(null);
    setSelected(null);
    setShown(0);
  };

  const stepsSoFar = verdict ? verdict.nodes.slice(0, done).reduce((sum, n) => sum + n.steps, 0) : 0;
  const focusId = selected !== null && selected < total ? selected : done > 0 ? done - 1 : null;
  const focus = focusId === null || !verdict ? null : verdict.nodes[focusId];
  const bits = number !== null && valid ? number.toString(2).length : 0;
  const tampered = certificate !== null && witness !== certificate.g;
  const firstFailure = verdict?.nodes.find((n) => !n.ok) ?? null;
  const complete = done >= total && total > 0;
  const svgWidth = Math.max(300, tree.width + 16);
  const offset = (svgWidth - tree.width) / 2;
  const compositeChecks = factor !== null && number !== null ? verifyFactor(BigInt(number), BigInt(factor)) : null;

  return (
    <>
      <div style={{ background: INK.background }} className="p-3 sm:p-4">
        {verdict ? (
          <>
            <div className="overflow-x-auto">
              <svg
                width={svgWidth}
                height={tree.height}
                className="mx-auto block select-none"
                style={{ minWidth: svgWidth }}
                role="group"
                aria-label={`The Pratt certificate of ${count(number ?? 0)}: a tree of ${total} primes, each with a witness.`}
              >
                {tree.placed.map(({ report, x, y }) =>
                  report.parent < 0 ? null : (
                    <line
                      key={`edge-${report.id}`}
                      x1={offset + tree.placed[report.parent].x}
                      y1={tree.placed[report.parent].y + BOX_HEIGHT}
                      x2={offset + x}
                      y2={y}
                      stroke={report.id < done ? (report.ok ? INK.yes : INK.hard) : INK.witness}
                      strokeOpacity={report.id < done ? 0.8 : 0.45}
                      strokeWidth={1.5}
                    />
                  ),
                )}
                {tree.placed.map(({ report, x, y, width }) => {
                  const checked = report.id < done;
                  const working = report.id === done;
                  const stroke = checked ? (report.ok ? INK.yes : INK.hard) : INK.witness;
                  return (
                    <g
                      key={report.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${report.certificate.p} with witness ${report.certificate.g}${checked ? (report.ok ? ', verified' : ', failed') : ', not yet checked'}`}
                      className="cursor-pointer outline-none"
                      onClick={() => setSelected(report.id === selected ? null : report.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelected(report.id === selected ? null : report.id);
                        }
                      }}
                    >
                      {(report.id === focusId || working) && (
                        <rect
                          x={offset + x - width / 2 - 4}
                          y={y - 4}
                          width={width + 8}
                          height={BOX_HEIGHT + 8}
                          rx={9}
                          fill="none"
                          stroke={working ? INK.easy : INK.accent}
                          strokeWidth={2}
                        />
                      )}
                      <rect
                        x={offset + x - width / 2}
                        y={y}
                        width={width}
                        height={BOX_HEIGHT}
                        rx={6}
                        fill={checked ? (report.ok ? INK.yesSoft : INK.hardSoft) : 'rgba(20, 20, 50, 0.9)'}
                        stroke={stroke}
                        strokeWidth={1.5}
                        strokeDasharray={checked ? undefined : '4 3'}
                      />
                      <text x={offset + x} y={y + 15} textAnchor="middle" fontSize={12} fontWeight={700} fontFamily="ui-monospace, Menlo, monospace" fill={INK.text}>
                        {report.certificate.p}
                      </text>
                      <text x={offset + x} y={y + 31} textAnchor="middle" fontSize={10} fontFamily="ui-monospace, Menlo, monospace" fill={INK.witness}>
                        g = {report.certificate.g}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
            <div className="mt-3 rounded-md border p-3" style={{ borderColor: INK.grid }}>
              {focus ? (
                <>
                  <div className="mb-1.5 text-[11px]" style={{ color: INK.dim }}>
                    The verifier’s checks at {count(focus.certificate.p)} ({count(focus.steps)} steps)
                  </div>
                  <ul className="space-y-1 font-mono text-xs" aria-live="polite">
                    {focus.checks.map((c, i) => (
                      <li key={i} className="break-words" style={{ color: c.ok ? INK.easy : INK.hard }}>
                        {c.ok ? '✓' : '✗'} <MathText>{c.text}</MathText>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <div className="text-xs" style={{ color: INK.dim }}>
                  The verifier has not started. Each box is a prime and its witness g.
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="space-y-2 py-6 text-center font-mono text-sm" style={{ color: INK.text }}>
            {!valid ? (
              <span style={{ color: INK.dim }}>Enter a whole number from 2 to 1,000,000,000,000.</span>
            ) : number === 2 ? (
              <span>2 is the one prime that needs no certificate: every tree ends in it.</span>
            ) : factor !== null && number !== null && compositeChecks ? (
              <>
                <div className="break-words text-lg">
                  {count(number)} = <span style={{ color: INK.witness }}>{count(factor)}</span> × {count(number / factor)}
                </div>
                <ul className="space-y-1 text-xs">
                  {compositeChecks.checks.map((c, i) => (
                    <li key={i} style={{ color: c.ok ? INK.easy : INK.hard }}>
                      {c.ok ? '✓' : '✗'} {c.text}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        )}
      </div>

      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-xs text-muted-foreground">
            N, up to twelve digits
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={text}
              onChange={(e) => change(e.target.value)}
              className="mt-1 block w-full rounded-md border bg-background px-3 py-1.5 font-mono text-base text-foreground outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <label className="block text-xs text-muted-foreground">
            The witness g claimed for N (change it and see whether the verifier notices)
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              disabled={!certificate}
              value={witnessText ?? (certificate ? String(certificate.g) : '')}
              onChange={(e) => {
                setWitnessText(e.target.value.replace(/\D/g, '').slice(0, 13));
                setSelected(0);
                setShown(0);
              }}
              className="mt-1 block w-full rounded-md border bg-background px-3 py-1.5 font-mono text-base text-foreground outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
            />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {EXAMPLES.map((example) => (
            <ActionButton key={example} onClick={() => change(count(example))}>
              {count(example)}
            </ActionButton>
          ))}
          <ActionButton
            primary
            onClick={() => {
              setSelected(null);
              setShown(0);
            }}
            disabled={!verdict}
          >
            Verify again
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={valid ? count(bits) : '—'} label="binary digits in N (call it L)" />
          <DemoStat value={verdict ? count(total) : '—'} label="primes in the certificate tree" tone="amber" />
          <DemoStat
            value={verdict ? `${count(stepsSoFar)} ≤ ${count(prattStepBound(number ?? 3))}` : '—'}
            label="verifier steps so far, and the bound 8L^2"
            tone="cyan"
          />
          <DemoStat
            value={valid && number !== null ? formatBig(trialDivisorCount(BigInt(number))) : '—'}
            label="trial divisions up to √N, the obvious way to be sure"
            tone="rose"
          />
        </div>

        <DemoCallout tone={!verdict ? 'amber' : !complete ? 'cyan' : verdict.accepted ? 'emerald' : 'rose'}>
          {!valid ? (
            <>Type a number, or pick one of the examples.</>
          ) : number === 2 ? (
            <>Try an odd prime to see a certificate tree.</>
          ) : !verdict ? (
            <>
              This number is composite, and the amber factor is a certificate of that: one division checks it. No Pratt
              certificate can exist for it, because modulo a composite number no g has powers that run through
              everything, so the verifier’s tests would fail whatever witness was offered.
            </>
          ) : !complete ? (
            <>
              Verifying node {count(Math.min(done + 1, total))} of {count(total)}: {count(stepsSoFar)} steps so far.
            </>
          ) : verdict.accepted ? (
            <>
              Verified: {count(number ?? 0)} is prime. The whole certificate is {count(total)} primes with their
              witnesses, and checking it took {count(verdict.steps)} multiplications and comparisons, against{' '}
              {formatBig(trialDivisorCount(BigInt(number ?? 0)))} trial divisions. “No, it has no factor” looked like a
              claim that needs a search to back it, and it has a short proof after all.
              {tampered && <> Your witness works too: many numbers do, and the verifier accepts any of them.</>}
            </>
          ) : (
            <>
              Rejected at {count(firstFailure?.certificate.p ?? 0)}:{' '}
              <MathText>{firstFailure?.checks.find((c) => !c.ok)?.text ?? ''}</MathText>.{' '}
              {tampered ? (
                <>
                  The number is still prime, but this piece of paper no longer proves it. The verifier trusts nothing: a
                  wrong witness is caught by the arithmetic.
                </>
              ) : null}
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Each box is a prime p with a witness g (amber: it is all part of the certificate). The verifier checks that
          g<sup>p − 1</sup> leaves remainder 1 on division by p, and that g<sup>(p − 1)/q</sup> does not for each prime q
          dividing p − 1; together these say the powers of g take p − 1 different values, which can only happen when p
          is prime. The primes q hang below, each needing a certificate of its own, down to 2, which is left off the
          picture. Powers are computed by repeated squaring, and a step is one multiplication or comparison. Tap a box to
          read its checks. Building the certificate needs the factorisation of p − 1, which is why the demo stops at
          twelve digits; checking one does not.
        </DemoNote>
      </DemoControls>
    </>
  );
}
