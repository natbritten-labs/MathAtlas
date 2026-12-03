'use client';

import Link from 'next/link';
import { RamseyTheoryPageLayout } from '@/components/RamseyTheory/RamseyTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { Erdos183 } from '@/components/RamseyTheory/MachineAge/Erdos183';
import { PaletteConstruction } from '@/components/RamseyTheory/MachineAge/PaletteConstruction';
import { TwoKindsOfMachineProof } from '@/components/RamseyTheory/MachineAge/TwoKindsOfMachineProof';
import { RamseyOpenProblems } from '@/components/RamseyTheory/MachineAge/RamseyOpenProblems';

export default function MachineAgePage() {
  return (
    <RamseyTheoryPageLayout slug="machine-age">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Three Years, Two Records
        </h2>
        <p className="text-foreground/80">
          After nearly a century of stalled bounds, Ramsey theory moved twice in three
          years: once by four mathematicians in 2023, once by a machine in 2026.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Hundred Dollar Question
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the slider and watch the k-th root grow. It never settles, but at a million
          colours it has only reached about seven.
        </p>
        <Erdos183 />
        <DeepDive title="The Hundred Dollar Question" accentColor="rose">
          <p>
            Ramsey theory spent most of a century barely moving. The upper bound
            on the diagonal Ramsey number, 4ᵏ, was written down by Erdős and
            Szekeres in <strong>1935</strong>. The lower bound, 2<sup>k/2</sup>, came from
            Erdős in <strong>1947</strong>. For the next seventy-six years the
            exponents on both sides stayed exactly where they were, and everything
            published moved only the polynomial factors in front.
          </p>
          <p>
            Then in <strong>2023</strong> four mathematicians broke the 4ᵏ
            barrier, and in <strong>2026</strong> a machine settled a question
            Erdős had put a hundred dollars on. This lesson is about what those
            two results actually say, and how much of the subject they leave
            standing. The short version of the second question is: almost all of
            it.
          </p>
          <p>
            Erdős kept a list of problems with cash attached, priced by how hard
            he thought they were. Problem 183 asked about the k-colour triangle
            Ramsey number: as you add colours, does its k-th root settle down to
            some constant? He offered <strong>$100</strong> for a proof that it
            does — a natural guess, because every lower bound anyone had ever
            constructed was exponential, and an exponential answer would make that
            root a constant.
          </p>
          <p>
            <strong>Try it:</strong> Drag the slider. The k-th root does grow
            without limit, but so slowly that at a million colours it has only
            reached about seven. That is why the finite answer looked right for
            so long, and why the honest headline is not a big number but a
            direction.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Being Stingy With Colour
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between the two strategies at the same number of rounds and compare the
          colours spent. The vertex counts match; only the palette differs.
        </p>
        <PaletteConstruction />
        <DeepDive title="Being Stingy With Colour" accentColor="rose">
          <p>
            Why had the lower bound been stuck at exponential? Because the obvious
            way to build a big triangle-free colouring is to take one you already
            have, replace every vertex with a copy of the whole thing, and spend a
            brand new palette on the edges running between blocks. That squares
            the size — but it also doubles the palette, so size and colour count
            grow together and the answer lands at cᵏ. The 2026 construction is
            recursive in the same spirit and far more careful about colour, reusing
            one palette across many blocks at once.
          </p>
          <p>
            <strong>Try it:</strong> Switch between the two strategies at the
            same number of rounds and compare the colours spent. The vertex
            counts are identical; only the palette differs, and that difference
            is the entire theorem.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Two Very Different Machine Proofs
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between the two panels and compare their last rows: what each kind of
          machine proof does not settle.
        </p>
        <TwoKindsOfMachineProof />
        <DeepDive title="Two Very Different Machine Proofs" accentColor="rose">
          <p>
            Ramsey theory has now been on the receiving end of computer proof
            twice, in ways that have almost nothing in common. In 2016 a SAT
            solver settled a colouring question about Pythagorean triples by
            eliminating every possibility, and emitted a certificate of two hundred
            terabytes that no person will ever read. In 2026 a model produced an
            argument, and a proof checker verified it. Both get called computer
            proofs. Only one of them is something a mathematician can understand.
          </p>
          <p>
            <strong>Try it:</strong> Compare the last row of each panel. Machine
            checking removes doubt about whether the steps follow. It says
            nothing about whether the theorem is the one worth proving, or
            whether the formal statement faithfully captures the informal claim —
            which is what a referee is for, and what had not happened yet when
            these results were announced.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          What Is Still Standing
        </h2>
        <p className="text-foreground/80 mb-4">
          Open each problem to see where it stands, and how much the new results left
          untouched.
        </p>
        <RamseyOpenProblems />
        <DeepDive title="What Is Still Standing" accentColor="rose">
          <p>
            Both results are real and both are narrow. The 2023 work moved a base
            from 4 to 3.993 and later to 3.8, which is a genuine theorem and still
            leaves an exponentially wide gap above Erdős&rsquo;s √2. The 2026 work
            fixed a growth rate for many colours while leaving every individual
            value exactly as unknown as it was.
          </p>
        </DeepDive>
        <DeepDive title="Ninety-Six Years In" accentColor="rose">
          <p>
            Frank Ramsey proved his theorem in 1930 and died later that year, aged
            twenty-six, having written it as a lemma on the way to something else.
            The subject that grew out of that lemma has since produced one of the
            most quotable facts in mathematics — complete disorder is impossible —
            and one of the most stubborn: we do not know how many people must come
            to a party before five of them are guaranteed to be mutual friends or
            mutual strangers, and the answer is one of only four numbers.
          </p>
          <p>
            What changed in the last three years is not that the problem became
            easy. It is that two of its bounds moved at all, after decades in which
            nothing did — once because four people found a better way to grow a
            book, and once because a machine was pointed at a question with a
            hundred dollars on it and answered no. The{' '}
            <Link
              href="/sphere-packing/machine-age"
              className="text-module hover:underline"
            >
              same thing happened to sphere packing
            </Link>{' '}
            in the same window, with the human and the machine working on opposite
            sides of the gap. Whether that is a coincidence or the beginning of
            something is not yet a mathematical question.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-orange-50 dark:from-rose-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>In 2023 the 4ᵏ upper bound on R(k,k) fell for the first time since 1935.</li>
          <li>In 2026 a machine answered Erdős&rsquo;s $100 Problem 183: the k-th root grows without limit.</li>
          <li>The new construction wins by reusing one palette across many blocks.</li>
          <li>Every individual Ramsey value that was unknown is still unknown.</li>
        </ul>
      </section>
    </RamseyTheoryPageLayout>
  );
}
