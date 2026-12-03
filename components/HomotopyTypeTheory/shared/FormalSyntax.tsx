'use client';

import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';

interface FormalSyntaxProps {
  /** Optional custom toggle label */
  label?: string;
  /** Monospace type-theory content; plain strings get line breaks preserved */
  children: React.ReactNode;
}

/**
 * The module's signature mechanic: every idea is shown geometry-first, with
 * the formal type theory one toggle away. Renders a collapsed "Show the type
 * theory" button that expands into a monospace panel.
 */
export function FormalSyntax({ label = 'Show the type theory', children }: FormalSyntaxProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex items-center gap-1 text-xs font-medium text-module hover:text-violet-800 dark:hover:text-violet-300 transition-colors"
      >
        <ChevronRight
          className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-90' : ''}`}
        />
        {open ? 'Hide the type theory' : label}
      </button>
      {open && (
        <div className="mt-2 rounded-lg border border-violet-200 dark:border-violet-900 bg-violet-50/60 dark:bg-violet-950/40 px-4 py-3 font-mono text-xs leading-relaxed text-foreground/80 whitespace-pre-wrap overflow-x-auto">
          {children}
        </div>
      )}
    </div>
  );
}
