import React from 'react';
import type { Metadata } from 'next';
import { LoopQuantumGravityPageLayout } from '@/components/LoopQuantumGravity/LoopQuantumGravityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formalism } from '@/components/LoopQuantumGravity/shared/Formalism';
import { QuantumTetrahedron } from '@/components/LoopQuantumGravity/AtomsOfSpace/QuantumTetrahedron';
import { ClosureIsGauss } from '@/components/LoopQuantumGravity/AtomsOfSpace/ClosureIsGauss';
import { GrainsOfSpace } from '@/components/LoopQuantumGravity/AtomsOfSpace/GrainsOfSpace';
import { MathText } from '@/components/shared/MathText';

export const metadata: Metadata = {
  title: 'Atoms of Space | Loop Quantum Gravity | MathAtlas',
  description:
    'Minkowski\u2019s theorem turns a gauge-invariant spin network node into a polyhedron: nodes are grains of volume, links are the faces they share, and the intertwiner is the quantised shape.',
};

export default function AtomsOfSpacePage() {
  return (
    <LoopQuantumGravityPageLayout slug="atoms-of-space">
      <PageHeader title="Atoms of Space" theme="emerald">
        <p>
          Read a spin network from the other side and each node becomes a grain of space, each
          link a face that two grains share, and each spin the size of that face.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Quantum Tetrahedron"
          theme="emerald"
          description={
            <p>
              Four spins fix four face areas. Step through the recoupling labels to walk an
              orthonormal basis of the node&rsquo;s states, or drag the angle to slide along the
              classical shape space, and watch the closure defect stay at zero.
            </p>
          }
        />
        <QuantumTetrahedron />
        <DeepDive title="The Shape Space of a Grain" accentColor="emerald">
          <p>
            Everything so far has treated a spin network as a graph: nodes, links, labels,
            combinatorics. That reading is complete and correct, and it is also almost
            impossible to think with. This lesson gives you the other one. Read the same state
            from the other side and each node becomes a grain of space, each link becomes a face
            that two grains share, and the spin on that link is how big the shared face is.
          </p>
          <p>
            Count the freedom in a tetrahedron with four fixed face areas. Four vectors in three
            dimensions is twelve numbers; fixing the four lengths removes four; imposing closure
            removes three; quotienting by the rotations that carry one closing configuration to
            another removes three more. Two are left. The shape space of a quantum tetrahedron
            is two-dimensional, which means it is a phase space, which means it can be
            quantised in the ordinary way and will produce a finite-dimensional Hilbert space.
          </p>
          <p>
            Barbieri did exactly that in 1998, and the answer was the intertwiner space we
            already had. The correspondence is tighter than a rough analogy: the two coordinates
            on the classical shape space match the two labels on the quantum side. One of them
            is the length of the sum of the first two area vectors, geometrically the area of an
            internal face slicing the tetrahedron between the (1,2) pair and the (3,4) pair.
            That is precisely the recoupling label k of the four-valent intertwiner, and its
            allowed range is the same triangle-inequality range in both descriptions. The other
            coordinate is a dihedral angle, and it is canonically conjugate to k. The classical
            shape space and the quantum basis are not similar. They are the same space, counted
            twice.
          </p>
          <p>
            Volume follows from the shape. Once the area vectors close, the tetrahedron they
            determine has a definite volume, and the formula for it in terms of those vectors is
            exact and short. This is the semiclassical face of the volume operator from the
            previous lesson: the operator&rsquo;s large-spin eigenvalues track the volume of the
            polyhedron whose faces carry the corresponding areas, even though the operator
            itself is a matrix on the intertwiner space rather than a formula in the areas.
          </p>
          <Formalism>
            <MathText>{`Minkowski, 1897:
  given unit normals n_i and areas a_i with  Σᵢ aᵢ nᵢ = 0,
  there is a unique convex polyhedron with those outward area vectors.

The closure condition is the Gauss constraint:
  Σᵢ Aᵢ = 0        ⟺        Ĝ |node⟩ = 0

Face areas from the spins:      |Aᵢ| = √(jᵢ(jᵢ+1))
Shape space of the tetrahedron: dim = 4·3 − 4 − 3 − 3 = 2
  coordinate 1:  k = |A₁ + A₂|      the internal face's area
  coordinate 2:  φ, the dihedral angle conjugate to k
  allowed k:  max(|j₁−j₂|, |j₃−j₄|) ≤ k ≤ min(j₁+j₂, j₃+j₄)
              ← the same range as the four-valent recoupling basis

Volume, exactly, from the area vectors:
  if A₁ = ½ e₂ × e₃ and cyclic, then e₁ = 4(A₂ × A₃)/D with D = 6V,
  and contracting gives  D² = 8 A₁ · (A₂ × A₃), so

        V = √(8 |A₁ · (A₂ × A₃)|) / 6`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Closure Is the Gauss Constraint"
          theme="emerald"
          description={
            <p>
              Turn the four area vectors freely and watch the residual; close them and a
              tetrahedron appears, uniquely. Then rotate all four together and notice that
              nothing measurable moves.
            </p>
          }
        />
        <ClosureIsGauss />
        <DeepDive title="What the Picture Is, and What It Is Not" accentColor="emerald">
          <p>
            The bridge between the two readings is a theorem from 1897, proved by Minkowski for
            reasons that had nothing to do with physics. Give him a collection of vectors whose
            lengths are the areas you want your faces to have, and whose sum is zero, and he
            hands back exactly one convex polyhedron with those outward face-area vectors. Not
            one of many. Exactly one.
          </p>
          <p>
            Now look at the condition he needs. The vectors have to sum to zero. That is the
            Gauss constraint, the demand that the node be invariant under rotations of the
            internal frame, which we imposed two lessons ago for reasons of pure representation
            theory. A gauge-invariant node and a grain of space turn out to be the same object
            satisfying the same equation, and nobody arranged that. It is the single most
            persuasive coincidence in the subject.
          </p>
          <p>
            It is worth being careful here, because this is the point where the subject is most
            often oversold. The polyhedra are not little solids sitting inside a container.
            There is no container; that was the whole argument of the second lesson. They are
            not small in the sense of being tiny objects placed at tiny coordinates, because
            they have no coordinates. And a spin network state is not a picture of a crystal.
          </p>
          <p>
            What is actually true is narrower and still remarkable. The intertwiner at a node
            has the same phase space as the shape of a polyhedron with those face areas, so
            everything the node can be is something a polyhedron can be. The adjacency of the
            graph says which grains touch. And when a graph is large and its spins are large,
            this is how you reconstruct a semiclassical geometry from the state: you build the
            grain at each node and glue them along shared faces. The picture earns its keep as a
            reconstruction procedure, not as a claim about what space looks like under a strong
            enough microscope.
          </p>
          <p>
            One consequence is pleasant. Volume lives at the nodes and area lives at the links,
            and in the polyhedral reading that is not two separate facts but one: a grain has a
            volume, and the faces where grains meet have areas. A three-valent node has three
            faces, which cannot close into a solid, which is exactly why the volume operator
            annihilates it.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Grains, and the Twist Between Them"
          theme="emerald"
          description={
            <p>
              Slide between the two drawings of the same network, and change a link&rsquo;s spin
              to grow the face it stands for. Then turn on the twist display: neighbours agree
              about a shared face&rsquo;s area and disagree about its shape.
            </p>
          }
        />
        <GrainsOfSpace />
        <DeepDive title="Twisted Geometries" accentColor="emerald">
          <p>
            Here is the problem the last demo is showing you. Each node reconstructs its own
            grain from its own four spins and its own intertwiner. Two neighbouring nodes share
            a link, so they agree about the area of the face between them, because that area is
            the link&rsquo;s spin and there is only one link. They do not in general agree about
            anything else. The face has one shape as computed by the grain on the left and a
            different shape as computed by the grain on the right, and there is no rule in the
            kinematical theory forcing the two to match.
          </p>
          <p>
            A geometry built from flat pieces glued cleanly edge to edge is a Regge geometry,
            and Regge geometries are the natural discrete stand-in for a smooth spacetime. What
            a generic spin network describes is not one of those. Freidel and Speziale named it
            in 2010: a twisted geometry, in which the gluing matches areas but not shapes. Regge
            geometries sit inside the space of twisted geometries as a measure-zero subset.
          </p>
          <p>
            Whether this is a defect or a discovery is genuinely open. One reading is that the
            extra freedom is physical, and that quantum geometry is simply more general than the
            piecewise-flat picture we imported from classical discretisations. Another is that
            the semiclassical limit has to suppress the twisting somehow, and that until someone
            shows how, the reconstruction of smooth space from these states is incomplete. This
            is not a footnote. It is one of the specific technical reasons the semiclassical
            limit remains the programme&rsquo;s hardest open problem, and we will return to it
            in the final lesson.
          </p>
          <Formalism>
            <MathText>{`Dual reading of a spin network:

  node   ↔  a grain of space (a convex polyhedron)
  link   ↔  the face two adjacent grains share
  spin j ↔  the area of that face, √(j(j+1)) in units of 8πγℓ_P²
  intertwiner ↔ the quantised shape of the grain

  valence 3  ⇒  three faces  ⇒  no solid  ⇒  zero volume
  valence 4  ⇒  a tetrahedron, shape space dim 2
  valence n  ⇒  an n-faced polyhedron, shape space dim 2n − 6

Twisted geometry (Freidel-Speziale 2010):

  shared face area   agreed by both neighbours   (it is the link's spin)
  shared face shape  reconstructed independently on each side
  ⇒ generic states are NOT Regge geometries; the gluing is
    area-matched but shape-mismatched, and Regge geometries are a
    measure-zero subset of the twisted ones.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Minkowski&rsquo;s theorem turns face-area vectors that sum to zero into exactly one convex polyhedron.</li>
          <li>That closure condition is the Gauss constraint, so a gauge-invariant node is a grain of space.</li>
          <li>Nodes carry volume; links carry the area of the face two grains share.</li>
          <li>Neighbouring grains agree on a shared face&rsquo;s area but not its shape: a twisted geometry.</li>
        </ul>
      </SummaryCard>
    </LoopQuantumGravityPageLayout>
  );
}
