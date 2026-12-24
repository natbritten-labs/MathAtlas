import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { QuantumMechanicsPageLayout } from '@/components/QuantumMechanics/QuantumMechanicsPageLayout';
import { DemoSection, LINK, Prose } from '@/components/QuantumMechanics/shared/DemoSection';
import { LooksDemo } from '@/components/QuantumMechanics/Measurement/LooksDemo';
import { BornDemo } from '@/components/QuantumMechanics/Measurement/BornDemo';
import { ZenoDemo } from '@/components/QuantumMechanics/Measurement/ZenoDemo';

export const metadata: Metadata = {
  title: 'Measurement | Quantum Mechanics | MathAtlas',
  description:
    'Look at an electron’s wave and watch what the look does to it, check averages and spreads over thousands of runs, and hold atoms still by checking on them.',
};

export default function MeasurementPage() {
  return (
    <QuantumMechanicsPageLayout slug="measurement">
      <PageHeader title="Measurement" theme="emerald">
        <p>
          Left alone, a wave changes smoothly and predictably. A measurement gives one result, chosen by chance, and afterwards the wave to use for predictions is a different one. Here a measurement means any instrument that leaves a record, whether or not anyone reads it.
        </p>
      </PageHeader>

      <DemoSection title="What a Look Does" try="Let the wave spread, then look. Look twice quickly, and then wait a while and look again." demo={<LooksDemo />} minHeight={940}>
        <Prose>
          Each look draws a place at random, with chances given by |ψ|². After it, predictions about later looks come out right only if the wave is replaced by a narrow one around the place that was found. This is often called the collapse of the wave function. Whether something physical happens at that moment, or only our description changes, is one of the open questions of <Link className={LINK} href="/quantum-mechanics/the-classical-world">The Classical World</Link>.
        </Prose>
      </DemoSection>

      <DemoSection title="Averages and Spreads" try="Set the shares of four levels, then measure thousands of electrons prepared the same way." demo={<BornDemo />} minHeight={860}>
        <Prose>
          Max Born proposed in 1926 that the wave gives chances. In general, every measurable quantity A has its own set of special states, its eigenstates, on each of which it has a definite value a<sub>n</sub>. Write the wave as a sum of them, ψ = Σ c<sub>n</sub>ψ<sub>n</sub>. Then the result is a<sub>n</sub> with probability |c<sub>n</sub>|², and over many runs
        </Prose>
        <Formula>
          ⟨A⟩ = Σ a<sub>n</sub> |c<sub>n</sub>|²,&nbsp; ΔA² = ⟨A²⟩ − ⟨A⟩²
        </Formula>
        <DeepDive title="Why the values are real and the states perpendicular" accentColor="emerald">
          <TheoremProof
            kind="Theorem"
            name="Definite values"
            accent="emerald"
            statement={<>Let A satisfy ⟨φ|Aψ⟩ = ⟨Aφ|ψ⟩ for all states. Then its eigenvalues are real, eigenstates with different eigenvalues are perpendicular, and ΔA = 0 only in an eigenstate.</>}
          >
            <p>
              If Aψ = aψ with ψ of size 1, then a = ⟨ψ|Aψ⟩ = ⟨Aψ|ψ⟩ = a*, so a is real. If also Aφ = bφ, then b⟨φ|ψ⟩ = ⟨Aφ|ψ⟩ = ⟨φ|Aψ⟩ = a⟨φ|ψ⟩, so ⟨φ|ψ⟩ = 0 unless a = b.
            </p>
            <p>
              Finally ΔA² = ⟨(A − ⟨A⟩)²⟩ is the squared size of (A − ⟨A⟩)ψ. It is zero only if that vector is zero, which says Aψ = ⟨A⟩ψ. ∎
            </p>
          </TheoremProof>
          <p>
            Such operators are the infinite version of symmetric matrices, whose perpendicular axes appear in <ModuleLink href="/linear-algebra/symmetric-matrices">Symmetric Matrices</ModuleLink>. For a state of two levels the same rule is worked out in <ModuleLink href="/quantum/superposition">Quantum Computing</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Watching a Jump" try="Raise the number of looks and see fewer atoms complete the jump." demo={<ZenoDemo />} minHeight={920}>
        <Prose>
          Radio waves of the right frequency carry an atom smoothly from one level to another. If its level is checked on the way, each check sets it back to one level or the other. This is called the quantum Zeno effect, after the Greek philosopher who argued that an arrow in flight is at rest at every instant. Baidyanath Misra and George Sudarshan gave it the name in 1977.
        </Prose>
        <Prose>
          The check in the experiment of 1990 was a pulse of laser light that made ions in level 1 glow and left ions in level 2 dark. No one had to watch the glow: the light alone was enough. Physicists have since argued about how to describe the result. The measured numbers can also be worked out with no collapse at all, by including the laser light in the Schrödinger equation.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>The Born rule gives the chance of each result. The result of a single run cannot be predicted from ψ.</li>
          <li>After an ideal measurement the state is one that would give the same result again if measured at once. A measurement that absorbs the particle leaves nothing to ask.</li>
          <li>An average can fall where no single result ever does. The spread is a property of the state, and more careful instruments do not shrink it.</li>
          <li>Checking often enough on a system that is slowly changing can hold it still.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <Link className={LINK} href="/quantum-mechanics/spin">Spin</Link>, where the results are only ever two, and <Link className={LINK} href="/quantum-mechanics/position-and-momentum">Position and Momentum</Link>.
        </p>
      </SummaryCard>
    </QuantumMechanicsPageLayout>
  );
}
