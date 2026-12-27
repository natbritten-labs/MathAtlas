import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/DiffEquations/shared/Part';
import { LinearizationDemo } from '@/components/DiffEquations/Stability/LinearizationDemo';
import { LyapunovDemo } from '@/components/DiffEquations/Stability/LyapunovDemo';
import { ShowerDemo } from '@/components/DiffEquations/Stability/ShowerDemo';

export const metadata: Metadata = {
  title: 'Stability | Differential Equations | MathAtlas',
  description: 'Zoom in on a point of rest until its law turns straight, catch a flow in a bowl to prove that it comes home, and find out why a slow shower scalds eager people.',
};

export default function StabilityPage() {
  return (
    <DiffEquationsPageLayout slug="stability">
      <Opening title="Stability">
        Push something that is at rest, a little. Does it come back? Everything we see standing still for long must pass this test, from bridges to body temperature. Often a look through a microscope gives the answer, but not always.
      </Opening>

      <Part title="A Point of Rest Under the Microscope" intro="Zoom in and watch the curved law straighten out. Then try the two laws with a secret." demo={<LinearizationDemo />} minHeight={1200}>
        <Prose>
          Close to a point of rest, a smooth law looks more and more like a linear one. Its matrix holds the four slopes there. Linear laws can be solved completely, so the eigenvalues of this matrix often tell what the curved law does nearby.
        </Prose>
        <Formula>z′ = F(z), &nbsp; F(p) = 0 &nbsp; ⟹ &nbsp; (z − p)′ ≈ J (z − p), &nbsp; J = DF(p)</Formula>
        <Fact name="Linearised stability">
          Let F be continuously differentiable with F(p) = 0. If every eigenvalue of J has negative real part, then p is asymptotically stable: every solution that starts close enough to p stays close and tends to p. If some eigenvalue has positive real part, p is unstable.
        </Fact>
        <Prose>
          If no eigenvalue has real part zero, even more is true. By a theorem of Philip Hartman and David Grobman, a continuous change of coordinates near p turns the curved flow into the straight one. If a real part is zero and none is positive, the linear part is silent. Two of the laws above have the same linear part, a pure rotation. One of them pulls everything in and the other pushes everything out.
        </Prose>
      </Part>

      <Part title="Catch It in a Bowl" intro="Drop the ball anywhere. Then turn and stretch the bowl until it covers as many safe starts as you can." demo={<LyapunovDemo />} minHeight={1250}>
        <Prose>
          In 1892 Aleksandr Lyapunov found a way to prove stability without solving anything. Look for a height V, lowest at the point of rest, that falls along every arrow of the law. Then every path has to run downhill, and there is only one place to end.
        </Prose>
        <Fact name="Lyapunov’s theorem">
          Let F be continuously differentiable near p with F(p) = 0, and let V be continuously differentiable near p with V(p) = 0 and V &gt; 0 elsewhere. If ∇V · F &lt; 0 near p, except at p itself, then p is asymptotically stable. Every solution that starts in a bounded region V ≤ c on which this holds stays there and tends to p.
        </Fact>
        <Prose>
          No general recipe is known for finding V. For linear laws it takes a few linear equations, and that is the first button above. For others, people guess with the help of energy, and computers now guess too.
        </Prose>
        <Drawer title="Machines that look for bowls">
          <p>In 2024 Alberto Alfarano, François Charton and Amaury Hayat trained a language model on pairs of laws and bowls, made by starting from the bowl. On random polynomial systems it found a Lyapunov function for 10.1% of them, against 2.1% for the best earlier method. For systems that were not polynomial, where no general method existed, it succeeded in 12.7% of the cases. A guess of this kind can then be checked, which is much easier than finding it.</p>
        </Drawer>
      </Part>

      <Part title="The Shower That Answers Late" intro="Make the rule more eager, or the pipe longer. Then take the tap yourself." demo={<ShowerDemo />} minHeight={1250}>
        <Prose>
          The rule is as simple as can be: if the water is too cold, turn the tap up, and faster the colder it is. Without a pipe this always works. With a pipe you feel the water of some seconds ago, and the same rule can swing out of control.
        </Prose>
        <Formula>e′(t) = −k e(t − τ)</Formula>
        <Fact name="How late is too late">
          Let k &gt; 0 and τ &gt; 0. Every solution of e′(t) = −k e(t − τ) tends to 0 exactly if kτ &lt; π/2. If kτ &gt; 1/e, every solution swings for ever through zero. If kτ ≤ 1/e, there are solutions that do not swing.
        </Fact>
        <Prose>
          To know the future here, one number is not enough. You need the error at every moment of the last τ seconds, because all that water is still in the pipe. Delays of this kind make stocks swing in <ModuleLink href="/cycles-and-chaos/the-beer-game">supply chains</ModuleLink>, and they are one reason why drivers in dense traffic brake in waves.
        </Prose>
        <Drawer title="Where π/2 comes from">
          <p>Try e(t) = e<sup>st</sup>. This solves the equation if s = −k e<sup>−sτ</sup>. For no delay s is −k. As the delay grows, roots s wander over the complex plane, and stability is lost when a pair of them reaches the imaginary axis.</p>
          <p>Put s = iω. The sizes give ω = k. The directions give i = −e<sup>−iωτ</sup>, first true at ωτ = π/2. So the first swing that does not fade has kτ = π/2, and it lasts exactly four delays.</p>
        </Drawer>
      </Part>

      <Closing points={[
        'Near a point of rest a smooth law is almost linear, and its eigenvalues decide unless a real part is zero.',
        'A height that falls along every arrow proves stability and shows a region that is safe.',
        'A rule that is safe at once can be dangerous when it acts late.',
      ]}>
        <Link href="/diff-equations/balancing-acts" className={LINK}>Balancing Acts</Link> for making an unstable thing stand, <Link href="/diff-equations/bifurcations" className={LINK}>Bifurcations</Link> for the moment when stability is lost, and <ModuleLink href="/functional-analysis/when-eigenvalues-mislead">When Eigenvalues Mislead</ModuleLink> for stable laws that first grow a great deal.
      </Closing>
    </DiffEquationsPageLayout>
  );
}
