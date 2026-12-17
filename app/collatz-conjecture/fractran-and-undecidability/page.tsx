import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CollatzConjecturePageLayout } from '@/components/CollatzConjecture/CollatzConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { PrimeGame } from '@/components/CollatzConjecture/FractranAndUndecidability/PrimeGame';
import { FractranInterpreter } from '@/components/CollatzConjecture/FractranAndUndecidability/FractranInterpreter';
import { MapCensus } from '@/components/CollatzConjecture/FractranAndUndecidability/MapCensus';

export const metadata: Metadata = {
  title: 'FRACTRAN and Undecidability | The Collatz Conjecture | MathAtlas',
  description:
    'Conway showed in 1972 that maps like 3n + 1, defined piece by piece on residue classes, can run any program. PRIMEGAME producing the primes live, a FRACTRAN interpreter, and why the general question is undecidable (Kurtz and Simon, 2007).',
};

const LINK = 'text-module hover:underline';

export default function FractranPage() {
  return (
    <CollatzConjecturePageLayout slug="fractran-and-undecidability">
      <PageHeader title="FRACTRAN and Undecidability" theme="blue">
        <p>
          The Collatz map does one thing on even numbers and another on odd ones. Allow more residue classes and other multipliers, and you get{' '}
          <strong>generalised Collatz maps</strong>: on each class r mod d, n goes to (a<sub>r</sub>·n + b<sub>r</sub>)/d. In 1972 John Conway showed that these maps can carry out any
          computation whatever. So there can be no general method for deciding where such a map sends a given number, and, as Kurtz and Simon showed, none for deciding whether it sends every number to 1. The 3n + 1 problem is one instance of a question
          that is unsolvable in general.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="PRIMEGAME"
          theme="blue"
          description={
            <p>
              Fourteen fractions. Start with 2 and repeatedly multiply by the first fraction that gives a whole number. The powers of 2 that appear are 2², 2³, 2⁵, 2⁷, …: the
              primes, computed by multiplication alone.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <PrimeGame />
        </ClientOnly>
        <DeepDive title="How fractions compute" accentColor="blue">
          <p>
            Write n as a product of prime powers, n = 2<sup>e₂</sup> · 3<sup>e₃</sup> · 5<sup>e₅</sup> · …. Multiplying by 15/2 subtracts 1 from e₂ and adds 1 to e₃ and e₅, and it gives a whole number
            exactly when e₂ ≥ 1. So the exponents are registers holding whole numbers, each fraction is an instruction that tests some registers, decrements them and
            increments others, and the order of the list decides which instruction runs. That is a register machine of the kind Marvin Minsky showed in 1961 can compute
            anything a Turing machine can.
          </p>
          <p>
            Conway published FRACTRAN, with PRIMEGAME as its showpiece, in “FRACTRAN: a simple universal programming language for arithmetic” (in T. M. Cover and B.
            Gopinath, eds., <em>Open Problems in Communication and Computation</em>, Springer, 1987). For each n in turn, PRIMEGAME searches downward from n − 1 for the
            largest proper divisor of n, testing each candidate with a loop that computes quotient and remainder, and the state passes through the bare power 2ⁿ exactly when that divisor is 1,
            that is, when n is prime. Testing the candidates one at a time is why the steps between primes grow so quickly.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Write Your Own"
          theme="blue"
          description={
            <p>
              A FRACTRAN interpreter. Load addition or multiplication, change the input, or write a program of your own; the page shows the first steps, the result, and the
              program as a generalised Collatz map.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <FractranInterpreter />
        </ClientOnly>
        <Theorem accent="blue" kind="Theorem" name="Conway 1972">
          For every computable partial function f from whole numbers to whole numbers there is a map g, multiplying n by a fixed rational number on each residue class
          modulo some m, such that the orbit of 2ⁿ under g later reaches a power of 2 exactly when f(n) is defined, and the first power of 2 after the start is 2<sup>f(n)</sup>. In particular
          there is no algorithm that decides, given such a map and a start, whether the orbit ever reaches a power of 2.
        </Theorem>
        <Formula>g(n) = (p<sub>r</sub> / q<sub>r</sub>)·n for n ≡ r (mod m), with q<sub>r</sub> dividing every n in that class</Formula>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Undecidable in General"
          theme="blue"
          description={
            <p>
              Ask of twenty simple maps whether every start reaches 1, and test the starts up to N. Some maps are refuted outright, some hold so far, and some are left
              undecided however long you search.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <MapCensus />
        </ClientOnly>
        <Theorem accent="blue" kind="Theorem" name="Kurtz and Simon 2007">
          The generalised Collatz problem, which asks of a generalised Collatz map g whether for every n ≥ 1 some iterate gⁱ(n) equals 1, is Π⁰₂-complete. In particular it
          is undecidable, and strictly harder than the halting problem.
        </Theorem>
        <DeepDive title="What Π⁰₂ means, and what this says about 3n + 1" accentColor="blue">
          <p>
            Logicians sort statements about whole numbers by their quantifiers. “Program P halts” says there exists a number of steps after which P has stopped: one
            existential quantifier over a checkable condition, a Σ⁰₁ statement. A search will confirm it if it is true, but may never refute it. “Every start reaches 1”
            says for every n there exists an i with gⁱ(n) = 1: a universal quantifier in front of an existential one, Π⁰₂. A Π⁰₂-complete problem is one to which every
            question of that shape can be reduced, such as “does this program halt on every input?”. Stuart Kurtz and Janos Simon proved this for the generalised Collatz
            problem in “The undecidability of the generalized Collatz problem” (Theory and Applications of Models of Computation, Lecture Notes in Computer Science 4484,
            2007), building on Conway’s construction. For the quantifier hierarchy itself, see <ModuleLink href="/logic/incompleteness">Logic: Incompleteness</ModuleLink>.
          </p>
          <p>
            None of this says anything about 3n + 1 itself. Undecidability is a statement about all maps of this kind at once: no single algorithm answers the question for
            every one of them. A particular map can still be settled by a clever proof, and nobody has shown that the 3n + 1 map encodes a universal computation. What
            Conway’s theorem does show is that maps of exactly this shape can hide arbitrarily hard problems, which is one reason to expect no easy proof. Collatz-like
            questions turn up in the same way inside small Turing machines; see{' '}
            <Link href="/collatz-conjecture/collatz-and-the-busy-beaver" className={LINK}>
              Collatz and the Busy Beaver
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>A generalised Collatz map applies a different affine rule on each residue class mod d; 3n + 1 is the case d = 2.</li>
          <li>FRACTRAN programs are such maps: the exponents of n are registers and each fraction is a guarded instruction.</li>
          <li>PRIMEGAME, fourteen fractions started at 2, reaches exactly the powers 2ᵖ with p prime, in order.</li>
          <li>Conway (1972): these maps can compute anything, so whether an orbit reaches a power of 2 is undecidable.</li>
          <li>Kurtz and Simon (2007): whether every start reaches 1 is Π⁰₂-complete for these maps. This says nothing directly about 3n + 1 itself.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/collatz-conjecture/other-rules" className={LINK}>
            Other Rules
          </Link>{' '}
          for 5n + 1 and 3n − 1,{' '}
          <Link href="/collatz-conjecture/collatz-and-the-busy-beaver" className={LINK}>
            Collatz and the Busy Beaver
          </Link>{' '}
          for Collatz-like machines, <ModuleLink href="/logic">Logic</ModuleLink> for decidability and the arithmetical hierarchy, and{' '}
          <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> for what can be computed efficiently.
        </p>
      </SummaryCard>
    </CollatzConjecturePageLayout>
  );
}
