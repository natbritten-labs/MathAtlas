import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/RealAnalysis/shared/Part';
import { ApproximationStudio } from '@/components/RealAnalysis/Approximating/ApproximationStudio';
import { RungeNodes } from '@/components/RealAnalysis/Approximating/RungeNodes';
import { BestApproximation } from '@/components/RealAnalysis/Approximating/BestApproximation';

export default function ApproximatingFunctionsPage() {
  return (
    <RealAnalysisPageLayout slug="approximating-functions">
      <Opening title="Approximating Functions">
        A computer can add and multiply, and that is nearly all. So it can work out polynomials. Is that enough? For any curve you can draw without lifting the pen, yes, as closely as you want. But finding the polynomial takes some care.
      </Opening>

      <Part
        title="Draw It, and They Will Follow"
        intro={<>Draw any curve over the white one. Choose a method and raise its degree. The second picture shows what is still wrong.</>}
        demo={<ApproximationStudio />}
        minHeight={1000}
      >
        <Fact name="Karl Weierstrass, 1885">Let f be continuous on a closed interval. For every ε &gt; 0 there is a polynomial that differs from f by less than ε everywhere on that interval.</Fact>
        <Drawer title="Sergei Bernstein’s proof by coin tossing">
          <p>Take a coin that shows heads with probability x, and toss it n times. If k of the tosses are heads, you are paid f(k/n). What do you get on average? The answer is a polynomial in x:</p>
          <p>B<sub>n</sub>(x) = the sum over k of f(k/n) · C(n, k) x<sup>k</sup>(1 − x)<sup>n−k</sup>.</p>
          <p>For large n the share of heads k/n is very likely close to x, and because f is continuous, f(k/n) is then close to f(x). How likely? The variance of k/n is x(1 − x)/n, which is at most 1/(4n), whatever x is. So by Chebyshev’s inequality the rare bad cases become rare for all x at once.</p>
          <p>Therefore the average is close to f(x), uniformly in x. Bernstein published this proof in 1912.</p>
        </Drawer>
      </Part>

      <Part
        title="Pinned in the Wrong Places"
        intro={<>The polynomial has to pass through all the amber nodes. More nodes should help. Try it, and then drag the nodes to where they do some good.</>}
        demo={<RungeNodes />}
        minHeight={1050}
      >
        <Prose>Carl Runge found this in 1901, with a function just like the first one here. The trouble comes from the complex plane: 25x<sup>2</sup> + 1 is zero at x = i/5 and −i/5, too close to the interval for evenly spaced nodes. With Chebyshev’s nodes the error for this function goes to 0.</Prose>
        <Fact name="Georg Faber, 1914">No table of nodes, fixed in advance, works for every continuous function. For each there is a continuous function whose interpolating polynomials do not converge uniformly to it.</Fact>
      </Part>

      <Part
        title="The Best There Is"
        intro={<>Among all polynomials of one degree, one has the least largest error. Look at the second picture to see how you recognise it, and tilt it to spoil it.</>}
        demo={<BestApproximation />}
        minHeight={1100}
      >
        <Fact name="equioscillation">
          Let f be continuous on a closed interval. A polynomial p of degree at most n has the least largest error if and only if f − p reaches that error, with alternating signs, at n + 2 points or more. There is exactly one such p.
        </Fact>
        <Prose>Why does that settle it? Suppose q were better. At each of the n + 2 points, q would have to lie on the same side of p as f does. So q − p would change its sign n + 1 times and have n + 1 zeros, but its degree is at most n. The demo finds the polynomial with an exchange method published by Evgeny Remez in 1934, on 2,001 points of the interval.</Prose>
      </Part>

      <Closing
        points={[
          <>Every continuous function on a closed interval is a uniform limit of polynomials.</>,
          <>More data can make a polynomial worse, if the points are in the wrong places.</>,
          <>The best polynomial of its degree shares out its error evenly.</>,
        ]}
      >
        <LessonLink slug="function-sequences">Sequences of Functions</LessonLink> for the tube behind the word “everywhere”, <ModuleLink href="/fourier/convergence-and-gibbs">Convergence and Gibbs</ModuleLink> for waves at a jump, and <ModuleLink href="/measure-theory/lp-spaces">Lp Spaces</ModuleLink> for other ways to measure the distance of two functions.
      </Closing>
    </RealAnalysisPageLayout>
  );
}
