import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KnotTheoryPageLayout } from '@/components/KnotTheory/KnotTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { RibbonFilm } from '@/components/KnotTheory/SliceKnots/RibbonFilm';
import { SliceSieve } from '@/components/KnotTheory/SliceKnots/SliceSieve';
import { ConwayPair } from '@/components/KnotTheory/SliceKnots/ConwayPair';
import { Knot } from '@/components/KnotTheory/shared/Knot';

export const metadata: Metadata = {
  title: 'Slice Knots and Four Dimensions | Knot Theory | MathAtlas',
  description:
    'Watch a knot bound a disc in four-dimensional space as a film of diagrams found live, pour the knot table through the signature, determinant, τ and s tests, and compare the Conway knot with its slice mutant.',
};

const LINK = 'text-module hover:underline';

export default function SliceKnotsPage() {
  return (
    <KnotTheoryPageLayout slug="slice-knots-and-four-dimensions">
      <PageHeader title="Slice Knots and Four Dimensions" theme="cyan">
        <p>
          Ordinary space is the boundary of a four-dimensional ball, just as a sphere is the boundary of a solid ball. A knot sitting in that boundary may bound a
          smooth disc that dips into the fourth dimension, even though it bounds no disc in ordinary space. Such a knot is called <strong>slice</strong>: the name
          comes from slicing a knotted sphere in four dimensions by a hyperplane. Picture the fourth coordinate as time, and the disc becomes a film whose every
          frame is a link in ordinary space. Deciding which knots are slice is one of the places where four-dimensional topology is hardest and strangest.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Disc as a Film"
          theme="cyan"
          description={
            <p>
              Each frame is the slice of the disc at one moment. The program searches for a band that cuts the knot into two loops which then come apart as plain
              circles, and plays the frames: the knot, the saddle, the loops separating, and two discs closing them off.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <RibbonFilm />
        </ClientOnly>
        <DeepDive title="Births, saddles, deaths, and ribbons" accentColor="cyan">
          <p>
            A smooth surface in the four-ball, cut by the levels of the time coordinate, changes shape only at three kinds of moment: a <strong>birth</strong>,
            where a small circle appears; a <strong>saddle</strong>, where two arcs are joined by a band and reconnect; and a <strong>death</strong>, where a
            circle shrinks to a point. Between those moments the frames are just a link moving around in ordinary space, which on paper means Reidemeister moves.
            Counting gives the shape: births plus deaths minus saddles is the Euler characteristic, which is 1 for a disc. The films here have two births and one
            saddle.
          </p>
          <p>
            A disc whose film, read outwards from the centre of the ball to the knot, has births and saddles but no deaths is a <strong>ribbon disc</strong>, and its knot is a ribbon knot.
            Every ribbon knot is slice by definition. Ralph Fox asked in 1962 whether every slice knot is ribbon, and this <strong>slice-ribbon conjecture</strong>{' '}
            is still open. A preprint by Oliveira-Smith (arXiv 2603.23717, 24 March 2026, not yet refereed) reports that an 18-crossing knot, 18nh00000601, is
            slice although it is not known to be ribbon. If it is confirmed and the knot is also shown not to be ribbon, the conjecture is false; for now it is a
            potential counterexample, not a disproof.
          </p>
          <p>
            The square knot is a trefoil joined to its mirror image, and every knot joined to its reversed mirror image is ribbon: the disc is the knotted arc swept
            through time. The granny knot joins two trefoils of the same hand, and its signature, −4, rules out every disc.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Slice Sieve"
          theme="cyan"
          description={
            <p>
              A slice knot must pass several tests that are quick to check. Pour the whole table through them, in order, and see how many knots each one catches,
              which knots pass because they really are slice, and which slip through without being slice.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <SliceSieve />
        </ClientOnly>
        <DeepDive title="Four-genus and its lower bounds" accentColor="cyan">
          <p>
            The <strong>four-genus</strong> of a knot is the smallest genus of a smooth surface in the four-ball that it bounds; slice means four-genus 0. It is
            never more than the ordinary genus, nor more than the unknotting number (see{' '}
            <Link href="/knot-theory/unknotting" className={LINK}>
              Unknotting
            </Link>
            ). Kunio Murasugi showed in 1965 that it is at least |σ|/2, so a slice knot has signature 0. Fox and Milnor proved in 1966 that the Alexander polynomial
            of a slice knot factors as f(t)·f(1/t), which makes its determinant a perfect square. The τ invariant of Ozsváth and Szabó and the s invariant of
            Rasmussen also bound the four-genus, and both vanish for slice knots.
          </p>
          <p>
            All of these tests are blind to some non-slice knots. In the other direction, Michael Freedman’s work in the early 1980s implies that every knot with
            Alexander polynomial 1 bounds a disc that is continuous but not necessarily smooth: it is <strong>topologically slice</strong>. Such knots pass every
            test built from the Alexander polynomial, and the difference between the smooth and the topological answer is one of the features peculiar to dimension four.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Conway Knot and Its Mutant"
          theme="cyan"
          description={
            <p>
              Two 11-crossing knots, one made from the other by cutting out a tangle and turning it over. Run the tests one at a time and watch nearly everything
              agree, until the last line.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <ConwayPair />
        </ClientOnly>
        <DeepDive title="Why the Conway knot was hard" accentColor="cyan">
          <p>
            Shinichi Kinoshita and Hidetaka Terasaka described their knot in 1957, and John Conway found his in his enumeration of knots, published in 1970. The
            two are <strong>mutants</strong>: draw a circle round part of the diagram meeting it in four points, and rotate the tangle inside by half a turn. Mutation
            preserves the Alexander, Jones and HOMFLY-PT polynomials and the signature, and both knots have Alexander polynomial 1. The Kinoshita–Terasaka knot is
            ribbon, as the band search shows, and by Freedman the Conway knot is at least topologically slice. Every known way of showing a knot is not smoothly
            slice gave no answer for it.
          </p>
          <p>
            Lisa Piccirillo settled it in “The Conway knot is not slice”, Annals of Mathematics 191 (2), March 2020. Her idea was to build a different knot with the
            same <strong>trace</strong> (the four-manifold made by attaching a handle to the four-ball along the knot) as the Conway knot. The two knots are then
            slice together or not at all, and for the new knot Rasmussen’s s invariant is not 0. So neither knot is slice. For dimension four in general, see{' '}
            <ModuleLink href="/poincare-conjecture/higher-dimensions-first">Higher Dimensions First</ModuleLink> in the Poincaré Conjecture module.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>A knot is slice if it bounds a smooth disc in the four-ball; think of the disc as a film of links, changing only at births, saddles and deaths.</li>
          <li>A ribbon disc has no deaths. Every ribbon knot is slice; whether every slice knot is ribbon is Fox’s open slice-ribbon conjecture.</li>
          <li>Slice knots have signature 0, square determinant and τ = s = 0, but passing all of these does not make a knot slice.</li>
          <li>
            The Kinoshita–Terasaka knot <Knot name="11n_42" /> is ribbon; its mutant, the Conway knot <Knot name="11n_34" />, is not slice (Piccirillo, 2020).
          </li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/knot-theory/unknotting" className={LINK}>
            Unknotting
          </Link>{' '}
          for the same lower bounds used on crossing changes,{' '}
          <Link href="/knot-theory/the-alexander-polynomial" className={LINK}>
            The Alexander Polynomial
          </Link>{' '}
          for knots with Alexander polynomial 1,{' '}
          <Link href="/knot-theory/where-it-stands" className={LINK}>
            Where It Stands
          </Link>{' '}
          for the slice-ribbon conjecture’s status, and <ModuleLink href="/poincare-conjecture">Poincaré Conjecture</ModuleLink> for four-dimensional topology.
        </p>
      </SummaryCard>
    </KnotTheoryPageLayout>
  );
}
