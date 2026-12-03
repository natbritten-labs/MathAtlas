import React from 'react';
import type { Metadata } from 'next';
import { HomotopyTypeTheoryPageLayout } from '@/components/HomotopyTypeTheory/HomotopyTypeTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FormalSyntax } from '@/components/HomotopyTypeTheory/shared/FormalSyntax';
import { PathPlayground } from '@/components/HomotopyTypeTheory/EqualityIsASpace/PathPlayground';
import { FourLenses } from '@/components/HomotopyTypeTheory/EqualityIsASpace/FourLenses';
import { HomotopyMembrane } from '@/components/HomotopyTypeTheory/EqualityIsASpace/HomotopyMembrane';
import { MathText } from '@/components/shared/MathText';

export const metadata: Metadata = {
  title: 'Equality Is a Space | Homotopy Type Theory | MathAtlas',
  description:
    'The vision of homotopy type theory: elements are points, proofs of equality are paths, proofs between proofs are membranes — and the tower of higher paths never ends.',
};

export default function EqualityIsASpacePage() {
  return (
    <HomotopyTypeTheoryPageLayout slug="equality-is-a-space">
      <PageHeader title="Equality Is a Space" theme="violet">
        <p>
          Read every type as a <em>space</em> and every element as a <em>point</em>. Then a proof
          that a = b is a <strong>path</strong> from a to b &mdash; and two different routes around
          a hole are two genuinely different proofs.
        </p>
      </PageHeader>

      {/* Demo 1: PathPlayground */}
      <section className="space-y-4">
        <SectionHeader
          title="The Path Playground"
          theme="violet"
          description={
            <p>
              Click chips to concatenate, reverse, or reset paths, and a bead walks the proof you
              built. Then punch a hole and watch p and q become different proofs.
            </p>
          }
        />
        <PathPlayground />
        <DeepDive title="Proofs as Paths" accentColor="violet">
          <p>
            In most of mathematics a proof, once found, is discarded: what survives is the bare
            fact that the statement is true. Homotopy type theory is <strong>proof
            relevant</strong> — the proof is an object in its own right, an inhabitant of the
            type a =<sub>A</sub> b, and different inhabitants can carry different information.
            Every point has the trivial proof of its own equality, the constant path refl. But
            nothing forces refl to be alone: the identity type may have many points, just as the
            playground&rsquo;s space had many routes from a to b once the hole appeared. Because
            proofs are objects, they too can be compared, and a proof that two proofs agree is
            again a path — one dimension up. The identity type is not a yes/no verdict; it is a
            whole space, and its shape records the shape of A.
          </p>
          <FormalSyntax>
            <MathText>{`p : a =_A b          a proof that a equals b — a path from a to b
refl_a : a =_A a     the trivial proof — the constant path at a
q : a =_A b          another proof of the same equality, possibly
                     genuinely different from p

α : p =_(a =_A b) q  a proof that the proofs agree — a 2-path,
                     a membrane sweeping p onto q`}</MathText>
          </FormalSyntax>
        </DeepDive>
      </section>

      {/* Demo 2: FourLenses */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Four Lenses on One Expression"
          theme="violet"
          description={
            <p>
              Pick an expression and a lens, and read the same symbols as logic, sets, spaces, and
              types.
            </p>
          }
        />
        <FourLenses />
        <DeepDive title="The Rosetta Stone" accentColor="violet">
          <p>
            The dictionary deserves to be spelled out, because it is the working method of the
            whole subject: every construction on types is simultaneously a move in logic and a
            construction on spaces. A <strong>proposition</strong> is a space and a{' '}
            <strong>proof</strong> is a point of it — to prove is to inhabit. A{' '}
            <strong>predicate</strong> B(x) hangs a space over each point of A, a{' '}
            <strong>fibration</strong>. The pair type is <em>and</em> and the product space; the
            sum type is <em>or</em> and the disjoint union. The dependent pair Σ is <em>there
            exists</em> — a witness with evidence — and geometrically the <strong>total
            space</strong>, all the fibers glued over the base. The dependent function Π is{' '}
            <em>for all</em>, and geometrically the space of <strong>sections</strong>: a
            continuous choice of one point in every fiber. And the last row is the deepest: the{' '}
            <strong>identity type</strong> is equality on one reading and the{' '}
            <strong>path space</strong> on the other. A single argument, written once, proves a
            theorem in every column at the same time.
          </p>
          <FormalSyntax>
            {`Types                 Logic                  Spaces
─────                 ─────                  ──────
A                     proposition            space
a : A                 proof                  point
B(x)                  predicate              fibration over A
A × B                 A and B                product space
A + B                 A or B                 disjoint union
Σ (x:A) B(x)          there exists x with B  total space of B
Π (x:A) B(x)          for all x, B           space of sections of B
a =_A b               equality               path space from a to b`}
          </FormalSyntax>
        </DeepDive>
      </section>

      {/* Demo 3: HomotopyMembrane */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Homotopy Membrane"
          theme="violet"
          description={
            <p>
              Scrub a membrane between two proofs. Preset A reels p &middot; p&#8315;&sup1; in to
              the constant path; preset B snags on a hole, so no membrane exists.
            </p>
          }
        />
        <HomotopyMembrane />
        <DeepDive title="Up to Homotopy" accentColor="violet">
          <p>
            Paths have an algebra: reverse p to get p⁻¹, concatenate p and q when the endpoints
            meet. But test the algebra literally and it fails. Walk out along p and back along
            p⁻¹: that is not <em>literally</em> staying put — the round trip visits b, the
            constant path never leaves a. What is true is subtler and better: the round trip is{' '}
            <strong>connected to staying put by a membrane</strong>, the lasso reeling in that
            the demo below animates. Every groupoid law — inverses cancel, refl is a unit,
            concatenation is associative — holds in exactly this sense: not by definition but{' '}
            <em>up to a higher path</em>, a 2-path that must itself be constructed and is itself
            an object with its own equalities. Working &ldquo;up to homotopy&rdquo; at every
            level is the discipline of the subject. And the tower is not inert bookkeeping — it
            has theorems of its own: by an argument of Eckmann and Hilton, two-dimensional loops
            can slide around one another, so at dimension two and above, composition of loops is
            always commutative.
          </p>
          <FormalSyntax>
            <MathText>{`p · p⁻¹ = refl_a     p · refl_b = p     (p · q) · r = p · (q · r)
  — each "=" is witnessed by a 2-path, not true by definition

Ω(A, a)  :≡  (a =_A a)              loops at a
Ω²(A, a) :≡  (refl_a = refl_a)      two-dimensional loops

Eckmann–Hilton:  α · β = β · α      for α, β : Ω²(A, a)`}</MathText>
          </FormalSyntax>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>A type is a space; a proof of a = b is a path from a to b.</li>
          <li>One equality can have genuinely different proofs.</li>
          <li>Paths between paths are 2-paths, and the tower never ends.</li>
          <li>Path algebra holds up to homotopy, not on the nose.</li>
        </ul>
      </SummaryCard>
    </HomotopyTypeTheoryPageLayout>
  );
}
