import React from 'react';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/GaloisTheory/shared/DemoSection';
import { RootsFromRoots } from '@/components/GaloisTheory/Splitting/RootsFromRoots';
import { SplitItUp } from '@/components/GaloisTheory/Splitting/SplitItUp';
import { ThreeCopies } from '@/components/GaloisTheory/Splitting/ThreeCopies';

export default function SplittingFieldsPage() {
  return (
    <GaloisTheoryPageLayout slug="splitting-fields">
      <Opening title="Splitting Fields">
        Over the fractions x<sup>4</sup> − 2 cannot be taken apart. Let in one of its solutions, and a factor comes off. Go on until only factors of degree one are left. The field you then have is the home of the whole equation.
      </Opening>

      <DemoSection title="Break It Up" try="Adjoin roots until every one has a green ring. Then try another order, and other equations." demo={<SplitItUp />} minHeight={1500}>
        <Prose>
          The <strong>splitting field</strong> of a polynomial is what you get by adjoining all of its solutions. Sometimes one is enough. For x<sup>4</sup> − 2 the first solution brings its negative along, and a second step of degree 2 brings the other two. For most equations of degree 5 you have to adjoin four solutions, one after the other, in steps of degree 5, 4, 3 and 2.
        </Prose>
        <Prose>
          However you go about it, the degrees multiply to the same number. That is no accident, because the final field is the same. The number has a second meaning: it counts the symmetries in <Link href="/galois-theory/galois-group" className={LINK}>The Galois Group</Link>.
        </Prose>
      </DemoSection>

      <DemoSection title="Three Fields or One?" try="Compare x^{3} − 2 with x^{3} − 3x + 1. Show the three fields one by one." demo={<ThreeCopies />} minHeight={1350}>
        <Prose>
          A cubic has three solutions, so it gives three fields of degree 3. They are built in the same way, since the solutions cannot be told apart. But are they the same set of numbers? For x<sup>3</sup> − 2 they are not. One field lies on the real line and the other two spread over the plane. For x<sup>3</sup> − 3x + 1 the three fields are one.
        </Prose>
        <Result
          name="on normal extensions"
          statement={<>Let N be the splitting field of some polynomial with fractions as coefficients. If an unsplittable polynomial h with fractions as coefficients has one solution in N, then it has all of them there.</>}
        >
          <p>Let N = ℚ(r<sub>1</sub>, …, r<sub>n</sub>), where the r<sub>i</sub> are all solutions of f. A number β of N is a polynomial expression E(r<sub>1</sub>, …, r<sub>n</sub>) with fractions as coefficients. Shuffle the r<sub>i</sub> in all n! ways, and multiply the factors x − E(shuffled) together.</p>
          <p>The product does not change when you shuffle the r<sub>i</sub>. So its coefficients are symmetric in them, and are fractions. It is 0 at β. Since h does not split and is 0 at β too, h divides the product. So every solution of h is one of the numbers E(shuffled), and these lie in N.</p>
        </Result>
        <Prose>
          Fields with this property are called <strong>normal</strong>. They are the ones for which Galois theory works best.
        </Prose>
      </DemoSection>

      <DemoSection title="When One Solution Gives the Others" try="Put the yellow point on a root and follow the steps. Then start next to one." demo={<RootsFromRoots />} minHeight={1250}>
        <Prose>
          The solutions of x<sup>3</sup> − 3x + 1 have a secret. Square one of them and subtract 2, and you get another. Do it again and you get the third, and then you are back. So one solution gives all of them, by a formula with whole numbers only.
        </Prose>
        <Drawer title="Where x squared minus 2 comes from">
          <p>Put x = z + 1/z. Then x<sup>2</sup> − 2 = z<sup>2</sup> + 1/z<sup>2</sup>. So the step squares z. The solutions of x<sup>3</sup> − 3x + 1 are 2cos 40°, 2cos 80° and 2cos 160°. They belong to z of angle 40°, 80° and 160°, and squaring z doubles the angle. After 160° comes 320°, which has the same cosine as 40°.</p>
          <p>For a cubic that does not split over the fractions, such a formula exists exactly when the discriminant is the square of a fraction. For x<sup>3</sup> − 3x + 1 the discriminant is 81, and for x<sup>3</sup> − 2 it is −108.</p>
        </Drawer>
      </DemoSection>

      <Takeaways points={[
        <>The splitting field contains all solutions of an equation, and nothing more than that requires.</>,
        <>In a splitting field every unsplittable polynomial with fractions as coefficients has all of its solutions or none.</>,
        <>For some equations one solution gives all the others by a formula. For most it does not.</>,
      ]}>
        <Link href="/galois-theory/finding-the-group" className={LINK}>Finding the Group</Link> for the size of the splitting field of any equation, <Link href="/galois-theory/solving-the-cubic-and-quartic" className={LINK}>Solving the Cubic and the Quartic</Link> for the discriminant of a cubic, <ModuleLink href="/rings-and-fields/polynomial-rings">Polynomial Rings</ModuleLink> for polynomials that do not split, and <ModuleLink href="/algebraic-geometry/affine-varieties">Affine Varieties</ModuleLink> for solutions of equations in several unknowns.
      </Takeaways>
    </GaloisTheoryPageLayout>
  );
}
