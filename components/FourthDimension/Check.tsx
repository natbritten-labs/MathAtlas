const checks: Record<string, [string, string, string]> = {
  dimensions: [
    'V = 2ⁿ',
    'How many corners does a ten-dimensional cube have?',
    'There are two choices per coordinate. Ten successive doublings give 1,024 corners. The same count applies to ten independent yes-or-no questions.',
  ],
  flatland: [
    'r² + h² = R²',
    'Could you tell which side of the center you are on from one circular slice?',
    'No. Heights h and −h give the same radius. You need another measurement, such as whether the circle grows as you move upward.',
  ],
  projections: [
    '(x, y, z, w) → (x, y, z) / (1 − w)',
    'Why does the stereographic view sometimes run out of room?',
    'On the unit sphere the north pole has W equal to one. Its projection has no finite position. Close to the pole the camera fits the largest projected vertex, making the rest look tiny. For other shapes this view first normalizes each nonzero vertex to unit length.',
  ],
  tesseract: [
    '8 × 6 ÷ 2 = 24',
    'Why are there only 24 squares if each of eight cubes has six faces?',
    'Each square belongs to two cells. Fixing X and W, for example, selects a square shared by the cell with that X and the cell with that W. Another count is six choices of free coordinate pair times four choices of fixed signs.',
  ],
  '4d-rotation': [
    'x′ = x cos θ − w sin θ     w′ = x sin θ + w cos θ',
    'Where does the unit X vector go after a positive quarter turn in XW?',
    'Set x to one and w to zero. At ninety degrees the cosine vanishes and the sine is one. The vector lands on positive W. The six controls normally act in the displayed order.',
  ],
  slicing: [
    'x + y + z + w = 2h',
    'At what positive height does the corner tetrahedron first change as you move toward the center?',
    'With the diagonal vertical, height is half the sum of the four original coordinates. Each is plus or minus one half at a corner. The top has height one. Changing one sign brings the next four corners to height one half.',
  ],
  hypersphere: [
    'x² + y² + z² + w² = 1',
    'What happens to the Clifford torus at either end of the slider?',
    'One circle has zero radius. Changing its angle no longer moves the point, so only the other circle survives. The surface loses one independent direction.',
  ],
  'regular-polytopes': [
    'V − E + F − C = 0',
    'Can you recover the number of triangular faces of the 600-cell?',
    'Its boundary has 120 vertices, 720 edges and 600 cells. The alternating count gives 1,200 faces. Equivalently, four triangles per tetrahedron shared in pairs gives 600 × 4 ÷ 2.',
  ],
  quaternions: [
    'q = cos θ + i sin θ',
    'Why do q and −q give the same rotation under conjugation?',
    'Replacing q by its negative also negates its inverse. The signs cancel in the product q v q⁻¹. Two opposite points of the unit three-sphere therefore describe the same ordinary rotation.',
  ],
  knots: [
    '(x, y, z, 0) → (0, 0, cos u, sin u)',
    'How do we know that the moving curve does not pass through itself?',
    'Before the end, the first two coordinates have positive radius and angle 2u. A collision would require parameters differing by half a turn. At intermediate times their fourth coordinates have opposite signs unless sin u is zero. At those exceptional points the horizontal radii differ. At the end the last two coordinates trace an ordinary circle.',
  ],
  maze: [
    '0000 → 0001 → 0011 → 0111 → 1111',
    'How many shortest paths reach 1111 in the open grid?',
    'Choose the first bit in four ways, then the next in three, then two, then one. This gives 24 orders. Closing doors removes some orders and can force a longer route.',
  ],
  'higher-dimensions': [
    'V(inner) / V(outer) = (1 − 2t)ⁿ',
    'What fraction stays inside after trimming five percent from every face in eight dimensions?',
    'Each side keeps a factor of 0.9. Its eighth power is about 0.4305. Over half the volume was close to at least one face. The outer shell is violet and the inner cube cyan.',
  ],
};
export function Check({ slug }: { slug: string }) {
  const [formula, question, answer] = checks[slug];
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Check your intuition</h2>
      <p className="rounded-xl border bg-muted/40 px-4 py-6 text-center font-mono text-module">{formula}</p>
      <p>{question}</p>
      <details>
        <summary className="cursor-pointer font-medium text-module">Show the reasoning</summary>
        <p className="pt-3 leading-relaxed">{answer}</p>
      </details>
    </section>
  );
}
