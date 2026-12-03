import React from 'react';
import type { Metadata } from 'next';
import { LoopQuantumGravityPageLayout } from '@/components/LoopQuantumGravity/LoopQuantumGravityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formalism } from '@/components/LoopQuantumGravity/shared/Formalism';
import { HoleArgument } from '@/components/LoopQuantumGravity/GeometryIsTheField/HoleArgument';
import { WhatSurvivesTheDrag } from '@/components/LoopQuantumGravity/GeometryIsTheField/WhatSurvivesTheDrag';
import { AshtekarVariables } from '@/components/LoopQuantumGravity/GeometryIsTheField/AshtekarVariables';
import { MathText } from '@/components/shared/MathText';

export const metadata: Metadata = {
  title: 'Geometry Is the Field | Loop Quantum Gravity | MathAtlas',
  description:
    'General relativity has no stage: the hole argument that cost Einstein three years, the difference between general covariance and background independence, and the 1986 change of variables that turned gravity into an SU(2) gauge theory.',
};

export default function GeometryIsTheFieldPage() {
  return (
    <LoopQuantumGravityPageLayout slug="geometry-is-the-field">
      <PageHeader title="Geometry Is the Field" theme="emerald">
        <p>
          In general relativity the metric is not the arena the gravitational field lives in;
          the metric <em>is</em> the gravitational field. Take it away and there are no lengths,
          no durations, and no before and after.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Hole Argument"
          theme="emerald"
          description={
            <p>
              Choose a region containing no matter and drag every field inside it, leaving
              everything outside untouched. Read the result the two ways Einstein did, three
              years apart, and watch which numbers change.
            </p>
          }
        />
        <HoleArgument />
        <DeepDive title="Points Have No Identity of Their Own" accentColor="emerald">
          <p>
            Every field theory before general relativity was written on a page that was already
            there. Maxwell&rsquo;s equations describe a field spread over a spacetime whose
            distances and durations were fixed before anyone wrote down a single equation. The
            field is the actor and the spacetime is the stage, and the stage never responds. That
            arrangement is so natural it is hard to notice you are making an assumption.
          </p>
          <p>
            General relativity dissolves it. The metric is not the arena in which the gravitational
            field lives; the metric <em>is</em> the gravitational field. There is no second geometry
            underneath telling you how far apart two points are while the first one bends. Take
            away the metric and you are left with a bare manifold, which knows about smoothness and
            about topology and about nothing else: no lengths, no angles, no durations, no light
            cones, no way to say which of two events came first.
          </p>
          <p>
            Einstein spent three years fighting this consequence and losing. The argument he
            constructed against himself, the hole argument of 1913, is the first demo below, and
            its resolution is the single most important input to everything that follows in this
            module. Then comes the distinction that gets confused more often than any other in this
            subject, between writing a theory in arbitrary coordinates and building one that
            supplies its own geometry. The lesson ends in 1986, with the change of variables that
            turned general relativity into a theory with the phase space of an SU(2) gauge theory,
            and handed the quantum programme something it could actually work with.
          </p>
          <p>
            Einstein built the hole argument in 1913, while he and Marcel Grossmann were working
            on the Entwurf theory, and he built it as a proof that generally covariant field
            equations were impossible. The logic looks airtight. If the equations hold in every
            coordinate system, then dragging the fields inside a matter-free region by a smooth
            map that is the identity on the boundary sends solutions to solutions. The two
            solutions agree on the entire initial-data surface outside the hole and disagree
            inside it. Specify the past completely and the future is still not fixed. Determinism
            fails.
          </p>
          <p>
            Einstein believed this for three years and produced field equations that were not
            generally covariant because of it. The Entwurf theory gave the wrong perihelion
            precession for Mercury. In November 1915 he abandoned the restriction, wrote down the
            covariant equations, got Mercury right in a week, and had to explain to himself what
            was wrong with the hole argument. The answer he sent Paul Ehrenfest in January 1916
            is that all our experience consists of coincidences of events, and both
            configurations contain exactly the same coincidences. Two light rays either meet or
            they do not, and dragging the fields cannot change that.
          </p>
          <p>
            Stated more sharply, and this is the form John Stachel revived in 1980 and John Earman
            and John Norton sharpened in 1987: a point of the bare manifold has no physical
            identity. Nothing distinguishes it from its neighbours until fields are laid on top,
            and if you drag the fields you have simply relabelled which point is which. The
            question &ldquo;what is the metric at the point p&rdquo; is not a question about the
            world. The question &ldquo;what is the metric where those two particles collide&rdquo;
            is. Localisation in general relativity is relational, and it is relational all the
            way down: things are located with respect to each other, never with respect to a
            manifold that exists independently of them.
          </p>
          <p>
            The consequence for a quantum theory is immediate and severe. Every physical
            observable must be invariant under dragging the fields around, which rules out
            anything of the form &ldquo;the field at coordinate x&rdquo;. Whatever a quantum state
            of geometry turns out to be, it cannot be an amplitude assigned to field values at
            points. This is exactly why the states in the later lessons of this module are
            abstract graphs. A graph has no coordinates for a diffeomorphism to shuffle. All it
            has is combinatorics, and combinatorics is what survives.
          </p>
          <Formalism>
            <MathText>{`A solution is a manifold with fields on it: (M, g_μν, matter). General
covariance says that for any diffeomorphism ψ: M → M,

  (M, g, φ) solves the field equations  ⟹  (M, ψ*g, ψ*φ) does too

where the dragged fields are  (ψ*g)_μν(x) = ∂ψ^α/∂x^μ ∂ψ^β/∂x^ν g_αβ(ψ(x)).

THE HOLE.  Choose a region H ⊂ M with T_μν = 0 inside it, and a ψ that is
the identity outside H and not the identity inside. Then

  ψ*g = g   everywhere outside H,   including on the whole Cauchy surface
  ψ*g ≠ g   inside H

Both solve  G_μν = 8πG/c⁴ T_μν.  Initial data therefore fails to determine
the solution inside H — the 1913 reading.

THE RESOLUTION.  (M, g) and (M, ψ*g) are the same physical solution. The
physical object is the equivalence class

  [g] = { ψ*g : ψ ∈ Diff(M) }

and an observable is a functional O[g] with O[ψ*g] = O[g] for all ψ. In
the canonical theory these are the Dirac observables, the functions whose
Poisson brackets with every constraint vanish weakly:

  {O, G_i} ≈ 0,   {O, V_a} ≈ 0,   {O, H} ≈ 0

"The field at x" fails all three. "The value of φ where the matter density
peaks" passes.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Covariance Is Not Background Independence"
          theme="emerald"
          description={
            <p>
              Five theories, four structures each: ask which were fixed by hand and which came
              out of the equations, then delete the fixed ones and see what is left standing.
              The trap is the third entry, fully covariant and completely background dependent.
            </p>
          }
        />
        <WhatSurvivesTheDrag />
        <DeepDive title="What General Covariance Is Worth" accentColor="emerald">
          <p>
            Erich Kretschmann pointed out in 1917 that general covariance, on its own, has no
            physical content whatsoever. Any theory can be written covariantly. Take
            special-relativistic electromagnetism, switch to rotating coordinates, and every
            equation grows Christoffel symbols and covariant derivatives and starts to look like
            general relativity. Nothing about the physics has changed. The Minkowski metric is
            still there, still handed over before any equation is solved, still solving nothing
            itself. Its Riemann tensor is identically zero no matter how baroque the coordinates
            get. Covariance was bought with notation.
          </p>
          <p>
            Elie Cartan made the same point from the other direction in 1923 by rewriting
            Newtonian gravity as a generally covariant theory of a curved connection on a
            spacetime with absolute time. Newton-Cartan theory is covariant and has curvature and
            is still Newtonian physics, complete with a preferred slicing into instants and a flat
            spatial geometry nobody ever solved for. Two centuries of absolute space survived the
            translation into tensor notation unharmed.
          </p>
          <p>
            The property that actually distinguishes general relativity is background
            independence: no geometric structure is fixed before the equations are solved. The
            metric appears in the theory only as an unknown. It carries energy, it radiates, it
            responds to matter and matter responds to it, and there is nothing behind it playing
            the role that Minkowski space plays for a photon. The manifold and its topology and
            differentiable structure are still assumed, which is a real assumption and one the
            spin foam models later in this module try to weaken, but the geometry is not.
          </p>
          <p>
            This is exactly the property the perturbative programme of the previous lesson gives
            up in its first line. Splitting the metric into a fixed background plus a small
            ripple requires choosing the background first, and everything afterwards depends on
            that choice: the vacuum, the notion of a particle, the causal structure, the very
            propagator you expand in. Loop quantum gravity&rsquo;s bet is that this is not a
            technical convenience to be corrected later but the source of the trouble, and that a
            quantum theory of gravity has to be constructed without ever writing down a
            background metric. That commitment is what makes the rest of the module look so
            unfamiliar: no Fock space, no particles, no fields at points, and states that are
            combinatorial objects rather than functions on a spacetime.
          </p>
          <Formalism>
            <MathText>{`Two properties, constantly confused:

  GENERAL COVARIANCE      the equations take the same form in any chart.
                          Kretschmann 1917: every theory can be given this
                          by rewriting it. It constrains the notation only.

  BACKGROUND INDEPENDENCE no geometric field is specified in advance; the
                          metric is solved for, and nothing plays the role
                          of a fixed arena.

The diagnostic. Split the fields into those fixed by hand and those solved for:

  SR in arbitrary coords:   η_μν given,  R^μ_ναβ[η] ≡ 0,  δS/δη ≠ 0 is never
                            imposed. Delete η and nothing is left.
  General relativity:       g_μν unknown,  δS/δg = 0 IS the field equation.
                            There is nothing to delete.

Equivalently: in general relativity the diffeomorphism group is a gauge
group, because there is no fixed structure left for a diffeomorphism to
move things relative to. In a background theory Diff(M) acts on the fixed
metric too, so only its isometry subgroup is a symmetry, and that subgroup
is what defines particles, energy and the vacuum:

  Minkowski:  isometries = Poincaré  ⟹  states labelled by (mass, spin)
  Generic g:  isometries = trivial   ⟹  no preferred vacuum, no particles

The graviton expansion  g = ĝ + κh  needs ĝ chosen first, so it inherits
the background theory's structures and loses this one.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Ashtekar Variables"
          theme="emerald"
          description={
            <p>
              Rotate the frame internally and every component of the triad and the connection
              changes while the geometry does not move. Then slide the Barbero-Immirzi
              parameter: every classical quantity ignores it, and the quantum area gap does not.
            </p>
          }
        />
        <AshtekarVariables />
        <DeepDive title="Gravity as a Gauge Theory" accentColor="emerald">
          <p>
            To quantise a theory canonically you first split spacetime into space and time, which
            in a diffeomorphism-invariant theory is a choice of gauge rather than a fact. Arnowitt,
            Deser and Misner did this for general relativity in the early 1960s. The configuration
            variable is the spatial metric on a slice and its conjugate momentum is built from the
            extrinsic curvature, the rate at which the slice is bending into the future. The
            dynamics is entirely constraints: four of them per point, and no evolution equation at
            all. The trouble is the Hamiltonian constraint. Written in these variables it contains
            the Ricci scalar of the spatial metric and inverse powers of the determinant, so it is
            not polynomial in the canonical variables, and thirty years of attempts to define the
            corresponding quantum operator got nowhere.
          </p>
          <p>
            In 1986 Abhay Ashtekar changed variables. Instead of the metric, use a frame: three
            vector fields E<sup>a</sup><sub>i</sub>, the densitised triad, carrying an internal
            index i that runs over a three-dimensional internal space. The metric is recovered as
            a product of two triads, which is the crucial move, because a quantity quadratic in
            the new variable is only linear in the old one. Instead of the extrinsic curvature,
            use a connection built from the spin connection of the triad plus the extrinsic
            curvature. In these variables the constraints of general relativity become polynomial
            and the phase space is that of an SU(2) Yang-Mills theory, with the triad playing the
            role of the electric field. A century of gauge theory technique suddenly applies to
            gravity.
          </p>
          <p>
            Two prices, both visible in the demonstration above. First, a frame carries nine
            numbers where a metric carries six, and the extra three are an internal rotation that
            changes every component of the triad without changing any geometry. This is the new
            SU(2) gauge symmetry, and the Gauss constraint is what removes it. It is the same
            constraint that will later force the nodes of a spin network to be invariant tensors.
            Second, the free parameter. Ashtekar&rsquo;s original 1986 connection was complex,
            which is what made the Hamiltonian constraint genuinely polynomial, but it forced
            awkward reality conditions on the quantum theory. Fernando Barbero found the real
            version in 1995 at the cost of an extra term in the constraint, and the real family
            comes with a free parameter multiplying the extrinsic curvature. Giorgio Immirzi
            pointed out in 1997 what that parameter does.
          </p>
          <p>
            What it does is genuinely strange, and the module will keep running into it. Different
            values of the Barbero-Immirzi parameter are related by a canonical transformation, so
            classically it is invisible: no measurement of a length, an area, a volume or a
            trajectory can reveal it. But the transformation relating two values is not
            implemented unitarily in the quantum theory built on these variables, so the resulting
            quantum theories are inequivalent, and the parameter multiplies every geometric
            eigenvalue. It sets the size of the smallest quantum of area. The usual way of fixing
            it is to demand that counting horizon states reproduce the Bekenstein-Hawking entropy,
            which gives a number near 0.2375; that calculation is the subject of a later lesson,
            and both the value and the method of arriving at it have been disputed. A theory that
            has to be told the size of its own quanta by an outside argument is not finished.
          </p>
          <p>
            Even with the variables fixed, be clear about what has and has not been achieved. The
            Gauss and spatial diffeomorphism constraints are solved cleanly in the quantum theory,
            and the results that follow from them, the discrete area and volume spectra, are the
            solid core of the subject. The Hamiltonian constraint is not. Thomas Thiemann
            constructed a well-defined operator for it in 1996, and there is still no agreement
            that it has the right classical limit, nor a unique choice among the available
            versions. The problem of dynamics is the open problem of loop quantum gravity, and it
            has been open since the beginning.
          </p>
          <p>
            There is one more thing to say about the connection, and it is what the next lesson
            begins with. A connection is not something you can evaluate at a point in a quantum
            theory without producing the usual infinities. What a connection is naturally built to
            do is transport a vector along a curve. Smear it along curves instead of at points,
            and the resulting variables are finite. That is where the loops come in.
          </p>
          <Formalism label="Show the operators (ADM and Ashtekar)">
            <MathText>{`ADM, 1962.  Configuration variable q_ab on a spatial slice; momentum

  π^ab ∝ √q (K^ab − q^ab K)          (the constant depends on conventions)

with the extrinsic curvature K_ab = (1/2) L_n q_ab. Constraints:

  V_a = −2 D_b π^b_a ≈ 0                             spatial diffeos
  H   = (16πG) G_abcd π^ab π^cd/√q − √q R[q]/(16πG) ≈ 0

R[q] and 1/√q are non-polynomial in q_ab. That is the wall.

ASHTEKAR 1986, BARBERO 1995.  Use a densitised triad and a connection:

  E^a_i = √(det q) e^a_i          e^a_i e^b_i = q^ab
  A^i_a = Γ^i_a + γ K^i_a         Γ = spin connection of the triad
                                  K^i_a = K_ab e^b_i
                                  γ = Barbero-Immirzi parameter

The metric comes back as a product of two triads:

  det(q) q^ab = E^a_i E^b_i        so  q_ab is quadratic in E, not linear

Poisson bracket — exactly that of an SU(2) Yang-Mills theory:

  {A^i_a(x), E^b_j(y)} = 8πG γ δ^b_a δ^i_j δ³(x,y)
  {A, A} = {E, E} = 0

THE THREE CONSTRAINTS, and what each one kills:

  Gauss           G_i = D_a E^a_i = ∂_a E^a_i + ε_ij^k A^j_a E^a_k ≈ 0
                  kills the internal SU(2) rotation of the frame — the
                  three extra numbers a triad carries over a metric.

  Vector          V_a = F^i_ab E^b_i ≈ 0        (modulo a Gauss term)
                  kills the freedom to move fields around the slice, so
                  only the combinatorics of a graph survives.

  Hamiltonian     H = [ε_ij^k F^k_ab − 2(1+γ²) K^i_[a K^j_b]] E^a_i E^b_j
                                                         / √(det E) ≈ 0
                  generates the "evolution" that is really gauge. For the
                  self-dual choice γ = ±i the second term drops and H is
                  polynomial — Ashtekar's original variables — at the cost
                  of reality conditions. Real γ keeps the extra term.

γ is a canonical transformation classically, so no classical measurement
sees it. It is not implemented unitarily in the quantum theory, and it
multiplies every geometric eigenvalue:

  smallest area quantum = 8πγ √(1/2 · 3/2) ℓ_P² = 4√3 π γ ℓ_P²`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>The metric is the gravitational field; without it a manifold has no lengths, durations or causal structure.</li>
          <li>Manifold points have no identity of their own, so every observable must be invariant under dragging.</li>
          <li>General covariance is not background independence: almost any theory can be written in arbitrary coordinates.</li>
          <li>Ashtekar&rsquo;s 1986 variables give gravity the phase space of an SU(2) gauge theory, plus one free parameter.</li>
        </ul>
      </SummaryCard>
    </LoopQuantumGravityPageLayout>
  );
}
