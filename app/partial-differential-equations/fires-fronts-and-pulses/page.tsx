import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PartialDifferentialEquationsPageLayout } from '@/components/PartialDifferentialEquations/PartialDifferentialEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/PartialDifferentialEquations/shared/Part';
import { LightFireDemo } from '@/components/PartialDifferentialEquations/Fires/LightFireDemo';
import { NerveDemo } from '@/components/PartialDifferentialEquations/Fires/NerveDemo';
import { SpiralsDemo } from '@/components/PartialDifferentialEquations/Fires/SpiralsDemo';

export const metadata: Metadata = {
  title: 'Fires, Fronts and Pulses | Partial Differential Equations | MathAtlas',
  description: 'Light a fire and time its front, break a wave into a spiral, and send a pulse down a nerve.',
};

export default function FiresFrontsAndPulsesPage() {
  return (
    <PartialDifferentialEquationsPageLayout slug="fires-fronts-and-pulses">
      <Opening title="Fires, Fronts and Pulses">
        A drop of ink spreads more and more slowly. A forest fire keeps its pace, and so does a rumour, an invading species and the pulse in your nerves. What keeps them going?
      </Opening>

      <Part title="Light a Fire" intro="Light the forest and compare the speed of the front with the forecast. Then plant damp wood, clear a gap, or let the wind blow." demo={<LightFireDemo />} minHeight={1250}>
        <Prose>
          Let u spread, and let it grow where there is some of it and room for more. Ronald Fisher wrote this equation down in 1937 for a useful gene that spreads through a population. In the same year Andrei Kolmogorov, Ivan Petrovsky and Nikolai Piskunov worked out its fronts.
        </Prose>
        <Formula>u<sub>t</sub> = D u<sub>xx</sub> + r u(1 − u)</Formula>
        <Fact kind="Theorem" name="The speed of the front">
          On a line, start with u = 1 on one half and u = 0 on the other. The place where u = ½ moves into the empty half, and its distance from the start divided by the time tends to 2√(rD).
        </Fact>
        <Prose>
          The front is pulled along by its thinnest tip. Where u is tiny, the term −ru<sup>2</sup> does not matter, and the solution grows and spreads like a crowd that nobody holds back. This crowd passes any small level at the speed 2√(rD), and the rest has to follow. In 1951 John Skellam used such a law for muskrats that had escaped in Bohemia and spread across Europe at a nearly steady rate.
        </Prose>
        <Drawer title="Why twice the square root">
          <p>Look for a tip of the form u = e<sup>−a(x − ct)</sup>. Put into u<sub>t</sub> = Du<sub>xx</sub> + ru it gives ac = Da<sup>2</sup> + r, so c = Da + r/a. This is smallest at a = √(r/D), where c = 2√(rD).</p>
          <p>Slower fronts would need a complex a. Then u would swing below zero in front of the fire, which cannot happen if it starts above. So no front is slower, and a start with an empty half settles for the slowest speed there is.</p>
        </Drawer>
      </Part>

      <Part title="A Wave That Turns" intro="Wipe out part of a wave with the brush and watch the loose ends curl. Then try to stop the spiral." demo={<SpiralsDemo />} minHeight={1200}>
        <Prose>
          Now let the ground recover. Each spot can be excited, is then tired for a while, and at last ready again. A forest that regrows is such a medium, and so are heart muscle and certain chemical mixtures. Two waves that meet wipe each other out, since each has only tired ground in front of it.
        </Prose>
        <Prose>
          A wave with a loose end curls round it, because the end has further to go to find rested ground. Out of this comes a spiral that sends out wave after wave without any pacemaker. In a heart, turning waves are behind some fast and dangerous rhythms. A strong shock excites everything that can be excited, so that all of it is tired at once, and the regular beat can take over.
        </Prose>
      </Part>

      <Part title="A Pulse Down a Nerve" intro="Poke the fibre gently, then harder. Send two pulses towards each other, and numb a stretch." demo={<NerveDemo />} minHeight={1350}>
        <Prose>
          A nerve fibre is a leaky cable filled with salt water, and voltage in it spreads like heat. A signal would be lost within millimetres or centimetres. But the skin of the fibre is full of gates that open when the voltage rises, let sodium in, and so raise it further. Alan Hodgkin and Andrew Huxley measured the gates in the giant fibre of a squid and published their equations in 1952.
        </Prose>
        <Formula>C v<sub>t</sub> = (a/2R) v<sub>xx</sub> − (currents through the gates)</Formula>
        <Prose>
          They worked out the speed of the pulse with a hand-cranked calculator, and found 18.8 metres per second. The fibre itself managed 21.2. Nobody had put the speed in: it came out of measurements on a fibre that was held still. In 1963 they shared a Nobel Prize.
        </Prose>
        <Prose>
          In the equation the speed grows with the square root of the thickness. That is why a squid needs a fibre half a millimetre thick to flee. Animals with backbones found another way and wrap their fast fibres in fat, so that the pulse leaps from gap to gap.
        </Prose>
      </Part>

      <Closing points={[
        'Growth and spreading together make a front with a steady speed.',
        'Where the ground must recover, waves wipe each other out and broken ones turn into spirals.',
        'A nerve pulse renews itself at every point, which is why it does not fade.',
      ]}>
        <Link href="/partial-differential-equations/patterns-from-nothing" className={LINK}>Patterns from Nothing</Link> for reactions that stand still, <Link href="/partial-differential-equations/heat" className={LINK}>Heat</Link> for spreading alone, <ModuleLink href="/diff-equations/phase-portraits">Phase Portraits</ModuleLink> for thresholds without space, and <ModuleLink href="/electromagnetism/currents-and-circuits">Currents and Circuits</ModuleLink> for the cable.
      </Closing>
    </PartialDifferentialEquationsPageLayout>
  );
}
