import React from 'react';
import type { Metadata } from 'next';
import { NavierStokesPageLayout } from '@/components/NavierStokes/NavierStokesPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose, Takeaways } from '@/components/NavierStokes/shared/Lesson';
import { ShellCascade } from '@/components/NavierStokes/Turbulence/ShellCascade';
import { FlatTurbulence } from '@/components/NavierStokes/Turbulence/FlatTurbulence';
import { SmallestEddies } from '@/components/NavierStokes/Turbulence/SmallestEddies';

export const metadata: Metadata = {
  title: 'Turbulence | The Navier–Stokes Problem | MathAtlas',
  description:
    'Measure Kolmogorov’s −5/3 spectrum in a running shell model, watch energy climb to larger eddies in two-dimensional turbulence, and find the smallest eddy in a coffee cup or over a wing.',
};

export default function TurbulencePage() {
  return (
    <NavierStokesPageLayout slug="turbulence">
      <PageHeader title="Turbulence" theme="violet">
        <p>
          In 1922 the meteorologist Lewis Fry Richardson described turbulence in a rhyme: “big whirls have little whirls that feed on their velocity, and little whirls
          have lesser whirls and so on to viscosity”. In 1941 Andrei Kolmogorov turned the picture into a law with a number in it. Turbulence is not the same thing as a
          singularity, but both are about motion passing to ever smaller scales, and the open question is whether it can get all the way to zero.
        </p>
      </PageHeader>

      <DemoSection
        title="The Cascade"
        intro="One number for each size of eddy, each passing energy to its neighbours. Only the largest is stirred. Let it run, and compare the average with Kolmogorov’s line."
        demo={<ShellCascade />}
        minHeight={840}
      >
        <Formula>
          E(k) = C ε<sup>2/3</sup> k<sup>−5/3</sup>
        </Formula>
        <Prose>
          E(k) is the energy in eddies of wavenumber k, ε the rate at which energy is passed down, and C a constant, measured at about 1.5. The law holds in wind tunnels,
          tidal channels and the atmosphere, over ranges of scale far longer than any computer can cover.
        </Prose>
        <DeepDive title="Where −5/3 comes from" accentColor="violet">
          <p>
            Kolmogorov assumed that far below the stirring scale and far above the viscous one, only two things matter: the size 1/k and the energy rate ε. Measure in
            metres and seconds. E(k) has units m³/s², ε has m²/s³ and k has 1/m. The only product of powers εᵃkᵇ with the right units has 3a = 2 for the seconds and
            2a − b = 3 for the metres, so a = 2/3 and b = −5/3.
          </p>
          <p>
            The argument is short and slightly wrong. Dissipation is not spread evenly but comes in bursts, which bends the law a little. Deriving any of it from the
            Navier–Stokes equations is a famous open problem in its own right. Power laws and Fourier spectra appear in <ModuleLink href="/fourier">Fourier</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="In Two Dimensions It Runs Backwards"
        intro="Now the real two-dimensional solver, stirred in stripes. Watch the spectrum fill up to the left of the stirring line, towards larger eddies."
        demo={<FlatTurbulence />}
        minHeight={820}
      >
        <Prose>
          A flat flow has to conserve enstrophy as well as energy, apart from viscosity, and cannot send both to small scales. So energy goes up while enstrophy goes down.
          Robert Kraichnan predicted this inverse cascade in 1967. It is the same fact that makes <LessonLink slug="two-dimensions-is-solved" /> possible: in two
          dimensions there is nothing to drive energy into ever smaller places.
        </Prose>
      </DemoSection>

      <DemoSection
        title="The Smallest Eddy in the Room"
        intro="Viscosity ends the cascade at a definite size. Choose a flow, change its speed and size, and find out how small its eddies get."
        demo={<SmallestEddies />}
        minHeight={760}
      >
        <Prose>
          If the cascade always stops at Kolmogorov’s scale, the flow is smooth and the Millennium question has the answer yes. Real fluids seem to behave this way on
          average. The problem asks whether some special arrangement could beat the average and concentrate without stopping.
        </Prose>
      </DemoSection>

      <Takeaways
        points={[
          'In three dimensions energy supplied to large eddies passes to smaller and smaller ones until viscosity turns it into heat.',
          'Kolmogorov’s 1941 law says the spectrum falls as k to the power −5/3. The shell model gives a slightly steeper slope.',
          'In two dimensions energy moves the other way, into larger eddies.',
          <React.Fragment key="eta">
            The smallest eddies have size (ν³/ε)<sup>1/4</sup>, and following them all takes about Re<sup>9/4</sup> grid points.
          </React.Fragment>,
        ]}
        seeAlso={
          <>
            <LessonLink slug="averaged-equations" /> for a cascade that never stops, and <ModuleLink href="/fluids">Fluid Dynamics</ModuleLink> for turbulence in pipes and
            wakes.
          </>
        }
      />
    </NavierStokesPageLayout>
  );
}
