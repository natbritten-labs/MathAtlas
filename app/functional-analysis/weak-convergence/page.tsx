import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FunctionalAnalysisPageLayout } from '@/components/FunctionalAnalysis/FunctionalAnalysisPageLayout';
import { DemoSection, Prose } from '@/components/FunctionalAnalysis/shared/DemoSection';
import { ProbesDemo } from '@/components/FunctionalAnalysis/Weak/ProbesDemo';
import { LayersDemo } from '@/components/FunctionalAnalysis/Weak/LayersDemo';
import { ZigzagDemo } from '@/components/FunctionalAnalysis/Weak/ZigzagDemo';

export const metadata: Metadata = {
  title: 'Weak Convergence | Functional Analysis | MathAtlas',
  description:
    'Sequences that converge only when seen through a probe. Why weak limits exist when others don’t, and what gets lost in them, from striped walls to crystals.',
};

export default function WeakConvergencePage() {
  return (
    <FunctionalAnalysisPageLayout slug="weak-convergence">
      <PageHeader title="Weak Convergence" theme="fuchsia">
        <p>A ripple that gets finer and finer never becomes a flat line. Its height stays the same. But look at it through anything that blurs a little, and flat is what you see. There is a kind of limit made for that.</p>
      </PageHeader>

      <DemoSection title="Seen Through a Probe" try="Draw a probe. Then let the functions slide away, grow narrow or ripple, and watch its reading." demo={<ProbesDemo />} minHeight={1000}>
        <Prose>A sequence <em>f</em><sub><em>n</em></sub> converges weakly to <em>f</em> if ⟨<em>f</em><sub><em>n</em></sub>, <em>g</em>⟩ → ⟨<em>f</em>, <em>g</em>⟩ for every fixed <em>g</em>: every single probe reads the right value in the end, though not all of them at the same pace. In finite dimensions it is the same as ordinary convergence. In infinite dimensions it is much easier to come by, and that is the point.</Prose>
        <TheoremProof name="what is left of compactness" accent="fuchsia" statement={<>In a Hilbert space with a list of axes <em>e</em><sub>1</sub>, <em>e</em><sub>2</sub>, …, every sequence of vectors of length at most 1 has a part that converges weakly, to a vector of length at most 1.</>}>
          <p>The first coordinates are numbers between −1 and 1, so along some part of the sequence they converge. Along a part of that part the second coordinates converge too, and so on. Take the first member of the first part, a later member of the second part, a still later one of the third. Along this diagonal choice every coordinate converges, say coordinate <em>k</em> to <em>c</em><sub><em>k</em></sub>.</p>
          <p>For each <em>n</em> the first <em>n</em> squares add up to at most 1 all along the sequence, so <em>c</em><sub>1</sub><sup>2</sup> + … + <em>c</em><sub><em>n</em></sub><sup>2</sup> ≤ 1. Hence there is a vector <em>c</em> with these coordinates, of length at most 1. If <em>g</em> uses finitely many axes, the readings converge to ⟨<em>c</em>, <em>g</em>⟩. Any other <em>g</em> is within ε of such a one, which changes each reading by at most ε. So they converge for every <em>g</em>.</p>
        </TheoremProof>
        <Prose>Nothing has been said about lengths, and with good reason: they can drop. All the sequences in the picture have length 1 and converge weakly to 0. Length can leak away by sliding off, by spreading thin, by piling up in one place, or by oscillating.</Prose>
      </DemoSection>

      <DemoSection title="A Striped Wall" try="Add layers and watch the temperature. Which even wall behaves like the striped one?" demo={<LayersDemo />} minHeight={1000}>
        <Prose>Make a wall of thin layers, half of them good conductors. As the layers get thinner, the conductivity converges weakly to its plain average, and one might expect the wall to behave like a wall with that average. It doesn’t. The equation multiplies conductivity by slope. Both converge weakly, but the product goes elsewhere.</Prose>
        <Formula>weak limits may be added, not multiplied</Formula>
        <Prose>For layers the right constant is the harmonic mean. For fibres along the flow of heat it is the plain average, and for mixtures in general it depends on the pattern. The search for the right constants is called homogenization. It is how one computes with wood, bone or concrete without drawing every grain.</Prose>
      </DemoSection>

      <DemoSection title="Endlessly Fine" try="Add teeth to lower the energy. Then put a price on corners." demo={<ZigzagDemo />} minHeight={950}>
        <Prose>Now ask for a function whose slope is always 1 or −1, and whose height is 0. Zigzags come as near as you like, each finer than the last, and their weak limit is flat, with slopes of 0: about the worst there is. Minimizing sequences converge weakly, which is always to be had, but the energy of the limit is larger than the limit of the energies.</Prose>
        <Prose>If the energy is a convex function of the slope, such a jump can’t happen. That is the reason why convexity stands at the centre of the calculus of variations. Where it is missing, nature may answer with fine structure: some alloys cool into layers of twinned crystal, thinner and thinner towards the edge.</Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Weak convergence means that every fixed probe reads the right value in the end. The functions themselves may never come near one another.</li>
          <li>Bounded sequences in a Hilbert space always have a weakly convergent part. This replaces the compactness that is lost.</li>
          <li>Length can be lost in a weak limit, and products of weak limits can’t be trusted. Convexity is what keeps energies under control.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/measure-theory/modes-of-convergence">Modes of Convergence</ModuleLink> for more ways for functions to converge, <ModuleLink href="/real-analysis/limsup-and-subsequences">Limsup and Subsequences</ModuleLink> for choosing a part of a sequence, and <ModuleLink href="/quantum-mechanics/molecules-and-bonds">Molecules and Bonds</ModuleLink> for energies that have a lowest state.
        </p>
      </SummaryCard>
    </FunctionalAnalysisPageLayout>
  );
}
