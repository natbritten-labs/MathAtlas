import React from 'react';
import { cn } from '@/lib/utils';
import type { AccentColor } from '@/components/shared/ModulePageLayout';

/**
 * A finished proof, typeset the way it would appear in a book: the statement in a labelled
 * box, then the argument, ending with the tombstone ∎. Server-renderable, so lessons can use it
 * directly. Write the argument as <p> elements (or <ol> for numbered steps); use <em> for
 * variables and <sub>/<sup> for scripts, or a <Formula> for a displayed line.
 */
export function Theorem({
  kind = 'Theorem',
  name,
  children,
  className,
  accent = 'teal',
}: {
  /** "Theorem", "Lemma", "Claim", "Proposition", "Corollary"… */
  kind?: string;
  /** Attribution or label shown in parentheses, e.g. "Euclid, Elements IX.20". */
  name?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** The module accent the box is drawn in; Proof Techniques' teal unless another module uses it. */
  accent?: AccentColor;
}) {
  return (
    <div className={cn('rounded-lg border border-primary/30 bg-primary/5 px-4 py-3', className)} data-accent={accent}>
      <p className="text-sm leading-relaxed text-foreground">
        <span className="font-semibold text-module">{kind}</span>
        {name ? <span className="text-muted-foreground"> ({name})</span> : null}
        <span className="font-semibold text-module">.</span> <span className="italic">{children}</span>
      </p>
    </div>
  );
}

/** The argument itself, closed by the tombstone ∎ at the right margin. */
export function Proof({
  label = 'Proof',
  children,
  className,
  accent = 'teal',
}: {
  label?: string;
  children: React.ReactNode;
  className?: string;
  accent?: AccentColor;
}) {
  return (
    <div className={cn('space-y-2 border-l-2 border-primary/30 pl-4 text-sm leading-relaxed text-foreground/85', className)} data-accent={accent}>
      <p className="font-semibold italic text-foreground">{label}.</p>
      {children}
      <p className="flex justify-end text-base text-module">
        <span title="end of proof">∎</span>
      </p>
    </div>
  );
}

/** A displayed line of mathematics, centred, in the serif face used for formulas. */
export function Formula({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn('overflow-x-auto py-1 text-center font-serif text-base text-foreground', className)}>{children}</p>;
}

/** A theorem followed by its proof, the unit most lessons show at least once. */
export function TheoremProof({
  kind,
  name,
  statement,
  children,
  accent,
}: {
  kind?: string;
  name?: React.ReactNode;
  statement: React.ReactNode;
  children: React.ReactNode;
  accent?: AccentColor;
}) {
  return (
    <div className="space-y-3">
      <Theorem kind={kind} name={name} accent={accent}>
        {statement}
      </Theorem>
      <Proof accent={accent}>{children}</Proof>
    </div>
  );
}
