import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FunctionalAnalysisPageLayout } from '@/components/FunctionalAnalysis/FunctionalAnalysisPageLayout';
import { DemoSection, Prose } from '@/components/FunctionalAnalysis/shared/DemoSection';
import { PacketDemo } from '@/components/FunctionalAnalysis/Quantum/PacketDemo';
import { BoundaryDemo } from '@/components/FunctionalAnalysis/Quantum/BoundaryDemo';
import { TraceDemo } from '@/components/FunctionalAnalysis/Quantum/TraceDemo';

export const metadata: Metadata = {
  title: 'The Language of Quantum Mechanics | Functional Analysis | MathAtlas',
  description:
    'Why position has no eigenvectors, why boundary conditions decide what momentum is, and why quantum mechanics can’t be done with finite matrices.',
};

export default function TheLanguageOfQuantumMechanicsPage() {
  return (
    <FunctionalAnalysisPageLayout slug="the-language-of-quantum-mechanics">
      <PageHeader title="The Language of Quantum Mechanics" theme="fuchsia">
        <p>By 1926 there were two theories of the atom, one made of endless matrices and one made of waves. They gave the same answers, and nobody could quite say why. Between 1927 and 1932 John von Neumann settled it: they are one theory, about operators on one Hilbert space.</p>
      </PageHeader>

      <DemoSection title="Position Has No Eigenvector" try="Squeeze the packet as far as it goes. Then spread it out as far as it goes." demo={<PacketDemo />} minHeight={1150}>
        <Prose>A state is a vector of length 1, and what can be measured is a self-adjoint operator. The possible results are the points of its spectrum. For position, which multiplies by <em>x</em>, the spectrum is the whole line, and an eigenvector would have to be 0 except at one point. Such a function has length 0. So a particle is never exactly at a place, only as nearly as you like.</Prose>
        <TheoremProof kind="Proposition" name="the price of being nearly there" accent="fuchsia" statement={<>For a smooth ψ of length 1 that dies away fast enough, and any numbers <em>a</em> and <em>p</em>, ‖(<em>X</em> − <em>a</em>)ψ‖ · ‖(<em>P</em> − <em>p</em>)ψ‖ ≥ ħ ⁄ 2.</>}>
          <p>Let <em>A</em> = <em>X</em> − <em>a</em> and <em>B</em> = <em>P</em> − <em>p</em>. Subtracting numbers changes no commutator, so <em>AB</em> − <em>BA</em> = <em>XP</em> − <em>PX</em> = iħ. Hence</p>
          <Formula>iħ = ⟨(<em>AB</em> − <em>BA</em>)ψ, ψ⟩ = ⟨<em>B</em>ψ, <em>A</em>ψ⟩ − ⟨<em>A</em>ψ, <em>B</em>ψ⟩.</Formula>
          <p>The two terms on the right are complex conjugates of each other, so the difference is at most 2|⟨<em>A</em>ψ, <em>B</em>ψ⟩| in size. By Cauchy–Schwarz that is at most 2‖<em>A</em>ψ‖ ‖<em>B</em>ψ‖.</p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="The Ends Decide" try="Let the wave slide out at one end. Turn θ and watch the allowed momenta move. Then hold the ends at 0." demo={<BoundaryDemo />} minHeight={1200}>
        <Prose>On an interval, momentum is −iħ d ⁄ d<em>x</em>, and the formula is only half of the definition. What happens at the ends is the other half. Physicists’ textbooks ask that ⟨<em>Pf</em>, <em>g</em>⟩ = ⟨<em>f</em>, <em>Pg</em>⟩. An operator that passes is called symmetric, and that isn’t enough. It has to be self-adjoint, which means that its domain is exactly as large as its adjoint’s.</Prose>
        <Prose>A theorem of Marshall Stone says why it matters. Self-adjoint operators are just the ones that generate a motion that keeps all lengths and can run for ever, both ways. For the wave held at 0 at both ends, nothing says what should happen when it arrives. For the wave with joined ends each angle θ is an answer, a different one each time.</Prose>
        <DeepDive title="The same formula, different physics" accentColor="fuchsia">
          <p>The angle θ isn’t a trick. A charged particle on a ring with a magnetic field through the hole behaves this way, and θ is set by the field, although the particle never touches it. That is the effect described by Yakir Aharonov and David Bohm in 1959. In general a symmetric operator may have one self-adjoint extension, many, or none. On a half-line momentum has none: a wave that slides into the wall has nowhere to go.</p>
          <p>For energy, Tosio Kato proved in 1951 that atoms cause no such trouble. With electric forces between any number of electrons and nuclei, there is just one self-adjoint energy operator, so the equation of Erwin Schrödinger fixes the future.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Rule No Matrices Obey" try="Try to make the whole diagonal 1. Tap cells, add rows, or start from random matrices." demo={<TraceDemo />} minHeight={1150}>
        <Prose>Quantum mechanics rests on one rule, <em>XP</em> − <em>PX</em> = iħ. For finite matrices it is impossible, because the diagonal of <em>XP</em> − <em>PX</em> always adds up to 0. In infinite dimensions there is no such sum, but still no way to do it with bounded operators.</Prose>
        <TheoremProof name="Wintner and Wielandt" accent="fuchsia" statement={<>There are no bounded operators <em>A</em> and <em>B</em> on a normed space, other than the zero space, with <em>AB</em> − <em>BA</em> = 1.</>}>
          <p>This is the proof Helmut Wielandt gave in 1949; Aurel Wintner had another in 1947. Suppose there were such <em>A</em> and <em>B</em>. Then for every <em>n</em> ≥ 1</p>
          <Formula><em>AB</em><sup><em>n</em></sup> − <em>B</em><sup><em>n</em></sup><em>A</em> = <em>nB</em><sup><em>n</em>−1</sup>.</Formula>
          <p>For <em>n</em> = 1 it is the assumption. If it holds for <em>n</em>, then <em>AB</em><sup><em>n</em>+1</sup> − <em>B</em><sup><em>n</em>+1</sup><em>A</em> = (<em>AB</em><sup><em>n</em></sup> − <em>B</em><sup><em>n</em></sup><em>A</em>)<em>B</em> + <em>B</em><sup><em>n</em></sup>(<em>AB</em> − <em>BA</em>) = <em>nB</em><sup><em>n</em></sup> + <em>B</em><sup><em>n</em></sup>, which is the claim for <em>n</em> + 1.</p>
          <p>Taking norms, <em>n</em>‖<em>B</em><sup><em>n</em>−1</sup>‖ ≤ 2‖<em>A</em>‖ ‖<em>B</em>‖ ‖<em>B</em><sup><em>n</em>−1</sup>‖. If <em>B</em><sup><em>n</em>−1</sup> were never 0, we would have <em>n</em> ≤ 2‖<em>A</em>‖ ‖<em>B</em>‖ for all <em>n</em>, which is absurd. So some power of <em>B</em> is 0. But if <em>B</em><sup><em>n</em></sup> = 0 then the formula gives <em>B</em><sup><em>n</em>−1</sup> = 0, and going down step by step we reach <em>B</em><sup>0</sup> = 1 = 0.</p>
        </TheoremProof>
        <Prose>So position and momentum can’t both be bounded, and unbounded operators, with all the care they need, aren’t a nuisance that a cleverer theory could avoid.</Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>States are vectors of length 1, observables are self-adjoint operators, and possible results are points of the spectrum. Position and momentum have no eigenvectors.</li>
          <li>A formula isn’t yet an operator. The rule at the ends decides whether it is self-adjoint, and what its spectrum is.</li>
          <li>No finite matrices and no bounded operators obey <em>XP</em> − <em>PX</em> = iħ.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/quantum-mechanics/position-and-momentum">Position and Momentum</ModuleLink> for the physics, <ModuleLink href="/fourier/uncertainty-principle">The Uncertainty Principle</ModuleLink> for sound, <ModuleLink href="/quantum-mechanics/the-schrodinger-equation">The Schrödinger Equation</ModuleLink> for motion, and <ModuleLink href="/quantum-mechanics/the-harmonic-oscillator">The Harmonic Oscillator</ModuleLink> for the matrices of the last demo.
        </p>
      </SummaryCard>
    </FunctionalAnalysisPageLayout>
  );
}
