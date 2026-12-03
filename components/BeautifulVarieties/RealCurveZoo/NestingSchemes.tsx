'use client';

import React, { useState } from 'react';
import { M_SEXTIC_SCHEMES, type NestingScheme } from '@/lib/beautiful-varieties/real-curves';
import { ToggleButton } from '@/components/shared/DemoControls';

const W = 340;
const H = 300;

/** Lay out `n` ovals evenly on a circle of the given radius. */
function ring(n: number, cx: number, cy: number, radius: number, phase = 0) {
  return Array.from({ length: n }, (_, i) => {
    const a = phase + (2 * Math.PI * i) / n;
    return { x: cx + radius * Math.cos(a), y: cy + radius * Math.sin(a) };
  });
}

function SchemeDiagram({ scheme }: { scheme: NestingScheme }) {
  // The distinguished oval sits on the left and holds the nested ovals;
  // the free ovals scatter around the right.
  const bigCx = 108;
  const bigCy = H / 2;
  const bigR = 74;

  const nested =
    scheme.nestedOvals === 1
      ? [{ x: bigCx, y: bigCy }]
      : ring(scheme.nestedOvals, bigCx, bigCy, bigR * 0.52);

  const freeR = scheme.freeOvals > 6 ? 88 : 62;
  const free =
    scheme.freeOvals === 1
      ? [{ x: 258, y: bigCy }]
      : ring(scheme.freeOvals, 250, bigCy, freeR, -Math.PI / 2);

  const nestedRx = scheme.nestedOvals > 5 ? 13 : scheme.nestedOvals > 1 ? 17 : 26;

  return (
    <svg width={W} height={H}>
      {/* the containing oval */}
      <ellipse
        cx={bigCx}
        cy={bigCy}
        rx={bigR}
        ry={bigR * 0.92}
        fill="#d946ef"
        fillOpacity={0.07}
        stroke="#e879f9"
        strokeWidth={2.6}
      />
      {/* nested ovals */}
      {nested.map((p, i) => (
        <ellipse
          key={`n${i}`}
          cx={p.x}
          cy={p.y}
          rx={nestedRx}
          ry={nestedRx * 0.82}
          fill="#0a0a1a"
          stroke="#f0abfc"
          strokeWidth={2}
        />
      ))}
      {/* free ovals */}
      {free.map((p, i) => (
        <ellipse
          key={`f${i}`}
          cx={p.x}
          cy={p.y}
          rx={scheme.freeOvals > 6 ? 15 : 20}
          ry={(scheme.freeOvals > 6 ? 15 : 20) * 0.82}
          fill="#0a0a1a"
          stroke="#c026d3"
          strokeWidth={2.2}
        />
      ))}
      <text x={bigCx} y={H - 10} textAnchor="middle" fontSize={11} fill="#6b7280">
        1 oval containing {scheme.nestedOvals}
      </text>
      <text x={250} y={H - 10} textAnchor="middle" fontSize={11} fill="#6b7280">
        {scheme.freeOvals} free
      </text>
    </svg>
  );
}

/**
 * Hilbert's 16th problem for sextics: three ways to arrange 11 ovals, and the
 * seventy-eight years it took to find the third and prove the list complete.
 */
export function NestingSchemes({ className = '' }: { className?: string }) {
  const [index, setIndex] = useState(0);
  const scheme = M_SEXTIC_SCHEMES[index];
  const total = scheme.freeOvals + scheme.nestedOvals + 1;

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {M_SEXTIC_SCHEMES.map((s, i) => (
          <ToggleButton
            pressed={index === i}
            onPressedChange={() => setIndex(i)}
            size="default"
            key={s.id}
          >
            {s.name}
          </ToggleButton>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row gap-5">
        <div className="rounded-lg border border-border bg-gray-950 p-2 mx-auto shrink-0">
          <SchemeDiagram scheme={scheme} />
        </div>

        <div className="flex-1 space-y-3">
          <div className="bg-primary/10 border border-fuchsia-200 dark:border-fuchsia-900 rounded-md p-4">
            <div className="flex flex-wrap items-baseline gap-x-3 mb-1">
              <span className="text-base font-semibold text-module">
                {scheme.name}
              </span>
              <span className="text-xs text-muted-foreground">
                {scheme.discoverer}, {scheme.year}
              </span>
            </div>
            <div className="font-mono text-sm text-foreground/80 mb-2">
              {scheme.notation} &nbsp;—&nbsp; {total} ovals
            </div>
            <p className="text-sm text-foreground/80">{scheme.story}</p>
          </div>

          <div className="bg-muted/50 rounded-md p-4">
            <div className="text-sm font-semibold text-module mb-1">
              Same degree, same oval count, different worlds
            </div>
            <p className="text-sm text-foreground/80">
              All three of these are smooth curves of degree 6 with the maximum 11 ovals. Harnack
              settled how <em>many</em> ovals there can be in 1876. But how they may be{' '}
              <strong>nested</strong> is a different question entirely, and it is the one Hilbert
              put on his famous list in 1900 as the sixteenth problem. He believed only two
              arrangements were possible. Gudkov found the third in 1969 and proved that the list
              stops at three.
            </p>
          </div>
        </div>
      </div>

      {/* The frontier */}
      <div className="bg-card rounded-lg p-5 border border-border">
        <div className="text-sm font-semibold text-module mb-3">
          How far the classification has got
        </div>
        <div className="space-y-2">
          {[
            { d: 2, label: 'Degree 2', status: 'done', note: 'One oval, or nothing. Trivial.' },
            { d: 4, label: 'Degree 4', status: 'done', note: 'Up to 4 ovals, never nested more than once.' },
            { d: 6, label: 'Degree 6', status: 'done', note: 'Settled by Gudkov in 1969 — exactly three maximal schemes.' },
            { d: 7, label: 'Degree 7', status: 'done', note: 'Settled by Viro in 1979.' },
            { d: 8, label: 'Degree 8', status: 'open', note: 'Still open today. Many schemes remain undecided.' },
            { d: 9, label: 'Degree 9 and up', status: 'open', note: 'Wide open.' },
          ].map((row) => (
            <div key={row.d} className="flex items-center gap-3">
              <div className="w-28 shrink-0 text-xs text-foreground/80">
                {row.label}
              </div>
              <div className="flex-1 h-6 rounded bg-gray-100 dark:bg-gray-900 overflow-hidden relative">
                <div
                  className={`h-full ${
                    row.status === 'done'
                      ? 'bg-emerald-500/70 w-full'
                      : 'bg-amber-400/40 w-full animate-pulse'
                  }`}
                />
                <span className="absolute inset-0 flex items-center px-2 text-[11px] text-foreground">
                  {row.note}
                </span>
              </div>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full shrink-0 ${
                  row.status === 'done'
                    ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
                }`}
              >
                {row.status === 'done' ? 'classified' : 'open'}
              </span>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-3">
          The main tool for building curves with prescribed ovals is{' '}
          <strong>Viro&rsquo;s patchworking</strong> (1979): glue curves together from
          combinatorial pieces, in a construction closely related to the tropical geometry in this
          module&rsquo;s amoebas lesson. Patchworking also demolished the{' '}
          <strong>Ragsdale conjecture</strong> of 1906 — Itenberg used it in the 1990s to build
          counterexamples, more than eighty years after the conjecture was posed.
        </p>
      </div>
    </div>
  );
}
