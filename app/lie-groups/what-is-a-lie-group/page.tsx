'use client';

import { LieGroupsPageLayout } from '@/components/LieGroups/LieGroupsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SO2CircleGroup } from '@/components/LieGroups/WhatIsLieGroup/SO2CircleGroup';
import { SO3RotationSpace } from '@/components/LieGroups/WhatIsLieGroup/SO3RotationSpace';
import { ManifoldContinuity } from '@/components/LieGroups/WhatIsLieGroup/ManifoldContinuity';
import { LieGroupGallery } from '@/components/LieGroups/WhatIsLieGroup/LieGroupGallery';

export default function WhatIsALieGroupPage() {
  return (
    <LieGroupsPageLayout slug="what-is-a-lie-group">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Where Algebra Meets Geometry
        </h2>
        <p className="text-foreground/80">
          A <strong>Lie group</strong> is a group that is also a smooth, curved space. Rotations
          are the classic example: you can multiply them, and you can move smoothly between them.
        </p>
      </section>

      {/* Demo 1: SO(2) Circle Group */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          SO(2): The Circle Group
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the two points and watch the rose product rotation: its angle is always the sum of
          the two. Nudge one point a little and the product moves only a little.
        </p>
        <SO2CircleGroup />
        <DeepDive title="Where Algebra Meets Geometry" accentColor="rose">
          <p>
            A <strong>Lie group</strong> is a mathematical object that is simultaneously a group
            (with a multiplication operation) and a smooth manifold (a curved space). The group
            operations — multiplication and inversion — must vary smoothly as you move through
            the manifold. This marriage of algebra and geometry is one of the most powerful
            ideas in modern mathematics.
          </p>
          <p>
            The simplest example is rotations of a circle: SO(2). Each rotation is specified
            by an angle &theta;, the product of two rotations adds their angles, and nearby
            angles give nearby rotations. The space of all rotations forms a circle itself —
            a one-dimensional manifold that is also a group.
          </p>
        </DeepDive>
        <DeepDive title="SO(2): The Circle Group" accentColor="rose">
          <p>
            The group SO(2) consists of all rotations of the plane. Each element is a rotation
            by some angle &theta;, and the group operation is angle addition (mod 2&pi;).
            Drag the two points to see how the product rotation (rose) is the sum of the
            two individual rotations.
          </p>
          <p>
            <strong>Key insight:</strong> The group operation (addition of angles) is smooth —
            small changes in the input angles produce small changes in the product. This
            smoothness is what makes SO(2) a <em>Lie</em> group, not just a group.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: SO(3) Rotation Space */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          SO(3): The Ball of Rotations
        </h2>
        <p className="text-foreground/80 mb-4">
          Hover over the ball to apply each rotation to the frame: the direction from the center is
          the axis, the distance is the angle. Points on opposite sides of the surface give the same
          rotation.
        </p>
        <SO3RotationSpace />
        <DeepDive title="SO(3): The Ball of Rotations" accentColor="rose">
          <p>
            Every 3D rotation has an <em>axis</em> (the direction that stays fixed) and an
            <em> angle</em> (how much to rotate around that axis). This means SO(3) can be
            visualized as a solid ball of radius &pi;: the direction from the center gives
            the axis, and the distance gives the angle. Crucially, antipodal points on the
            boundary represent the same rotation (rotating &pi; around k is the same as
            rotating &pi; around &minus;k).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Manifold Continuity */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Smoothness: The Cloud of Nearby Rotations
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a rotation and widen &epsilon; to grow a cloud of nearby rotations. Notice that they
          all move the frame in nearly the same way.
        </p>
        <ManifoldContinuity />
        <DeepDive title="Smoothness: The Cloud of Nearby Rotations" accentColor="rose">
          <p>
            To see that rotations form a <em>smooth</em> manifold, pick any rotation and
            look at all rotations within &epsilon; of it. The resulting &ldquo;cloud&rdquo; of
            nearby rotations all produce nearly identical transformations — the group
            operation varies continuously.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Lie Group Gallery */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          A Gallery of Lie Groups
        </h2>
        <p className="text-foreground/80 mb-4">
          Click any card to learn about that group. The layout follows which groups sit inside
          which.
        </p>
        <LieGroupGallery />
        <DeepDive title="A Gallery of Lie Groups" accentColor="rose">
          <p>
            Here are some of the most important Lie groups, arranged by their subgroup
            relationships. Each has a different dimension, topology, and physical meaning.
            Click any card to learn more.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A Lie group is a group that is also a smooth manifold.</li>
          <li>SO(2), the rotations of the plane, forms a circle.</li>
          <li>SO(3) forms a ball whose opposite boundary points are glued together.</li>
          <li>Nearby group elements act in nearly the same way, so calculus works on the group.</li>
        </ul>
      </section>
    </LieGroupsPageLayout>
  );
}
