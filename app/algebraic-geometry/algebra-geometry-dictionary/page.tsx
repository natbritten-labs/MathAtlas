import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/AlgebraicGeometry/shared/DemoSection';
import { DictionaryExplorer } from '@/components/AlgebraicGeometry/Dictionary/DictionaryExplorer';
import { ArrowsReverse } from '@/components/AlgebraicGeometry/Dictionary/ArrowsReverse';
import { IntoPieces } from '@/components/AlgebraicGeometry/Dictionary/IntoPieces';

const ROWS: [string, string][] = [
  ['a variety', 'an ideal that contains every polynomial with a power in it'],
  ['a smaller variety inside it', 'a larger ideal'],
  ['a point', 'a maximal ideal'],
  ['a variety in one piece', 'a prime ideal'],
  ['two varieties put together', 'the overlap of two ideals'],
  ['where two varieties meet', 'the sum of two ideals, with roots of its members added'],
  ['a map from X to Y', 'a homomorphism from functions on Y to functions on X'],
];

export default function DictionaryPage() {
  return (
    <AlgebraicGeometryPageLayout slug="algebra-geometry-dictionary">
      <PageHeader title="The Algebra–Geometry Dictionary" theme="violet">
        <p>
          A shape can be described by the points in it, or by the polynomials that are zero on it. The two descriptions hold the same information, so anything you do on one side has a counterpart on the other. Often one side is much easier.
        </p>
      </PageHeader>

      <DemoSection title="Four Things to Do with Ideals" try="Drag the two shapes about, and watch what adding their equations leaves. Then divide." demo={<DictionaryExplorer />} minHeight={900}>
        <Prose>
          The <strong>ideal</strong> of some equations is the set of everything that follows from them by multiplying with polynomials and adding. More equations mean fewer points. So adding ideals makes shapes smaller, and intersecting ideals makes them larger. The dictionary turns everything upside down.
        </Prose>
        <TheoremProof kind="Fact" name="products and unions" statement="Over any field, V(I · J) = V(I) ∪ V(J)." accent="violet">
          <p>If p lies in V(I), then every f in I is zero at p, so every product f · g with g in J is zero there, and p lies in V(I · J). The same holds for V(J).</p>
          <p>Suppose p is in neither. Then some f in I has f(p) ≠ 0 and some g in J has g(p) ≠ 0. In a field a product of non-zero numbers is not zero, so f · g is not zero at p, and p is not in V(I · J).</p>
        </TheoremProof>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-left text-sm">
            <caption className="p-3 text-left text-xs text-muted-foreground">The dictionary over the complex numbers</caption>
            <thead className="border-b bg-muted/50"><tr><th scope="col" className="p-2.5 font-semibold">Geometry</th><th scope="col" className="p-2.5 font-semibold">Algebra</th></tr></thead>
            <tbody className="divide-y">
              {ROWS.map(([a, b]) => <tr key={a}><td className="p-2.5">{a}</td><td className="p-2.5 text-muted-foreground">{b}</td></tr>)}
            </tbody>
          </table>
        </div>
        <Prose>
          The first line of the table is <LessonLink slug="nullstellensatz">The Nullstellensatz</LessonLink>: it says that no shape is described by two different ideals of that kind. Over the real numbers the table fails. The equations x<sup>2</sup> + 1 = 0 and 1 = 0 have the same real picture, namely nothing.
        </Prose>
      </DemoSection>

      <DemoSection title="Arrows Turn Round" try="Move the green point, then change the map and watch where the curve comes from." demo={<ArrowsReverse />} minHeight={860}>
        <Prose>
          A polynomial map carries points from one plane to another. A function lives at the far end: feed it the image of a point and it becomes a function on the near end. So a map of shapes from X to Y gives a map of functions from Y to X. Over the complex numbers, every homomorphism between the rings of functions that fixes the constants comes from exactly one map of shapes.
        </Prose>
        <Formula>g(u, v) ⟼ g(u(x, y), v(x, y))</Formula>
      </DemoSection>

      <DemoSection title="Is It One Curve or Several?" try="Open the disguised curve, then walk x round each special point." demo={<IntoPieces />} minHeight={900}>
        <Prose>
          A curve is <strong>irreducible</strong> when its equation has no factors. The real picture is no guide: a smooth cubic can have two real parts and still be one curve. Over the complex numbers there is a geometric test. Fix x and look at the values of y. Let x wander round and come back. If some walk takes any one value of y to any other, there is one piece.
        </Prose>
        <DeepDive title="Why does walking find the factors?" accentColor="violet">
          <p>
            Follow the values y<sub>1</sub>, …, y<sub>n</sub> above x. If a group of them is only ever permuted among itself, then the coefficients of the product of (y − y<sub>i</sub>) over that group return to their values after every walk. So they are honest functions of x with no branching, and since they grow no faster than a power of x, they are rational functions. That
            product is a factor of the equation.
          </p>
          <p>Computer algebra systems use this idea in earnest to factorise polynomials with inexact coefficients.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Adding ideals intersects shapes. Multiplying or intersecting ideals unites them.</li>
          <li>A map of shapes in one direction is a map of functions in the other.</li>
          <li>Irreducible complex curves are those whose sheets are all joined by walks round the branch points.</li>
          <li>The dictionary is exact over an algebraically closed field, such as the complex numbers.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/schemes">Schemes</ModuleLink>, where every ring is allowed to be a shape, and <ModuleLink href="/rings-and-fields">Rings and Fields</ModuleLink> for prime and maximal ideals.
        </p>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}
