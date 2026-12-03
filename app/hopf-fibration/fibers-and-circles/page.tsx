'use client';

import { HopfFibrationPageLayout } from '@/components/HopfFibration/HopfFibrationPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SingleFiberViewer } from '@/components/HopfFibration/SingleFiberViewer';
import { FiberAnimator } from '@/components/HopfFibration/FiberAnimator';
import { LatitudeFibersDemo } from '@/components/HopfFibration/LatitudeFibersDemo';

export default function FibersAndCirclesPage() {
  return (
    <HopfFibrationPageLayout slug="fibers-and-circles">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          What Is the Hopf Fibration?
        </h2>
        <p className="text-foreground/80">
          Every point on an ordinary sphere has a whole circle hiding behind it in four
          dimensions. Pick points, sweep them around, and watch those circles fill space.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Single Fiber Viewer
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a base point on S² from the menu and watch its fiber appear. The colored dot on
          the small sphere marks your point. Notice that the south pole gives a straight line,
          while other points give circles of different sizes.
        </p>
        <SingleFiberViewer />
        <DeepDive title="What Is the Hopf Fibration?" accentColor="purple">
          <p>
            The Hopf fibration, discovered by Heinz Hopf in 1931, is a mapping from the
            3-sphere (S³) to the 2-sphere (S²). The key insight: <strong>every point
            on the ordinary sphere S² corresponds to a circle inside the higher-dimensional
            S³</strong>. These circles are called <em>fibers</em>.
          </p>
          <p>
            Formally, it is a fiber bundle S¹ → S³ → S², meaning the 3-sphere is decomposed
            into a family of circles (S¹), one for each point of S². After stereographic
            projection from S³ to R³, these fibers become circles (and one line) in
            ordinary 3-dimensional space.
          </p>
          <p>
            <strong>Key insight:</strong> The south pole fiber is a straight line through
            the origin (it passes through the projection point, which maps to infinity).
            The north pole fiber is the unit circle, and fibers grow as the base point
            approaches the south pole.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Sweeping Around the Equator
        </h2>
        <p className="text-foreground/80 mb-4">
          Watch a point sweep around the equator of S² while its fiber turns through space,
          leaving ghost trails behind. Drag to orbit and see the trails close up into a torus.
        </p>
        <FiberAnimator />
        <DeepDive title="Sweeping Around the Equator" accentColor="purple">
          <p>
            Watch what happens as a point sweeps continuously around the equator of S².
            The corresponding fiber rotates smoothly through 3-space, leaving ghost trails
            behind. Together, all equatorial fibers form a <strong>Clifford torus</strong> — a
            flat torus embedded in the 3-sphere.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Latitude Circles & Nested Tori
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the latitude slider and watch the torus of fibers change shape &mdash; from a
          thin tube near the poles to the Clifford torus at the equator.
        </p>
        <LatitudeFibersDemo />
        <DeepDive title="Latitude Circles &amp; Nested Tori" accentColor="purple">
          <p>
            All fibers over a single latitude circle on S² form a torus in 3-space.
          </p>
          <p>
            <strong>Key insight:</strong> The entire 3-sphere decomposes into a family
            of nested tori (one for each latitude) plus two singular fibers at the poles.
            This is the <em>Clifford decomposition</em> of S³.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Fiber = circle</strong> — Every point on S² maps to a unique circle (fiber) in S³</li>
          <li><strong>Poles are special</strong> — The south pole fiber becomes a line; the north pole fiber is the unit circle</li>
          <li><strong>Latitude → torus</strong> — Fibers over a latitude circle form a torus, and S³ is filled by nested tori</li>
        </ul>
      </section>
    </HopfFibrationPageLayout>
  );
}
