import React from 'react';
import Link from 'next/link';
import { INK, seriesColour } from '../shared/palette';

/**
 * The Chomsky hierarchy as nested regions: each class of languages, the grammars that generate it,
 * the machines that recognise it, and an example language that lies in it but not in the class
 * inside. Static and server-rendered.
 */

const LEVELS = [
  {
    name: 'Recursively enumerable (type 0)',
    grammar: 'unrestricted grammars',
    machine: 'Turing machines',
    example: 'the machines that halt on a blank tape',
    href: '/theory-of-computation/turing-machines',
  },
  {
    name: 'Context-sensitive (type 1)',
    grammar: 'rules that never shrink the string',
    machine: 'linear bounded automata (tape no longer than the input)',
    example: 'aⁿbⁿcⁿ',
    href: null,
  },
  {
    name: 'Context-free (type 2)',
    grammar: 'one nonterminal on the left: A → anything',
    machine: 'pushdown automata',
    example: 'aⁿbⁿ, balanced brackets, w wᴿ',
    href: '/theory-of-computation/grammars-and-stacks',
  },
  {
    name: 'Regular (type 3)',
    grammar: 'A → aB or A → a',
    machine: 'finite automata, regular expressions',
    example: '(ab)*, numerals divisible by 3',
    href: '/theory-of-computation/finite-automata',
  },
] as const;

function Level({ k }: { k: number }) {
  const level = LEVELS[k];
  const colour = seriesColour(k === 0 ? 3 : k === 1 ? 2 : k === 2 ? 1 : 0);
  return (
    <div className="rounded-lg border-2 p-2 sm:p-3" style={{ borderColor: colour, background: `${colour}10` }}>
      <div className="text-sm font-semibold" style={{ color: colour }}>
        {level.href ? (
          <Link href={level.href} className="hover:underline" style={{ color: colour }}>
            {level.name}
          </Link>
        ) : (
          level.name
        )}
      </div>
      <div className="mb-2 text-xs leading-relaxed" style={{ color: INK.text }}>
        <span style={{ color: INK.dim }}>Grammar:</span> {level.grammar}. <span style={{ color: INK.dim }}>Machine:</span> {level.machine}.{' '}
        <span style={{ color: INK.dim }}>{k < LEVELS.length - 1 ? 'Example not in the class inside:' : 'Example:'}</span> {level.example}.
      </div>
      {k < LEVELS.length - 1 && <Level k={k + 1} />}
    </div>
  );
}

export function ChomskyHierarchy() {
  return (
    <figure className="rounded-xl border p-3" style={{ background: INK.background }}>
      <div className="mb-2 rounded-lg border border-dashed p-2 text-xs" style={{ borderColor: INK.reject, color: INK.text }}>
        <span style={{ color: INK.reject }}>Outside every class:</span> languages no machine can even list, such as the machines that run for ever on a blank tape.
      </div>
      <Level k={0} />
      <figcaption className="mt-2 text-xs" style={{ color: INK.dim }}>
        Each region contains the ones inside it, and every inclusion is strict. More powerful machines recognise more languages.
      </figcaption>
    </figure>
  );
}
