import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { PluckedString } from '@/components/Fourier/StringsAndDrums/PluckedString';
import { DrumModes } from '@/components/Fourier/StringsAndDrums/DrumModes';
import { ChladniPlate } from '@/components/Fourier/StringsAndDrums/ChladniPlate';
import { IsospectralDrums } from '@/components/Fourier/StringsAndDrums/IsospectralDrums';

export const metadata: Metadata = {
  title: 'Vibrating Strings and Drums | Fourier | MathAtlas',
  description:
    'The wave equation and its modes: pluck a string and hear which harmonics it keeps, watch a circular drum’s Bessel modes, let sand find a plate’s Chladni figures, and compute two different drums that sound exactly alike.',
};

const LINK = 'text-module hover:underline';

export default function VibratingStringsAndDrumsPage() {
  return (
    <FourierPageLayout slug="vibrating-strings-and-drums">
      <PageHeader title="Vibrating Strings and Drums" theme="purple">
        <p>
          Everything that rings has modes: shapes that vibrate without changing, each at its own frequency. A string’s modes are sine waves whose frequencies are
          whole multiples of the lowest, which is why a string plays a clear note. A drum’s modes are built from Bessel functions and their frequencies are not
          whole multiples, which is why it thuds. The argument over whether every vibration of a string is a sum of its modes, between d’Alembert, Euler and Daniel
          Bernoulli in the 1740s and 1750s, was the first round of the question Fourier settled for heat.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Pluck a String"
          theme="purple"
          description={
            <p>
              Choose where to pluck or strike. The violet string is the sum of its modes, and the bars show how much of each it gets. Pluck exactly at the middle
              and every even harmonic disappears, because the middle is a node of each of those modes. Press play to hear the difference.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <PluckedString />
        </ClientOnly>
        <DeepDive title="d’Alembert, Euler and Bernoulli" accentColor="purple">
          <p>
            Jean le Rond d’Alembert wrote down the wave equation u<sub>tt</sub> = c²u<sub>xx</sub> for a vibrating string in a paper for the Berlin Academy dated 1747
            and gave its general solution: u = F(x + ct) + G(x − ct), two shapes travelling in opposite directions. For a string fixed at both ends and released from
            rest, both are half the starting shape, extended to be odd and periodic. The demo’s mode sum and d’Alembert’s formula agree to the last pixel; the
            library’s tests check them against each other.
          </p>
          <p>
            Daniel Bernoulli argued in 1753 that every motion of the string is a superposition of the modes sin(nπx/L) cos(nπct/L), as the overtones heard in a
            vibrating string suggest. Euler objected: a plucked string starts as a triangle with a corner, and he doubted that a sum of smooth sines could have one.
            d’Alembert doubted that the starting shape could be arbitrary at all. The question was left open until Fourier claimed, for heat, that any function
            could be expanded in sines, and was not answered rigorously until Dirichlet’s convergence theorem of 1829.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Modes of a Drum"
          theme="purple"
          description={
            <p>
              A drumhead clamped round a circle vibrates in modes labelled by m, the number of nodal diameters, and n, which counts nodal circles. Each is a Bessel
              function in the radius times cos(mθ), and its pitch is a zero of that Bessel function. The ruler shows how irregularly those pitches fall.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <DrumModes />
        </ClientOnly>
        <DeepDive title="Where the Bessel functions come from" accentColor="purple">
          <p>
            In polar coordinates the wave equation on the drum is u<sub>tt</sub> = c²(u<sub>rr</sub> + u<sub>r</sub>/r + u<sub>θθ</sub>/r²). Separating u =
            R(r) cos(mθ) cos(ωt) gives Bessel’s equation r²R″ + rR′ + (k²r² − m²)R = 0 with k = ω/c. The solution that stays finite at the centre is R = J
            <sub>m</sub>(kr), and the rim at r = 1 must not move, so k must be a zero of J<sub>m</sub>: k = j<sub>m,n</sub>, the n-th zero.
          </p>
          <p>
            Euler met these functions studying the drum in the 1760s; Friedrich Bessel studied them systematically in 1824 for planetary orbits, and they carry his
            name. Their zeros are not evenly spaced and are never in whole-number ratios to one another, which is the mathematical reason drums lack a definite
            pitch. Orchestral timpani get one by loading the head with the air in the kettle, which pulls a few modes close to a harmonic series.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Chladni Figures"
          theme="purple"
          description={
            <p>
              A square metal plate has modes too, and sand shows them. Wherever the plate moves the grains are thrown about; along the nodal lines it is still, so
              the grains stop there. Change n and m to change the mode, and switch between the plus and minus combinations. The patterns come from a simple model of the plate, so they are illustrative: close to the real figures, not exact.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <ChladniPlate />
        </ClientOnly>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Can You Hear the Shape of a Drum?"
          theme="purple"
          description={
            <p>
              Mark Kac asked in 1966 whether the list of a drum’s frequencies determines its shape. In 1992 Carolyn Gordon, David Webb and Scott Wolpert showed that
              it does not, with these two polygons. Here your browser computes both spectra from scratch. Watch the lists come out equal while the modes look
              completely different.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <IsospectralDrums />
        </ClientOnly>
        <DeepDive title="What you can hear, and why these two sound alike" accentColor="purple">
          <p>
            Some things can be heard. Hermann Weyl proved in 1911 that the number of eigenvalues below λ grows like Aλ/4π, so the spectrum determines the area A.
            Later work showed it also determines the perimeter, and for smooth drums the number of holes. So any two drums that sound alike have the same area and
            perimeter, as these two do.
          </p>
          <p>
            John Milnor had found two different 16-dimensional tori with the same spectrum in 1964, which is why Kac’s title asked about drums in the plane.
            Gordon, Webb and Wolpert used a method of Toshikazu Sunada (1985) built on group theory. Each of their drums is seven copies of one triangle,
            glued according to two different patterns. Any mode of one drum can be cut into its seven triangle pieces, and sums and differences of those pieces,
            reflected and reassembled, give a mode of the other with the same frequency. This transplantation argument was set out by Pierre Bérard in 1992 and by
            Buser, Conway, Doyle and Semmler in 1994.
          </p>
          <p>
            The transplantation uses only rotations and reflections of the triangles, and a square grid aligned with their legs is carried to itself by those
            moves. So the grid problems are isospectral too, exactly, which is why the two computed lists agree to every digit and not just approximately. Toby
            Driscoll computed the true eigenvalues of these drums to 12 digits in 1997; the grid values approach them as h shrinks, though slowly, because the
            reentrant corners make the modes singular.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader title="The Wave Equation, Solved by Modes" theme="purple" />
        <TheoremProof
          name="Bernoulli, 1753; d’Alembert, 1747"
          statement={<>A string of length 1 and wave speed 1, fixed at both ends and released at rest from the shape f(x) = Σ b<sub>n</sub> sin(nπx), moves as u(x, t) = Σ b<sub>n</sub> sin(nπx) cos(nπt).</>}
        >
          <Formula>
            <span className="whitespace-nowrap">u(x, t) = Σ<sub>n≥1</sub> b<sub>n</sub> sin(nπx) cos(nπt)</span> <span className="whitespace-nowrap">= ½[f̃(x − t) + f̃(x + t)],</span>
          </Formula>
          <p>
            where f̃ is f extended to be odd about 0 and periodic with period 2. Each mode sin(nπx)cos(nπt) satisfies u<sub>tt</sub> = u<sub>xx</sub>, vanishes at x
            = 0 and x = 1 and starts at rest, so the sum does too and starts at f. For the second form, cos(nπt) sin(nπx) = ½[sin(nπ(x − t)) + sin(nπ(x + t))], and
            summing over n gives half of f̃ moving each way. The frequencies nπ are whole multiples of the lowest, so the motion repeats exactly: it is periodic with
            period 2.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
        <p>
          Ernst Chladni published his sand figures in <em>Entdeckungen über die Theorie des Klanges</em> in 1787 and toured Europe demonstrating them. The Paris
          Academy offered a prize for a mathematical theory of vibrating plates, and Sophie Germain won it in 1816 with a plate equation that, corrected by others,
          is still the starting point. The figures on this page use a classic approximation to the free square plate; Walther Ritz computed its true modes in 1909
          with the method that now bears his name.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>The wave equation separates into modes. A string’s mode n vibrates at n times the lowest frequency, so its overtones are harmonics and it has a clear pitch.</li>
          <li>Where you pluck sets the mix: a pluck at a node of mode n leaves that mode out, so plucking the middle removes every even harmonic.</li>
          <li>A circular drum’s modes are J<sub>m</sub>(j<sub>m,n</sub>r) cos(mθ). Their pitches are Bessel zeros, irregularly spaced, so a drum thuds.</li>
          <li>Plates have nodal lines where sand collects: Chladni’s figures.</li>
          <li>A drum’s sound fixes its area and perimeter but not its shape: Gordon, Webb and Wolpert’s two drums have exactly the same frequencies.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/fourier/heat-equation" className={LINK}>
            The Heat Equation
          </Link>{' '}
          for the same separation applied to cooling,{' '}
          <Link href="/fourier/waves" className={LINK}>
            Waves
          </Link>{' '}
          for standing waves and beats, <ModuleLink href="/classical-mechanics/oscillations">Oscillations</ModuleLink> for a single vibrating mass,{' '}
          <ModuleLink href="/partial-differential-equations/separating-variables">Separating Variables</ModuleLink> for the method on other shapes, and{' '}
          <ModuleLink href="/linear-algebra/eigenvectors">Eigenvectors</ModuleLink> for the eigenvalue problem a drum solves.
        </p>
      </SummaryCard>
    </FourierPageLayout>
  );
}
