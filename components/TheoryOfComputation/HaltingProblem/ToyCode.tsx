'use client';

import React from 'react';
import { INK } from '../shared/palette';

/**
 * A program in the toy language, shown with line numbers, the current line (if any) in yellow
 * and comments dimmed. Long programs scroll.
 */
export function ToyCode({ source, line = null, maxHeight = 260, colour = INK.machine, label }: { source: string; line?: number | null; maxHeight?: number; colour?: string; label?: string }) {
  const lines = source.split('\n');
  return (
    <div>
      {label && (
        <div className="mb-1 text-xs" style={{ color: INK.dim }}>
          {label}
        </div>
      )}
      <div className="overflow-auto rounded py-1 font-mono text-xs leading-5" style={{ background: INK.panel, maxHeight }}>
        {lines.map((l, k) => {
          const on = line === k + 1;
          const hash = l.indexOf('#');
          const code = hash >= 0 && !/"[^"]*#/.test(l) ? l.slice(0, hash) : l;
          const comment = code.length < l.length ? l.slice(code.length) : '';
          return (
            <div key={k} className="flex whitespace-pre" style={{ background: on ? 'rgba(253, 224, 71, 0.16)' : undefined }}>
              <span className="w-7 shrink-0 select-none pr-2 text-right" style={{ color: on ? INK.current : INK.dim }}>
                {k + 1}
              </span>
              <span style={{ color: on ? INK.current : colour }}>{code}</span>
              <span style={{ color: INK.dim }}>{comment}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
