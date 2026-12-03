'use client';

import { SymmetryPageLayout } from '@/components/Symmetry/SymmetryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { TileDeformerDemo } from '@/components/Symmetry/EscherTilings/TileDeformerDemo';
import { TileMorphDemo } from '@/components/Symmetry/EscherTilings/TileMorphDemo';
import { HeeschTypeDemo } from '@/components/Symmetry/EscherTilings/HeeschTypeDemo';

export default function EscherTilingsPage() {
  return (
    <SymmetryPageLayout slug="escher-tilings">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Escher Metamorphosis
        </h2>
        <p className="text-foreground/80">
          M.C. Escher filled the plane with interlocking birds, fish, and lizards. His trick was
          simple: start with a tile that fits, then bend its edges in matched pairs.
        </p>
      </section>

      {/* Demo 1 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Tile Deformer
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the control points on the center tile. Watch the opposite edge copy your change, so
          every tile still fits its neighbors; press Reset to Square to start over.
        </p>
        <TileDeformerDemo />
        <DeepDive title="Escher Metamorphosis" accentColor="cyan">
          <p>
            M.C. Escher (1898-1972) was a master of tessellation art, creating tiles shaped like birds,
            fish, lizards, and horsemen that interlock perfectly to fill the plane. His technique was
            systematic: start with a simple tile that tessellates (a square, triangle, or hexagon), then
            {' '}<strong>deform its edges</strong> in coordinated ways that preserve the tessellation property.
          </p>
          <p>
            The mathematics behind Escher&apos;s art is formalized by <strong>Heesch types</strong> --
            a classification of how tile edges can relate to each other through translations, rotations,
            and glide reflections. Understanding these types gives you Escher&apos;s toolkit for
            creating your own tessellation art.
          </p>
        </DeepDive>
        <DeepDive title="Tile Deformer" accentColor="cyan">
          <p>
            Drag the control points on one edge of a square tile to deform it. The opposite edge
            automatically mirrors your deformation, ensuring the tiles still fit together. Watch the
            entire tessellation update in real time as your simple square transforms into an organic,
            Escher-like shape.
          </p>
          <p>
            <strong>Key insight:</strong> The key principle is <strong>edge correspondence</strong>.
            If the top edge of a tile matches the bottom edge (via translation), then the tile can
            stack vertically. If the left edge matches the right edge, it stacks horizontally. Any
            smooth deformation of one edge, copied to its corresponding edge, preserves tessellability.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Metamorphosis
        </h2>
        <p className="text-foreground/80 mb-4">
          Move the morph slider, or press Auto-play, and watch a square grid turn into creature-like
          tiles. Notice that the tiling never breaks at any frame.
        </p>
        <TileMorphDemo />
        <DeepDive title="Metamorphosis" accentColor="cyan">
          <p>
            Escher&apos;s most famous works feature gradual <strong>metamorphoses</strong> where one
            tessellation smoothly transforms into another. Here, a regular square grid morphs continuously
            into organic shapes while maintaining perfect tessellation at every frame. Adjust the morph
            parameter or let it animate automatically.
          </p>
          <p>
            <strong>Key insight:</strong> Metamorphosis works because the set of all edge deformations
            that preserve tessellability forms a continuous space. You can smoothly interpolate between
            any two valid deformations and every intermediate state is also a valid tessellation. This
            is the topological structure underlying Escher&apos;s artistic technique.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Heesch Types
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a Heesch type from the menu and see how its edge rules, T (translation), C
          (rotation), and G (glide reflection), shape the tiling.
        </p>
        <HeeschTypeDemo />
        <DeepDive title="Heesch Types" accentColor="cyan">
          <p>
            Heinrich Heesch classified all the ways tile edges can correspond to each other:
            {' '}<strong>T</strong> (translation -- one edge translates to the opposite),
            {' '}<strong>C</strong> (rotation -- the edge maps onto itself under a 180° rotation about its own midpoint), and
            {' '}<strong>G</strong> (glide reflection). Each Heesch type specifies how all four edges
            of a quadrilateral tile relate, determining the tile&apos;s symmetry and tessellation pattern.
          </p>
          <p>
            <strong>Key insight:</strong> Escher used Heesch types systematically. His notebooks
            contain careful studies of each type, with sketches showing how the edge correspondences
            constrain the possible shapes. Type TTTT (all edges translate) is simplest; type CCCC
            (all edges rotate) produces the most complex interlocking.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-cyan-50 to-teal-50 dark:from-cyan-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Edge correspondence</strong> -- copy a deformation to the partner edge and the tile still tessellates
          </li>
          <li>
            <strong>Heesch types</strong> -- edge pairings by translation (T), rotation (C), and glide reflection (G)
          </li>
          <li>
            <strong>Continuous metamorphosis</strong> -- valid deformations blend smoothly into one another
          </li>
          <li>
            <strong>Art meets mathematics</strong> -- Escher&apos;s art puts symmetry theory on display
          </li>
        </ul>
      </section>
    </SymmetryPageLayout>
  );
}
