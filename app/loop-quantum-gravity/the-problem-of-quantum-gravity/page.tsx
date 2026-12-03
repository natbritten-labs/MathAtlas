import React from 'react';
import type { Metadata } from 'next';
import { LoopQuantumGravityPageLayout } from '@/components/LoopQuantumGravity/LoopQuantumGravityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formalism } from '@/components/LoopQuantumGravity/shared/Formalism';
import { PlanckMicroscope } from '@/components/LoopQuantumGravity/TheProblem/PlanckMicroscope';
import { PerturbativeBreakdown } from '@/components/LoopQuantumGravity/TheProblem/PerturbativeBreakdown';
import { TwoRulebooks } from '@/components/LoopQuantumGravity/TheProblem/TwoRulebooks';
import { MathText } from '@/components/shared/MathText';

export const metadata: Metadata = {
  title: 'The Problem of Quantum Gravity | Loop Quantum Gravity | MathAtlas',
  description:
    'Why gravity resists quantisation: the Planck-scale microscope that collapses into a black hole, the loop expansion that stops converging, and the fixed stage that quantum theory needs and general relativity refuses to supply.',
};

export default function TheProblemOfQuantumGravityPage() {
  return (
    <LoopQuantumGravityPageLayout slug="the-problem-of-quantum-gravity">
      <PageHeader title="The Problem of Quantum Gravity" theme="emerald">
        <p>
          Quantum field theory and general relativity are both spectacularly confirmed. The
          trouble is that they cannot both be applied to the same event, and there are events
          where you have no choice.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Microscope That Eats Its Own Image"
          theme="emerald"
          description={
            <p>
              Drag the resolution down and watch the probe photon collapse into a black hole
              before it can resolve the two marks. Nothing here uses quantum gravity, only
              Heisenberg and Schwarzschild, each in its own domain.
            </p>
          }
        />
        <PlanckMicroscope />
        <DeepDive title="Where the Planck Length Comes From" accentColor="emerald">
          <p>
            There is no crisis in physics. That is the strange part. Quantum field theory predicts
            the magnetic moment of the electron to twelve digits. General relativity predicted
            gravitational waves a century before anyone detected them, and then got the waveform
            right. Neither theory is in trouble. The trouble is that they cannot both be applied to
            the same event, and there are events where you have no choice.
          </p>
          <p>
            The conflict is not a clash of formulas that could be patched with a better
            approximation. It runs deeper than that, and it shows up in three different disguises
            that turn out to be the same problem wearing different clothes. Push a measurement to
            short enough distances and the apparatus collapses into a black hole. Try to quantise
            the gravitational field the way we quantised the electromagnetic one and the
            perturbation series stops converging, needing a new experimental input at every order.
            Ask what state the universe is in and you find that quantum mechanics wants a clock
            outside the system, while general relativity insists there is no outside.
          </p>
          <p>
            This lesson makes each of those concrete, because the shape of the problem determines
            the shape of the answer. Loop quantum gravity is not one more attempt to fix the
            convergence of a series. It is a bet that the third disguise is the real one, and that
            a theory of gravity has to be built without a stage from the very first line.
          </p>
          <p>
            The Planck length is not a new constant of nature. It is the only length you can
            build out of the three constants that were already there: Newton&rsquo;s constant,
            the speed of light, and Planck&rsquo;s. Max Planck noticed this in 1899, a quarter
            century before quantum mechanics existed, and thought of it as a set of units no
            civilisation could disagree about. What he did not know was that the combination
            marks a boundary.
          </p>
          <p>
            The demonstration above is the reason it is a boundary. Resolving a separation
            demands a probe of comparable wavelength, that wavelength fixes an energy, that
            energy gravitates, and the ratio of the resulting horizon to the separation you were
            after is 2(ℓ<sub>P</sub>/Δx)<sup>2</sup>. The exponent is what does the damage: the
            harder you look, the faster the horizon grows, and there is no clever apparatus that
            escapes the arithmetic because the argument never mentions the apparatus. Below
            roughly a Planck length, &ldquo;the distance between these two things&rdquo; is not a
            quantity that any experiment can be built to report.
          </p>
          <p>
            An operationally meaningless quantity is a warning about the mathematics. The
            continuum says there are uncountably many distinct points inside any region, each a
            separate place where a field could take a separate value. Every one of those degrees
            of freedom is a place infinities can hide. If distance below a certain scale cannot
            be measured even in principle, then the continuum is describing structure that is not
            there &mdash; and the whole strategy of this module is to build a theory in which that
            structure was never assumed.
          </p>
          <p><strong>Neither theory is failing.</strong> Both are spectacularly confirmed. The problem is that there are situations, such as the interior of a black hole and the first instant of the universe, where you need both at once and they give incompatible instructions.</p>
          <Formalism>
            <MathText>{`ℓ_P = √(ħG/c³)  ≈ 1.616e-35 m       t_P = ℓ_P/c ≈ 5.39e-44 s
E_P = √(ħc⁵/G) ≈ 1.22e19 GeV        m_P = √(ħc/G) ≈ 2.18e-8 kg

The microscope, in one line:

  probe of resolution Δx   ⟹   E = ħc/Δx
  its horizon              ⟹   r_s = 2GE/c⁴ = 2Għ/(c³Δx)
  ratio                    ⟹   r_s/Δx = 2(ℓ_P/Δx)²
  r_s = Δx                 ⟺   Δx = √2 ℓ_P

Equivalently, the two lengths a mass carries cross at the Planck mass:

  Compton      λ_C = ħ/(mc)        (quantum: how spread out it must be)
  Schwarzschild r_s = 2Gm/c²       (gravity: how compact it may be)
  λ_C = r_s    ⟺   m = m_P/√2

Above that mass an object is a black hole; below it, a quantum. At the
crossing point the two descriptions are the same object and neither theory
is entitled to speak alone.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="When Perturbation Theory Runs Out"
          theme="emerald"
          description={
            <p>
              Pick a theory and dial the energy, and watch the loop expansion either stay under
              control or stop being an expansion at all. Fermi&rsquo;s theory of beta decay had
              this exact disease and was cured.
            </p>
          }
        />
        <PerturbativeBreakdown />
        <DeepDive title="Non-Renormalisable Is Not the Same as Wrong" accentColor="emerald">
          <p>
            Split the metric into a fixed background plus a small ripple, quantise the ripple,
            and you get a perfectly sensible theory of gravitons that reproduces Newton&rsquo;s
            law and the bending of starlight. It is a genuine quantum theory of gravity, and it
            works. It just does not work all the way down. Newton&rsquo;s constant carries mass
            dimension minus two, so the dimensionless quantity controlling the expansion has to
            be GE<sup>2</sup>, and by the time you reach the Planck energy every term in the
            series is the same size as every other one.
          </p>
          <p>
            The bookkeeping is unusually cruel. The superficial degree of divergence of an
            L-loop graviton diagram grows as 2 + 2L, which means each order needs a counterterm
            with more derivatives than the last, and each of those counterterms comes with a
            coefficient no theory determines. There is a famous near-miss: for pure gravity with
            no matter, the one-loop divergences turn out to be proportional to the field
            equations and can be transformed away, a result of &rsquo;t&nbsp;Hooft and Veltman in
            1974. The reprieve lasted a decade. In 1986 Goroff and Sagnotti pushed the
            calculation to two loops and found a divergence that does not vanish, with the
            unforgettable coefficient 209/2880. And adding matter of any kind ruins even the
            one-loop result.
          </p>
          <p>
            Here is why that is a diagnosis rather than a death sentence. Fermi&rsquo;s 1933
            theory of beta decay had a coupling with the same mass dimension and the same
            sickness, with the series failing near 300 GeV. The theory was not wrong. It was the
            low-energy shadow of something with more structure, and the W boson turned up
            comfortably below the scale where the shadow stopped making sense. A
            non-renormalisable theory is a theory announcing that it is an approximation to
            something else. The question is what.
          </p>
          <p>
            There is one more thing worth noticing about splitting the metric into background
            plus ripple: it needs a background. That move is exactly the thing general relativity
            spent a century arguing you are not entitled to, which brings us to the third
            disguise.
          </p>
          <Formalism>
            <MathText>{`Expand around a fixed background:   g_μν = η_μν + κ h_μν ,   κ² = 32πG

  [G] = mass⁻²  ⟹  loop expansion parameter is GE² = (E/E_P)²
  superficial degree of divergence at L loops:  D = 2 + 2L
  ⟹ counterterm at L loops carries 2L+2 derivatives, i.e. curvature^(L+1)

  1 loop:  a R² + b R_μν R^μν      't Hooft-Veltman 1974 — vanishes on shell
                                    for pure gravity, but not with matter
  2 loops: (209/2880)(4π)⁻⁴ (1/ε) √g C_μν^ρσ C_ρσ^λτ C_λτ^μν
                                    Goroff-Sagnotti 1986 — does not vanish
  n loops: curvature^(n+1), a new undetermined constant every order

Compare Fermi:   L_F = G_F (ψ̄ψ)(ψ̄ψ),  [G_F] = mass⁻²
  breaks near G_F^(-1/2) ≈ 293 GeV — and the W boson appeared at 80 GeV.
  Same disease, known cure. Gravity's breakdown scale is 10¹⁹ GeV.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Stage and the Actor"
          theme="emerald"
          description={
            <p>
              Step through three regimes: a quantum field on a rigid grid, a grid that curves
              but stays fixed, and a grid that is itself one of the things in superposition.
              Watch what quantum mechanics was silently leaning on.
            </p>
          }
        />
        <TwoRulebooks />
        <DeepDive title="The Problem of Time" accentColor="emerald">
          <p>
            Every sentence in quantum mechanics smuggles in a background. A state is defined on a
            slice of constant time. Evolution is generated by a Hamiltonian that pushes the state
            forward in that time. A particle&rsquo;s energy is how fast its phase turns against
            that clock. Two operators commute when they are attached to points at spacelike
            separation, which presumes you already know which separations are spacelike. Remove
            the fixed spacetime and each of those definitions has nothing left to refer to.
          </p>
          <p>
            General relativity removes it. The theory&rsquo;s Hamiltonian does not generate
            evolution in a physical time, because relabelling the time coordinate is a gauge
            transformation and no observable can depend on it. What you get instead is a
            constraint: on physical states, the Hamiltonian gives zero. There is no evolution
            equation for the universe as a whole, only a condition that the state must satisfy.
            This is the Wheeler-DeWitt equation, and the puzzle of how a static equation can
            describe a world in which things visibly happen has been called the problem of time
            since the 1960s.
          </p>
          <p>
            The going answer is that time was never fundamental. Physical questions are
            relational: not &ldquo;what is the field doing at time seven&rdquo; but &ldquo;what
            is this field doing when that one reads seven&rdquo;. One subsystem plays the clock,
            and the correlations between subsystems carry everything observable. It sounds like a
            philosophical retreat, but it is a technical requirement, and it is the reason the
            theory in this module is built out of graphs rather than out of fields on a grid. A
            graph has no coordinates for a diffeomorphism to move around. Only its combinatorics
            survive, and only what survives can be physical.
          </p>
          <Formalism>
            <MathText>{`General relativity is a fully constrained system: its Hamiltonian is a sum
of constraints, so "evolution" is gauge.

  Gauss:            G_i |ψ⟩ = 0     internal SU(2) rotations
  Spatial diffeos:  V_a |ψ⟩ = 0     ⟹ only the graph's combinatorics matter
  Hamiltonian:      H  |ψ⟩ = 0     ⟹ the Wheeler-DeWitt equation, no ∂/∂t

Quantum mechanics, by contrast, is built on

  i ħ ∂|ψ⟩/∂t = H |ψ⟩         with t a label on a fixed background,
  [φ(x), φ(y)] = 0 for (x−y) spacelike,   which presumes a fixed metric.

The way out: relational observables. Instead of φ(t), use the value of φ
where a second field T takes the value τ, which is invariant under
relabelling the coordinates:

  Φ(τ) := φ evaluated on the surface T = τ

Nothing evolves in an external time; correlations between the parts of the
system are all there is, and they are enough.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Below about a Planck length, a probe sharp enough to resolve a distance collapses into a black hole.</li>
          <li>Gravity&rsquo;s loop expansion needs a new unmeasured constant at every order, so it stops predicting.</li>
          <li>Non-renormalisable means incomplete, not wrong: Fermi&rsquo;s theory of beta decay had the same disease.</li>
          <li>Quantum theory needs a fixed stage; general relativity makes the stage one of the variables.</li>
        </ul>
      </SummaryCard>
    </LoopQuantumGravityPageLayout>
  );
}
