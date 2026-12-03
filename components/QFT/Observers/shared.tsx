import React from 'react';

/** A numbered heading for one panel of a demo. */
export function PanelHeading({ step, title, children }: { step: string; title: string; children: React.ReactNode }) {
  return (
    <div className="border-t px-4 pb-2 pt-4 first:border-t-0">
      <h4 className="text-sm font-semibold text-foreground">
        <span className="mr-2 font-mono text-xs text-muted-foreground">{step}</span>
        {title}
      </h4>
      <p className="mt-1 text-xs text-muted-foreground">{children}</p>
    </div>
  );
}

/** A row of colour chips naming what each curve is. */
export function Legend({ items }: { items: Array<{ colour: string; label: string; dashed?: boolean }> }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden
            className="inline-block h-0 w-5"
            style={{ borderTop: `2px ${item.dashed ? 'dashed' : 'solid'} ${item.colour}` }}
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** 10 to an integer power, written with a real superscript: 10⁻¹². */
export function powerOfTen(exponent: number): string {
  const digits = [...String(Math.abs(exponent))].map((d) => SUPERSCRIPTS[Number(d)]).join('');
  return `10${exponent < 0 ? '⁻' : ''}${digits}`;
}
