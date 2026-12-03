'use client';

import dynamic from 'next/dynamic';
import { StringTheoryPageLayout } from '@/components/StringTheory/StringTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
const VibratingString3D = dynamic(() => import('@/components/StringTheory/VibratingStrings/VibratingString3D').then(m => m.VibratingString3D), { ssr: false });
import { ModeMassSpectrum } from '@/components/StringTheory/VibratingStrings/ModeMassSpectrum';
import { OpenClosedStrings } from '@/components/StringTheory/VibratingStrings/OpenClosedStrings';
import { PluckTheString } from '@/components/StringTheory/VibratingStrings/PluckTheString';

export default function VibratingStringsPage() {
  return (
    <StringTheoryPageLayout slug="vibrating-strings">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Music of the Universe
        </h2>
        <p className="text-foreground/80">
          A string can only vibrate in certain patterns, like a violin string.
          In string theory each pattern has a definite mass and spin, so each
          one is a particle.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Standing Waves in Three Dimensions
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide n from 1 to 8 and count the nodes, the gray dots that never
          move. Switch to a closed string, then turn on superposition for
          realistic motion.
        </p>
        <VibratingString3D />
        <DeepDive title="Standing Waves in Three Dimensions" accentColor="indigo">
          <p>
            A violin string under tension does not vibrate any way it pleases —
            it supports a discrete family of <strong>standing waves</strong>: the
            fundamental, the second harmonic, the third, and so on. A relativistic
            string is the same instrument with one twist from special relativity:
            vibrational energy <em>is</em> mass, via E&nbsp;=&nbsp;mc². Each
            allowed vibration therefore has a definite mass, spin, and charge —
            the defining properties of a <strong>particle</strong>. The particle
            zoo becomes a musical score.
          </p>

          <p>
            Strings come in two topologies. An <strong>open string</strong> has two
            free endpoints; its <strong>mode number n</strong> counts the
            half-wavelengths that fit along its length, and its frequency is
            n times the fundamental. A <strong>closed string</strong> is a loop
            with no ends, carrying waves that chase each other around it. Any
            real motion is a <strong>superposition</strong> of these pure
            harmonics — and in the quantum theory each harmonic is excited in
            discrete quanta.
          </p>
          <p>
            <strong>Try it:</strong> Slide n from 1 up to 8 and count the nodes
            (the gray dots that never move). Switch to a closed string and watch
            the same harmonics wrap around a loop. Turn on superposition to see
            realistic, messy motion built from pure modes.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Mass Ladder — and a Mandatory Graviton
        </h2>
        <p className="text-foreground/80 mb-4">
          Climb the mass ladder with the slider. The red rung below zero is the
          tachyon; the glowing rung at N&nbsp;=&nbsp;1 is the graviton.
        </p>
        <ModeMassSpectrum />
        <DeepDive title="The Mass Ladder — and a Mandatory Graviton" accentColor="indigo">
          <p>
            Quantizing the string yields a ladder of states whose{' '}
            <strong>mass squared grows linearly</strong> with the excitation level
            N — the straight-line pattern physicists call a{' '}
            <strong>Regge trajectory</strong>. Two rungs are dramatic. At the
            bottom, the bosonic string&apos;s ground state has <em>negative</em>{' '}
            mass squared — a <strong>tachyon</strong> signaling an unstable vacuum
            (supersymmetry will cure this in a later lesson). One rung up sits a
            massless <strong>spin-2</strong> state of the closed string. A massless
            spin-2 particle is forced by general arguments to couple like gravity:
            it <em>is</em> the <strong>graviton</strong>. String theory does not
            merely permit gravity — it cannot avoid predicting it.
          </p>
          <p>
            <strong>Try it:</strong> Climb the ladder with the slider. The red
            rung below zero is the tachyon problem; the glowing indigo rung at
            N&nbsp;=&nbsp;1 is the graviton — the reason string theory is a
            theory of quantum gravity by construction.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Open Ends and Closed Loops
        </h2>
        <p className="text-foreground/80 mb-4">
          Change the mode number and turn on the endpoint arrows: open-string
          ends whip back and forth freely. Show the left and right movers to see
          waves circle the closed loop both ways.
        </p>
        <OpenClosedStrings />
        <DeepDive title="Open Ends and Closed Loops" accentColor="indigo">
          <p>
            What happens at the end of an open string? Nothing can pull on it, so
            no momentum may flow off the tip. That requirement — the{' '}
            <strong>Neumann boundary condition</strong> — forces the endpoints to
            be free <strong>antinodes</strong> that whip back and forth at the
            speed of light. A closed string faces a different constraint: waves
            circling the loop split into <strong>left-movers</strong> and{' '}
            <strong>right-movers</strong>, and quantum consistency demands they
            carry equal energy. This <strong>level-matching</strong> condition
            shapes the entire closed-string spectrum — including the graviton.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Pluck It Yourself
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the string and release it, then read the harmonic bar chart.
          Pluck dead center and only odd modes light up; pluck near an edge and
          many do.
        </p>
        <PluckTheString />
        <DeepDive title="Pluck It Yourself" accentColor="indigo">
          <p>
            Every possible shape of a string is secretly a recipe of harmonics.
            Pluck a string into any profile and it decomposes into a unique{' '}
            <strong>Fourier sum</strong> of modes — so much of mode 1, so much of
            mode 2, and so on. For a quantum string, that recipe comes in whole
            quanta, and the recipe is the particle&apos;s identity card.
          </p>
          <p>
            <strong>Try it:</strong> Drag the string and release it, watching the
            harmonic bar chart respond. Pluck dead center and only the odd modes
            light up; pluck near an edge and energy floods into many harmonics.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Each standing-wave mode of a string is a particle with its own mass and spin.</li>
          <li>Mass squared climbs in equal steps with the excitation level: a Regge trajectory.</li>
          <li>The closed string&apos;s massless spin-2 mode is the graviton, so gravity is built in.</li>
          <li>The bosonic string&apos;s ground state is a tachyon, an instability supersymmetry later cures.</li>
        </ul>
      </section>
    </StringTheoryPageLayout>
  );
}
