import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PartialDifferentialEquationsPageLayout } from '@/components/PartialDifferentialEquations/PartialDifferentialEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/PartialDifferentialEquations/shared/Part';
import { JointDemo } from '@/components/PartialDifferentialEquations/Strings/JointDemo';
import { TwoHalvesDemo } from '@/components/PartialDifferentialEquations/Strings/TwoHalvesDemo';
import { WhoCanKnowDemo } from '@/components/PartialDifferentialEquations/Strings/WhoCanKnowDemo';

export const metadata: Metadata = {
  title: 'Waves on a String | Partial Differential Equations | MathAtlas',
  description: 'Split any pluck into two travelling halves, find out who can know what, and hide a joint so well that no wave notices it.',
};

export default function WavesOnAStringPage() {
  return (
    <PartialDifferentialEquationsPageLayout slug="waves-on-a-string">
      <Opening title="Waves on a String">
        Pluck a guitar string and let go. For a few hundredths of a second it does something too quick to see. What is it, and how can a string know what is happening at its other end?
      </Opening>

      <Part title="Every Pluck Is Two Travellers" intro="Pull the string into any shape and let it go. Follow the two coloured halves." demo={<TwoHalvesDemo />} minHeight={1000}>
        <Prose>
          A piece of string is pulled by its neighbours on both sides. If it hangs below their average, it is pulled up, but unlike heat it does not simply go there. The pull changes its speed, so it swings past. That is the wave equation, and Jean d’Alembert found all its solutions in 1747.
        </Prose>
        <Formula>u<sub>tt</sub> = c<sup>2</sup> u<sub>xx</sub></Formula>
        <Fact kind="Theorem" name="d’Alembert’s formula">
          Let f have two continuous derivatives on the whole line and g one. Then u<sub>tt</sub> = c<sup>2</sup>u<sub>xx</sub> has exactly one solution with height f and speed g at time 0, namely u(x, t) = ½ [f(x − ct) + f(x + ct)] + (1/2c) ∫ g(s) ds, where s runs from x − ct to x + ct.
        </Fact>
        <Prose>
          A string that is let go from rest has g = 0, and only the two halves of f remain. One runs one way, one the other, and neither changes its shape. A tied end acts as if the string went on behind it with a copy that is upside down.
        </Prose>
        <Drawer title="Where the formula comes from">
          <p>Use the new coordinates p = x − ct and q = x + ct. By the chain rule the equation turns into u<sub>pq</sub> = 0. So u<sub>p</sub> does not depend on q, and u is a function of p plus a function of q: u = F(x − ct) + G(x + ct).</p>
          <p>At time 0 this gives F + G = f and c(G′ − F′) = g. Integrate the second equation and solve the pair. That gives the formula, and it shows that no other solution is possible.</p>
        </Drawer>
      </Part>

      <Part title="Who Can Know What?" intro="Move your point, then move the tap in and out of its triangle. Switch to heat and try again." demo={<WhoCanKnowDemo />} minHeight={1050}>
        <Prose>
          Read the formula once more. The value at x and t uses the start between x − ct and x + ct, and nothing else. This stretch is the <strong>domain of dependence</strong>. The two slanted lines that bound it are the <strong>characteristics</strong>, the tracks along which news travels.
        </Prose>
        <Prose>
          So a wave has a horizon. Thunder cannot reach you before the sound has crossed the distance, and what lies outside your triangle might as well not exist. Heat, in its equation, has no horizon at all. Relativity takes the first kind of rule and applies it to everything: there the triangles are called light cones.
        </Prose>
      </Part>

      <Part title="Hide the Joint" intro="Send a wave into a heavier string and see part of it come back. Then tie a piece in between and tune its weight and length." demo={<JointDemo />} minHeight={1150}>
        <Prose>
          Where the string changes, height and slope must still fit together. One wave going on cannot do both, so a second one has to go back. If the strings weigh m<sub>1</sub> and m<sub>2</sub> for each metre, at the same tension, this share of the energy returns:
        </Prose>
        <Formula>R = ((√m<sub>1</sub> − √m<sub>2</sub>) / (√m<sub>1</sub> + √m<sub>2</sub>))<sup>2</sup></Formula>
        <Prose>
          The piece in between makes two joints and two echoes. If its weight is √(m<sub>1</sub>m<sub>2</sub>), the echoes are equally strong. If it is a quarter of a wavelength long, the second one comes back half a wave late and wipes out the first. This works for one wavelength only. It is the reason why coated lenses have a faint purple gleam: the middle of the spectrum is matched, and some red and blue still come back.
        </Prose>
      </Part>

      <Closing points={[
        'Every solution of the wave equation on a line is one shape running one way plus another running the other way.',
        'The future at a point depends only on the start inside its triangle.',
        'Where the medium changes, part of a wave turns back, unless two echoes are made to cancel.',
      ]}>
        <Link href="/partial-differential-equations/ripples-and-dimensions" className={LINK}>Ripples and Dimensions</Link> for waves on water and in the air, <Link href="/partial-differential-equations/three-families" className={LINK}>Three Families</Link> for equations with and without characteristics, <ModuleLink href="/waves-and-optics/travelling-waves">Travelling Waves</ModuleLink> for speed and wavelength, and <ModuleLink href="/fourier/vibrating-strings-and-drums">Vibrating Strings and Drums</ModuleLink> for the string as a sum of pure tones.
      </Closing>
    </PartialDifferentialEquationsPageLayout>
  );
}
