import React from 'react';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/GaloisTheory/shared/DemoSection';
import { BringSolver } from '@/components/GaloisTheory/Klein/BringSolver';
import { ShrinkTheQuintic } from '@/components/GaloisTheory/Klein/ShrinkTheQuintic';
import { TurningIcosahedron } from '@/components/GaloisTheory/Klein/TurningIcosahedron';

export default function TheQuinticSolvedAnywayPage() {
  return (
    <GaloisTheoryPageLayout slug="the-quintic-solved-anyway">
      <Opening title="The Quintic, Solved Anyway">
        Root signs cannot solve every quintic. But who says that root signs are all we may use? The obstacle is a group with 60 members. And there is a famous solid with exactly 60 turns. In 1884 Felix Klein wrote a whole book on how the one solves the other.
      </Opening>

      <DemoSection title="The Icosahedron Solves It" try="Drag Z once round 0 or 1. Watch the five numbers trade places while the point walks over the solid." demo={<TurningIcosahedron />} minHeight={1500}>
        <Prose>
          The thirty edges of an icosahedron come in five colours, six edges each. The edges of one colour lie along three directions at right angles. Each turn of the solid shuffles the five colours, and always evenly. All 60 even shuffles of five things occur. This is the group A<sub>5</sub>, which no chain of root signs can take apart.
        </Prose>
        <Result
          name="on Klein’s function"
          statement={<>There is a fraction Z of two polynomials of degree 60 at most, on the sphere seen as the complex numbers with ∞, such that Z has the same value at two points exactly when a turn of the icosahedron takes one to the other.</>}
        >
          <p>Let f, H and T be the polynomials that are 0 at the 12 corners, the 20 middles of faces and the 30 middles of edges, one of the points being put at ∞ if needed. A turn takes the corners to corners, so it changes f only by a factor. The same holds for H and T. The factors cancel in Z = H<sup>3</sup>/(1728 f<sup>5</sup>), with the signs suitably chosen. So Z does not change under turns.</p>
          <p>H<sup>3</sup> and f<sup>5</sup> both have degree 60, and they have no zeros in common. So Z takes each value 60 times, if you count repeated solutions.</p>
          <p>A point in general position has 60 different images under the turns, and all share one value. So these are all the points with that value. For the special points, the value ∞ belongs to the 12 corners, 5 times each, and 0 to the 20 middles of faces, 3 times each. At the 30 middles of edges the value is taken twice. This makes 60 each time.</p>
        </Result>
        <Prose>
          So to solve Z(p) = Z you need to find a point whose 60 images are known. A quintic without a root formula can be turned into such an equation with a few square roots. Then one solution p gives all five x by arithmetic.
        </Prose>
      </DemoSection>

      <DemoSection title="One New Kind of Root" try="Type a quintic. Then carry a out from 0 and see five paths begin." demo={<BringSolver />} minHeight={1450}>
        <Prose>
          The equation x<sup>5</sup> = a gives the fifth root. In the same spirit, let w be the solution of w<sup>5</sup> + w + a = 0 that starts at 0 when a does. This is one new function of one number. Call it the <strong>Bring radical</strong>. With this one function and the ordinary roots, every quintic can be solved.
        </Prose>
        <Prose>
          Charles Hermite went a different way in 1858. He solved this short quintic with elliptic modular functions, much as cosines solve a cubic with three real solutions. Leopold Kronecker and Francesco Brioschi found further ways in the same year. None of this contradicts Abel, since these functions are not made with root signs.
        </Prose>
      </DemoSection>

      <DemoSection title="Three Terms Vanish" try="Let the machine change x into y, and watch the bars. Which two are left?" demo={<ShrinkTheQuintic />} minHeight={1350}>
        <Prose>
          A quintic has five coefficients, so its solutions seem to depend on five numbers. How can a function of one number do? Replace each solution x by a new number y = p + qx + rx<sup>2</sup> + sx<sup>3</sup> + tx<sup>4</sup>. The five values of y solve another quintic. Choose p, q, r, s, t well and three of its terms vanish.
        </Prose>
        <Result
          name="Bring’s reduction"
          statement={<>Take a quintic that cannot be solved with roots. With square roots and one cube root you can find a substitution as above, after which it reads y<sup>5</sup> + ay + b = 0. Each x can be got back from its y by arithmetic.</>}
        >
          <p>The coefficient of y<sup>4</sup> is an expression of degree 1 in p, q, r, s, t. The one of y<sup>3</sup> has degree 2, and that of y<sup>2</sup> has degree 3. All three should be 0. Only the ratios of the five unknowns matter.</p>
          <p>The first condition removes one unknown. The four that are left are points in space, if you count ratios. There the second condition is a surface of degree 2, and such a surface contains straight lines. To find one takes only square roots. Along the line the third condition is a cubic equation in one unknown, so square roots and a cube root solve it.</p>
          <p>The roots used so far cannot have solved the quintic, so its group over the enlarged field still contains all 60 even shuffles. So the five values of y are all different or all equal. If they were equal, each would be 0, as their sum is 0. Then a polynomial of degree at most 4 would be 0 at five different x, which is impossible. So they are different, x<sub>i</sub> and y<sub>i</sub> are left alone by the same symmetries, and by the fundamental theorem x<sub>i</sub> can be found from y<sub>i</sub>.</p>
        </Result>
        <Drawer title="And degree six and higher?">
          <p>Similar substitutions bring the general sextic down to two free numbers, and the general equation of degree seven to three. Can one do better? David Hilbert expected that degree seven really needs functions of three numbers, and made it the thirteenth problem of his famous list from 1900.</p>
          <p>For functions that are only continuous, Andrey Kolmogorov and Vladimir Arnold showed in 1957 that two numbers are always enough. For algebraic functions, which Hilbert also asked about, the question is still open, as of December 2026.</p>
        </Drawer>
      </DemoSection>

      <Takeaways points={[
        <>The turns of the icosahedron are the 60 even shuffles of five colours.</>,
        <>Square roots and a cube root bring any quintic to a form with one free number.</>,
        <>One new function then solves it. The impossibility is about root signs, and about them alone.</>,
      ]}>
        <Link href="/galois-theory/no-formula-for-the-quintic" className={LINK}>No Formula for the Quintic</Link> for what root signs cannot do, <ModuleLink href="/convexity-and-polytopes/the-five-solids">The Five Solids</ModuleLink> for the icosahedron, <ModuleLink href="/group-theory/symmetry-and-shape">Symmetry and Shape</ModuleLink> for turns of solids, <ModuleLink href="/complex-analysis/mobius-transformations">Möbius Transformations</ModuleLink> for turns of the sphere as fractions, and <ModuleLink href="/simple-groups/alternating-groups">Alternating Groups</ModuleLink> for A<sub>5</sub>.
      </Takeaways>
    </GaloisTheoryPageLayout>
  );
}
