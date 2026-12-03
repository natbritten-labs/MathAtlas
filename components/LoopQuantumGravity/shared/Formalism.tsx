'use client';

import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';

interface FormalismProps {
  /** Optional custom toggle label */
  label?: string;
  /** Monospace operator content; plain strings keep their line breaks */
  children: React.ReactNode;
}

/**
 * The module's signature mechanic: every idea is shown geometry-first, with the
 * operator formalism one toggle away. Renders a collapsed "Show the operators"
 * button that expands into a monospace panel.
 */
export function Formalism({ label = 'Show the operators', children }: FormalismProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex items-center gap-1 text-xs font-medium text-module hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors"
      >
        <ChevronRight
          className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-90' : ''}`}
        />
        {open ? 'Hide the operators' : label}
      </button>
      {open && (
        <div className="mt-2 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/40 px-4 py-3 font-mono text-xs leading-relaxed text-foreground/80 whitespace-pre-wrap overflow-x-auto">
          {children}
        </div>
      )}
    </div>
  );
}
