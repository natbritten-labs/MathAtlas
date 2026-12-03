import React from 'react';
import type { Metadata } from 'next';
import { LanglandsPageLayout } from '@/components/Langlands/LanglandsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RootsAndCoroots } from '@/components/Langlands/DualGroup/RootsAndCoroots';
import { SatakeParameters } from '@/components/Langlands/DualGroup/SatakeParameters';
import { FunctorialityMachine } from '@/components/Langlands/DualGroup/FunctorialityMachine';

export const metadata: Metadata = {
  title: 'The Dual Group and Functoriality | The Langlands Program | MathAtlas',
  description:
    'Swap the roots of a group with its coroots and a second group appears: its Langlands dual. Drag a conjugacy class around the dual torus, then feed the classes of a modular form through symmetric powers and tensor products to see what functoriality predicts.',
};

export default function TheDualGroupPage() {
  return (
    <LanglandsPageLayout slug="the-dual-group">
      <PageHeader title="The Dual Group and Functoriality" theme="violet">
        <p>
          So far everything has been about 2 × 2 matrices. Langlands’s letter was about every group at once. To each
          group G he attached a second group, its dual, by swapping two lists of arrows, and he conjectured that
          automorphic forms on G are governed by Galois representations into the dual. One further conjecture then
          contains all the others: any map between dual groups should carry automorphic forms from one group to
          another.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Roots and Coroots"
          theme="violet"
          description={
            <p>
              Press Dualise and watch the short arrows of B₂ become the long ones, then try G₂ and A₂. Tap any arrow
              to reflect the picture in its mirror, and drag the violet point to see its orbit.
            </p>
          }
        />
        <RootsAndCoroots />
        <DeepDive title="Root Data and the Langlands Dual Group" accentColor="violet">
          <p>
            A connected reductive group over an algebraically closed field, such as GL<sub>n</sub>, Sp<sub>2n</sub> or
            E₈, is determined by a small piece of combinatorics called its <em>root datum</em>: a lattice of
            characters containing a finite set of roots, and the dual lattice of cocharacters containing the coroots
            α<sup>∨</sup>, with ⟨α, α<sup>∨</sup>⟩ = 2. In a picture where the pairing is the dot product, α
            <sup>∨</sup> = 2α/(α, α). The classification is due to Chevalley, and in the generality of root data to
            Demazure and Grothendieck.
          </p>
          <p>
            The definition is symmetric: exchange the two lattices, and the roots with the coroots, and the result is
            again a root datum. The complex group it defines is written Ĝ and called the <em>Langlands dual group</em>.
            Langlands introduced it in his 1967 letter to Weil and in the 1970 paper “Problems in the theory of
            automorphic forms”. The Cartan matrix of Ĝ is the transpose of that of G, so the arrow in the Dynkin
            diagram turns round.
          </p>
          <p>
            For most types the dual has the same type, and only the lattice changes: SL<sub>n</sub> and PGL<sub>n</sub>{' '}
            are dual, and GL<sub>n</sub> is its own dual. But types B and C are exchanged, so the dual of the
            symplectic group Sp<sub>2n</sub> is the odd orthogonal group SO<sub>2n+1</sub>. This is the first hint
            that the correspondence is not a simple restatement: automorphic forms on symplectic groups are governed
            by orthogonal groups. In rank 2 the two root systems B₂ and C₂ happen to be the same picture turned by
            45°, although the groups SO₅ and Sp₄ are different; from rank 3 on the pictures differ too.
          </p>
          <p>
            Physicists met the same duality independently. Goddard, Nuyts and Olive found it in 1977 as the rule that
            exchanges electric and magnetic charges in a gauge theory. See also the lesson on root systems and Dynkin
            diagrams in the Lie Groups module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Conjugacy Class in the Dual Group"
          theme="violet"
          description={
            <p>
              Drag the point around the square and watch its mirror images move with it while the eigenvalues on the
              right stay the same set. Then place the class of 11a at a prime, and switch off the unit circle.
            </p>
          }
        />
        <SatakeParameters />
        <DeepDive title="The Satake Isomorphism and Langlands Parameters" accentColor="violet">
          <p>
            Why the dual? Because of what an automorphic representation looks like at a single prime. Satake showed
            in 1963 that the unramified representations of the p-adic group G(Q<sub>p</sub>) correspond to semisimple
            conjugacy classes in the dual group Ĝ(C). A semisimple class meets the diagonal torus of Ĝ in one orbit of
            the Weyl group, which is what the square in the demo shows. For G = GL₂ this is the class with
            eigenvalues e<sup>iθ</sup> and e<sup>−iθ</sup> from the Sato–Tate lesson.
          </p>
          <p>
            The Satake isomorphism says more: it identifies the algebra of Hecke operators at p for G with the
            representation ring of Ĝ. Hecke operators <em>are</em> characters of the dual group. A Hecke eigenform
            therefore gives, at each unramified prime, a conjugacy class A<sub>p</sub> in Ĝ(C), and each
            representation r of Ĝ gives an L-function, the product over p of 1/det(1 − r(A<sub>p</sub>) p
            <sup>−s</sup>). The factor written out under the demo is one term of that product, for r the standard
            representation.
          </p>
          <p>
            On the other side, a Galois representation into Ĝ gives at each unramified prime the conjugacy class of
            Frobenius. Langlands’s reciprocity conjecture says these two families of classes coincide: every
            automorphic representation of G should come with a <em>Langlands parameter</em>, a representation into
            the dual group of the Galois group, or more precisely of a larger group whose existence is itself
            conjectural. For GL₂ and elliptic curves this is the modularity theorem. In general it is open.
          </p>
          <p>
            The demo is a simplification in two ways. It shows only groups of rank 2 that are split, where the dual
            group is all that is needed; in general one uses the L-group, which also records a Galois action. And it
            normalises classes to be unitary, so the centre of symmetry of the L-function is s = 1/2, not s = 1 as
            in the lesson on L-functions.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Functoriality Machine"
          theme="violet"
          description={
            <p>
              Choose a map and press Play to send the class of a form through it, one prime at a time, and compare
              the two traces. Below, slide k upwards and watch the annulus close on the unit circle.
            </p>
          }
        />
        <FunctorialityMachine />
        <DeepDive title="The Functoriality Conjecture" accentColor="violet">
          <p>
            Take reductive groups H and G, with G quasi-split, and a homomorphism between their L-groups, from{' '}
            <sup>L</sup>H to <sup>L</sup>G. The <em>functoriality conjecture</em> says that every automorphic
            representation of H has a transfer to G: an automorphic representation whose Satake parameters are the
            images of the original ones at almost all primes. The machine in the demo computes those images. That the
            output is again automorphic is the content of the conjecture, and nothing in the demo proves it.
          </p>
          <p>
            Special cases contain much of the subject. With H trivial it is the Artin conjecture. With a field
            extension it is base change, proved by Langlands for GL₂ in 1980 and by Arthur and Clozel for GL
            <sub>n</sub> in 1989, in both cases for cyclic extensions of prime degree. The symmetric powers are the maps Sym
            <sup>k</sup> from GL₂ to GL<sub>k+1</sub>: Gelbart and Jacquet (1978) for k = 2, Kim and Shahidi (2002)
            for k = 3, Kim (2003) for k = 4, and Newton and Thorne (2021) for every k when the form is a holomorphic
            modular form without complex multiplication. The tensor product from GL₂ × GL₂ to GL₄ is due to
            Ramakrishnan (2000). Arthur’s endoscopic classification (2013) describes automorphic representations of
            symplectic and orthogonal groups in terms of GL<sub>N</sub>, through the standard representation of the
            dual group; it was published resting on results still to be written up, and the last of them, the twisted
            weighted fundamental lemma, is not yet proved.
          </p>
          <p>
            The squeeze was Langlands’s own motivating example. A cusp form on GL<sub>n</sub> has eigenvalues bounded
            by p<sup>1/2 − 1/(n² + 1)</sup> (Luo, Rudnick and Sarnak), a bound that is weak for each n but applies to
            every n. Applied to all the symmetric powers at once it would give the Ramanujan conjecture. For
            holomorphic forms Deligne proved that conjecture by other means. For Maass forms it is open, and so is
            Selberg’s eigenvalue conjecture, its counterpart at the infinite prime, which says that the Laplace
            eigenvalue satisfies λ₁ ≥ 1/4: Selberg proved 3/16, and Kim and Sarnak 975/4096. The best bound at finite
            primes is their exponent 7/64.
          </p>
          <p>
            The main tool so far has been the Arthur–Selberg trace formula, which compares the two groups. See also
            The Frontier for the fundamental lemma that this comparison needed.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>
            A reductive group is recorded by roots and coroots in two lattices; swapping them gives the dual group Ĝ.
          </li>
          <li>
            SL<sub>n</sub> and PGL<sub>n</sub> are dual, GL<sub>n</sub> is its own dual, and Sp<sub>2n</sub> is dual to
            SO<sub>2n+1</sub>.
          </li>
          <li>
            At each unramified prime an automorphic form on G gives a conjugacy class in Ĝ, and its L-functions are
            built from those classes.
          </li>
          <li>
            Functoriality, mostly conjectural, says maps between dual groups transfer automorphic forms; all symmetric
            powers would give the Ramanujan conjecture.
          </li>
        </ul>
      </SummaryCard>
    </LanglandsPageLayout>
  );
}
