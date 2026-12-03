'use client';

import { PAdicNumbersPageLayout } from '@/components/PAdicNumbers/PAdicNumbersPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { PAdicExpansionExplorer } from '@/components/PAdicNumbers/WhatArePAdicNumbers/PAdicExpansionExplorer';
import { MinusOneDemo } from '@/components/PAdicNumbers/WhatArePAdicNumbers/MinusOneDemo';
import { PAdicNumberTree } from '@/components/PAdicNumbers/WhatArePAdicNumbers/PAdicNumberTree';

export default function WhatArePAdicNumbersPage() {
  return (
    <PAdicNumbersPageLayout slug="what-are-p-adic-numbers">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          What Are p-adic Numbers?
        </h2>
        <p className="text-foreground/80">
          Pick a prime p and write numbers with digits that run forever to the <em>left</em>. In
          this world -1 is an infinite string of digits, and a sum that blows up in the reals
          adds up to -1.
        </p>
      </section>

      {/* Demo 1: p-adic Expansion Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          p-adic Expansion Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Enter an integer, pick a prime, and watch its base-p digits appear from right to left.
          Then try a negative number and notice that the digits never stop.
        </p>
        <PAdicExpansionExplorer />
        <DeepDive title="What Are p-adic Numbers?" accentColor="amber">
          <p>
            In the familiar real number system, we expand numbers in base 10 with digits extending
            to the <em>right</em> of the decimal point: 3.14159... The p-adic numbers turn this
            idea on its head. For a prime p, a p-adic integer is a sequence of digits in base p
            that extends infinitely to the <em>left</em>. Instead of approximating a number by
            adding smaller and smaller decimal fractions, we approximate by specifying its remainder
            modulo larger and larger powers of p.
          </p>
          <p>
            This seemingly strange construction leads to a complete number system with its own
            notion of distance, convergence, and algebra. In the p-adic world, numbers that
            are divisible by high powers of p are considered &quot;small,&quot; and the divergent-looking series
            (p-1) + (p-1)p + (p-1)p&sup2; + ... actually converges -- to -1. The p-adic numbers are indispensable
            in modern number theory, from solving Diophantine equations to the proof of
            Fermat&apos;s Last Theorem.
          </p>
        </DeepDive>
        <DeepDive title="p-adic Expansion Explorer" accentColor="amber">
          <p>
            Every integer has a unique representation as a finite sequence of digits in
            base p. Enter a number and watch its p-adic digits unfold from right to left.
            Try negative numbers to see the infinite repeating pattern that represents them.
          </p>
          <p>
            <strong>Key insight:</strong> Unlike decimal expansions that grow to the right,
            p-adic expansions grow to the left. A positive integer has finitely many nonzero
            p-adic digits, but a negative integer like -1 requires infinitely many -- this
            is not a bug but a feature of the p-adic number system.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: ...1111 = -1 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Infinite Sum That Equals -1
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the partial sums of (p-1) + (p-1)p + (p-1)p&sup2; + ... and check that at
          every level each one agrees with -1 modulo p<sup>k</sup>.
        </p>
        <MinusOneDemo />
        <DeepDive title="The Infinite Sum That Equals -1" accentColor="amber">
          <p>
            Perhaps the most surprising fact about p-adic numbers: the infinite sum
            (p-1) + (p-1)p + (p-1)p&sup2; + ... -- the number whose base-p digits are all
            p-1 -- converges to -1. Step through the partial sums and
            verify that at every level of precision (modulo p<sup>k</sup>), the partial sum
            agrees perfectly with -1.
          </p>
          <p>
            <strong>Key insight:</strong> This is not a trick or a formal manipulation.
            In the p-adic metric, the partial sums genuinely get closer and closer to -1.
            The partial sum through the p<sup>n</sup> term equals
            p<sup>n+1</sup> - 1 &equiv; -1 mod p<sup>n+1</sup>{' '}
            for every n, which is exactly what p-adic convergence means.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: p-adic Number Tree */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          p-adic Number Tree
        </h2>
        <p className="text-foreground/80 mb-4">
          Click through the tree to build a p-adic integer one digit at a time. Each node
          branches p ways, one for each possible digit.
        </p>
        <PAdicNumberTree />
        <DeepDive title="p-adic Number Tree" accentColor="amber">
          <p>
            The p-adic integers form a fractal-like structure that can be visualized as a tree.
            At each level, a node branches into p children, one for each possible digit. A
            p-adic integer corresponds to an infinite path through this tree, choosing one
            digit at each level.
          </p>
          <p>
            <strong>Key insight:</strong> The tree structure reveals the topology of the
            p-adic integers. Two numbers are &quot;close&quot; in the p-adic metric if and
            only if their paths through the tree agree for many levels. This branching
            structure makes the p-adic integers a Cantor set -- totally disconnected yet
            compact and uncountable.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Digits extend left</strong> -- the mirror image of decimal expansions
          </li>
          <li>
            <strong>Small means divisible</strong> -- high powers of p are p-adically tiny
          </li>
          <li>
            <strong>Divergent series converge</strong> -- (p-1) + (p-1)p + (p-1)p&sup2; + ...
            equals -1
          </li>
          <li>
            <strong>Fractal structure</strong> -- the p-adic integers form an infinite branching
            tree
          </li>
        </ul>
      </section>
    </PAdicNumbersPageLayout>
  );
}
