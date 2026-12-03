import React from 'react';
import type { Metadata } from 'next';
import { LoopQuantumGravityPageLayout } from '@/components/LoopQuantumGravity/LoopQuantumGravityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formalism } from '@/components/LoopQuantumGravity/shared/Formalism';
import { BounceTrajectory } from '@/components/LoopQuantumGravity/BigBounce/BounceTrajectory';
import { FriedmannComparison } from '@/components/LoopQuantumGravity/BigBounce/FriedmannComparison';
import { BounceWithMatter } from '@/components/LoopQuantumGravity/BigBounce/BounceWithMatter';
import { MathText } from '@/components/shared/MathText';

export const metadata: Metadata = {
  title: 'The Big Bounce | Loop Quantum Gravity | MathAtlas',
  description:
    'Loop quantum cosmology adds one factor to the Friedmann equation and the Big Bang singularity becomes a bounce at a critical density of about 0.41 Planck densities.',
};

export default function TheBigBouncePage() {
  return (
    <LoopQuantumGravityPageLayout slug="the-big-bounce">
      <PageHeader title="The Big Bounce" theme="emerald">
        <p>
          Shrink cosmology to a single number, the scale factor, and quantise it with loop
          variables. The Big Bang singularity becomes a bounce at a critical density of about
          0.41 Planck densities.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Singularity That Does Not Arrive"
          theme="emerald"
          description={
            <p>
              Drag the time marker across the bounce and watch the density climb, level off at
              the critical value, and come back down. The classical curve drives into zero; the
              quantum one is the same expression with a single 1 added inside a bracket.
            </p>
          }
        />
        <BounceTrajectory />
        <DeepDive title="A Difference Equation Instead of a Differential One" accentColor="emerald">
          <p>
            The previous lesson ended in an honest impasse. The full dynamics of the theory is
            hard: the Hamiltonian constraint can be turned into a finite operator but not a unique
            one, and the sum over spin foams is not under control. So try the oldest trick in
            physics. Throw away almost every degree of freedom, keep only the ones you need, and
            see whether the surviving problem is small enough to solve.
          </p>
          <p>
            For cosmology the reduction is brutal and familiar. Assume the universe is homogeneous
            and isotropic, so a single number, the scale factor, describes all of geometry. Then
            quantise that one number using loop variables rather than the usual ones. The
            resulting subject is loop quantum cosmology, started by Bojowald around 2001 and put
            on firm footing by Ashtekar, Pawlowski and Singh in 2006, and it is where this theory
            makes its most concrete statement about the world.
          </p>
          <p>
            The reason the loop quantisation behaves differently from the one Wheeler and DeWitt
            wrote down is the same reason the third lesson gave for using holonomies at all. In
            the old canonical quantisation you promote the connection itself to an operator,
            which gives you a differential operator in the volume, and a differential equation
            has no trouble marching straight into zero volume and stopping there. In the loop
            quantisation the connection is not an operator at all. Only holonomies are, and a
            holonomy is an exponential of the connection, which acts by shifting the volume by a
            finite step rather than differentiating it.
          </p>
          <p>
            So the quantum constraint is a difference equation, and the step is set by the area
            gap from the fifth lesson. That is the whole mechanism, and it is worth noticing how
            economical it is. Nobody added a repulsive force, a bouncing potential, or an exotic
            fluid. The discreteness that came out of the kinematics is what keeps the recursion
            from having a last step. The wavefunction simply continues through to negative
            volume, which is to say to a universe on the other side.
          </p>
          <p>
            The remarkable part is how well the quantum evolution is tracked by a purely
            classical-looking equation. Take the Friedmann equation and multiply the right-hand
            side by one factor, one minus the density over a critical density. Below that
            critical value the correction is unmeasurable. At it, the bracket vanishes, the
            expansion rate is zero, and a contracting universe has no choice but to turn around.
            The critical density works out to about 0.41 Planck densities, which is roughly a
            Planck mass in a Planck volume, or two times ten to the ninety-six kilograms per
            cubic metre.
          </p>
          <p><strong>The critical density is about 0.41 Planck densities,</strong> roughly a Planck mass in a Planck volume, and it depends on the Barbero-Immirzi parameter as &gamma;<sup>-3</sup>.</p>
          <Formalism>
            <MathText>{`Classical Friedmann:      H² = (8πG/3) ρ
Effective LQC Friedmann:  H² = (8πG/3) ρ (1 − ρ/ρ_c)

  ρ_c = √3 / (32 π² γ³)  in Planck units
      ≈ 0.41 ρ_Planck ≈ 2.1e96 kg/m³        (at γ = 0.2375)

Massless scalar field: ρ ∝ a⁻⁶.  Writing v = a³,

  v̇² = 24πG C (1 − v_b²/v²)   ⟹   v² = v_b² + 24πG C t²

        a(t) = a_b (1 + 24πG ρ_c t²)^(1/6)     ← bounces at a_b
        a(t) = a_b (    24πG ρ_c t²)^(1/6)     ← classical, hits zero

General barotropic fluid, n = 3(1+w):

        a(t) = a_b [1 + (2π/3) n² ρ_c t²]^(1/n)

Where the difference equation comes from: only holonomies are operators,
and a holonomy exponentiates the connection, so it shifts the volume by a
finite step instead of differentiating it. The step is fixed by the area
gap Δ = 4√3 π γ ℓ_P².

  Wheeler-DeWitt:  a differential equation in v  → runs into v = 0
  Loop:            a difference equation in v    → steps across it`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="One Factor, and How Well It Hides"
          theme="emerald"
          description={
            <p>
              Compare the expansion rate against density: the classical line climbs forever, the
              quantum curve peaks and returns to zero. Then switch views to see the correction
              across every density anyone has ever measured.
            </p>
          }
        />
        <FriedmannComparison />
        <DeepDive title="What the Bounce Does Not Fix" accentColor="emerald">
          <p>
            Be clear about what that statement rests on. This is the quantisation of a model that
            was reduced first, not a solution of the full theory that happens to be homogeneous.
            Whether reducing and then quantising gives the same answer as quantising and then
            reducing is a genuinely open question, and it is the standing objection to everything
            in this lesson. What follows is worth taking seriously anyway, because the reduced
            model is solvable in closed form and the thing it says is not subtle.
          </p>
          <p>
            A singularity is where a theory stops being able to answer questions, and this model
            removes one. That is a real result and it should not be undersold: the quantity that
            classically diverges is bounded, the evolution continues, and nothing has to be put
            in by hand to make it happen. It is also a much smaller claim than it sounds like,
            and three qualifications matter.
          </p>
          <p>
            The first is the one from the opening. This is a reduced model, and the reduction
            happened before the quantisation. The second is that removing the singularity does
            not explain the initial conditions. The observable universe began in a state of
            extraordinarily low entropy, and a bounce inherits that puzzle rather than solving
            it: something has to explain why the contracting phase arrived in such a special
            configuration. Turning a beginning into a middle relocates the question without
            answering it.
          </p>
          <p>
            The third is the sharpest, and the third demo carries it. The bounce depends on how
            the holonomy step is taken to scale as the universe grows. Early work used a fixed
            step and got a bounce at a density that depended on the arbitrary fiducial cell you
            drew around the universe, which is not physics. The field converged on the
            so-called improved dynamics, in which the step is tied to the physical area, and
            that version puts the bounce at a fixed physical density. The reasoning was good and
            the result is much better behaved. It was still a choice among prescriptions rather
            than something the theory forced.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Every Equation of State Bounces"
          theme="emerald"
          description={
            <p>
              Switch the matter content to dust or radiation and watch the turnaround survive.
              The caveat panel is part of the result: this is robustness within one
              prescription, not across all of them.
            </p>
          }
        />
        <BounceWithMatter />
        <DeepDive title="Could Anyone See It?" accentColor="emerald">
          <p>
            The bounce happens at the Planck density, which is not a regime any experiment will
            reach. But the universe is an unusual laboratory: it stretched whatever was
            happening then across the entire sky. The modes we observe at the largest angular
            scales in the cosmic microwave background are the ones that left the horizon
            earliest, which makes them the closest thing we have to a fossil of the pre-inflation
            era. Loop quantum cosmology predicts modifications to the primordial power spectrum
            precisely there.
          </p>
          <p>
            The trouble is that the largest angular scales are also where the data are worst.
            There are only so many independent patches that big on a single sky, so cosmic
            variance sets a floor on the error bars that no better telescope can lower. Current
            observations neither confirm nor exclude the predicted deviations. The final lesson
            of this module takes the observational question seriously and at length, including
            what would actually have to be seen.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>The effective Friedmann equation gains one factor, (1 &minus; &rho;/&rho;<sub>c</sub>), and the collapse turns around.</li>
          <li>No repulsive force was added: the quantum constraint is a difference equation, and it has no last step.</li>
          <li>The critical density is about 0.41 Planck densities.</li>
          <li>It is a reduced model, and a bounce does not explain the low entropy of the early universe.</li>
        </ul>
      </SummaryCard>
    </LoopQuantumGravityPageLayout>
  );
}
