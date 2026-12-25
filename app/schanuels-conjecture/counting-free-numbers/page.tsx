import React from 'react';
import type { Metadata } from 'next';
import { SchanuelsConjecturePageLayout } from '@/components/SchanuelsConjecture/SchanuelsConjecturePageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/SchanuelsConjecture/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ShapeOfFreedom } from '@/components/SchanuelsConjecture/Freedom/ShapeOfFreedom';
import { TwoMeters } from '@/components/SchanuelsConjecture/Freedom/TwoMeters';
import { CrossingCurves } from '@/components/SchanuelsConjecture/Freedom/CrossingCurves';

export const metadata: Metadata = {
  title: 'Counting Free Numbers: Transcendence Degree | Schanuel’s Conjecture | MathAtlas',
  description: 'How many numbers in a list are truly free of each other? See transcendence degree as the dimension of a shape, and why e + π and eπ cannot both be algebraic.',
};

export default function CountingFreeNumbersPage() {
  return (
    <SchanuelsConjecturePageLayout slug="counting-free-numbers">
      <Opening title="Counting Free Numbers">
        To say that <i>e</i> and π have nothing to do with each other, you need a way of counting how many numbers in a list are truly free.
      </Opening>

      <Part
        title="The Shape of Freedom"
        intro={<>Build three quantities a, b and c from free ones, and plot them together. If a polynomial links them, the points are stuck on a surface or a curve.</>}
        demo={<ShapeOfFreedom />}
        minHeight={940}
      >
        <Fact kind="Definition">
          Numbers are algebraically independent if no polynomial with whole-number coefficients, other than 0, gives 0 when you put them in. The transcendence degree of a list is the size of the largest independent part of it.
        </Fact>
      </Part>

      <Part
        title="Two Meters"
        intro={<>There is also a weaker way to be independent, which only looks at sums. Put numbers on the list and compare the two counts.</>}
        demo={<TwoMeters />}
        minHeight={760}
      >
        <Prose>
          Keep the two apart. The powers π, π<sup>2</sup>, π<sup>3</sup> and so on are all independent for sums, because π is transcendental. But there is only one free number among them.
        </Prose>
      </Part>

      <Part
        title="At Most One of Them"
        intro={<>Is <i>e</i> + π algebraic? Is <i>e</i>π? Think of all points (x, y) with the same sum as (<i>e</i>, π), and all points with the same product.</>}
        demo={<CrossingCurves />}
        minHeight={900}
      >
        <Drawer title="What is known about e and π together">
          <p>Each of them is transcendental. If they were linked by a polynomial, their transcendence degree would be 1. If not, it would be 2, and then every quantity you can make from both of them, such as <i>e</i> + π, <i>e</i>π or <i>e</i>/π, would be transcendental.</p>
          <p>Before 2026 nobody could rule out a link. Schanuel’s conjecture says that there is none. Yuri Nesterenko did prove in 1996 that π and <i>e</i><sup>π</sup> are algebraically independent, by quite a different method.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>The transcendence degree counts the free numbers in a list. It is the dimension of the shape that the list would trace out.</>,
          <>Being independent for sums is much weaker than being free.</>,
          <>At least one of <i>e</i> + π and <i>e</i>π is transcendental, and that much is easy.</>,
        ]}
      >
        <ModuleLink href="/algebraic-geometry/affine-varieties">Affine Varieties</ModuleLink> for shapes cut out by polynomials, and <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for rank and dimension.
      </Closing>
    </SchanuelsConjecturePageLayout>
  );
}
