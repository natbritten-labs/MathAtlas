import React from 'react';
import type { Metadata } from 'next';
import { SchanuelsConjecturePageLayout } from '@/components/SchanuelsConjecture/SchanuelsConjecturePageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/SchanuelsConjecture/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SeriesSqueeze } from '@/components/SchanuelsConjecture/Hermite/SeriesSqueeze';
import { HermiteSqueeze } from '@/components/SchanuelsConjecture/Hermite/HermiteSqueeze';
import { PadeTower } from '@/components/SchanuelsConjecture/Hermite/PadeTower';

export const metadata: Metadata = {
  title: 'Hermite’s Proof That e Is Transcendental | Schanuel’s Conjecture | MathAtlas',
  description: 'Run the 1873 proof with exact whole numbers. Choose any polynomial in e and watch a whole number and a leftover below 1 refuse to cancel.',
};

export default function HermiteAndEPage() {
  return (
    <SchanuelsConjecturePageLayout slug="hermite-and-e">
      <Opening title="Hermite and e">
        Nearly every proof in this subject uses one trick. Find a whole number that is not zero, and show that it is smaller than 1. Here is where the trick began.
      </Opening>

      <Part
        title="Why e Is Not a Fraction"
        intro={<>Start with the smallest version of the trick. Joseph Fourier found this argument, and it was printed in 1815.</>}
        demo={<SeriesSqueeze />}
        minHeight={700}
      >
        <Prose>That rules out fractions, the roots of polynomials of degree one. A polynomial such as <i>e</i><sup>4</sup> − 5<i>e</i> − 3 needs a cleverer whole number.</Prose>
      </Part>

      <Part
        title="Run Hermite’s Proof"
        intro={<>Choose whole numbers and form <i>S</i>, a polynomial in <i>e</i>. Could it be zero? Multiply it by the right whole number and it splits in two: a whole number that a prime <i>p</i> does not divide, and a leftover that dies away as <i>p</i> grows.</>}
        demo={<HermiteSqueeze />}
        minHeight={1120}
      >
        <Fact kind="Theorem" name="Charles Hermite, 1873"><i>e</i> is transcendental.</Fact>
        <Drawer title="Where the whole number comes from">
          <p>Let <i>f</i>(x) = x<sup>p−1</sup>(x − 1)<sup>p</sup>…(x − n)<sup>p</sup>, and multiply <i>S</i> by the integral of <i>f</i>(x)<i>e</i><sup>−x</sup> from 0 to infinity, divided by (p − 1)!. This is David Hilbert’s version from 1893.</p>
          <p>For the term a<sub>k</sub><i>e</i><sup>k</sup>, cut the integral at x = k. From k to infinity, slide the variable by k: the power of <i>e</i> cancels and you get a sum of factorials times whole numbers. The integral of x<sup>j</sup><i>e</i><sup>−x</sup> is j!, so this part is whole, and it stays whole after dividing by (p − 1)!. For k ≥ 1 every factorial is at least p!, so p divides the result. For k = 0 one term escapes, a<sub>0</sub> times (n!)<sup>p</sup> up to sign. A prime larger than a<sub>0</sub> and n does not divide it.</p>
          <p>From 0 to k, the integrand is at most a fixed number to the power p, and dividing by (p − 1)! makes it as small as you like.</p>
        </Drawer>
      </Part>

      <Part
        title="Fractions That Hug the Exponential"
        intro={<>Hermite was led to his integral by approximating the exponential function itself, with one polynomial divided by another.</>}
        demo={<PadeTower />}
        minHeight={900}
      >
        <Prose>With degrees 1, 2, 3 and 4 and x = 1 you get 3, 19/7, 193/71 and 2721/1001. All of them also appear in the continued fraction of <i>e</i>.</Prose>
      </Part>

      <Closing
        points={[
          <>A whole number smaller than 1 in size has to be 0. If a proof also shows that it is not 0, something assumed along the way was wrong.</>,
          <>Fourier’s argument shows that <i>e</i> is not a fraction, and Hermite’s shows that <i>e</i> is a root of no whole-number polynomial.</>,
          <>Hermite’s proof is effective. For the polynomial you choose, a definite prime settles the matter.</>,
        ]}
      >
        <ModuleLink href="/real-analysis/power-series-and-smooth-functions">Power Series and Smooth Functions</ModuleLink> for the series of <i>e</i>, and <ModuleLink href="/diophantine-approximation/continued-fractions">Continued Fractions</ModuleLink>.
      </Closing>
    </SchanuelsConjecturePageLayout>
  );
}
