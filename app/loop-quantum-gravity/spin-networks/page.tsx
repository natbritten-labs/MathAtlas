import React from 'react';
import type { Metadata } from 'next';
import { LoopQuantumGravityPageLayout } from '@/components/LoopQuantumGravity/LoopQuantumGravityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formalism } from '@/components/LoopQuantumGravity/shared/Formalism';
import { SpinNetworkBuilder } from '@/components/LoopQuantumGravity/SpinNetworks/SpinNetworkBuilder';
import { IntertwinerExplorer } from '@/components/LoopQuantumGravity/SpinNetworks/IntertwinerExplorer';
import { TheGraphIsAbstract } from '@/components/LoopQuantumGravity/SpinNetworks/TheGraphIsAbstract';
import { MathText } from '@/components/shared/MathText';

export const metadata: Metadata = {
  title: 'Spin Networks | Loop Quantum Gravity | MathAtlas',
  description:
    'How the overcomplete loop states collapse into an orthonormal basis of labelled graphs, what the spins and intertwiners on that graph mean, and why the graph is not sitting anywhere.',
};

export default function SpinNetworksPage() {
  return (
    <LoopQuantumGravityPageLayout slug="spin-networks">
      <PageHeader title="Spin Networks" theme="emerald">
        <p>
          Loop states overcounted the states of space. Graphs with a spin on every link and an
          intertwiner at every node fix that, and each one is a quantum state of space that sits
          nowhere.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Build a Spin Network"
          theme="emerald"
          description={
            <p>
              Drop nodes, join them with links, and put a spin on each link. Every node is
              checked against the Gauss constraint live; try the theta graph with three spins of
              one half and watch it refuse.
            </p>
          }
        />
        <SpinNetworkBuilder />
        <DeepDive title="From Overcomplete Loops to an Orthonormal Basis" accentColor="emerald">
          <p>
            The previous lesson ended on a defect. Wilson loops solve the Gauss constraint
            automatically, which is why they were worth building a theory out of, but they are not
            independent of one another. For SU(2) the trace of a product of holonomies can be
            rewritten as a sum of traces of other loops, so the loop states overlap and overcount.
            A basis has to be independent, and the loop states are not.
          </p>
          <p>
            Rovelli and Smolin fixed this in 1995 by throwing away the insistence on single loops.
            Take a graph instead. Put an irreducible representation of SU(2) on each link, and at
            each node put an invariant tensor in the product of the representations meeting there.
            The result is an orthonormal basis of the kinematical Hilbert space, with the
            overcounting gone: the Mandelstam identities are exactly the statement that the loop
            basis was writing the same graph state many times over.
          </p>
          <p>
            The combinatorics were not new. Roger Penrose had written spin networks down in 1971 for
            a completely different purpose: a discrete model in which angles between directions
            emerge from representation theory alone, with no space assumed anywhere. He was not
            doing quantum gravity, and there was no reason to expect his objects to be the answer to
            a question about the quantised gravitational field. They were. This lesson builds them,
            takes a node apart to see what an intertwiner actually is, and then makes the point that
            the subject gets wrong more often than any other: a spin network is not a picture of
            space. It is a quantum state of space, and it is nowhere.
          </p>
          <p>
            The states of the theory are functions of the connection, and the well-behaved ones
            depend on it only through the holonomies along the links of some graph. Such a
            function is called cylindrical: it takes a finite number of group elements and returns
            a number. The Peter-Weyl theorem then does all the work. It says that any square
            integrable function on SU(2) decomposes into matrix elements of the irreducible
            representations, so expanding a cylindrical function link by link automatically
            produces a sum of terms, each carrying one spin per link.
          </p>
          <p>
            Imposing the Gauss constraint contracts the free indices at each node with an
            invariant tensor. What is left is labelled by a graph, a spin on every link, and an
            intertwiner at every node, and these states are orthonormal in the measure Ashtekar
            and Lewandowski constructed in 1994 and 1995 on the space of generalised connections.
            Orthonormal is the word that matters. It is what the loop basis could not deliver, and
            it is what makes the rest of the theory calculable: operators become matrices in this
            basis, and the geometric ones turn out to be diagonal.
          </p>
          <p>
            One piece of bookkeeping is worth stating plainly, because the demonstration above
            enforces it. A spin network with a link carrying spin zero is the same state as the
            network with that link deleted, so the labels are taken to be nonzero and the graph is
            taken to be the smallest one supporting the state. Once that convention is fixed, two
            different labelled graphs give orthogonal states, and there is no double counting left
            anywhere.
          </p>
          <Formalism>
            <MathText>{`Cylindrical functions on a graph Γ with links e_1 ... e_L:

  Ψ_{Γ,f}[A] = f( h_{e_1}[A], ..., h_{e_L}[A] ),    h_e[A] = P exp ∫_e A

Peter-Weyl:   L²(SU(2)) = ⊕_j ( V_j ⊗ V_j* )
  ⟹ expand every h_e in Wigner matrices D^{(j)}(h_e), one spin per link.

Impose Gauss by contracting the loose indices at each node with an
invariant tensor ι_n:

  Ψ_{Γ,j,ι}[A] = ⨂_e D^{(j_e)}(h_e[A])  ·  ⨂_n ι_n

Orthonormality in the Ashtekar-Lewandowski measure (with nonzero spins,
Γ minimal, and the ι_n an orthonormal basis of each intertwiner space):

  ⟨ Ψ_{Γ,j,ι} | Ψ_{Γ',j',ι'} ⟩ = δ_{Γ Γ'} δ_{j j'} δ_{ι ι'}

The Mandelstam identity that had made the loop basis overcomplete —
for SU(2), any product of two traced holonomies is a sum of two others:

  tr U_α · tr U_β = tr U_{α∘β} + tr U_{α∘β⁻¹}

so the loop states were writing the same graph state again and again.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What Lives at a Four-Valent Node"
          theme="emerald"
          description={
            <p>
              Dial the four spins meeting at a node and watch the dimension of the intertwiner
              space change. Then switch which pair you fuse first: the lists of virtual spins
              differ, the dimension does not.
            </p>
          }
        />
        <IntertwinerExplorer />
        <DeepDive title="The Intertwiner Is the Real Variable" accentColor="emerald">
          <p>
            Gauge transformations in this formulation act at the nodes: an SU(2) rotation there
            twists every holonomy that ends on it. A state survives that twisting only if the
            tensor sitting at the node is invariant, which is why the Gauss constraint reduces to
            a question in representation theory. Does the tensor product of the representations on
            the incident links contain the trivial representation, and if so, how many times?
          </p>
          <p>
            At a three-valent node the answer is the Clebsch-Gordan rule you already know. The
            invariant exists when the three spins obey the triangle inequalities and sum to a whole
            number, and when it exists it is unique up to scale, so nothing is left to choose. From
            four links upward the space of invariants is more than one-dimensional, and the node
            carries a quantum number that the spins on its links do not fix. Naming a vector in
            that space means choosing a recoupling scheme: fuse two of the legs, read the spin k of
            the resulting virtual link, and pair it against the rest. Choose a different pair to
            fuse first and you get a different basis of the same space. The change of basis is the
            Wigner 6j symbol, up to a phase which is nothing more than a sign convention for each
            basis vector.
          </p>
          <p>
            There is a geometric reading of all this, due to Barbieri in 1998, and the next two
            lessons live on it. A four-valent intertwiner is the quantum state of a tetrahedron
            whose four face areas are set by the four spins; the virtual spin k is the area of an
            internal diagonal. The two recoupling schemes correspond to the two ways of cutting the
            tetrahedron in half, and the operators measuring those two internal areas do not
            commute. A state with a sharp answer for one is a superposition of answers for the
            other. That is not a defect of the description. It is the first place where quantum
            geometry says something a classical polyhedron cannot.
          </p>
          <Formalism>
            <MathText>{`Gauss constraint at a node with incident spins j_1 ... j_v:

  G_i |ψ⟩ = 0   ⟺   ι ∈ Inv( V_{j_1} ⊗ ... ⊗ V_{j_v} )

  v = 3:  dim Inv = 1  iff  |j1−j2| ≤ j3 ≤ j1+j2  and  j1+j2+j3 ∈ ℤ
                  = 0  otherwise                    (unique when it exists)
  v = 4:  dim Inv = # { k : k ∈ j1⊗j2  and  k ∈ j3⊗j4 }
                  = the number of allowed virtual spins, in either scheme

Two schemes, two bases of the same space:

  |k⟩_{(12)(34)} = Σ_{k'} U_{k k'} |k'⟩_{(13)(24)}

  U_{k k'} = (−1)^{j2+j3+k+k'} √((2k+1)(2k'+1)) { j1 j2 k
                                                  j4 j3 k' }

6j orthogonality makes U orthogonal, which is what the panel checks:

  Σ_k (2k+1)(2k'+1) { j1 j2 k ; j4 j3 k' }{ j1 j2 k ; j4 j3 k'' } = δ_{k' k''}

The phase (−1)^{j2+j3+k+k'} factorises into a sign per basis vector, so it
is a convention and cannot appear in any probability.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Graph Is Not Anywhere"
          theme="emerald"
          description={
            <p>
              Drag the network into any shape you like: the coordinates change constantly, while
              the labelled adjacency and the area of the marked surface do not move. Then try
              passing a link through another link.
            </p>
          }
        />
        <TheGraphIsAbstract />
        <DeepDive title="Diffeomorphism Invariance, and What Kinematical Means" accentColor="emerald">
          <p>
            A spatial diffeomorphism acts on these states by dragging the graph: it sends a state
            on a graph to the same labelled state on the deformed graph. The diffeomorphism
            constraint says that states related this way are physically identical, so the theory
            works not with embedded graphs but with their orbits under smooth deformation.
            Technically the orbits are constructed by group averaging, since the averaged state
            does not live in the kinematical Hilbert space itself but in its dual. The upshot is
            simple to state and hard to internalise: the nodes have no positions. There is no fact
            of the matter about where a node is, how far apart two nodes are in the coordinate
            sense, or what shape the graph has. Ask any of those questions and the theory has no
            answer, because the question was not about anything.
          </p>
          <p>
            What survives is the combinatorics, and one thing more. A diffeomorphism is smooth and
            invertible, so it carries the graph along continuously and can never pass one strand
            through another. In three dimensions, knotting and linking survive the quotient
            alongside the adjacency, and the physical states are knot classes of labelled graphs,
            which Rovelli and Smolin called s-knots. That is genuinely surprising: the states of
            quantum geometry are objects from knot theory, and the connection was noticed early
            enough that the loop representation and the Jones polynomial were being discussed in
            the same breath around 1990. It is not all tidy. Grot and Rovelli showed in 1996 that
            at nodes of valence six and above the knot classes carry continuous parameters, so the
            space of states is not simply discrete unless the diffeomorphism group is extended to
            a larger group that washes those moduli out. Which extension is the right one is still
            argued about.
          </p>
          <p>
            Now the caveat that the whole lesson has been leaning towards. Everything built here
            lives in the kinematical Hilbert space, and the word is doing real work. Two of the
            three constraints are solved: Gauss by the intertwiners, diffeomorphisms by passing to
            knot classes. The third, the Hamiltonian constraint, is not. Thiemann gave a
            well-defined operator for it in 1996, which was a genuine achievement given that the
            corresponding expression in the older metric variables never made sense, but it comes
            with large regularisation ambiguities, its action creates new nodes in a way many
            people find suspicious, and whether the resulting dynamics has general relativity as
            its classical limit is not established. So the basis is solid ground and the dynamics
            is not. What we have at the end of this lesson is a complete, orthonormal, background
            independent set of states. The next question is what geometry any one of them
            describes, and that is where the theory produces its sharpest result.
          </p>
          <Formalism>
            <MathText>{`Action of a spatial diffeomorphism φ on the basis:

  U(φ) Ψ_{Γ,j,ι} = Ψ_{φ(Γ),j,ι}          (labels ride along unchanged)

Solutions of the diffeomorphism constraint are not normalisable states but
elements of the dual, built by group averaging over the orbit:

  ⟨η(Ψ)| = Σ_{φ ∈ Diff / Diff_Γ} ⟨Ψ| U(φ)†

  ⟹ the state depends on Γ only through its knot class:  s-knots.

Invariant under φ:  adjacency, the spins j_e, the intertwiners ι_n,
                    knotting and linking, and hence every geometric operator.
Not invariant, and therefore not observable:
                    node coordinates, link lengths, angles in the drawing.

Constraint status:
  G_i |ψ⟩ = 0   solved  — intertwiners at every node
  V_a |ψ⟩ = 0   solved  — knot classes of labelled graphs
  H   |ψ⟩ = 0   OPEN    — Thiemann 1996 defines an operator, but with
                          large quantisation ambiguities and no established
                          classical limit. "Kinematical" means this line.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>A spin network is a graph with a spin on each link and an intertwiner at each node.</li>
          <li>Spin networks form an orthonormal basis, unlike the overcomplete loop states.</li>
          <li>The Gauss constraint is the demand that every node admit an intertwiner.</li>
          <li>Only the labelled combinatorics and knotting survive; positions in the drawing are not observable.</li>
        </ul>
      </SummaryCard>
    </LoopQuantumGravityPageLayout>
  );
}
