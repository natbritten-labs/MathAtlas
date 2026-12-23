'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MathText } from '@/components/shared/MathText';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { CONSEQUENCES, type KnownStatus } from '@/lib/abc/status';
import { ABC_PAGES } from '@/lib/abc-conjecture-config';
import { INK } from '../shared/canvas';

/**
 * What abc implies, around a circle. “Known without abc” colours each consequence by what published
 * theorems prove without it; “With abc” lights them all. Select one to compare.
 */

const STATUS_COLOUR: Record<KnownStatus, string> = { proved: '#34d399', partly: '#fbbf24', open: '#fb7185' };
const STATUS_TEXT: Record<KnownStatus, string> = { proved: 'proved without abc', partly: 'partly proved', open: 'open without abc' };

type View = 'today' | 'abc';

const SHORT: Record<string, string> = {
  flt: 'Fermat',
  'fermat-catalan': 'Fermat–Catalan',
  catalan: 'Catalan',
  pillai: 'Pillai',
  hall: 'Hall',
  szpiro: 'Szpiro',
  mordell: 'Mordell',
  roth: 'Roth',
  wieferich: 'Wieferich',
  squarefree: 'Squarefree',
  siegel: 'Siegel zeros',
  brocard: 'Brocard',
};

export function ConsequenceMap() {
  const [view, setView] = useState<View>('today');
  const [selected, setSelected] = useState('wieferich');
  const c = CONSEQUENCES.find((x) => x.id === selected) ?? CONSEQUENCES[0];
  const n = CONSEQUENCES.length;
  const W = 460;
  const H = 360;
  const cx = W / 2;
  const cy = H / 2;
  const R = 115;
  const counts = { proved: 0, partly: 0, open: 0 } as Record<KnownStatus, number>;
  for (const x of CONSEQUENCES) counts[x.status]++;
  const lessonTitle = (slug: string) => ABC_PAGES.find((p) => p.slug === slug)?.title ?? slug;

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          aria-label="View"
          options={[
            { value: 'today' as const, label: 'Known without abc' },
            { value: 'abc' as const, label: 'With abc' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Map of the consequences of the abc conjecture">
          <rect x="0" y="0" width={W} height={H} rx="8" fill={INK.background} />
          {CONSEQUENCES.map((x, i) => {
            const t = (2 * Math.PI * i) / n - Math.PI / 2;
            const px = Math.round((cx + R * Math.cos(t)) * 100) / 100;
            const py = Math.round((cy + R * Math.sin(t)) * 100) / 100;
            const colour = view === 'abc' ? INK.c : STATUS_COLOUR[x.status];
            const isSel = x.id === selected;
            const anchor = Math.cos(t) > 0.3 ? 'start' : Math.cos(t) < -0.3 ? 'end' : 'middle';
            const lx = Math.round((cx + (R + 16) * Math.cos(t)) * 100) / 100;
            const ly = Math.round((cy + (R + 16) * Math.sin(t) + (Math.sin(t) > 0.5 ? 12 : Math.sin(t) < -0.5 ? -4 : 4)) * 100) / 100;
            return (
              <g key={x.id} onClick={() => setSelected(x.id)} style={{ cursor: 'pointer' }}>
                <line x1={cx} y1={cy} x2={px} y2={py} stroke={colour} strokeOpacity={isSel ? 0.9 : 0.35} strokeWidth={isSel ? 2.5 : 1.5} />
                <circle cx={px} cy={py} r={isSel ? 11 : 8} fill={colour} stroke={isSel ? '#fff' : 'none'} strokeWidth={2} />
                <text x={lx} y={ly} fill={isSel ? '#fff' : INK.text} fontSize="17" textAnchor={anchor}>
                  {SHORT[x.id] ?? x.title}
                </text>
                <title>{x.title}</title>
              </g>
            );
          })}
          <circle cx={cx} cy={cy} r={34} fill={INK.c} />
          <text x={cx} y={cy + 5} fill="#0a0a1a" fontSize="16" fontWeight="700" textAnchor="middle">
            abc
          </text>
        </svg>
        <div className="rounded-lg border p-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="font-semibold text-foreground">{c.title}</div>
            <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold text-slate-950" style={{ backgroundColor: STATUS_COLOUR[c.status] }}>
              {STATUS_TEXT[c.status]}
            </span>
          </div>
          <p className="mt-2">
            <span className="text-muted-foreground">From abc: </span>
            <MathText>{c.fromAbc}</MathText>
          </p>
          <p className="mt-2">
            <span className="text-muted-foreground">Without it: </span>
            <MathText>{c.known}</MathText>
          </p>
          <p className="mt-2 text-xs text-muted-foreground">{c.who}</p>
          {c.lesson && (
            <p className="mt-1 text-xs">
              See{' '}
              <Link href={`/abc-conjecture/${c.lesson}`} className="text-module hover:underline">
                {lessonTitle(c.lesson)}
              </Link>
              .
            </p>
          )}
        </div>
      </div>
      <DemoControls>
        <DemoCallout tone={view === 'abc' ? 'violet' : 'emerald'}>
          {view === 'abc'
            ? `With abc, all ${n} follow, most in a few lines; several need abc over number fields, or an effective version with explicit constants. The Lean proofs of December 2026 cover those forms too, though they are not yet refereed.`
            : `Without abc, ${counts.proved} of these ${n} are proved, ${counts.partly} partly, and ${counts.open} are open. ${
                c.status === 'proved'
                  ? `${c.title} was proved another way, at great length; abc would give a short proof.`
                  : c.status === 'partly'
                    ? `For ${c.title}, abc would add what is still missing, typically effectiveness or uniformity.`
                    : `No published theorem settles ${c.title}; abc does.`
              }`}
        </DemoCallout>
        <DemoNote>
          Implications as cited: Silverman (1988), Elkies (1991), Bombieri (1994), Granville (1998), Granville and Stark (2000), Nitaj (1996), Oesterlé (1988),
          Dąbrowski (1996). “Partly” means a weaker or ineffective form is proved. The colours count published theorems only: Szpiro’s conjecture and effective forms of Mordell and Roth are also among
          the statements with Lean proofs of December 2026.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
