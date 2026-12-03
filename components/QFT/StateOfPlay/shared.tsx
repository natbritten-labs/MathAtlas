'use client';

import React from 'react';
import type { Source } from '@/lib/qft/state-of-play';

/** A lettered heading for one panel of a demo that has several. */
export function PanelHeading({ step, title, children }: { step: string; title: string; children: React.ReactNode }) {
  return (
    <div className="border-t px-4 pb-3 pt-4 first:border-t-0">
      <h4 className="text-sm font-semibold text-foreground">
        <span className="mr-2 font-mono text-xs text-muted-foreground">{step}</span>
        {title}
      </h4>
      <p className="mt-1 text-xs text-muted-foreground">{children}</p>
    </div>
  );
}

/** The sources behind a number or a statement, as links. */
export function SourceList({ sources, label = 'Sources' }: { sources: Source[]; label?: string }) {
  return (
    <div className="text-xs text-muted-foreground">
      <span className="font-medium text-foreground">{label}: </span>
      <ul className="mt-1 list-disc space-y-0.5 pl-4">
        {sources.map((s) => (
          <li key={s.url + s.citation}>
            <a
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-dotted underline-offset-2 hover:text-foreground"
            >
              {s.citation}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** 10 to a whole power, with real superscripts: "10⁻¹²". */
export function tenTo(exponent: number): string {
  const digits = [...String(Math.abs(Math.round(exponent)))].map((d) => SUPERSCRIPTS[Number(d)]).join('');
  return `10${exponent < 0 ? '⁻' : ''}${digits}`;
}

/** An energy given as log₁₀(E/eV), in the most natural unit. */
export function energyText(log10eV: number, digits = 2): string {
  const units: [number, string][] = [
    [-3, 'meV'],
    [0, 'eV'],
    [3, 'keV'],
    [6, 'MeV'],
    [9, 'GeV'],
    [12, 'TeV'],
  ];
  if (log10eV >= 15.5) {
    const exponent = Math.floor(log10eV - 9 + 1e-9);
    const mantissa = 10 ** (log10eV - 9 - exponent);
    const lead = Number(mantissa.toPrecision(digits));
    return lead === 1 ? `${tenTo(exponent)} GeV` : `${lead} × ${tenTo(exponent)} GeV`;
  }
  let chosen = units[0];
  for (const u of units) if (log10eV >= u[0] - 1e-9) chosen = u;
  return `${Number((10 ** (log10eV - chosen[0])).toPrecision(digits))} ${chosen[1]}`;
}
