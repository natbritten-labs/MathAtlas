import Link from 'next/link';
import type { ComponentProps } from 'react';
import { MATH_MODULES } from '@/lib/modules';

const ACCENTS = new Map<string, string>(MATH_MODULES.map((m) => [m.id, m.accentColor]));

/** The accent of the module an internal path belongs to, or undefined for other paths. */
export function accentForHref(href: string): string | undefined {
  const segment = href.split(/[/?#]/)[1];
  return segment ? ACCENTS.get(segment) : undefined;
}

/**
 * A text link to a module or one of its lessons, coloured with that module's accent rather than
 * the accent of the page it sits on.
 */
export function ModuleLink({ href, className = 'text-module hover:underline', ...rest }: ComponentProps<typeof Link> & { href: string }) {
  return <Link href={href} data-accent={accentForHref(href)} className={className} {...rest} />;
}
