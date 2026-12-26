import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PartialDifferentialEquationsPageLayout } from '@/components/PartialDifferentialEquations/PartialDifferentialEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/PartialDifferentialEquations/shared/Part';
import { AnyDrumDemo } from '@/components/PartialDifferentialEquations/Drum/AnyDrumDemo';
import { HearAreaDemo } from '@/components/PartialDifferentialEquations/Drum/HearAreaDemo';
import { SameSoundDemo } from '@/components/PartialDifferentialEquations/Drum/SameSoundDemo';

export const metadata: Metadata = {
  title: 'The Shape of a Drum | Partial Differential Equations | MathAtlas',
  description: 'Draw a drum of any shape, strike it and hear it. Then meet two different drums that sound the same, and hear the area of one.',
};

export default function TheShapeOfADrumPage() {
  return (
    <PartialDifferentialEquationsPageLayout slug="the-shape-of-a-drum">
      <Opening title="The Shape of a Drum">
        A round drum and a square one sound different. So the shape goes into the sound. Can you get it out again, with your eyes closed?
      </Opening>

      <Part title="A Drum of Any Shape" intro="Draw a rim with one stroke, then strike the skin near the edge and in the middle. Sound starts only when you ask for it." demo={<AnyDrumDemo />} minHeight={1350}>
        <Prose>
          A drumhead obeys the wave equation with its rim held still. Look for motions in which every point swings in step: a fixed pattern φ, moving up and down with one frequency. Put into the equation, that leaves a condition on the pattern alone.
        </Prose>
        <Formula>−Δφ = λφ inside, &nbsp; φ = 0 on the rim, &nbsp; frequency = c√λ / 2π</Formula>
        <Fact kind="Theorem" name="The notes of a drum">
          Let the drum be a bounded connected region of the plane. Its patterns belong to numbers 0 &lt; λ<sub>1</sub> &lt; λ<sub>2</sub> ≤ λ<sub>3</sub> ≤ … that grow without bound. The first pattern has the same sign everywhere. Every start of finite energy is a sum of the patterns.
        </Fact>
        <Prose>
          For a circle or a rectangle the patterns can be written down. For the shape that you drew there is no formula. The page cuts it into triangles, treats the skin as flat on each, and finds the lowest patterns of the net. For a circle and a square the first sixty frequencies found in this way are right to within a third of a per cent.
        </Prose>
      </Part>

      <Part title="Two Drums, One Sound" intro="Play both. Then look at how a pattern of the first is cut up and folded into one of the second." demo={<SameSoundDemo />} minHeight={1300}>
        <Prose>
          In 1966 Mark Kac asked: “Can one hear the shape of a drum?” The answer took 26 years. In 1992 Carolyn Gordon, David Webb and Scott Wolpert found two shapes with exactly the same list of notes, building on a method of Toshikazu Sunada. The demo shows a pair of this kind, made of seven equal triangles each.
        </Prose>
        <Prose>
          That does not close the question. Both drums have corners and dents. Whether two different drums with smooth rims, or two without dents, can sound alike was still not known in December 2026. In the other direction there are partial answers. In 2022 Hamid Hezari and Steve Zelditch proved that ellipses close enough to a circle can be told by their sound from every other drum with a smooth rim.
        </Prose>
        <Drawer title="Why the folded pattern is a true one">
          <p>Take any pattern on the first drum, with frequency number λ. On each triangle of the second drum put the sum of three of its pieces, each turned or reflected, with the signs shown in the demo. A sum of functions with −Δφ = λφ satisfies it too, so inside every triangle all is well.</p>
          <p>Across an inner edge the pieces must match in height and slope. The recipe is made so that for every piece on one side its continuation, or its mirror image, stands on the other. Along the rim the pieces cancel in pairs or were zero already. So the result is a pattern of the second drum with the same λ. A similar recipe leads back, and nothing is lost on the way.</p>
        </Drawer>
      </Part>

      <Part title="What You Can Hear" intro="Guess the area of the hidden drum from its notes, then reveal it. Stretch it and watch the lowest note." demo={<HearAreaDemo />} minHeight={1200}>
        <Fact kind="Theorem" name="Weyl’s law, 1911">
          Let a drum be a bounded region of the plane with a rim made of finitely many smooth pieces, and let N(λ) be the number of its λ<sub>k</sub> up to λ. Then N(λ)/λ tends to (area)/4π as λ grows.
        </Fact>
        <Prose>
          Large drums have more notes below any given pitch, whatever their shape. So you can hear the area, and with more care the length of the rim, which appears as the next correction. This is also why a pair of equal-sounding drums must agree in both.
        </Prose>
        <Prose>
          Among all drums of one area the circle has the lowest first note. Lord Rayleigh guessed it, and Georg Faber and Edgar Krahn proved it in the 1920s.
        </Prose>
      </Part>

      <Closing points={[
        'The notes of a drum are the numbers λ for which −Δφ = λφ has a solution that vanishes on the rim.',
        'Two different drums can have exactly the same notes.',
        'Area and length of the rim can always be heard.',
      ]}>
        <Link href="/partial-differential-equations/separating-variables" className={LINK}>Separating Variables</Link> for the drums that have formulas, <Link href="/partial-differential-equations/teaching-a-computer" className={LINK}>Teaching a Computer</Link> for triangles you can move yourself, and <ModuleLink href="/fourier/vibrating-strings-and-drums">Vibrating Strings and Drums</ModuleLink> for round and square drumheads.
      </Closing>
    </PartialDifferentialEquationsPageLayout>
  );
}
