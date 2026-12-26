import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PartialDifferentialEquationsPageLayout } from '@/components/PartialDifferentialEquations/PartialDifferentialEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/PartialDifferentialEquations/shared/Part';
import { HeatedBoxDemo } from '@/components/PartialDifferentialEquations/Separate/HeatedBoxDemo';
import { RingABallDemo } from '@/components/PartialDifferentialEquations/Separate/RingABallDemo';
import { StillLinesDemo } from '@/components/PartialDifferentialEquations/Separate/StillLinesDemo';

export const metadata: Metadata = {
  title: 'Separating Variables | Partial Differential Equations | MathAtlas',
  description: 'Heat a box one sine at a time, mix two notes of a square drum until its still lines come apart, and ring a ball.',
};

export default function SeparatingVariablesPage() {
  return (
    <PartialDifferentialEquationsPageLayout slug="separating-variables">
      <Opening title="Separating Variables">
        A partial differential equation ties several variables together. Sometimes one can untie them: solve for each variable alone, multiply, and add. When does this work, and what do you see when it does?
      </Opening>

      <Part title="A Box, One Sine at a Time" intro="Draw the temperature of the lid. Then look at single sines and see how far down each one gets." demo={<HeatedBoxDemo />} minHeight={1350}>
        <Prose>
          Try u = X(x)·Y(y) in Laplace’s equation. It turns into X″/X = −Y″/Y. One side knows only x and the other only y, so both must be the same constant. With cold sides, X has to be a sine with a whole number of humps, and Y a hyperbolic sine.
        </Prose>
        <Formula>u = Σ a<sub>k</sub> sin(kπx) · sinh(kπy) / sinh(kπh)</Formula>
        <Prose>
          The amounts a<sub>k</sub> are read off the lid, where the last factor is 1. Below it the factor behaves like e<sup>−kπ·depth</sup>, so narrow ripples vanish first. This is the smoothing of Laplace’s equation, laid out ripple by ripple.
        </Prose>
      </Part>

      <Part title="The Still Lines Come Apart" intro="Mix two patterns of a square drum that have the same pitch. Watch every crossing open up." demo={<StillLinesDemo />} minHeight={1200}>
        <Prose>
          On a square drum the patterns are sin(mπx)·sin(nπy), with a pitch given by m<sup>2</sup> + n<sup>2</sup>. Different pairs can give the same sum: 65 is 1<sup>2</sup> + 8<sup>2</sup> and also 4<sup>2</sup> + 7<sup>2</sup>. Then every mixture of them is a pattern of the same pitch, and its still lines need not follow the grid any more. Ernst Chladni made such lines visible with sand on metal plates in the 1780s. (Plates are stiff and obey another equation.)
        </Prose>
        <Fact kind="Theorem" name="Courant’s nodal theorem, 1923">
          List the patterns of a bounded connected drum by pitch, λ<sub>1</sub> &lt; λ<sub>2</sub> ≤ λ<sub>3</sub> ≤ …. The still lines of a pattern that belongs to λ<sub>k</sub> cut the drum into at most k parts.
        </Fact>
        <Prose>
          If several numbers in the list are equal, take the first place at which the value occurs. The bound is generous. Most high patterns have far fewer parts, and some of any height have only two.
        </Prose>
      </Part>

      <Part title="Ring a Ball" intro="Tap the ball and wait until the ring has reached the far side. Then strike it in three places at once." demo={<RingABallDemo />} minHeight={1000}>
        <Prose>
          The trick works in other coordinates too, if they suit the shape. On a ball, latitude and longitude separate, and the patterns are the spherical harmonics, numbered by l = 0, 1, 2 and so on. The wave equation on the surface gives them the frequencies √(l(l + 1)).
        </Prose>
        <Prose>
          The same patterns describe the ringing Earth after a large earthquake, spots of slightly warmer sky in the afterglow of the Big Bang, and the shapes of electrons in an atom. For the drum that you draw by hand, no coordinates separate anything, and one has to compute.
        </Prose>
        <Drawer title="When can variables be separated?">
          <p>The equation must be linear, or else products cannot be added up. Its coefficients must not mix the variables. And the edge must lie along lines on which one variable is constant: rectangles in x and y, discs in polar coordinates, balls in spherical ones.</p>
          <p>For Laplace’s equation and its relatives in three-dimensional space, Luther Eisenhart showed in 1934 that eleven systems of coordinates do the job for Δu + k<sup>2</sup>u = 0. That is the whole list.</p>
        </Drawer>
      </Part>

      <Closing points={[
        'A product of functions of one variable each turns a partial differential equation into ordinary ones.',
        'If the equation is linear, sums of such products can match any reasonable data on the edge.',
        'It needs a shape that fits the coordinates.',
      ]}>
        <Link href="/partial-differential-equations/the-shape-of-a-drum" className={LINK}>The Shape of a Drum</Link> for shapes without formulas, <ModuleLink href="/fourier/fourier-series">Fourier Series</ModuleLink> for building curves out of sines, <ModuleLink href="/quantum-mechanics/the-hydrogen-atom">The Hydrogen Atom</ModuleLink> for the most famous use of the ball’s patterns, and <ModuleLink href="/cosmology/sound-waves-in-the-sky">Sound Waves in the Sky</ModuleLink> for the largest.
      </Closing>
    </PartialDifferentialEquationsPageLayout>
  );
}
