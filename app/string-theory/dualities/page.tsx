'use client';

import dynamic from 'next/dynamic';
import { StringTheoryPageLayout } from '@/components/StringTheory/StringTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SelfDualPoint } from '@/components/StringTheory/Dualities/SelfDualPoint';
import { SDualitySeesaw } from '@/components/StringTheory/Dualities/SDualitySeesaw';
const TDualityMachine = dynamic(() => import('@/components/StringTheory/Dualities/TDualityMachine').then(m => m.TDualityMachine), { ssr: false });
const DualityWeb = dynamic(() => import('@/components/StringTheory/Dualities/DualityWeb').then(m => m.DualityWeb), { ssr: false });
const EleventhDimension = dynamic(() => import('@/components/StringTheory/Dualities/EleventhDimension').then(m => m.EleventhDimension), { ssr: false });

export default function DualitiesPage() {
  return (
    <StringTheoryPageLayout slug="dualities">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Five Theories Were Never Five
        </h2>
        <p className="text-foreground/80">
          Five string theories looked like rivals. Dualities showed they are the
          same physics in different disguises, all corners of one theory:
          M-theory.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          T-Duality: Big Radius = Small Radius
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the radius slider from large R to small. The momentum and winding
          towers trade places, but the combined spectrum in the middle never
          changes.
        </p>
        <TDualityMachine />
        <DeepDive title="T-Duality: Big Radius = Small Radius" accentColor="indigo">
          <p>
            The last lesson ended with an embarrassment: five consistent
            superstring theories, where a &quot;theory of everything&quot;
            should be unique. The resolution came from{' '}
            <strong>dualities</strong> — exact equivalences showing that
            theories which look completely different are secretly the{' '}
            <em>same physics</em> in different variables. In 1995 Edward Witten
            assembled the evidence into a stunning claim: all five string
            theories, plus eleven-dimensional supergravity, are limits of a
            single theory — <strong>M-theory</strong>. This was the{' '}
            <strong>second superstring revolution</strong>.
          </p>

          <p>
            Put a closed string on a circle of radius R. It has{' '}
            <strong>momentum modes</strong> with mass n/R, and — because a
            string can wrap the circle — <strong>winding modes</strong> with
            mass wR/&#945;&#8242;. Now the astonishing fact:{' '}
            <strong>T-duality</strong> says the theory at radius R is{' '}
            <em>exactly equivalent</em> to the theory at radius
            &#945;&#8242;/R, with momentum and winding swapped. A string cannot
            tell a huge circle from a tiny one. Distances below the string
            scale are, in a precise sense, meaningless.
          </p>
          <p>
            <strong>Try it:</strong> Drag the radius slider from large R to
            small and watch the blue momentum tower and purple winding tower
            trade places in the outer panels — while the combined spectrum in
            the middle panel never changes. The dual cylinder on the right
            shows the same state at radius &#945;&#8242;/R with n and w
            exchanged.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Self-Dual Point: Enhanced Symmetry
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide R toward &radic;&#945;&#8242; and watch the rungs merge. The
          green mixed-state rungs drop to zero mass and trigger the
          enhanced-symmetry badge.
        </p>
        <SelfDualPoint />
        <DeepDive title="The Self-Dual Point: Enhanced Symmetry" accentColor="indigo">
          <p>
            The two dual descriptions meet at the{' '}
            <strong>self-dual radius</strong> R = &radic;&#945;&#8242;, where
            the momentum and winding towers coincide rung for rung. Something
            special happens there: states carrying <em>both</em> momentum and
            winding, whose mass goes like |n/R &minus; wR|, become exactly
            massless. Extra massless vector particles mean extra gauge
            symmetry — U(1)&times;U(1) is <strong>enhanced</strong> to
            SU(2)&times;SU(2). No point-particle theory can do this; it is
            winding, a purely stringy ingredient, that makes it possible.
          </p>
          <p>
            <strong>Try it:</strong> Slide R toward &radic;&#945;&#8242; and
            watch the rungs merge and glow amber. The green mixed-state rungs
            descend to zero mass at exactly R = &radic;&#945;&#8242;,
            triggering the enhanced-symmetry badge.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          S-Duality: Strong Coupling = Weak Coupling
        </h2>
        <p className="text-foreground/80 mb-4">
          Sweep the coupling slider across g = 1 and watch the seesaw tip: the
          string and the soliton trade places as the light objects.
        </p>
        <SDualitySeesaw />
        <DeepDive title="S-Duality: Strong Coupling = Weak Coupling" accentColor="indigo">
          <p>
            T-duality relates different geometries. <strong>S-duality</strong>{' '}
            relates different <em>coupling strengths</em>: a theory with strong
            coupling g is equivalent to another theory with weak coupling 1/g.
            The key players are <strong>solitons</strong> — heavy, non-perturbative
            objects whose mass scales like 1/g. At weak coupling they are
            invisible; at strong coupling they become the lightest things in
            the theory, and behave exactly like the fundamental strings of the
            dual description. Type IIB maps to itself, while Type I and
            heterotic SO(32) — two utterly different constructions — turn out
            to be each other&apos;s strong-coupling limits.
          </p>
          <p>
            <strong>Try it:</strong> Sweep the coupling slider across g = 1
            and watch the seesaw tip: the fundamental string and the soliton
            trade places as the light, &quot;easy&quot; degrees of freedom.
            The indicator tells you which description to use at each coupling.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Duality Web &amp; M-Theory
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag to orbit the web and click each node. Blue edges are T-duality,
          pink are S-duality, amber lead down from eleven dimensions.
        </p>
        <DualityWeb />
        <DeepDive title="The Duality Web &amp; M-Theory" accentColor="indigo">
          <p>
            Chain the dualities together and the five theories stop being
            rivals: T-duality links IIA to IIB and the two heterotic theories
            to each other; S-duality links Type I to heterotic SO(32) and IIB
            to itself; and the strong-coupling limits of IIA and heterotic
            E&#8328;&times;E&#8328; open up an eleventh dimension whose
            low-energy physics is <strong>11D supergravity</strong>. Witten&apos;s
            1995 synthesis: there is one underlying theory,{' '}
            <strong>M-theory</strong>, and each &quot;theory&quot; we knew is
            just a corner of its parameter space.
          </p>
          <p>
            <strong>Try it:</strong> Drag to orbit the web and click each
            glowing node for its fact card. Follow the edges: blue for
            T-duality, pink for S-duality, amber for the compactification
            routes down from eleven dimensions.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Growing the Eleventh Dimension
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide the coupling from 0.02 to 1 and watch the string fatten into a
          membrane tube as an eleventh dimension opens up.
        </p>
        <EleventhDimension />
        <DeepDive title="Growing the Eleventh Dimension" accentColor="indigo">
          <p>
            Where does the eleventh dimension come from? The Type IIA string
            is secretly a <strong>membrane</strong> — an M2-brane — wrapped
            around a tiny circle. The circle&apos;s radius is proportional to
            the string coupling: at weak coupling it is far too small to see,
            and the wrapped membrane looks one-dimensional. Turn the coupling
            up and the circle grows, the string fattens into a tube, and the
            theory reveals its true home:{' '}
            <strong>eleven dimensions</strong>, the maximum supersymmetry
            allows.
          </p>
          <p>
            <strong>Try it:</strong> Slide the coupling from 0.02 to 1 and
            watch the string morph into a membrane tube. The amber ring marks
            the hidden 11th-dimensional circle, and the readout tracks the
            effective dimension climbing from 10 to 11.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>T-duality: a string can&apos;t tell radius R from &#945;&#8242;/R.</li>
          <li>S-duality: strong coupling g is equivalent to weak coupling 1/g.</li>
          <li>All five string theories and 11D supergravity are limits of one M-theory.</li>
          <li>At strong coupling, the IIA string becomes a membrane in eleven dimensions.</li>
        </ul>
      </section>
    </StringTheoryPageLayout>
  );
}
