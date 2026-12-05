'use client';

import { cn } from '@/lib/utils';
import { CANDIDATE, letter } from './palette';

/** A candidate's letter in its colour, for tables and running text. */
export function CandidateChip({ c, className, dim = false }: { c: number; className?: string; dim?: boolean }) {
  return (
    <span
      className={cn('inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-[#0a0a1a]', dim && 'opacity-35', className)}
      style={{ backgroundColor: CANDIDATE[c] }}
      aria-label={`candidate ${letter(c)}`}
    >
      {letter(c)}
    </span>
  );
}

/** A ballot drawn as a row of chips, best first. */
export function RankingChips({ ranking, className, dimmed }: { ranking: readonly number[]; className?: string; dimmed?: (c: number) => boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1', className)} aria-label={`ranking ${ranking.map(letter).join(' over ')}`}>
      {ranking.map((c, i) => (
        <span key={c} className="inline-flex items-center gap-1" aria-hidden="true">
          {i > 0 && <span className="text-[10px] text-muted-foreground">›</span>}
          <CandidateChip c={c} dim={dimmed?.(c)} />
        </span>
      ))}
    </span>
  );
}

/** A horizontal tally bar per candidate, scaled to `max`. */
export function TallyBars({
  values,
  max,
  format = (v) => String(Math.round(v)),
  highlight,
  struck,
}: {
  values: readonly number[];
  max: number;
  format?: (v: number) => string;
  highlight?: number;
  struck?: (c: number) => boolean;
}) {
  return (
    <div className="space-y-1">
      {values.map((v, c) => (
        <div key={c} className={cn('flex items-center gap-2', struck?.(c) && 'opacity-40')}>
          <CandidateChip c={c} className="h-5 w-5 text-[10px]" />
          <div className="relative h-4 flex-1 overflow-hidden rounded bg-muted/40">
            <div
              className="absolute inset-y-0 left-0 rounded transition-[width] duration-300"
              style={{ width: `${max > 0 ? (100 * v) / max : 0}%`, backgroundColor: CANDIDATE[c], opacity: highlight === undefined || highlight === c ? 0.95 : 0.5 }}
            />
          </div>
          <span className="w-12 text-right font-mono text-xs tabular-nums">{format(v)}</span>
        </div>
      ))}
    </div>
  );
}
