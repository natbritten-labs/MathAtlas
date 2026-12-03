'use client';

import { RepresentationTheoryPageLayout } from '@/components/RepresentationTheory/RepresentationTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SchurLemmaDemo } from '@/components/RepresentationTheory/SchurLemma/SchurLemmaDemo';
import { IntertwinersDemo } from '@/components/RepresentationTheory/SchurLemma/IntertwinersDemo';
import { EndomorphismSpaceDemo } from '@/components/RepresentationTheory/SchurLemma/EndomorphismSpaceDemo';

export default function SchurLemmaPage() {
  return (
    <RepresentationTheoryPageLayout slug="schur-lemma">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Schur&apos;s Lemma
        </h2>
        <p className="text-foreground/80">
          Between irreducible representations, maps that respect the group are either zero or a
          multiple of the identity. That one fact, Schur&apos;s Lemma, drives most of the subject.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Three Cases
        </h2>
        <p className="text-foreground/80 mb-4">
          Click each case &mdash; different irreps, the same irrep, isomorphic irreps &mdash; and
          see which maps survive. The space of intertwiners is always 0- or 1-dimensional.
        </p>
        <SchurLemmaDemo />
        <DeepDive title="Schur&apos;s Lemma" accentColor="rose">
          <p>
            <strong>Schur&apos;s Lemma</strong> is the cornerstone of representation theory. It
            states two facts: (1) any G-equivariant map between non-isomorphic irreducible
            representations must be zero, and (2) any G-equivariant endomorphism of an irreducible
            representation (over an algebraically closed field) is a scalar multiple of the identity.
          </p>
          <p>
            These constraints are astonishingly powerful -- they force the orthogonality of
            characters, the uniqueness of decompositions, and much more.
          </p>
          <p>
            Explore the three fundamental cases of Schur&apos;s Lemma: maps between different
            irreducibles (must be zero), self-maps of an irreducible (must be scalar), and maps
            between isomorphic copies (nonzero maps must be isomorphisms).
          </p>
          <p>
            <strong>Key insight:</strong> Schur&apos;s Lemma says that the &quot;space of
            intertwiners&quot; between irreducibles is either 0-dimensional or 1-dimensional.
            There is no middle ground.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Intertwining Condition
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Start, then Next Step, to follow a vector around the diagram both ways: act then
          map, or map then act. Both paths land on the same vector.
        </p>
        <IntertwinersDemo />
        <DeepDive title="The Intertwining Condition" accentColor="rose">
          <p>
            A linear map phi between representation spaces is an <strong>intertwiner</strong>
            (or G-equivariant map) if the commutative diagram φ(ρ(g)v) = ρ&apos;(g)φ(v)
            holds for all g in G. Step through the diagram to see both paths.
          </p>
          <p>
            <strong>Key insight:</strong> The intertwining condition says &quot;applying the group
            action commutes with the map phi.&quot; It does not matter whether you act first then
            map, or map first then act -- the result is the same.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hom Spaces Between Irreducibles
        </h2>
        <p className="text-foreground/80 mb-4">
          Hover over a cell to see the dimension of Hom<sub>G</sub> between two irreducibles of S<sub>3</sub>. The whole
          grid is the identity matrix.
        </p>
        <EndomorphismSpaceDemo />
        <DeepDive title="Hom Spaces Between Irreducibles" accentColor="rose">
          <p>
            The space of all intertwiners between two irreducible representations forms a vector
            space Hom<sub>G</sub>(V, W). By Schur&apos;s Lemma, its dimension is exactly 1 when V and W
            are isomorphic and 0 otherwise.
          </p>
          <p>
            <strong>Key insight:</strong> This identity matrix pattern is what makes the
            inner product on characters work: orthogonality of characters is a direct consequence
            of dim Hom<sub>G</sub>(V<sub>i</sub>, V<sub>j</sub>) = δ<sub>ij</sub>.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Schur&apos;s Lemma (Part 1)</strong> -- intertwiners between non-isomorphic irreducibles are zero</li>
          <li><strong>Schur&apos;s Lemma (Part 2)</strong> -- endomorphisms of irreducibles over C are scalars</li>
          <li><strong>Intertwiner</strong> -- a linear map that commutes with the group action</li>
          <li><strong>Consequence</strong> -- orthogonality of characters follows from Schur&apos;s Lemma</li>
        </ul>
      </section>
    </RepresentationTheoryPageLayout>
  );
}
