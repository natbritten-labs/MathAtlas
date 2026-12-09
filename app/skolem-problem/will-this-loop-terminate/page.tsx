import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { SkolemProblemPageLayout } from '@/components/SkolemProblem/SkolemProblemPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { StepTheLoop } from '@/components/SkolemProblem/Loops/StepTheLoop';
import { TerminationMap } from '@/components/SkolemProblem/Loops/TerminationMap';
import { TiwariTest } from '@/components/SkolemProblem/Loops/TiwariTest';

export const metadata: Metadata = {
  title: 'Will This Loop Terminate? | The Skolem Problem | MathAtlas',
  description:
    'A two-line program, while c·x > 0 do x := Ax, and why deciding whether it halts is a question about linear recurrences. Step the loop, map every start, and run Tiwari’s eigenvalue test.',
};

export default function WillThisLoopTerminatePage() {
  return (
    <SkolemProblemPageLayout slug="will-this-loop-terminate">
      <PageHeader title="Will This Loop Terminate?" theme="amber">
        <p>
          Here is about the simplest program with a loop: <code className="font-mono">while c·x &gt; 0 do x := Ax</code>. Start from x, apply the matrix A while the
          guard holds, and stop when it fails. After n steps the state is Aⁿx and the guard is c·Aⁿx, which is a linear recurrence in n. So the loop runs forever
          from x exactly when that recurrence is positive at every n: the{' '}
          <Link href="/skolem-problem/positivity" className="text-module hover:underline">
            Positivity
          </Link>{' '}
          problem in a programmer’s clothing. Asking about every start at once turns out to be easier, and for real numbers it was settled by Ashish Tiwari in
          2004.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Step the Loop"
          theme="amber"
          description={
            <p>
              Choose a loop and a starting point and run it. The shaded half-plane is where the guard holds. Some loops leave it at once, some after many steps,
              and some never.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <StepTheLoop />
        </ClientOnly>
        <DeepDive title="From a loop to a recurrence" accentColor="amber">
          <p>
            Write g(n) = c·Aⁿx. By Cayley–Hamilton g is a linear recurrence whose order is at most the dimension, with the eigenvalues of A as characteristic
            roots, and the loop exits at the first n with g(n) ≤ 0. Deciding termination from one integer start is therefore the Positivity problem for g: decidable
            in low dimensions by the dominant-root analysis, and blocked in general by the same Diophantine obstacles as the{' '}
            <Link href="/skolem-problem/positivity" className="text-module hover:underline">
              order-6 sequence
            </Link>
            . The demo decides it exactly for the presets, because each one has a dominant root or is periodic.
          </p>
          <p>
            Reversing the question shows how close loops and the Skolem problem are. If the guard were c·x ≠ 0 instead, the loop would halt exactly when the
            recurrence has a zero, so termination of that loop from a given start is the Skolem problem itself. This is why Joël Ouaknine and James Worrell titled
            their 2015 survey “On linear recurrence sequences and loop termination” (ACM SIGLOG News 2(2)).
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Termination Map"
          theme="amber"
          description={
            <p>
              Run the loop from every integer point in a square and colour each by how many steps it lasts. The points that never stop line up along special
              directions.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <TerminationMap />
        </ClientOnly>
        <DeepDive title="Where the non-terminating starts live" accentColor="amber">
          <p>
            Write x in terms of eigenvectors of A. After many steps Aⁿx is dominated by the components with the largest eigenvalues, so its direction settles
            towards a dominant eigenvector, or keeps turning if the dominant eigenvalues form a complex pair. A turning orbit sweeps through every half-plane and
            must eventually leave the guard, which is the idea behind the Bell–Gerhold theorem in{' '}
            <Link href="/skolem-problem/positivity" className="text-module hover:underline">
              Positivity
            </Link>
            . An orbit that settles along a real eigenvector v with a positive eigenvalue and c·v &gt; 0 stays inside forever.
          </p>
          <p>
            So the starts that run forever cluster around such eigenvectors, and at the edge of that region the number of steps grows without bound. A finite
            picture cannot show where that edge is exactly. The cap on iterations is there to make the point: raise it and some violet pixels turn amber, because
            they were only slow.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Tiwari’s Test"
          theme="amber"
          description={
            <p>
              Does the loop halt from every starting point? Over the real numbers the answer depends only on the eigenvalues that the guard can see.
            </p>
          }
        />
        <ClientOnly minHeight={660}>
          <TiwariTest />
        </ClientOnly>
        <DeepDive title="Real, rational and integer inputs" accentColor="amber">
          <p>
            Ashish Tiwari proved in 2004 that termination of linear loops on every real input is decidable (“Termination of linear programs”, CAV 2004). For the
            single-guard loops here, the eigenvalues that matter are the roots of μ<sub>c</sub>, the minimal polynomial of the row sequence cAⁿ, which leaves out eigenvalues
            the guard never sees. If μ<sub>c</sub> has a positive real root λ, a matching eigenvector, or for a repeated root a vector in its Jordan chain, gives a real start
            that loops forever. If it has none, the guard behaves like a sum of terms in which no positive real root dominates, and every real start leaves. The
            demo counts the positive real roots exactly with a Sturm sequence.
          </p>
          <p>
            The witness Tiwari’s argument finds is usually irrational: for the Fibonacci matrix it points along the golden ratio, and the demo’s floating-point
            copy of it drifts off and exits after a few dozen steps. Mark Braverman showed in 2006 that termination over the rationals is also decidable, and over
            the integers for homogeneous loops like these (“Termination of integer linear programs”, CAV 2006). Rational inputs can all halt when the real ones do
            not: the demo checks the 2 × 2 case, where that happens only when μ<sub>c</sub> is an irreducible quadratic with negative trace, so the forever-looping direction
            is irrational. Ouaknine, Sousa Pinto and Worrell extended integer termination to loops with an affine update and a diagonalisable matrix (“On
            termination of integer linear loops”, SODA 2015), and Hosseini, Ouaknine and Worrell removed the diagonalisability condition (ICALP 2019).
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>The loop while c·x &gt; 0 do x := Ax runs forever from x exactly when the recurrence c·Aⁿx is positive for every n.</li>
          <li>From one given start, termination is a Positivity problem, and with a ≠ guard it is the Skolem problem.</li>
          <li>
            Termination from every real start is decidable (Tiwari, 2004): it fails exactly when the minimal polynomial of cAⁿ has a positive real root.
          </li>
          <li>Over the rationals and integers the witness may not exist; Braverman (2006) decided these cases, and later work removed the remaining conditions.</li>
          <li>Termination provers in program verification ask exactly these questions, which is why the Skolem problem matters outside number theory.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/skolem-problem/matrix-powers-and-orbits" className="text-module hover:underline">
            Matrix Powers and Orbits
          </Link>{' '}
          for the matrix view of recurrences,{' '}
          <Link href="/skolem-problem/positivity" className="text-module hover:underline">
            Positivity
          </Link>{' '}
          for the question behind a single start, and{' '}
          <Link href="/linear-algebra/eigenvectors" className="text-module hover:underline">
            Eigenvectors
          </Link>{' '}
          in Linear Algebra.
        </p>
      </SummaryCard>
    </SkolemProblemPageLayout>
  );
}
