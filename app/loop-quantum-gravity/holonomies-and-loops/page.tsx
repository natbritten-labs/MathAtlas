import React from 'react';
import type { Metadata } from 'next';
import { LoopQuantumGravityPageLayout } from '@/components/LoopQuantumGravity/LoopQuantumGravityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formalism } from '@/components/LoopQuantumGravity/shared/Formalism';
import { ParallelTransportSphere } from '@/components/LoopQuantumGravity/HolonomiesAndLoops/ParallelTransportSphere';
import { SmearingTheConnection } from '@/components/LoopQuantumGravity/HolonomiesAndLoops/SmearingTheConnection';
import { WilsonLoopBuilder } from '@/components/LoopQuantumGravity/HolonomiesAndLoops/WilsonLoopBuilder';
import { MathText } from '@/components/shared/MathText';

export const metadata: Metadata = {
  title: 'Holonomies and Loops | Loop Quantum Gravity | MathAtlas',
  description:
    'Why loop quantum gravity refuses to quantise the connection at a point, and what it uses instead: holonomies smeared along curves, fluxes smeared across surfaces, and the gauge-invariant trace that survives.',
};

export default function HolonomiesAndLoopsPage() {
  return (
    <LoopQuantumGravityPageLayout slug="holonomies-and-loops">
      <PageHeader title="Holonomies and Loops" theme="emerald">
        <p>
          A quantum field at a single point is not an operator, and smearing it over a region
          needs a metric. Integrate the connection along a curve instead and no metric is
          needed: that is the holonomy.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Carry a Vector Around a Loop"
          theme="emerald"
          description={
            <p>
              Carry a vector around a closed loop: on the flat plane it comes back exactly as it
              left, on the sphere it comes back rotated. Change the loop and watch the rotation
              angle and the enclosed area agree.
            </p>
          }
        />
        <ParallelTransportSphere />
        <DeepDive title="Curvature Is the Density of Holonomy" accentColor="emerald">
          <p>
            The previous lesson ended with a new set of variables. Ashtekar&rsquo;s 1986
            reformulation replaced the metric of space with an SU(2) connection A and its conjugate
            densitised triad E, and general relativity came out looking like a gauge theory. That
            is real progress, because we know how to quantise gauge theories. The obvious next move
            is to promote A and E to operators and impose the canonical commutation relations.
          </p>
          <p>
            This lesson works through why that trade is a good one, what is lost (nothing, as long
            as you keep every loop) and what is gained (a well-defined algebra, and a uniqueness
            theorem about its representation that is one of the programme&rsquo;s genuine
            successes). It ends with the reason the original loop states had to be abandoned, which
            is what the next lesson repairs.
          </p>
          <p>
            The equality in the demo is Girard&rsquo;s theorem, first proved for spherical
            triangles in the seventeenth century and later recognised as the two-dimensional case
            of Gauss-Bonnet. On the unit sphere the angle a vector picks up going round a closed
            loop equals the area the loop encloses. On a sphere of radius R it equals the area
            divided by R squared, which is the Gaussian curvature times the area. That is the
            statement in its useful form: the holonomy of a small loop is the curvature
            multiplied by how much area the loop caught.
          </p>
          <p>
            Shrink the loop and both numbers vanish, but their ratio does not. What survives the
            limit is the curvature, so a holonomy is not a coarse summary of the connection with
            the fine detail thrown away. It is the integrated form of the curvature, and running
            the limit backwards recovers the curvature tensor component by component: pick a
            small square loop in the plane spanned by two directions and the leading term of its
            holonomy is the component of F in that plane. Keep the holonomies of all loops and
            you have kept everything.
          </p>
          <p>
            There is a second reason to prefer the group element to the tensor, and it matters
            more than the first. The curvature F is an unbounded field: it can be arbitrarily
            large, and in a quantum theory an unbounded operator-valued distribution is exactly
            where the divergences live. A holonomy is an element of SU(2), which is compact. Its
            matrix entries can never exceed one in absolute value, no matter what the connection
            does along the way. The change of variables trades an unbounded object for a bounded
            one without losing any information, which is not a trade you often get.
          </p>
          <Formalism>
            <MathText>{`The holonomy of the connection A along an edge e, path-ordered because the
group is non-abelian and the order of the little rotations matters:

  h_e[A] = P exp( ∫_e A )  ∈ SU(2),      A = A_a^i τ_i dx^a

Small loop of coordinate area ΔS in the (a,b) plane, based at a point x:

  h_□ = 1 + ΔS F_ab^i τ_i + O(ΔS²)       F_ab = ∂_a A_b − ∂_b A_a + [A_a, A_b]

so every component of the curvature can be read off the loops through x,
and nothing is lost by keeping only holonomies.

On the unit sphere the same statement is exact and elementary:

  rotation angle of h round a closed loop = enclosed area       (Girard)
  angle / area → Gaussian curvature K as the loop shrinks

Bounded, once and for all:

  h ∈ SU(2) compact  ⟹  |h_AB| ≤ 1 for every matrix element,
  whereas F is an unbounded operator-valued distribution.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Smearing in One Dimension Instead of Three"
          theme="emerald"
          description={
            <p>
              Shrink the region and compare three ways of making sense of a field in it; two
              fail, for two different reasons. Then shrink a loop and check that its holonomy
              reduces to the curvature.
            </p>
          }
        />
        <SmearingTheConnection />
        <DeepDive title="The Holonomy-Flux Algebra, and a Rigidity Theorem" accentColor="emerald">
          <p>
            The obvious next move does not work, and the reason is not a technical inconvenience.
            A quantum field is a distribution, not a function. The object A(x) at a sharp point is
            not an operator on any Hilbert space; only smeared objects are. In ordinary field
            theory you smear against a test function over a three-dimensional region, which
            requires a volume element, which requires a metric. In a theory whose whole point is
            that the metric is the unknown, there is no metric available to do the smearing with.
          </p>
          <p>
            Loop quantum gravity&rsquo;s answer is a change of variables that solves both problems
            at once. Integrate the connection along a one-dimensional curve instead. A connection
            is a one-form, so a curve is exactly the right dimension to integrate it over, and no
            metric appears anywhere. The result is the holonomy: the group element telling you what
            happens to a vector carried along that curve. Its conjugate partner, the flux, is
            integrated over a two-dimensional surface, again with no metric. One plus two is three,
            and between them the pair covers a slice of space without ever assuming a background.
          </p>
          <p>
            The dimension counting is the whole argument. The connection A is a one-form, so its
            natural integration domain is a curve. The densitised triad E is a vector density of
            weight one, which is the same thing as a two-form with an internal index, so its
            natural integration domain is a surface. Neither integral needs a metric, because in
            both cases the object being integrated already carries exactly the right density
            weight. Curves are one-dimensional, surfaces are two-dimensional, and a spatial slice
            is three-dimensional, so the pair between them reaches everywhere.
          </p>
          <p>
            Their Poisson bracket closes. A flux through a surface and a holonomy along a curve
            commute unless the curve pierces the surface, and when it does the bracket inserts an
            SU(2) generator at the puncture. That algebra, called the holonomy-flux algebra, is
            the background-independent replacement for the canonical commutation relations. It is
            well defined where the naive relations are not, and every subsequent construction in
            this module is built on a representation of it.
          </p>
          <p>
            Then comes the result that makes this more than a convenient choice. Lewandowski,
            Okolow, Sahlmann and Thiemann proved in 2006, with Fleischhack arriving independently
            by a different route, that the representation of the holonomy-flux algebra carrying a
            state invariant under spatial diffeomorphisms is essentially unique. Up to unitary
            equivalence there is one, the Ashtekar-Lewandowski representation, and it is the one
            the theory uses. This is genuine rigidity and it is rare. In ordinary quantum field
            theory the choice of vacuum is notoriously not unique once the background stops being
            flat, and much of the ambiguity of quantum field theory in curved spacetime comes
            from exactly that. Here the demand for diffeomorphism invariance removes the freedom.
          </p>
          <p>
            Two honest qualifications. First, the theorem is only as strong as its hypotheses: it
            assumes this particular algebra, generated by this particular pair of smeared
            objects, and a critic who thinks the choice of algebra is the thing that should have
            been derived is not answered by a uniqueness proof about it. Second, the resulting
            representation is not weakly continuous in the holonomy. Shrink an edge to nothing
            and the holonomy operators do not converge to the identity operator, which means
            there is no operator corresponding to the connection A itself, and the Stone-von
            Neumann theorem does not apply. That discontinuity is what allows the discrete
            geometry of the following lessons to exist at all, and it is also why the
            representation is unitarily inequivalent to the Fock representation of a graviton
            field. Recovering ordinary low-energy physics from it is not a solved problem. It is
            one of the two or three open problems the programme is judged on.
          </p>
          <Formalism>
            <MathText>{`The pair of smeared variables, each in its natural dimension:

  holonomy   h_e[A] = P exp( ∫_e A )              1-dimensional smearing
  flux       E_i(S) = ∫_S E^a_i n_a d²σ           2-dimensional smearing

  E^a_i is a vector density of weight 1, so E^a_i n_a d²σ needs only the
  co-normal n_a of the surface. No metric, no volume element, no background.
  1 + 2 = 3: together they cover a spatial slice.

The algebra they generate (schematically; the sign depends on the relative
orientation of edge and surface, and the constant on conventions with
κ = 8πG and γ the Barbero-Immirzi parameter):

  { E_i(S), h_e }  =  ± (κγ/2) · h_{e₁} τ_i h_{e₂}     for e crossing S once
  { E_i(S), h_e }  =  0                                 for e missing S

This is what replaces [ Â(x), Ê(y) ] = iħ δ³(x−y), which in a
background-independent setting has no meaning: δ³ is a density, and saying
which points are coincident is itself gauge.

LOST uniqueness (Lewandowski, Okolow, Sahlmann, Thiemann 2006; Fleischhack
independently), in words:

  A cyclic representation of the holonomy-flux algebra admitting a state
  invariant under spatial diffeomorphisms is unique up to unitary
  equivalence. It is the Ashtekar-Lewandowski representation.

Its price, stated plainly:

  lim_{|e| → 0} ĥ_e  ≠  1̂   weakly.
  So there is no operator Â, Stone-von Neumann is evaded, and the
  representation is inequivalent to the graviton Fock space.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What Closure Buys You"
          theme="emerald"
          description={
            <p>
              Walk a path node by node across the lattice, then hit the gauge transform button.
              Every edge holonomy changes; whether anything else does depends on whether your
              path came back to where it started.
            </p>
          }
        />
        <WilsonLoopBuilder />
        <DeepDive title="Wilson Loops, and Why They Were Not Enough" accentColor="emerald">
          <p>
            A holonomy is gauge covariant, not gauge invariant. Under a gauge transformation with
            a group element at every point, the holonomy of an edge is hit by that element at one
            end and by its inverse at the other. Compose a path out of edges and the factors
            cancel at every interior node, because the end of one edge is the start of the next.
            Only the two extremities survive. So an open path still transforms, and its holonomy
            is still not something the theory is allowed to call an observable.
          </p>
          <p>
            Close the path and the two extremities are the same point. What is left is
            conjugation, and a trace does not notice conjugation. That trace, taken in the spin-j
            representation, is the Wilson loop, and for SU(2) it is the character
            &chi;<sub>j</sub>, a function of nothing but the rotation angle of the holonomy. It
            is the entire gauge-invariant content of a single loop: two loops with the same
            rotation angle are indistinguishable to every Wilson loop you can write down. Wilson
            introduced these in 1974 for lattice gauge theory, where they diagnose confinement,
            and they arrived in gravity for the same reason they were useful there. They are the
            gauge-invariant functions you can actually get your hands on.
          </p>
          <p>
            Rovelli and Smolin built the first version of loop quantum gravity out of exactly
            these objects in 1990. States were functionals of loops, and the Gauss constraint,
            the one demanding invariance under internal SU(2) rotations, was solved by
            construction rather than imposed afterwards. The spatial diffeomorphism constraint
            became almost trivial as well, since moving a loop smoothly around does not change
            its knot class. For a formalism that had been stuck for fifteen years, two of the
            three constraints falling out for free was a startling result.
          </p>
          <p>
            It also did not work, and the reason is worth stating precisely because it is what
            the next lesson fixes. Wilson loops are not independent. For SU(2) in the fundamental
            representation, the trace of a product is determined by the traces of the factors,
            through an identity that goes back to Mandelstam. Given loops that share edges, the
            loop states satisfy relations, so the set of all loop states is overcomplete: you
            cannot expand a general state in them uniquely, and you cannot compute an inner
            product by counting. The fix, found by Rovelli and Smolin in 1995 and reaching back
            to a combinatorial construction Penrose had written down in 1971 for entirely
            different reasons, is to stop using loops and use graphs whose edges carry spins and
            whose nodes carry intertwiners. Those give an orthonormal basis. That is the subject
            of the next lesson.
          </p>
          <p>
            One more thing the demo is quietly showing. The group is SU(2), not SO(3). A rotation
            by 2&pi; is the identity in SO(3) but not in SU(2), where it is minus the identity,
            and the half-integer characters change sign under it. This is not a technicality that
            could be tidied away by choosing the other group. The connection couples to fermions,
            and fermions see the sign, so SU(2) is the physically correct choice. It is also the
            reason the labels on spin network edges run over half-integers rather than integers,
            and therefore the reason the smallest nonzero quantum of area in the next lessons
            carries j = 1/2 rather than j = 1.
          </p>
          <Formalism>
            <MathText>{`Gauge transformation, with a group element g(x) ∈ SU(2) at every point.
Writing s(e) and t(e) for the source and target of an edge:

  h_e  ⟶  g(t(e)) · h_e · g(s(e))⁻¹
  (conventions differ over which end acts on the left; the content does not)

Compose a path e₁ then e₂ then e₃, with h_path = h₃ h₂ h₁. The factors at
the shared nodes meet as g⁻¹g and cancel:

  h_path ⟶ g(end) · h_path · g(start)⁻¹     open: still transforms
  h_loop ⟶ g(x) · h_loop · g(x)⁻¹           closed: conjugation only

Take a trace and the conjugation drops out. In the spin-j representation the
trace of an SU(2) element with rotation angle θ is the character:

  W_j[α] = tr_j h_α = χ_j(θ) = sin((2j+1)θ/2) / sin(θ/2)

  χ_j(0) = 2j+1        (flat connection: the dimension of the rep)
  χ_{1/2}(θ) = 2cos(θ/2)
  χ_j(θ + 2π) = (−1)^{2j} χ_j(θ)   ⟸ SU(2), not SO(3): a 2π rotation
                                     flips the sign of every half-integer
                                     character, and fermions can see it.

Why the loop basis failed. For SU(2) in the fundamental representation, any
two group elements satisfy the Mandelstam identity

  tr(U) tr(V) = tr(UV) + tr(U V⁻¹)

so Wilson loops on overlapping loops are linearly dependent, the loop states
are overcomplete, and there is no clean inner product. Spin networks
(Penrose 1971; Rovelli & Smolin 1995) replace them with an orthonormal
basis labelled by graphs, spins and intertwiners.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>A field at a point is not an operator, and smearing it over a region needs a metric.</li>
          <li>The holonomy smears the connection along a curve, with no metric at all.</li>
          <li>Shrinking loops recover the curvature: on the unit sphere, the rotation angle equals the enclosed area.</li>
          <li>A closed loop&rsquo;s holonomy is only conjugated by a gauge transformation, so its trace is invariant.</li>
        </ul>
      </SummaryCard>
    </LoopQuantumGravityPageLayout>
  );
}
