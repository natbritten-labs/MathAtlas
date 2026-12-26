import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FunctionalAnalysisPageLayout } from '@/components/FunctionalAnalysis/FunctionalAnalysisPageLayout';
import { DemoSection, Prose } from '@/components/FunctionalAnalysis/shared/DemoSection';
import { HearOperatorDemo } from '@/components/FunctionalAnalysis/Spectrum/HearOperatorDemo';
import { MultiplierDemo } from '@/components/FunctionalAnalysis/Spectrum/MultiplierDemo';
import { GrowingBoxDemo } from '@/components/FunctionalAnalysis/Spectrum/GrowingBoxDemo';
import { ButterflyDemo } from '@/components/FunctionalAnalysis/Spectrum/ButterflyDemo';

export const metadata: Metadata = {
  title: 'The Spectrum | Functional Analysis | MathAtlas',
  description:
    'Hear an operator, watch separate levels run together into bands, and explore Hofstadter’s butterfly. What becomes of eigenvalues in infinite dimensions.',
};

export default function TheSpectrumPage() {
  return (
    <FunctionalAnalysisPageLayout slug="the-spectrum">
      <PageHeader title="The Spectrum" theme="fuchsia">
        <p>Strike a bell and it answers with a few tones of its own. Those tones are a list of numbers that belong to an operator. In infinite dimensions the list can turn into a solid band, or into dust, and then we need a better word than “eigenvalue”.</p>
      </PageHeader>

      <DemoSection title="Hear an Operator" try="Draw how the string’s weight is spread, pluck it, and listen. Then play the tones one at a time." demo={<HearOperatorDemo />} minHeight={1200}>
        <Prose>A string moves in many ways at once, but some shapes keep their form and only swing up and down. They are eigenfunctions: the operator does nothing to them but multiply by a number. The numbers give the pitches. Change the weight of the string and you change the operator, and you can hear that you did.</Prose>
      </DemoSection>

      <DemoSection title="Spectrum Without Eigenvectors" try="Draw a function to multiply by. Level off a stretch of it and watch an eigenvalue appear." demo={<MultiplierDemo />} minHeight={1100}>
        <Prose>Multiply every function by a fixed one, <em>m</em>. When is some <em>f</em> only scaled, <em>mf</em> = λ<em>f</em>? Only if <em>f</em> is 0 wherever <em>m</em> differs from λ. If <em>m</em> climbs steadily there is no such <em>f</em>, so there are no eigenvalues at all. Yet for heights that <em>m</em> takes, something is clearly going on.</Prose>
        <Prose>The right question is not “is there an eigenvector?” but “can <em>T</em> − λ be undone?”. The spectrum of <em>T</em> is the set of all λ for which <em>T</em> − λ has no bounded inverse. For matrices it is the set of eigenvalues, and in infinite dimensions there can be more.</Prose>
        <TheoremProof name="where the spectrum can be" accent="fuchsia" statement={<>For a bounded operator <em>T</em> on a Banach space, the spectrum is a closed set, and every λ in it has |λ| ≤ ‖<em>T</em>‖.</>}>
          <p>If ‖<em>A</em>‖ is less than 1, the sum 1 + <em>A</em> + <em>A</em><sup>2</sup> + … is a walk whose steps have finite total length, so it converges to an operator <em>S</em>. Multiplying out gives (1 − <em>A</em>)<em>S</em> = <em>S</em>(1 − <em>A</em>) = 1. So 1 − <em>A</em> can be undone.</p>
          <p>If |λ| is more than ‖<em>T</em>‖, take <em>A</em> = <em>T</em> ⁄ λ. Then λ − <em>T</em> = λ(1 − <em>A</em>) can be undone, so λ isn’t in the spectrum.</p>
          <p>If λ isn’t in the spectrum, let <em>R</em> be the inverse of <em>T</em> − λ. For a nearby μ, <em>T</em> − μ = (<em>T</em> − λ)(1 − (μ − λ)<em>R</em>), and as soon as |μ − λ| ‖<em>R</em>‖ is less than 1 both factors can be undone. So everything near λ is outside the spectrum too, which means that the spectrum is closed.</p>
        </TheoremProof>
        <Prose>When complex numbers are allowed, the spectrum of a bounded operator on a Banach space other than 0 is never empty. The proof runs through complex analysis: without spectrum the inverse of <em>T</em> − λ would be a bounded function of λ on the whole plane with a derivative everywhere, and those are all constant. Far from 0 this inverse shrinks to nothing, so the constant would be 0, and 0 is no inverse of anything.</Prose>
      </DemoSection>

      <DemoSection title="Pull the Walls Apart" try="Choose a landscape and lengthen the box. Which levels stay put, and which run together?" demo={<GrowingBoxDemo />} minHeight={1050}>
        <Prose>Put a wave in a box and it has separate levels, one eigenvalue each. Lengthen the box and the levels crowd. With no walls at all, stretches of them fuse into continuous spectrum, which no eigenvector accounts for. Other levels don’t care about walls: a wave caught in a dip stays there.</Prose>
        <Formula>whole spectrum = levels that stay + bands that fill up</Formula>
        <Prose>In a crystal the bands are separated by gaps, and an electron can’t have an energy in a gap. Whether the electrons of a solid fill a band to the brim or only partly decides, roughly, whether it insulates or conducts.</Prose>
      </DemoSection>

      <DemoSection title="The Butterfly" try="Move the field through the fractions. Count the bands, then look for small copies of the whole." demo={<ButterflyDemo />} minHeight={1150}>
        <Prose>Put the crystal in a magnetic field and the bands split according to arithmetic. If the field is the fraction <em>p</em> ⁄ <em>q</em>, there are <em>q</em> bands. If it is irrational, what remains is a Cantor set. Mark Kac offered ten martinis for a proof, Barry Simon passed the offer on, and the problem kept the name. Artur Avila and Svetlana Jitomirskaya solved it in a paper published in 2009.</Prose>
        <Prose>So the spectrum of one simple operator may be a list of points, a few solid bands, or a closed set with gaps everywhere, and it may change from one to the next with the last digit of a parameter.</Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>The spectrum of <em>T</em> is the set of λ for which <em>T</em> − λ can’t be undone. It contains the eigenvalues, and in infinite dimensions often much more.</li>
          <li>It is closed, and for a bounded operator it lies within the distance ‖<em>T</em>‖ of 0.</li>
          <li>Levels in a box run together into bands as the box grows. Values in a band have almost-eigenvectors, though no true ones need exist.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/linear-algebra/eigenvectors">Eigenvectors</ModuleLink> for the finite case, <ModuleLink href="/quantum-mechanics/from-atoms-to-solids">From Atoms to Solids</ModuleLink> for bands in crystals, <ModuleLink href="/quantum-mechanics/trapped-particles">Trapped Particles</ModuleLink> for levels in a box, and <ModuleLink href="/measure-theory/cantor-set">The Cantor Set</ModuleLink> for sets full of gaps.
        </p>
      </SummaryCard>
    </FunctionalAnalysisPageLayout>
  );
}
