import React from 'react';
import { GASARCH_POLLS } from '@/lib/pnp/if-equal';

/** The share of theorists answering "P ≠ NP" in William Gasarch's three polls. Opinion, not evidence. */
export function GasarchPolls() {
  return (
    <figure className="my-4 max-w-md">
      <div className="space-y-2">
        {GASARCH_POLLS.map((poll) => (
          <div key={poll.year} className="flex items-center gap-3 text-xs">
            <span className="w-10 shrink-0 font-mono tabular-nums text-muted-foreground">{poll.year}</span>
            <div
              className="h-4 flex-1 overflow-hidden rounded-full bg-muted"
              role="img"
              aria-label={`${poll.year}: ${poll.percent} per cent answered that P is not equal to NP`}
            >
              <div className="h-full rounded-full bg-primary" style={{ width: `${poll.percent}%` }} />
            </div>
            <span className="w-10 shrink-0 font-mono tabular-nums text-foreground">{poll.percent}%</span>
          </div>
        ))}
      </div>
      <figcaption className="mt-2 text-xs text-muted-foreground">
        Share of respondents who answered “P ≠ NP” in Gasarch’s polls. A record of opinion, not evidence.
      </figcaption>
    </figure>
  );
}
