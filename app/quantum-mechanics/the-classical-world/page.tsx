import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { QuantumMechanicsPageLayout } from '@/components/QuantumMechanics/QuantumMechanicsPageLayout';
import { DemoSection, LINK, Prose } from '@/components/QuantumMechanics/shared/DemoSection';
import { NewtonDemo } from '@/components/QuantumMechanics/Classical/NewtonDemo';
import { CatDemo } from '@/components/QuantumMechanics/Classical/CatDemo';
import { RecordsDemo } from '@/components/QuantumMechanics/Classical/RecordsDemo';
import { DustDemo } from '@/components/QuantumMechanics/Classical/DustDemo';

export const metadata: Metadata = {
  title: 'The Classical World | Quantum Mechanics | MathAtlas',
  description:
    'Race a wave against a ball that obeys Newton, watch a superposition lose its interference to its surroundings, and see what the interpretations of quantum mechanics agree and disagree on.',
};

export default function ClassicalWorldPage() {
  return (
    <QuantumMechanicsPageLayout slug="the-classical-world">
      <PageHeader title="The Classical World" theme="emerald">
        <p>
          Atoms obey the Schrödinger equation, and a cricket ball is made of atoms. Yet nobody has seen a cricket ball interfere. Two calculations go a long way towards explaining why. What they leave open is still argued over.
        </p>
      </PageHeader>

      <DemoSection title="Where Newton’s Law Comes From" try="Let it run for a few swings, then change the mass." demo={<NewtonDemo />} minHeight={860}>
        <Prose>
          Paul Ehrenfest showed in 1927 that the average position and momentum of any wave obey a law very like Newton’s:
        </Prose>
        <Formula>d⟨x⟩/dt = ⟨p⟩/m,&nbsp;&nbsp; d⟨p⟩/dt = ⟨−V′(x)⟩</Formula>
        <Prose>
          The difference is small on paper. A ball feels the force at the place where it is, while a wave feels the average of the force over everywhere it reaches. If the wave is narrow the two are the same and the average follows Newton. If it is wide they are not.
        </Prose>
        <DeepDive title="Proof of Ehrenfest’s theorem" accentColor="emerald">
          <TheoremProof
            kind="Theorem"
            name="Ehrenfest, 1927"
            accent="emerald"
            statement={<>If iħ ∂ψ/∂t = Hψ with H = p²/2m + V(x), then d⟨x⟩/dt = ⟨p⟩/m and d⟨p⟩/dt = −⟨V′(x)⟩.</>}
          >
            <p>
              For any fixed operator A, differentiate ⟨A⟩ = ⟨ψ, Aψ⟩ and use the equation for each ψ. Since H is self-adjoint, d⟨A⟩/dt = (i/ħ)⟨HA − AH⟩.
            </p>
            <p>
              Take A = x. V commutes with x, and p²x − xp² = p(px − xp) + (px − xp)p = −2iħp. So d⟨x⟩/dt = (i/ħ)(−2iħ/2m)⟨p⟩ = ⟨p⟩/m.
            </p>
            <p>
              Take A = p = −iħ d/dx. p² commutes with p, and (Vp − pV)ψ = −iħVψ′ + iħ(Vψ)′ = iħV′ψ. So d⟨p⟩/dt = (i/ħ)(iħ)⟨V′⟩ = −⟨V′⟩. ∎
            </p>
          </TheoremProof>
          <p>
            When V is at most quadratic, ⟨V′(x)⟩ = V′(⟨x⟩) and the average follows Newton’s law exactly, however wide the wave is. That is why the packets in <Link className={LINK} href="/quantum-mechanics/the-harmonic-oscillator">The Harmonic Oscillator</Link> swing like a mass on a spring.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Cat" try="Let the surroundings learn a little, then more." demo={<CatDemo />} minHeight={920}>
        <Prose>
          Following an average is not enough. The Schrödinger equation also allows a heavy object to be in a sum of two states far apart. In 1935 Erwin Schrödinger made the point with a cat shut in a steel chamber with a Geiger counter, a trace of radioactive material and a flask of poison. After an hour the atom’s wave is part decayed and part not. If the equation holds for everything in the chamber, the state of the whole contains a living cat and a dead one. Schrödinger called the case ridiculous, and meant it as a problem to be answered.
        </Prose>
        <Prose>
          A sum of two states and an unknown one of the two make different predictions, because only the sum gives interference. The demo shows how one comes to look like the other when light and air scatter from the object.
        </Prose>
      </DemoSection>

      <DemoSection title="Who Kept the Record?" try="Move the time along with three spins, then with twenty." demo={<RecordsDemo />} minHeight={820}>
        <Prose>
          This loss of interference is called decoherence. Nothing outside the Schrödinger equation is needed for it. The object and its surroundings become entangled: their joint state is still a sum, but the interference no longer shows in the object alone. It would take a measurement on all of it together to bring it out.
        </Prose>
        <Prose>
          Entanglement between a few parts, kept free of this, is what a quantum computer works with, and decoherence is its main enemy: see <ModuleLink href="/quantum/entanglement">Entanglement</ModuleLink>.
        </Prose>
      </DemoSection>

      <DemoSection title="How Long Does It Last?" try="Shrink the object, then take it out of the air." demo={<DustDemo />} minHeight={840}>
        <Prose>
          For anything large enough to see, interference between places a noticeable distance apart is gone sooner than any instrument could check. For small things kept cold and in a vacuum it can last. In January 2026 a group in Vienna reported interference of clusters of 5,000 to 10,000 sodium atoms. The 2025 Nobel Prize in Physics went to John Clarke, Michel Devoret and John Martinis for showing tunnelling and separate energy levels in an electric circuit large enough to hold.
        </Prose>
        <DeepDive title="What is still debated" accentColor="emerald">
          <p>
            Decoherence explains why no interference is seen between a living cat and a dead one, and why position is so often what gets recorded. It does not say why one result is found and not the other. The calculation ends with two possibilities and their chances. People who agree on every step of it disagree about what that means.
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li><strong>Copenhagen views</strong>, after Niels Bohr and Werner Heisenberg, take results described in ordinary language as the starting point. The wave function is a tool for predicting them, and asking what it does unobserved goes beyond the theory. Critics ask where the line between system and apparatus falls.</li>
            <li><strong>Epistemic views</strong> hold that the state expresses someone’s knowledge or expectations, so that its sudden change on measurement is a change of information. Critics ask what the knowledge is about.</li>
            <li><strong>Many worlds</strong>, from Hugh Everett in 1957, keeps the Schrödinger equation for everything and lets all the results happen, each in its own branch. Critics ask what a chance means if everything happens.</li>
            <li><strong>Pilot-wave theory</strong>, from Louis de Broglie in 1927 and David Bohm in 1952, adds particles that always have positions and are guided by the wave. Critics point to its instant influence between distant particles, which cannot be used to send messages, and to the difficulty of fitting it to relativity.</li>
            <li><strong>Collapse theories</strong>, such as that of GianCarlo Ghirardi, Alberto Rimini and Tullio Weber in 1986, change the equation so that large superpositions end by themselves. They predict small differences from ordinary quantum mechanics, and experiments are looking for them. Critics ask for a reason for the added terms.</li>
          </ul>
          <p>
            In a survey of more than 1,100 researchers that <em>Nature</em> published in July 2025, 36% favoured Copenhagen views, 17% epistemic ones, 15% many worlds and 7% pilot waves. Asked whether there is a boundary between the quantum and classical worlds, 45% said yes and 45% no. A survey counts opinions and does not settle the question.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>The averages of a wave follow Newton’s law for as long as the wave is narrow compared with the scale on which the force changes.</li>
          <li>A superposition shows interference only while nothing else holds a record of which part is which.</li>
          <li>Air and light make such a record of a dust grain almost at once. Nobody has to look.</li>
          <li>Decoherence explains why interference disappears. Why one result is seen is where interpretations differ.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <Link className={LINK} href="/quantum-mechanics/measurement">Measurement</Link>, <ModuleLink href="/classical-mechanics/where-it-ends">where classical mechanics ends</ModuleLink>, <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for why records are easy to make and hard to erase.
        </p>
      </SummaryCard>
    </QuantumMechanicsPageLayout>
  );
}
