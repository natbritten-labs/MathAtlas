import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/Fractals/shared/DemoSection';
import { LorenzAttractor3D } from '@/components/Fractals/Lorenz/LorenzAttractor3D';
import { ForecastHorizon } from '@/components/Fractals/Lorenz/ForecastHorizon';
import { PeakToPeak } from '@/components/Fractals/Lorenz/PeakToPeak';

export default function LorenzPage() {
  return (
    <FractalsPageLayout slug="lorenz">
      <PageHeader title="The Lorenz Attractor" theme="teal">
        <p>
          In the winter of 1961 the meteorologist Edward Lorenz restarted a computer weather model from numbers on a printout. The printout said 0.506. The machine’s memory had held 0.506127. Within two months of simulated weather the new run had nothing in common with the old one.
        </p>
      </PageHeader>

      <DemoSection title="The Butterfly" try="Turn it, then add a second start and press play." demo={<LorenzAttractor3D />} minHeight={950}>
        <Prose>Lorenz boiled the effect down to three equations, taken from a model of air that is heated from below and cooled from above:</Prose>
        <Formula>x′ = σ(y − x),  y′ = x(ρ − z) − y,  z′ = xy − βz</Formula>
        <Prose>
          Roughly, x is how fast the air turns over, and y and z describe how the temperature differs from place to place. He published them in 1963 with σ = 10, ρ = 28 and β = 8/3. As a model of real air they are too simple to trust at ρ = 28. As an example of what
          equations can do, they changed the subject.
        </Prose>
        <Prose>
          The paper thanks “Miss Ellen Fetter for handling the many numerical computations”. Fetter ran and programmed the Royal McBee LGP-30, a computer the size of a desk, and plotted the results with Lorenz. Margaret Hamilton had done the job before that, from 1959. She went on to
          lead the team that wrote the flight software for Apollo.
        </Prose>
        <TheoremProof
          kind="Theorem"
          name="no room to spare"
          statement={<>Under the Lorenz equations every region of space shrinks in volume by the factor e<sup>−(σ + 1 + β)t</sup>. So whatever the orbits settle to has volume zero.</>}
        >
          <p>
            The rate at which a flow swells or shrinks volume at a point is the sum of the slopes of each velocity in its own direction (its divergence). Here x′ changes with x at the rate −σ, y′ with y at −1, and z′ with z at −β. The sum is −(σ + 1 + β), the same
            everywhere, so every volume V obeys V′ = −(σ + 1 + β)V.
          </p>
          <p>
            With Lorenz’s numbers that is a factor of about a million in every unit of time. All orbits enter a large ball and stay in it, and the set they settle to lies inside the shrinking images of that ball, so its volume is zero.
          </p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="How Long Does a Forecast Last?" try="Make the starting error ten times smaller, again and again." demo={<ForecastHorizon />} minHeight={900}>
        <Prose>
          The distance between two nearby orbits grows on average like e<sup>0.9056·t</sup>. The number in the exponent is the largest Lyapunov exponent. Exponential growth means that every extra correct digit in the starting data buys the same extra time, about 2.5
          units, and no amount of care buys much.
        </Prose>
        <Prose>
          This does not say that the climate of the system is unknowable. Both runs trace the same butterfly and spend the same share of time on each wing in the long run. The weather is lost, and the averages are not.
        </Prose>
        <DeepDive title="Can a computed orbit be trusted at all?" accentColor="teal">
          <p>
            After the rose line the computed orbit is not the one that starts at the given point. For long stretches it is close to <em>some</em> true orbit, one with a slightly different start. That is called shadowing, and it has been checked with rigorous error bounds for
            particular runs. It is not guaranteed for ever, and it does not tell you which start you are looking at.
          </p>
          <p>
            Is the butterfly itself real, or could it be a very long loop that the computer never closes? Stephen Smale put that on his list of problems for the next century in 1998. Warwick Tucker settled it in a proof announced in 1999 and published in 2002: the attractor exists, it is strange, and it
            survives small changes in the equations. His proof used a computer, with intervals in place of rounded numbers so that no error could slip through.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="One Peak Decides the Next" try="Step through the first peaks, then plot more of them." demo={<PeakToPeak />} minHeight={950}>
        <Prose>
          Lorenz looked for order and found it in one variable. Write down each greatest height of z and plot it against the one that follows. The points line up along a tent, so the whole flow in three dimensions behaves almost like a rule for one number, x → f(x), the same kind of
          rule as the <LessonLink slug="bifurcation">logistic map</LessonLink>.
        </Prose>
        <Prose>
          If the points lay exactly on a curve with slope steeper than 1 on both sides, no loop of peaks could attract its neighbours. That was Lorenz’s argument in 1963 that the motion does not settle into a cycle. He was careful to say that it was not a proof.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Three simple equations, with no chance in them, give motion that never repeats and cannot be forecast far ahead.</li>
          <li>Errors grow by a steady factor per unit of time, so each extra digit buys the same short extension.</li>
          <li>Volumes shrink to nothing, yet the orbits do not come to rest: they settle on a set with no volume.</li>
          <li>Computed orbits stop being the true ones after a while. The attractor itself was proved to exist by Tucker.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/diff-equations/lorenz">The Lorenz Equations</ModuleLink> for where the equations come from and for Tucker’s proof, <ModuleLink href="/classical-mechanics/chaos">Chaos</ModuleLink> in a double pendulum, <ModuleLink href="/chaos/forecasting-the-weather">Fifty Tomorrows</ModuleLink> for what it means for weather forecasts, and <LessonLink slug="attractors">Strange Attractors</LessonLink> for its relatives.
        </p>
      </SummaryCard>
    </FractalsPageLayout>
  );
}
