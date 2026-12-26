import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PartialDifferentialEquationsPageLayout } from '@/components/PartialDifferentialEquations/PartialDifferentialEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/PartialDifferentialEquations/shared/Part';
import { ClapDemo } from '@/components/PartialDifferentialEquations/Ripples/ClapDemo';
import { TimeMirrorDemo } from '@/components/PartialDifferentialEquations/Ripples/TimeMirrorDemo';
import { WaveTankDemo } from '@/components/PartialDifferentialEquations/Ripples/WaveTankDemo';

export const metadata: Metadata = {
  title: 'Ripples and Dimensions | Partial Differential Equations | MathAtlas',
  description: 'Build walls and lenses in a wave tank, clap in one, two and three dimensions, and play a splash backwards until it stands again.',
};

export default function RipplesAndDimensionsPage() {
  return (
    <PartialDifferentialEquationsPageLayout slug="ripples-and-dimensions">
      <Opening title="Ripples and Dimensions">
        Clap your hands in an open field, and a friend hears one short clap. Drop a stone into a pond, and the water at the bank goes on bobbing long after the first ring. Why does one wave end cleanly and the other not?
      </Opening>

      <Part title="The Wave Tank" intro="Look through the lens first. Then clear the tank and paint a harbour, a lens or a wall with a gap." demo={<WaveTankDemo />} minHeight={1150}>
        <Prose>
          The law is the same as for a string, with the Laplacian in place of the bend. Each cell of water speeds up towards the average of its neighbours. Where the water is shallow, waves run slower, and that is all the page knows about shallows.
        </Prose>
        <Formula>u<sub>tt</sub> = ∇·(c<sup>2</sup> ∇u)</Formula>
        <Prose>
          Reflection, bending through a lens, spreading behind a gap: none of these is put in. They are what this one rule does near walls and shallows. Real water waves are a little different, since long ones run faster than short ones in deep water. For light and sound in still air the equation is an excellent description.
        </Prose>
      </Part>

      <Part title="A Clap in One, Two and Three Dimensions" intro="Tap a rhythm and listen from a distance, in a world of one, two or three dimensions." demo={<ClapDemo />} minHeight={1140}>
        <Fact kind="Theorem" name="Sharp waves in space, tails in the plane">
          Consider u<sub>tt</sub> = c<sup>2</sup>Δu, at rest until a push that lasts a moment and stays inside a small ball. In three dimensions u returns to 0 at every place, as soon as the push has gone by. In two dimensions it is not 0 again after a push that has the same sign everywhere: a tail follows that dies away with time but never ends.
        </Fact>
        <Prose>
          This is called Huygens’ principle, and it holds in 3, 5, 7 and all higher odd dimensions. It fails in 1 dimension for a push and in every even one. Speech, music and radar as we know them depend on it. In a flat world every syllable would run into the next.
        </Prose>
        <Drawer title="The plane as a slice of space">
          <p>A point source in the plane behaves like an endless straight rod of sources in space, standing upright on the plane, all struck at once. The sound from the nearest point of the rod arrives first. Sound from points higher up has further to go and comes later, weaker and weaker, without end. That is the tail.</p>
          <p>Adding up the contributions 1/(4πc<sup>2</sup>R) of the rod gives the exact strength 1/(2πc√(c<sup>2</sup>t<sup>2</sup> − r<sup>2</sup>)) at distance r, for all times t after r/c.</p>
        </Drawer>
      </Part>

      <Part title="Play It Backwards" intro="Let some drops fall and record the waves at the rim. Smooth the water, then play the recording in reverse." demo={<TimeMirrorDemo />} minHeight={1100}>
        <Prose>
          Replace t by −t, and u<sub>tt</sub> stays the same. So for every film of a wave, the film run backwards shows a wave that is just as lawful. Heat has no such symmetry: its equation holds u<sub>t</sub>, which changes its sign.
        </Prose>
        <Prose>
          Mathias Fink and his group in Paris built this mirror with ultrasound in the early 1990s. In 1995 they sent a pulse through a forest of steel rods, recorded the long mess behind it, and sent that back reversed. The pulse came together again at its source. The rods even helped: they sent waves round that would otherwise have missed the microphones.
        </Prose>
      </Part>

      <Closing points={[
        'One rule about neighbours is enough for echoes, lenses and shadows.',
        'In space a clap goes by and is over. In a plane it leaves a tail.',
        'The wave equation runs equally well in both directions of time.',
      ]}>
        <Link href="/partial-differential-equations/waves-on-a-string" className={LINK}>Waves on a String</Link> for one dimension, <Link href="/partial-differential-equations/point-sources" className={LINK}>Point Sources</Link> for the answer to a single poke, <ModuleLink href="/waves-and-optics/waves-in-two-dimensions">Waves in Two Dimensions</ModuleLink> and <ModuleLink href="/waves-and-optics/diffraction">Diffraction</ModuleLink> for the physics of light and water, and <ModuleLink href="/thermodynamics/the-arrow-of-time">The Arrow of Time</ModuleLink> for why most films cannot be run backwards.
      </Closing>
    </PartialDifferentialEquationsPageLayout>
  );
}
