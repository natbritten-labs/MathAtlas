/**
 * Billiards Module Configuration
 * Defines the structure and navigation for the Mathematical Billiards pages
 *
 * A ball bouncing in a box: orderly in circles and ellipses, chaotic in a
 * stadium, still mysterious in an obtuse triangle. Unfold the table and the
 * ball draws straight lines on surfaces with holes; light a candle in a
 * mirrored room and some points can stay dark; play the game outside the
 * table and an orbit can escape to infinity.
 */

interface BilliardsPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const BILLIARDS_PAGES: BilliardsPageInfo[] = [
  {
    slug: 'circles-and-ellipses',
    title: 'Circles and Ellipses',
    shortTitle: 'Ellipses',
    description:
      'In an elliptical table every path hugs a hidden curve forever. Poncelet’s porism, caustics, and the 2022 proof that ellipses are special',
    demoCount: 3,
  },
  {
    slug: 'chaos-in-the-stadium',
    title: 'Chaos in the Stadium',
    shortTitle: 'Stadium Chaos',
    description:
      'Straighten two sides of a circle and order collapses. Bunimovich’s stadium, Sinai’s scatterer, and a mushroom that is half of each',
    demoCount: 3,
  },
  {
    slug: 'periodic-triangles',
    title: 'Periodic Paths in Triangles',
    shortTitle: 'Triangles',
    description:
      'Every acute triangle has a closed billiard path. Nobody knows whether every obtuse triangle does — computers have checked up to 100°',
    demoCount: 3,
  },
  {
    slug: 'unfolding-to-surfaces',
    title: 'Unfolding to Surfaces',
    shortTitle: 'Unfolding',
    description:
      'Reflect the table instead of the ball. A square becomes a torus, an L-shaped room a surface with two holes — the world of Veech and Mirzakhani',
    demoCount: 3,
  },
  {
    slug: 'rooms-you-cannot-light',
    title: 'Rooms You Cannot Light',
    shortTitle: 'Dark Rooms',
    description:
      'A candle in a mirrored room can leave some points dark. Penrose’s curved room, Tokarsky’s polygon, and the 2016 theorem that limits the darkness',
    demoCount: 3,
  },
  {
    slug: 'outer-billiards',
    title: 'Outer Billiards',
    shortTitle: 'Outer Billiards',
    description:
      'Play billiards outside the table. Around a pentagon the orbits draw a fractal; around the Penrose kite, Schwartz proved in 2007 that one escapes to infinity',
    demoCount: 3,
  },
];

export function getBilliardsPageInfo(slug: string): BilliardsPageInfo | undefined {
  return BILLIARDS_PAGES.find((p) => p.slug === slug);
}

function getBilliardsPageIndex(slug: string): number {
  return BILLIARDS_PAGES.findIndex((p) => p.slug === slug);
}

export function getPreviousBilliardsPage(slug: string): BilliardsPageInfo | null {
  const index = getBilliardsPageIndex(slug);
  return index > 0 ? BILLIARDS_PAGES[index - 1] : null;
}

export function getNextBilliardsPage(slug: string): BilliardsPageInfo | null {
  const index = getBilliardsPageIndex(slug);
  return index >= 0 && index < BILLIARDS_PAGES.length - 1 ? BILLIARDS_PAGES[index + 1] : null;
}

export function getTotalBilliardsDemos(): number {
  return BILLIARDS_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
