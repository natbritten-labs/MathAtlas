import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { DiophantineApproximationPageLayout } from '@/components/DiophantineApproximation/DiophantineApproximationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { ThueCurve } from '@/components/DiophantineApproximation/Thue/ThueCurve';
import { CertifiedSolver } from '@/components/DiophantineApproximation/Thue/CertifiedSolver';
import { ThueCone } from '@/components/DiophantineApproximation/Thue/ThueCone';

export const metadata: Metadata = {
  title: 'Thue Equations | Diophantine Approximation | MathAtlas',
  description:
    'x³ − 2y³ = m has finitely many integer solutions. Search for them on the real curve, see why each solution is a good approximation to ∛2, and solve the equation completely with Voutier’s explicit measure; then Baker’s method and lattice reduction for the general case.',
};

export default function ThueEquationsPage() {
  return (
    <DiophantineApproximationPageLayout slug="thue-equations">
      <PageHeader title="Thue Equations" theme="teal">
        <p>
          Take a binary form of degree at least 3, such as x³ − 2y³, and ask for the integers x and y that make it equal a fixed m. In 1909 Axel Thue proved there
          are only finitely many, for any irreducible form and any m. The proof is pure approximation: a solution with large y makes x/y extremely close to a root
          of the form, closer than Thue’s improvement of Liouville’s theorem allows more than finitely often. It was the first great application of Diophantine
          approximation, and the first to run into ineffectivity.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Solutions on the Curve"
          theme="teal"
          description={
            <p>
              The real curve F(x, y) = m and its integer points, for x³ − 2y³ and four forms whose solutions of F = 1 have been determined completely. Far from the
              origin the curve hugs the lines x = θy.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <ThueCurve />
        </ClientOnly>
        <DeepDive title="The forms in the demo" accentColor="teal">
          <p>
            For x³ − 2y³ = 1, Boris Delone and Trygve Nagell showed in the 1920s that x³ − dy³ = 1 has at most one solution besides (1, 0); here it is (−1, −1). Emery
            Thomas (1990) studied the family x³ − (n − 1)x²y − (n + 2)xy² − y³, the simplest cubics, whose roots are permuted by x ↦ −1/(1 + x), and solved F = 1
            for all n beyond an effective bound; Maurice Mignotte (1993) finished the remaining n. The cases n = 0, 1 and 3 have extra solutions, shown here: nine
            for n = 0. Nikos Tzanakis and Benne de Weger (1989) solved the quartic x⁴ − 12x²y² − 8xy³ + 4y⁴ = 1 as a showcase for their method, which combines Baker’s bounds with lattice reduction (see A Complete Solution on this page).
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Solutions Are Approximations"
          theme="teal"
          description={
            <p>
              Every pair with |F(x, y)| small, plotted by how close x/y comes to a root. They line up under a line of slope −d, which is exactly why Thue’s theorem
              about approximation applies.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <ThueCone />
        </ClientOnly>
        <DeepDive title="Thue’s argument" accentColor="teal">
          <p>
            Write F(x, y) = a₀(x − θ₁y)···(x − θ<sub>d</sub> y). If F(x, y) = m and y is large, one factor must be small, so x/y is near some real root θ, and the other factors
            are each about |θ − θᵢ|·|y|. That leaves |θ − x/y| ≈ C·|m|/|y|^d: an approximation of exponent d, the degree.
          </p>
          <p>
            Liouville’s theorem allows exponent d, so it says nothing here. Thue proved that an algebraic number of degree d has only finitely many approximations
            of exponent d/2 + 1 + ε, and d/2 + 1 &lt; d once d ≥ 3. For quadratic forms the argument fails, rightly: x² − 2y² = 1 is Pell’s equation, with
            infinitely many solutions. Thue’s proof shares the flaw described in{' '}
            <Link href="/diophantine-approximation/ineffectivity" className="text-module hover:underline">
              Ineffectivity
            </Link>
            : it proves the list ends without saying where.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Complete Solution"
          theme="teal"
          description={
            <p>
              With an explicit measure |∛2 − p/q| &gt; c·q<sup>−κ</sup> and κ &lt; 3, every solution of x³ − 2y³ = m has |y| below a computable bound. Pick m and a measure,
              and let the browser check every y.
            </p>
          }
        />
        <ClientOnly minHeight={520}>
          <CertifiedSolver />
        </ClientOnly>
        <DeepDive title="Baker’s method and lattice reduction" accentColor="teal">
          <p>
            For most forms no good explicit measure is known. Alan Baker (1968) made every Thue equation effective another way. A solution gives a unit in the number
            field of the form that is extremely close to a known algebraic number, and taking logarithms turns that into a linear form in logarithms of units that is
            exponentially small in the size of the solution. Baker’s lower bound for such linear forms then caps the solution. His bounds were explicit but
            astronomically large, with towers of exponentials, so they settled finiteness in principle but not any particular equation in practice.
          </p>
          <p>
            The practical method came later. Tzanakis and de Weger (1989) took Baker’s bound, enormous but explicit, and reduced it with the lattice
            reduction algorithm of Lenstra, Lenstra and Lovász (1982): a short vector in a lattice built from the logarithms shows that no solution lies between a few
            hundred and the Baker bound, and a direct search covers the rest. The same idea in one dimension, a continued fraction in place of a lattice, is the
            Baker–Davenport reduction in{' '}
            <Link href="/diophantine-approximation/linear-forms-in-logarithms" className="text-module hover:underline">
              Linear Forms in Logarithms
            </Link>
            , and lattice reduction itself appears in{' '}
            <Link href="/diophantine-approximation/the-subspace-theorem" className="text-module hover:underline">
              The Subspace Theorem
            </Link>
            . Computer algebra systems such as PARI/GP and Magma now solve Thue equations of moderate degree this way routinely.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>An irreducible binary form of degree d ≥ 3 takes each value m only finitely often (Thue, 1909).</li>
          <li>A solution with large y is an approximation x/y to a root with exponent about d, and Thue showed exponents above d/2 + 1 are rare.</li>
          <li>Thue’s proof is ineffective. Baker (1968) gave explicit bounds, and lattice reduction cut them to a size a computer can search.</li>
          <li>For x³ − 2y³ = m, Bennett’s and Voutier’s explicit measures of ∛2 bound y directly, and a complete search takes seconds.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/diophantine-approximation/thue-siegel-roth" className="text-module hover:underline">
            Thue, Siegel and Roth
          </Link>{' '}
          for the improvements to Thue’s exponent,{' '}
          <Link href="/diophantine-approximation/ineffectivity" className="text-module hover:underline">
            Ineffectivity
          </Link>{' '}
          for why those improvements do not solve equations, and the Number Theory module for Pell’s equation and continued fractions.
        </p>
      </SummaryCard>
    </DiophantineApproximationPageLayout>
  );
}
