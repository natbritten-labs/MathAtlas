import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/DiffEquations/shared/Part';
import { HiddenTonesDemo } from '@/components/DiffEquations/Kicks/HiddenTonesDemo';
import { MovePolesDemo } from '@/components/DiffEquations/Kicks/MovePolesDemo';
import { TapAndDrawDemo } from '@/components/DiffEquations/Kicks/TapAndDrawDemo';

export const metadata: Metadata = {
  title: 'Kicks and Responses | Differential Equations | MathAtlas',
  description: 'Tap a machine once and foretell its answer to any push you draw. Move its poles and hear a bell turn to wood, and use the Laplace transform to find tones hidden in a recording.',
};

export default function KicksAndResponsesPage() {
  return (
    <DiffEquationsPageLayout slug="kicks-and-responses">
      <Opening title="Kicks and Responses">
        Knock on a melon, a wall or a bell, and the sound tells you what is inside. For a large class of machines one knock tells everything there is to know. Why is a single tap enough?
      </Opening>

      <Part title="One Tap Tells All" intro="Draw any push. It is cut into slices, and each slice leaves an echo." demo={<TapAndDrawDemo />} minHeight={1200}>
        <Prose>
          A push is a row of tiny taps, some strong, some weak, some backwards. If the machine is linear, its answers to all these taps simply add up. If it does not change with time, each echo has the same shape and only starts later. So the answer to any push is a sum of shifted copies of one curve.
        </Prose>
        <Formula>x(t) = ∫<sub>0</sub><sup>t</sup> h(t − s) f(s) ds</Formula>
        <Fact name="Duhamel’s principle">
          Let h solve h″ + 2ah′ + bh = 0 with h(0) = 0 and h′(0) = 1. For every continuous push f, the solution of x″ + 2ax′ + bx = f(t) that starts at rest is the integral above. It is called the convolution of h and f.
        </Fact>
        <Prose>
          Concert halls are recorded in this way: a bang on the stage, and the echo is kept. Afterwards any dry recording can be made to sound as if it had been played there. More on this kind of sum is in <ModuleLink href="/fourier">Fourier Analysis</ModuleLink>.
        </Prose>
      </Part>

      <Part title="Move the Poles, Hear the Machine" intro="Tap the bell. Then drag a pole away from the red line, or put a zero on top of it, and tap again." demo={<MovePolesDemo />} minHeight={1350}>
        <Prose>
          Try a push e<sup>st</sup> on a linear machine. The answer is the same e<sup>st</sup>, times a number H(s). This transfer function is a fraction of two polynomials. Where the bottom is zero, H has a pole: the machine can keep going there with no push at all. Those are its own tones.
        </Prose>
        <Formula>H(s) = c (s − z<sub>1</sub>)(s − z<sub>2</sub>)… / ((s − p<sub>1</sub>)(s − p<sub>2</sub>)…) &nbsp;&nbsp; h(t) = Σ r<sub>k</sub> e<sup>p<sub>k</sub>t</sup></Formula>
        <Fact name="Where the poles must be">
          Let H be a fraction of two polynomials without common factor, with more poles than zeros and all poles different. Then the answer to a tap is a sum of terms r<sub>k</sub>e<sup>p<sub>k</sub>t</sup>, with one non-zero r<sub>k</sub> for each pole. It dies out exactly if every pole has negative real part.
        </Fact>
        <Prose>
          Place a zero exactly on a pole and the two cancel. The tone can no longer be heard at this spot, though the machine still has it. If that pole lies in the growing half, the silence is dangerous. Engineers who shape machines by <Link href="/diff-equations/balancing-acts" className={LINK}>moving their poles</Link> take care not to rely on such a cancellation.
        </Prose>
      </Part>

      <Part title="Find the Hidden Tones" intro="Move the trial tone over the map. The sum piles up when it comes near something that is in the recording." demo={<HiddenTonesDemo />} minHeight={1350}>
        <Prose>
          Suppose you only have the recording. Multiply it by a trial tone that fades and turns at rates of your choice, and add up over all time. If the trial matches something in the recording, the sum becomes huge. Pierre-Simon Laplace’s transform does this for all trials at once.
        </Prose>
        <Formula>F(s) = ∫<sub>0</sub><sup>∞</sup> f(t) e<sup>−st</sup> dt, &nbsp;&nbsp; f′ ⟼ s F(s) − f(0)</Formula>
        <Fact name="What the transform keeps">
          Let f be continuous for t ≥ 0 with |f(t)| ≤ Me<sup>ct</sup>. Then F(s) exists for every s with real part greater than c. If two such functions have the same transform for all large s, they are equal (Mathias Lerch, 1903).
        </Fact>
        <Prose>
          The rule for f′ is what makes this useful here. It turns a derivative into a multiplication by s, and the starting value comes in by itself. A linear equation with constant coefficients becomes one line of algebra.
        </Prose>
        <Drawer title="An example from start to end">
          <p>Take y′ + 2y = 0 with y(0) = 3. The transform gives sF − 3 + 2F = 0, so F = 3/(s + 2). There is one pole, at −2, and the function with this transform is 3e<sup>−2t</sup>.</p>
          <p>The integral only makes sense beyond the border. The fraction 3/(s + 2) has a value everywhere except at the pole. To follow a formula beyond the region where it was found is called analytic continuation, and <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink> explains why there is only one way to do it.</p>
        </Drawer>
      </Part>

      <Closing points={[
        'For a linear machine that does not change with time, the answer to one tap gives the answer to every push.',
        'Poles are the machine’s own tones. All of them must lie on the fading side.',
        'The Laplace transform turns derivatives into multiplication and shows hidden tones as poles.',
      ]}>
        <Link href="/diff-equations/pushing-back" className={LINK}>Resonance</Link> for steady pushes, <Link href="/diff-equations/second-order" className={LINK}>Oscillators</Link> for the roots of a single spring, <ModuleLink href="/complex-analysis/counting-zeros">Counting Zeros</ModuleLink> for finding out where poles lie without computing them, and <ModuleLink href="/waves-and-optics">Waves and Optics</ModuleLink> for sound.
      </Closing>
    </DiffEquationsPageLayout>
  );
}
