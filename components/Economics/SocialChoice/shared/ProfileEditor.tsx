'use client';

import { ActionButton } from '@/components/shared/DemoControls';
import { cn } from '@/lib/utils';
import type { Ranking } from '@/lib/economics/social-choice/profiles';
import { letter } from './palette';
import { RankingChips } from './Chips';

/**
 * A grid of ballot cards, one per ranking, each with − and + buttons for
 * how many voters cast it. `highlight` marks one card (say, the group
 * whose strategy is being examined).
 */
export function ProfileEditor({
  rankings,
  counts,
  onChange,
  max = 60,
  highlight,
  onSelect,
}: {
  rankings: readonly Ranking[];
  counts: readonly number[];
  onChange: (counts: number[]) => void;
  max?: number;
  highlight?: number;
  onSelect?: (i: number) => void;
}) {
  const bump = (i: number, d: number) => onChange(counts.map((v, k) => (k === i ? Math.max(0, Math.min(max, v + d)) : v)));
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {rankings.map((r, i) => {
        const name = r.map(letter).join(' over ');
        return (
          <div key={i} className={cn('flex items-center justify-between gap-2 rounded-lg border px-2 py-1.5', highlight === i && 'border-primary bg-primary/10')}>
            {onSelect ? (
              <button type="button" onClick={() => onSelect(i)} className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={`Select the voters ranking ${name}`} aria-pressed={highlight === i}>
                <RankingChips ranking={r} />
              </button>
            ) : (
              <RankingChips ranking={r} />
            )}
            <div className="flex items-center gap-1">
              <ActionButton aria-label={`One fewer voter ranking ${name}`} onClick={() => bump(i, -1)} disabled={counts[i] === 0}>
                −
              </ActionButton>
              <span className="w-7 text-center font-mono text-sm tabular-nums">{counts[i]}</span>
              <ActionButton aria-label={`One more voter ranking ${name}`} onClick={() => bump(i, 1)} disabled={counts[i] >= max}>
                +
              </ActionButton>
            </div>
          </div>
        );
      })}
    </div>
  );
}
