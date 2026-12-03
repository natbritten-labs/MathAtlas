import React from 'react';
import type { Metadata } from 'next';
import { LoopQuantumGravityPageLayout } from '@/components/LoopQuantumGravity/LoopQuantumGravityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formalism } from '@/components/LoopQuantumGravity/shared/Formalism';
import { FoamSweep } from '@/components/LoopQuantumGravity/SpinFoams/FoamSweep';
import { PachnerMoves } from '@/components/LoopQuantumGravity/SpinFoams/PachnerMoves';
import { PonzanoReggeVertex } from '@/components/LoopQuantumGravity/SpinFoams/PonzanoReggeVertex';
import { MathText } from '@/components/shared/MathText';

export const metadata: Metadata = {
  title: 'Spin Foams | Loop Quantum Gravity | MathAtlas',
  description:
    'A sum over histories for geometry: links sweep into faces, nodes into edges, and the vertex amplitude in three dimensions is the Wigner 6j symbol, whose large-spin limit is the Regge action.',
};

export default function SpinFoamsPage() {
  return (
    <LoopQuantumGravityPageLayout slug="spin-foams">
      <PageHeader title="Spin Foams" theme="emerald">
        <p>
          For dynamics, sum over histories: let a spin network sweep forward so its links become
          faces, its nodes become edges, and every change in the graph becomes a vertex. No
          background metric appears anywhere.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Graph Sweeping Out Its Own History"
          theme="emerald"
          description={
            <p>
              Scrub the spin network through the sweep direction and watch the two-complex
              assemble itself. While the graph merely persists nothing happens; all of the
              dynamics lives at the vertex where the graph changes.
            </p>
          }
        />
        <FoamSweep />
        <DeepDive title="What a Sum Over Histories Means Without a Background" accentColor="emerald">
          <p>
            Everything up to this point has been kinematics. We have a Hilbert space, an
            orthonormal basis of labelled graphs, and geometric operators with discrete spectra
            acting on it. What we do not have is any statement about what happens next. Two of
            the three constraints are solved. The third, the Hamiltonian constraint, is the
            dynamics, and it is where the subject stops being tidy.
          </p>
          <p>
            The canonical route is to build that constraint as an operator. Thiemann managed it
            in 1996, and the result was finite, which was a genuine achievement given that
            finiteness is exactly what the perturbative approach could not deliver. But the
            construction makes regularisation choices that nothing fixes, so the operator is not
            unique, and the resulting equation is fearsomely hard to solve or even to interpret.
            There is no consensus that any candidate has the right classical limit.
          </p>
          <p>
            So try the other route. Instead of asking how a state evolves, sum over histories.
            Push a spin network forward and each link drags out a two-dimensional face, each node
            drags out a one-dimensional edge, and where the graph itself changes there is a
            vertex. Colour the faces with the spins and the edges with the intertwiners and the
            result is a spin foam: a path integral for geometry in which no background metric
            appears at any point. That is the subject of this lesson, along with an honest account
            of how much of it works.
          </p>
          <p>
            In ordinary quantum mechanics a path integral sums over trajectories through a fixed
            space, weighting each by the exponential of its action. Here there is no fixed space
            to move through, so the objects being summed over are not paths in a geometry. They
            are geometries, presented combinatorially: two-complexes with representation labels.
            The amplitude of a history factorises into a product over its faces, its edges and
            its vertices, and the transition amplitude between two boundary spin networks is the
            sum of that product over every labelling and every two-complex interpolating them.
          </p>
          <p>
            Notice how naturally the boundary works. A spin foam bounded above and below has
            spin networks on those boundaries, because a face meeting the boundary is a link and
            an edge meeting the boundary is a node. The states of the canonical theory are
            exactly the boundary data of the covariant one, which is the strongest reason to
            believe the two are formulations of the same theory even though nobody has proved
            that they are.
          </p>
          <p>
            The structure is also flatly local. The face and edge amplitudes are bookkeeping;
            everything interesting is in the vertex, which is the elementary event in which the
            geometry rearranges itself. Writing down a theory of quantum gravity in this language
            means writing down one function: the vertex amplitude.
          </p>
          <Formalism>
            <MathText>{`A two-complex from a spin network sweeping out its history:

  link  →  face   (carries the link's spin j_f)
  node  →  edge   (carries the node's intertwiner i_e)
  a change in the graph  →  a vertex

Amplitude of one history, and the transition amplitude:

  Z(Γ) = Σ_{j_f, i_e}  ∏_f A_f(j_f) · ∏_e A_e(j_e, i_e) · ∏_v A_v(j_f, i_e)

  ⟨s_out | s_in⟩ = Σ_Γ  Z(Γ)   summed over two-complexes with
                               boundary s_in ⊔ s_out

Boundary data of a foam is exactly a spin network: a face meeting the
boundary is a link, an edge meeting the boundary is a node. This is why
the covariant and canonical theories are believed to be the same theory,
though the equivalence is not proven.

All the physics lives in A_v. Everything else is bookkeeping.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Moves a Vertex Makes"
          theme="emerald"
          description={
            <p>
              Step through the three-dimensional moves: two tetrahedra sharing a face become
              three sharing an edge, or one tetrahedron subdivides into four. The demo checks
              term by term that the amplitude does not care which sequence you take.
            </p>
          }
        />
        <PachnerMoves />
        <DeepDive title="The Three-Dimensional Case, Where Everything Works" accentColor="emerald">
          <p>
            Gravity in three spacetime dimensions has no local degrees of freedom. There are no
            gravitational waves, no gravitons, and every solution is locally flat; all the
            physics is topological. That makes it a bad model of our world and an excellent
            laboratory, because the sum over histories can actually be carried out.
          </p>
          <p>
            Ponzano and Regge wrote the answer down in 1968, decades before anyone said the words
            spin foam. Triangulate the three-manifold, label every edge with a spin, and assign
            to each tetrahedron the Wigner 6j symbol of its six edge labels. Sum over labels.
            That is the whole model. And it is independent of the triangulation, because the 6j
            symbols satisfy an identity, due to Biedenharn and Elliott, which says precisely that
            the 2-3 move does not change the amplitude. Triangulation independence is not
            imposed; it is a fact about representation theory.
          </p>
          <p>
            Four dimensions has no such luck. The analogous invariance fails, so the sum over
            two-complexes is not a formality that can be quotiented away. It is a genuine sum
            that has to be defined and controlled, and nobody knows how to organise it. Group
            field theory is the leading attempt: reformulate the state sum as the Feynman
            expansion of an auxiliary field theory on a group manifold, so that the sum over
            two-complexes becomes a sum over Feynman diagrams. Whether that series converges, or
            what resumming it would mean, is open.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Where the Einstein-Hilbert Action Comes From"
          theme="emerald"
          description={
            <p>
              Turn the spins up and watch the 6j symbol lock onto the cosine of the Regge
              action. Then push the spins into a configuration that cannot close into a
              tetrahedron and watch the oscillation give way to decay.
            </p>
          }
        />
        <PonzanoReggeVertex />
        <DeepDive title="Four Dimensions, and What Is Still Missing" accentColor="emerald">
          <p>
            The four-dimensional vertex took two decades to get right. The strategy comes from an
            observation of Plebanski: general relativity can be written as a topological theory,
            which has no local degrees of freedom and is easy to quantise, plus a set of
            constraints that break the topological invariance and put the local degrees of
            freedom back. Quantise the easy theory, then impose the constraints on the
            representation labels. The first serious attempt, the Barrett-Crane model of 1998,
            imposed them too strongly and ended up with a vertex whose boundary states were not
            the spin networks of the canonical theory and whose graviton propagator came out
            wrong.
          </p>
          <p>
            The model that fixed this appeared in 2008, from Engle, Pereira, Rovelli and Livine,
            with Freidel and Krasnov arriving independently. Its constraints are imposed weakly,
            and the Barbero-Immirzi parameter appears exactly where it must: it is the ratio
            tying the labels of the covariant Lorentz group to the SU(2) labels on the boundary.
            The boundary states of this vertex are the spin networks we already had, intertwiners
            and all. And its large-spin asymptotics, worked out over the following years, again
            give the Regge action. That is the main reason to think the four-dimensional model is
            a theory of gravity rather than an interesting sum of symbols.
          </p>
          <p>
            Now the debits, and there are several. The sum over two-complexes is not defined.
            There is a persistent difficulty known as the flatness problem, in which the
            large-spin limit of the model on a fixed triangulation appears to suppress everything
            except flat geometries, which would be fatal if it survives; the literature is
            actively divided on whether it does. The asymptotic formula produces a cosine rather
            than a single exponential, which means the amplitude contains both orientations of
            the geometry and it is not clear how to project onto one. And the equivalence with
            the canonical theory remains a matching of boundary data rather than a theorem. This
            is the least settled part of loop quantum gravity, and the final lesson returns to
            it.
          </p>
          <p><strong>Four dimensions is unfinished.</strong> The EPRL vertex gets the boundary states and the large-spin asymptotics right, but the sum over two-complexes is undefined, the flatness and cosine problems are unresolved, and equivalence with the canonical theory is unproven.</p>
          <Formalism>
            <MathText>{`Ponzano-Regge, three dimensions (1968):

  Z = Σ_{j_e}  ∏_e (2j_e + 1) · ∏_tet { j₁ j₂ j₃ ; j₄ j₅ j₆ }

  Triangulation independence  ⟸  the Biedenharn-Elliott identity,
  which is exactly the statement that the 2-3 Pachner move preserves Z.

  Asymptotics for large spins, with edge lengths ℓ_e = j_e + 1/2:

     {6j}  ~  cos(S_Regge + π/4) / √(12 π V)

     S_Regge = Σ_e ℓ_e θ_e     θ_e = angle between the outward normals
                               of the two faces meeting at edge e

  and S_Regge is the discrete Einstein-Hilbert action. A combinatorial
  object reproduces classical general relativity in its large-scale limit.

Four dimensions, the EPRL vertex (2008):

  GR = BF theory + simplicity constraints        (Plebanski)
  quantise BF, then impose the constraints weakly on the labels:

     SL(2,ℂ) or Spin(4) labels  ⟶  SU(2) labels,  tied by γ

  boundary states = the spin networks of the canonical theory ✓
  large-spin asymptotics → the Regge action ✓
  sum over two-complexes → not defined ✗
  flatness / cosine problems → open ✗`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>A spin foam is a history of spin networks, and all the physics lives in the vertex.</li>
          <li>The boundary of a foam is a spin network, which ties the covariant theory to the canonical one.</li>
          <li>In three dimensions the vertex is the 6j symbol, and triangulation independence follows from an identity.</li>
          <li>For large spins the 6j symbol oscillates like the cosine of the Regge action.</li>
        </ul>
      </SummaryCard>
    </LoopQuantumGravityPageLayout>
  );
}
