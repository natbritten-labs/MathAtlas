import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BlackHolesPageLayout } from '@/components/BlackHoles/BlackHolesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { PageCurveDemo } from '@/components/BlackHoles/Information/PageCurveDemo';
import { DiaryDemo } from '@/components/BlackHoles/Information/DiaryDemo';
import { IslandDemo } from '@/components/BlackHoles/Information/IslandDemo';

export const metadata: Metadata = {
  title: 'The Information Paradox | Black Holes | MathAtlas',
  description:
    'Does evaporation destroy information? Page curves measured on random quantum states, a diary thrown into a black hole and recovered from its radiation, and what islands and replica wormholes did and did not settle.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function InformationParadoxPage() {
  return (
    <BlackHolesPageLayout slug="the-information-paradox">
      <PageHeader title="The Information Paradox" theme="teal">
        <p>
          Quantum mechanics never loses information: run any process backwards and you recover where it started. A black hole seems to break this rule. Whatever falls in, it radiates away as{' '}
          <Link href="/black-holes/hawking-radiation" className={LINK}>
            Hawking radiation
          </Link>
          , and Hawking’s calculation says that radiation is thermal, the same whatever went in. In 1976 he concluded that black holes destroy information. Most physicists now think he was wrong,
          and this lesson computes the reasons why.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Page Curve"
          theme="teal"
          description={<p>A toy black hole of a few qubits in a random state radiates one qubit at a time. Step through the evaporation and compare the measured entropy with Hawking’s.</p>}
        />
        <ClientOnly minHeight={660}>
          <PageCurveDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="Entropy is limited by the smaller side"
          accent="teal"
          statement={
            <>
              If a system is in a pure state and is split into parts A and B, then A and B have the same entanglement entropy, and it is at most ln d, where d is the dimension of the smaller part.
            </>
          }
        >
          <p>
            Any pure state can be written in its Schmidt form, |ψ⟩ = Σ<sub>i</sub> √p<sub>i</sub> |a<sub>i</sub>⟩|b<sub>i</sub>⟩, with orthonormal |a<sub>i</sub>⟩ in A, orthonormal |b
            <sub>i</sub>⟩ in B, and p<sub>i</sub> ≥ 0 summing to 1. Tracing out either side leaves a density matrix with eigenvalues p<sub>i</sub>, so both entropies are −Σ p<sub>i</sub> ln p
            <sub>i</sub>. The number of nonzero p<sub>i</sub> is at most the smaller dimension d, and −Σ p ln p over d values is largest, ln d, when they are equal.
          </p>
        </TheoremProof>
        <p className={PROSE}>
          This is the whole paradox in one inequality. If the black hole and its radiation together are in a pure state, as quantum mechanics demands, then the radiation’s entropy can never exceed
          what the remaining hole can hold. Hawking’s answer keeps rising until the hole is gone; the true answer must turn over halfway and fall back to zero. Don Page made the argument in 1993,
          and computed the average for random states:
        </p>
        <Formula>
          <span className="whitespace-nowrap">
            S(m, n) = Σ<sub>k = n+1</sub>
            <sup>mn</sup> 1/k − (m − 1)/(2n)
          </span>{' '}
          <span className="whitespace-nowrap">≈ ln m − m/(2n),</span> <span className="whitespace-nowrap">for m ≤ n</span>
        </Formula>
        <p className={PROSE}>
          The turning point is the Page time. For a real black hole it comes when roughly half the hole’s entropy has gone, and before it the radiation looks exactly thermal to any practical test,
          which is why Hawking’s calculation, done carefully, still gets the early radiation right.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Diary in a Black Hole"
          theme="teal"
          description={<p>Throw one qubit, a diary, into a black hole, scramble it, and see how many qubits must come out before the diary can be read from the radiation.</p>}
        />
        <ClientOnly minHeight={640}>
          <DiaryDemo />
        </ClientOnly>
        <p className={PROSE}>
          In 2007 Patrick Hayden and John Preskill asked what happens to a diary thrown into a black hole that is already past its Page time. If the hole scrambles information quickly and its
          evaporation is unitary, the diary comes back out almost at once: after only a few more qubits than the diary itself, anyone holding all the earlier radiation can read it. They called such
          holes mirrors. A young hole is different: it hides the diary until its own Page time.
        </p>
        <DeepDive title="Firewalls" accentColor="teal">
          <p>
            In 2012 Ahmed Almheiri, Donald Marolf, Joseph Polchinski and James Sully pointed out a conflict. After the Page time each new radiated quantum must be entangled with the earlier radiation,
            for the entropy to fall. But a smooth horizon, the thing an infalling observer should see, needs that same quantum to be entangled with a partner just inside. Quantum mechanics forbids
            both at once. They suggested that the horizon of an old black hole might instead be a wall of high-energy quanta, a firewall. The island calculations below are one of the main reasons many
            physicists now think no firewall is needed: the interior partner is, in a precise sense, part of the early radiation.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Islands"
          theme="teal"
          description={<p>Compare Hawking’s rule for the radiation’s entropy with the island rule, through the whole life of a real black hole.</p>}
        />
        <ClientOnly minHeight={640}>
          <IslandDemo />
        </ClientOnly>
        <Formula>
          S(radiation) = min over islands I of [ Area(∂I)/(4Għ) + S<sub>fields</sub>(radiation ∪ I) ]
        </Formula>
        <p className={PROSE}>
          In 2019 two papers, one by Geoff Penington and one by Ahmed Almheiri, Netta Engelhardt, Donald Marolf and Henry Maxfield, computed the radiation’s entropy in models where gravity can be
          handled exactly. They found that after the Page time the right answer includes an island: a region inside the horizon whose contents count as part of the radiation, at the cost of its
          boundary’s area. Later in 2019 two further groups, Penington, Stephen Shenker, Douglas Stanford and Zhenbin Yang, and Almheiri, Thomas Hartman, Juan Maldacena, Edgar Shaghoulian and
          Amirhossein Tajdini, derived the island rule from the gravitational path integral, where it comes from replica wormholes: geometries that connect copies of the black hole. The result is
          Page’s curve, computed with no assumption that information survives.
        </p>
        <DeepDive title="What islands did and did not settle" accentColor="teal">
          <p>
            Settled, within those calculations: the semiclassical path integral, done fully, gives a radiation entropy that follows the Page curve, so evaporation is consistent with unitarity, and
            Hawking’s 1976 conclusion came from leaving out these extra geometries. Not settled: the calculations were done in simplified settings, chiefly two-dimensional gravity and spaces with a
            boundary, and whether they carry over unchanged to black holes in our universe is still debated. Nor do they say how the information gets out, quantum by quantum: they compute the
            entropy, not the decoding. Many physicists regard the paradox as resolved in principle, but not yet explained in detail.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>If evaporation is unitary, the radiation’s entropy cannot exceed what the remaining hole can hold, so it must rise and then fall: the Page curve.</li>
          <li>Random states of a few qubits already show the curve, with the turn at the Page time, when half the qubits are out.</li>
          <li>An old black hole returns what falls into it almost at once, to anyone holding its earlier radiation: Hayden and Preskill’s mirror.</li>
          <li>Islands and replica wormholes reproduce the Page curve from gravity itself; how the information comes out in detail, and whether the models carry over fully, are still open.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/quantum">Quantum Computing</ModuleLink> for entanglement and density matrices, <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for entropy, and{' '}
          <Link href="/black-holes/inside-the-horizon" className={LINK}>
            Inside the Horizon
          </Link>{' '}
          for the region the islands lie in.
        </p>
      </SummaryCard>
    </BlackHolesPageLayout>
  );
}
