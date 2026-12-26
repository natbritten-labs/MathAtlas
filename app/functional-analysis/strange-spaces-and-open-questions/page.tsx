import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FunctionalAnalysisPageLayout } from '@/components/FunctionalAnalysis/FunctionalAnalysisPageLayout';
import { DemoSection, Prose } from '@/components/FunctionalAnalysis/shared/DemoSection';
import { RoomsDemo } from '@/components/FunctionalAnalysis/Strange/RoomsDemo';
import { TwoEndsDemo } from '@/components/FunctionalAnalysis/Strange/TwoEndsDemo';
import { RoundSlicesDemo } from '@/components/FunctionalAnalysis/Strange/RoundSlicesDemo';

export const metadata: Metadata = {
  title: 'Strange Spaces and Open Questions | Functional Analysis | MathAtlas',
  description:
    'Invariant subspaces, the counterexample claimed in December 2026, Banach’s goose, and the round slices hidden in every space. What is known, and how well it has been checked.',
};

export default function StrangeSpacesAndOpenQuestionsPage() {
  return (
    <FunctionalAnalysisPageLayout slug="strange-spaces-and-open-questions">
      <PageHeader title="Strange Spaces and Open Questions" theme="fuchsia">
        <p>Does every operator leave some room of the space to itself? For about ninety years nobody could say. In 2026 the answer seems to have come, together with several others, and from an unusual quarter. This page says what is known, what is claimed, and who has checked it.</p>
      </PageHeader>

      <DemoSection title="A Room of Its Own" try="Try each start with each machine. Which starts are shut in, and which reach everything?" demo={<RoomsDemo />} minHeight={1150}>
        <Prose>An invariant subspace is a room that the operator never leaves. An eigenvector gives the smallest kind, a line. In infinite dimensions there may be no eigenvector, but there could still be rooms, closed subspaces other than 0 and the whole space.</Prose>
        <TheoremProof kind="Proposition" name="rooms and orbits" accent="fuchsia" statement={<>Let <em>T</em> be a bounded operator on a Banach space and <em>x</em> ≠ 0. The closure of all mixes of <em>x</em>, <em>Tx</em>, <em>T</em><sup>2</sup><em>x</em>, … is an invariant subspace, and it is the smallest closed one that contains <em>x</em>. So <em>T</em> has no invariant subspace except 0 and the whole space exactly when these mixes come as near as you like to every point, for every <em>x</em> ≠ 0.</>}>
          <p><em>T</em> turns such a mix into another. If mixes <em>y</em><sub><em>n</em></sub> close in on <em>y</em>, then <em>Ty</em><sub><em>n</em></sub> closes in on <em>Ty</em>, because <em>T</em> is bounded, so the closure is invariant too. Any closed invariant subspace with <em>x</em> in it contains <em>Tx</em>, <em>T</em><sup>2</sup><em>x</em> and so on, all their mixes, and all limits.</p>
          <p>If there is an invariant subspace that is neither 0 nor everything, take <em>x</em> ≠ 0 in it: the mixes stay inside. If there is none, then the closure for any <em>x</em> ≠ 0 isn’t 0, so it is everything.</p>
        </TheoremProof>
        <Prose>If the space is so large that no sequence comes near every point, this settles it at once: one orbit can never fill the space, so there is always a room. The question is about the ordinary spaces.</Prose>
        <Prose>Many operators are known to have rooms. All compact ones do, by von Neumann in unpublished work for Hilbert spaces and by Nachman Aronszajn and Kennan Smith in 1954 for Banach spaces. In 1973 Victor Lomonosov showed it for every operator that commutes with a compact one other than 0, unless it is itself only a multiple of the identity. In the other direction, Per Enflo found a Banach space and an operator with no room at all; the paper came out in 1987 after years in circulation. Charles Read built one on ℓ<sup>1</sup> in 1985. And on a strange space made by Spiros Argyros and Richard Haydon, published in 2011, every operator is a multiple of the identity plus a compact one, so all have rooms.</Prose>
      </DemoSection>

      <DemoSection title="Two Ends of One Operator" try="Ask for any two numbers at the two ends. Then make the couplings smaller." demo={<TwoEndsDemo />} minHeight={1200}>
        <Prose>That left Hilbert space itself. On 2 December 2026 a five-page paper, written by the AI model Claude and released by its maker, Anthropic, described a bounded operator on ℓ<sup>2</sup> whose only closed invariant subspaces are 0 and the whole space.</Prose>
        <Prose>The operator is built in stages. At each stage many copies of a finite block are placed side by side and coupled very slightly. The couplings are chosen so that one and the same polynomial in the new operator can act as anything you like on the first copy, as anything else on the last, and almost as 0 between. With that freedom at every stage, any vector can be moved until it overlaps with any other, and nothing can be shut out.</Prose>
        <DeepDive title="How well has it been checked? Status, 26 December 2026" accentColor="fuchsia">
          <p>Lean proof, re-checked independently, not yet refereed. A formal proof in the language Lean 4 came out with the paper. Paul Pajo, an independent researcher, rebuilt it from the published files later in December and found that it rests on the three standard axioms of Lean and nothing else.</p>
          <p>The statement has been compared as well. In August 2025, long before the paper, a statement of the problem had been written down in Lean for a public collection kept at Google DeepMind. On 12 December Mira Leung entered a Lean proof that this older statement fails in a public registry called Palomar, which ran it again with several checking programs. A week earlier Lua Viana Reis had entered a stronger version there: the vectors <em>x</em>, <em>Tx</em>, <em>T</em><sup>2</sup><em>x</em>, … alone, without mixing, already come near every point, for every <em>x</em> ≠ 0. Both build on the published proof, so they check it and don’t replace it.</p>
          <p>Mathematicians have worked through the argument in public too. Cătălin Badea posted a detailed account two days after the paper. On 14 December Terence Tao posted an explanation of where the construction comes from, which ends with a complete proof. All this is strong evidence, though a referee’s report is something else.</p>
          <p>The claim contradicts two preprints of 2023, one by Enflo and one by Charles Neville, each of which announces that every operator on Hilbert space has an invariant subspace. Neither has been published in a journal as far as we know, and we found no public account of where they go wrong.</p>
          <p>Ideas from an earlier paper were used. In the autumn of 2026 OpenAI released a counterexample to a related question, whether some room is shared by all operators that commute with a given one. That proof is in Lean too, was re-run by MathVet, an independent reviewer, and isn’t yet refereed either.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Round Slices" try="Raise the dimension and turn the slice. How round does it get?" demo={<RoundSlicesDemo />} minHeight={1000}>
        <Prose>Banach spaces can be very strange. Is any part of Hilbert’s geometry in all of them? Aryeh Dvoretzky answered in 1961: every infinite-dimensional one contains, for each <em>n</em>, a slice of dimension <em>n</em> as close to round as you like. In 1971 Vitali Milman explained it by the behaviour of volume in high dimensions, where nearly every slice looks like nearly every other. That way of thinking has since spread far beyond this field.</Prose>
        <Prose>For slices of infinite dimension nothing of the kind is true. In 1992 Timothy Gowers and Bernard Maurey built a space in which no infinite-dimensional part splits into two such parts. Banach’s own questions fell one after another in these years, and Gowers received the Fields Medal in 1998 in part for this work.</Prose>
        <DeepDive title="Other answers claimed in 2026" accentColor="fuchsia">
          <p>OpenAI’s release of October 2026 also contains answers to these questions about Banach spaces and operators. Each comes with a Lean proof, re-run by MathVet, an independent reviewer, and none was refereed as of 26 December 2026.</p>
          <p>Tingley’s problem, 1987: a map from the unit sphere of one real Banach space onto that of another that keeps all distances extends to a linear one between the whole spaces.</p>
          <p>Two real separable Banach spaces can be matched by a map that stretches and shrinks distances by bounded factors only, and still not be the same as linear spaces.</p>
          <p>In a reflexive space, every map of a closed, bounded, convex set into itself that never increases a distance leaves some point where it is.</p>
          <p>Richard Kadison’s conjecture of 1955: every bounded representation of a C∗-algebra with a unit on a Hilbert space, if it sends the unit to the identity, can be turned by a change of coordinates into one that respects adjoints.</p>
          <p>The release also says that the ordinary axioms of set theory can’t decide whether every infinite-dimensional Banach space has an infinite-dimensional separable quotient. Of that claim only one half had been checked in this way, a counterexample that assumes the continuum hypothesis.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>An invariant subspace is a closed room that an operator never leaves. Every operator with an eigenvector has one, and so does every compact one.</li>
          <li>For some Banach spaces there are operators without any, by Enflo and Read. For Hilbert space such an operator was described in December 2026. Its Lean proof has been re-checked by outsiders and the argument written out by other mathematicians, but it is not yet refereed.</li>
          <li>However strange a space is, it has round slices of every finite dimension.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/logic/machines-that-prove">Machines That Prove</ModuleLink> for what a formal proof is worth, <ModuleLink href="/linear-algebra/eigenvectors">Eigenvectors</ModuleLink> for rooms of dimension one, and <ModuleLink href="/topology/fixed-points">Fixed Points</ModuleLink> for maps that must leave a point where it is.
        </p>
      </SummaryCard>
    </FunctionalAnalysisPageLayout>
  );
}
