'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import {
  CLAIMED_REFUTATION_PATH,
  EIGHT_SIGNS_PARAPHRASED,
  EIGHT_SIGNS_SOURCE,
  ETH_CLAIM_STATUS,
  FEATURES,
  LEAN_GUARANTEES,
  OBSTACLES,
  TIMELINE,
  VERIFIED_ON,
  WOEGINGER_LIST,
  inspect,
  obstacleById,
  type FeatureId,
  type ObstacleId,
} from '@/lib/pnp/state-of-play';
import { INK } from '../shared/canvas';
import { ExhibitPanel } from './Exhibits';
import { LessonLink, PANEL_STYLE, SourceLink, StatusTag } from './shared';

/**
 * A proof-claim inspector. Describe a hypothetical proof attempt with the
 * switches; each description trips a known obstacle, shown on the row of
 * gates with the theorem behind it and, where one can be computed, a live
 * counter-example. Below: what the record of past claims looks like, and what
 * a machine-checked proof does and does not settle.
 */

const DEFAULT_FEATURES: FeatureId[] = ['covers-easy-problems', 'works-with-oracles'];
const DEOLALIKAR = TIMELINE.find((e) => e.id === 'deolalikar')!;
const XU_ZHOU = TIMELINE.find((e) => e.id === 'xu-zhou')!;
const LATEST_STATUS = ETH_CLAIM_STATUS[ETH_CLAIM_STATUS.length - 1];

export function ReadingAClaimedProof() {
  const [selected, setSelected] = useState<readonly FeatureId[]>(DEFAULT_FEATURES);
  const [focusId, setFocusId] = useState<FeatureId>('covers-easy-problems');
  const [seed, setSeed] = useState(1);

  const hits = useMemo(() => inspect(selected), [selected]);
  const tripped = new Set<ObstacleId>(hits.map((h) => h.obstacle.id));
  const focusFeature = FEATURES.find((f) => f.id === focusId && selected.includes(f.id)) ?? FEATURES.find((f) => selected.includes(f.id)) ?? null;
  const focusObstacle = focusFeature ? obstacleById(focusFeature.obstacle) : null;
  const barriersTripped = hits.filter((h) => h.obstacle.kind === 'barrier').length;

  const toggle = (id: FeatureId) => {
    if (selected.includes(id)) {
      setSelected(selected.filter((f) => f !== id));
    } else {
      setSelected([...selected, id]);
      setFocusId(id);
    }
  };

  const woegingerTotal = WOEGINGER_LIST.equal + WOEGINGER_LIST.notEqual + WOEGINGER_LIST.undecidable;

  return (
    <DemoFrame>
      <div className="space-y-4 p-4" style={{ background: INK.background, color: INK.text }}>
        <div className="grid gap-4 lg:grid-cols-2">
          {/* The description */}
          <div>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide" style={{ color: INK.dim }}>
              Describe the proof attempt
            </div>
            <div className="space-y-1.5" role="group" aria-label="Features of the proof attempt">
              {FEATURES.map((feature) => {
                const on = selected.includes(feature.id);
                return (
                  <button
                    key={feature.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(feature.id)}
                    className="flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-xs leading-4 transition-colors"
                    style={{ borderColor: on ? INK.accent : 'rgba(255,255,255,0.12)', background: on ? INK.accentSoft : INK.panel }}
                  >
                    <span
                      className="mt-px inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-sm border text-[10px] font-bold"
                      style={{ borderColor: on ? INK.accent : INK.muted, background: on ? INK.accent : 'transparent', color: INK.background }}
                      aria-hidden="true"
                    >
                      {on ? '✓' : ''}
                    </span>
                    <span>
                      {feature.label}
                      <span className="ml-1.5 whitespace-nowrap text-[10px]" style={{ color: INK.dim }}>
                        {feature.appliesTo === 'either' ? 'either direction' : `claims of ${feature.appliesTo}`}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* The gates */}
          <div>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide" style={{ color: INK.dim }}>
              What it runs into
            </div>
            <div className="flex items-center gap-2 text-[11px]" style={{ color: INK.dim }}>
              <span className="rounded border border-white/15 px-1.5 py-0.5" style={{ color: INK.witness }}>
                claimed proof
              </span>
              <span className="h-px flex-1" style={{ background: hits.length ? INK.hard : INK.open }} />
              <span>{hits.length ? `stopped at ${hits.length} of ${OBSTACLES.length}` : 'nothing tripped'}</span>
              <span className="h-px flex-1 border-t border-dashed" style={{ borderColor: INK.open }} />
              <span className="rounded border border-dashed px-1.5 py-0.5" style={{ borderColor: INK.open }}>
                accepted
              </span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5" aria-live="polite">
              {OBSTACLES.map((obstacle) => {
                const hit = tripped.has(obstacle.id);
                const focused = focusObstacle?.id === obstacle.id;
                const first = FEATURES.find((f) => f.obstacle === obstacle.id && selected.includes(f.id));
                return (
                  <button
                    key={obstacle.id}
                    type="button"
                    disabled={!hit}
                    onClick={() => first && setFocusId(first.id)}
                    className="rounded-lg border p-2 text-left"
                    style={{
                      borderColor: hit ? INK.hard : 'rgba(255,255,255,0.1)',
                      background: hit ? INK.hardSoft : 'transparent',
                      opacity: hit ? 1 : 0.6,
                      outline: focused ? `2px solid ${INK.accent}` : undefined,
                      outlineOffset: 1,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold" style={{ color: hit ? INK.hard : INK.muted }}>
                      <span>{obstacle.name}</span>
                      <span className="shrink-0 font-mono text-[9px]">{hit ? 'TRIPPED' : 'clear'}</span>
                    </div>
                    <div className="text-[10px]" style={{ color: INK.dim }}>
                      {obstacle.kind === 'barrier' ? `barrier theorem, ${obstacle.year}` : 'sanity check'}
                    </div>
                  </button>
                );
              })}
            </div>
            {!hits.length && (
              <p className="mt-2 text-xs leading-5" style={{ color: INK.dim }}>
                Nothing on this list is tripped. That is where a careful reading starts, not where it ends: these are the cheap tests.
              </p>
            )}
          </div>
        </div>

        {/* The obstacle in focus */}
        {focusFeature && focusObstacle && (
          <div className="rounded-lg border p-3" style={{ ...PANEL_STYLE, borderColor: INK.hard }} aria-live="polite">
            <div className="text-sm font-semibold" style={{ color: INK.hard }}>
              {focusObstacle.name}
            </div>
            <p className="mt-1 text-xs leading-5">{focusObstacle.verdict}</p>
            <p className="mt-1 text-xs leading-5" style={{ color: INK.dim }}>
              <strong style={{ color: INK.text }}>The fact behind it:</strong> {focusObstacle.theorem} ({focusObstacle.people}, {focusObstacle.year}).{' '}
              <SourceLink href={focusObstacle.source}>{focusObstacle.sourceLabel}</SourceLink>
              {focusObstacle.lesson && (
                <>
                  {' · '}
                  <LessonLink lesson={focusObstacle.lesson} prefix="Build it in" />
                </>
              )}
            </p>
            {focusFeature.exhibit && (
              <div className="mt-3 border-t border-white/10 pt-3">
                <ExhibitPanel exhibit={focusFeature.exhibit} seed={seed} />
              </div>
            )}
          </div>
        )}

        {/* History as data */}
        <div className="grid gap-3 lg:grid-cols-2">
          <div className="rounded-lg border border-white/10 p-3" style={PANEL_STYLE}>
            <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: INK.dim }}>
              The record of claimed proofs
            </div>
            <div className="mt-2 flex h-5 w-full overflow-hidden rounded" role="img" aria-label={`${WOEGINGER_LIST.equal} entries tagged P = NP, ${WOEGINGER_LIST.notEqual} tagged P ≠ NP, ${WOEGINGER_LIST.undecidable} tagged undecidable or unprovable.`}>
              <div style={{ width: `${(100 * WOEGINGER_LIST.equal) / woegingerTotal}%`, background: INK.easy }} />
              <div style={{ width: `${(100 * WOEGINGER_LIST.notEqual) / woegingerTotal}%`, background: INK.hard }} />
              <div style={{ width: `${(100 * WOEGINGER_LIST.undecidable) / woegingerTotal}%`, background: INK.open }} />
            </div>
            <div className="mt-1 flex flex-wrap gap-x-4 text-[11px]">
              <span style={{ color: INK.easy }}>{WOEGINGER_LIST.equal} claim P = NP</span>
              <span style={{ color: INK.hard }}>{WOEGINGER_LIST.notEqual} claim P ≠ NP</span>
              <span style={{ color: INK.open }}>{WOEGINGER_LIST.undecidable} claim it cannot be decided</span>
            </div>
            <p className="mt-2 text-xs leading-5">
              Gerhard Woeginger kept a public list of papers claiming to settle the question. At its last revision, in September {WOEGINGER_LIST.lastYear},
              it had {WOEGINGER_LIST.entries} entries going back to {WOEGINGER_LIST.firstYear} (one is tagged both ways). None has been accepted. The two
              sides cannot both be right, so at least {Math.min(WOEGINGER_LIST.equal, WOEGINGER_LIST.notEqual) - 1} of these confident papers are wrong whatever the
              truth is. <SourceLink href={WOEGINGER_LIST.source}>{WOEGINGER_LIST.sourceLabel}</SourceLink>
            </p>
            <div className="mt-3 space-y-2 border-t border-white/10 pt-2 text-xs leading-5">
              {[DEOLALIKAR, XU_ZHOU].map((entry) => (
                <div key={entry.id}>
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <strong>
                      {entry.year}: {entry.title}
                    </strong>
                    <StatusTag status={entry.status} />
                  </div>
                  <span style={{ color: INK.dim }}>
                    {entry.statement} <SourceLink href={entry.source}>Source</SourceLink>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-white/10 p-3" style={PANEL_STYLE}>
            <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: INK.dim }}>
              One expert’s checklist, paraphrased
            </div>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs leading-5">
              {EIGHT_SIGNS_PARAPHRASED.map((item) => {
                const lit = item.feature !== undefined && selected.includes(item.feature);
                return (
                  <li key={item.sign} style={{ color: lit ? INK.hard : INK.text }}>
                    {item.sign}
                    {item.feature && (
                      <button type="button" className="ml-1.5 underline decoration-dotted" style={{ color: INK.accent }} onClick={() => toggle(item.feature!)}>
                        {lit ? 'switch off' : 'switch on'}
                      </button>
                    )}
                  </li>
                );
              })}
            </ol>
            <p className="mt-2 text-[11px] leading-4" style={{ color: INK.dim }}>
              Written during the week of Deolalikar’s manuscript. <SourceLink href={EIGHT_SIGNS_SOURCE.source}>{EIGHT_SIGNS_SOURCE.sourceLabel}</SourceLink>
            </p>
          </div>
        </div>

        {/* Machine-checked proofs */}
        <div className="rounded-lg border border-white/10 p-3" style={PANEL_STYLE}>
          <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: INK.dim }}>
            The new kind of proof: checked by machine
          </div>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {[true, false].map((holds) => (
              <div key={String(holds)}>
                <div className="text-xs font-semibold" style={{ color: holds ? INK.yes : INK.witness }}>
                  {holds ? 'What a proof assistant such as Lean guarantees' : 'What it leaves to people'}
                </div>
                <ul className="mt-1 space-y-1 text-xs leading-5">
                  {LEAN_GUARANTEES.filter((g) => g.holds === holds).map((g) => (
                    <li key={g.text} className="flex gap-2">
                      <span className="font-mono" style={{ color: holds ? INK.yes : INK.witness }} aria-hidden="true">
                        {holds ? '✓' : '?'}
                      </span>
                      <span>{g.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-3 border-t border-white/10 pt-2 text-xs leading-5">
            <StatusTag status="lean-checked" />{' '}
            <span style={{ color: INK.dim }}>
              The two sub-exponential 3-SAT papers of October 2026 arrived with machine-checked proofs, and Totó Busnello and Carlos Toledo, both outside readers, have each re-run them.
              As of {LATEST_STATUS.date}: {LATEST_STATUS.text} <SourceLink href={LATEST_STATUS.source}>Source</SourceLink>. They concern the Exponential Time
              Hypothesis, not P versus NP. See{' '}
              <Link href={CLAIMED_REFUTATION_PATH} className="underline" style={{ color: INK.accent }}>
                The Case Against ETH
              </Link>{' '}
              for the Lean statements read line by line.
            </span>
          </p>
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setSeed(seed + 1)} disabled={!focusFeature?.exhibit || focusFeature.exhibit === 'oracle'}>
            New instances
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSelected(FEATURES.map((f) => f.id));
            }}
          >
            Switch everything on
          </ActionButton>
          <ActionButton onClick={() => setSelected([])}>Clear</ActionButton>
          <ActionButton
            onClick={() => {
              setSelected(DEFAULT_FEATURES);
              setFocusId('covers-easy-problems');
              setSeed(1);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={selected.length} label="features switched on" tone="indigo" />
          <DemoStat value={`${hits.length} of ${OBSTACLES.length}`} label="obstacles tripped" tone={hits.length ? 'rose' : undefined} />
          <DemoStat value={`${barriersTripped} of 3`} label="barrier theorems among them" tone={barriersTripped ? 'rose' : undefined} />
          <DemoStat value="0" label={`of ${WOEGINGER_LIST.entries} listed claims accepted`} />
        </div>
        <DemoCallout tone={hits.length ? 'rose' : 'indigo'}>
          {hits.length ? (
            <>
              This attempt cannot be right as described: it trips {hits.map((h) => h.obstacle.name.toLowerCase()).join(', ')}. Each of these is a
              theorem or a fact you can check, so the argument fails before anyone reads its details.
            </>
          ) : (
            <>
              An attempt that trips none of these has only passed the entrance test. The inspector can reject a proof; it cannot accept one. That
              takes specialists reading every line, usually for months.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The inspector reports known reasons a kind of argument cannot work; it does not read proofs, and the proof attempt you describe is
          hypothetical. Rose marks an obstacle that is tripped, sky the polynomial-time side of a comparison. The live exhibits are small instances
          computed in this page. Claim counts are of the tags on Woeginger’s page; statements about the 2026 results were last checked on {VERIFIED_ON}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
