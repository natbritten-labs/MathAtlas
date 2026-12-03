import React from 'react';
import type { Metadata } from 'next';
import { LoopQuantumGravityPageLayout } from '@/components/LoopQuantumGravity/LoopQuantumGravityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formalism } from '@/components/LoopQuantumGravity/shared/Formalism';
import { HorizonPunctures } from '@/components/LoopQuantumGravity/BlackHoleEntropy/HorizonPunctures';
import { MicrostateCounting } from '@/components/LoopQuantumGravity/BlackHoleEntropy/MicrostateCounting';
import { DiscreteEvaporation } from '@/components/LoopQuantumGravity/BlackHoleEntropy/DiscreteEvaporation';
import { BARBERO_IMMIRZI } from '@/lib/loop-quantum-gravity/constants';
import { areaGap } from '@/lib/loop-quantum-gravity/spectra';
import {
  gammaFromFullCount,
  gammaFromSpinHalfCount,
} from '@/lib/loop-quantum-gravity/black-hole';
import { MathText } from '@/components/shared/MathText';

export const metadata: Metadata = {
  title: 'Black Hole Entropy | Loop Quantum Gravity | MathAtlas',
  description:
    'Treat a horizon as a boundary punctured by a spin network, count the states, and the entropy comes out proportional to the area, with the coefficient 1/4 fixed by hand through the Barbero-Immirzi parameter.',
};

/** Every number quoted on this page is computed from the module's physics library. */
const GAP = areaGap();
const GAMMA_HALF = gammaFromSpinHalfCount();
const GAMMA_FULL = gammaFromFullCount();

export default function BlackHoleEntropyPage() {
  return (
    <LoopQuantumGravityPageLayout slug="black-hole-entropy">
      <PageHeader title="Black Hole Entropy" theme="emerald">
        <p>
          A black hole&rsquo;s entropy is a quarter of its horizon area, so it is really a
          question about what geometry is made of. Loop quantum gravity answers by counting the
          punctures a spin network makes in the horizon.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Horizon Made of Punctures"
          theme="emerald"
          description={
            <p>
              Add punctures, change their spins, and fill the boundary to a chosen area. Compare
              the Bekenstein-Hawking entropy A/4 with the count of orientation states, then drag
              γ until they coincide, and notice what kind of act that was.
            </p>
          }
        />
        <HorizonPunctures />
        <DeepDive title="An Isolated Horizon Is a Boundary of Space" accentColor="emerald">
          <p>
            Bekenstein argued in 1972 that a black hole must carry entropy, and Hawking supplied
            the coefficient two years later by showing that a hole radiates at a temperature set by
            its surface gravity. The result is one quarter of the horizon area in Planck units. It
            is a thermodynamic statement about an object made of pure geometry, which means it is a
            statement about the microscopic structure of geometry, and it has been the standard
            benchmark for quantum gravity ever since. Any candidate theory has to answer the
            question of what exactly is being counted.
          </p>
          <p>
            Loop quantum gravity has an answer, and the shape of it follows directly from the last
            few lessons. A horizon is a surface. A surface in this theory gets its area from the
            points where links of a spin network pierce it. So a horizon is a boundary with
            punctures on it, each puncture carrying a spin, each spin contributing{' '}
            {GAP.toFixed(2)} Planck areas or more, and each puncture carrying orientation degrees
            of freedom that the boundary theory keeps track of. Fix the total area, count the
            configurations, take the logarithm. Ashtekar, Baez, Corichi and Krasnov did exactly
            this in 1998, and the answer is proportional to the area.
          </p>
          <p>
            The textbook definition of a black hole is global: the event horizon is the boundary
            of the region from which light cannot escape to future null infinity. That definition
            is useless here, and not only for computational reasons. Deciding where an event
            horizon is requires knowing the entire future of the spacetime, which is exactly the
            thing a canonical quantum theory built on spatial slices does not have. Ashtekar and
            collaborators replaced it with the isolated horizon: a null surface with no flux
            through it, characterised entirely by local conditions on the geometry there. An
            isolated horizon can be identified on a single slice, and that is what makes the
            quantum treatment possible at all.
          </p>
          <p>
            The technical structure that comes out of this is worth stating even in outline. The
            phase space of general relativity with an isolated horizon as an inner boundary
            acquires a boundary term, and that term is a Chern-Simons action for a U(1)
            connection living on the horizon, with a level fixed by the horizon area. Chern-Simons
            theory on a sphere with punctures has a finite-dimensional Hilbert space, and its
            dimension is a combinatorial function of the punctures and their labels. So the bulk
            spin network fixes where the punctures are and what spins they carry, and the horizon
            theory tells you how many states sit on top of that data. The entropy is the
            logarithm of that number at fixed area.
          </p>
          <p>
            One detail matters for the arithmetic and is easy to miss. The punctures are not
            free: their labels have to be compatible with the horizon being a horizon, which
            appears as a projection constraint on the boundary states. Different papers have
            imposed it differently, and the value of γ that comes out has been revised more than
            once as the counting was tightened. The demo below performs the count without that
            constraint, which is a simpler and cleaner thing to show, and lands at a different
            number. It is labelled as such.
          </p>
          <Formalism>
            <MathText>{`The target, in three equivalent forms:

  S_BH = A / (4 ℓ_P²) = A c³ / (4 G ħ) = k_B A / (4 ℓ_P²)   [k_B = 1 here]

  T_H  = ħ c³ / (8 π G k_B M) = κ / 2π      κ = surface gravity

Bekenstein 1972 for the proportionality, Hawking 1974-75 for the 1/4.

The horizon area in the quantum theory, as a sum over punctures:

  Â |horizon; {j_p}⟩ = 8πγ ℓ_P² Σ_p √( j_p (j_p + 1) ) |horizon; {j_p}⟩

     p = 1 … N runs over the punctures where bulk links meet the boundary
     the smallest term, j = 1/2, is 4√3πγ ℓ_P² = ${GAP.toFixed(4)} ℓ_P²  (γ = ${BARBERO_IMMIRZI})

The boundary carries a U(1) Chern-Simons theory at level

  k = A / (4πγ ℓ_P²)

whose states are labelled by the punctures. Counting them at fixed A,
subject to the horizon projection constraint, gives the entropy.

Ashtekar, Baez, Corichi and Krasnov 1998; the SU(2) version and the
refined counting came later and moved the numbers.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Count the States, Then Solve for γ"
          theme="emerald"
          description={
            <p>
              The log of the state count against horizon area is a straight line: entropy
              proportional to area. Drag γ to tilt it onto the dashed A/4 target, or press the
              button and let a bisection find the value.
            </p>
          }
        />
        <MicrostateCounting />
        <DeepDive title="What Was Predicted, and What Was Fitted" accentColor="emerald">
          <p>
            That last sentence is the honest one, and the rest of this page is about the gap
            between it and the sentence people sometimes write instead. The count gives
            proportionality. It does not give the number 1/4, because the constant of
            proportionality depends on the Barbero-Immirzi parameter γ, which the classical theory
            leaves free. What actually happens is that γ is chosen so that the coefficient comes
            out right. The coefficient is an input. Proportionality to area rather than volume, and
            a concrete countable set of microstates, are the outputs, and they are worth having.
          </p>
          <p>
            Take the simplest version of the count, in which every puncture carries the smallest
            spin. A horizon of area A then needs N = A / (4√3 π γ) punctures, each contributing a
            factor of 2 to the number of states, so the entropy is N ln 2. Setting that equal to
            A/4 gives γ = ln 2 / (π√3), about {GAMMA_HALF.toFixed(4)}. Every symbol in that
            derivation is fixed by the theory except γ, and γ is the one being solved for. The
            calculation is a measurement of γ against a known answer, not a derivation of the
            known answer.
          </p>
          <p>
            The fuller count lets every spin appear and weights each puncture by its 2j+1
            orientations, which obeys a simple recursion in the area and is what the demo above
            solves. Allowing the higher spins raises the number of states at fixed area, so the
            γ needed to bring the density down to 1/4 is larger. The demo lands near{' '}
            {GAMMA_FULL.toFixed(4)}, because it omits the horizon projection constraint. Imposing
            that constraint is what produces the value quoted in the literature, γ ≈{' '}
            {BARBERO_IMMIRZI}, found by Domagala and Lewandowski and by Meissner in 2004 after
            earlier papers had reported a different number. The history is instructive: this is a
            hard combinatorial problem whose answer has moved as the formulation was sharpened,
            and the SU(2) treatment of the boundary rather than the U(1) one moves it again.
          </p>
          <p>
            So what should a reader take from this? Three things, in order of how solid they are.
            The entropy is proportional to the area rather than the volume, and that did not have
            to happen: it happened because the horizon degrees of freedom live on the boundary
            surface, which is a structural feature of the theory and not an assumption about
            black holes. The microstates are concrete, countable and finite, which is more than
            most approaches offer. And the construction is not restricted to special cases: it
            works for rotating and charged horizons and for cosmological horizons, where several
            string-theoretic counts apply only to extremal or near-extremal configurations. That
            generality is a real point in its favour.
          </p>
          <p>
            Against that, the standard objection is not that γ has to be fitted but that fitting
            it here is suspiciously specific. A single real number, fixed once by matching one
            thermodynamic coefficient, then propagates into the area gap, every volume
            eigenvalue, and the critical density at the bounce. There is something appealing
            about that rigidity, since it means the theory has no further dials. There is also
            something uncomfortable about it, since it means one comparison with a semiclassical
            result carries all the calibration. Whether the same γ that fits Schwarzschild also
            fits everything else, at every order, is a live question, and there are results
            suggesting the required value depends on the species of matter you allow, which would
            be bad.
          </p>
          <Formalism>
            <MathText>{`The spin-half-only count:

  N   = A / (4√3 π γ ℓ_P²)         punctures, each of area 4√3πγ ℓ_P²
  S   = N ln 2                      each puncture has 2 orientations, ±1/2
  S   = A/4  ⟹  √3 π γ = ln 2  ⟹  γ = ln2 / (π√3) = ${GAMMA_HALF.toFixed(6)}

The fuller count, over ordered puncture sequences of any admissible spin:

  N(A) = Σ_j (2j+1) N(A − a_j) ,     a_j = 8πγ ℓ_P² √(j(j+1))

     ordered because the punctures sit at distinguishable points
     2j+1 because that is the dimension of the spin-j representation
     N(A) grows like e^{λA}, so log N is linear and λ is the entropy density

  λ(γ) = 1/4  solved numerically. Unconstrained, as computed here:

     γ ≈ ${GAMMA_FULL.toFixed(4)}

  With the horizon projection constraint Σ_p m_p = 0 imposed on the
  boundary states, the literature value is

     γ ≈ ${BARBERO_IMMIRZI}      Domagala-Lewandowski 2004, Meissner 2004

The subleading term is a genuine prediction of the counting, and it is
negative:

  S = A/(4ℓ_P²) − (1/2) ln( A/ℓ_P² ) + …

a −½ log correction, the same coefficient several other approaches find.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Discrete Horizon Radiates in Lines"
          theme="emerald"
          description={
            <p>
              A discrete area spectrum means the hole steps between eigenvalues, each step
              emitting a definite energy. Watch the lines sit on the smooth Hawking curve, then
              watch them disappear as soon as you ask for anything realistic.
            </p>
          }
        />
        <DiscreteEvaporation />
        <DeepDive title="How Much of This Could Ever Be Seen" accentColor="emerald">
          <p>
            Bekenstein and Mukhanov noticed that a quantised horizon area implies a quantised
            emission spectrum, and the arithmetic has an attractive feature. The energy released
            when the horizon drops by one area quantum and the Hawking temperature both scale
            like the inverse square root of the area, so their ratio is a pure number,
            independent of the mass of the hole. A stellar-mass horizon and a Planck-mass horizon
            would put their lines in the same places, measured in units of their own
            temperatures. If black hole radiation were ever observed at all, this structure would
            not be hidden by the size of the object.
          </p>
          <p>
            Everything else about the situation is worse. The area spectrum is not a simple
            ladder: the number of ways to change the horizon by roughly a given amount grows
            quickly once transitions may move more than one puncture, so the lines crowd. The
            theory does not currently supply the transition amplitudes that would say how bright
            each line is, because that is a question for the Hamiltonian constraint and the
            Hamiltonian constraint is the module&rsquo;s standing open problem. The smooth
            envelope itself is only the naive blackbody, with the greybody factors from
            propagation through the exterior geometry left out. And the practical numbers are
            hopeless: a hole light enough to be hotter than the microwave background is lighter
            than a small asteroid, no such object is known to exist, and the photons a
            stellar-mass hole emits are individually far below any detection threshold.
          </p>
          <p>
            The right description of the line spectrum is therefore suggestive rather than
            predictive. It is the kind of thing a theory of quantum geometry ought to imply, it
            follows from the area spectrum with very little extra input, and it is nowhere near
            testable. That combination is the recurring situation for this whole programme, and
            it is what the final lesson is about: given a granular spacetime, what could actually
            reach an instrument, and what has already been ruled out by the observations we have.
          </p>
          <Formalism>
            <MathText>{`Schwarzschild, in Planck units (G = c = ħ = k_B = 1):

  A = 16 π M²        M = √(A / 16π)        r_s = 2M = √(A/4π)
  T = 1 / (8πM) = 1 / (4π r_s)

Energy released when the horizon loses ΔA:

  ω = M(A) − M(A − ΔA) = ΔA / ( 4√π ( √A + √(A−ΔA) ) )

Large A, so that ΔA ≪ A:

  ω ≈ ΔA / (8 √(πA))          and       ω / T ≈ ΔA / 4

The mass cancels. One j = 1/2 puncture leaving the horizon means

  ΔA = 4√3πγ ℓ_P² = ${GAP.toFixed(4)} ℓ_P²   ⟹   ω / T ≈ ${(GAP / 4).toFixed(4)}

a line at roughly 1.3 T for a hole of any mass whatsoever. Bekenstein and
Mukhanov 1995 made this argument with a uniformly spaced area spectrum;
the loop spectrum is not uniformly spaced, which is where the trouble
starts.

The envelope drawn against it is the bare Planck law,

  dE/dω ∝ ω³ / ( e^{ω/T} − 1 )

with greybody factors omitted, and the line heights are read off it rather
than computed: the theory does not yet supply the amplitudes.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>The benchmark is S = A/4: a quarter of the horizon area in Planck units.</li>
          <li>Loop quantum gravity counts the states of the punctures where a spin network pierces the horizon.</li>
          <li>The count grows with area, not volume, and that is the real result.</li>
          <li>The coefficient 1/4 is fitted by choosing γ, not predicted.</li>
        </ul>
      </SummaryCard>
    </LoopQuantumGravityPageLayout>
  );
}
