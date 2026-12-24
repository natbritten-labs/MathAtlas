import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { NavierStokesPageLayout } from '@/components/NavierStokes/NavierStokesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { StirTheFluid } from '@/components/NavierStokes/TheProblem/StirTheFluid';
import { WatchList } from '@/components/NavierStokes/TheProblem/WatchList';
import { ClayStatements } from '@/components/NavierStokes/TheProblem/ClayStatements';

export const metadata: Metadata = {
  title: 'The Problem | The Navier–Stokes Problem | MathAtlas',
  description:
    'Do smooth flows of an incompressible fluid stay smooth for ever? Stir a real Navier–Stokes solver, watch the quantities a singularity would send to infinity, and read the four versions of the Millennium Prize problem.',
};

const LINK = 'text-module hover:underline';

export default function TheProblemPage() {
  return (
    <NavierStokesPageLayout slug="the-problem">
      <PageHeader title="The Problem" theme="violet">
        <p>
          Water, air, oil and blood all obey the same equations, written down by Claude-Louis Navier in 1822 and put on a firm footing by George Gabriel Stokes in 1845.
          Engineers solve them every day. Yet there is no accepted answer to a basic question about them. Start a fluid moving smoothly in three dimensions and let it go: might it, after
          a finite time, develop a point where the velocity changes infinitely fast? That question is one of the seven Millennium Prize problems the Clay Mathematics
          Institute announced in 2000, each worth a million dollars. Here the fluid is real: a solver of the equations runs in your browser, and you can stir it.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Fluid You Can Stir"
          theme="violet"
          description={
            <p>
              This is a two-dimensional fluid in a square box whose edges wrap round, solved by the same equations as the real thing. Drag across it to push the fluid. The
              colours show vorticity, how fast each bit of fluid is spinning; switch to dye to see it mix.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <StirTheFluid />
        </ClientOnly>
        <Formula>
          ∂u/∂t + (u·∇)u = −∇p + νΔu + f, &nbsp;&nbsp; ∇·u = 0
        </Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Here u is the velocity, p the pressure, ν the viscosity and f any outside force; the second equation says the fluid cannot be compressed. Each term gets its own
          switch in{' '}
          <Link href="/navier-stokes/the-equations" className={LINK}>
            The Equations
          </Link>
          . For the physics of real flows, from streamlines to boundary layers, see <ModuleLink href="/fluids">Fluid Dynamics</ModuleLink>.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="What Breakdown Would Look Like"
          theme="violet"
          description={
            <p>
              A singularity would show up as a quantity racing to infinity at a finite time. Watch three candidates on a running flow, beside the simplest equation that
              does blow up.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <WatchList />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          In two dimensions none of these can become infinite: that is a theorem, proved in{' '}
          <Link href="/navier-stokes/two-dimensions-is-solved" className={LINK}>
            Two Dimensions Is Solved
          </Link>
          . In three dimensions a spinning tube of fluid can be stretched and spin faster, and whether that can run away is the open question. The criterion that any
          blow-up must send ∫ max|ω| dt to infinity is the Beale–Kato–Majda theorem of{' '}
          <Link href="/navier-stokes/partial-regularity" className={LINK}>
            Partial Regularity
          </Link>
          .
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Four Ways to Win"
          theme="violet"
          description={
            <p>
              Charles Fefferman wrote the official statement for the Clay Institute. It has four versions: prove smoothness or prove breakdown, in all of space or in a
              periodic box. Choose one.
            </p>
          }
        />
        <ClientOnly minHeight={520}>
          <ClayStatements />
        </ClientOnly>
        <Theorem kind="Problem" name="Clay Mathematics Institute, 2000; official description by Charles Fefferman" accent="violet">
          Either prove that for every smooth, rapidly decaying, divergence-free starting velocity in ℝ³ (or every smooth periodic one), with no force, the Navier–Stokes
          equations have a smooth solution with bounded energy for all time; or exhibit a smooth start and a smooth force for which no such solution exists.
        </Theorem>
        <DeepDive title="Why the force is in the problem" accentColor="violet">
          <p>
            Fefferman’s breakdown statements (C) and (D) allow a smooth outside force f that decays in space and time, as well as a smooth starting velocity. The existence
            statements (A) and (B) take f = 0. So a construction in which a carefully designed smooth force drives a fluid to a singularity would settle (C) or (D) and win the
            prize, even though it says nothing about a fluid left to itself.
          </p>
          <p>
            Until 2026 this distinction was academic. In September 2026 OpenAI announced a proof of exactly this kind of forced breakdown, and in November 2026 Levent Alpöge
            and Tristan Buckmaster announced a construction without any force. The Lean version of the first has been re-checked independently. Neither had been refereed by 24 December 2026; both are described, with what has and has not
            been checked, in{' '}
            <Link href="/navier-stokes/the-state-of-the-problem" className={LINK}>
              The State of the Problem
            </Link>
            .
          </p>
        </DeepDive>
        <DeepDive title="The other Millennium problems" accentColor="violet">
          <p>
            The seven problems announced in Paris on 24 May 2000 were the Birch and Swinnerton-Dyer conjecture, the Hodge conjecture, the Navier–Stokes problem, P versus NP,
            the Poincaré conjecture, the Riemann hypothesis and the Yang–Mills mass gap. Grigori Perelman’s proof of the Poincaré conjecture was recognised in 2010, and he
            declined the prize. See <ModuleLink href="/poincare-conjecture">Poincaré Conjecture</ModuleLink>,{' '}
            <ModuleLink href="/riemann-hypothesis">Riemann Hypothesis</ModuleLink>, <ModuleLink href="/p-versus-np">P versus NP</ModuleLink>,{' '}
            <ModuleLink href="/hodge-conjecture">Hodge Conjecture</ModuleLink> and <ModuleLink href="/birch-swinnerton-dyer">Birch and Swinnerton-Dyer</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>The Navier–Stokes equations describe incompressible fluids: Navier (1822), Stokes (1845).</li>
          <li>The Millennium problem asks whether smooth flows in three dimensions stay smooth for all time, or can break down in finite time.</li>
          <li>Breakdown would mean some quantity, such as the largest vorticity, becoming infinite at a finite time.</li>
          <li>The official statement has four versions; the breakdown versions allow a smooth outside force.</li>
          <li>In two dimensions flows provably stay smooth. Three dimensions is where vortex stretching makes the difference.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/navier-stokes/the-equations" className={LINK}>
            The Equations
          </Link>{' '}
          for each term,{' '}
          <Link href="/navier-stokes/vorticity" className={LINK}>
            Vorticity and Stretching
          </Link>{' '}
          for what is different in 3D, and <ModuleLink href="/vector-calculus">Vector Calculus</ModuleLink> for divergence and curl.
        </p>
      </SummaryCard>
    </NavierStokesPageLayout>
  );
}
