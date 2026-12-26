import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FunctionalAnalysisPageLayout } from '@/components/FunctionalAnalysis/FunctionalAnalysisPageLayout';
import { DemoSection, Prose } from '@/components/FunctionalAnalysis/shared/DemoSection';
import { SeparateShapesDemo } from '@/components/FunctionalAnalysis/Planes/SeparateShapesDemo';
import { ExtendDemo } from '@/components/FunctionalAnalysis/Planes/ExtendDemo';
import { EveryLimitDemo } from '@/components/FunctionalAnalysis/Planes/EveryLimitDemo';

export const metadata: Metadata = {
  title: 'Slicing with Planes | Functional Analysis | MathAtlas',
  description:
    'The Hahn–Banach theorem by hand. Separate convex shapes, extend a functional without raising its norm, and assign limits to sequences that never settle.',
};

export default function SlicingWithPlanesPage() {
  return (
    <FunctionalAnalysisPageLayout slug="slicing-with-planes">
      <PageHeader title="Slicing with Planes" theme="fuchsia">
        <p>Two islands with no bays can always be parted by a straight line. That sounds too plain to be a theorem. In a space of functions it is one of the most useful there is, because a straight cut there is a question that tells two sets apart.</p>
      </PageHeader>

      <DemoSection title="Part the Shapes" try="Drag the corners and tilt the line. Then give the blue shape a dent and put the gold one near it." demo={<SeparateShapesDemo />} minHeight={1050}>
        <Prose>A line cuts the plane into the points where some functional is below a number and those where it is above. So to cut between two convex sets is to find one number, read off linearly, that is small on the one and large on the other. Hermann Minkowski used such cuts in finite dimensions around 1900.</Prose>
        <Prose>The idea does a great deal of work. To show that a point does not belong to a closed convex set, produce a cut. In economics the cut is a list of prices, in optimization it is a proof that no better solution exists, and in learning it is the line between two classes.</Prose>
      </DemoSection>

      <DemoSection title="One Direction at a Time" try="Turn the line and set its value. The interval shows what may still be chosen. Can you make it shrink to a point?" demo={<ExtendDemo />} minHeight={1050}>
        <Prose>Suppose a functional is known only along a line, where it never exceeds the length. Can it be extended to the whole space without breaking that bound? In the plane you have to choose one more number, and the question is whether anything is allowed.</Prose>
        <TheoremProof name="the key step of Hahn–Banach" accent="fuchsia" statement={<>Let φ be a functional on a subspace <em>M</em> of a real normed space, with φ(<em>m</em>) ≤ ‖<em>m</em>‖ for all <em>m</em> in <em>M</em>, and let <em>v</em> be a vector outside <em>M</em>. Then φ can be extended to <em>M</em> and <em>v</em> together with the same bound.</>}>
          <p>We have to choose a number <em>c</em> for φ(<em>v</em>). The bound is needed for all <em>m</em> + <em>tv</em>. Dividing by the size of <em>t</em>, it comes down to two families of conditions:</p>
          <Formula>φ(<em>m</em>) − <span className="font-sans">‖</span><em>m</em> − <em>v</em><span className="font-sans">‖</span> ≤ <em>c</em> ≤ <span className="font-sans">‖</span><em>n</em> + <em>v</em><span className="font-sans">‖</span> − φ(<em>n</em>)   for all <em>m</em> and <em>n</em> in <em>M</em>.</Formula>
          <p>Such a <em>c</em> exists if every left-hand side is at most every right-hand side. And so it is, by the triangle inequality:</p>
          <Formula>φ(<em>m</em>) + φ(<em>n</em>) = φ(<em>m</em> + <em>n</em>) ≤ <span className="font-sans">‖</span><em>m</em> + <em>n</em><span className="font-sans">‖</span> ≤ <span className="font-sans">‖</span><em>m</em> − <em>v</em><span className="font-sans">‖</span> + <span className="font-sans">‖</span><em>n</em> + <em>v</em><span className="font-sans">‖</span>.</Formula>
        </TheoremProof>
        <Prose>Do this for one direction after another. If a list of directions reaches everything, as in all the usual spaces, that is the end of the proof. In general a principle such as Zorn’s lemma is needed to go through them all. Eduard Helly had the step in 1912, Hans Hahn the general theorem in 1927, and Stefan Banach found it again in 1929.</Prose>
        <DeepDive title="What it is good for" accentColor="fuchsia">
          <p>Take any vector <em>x</em> other than 0. On the line through <em>x</em>, let φ(<em>tx</em>) = <em>t</em>‖<em>x</em>‖, and extend. So there is a functional of norm 1 whose value at <em>x</em> is ‖<em>x</em>‖. It follows that a vector is known completely by the answers to all bounded questions, and that every normed space sits inside the dual of its dual without any change of length.</p>
          <p>Without the theorem, we couldn’t be sure that an unfamiliar space has any continuous functionals at all, apart from 0. Some spaces that lack a norm really have none: the functions measured by the average of √|<em>f</em>| are an example.</p>
        </DeepDive>
        <DeepDive title="How much choice does it take?" accentColor="fuchsia">
          <p>The theorem for all spaces can’t be proved from the ordinary axioms of set theory without some form of the axiom of choice, though it needs less than the full axiom. It is strong enough to have strange consequences. In 1991 Matthew Foreman and Friedrich Wehrung derived from it a set that has no volume, and Janusz Pawlikowski derived the paradox of Banach and Tarski, in which a ball is taken apart and put together as two.</p>
          <p>For spaces that some sequence comes near to everywhere, no such axiom is needed.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Limit for Everything" try="Change the pattern and lengthen the window. Then switch to ever longer blocks." demo={<EveryLimitDemo />} minHeight={900}>
        <Prose>The sequence 0, 1, 0, 1, … has no limit. Could one be assigned anyway, in a way that respects sums, keeps its order, leaves ordinary limits as they are, and doesn’t care where the sequence starts? If <em>L</em> is its limit, then the sequence 1, 0, 1, 0, … has the same limit <em>L</em>, and the two add up to 1, 1, 1, …. So <em>L</em> = ½, whatever the method.</Prose>
        <Prose>Hahn–Banach says that there is such a method for all bounded sequences at once. It can’t be written down, and for some sequences different methods give different answers. The longer blocks here are of that kind.</Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Two closed convex sets that don’t meet can be parted by a functional if one of them is compact. This is the Hahn–Banach theorem in pictures.</li>
          <li>A bounded functional on a subspace always extends to the whole space without growing. One step needs only the triangle inequality.</li>
          <li>There are therefore enough functionals to tell all points apart. For general spaces the proof uses a form of the axiom of choice.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/set-theory/axiom-of-choice">The Axiom of Choice</ModuleLink> for the principle behind the last step, <ModuleLink href="/measure-theory/banach-tarski">Banach–Tarski</ModuleLink> for what it can lead to, <ModuleLink href="/machine-learning/classification">Classification</ModuleLink> for lines between classes, and <ModuleLink href="/real-analysis/limsup-and-subsequences">Limsup and Subsequences</ModuleLink> for sequences that don’t settle.
        </p>
      </SummaryCard>
    </FunctionalAnalysisPageLayout>
  );
}
