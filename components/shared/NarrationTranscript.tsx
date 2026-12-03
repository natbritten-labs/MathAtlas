'use client';

import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { narrationModule } from '@/lib/audio-config';

interface NarrationTranscriptProps {
  moduleRoute: string;
  slug: string;
  /** Defaults to the module accent from the nearest [data-accent]. */
  linkClassName?: string;
}

/**
 * Collapsible transcript of the lesson's audio guide, fetched on first open
 * so visitors browsing without sound get the same story as listeners.
 */
export function NarrationTranscript({ moduleRoute, slug, linkClassName = 'text-module' }: NarrationTranscriptProps) {
  const [open, setOpen] = useState(false);
  const [paragraphs, setParagraphs] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && paragraphs === null && !failed) {
      fetch(`/narrations/${narrationModule(moduleRoute)}/${slug}`)
        .then((res) => (res.ok ? res.text() : Promise.reject(res.status)))
        .then((text) => setParagraphs(text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)))
        .catch(() => setFailed(true));
    }
  };

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className={`inline-flex items-center gap-1 text-sm font-medium hover:underline ${linkClassName}`}
      >
        <ChevronRight className={`w-4 h-4 transition-transform ${open ? 'rotate-90' : ''}`} />
        {open ? 'Hide the transcript' : 'Read the audio guide transcript'}
      </button>
      {open && (
        <div className="mt-3 space-y-3 rounded-lg border bg-card px-5 py-4 text-card-foreground/80 leading-relaxed">
          {failed ? (
            <p>The transcript could not be loaded.</p>
          ) : paragraphs === null ? (
            <p className="text-muted-foreground">Loading…</p>
          ) : (
            paragraphs.map((p, i) => <p key={i}>{p}</p>)
          )}
        </div>
      )}
    </div>
  );
}
