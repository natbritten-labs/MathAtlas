import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Relativity/shared/DemoSection';
import { MichelsonDemo } from '@/components/Relativity/Light/MichelsonDemo';
import { LightClockDemo } from '@/components/Relativity/Light/LightClockDemo';
import { VelocityAddition } from '@/components/Relativity/Light/VelocityAddition';

export const metadata: Metadata = {
  title: 'The Speed of Light | Relativity | MathAtlas',
  description:
    'Turn the Michelson–Morley interferometer against its real 1887 readings, see why moving light clocks must run slow and shrink, and add speeds that never pass light.',
};

export default function SpeedOfLightPage() {
  return (
    <RelativityPageLayout slug="speed-of-light">
      <PageHeader title="The Speed of Light" theme="amber">
        <p>
          Run after a sound and it seems slower. Run after a flash of light and nothing changes: it still leaves you at 299,792,458 metres a second. That one stubborn fact, taken seriously, remakes time and space.
        </p>
      </PageHeader>

      <DemoSection title="The Wind That Was Not There" try="Drag the grip to turn the stone slab, and compare the pattern you would expect with the readings taken in 1887." demo={<MichelsonDemo />} minHeight={1000}>
        <Prose>
          In the 1880s light was thought to be a wave in a medium, the ether, filling all of space. The Earth moves through space at 30 kilometres a second, so an ether wind should blow through every laboratory, and light should take a little
          longer to go there and back along the wind than across it. Albert Michelson and Edward Morley floated a stone slab on mercury in Cleveland, Ohio, and turned it slowly while watching the interference of two beams at right angles.
        </Prose>
        <Prose>
          The pattern hardly moved. Modern versions compare lasers in turning cavities, and limit any difference in the speed of light between two directions to about one part in 10<sup>18</sup> (Moritz Nagel and colleagues, 2015).
        </Prose>
      </DemoSection>

      <DemoSection title="A Clock Made of Light" try="Set the clocks moving and see them disagree. Then drag the front mirror of the lowest clock until the two moving clocks tick together." demo={<LightClockDemo />} minHeight={820}>
        <Prose>
          In 1905 Albert Einstein kept two statements: the laws of physics are the same for everyone who moves steadily, and light in empty space has one speed for all of them. Then a pulse bouncing between two mirrors is an honest clock, and one
          that flies past has farther to go between ticks.
        </Prose>
        <TheoremProof
          kind="Theorem"
          name="Time dilation"
          accent="amber"
          statement={<>A clock moving at speed v takes γ times as long between ticks as the same clock at rest, where γ = 1/√(1 − v²/c²).</>}
        >
          <p>
            Let the mirrors be L apart, across the motion. At rest a tick takes T = 2L/c. If the moving clock takes T′, then in half that time the pulse goes along the slanted side of a right triangle with legs L and vT′/2. Its speed is still c, so
            (cT′/2)² = L² + (vT′/2)². Hence T′² (c² − v²) = 4L², and T′ = T/√(1 − v²/c²).
          </p>
        </TheoremProof>
        <Prose>
          Turn the clock to lie along the motion. The pulse now chases the front mirror and meets the back one: a round trip of L/(c − v) + L/(c + v) = γ² · 2L/c, too long by a factor γ. The two clocks can only agree if lengths along the motion
          are divided by γ.
        </Prose>
      </DemoSection>

      <DemoSection title="Adding Speeds" try="Launch a few more ships, then drag along the lowest scale to climb aboard one of them." demo={<VelocityAddition />} minHeight={820}>
        <Formula>
          speed of w on top of v = (v + w) / (1 + vw/c²)
        </Formula>
        <Prose>
          At everyday speeds the denominator is 1 to within rounding, and speeds simply add. Put w = c and the answer is c whatever v is. Hippolyte Fizeau had measured the rule in 1851, half a century early: light in flowing water is carried
          along by only part of the water’s speed, just as this formula says.
        </Prose>
        <DeepDive title="Rapidity, the quantity that does add" accentColor="amber">
          <p>
            Define the rapidity of a speed v by tanh η = v/c. The addition formula for the hyperbolic tangent, tanh(a + b) = (tanh a + tanh b)/(1 + tanh a tanh b), is exactly the rule above, so rapidities add like ordinary numbers. The speed of
            light sits at infinite rapidity: however many equal steps you take, it is as far away as before.
          </p>
          <p>
            Rapidity is an angle in the geometry of spacetime, in the sense in which slopes are awkward to add but the angles of slopes are not. See <ModuleLink href="/hyperbolic-geometry">Hyperbolic Geometry</ModuleLink>: the space of all
            possible velocities, measured by rapidity, is the hyperbolic one.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>No experiment has found a direction or a state of motion in which light in empty space goes faster or slower.</li>
          <li>If light has one speed for everyone, a moving clock runs slow by γ and a moving ruler is short by γ.</li>
          <li>Speeds combine as (v + w)/(1 + vw/c²), which never exceeds c. Rapidities simply add.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/relativity/lorentz" className={LINK}>
            Lorentz Transformations
          </Link>{' '}
          for both effects in one rule, <ModuleLink href="/waves-and-optics">Waves and Optics</ModuleLink> for interference, and <ModuleLink href="/electromagnetism">Electromagnetism</ModuleLink> for why light has a speed at all.
        </p>
      </SummaryCard>
    </RelativityPageLayout>
  );
}
