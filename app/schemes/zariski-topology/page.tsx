import type { Metadata } from 'next';
import { SchemesPageLayout } from '@/components/Schemes/SchemesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { MumfordTreasureMap } from '@/components/Schemes/ZariskiTopology/MumfordTreasureMap';

export const metadata: Metadata = {
  title: 'The Zariski Topology on Spec | Schemes & Modern Algebraic Geometry | MathAtlas',
  description:
    "Explore Mumford's treasure map of Spec Z[x] in 3D: fibres over every prime, curves meeting them at roots mod p, closures of points, and why no two points can be separated.",
};

export default function ZariskiTopologyPage() {
  return (
    <SchemesPageLayout slug="zariski-topology">
      <PageHeader title="The Zariski Topology on Spec" theme="rose">
        <p>
          Spec ℤ[x] is a surface you can walk around: one line for every prime, curves threading
          through them, and a generic point that is everywhere at once. Its topology is coarse on
          purpose, and you can watch exactly how.
        </p>
      </PageHeader>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Mumford's Treasure Map"
          theme="rose"
          description={
            <p>
              Click a dot, a fibre or a curve to light up its closure. Switch on x² + 1 and watch it
              meet fibre p twice when p ≡ 1 mod 4 and once when p ≡ 3 mod 4. Then switch to the
              second mode and try to separate two points with open sets.
            </p>
          }
        />
        <MumfordTreasureMap />
        <DeepDive title="Reading the Map" accentColor="rose">
          <p>
            David Mumford drew this picture in his <em>Red Book</em> to show what Spec ℤ[x] looks
            like, and it is the best single image of what a scheme is. Every prime ideal of ℤ[x] is
            one of four kinds, and each kind is something you can see in the demo.
          </p>
          <p>
            The <strong>closed points</strong> are the maximal ideals (p, g), where p is a prime
            number and g is a monic polynomial that is irreducible mod p. They are the dots. Each
            vertical line collects the dots with the same p, and that line is a copy of Spec
            𝔽<sub>p</sub>[x], the <strong>fibre</strong> over p. Its dots of degree d are counted by
            Gauss&rsquo;s formula, (1/d) &Sigma;<sub>e|d</sub> &mu;(e) p<sup>d/e</sup>: p of degree 1,
            (p² &minus; p)/2 of degree 2, and so on. The demo finds them by testing every monic
            polynomial with Rabin&rsquo;s irreducibility test, and its tests check the count against
            Gauss.
          </p>
          <p>
            An irreducible f in ℤ[x] gives a <strong>horizontal curve</strong> V(f). It meets the
            fibre over p in the dots (p, g) with g dividing f mod p, so drawing it means factoring f
            mod p, prime by prime. Over most primes a degree-n curve passes through n dots, counted
            with degree. Where f mod p acquires a repeated factor, two strands merge into one dot
            marked &times;2: the curve is <strong>ramified</strong> there, which happens exactly at
            primes dividing the discriminant. Where f mod p stays irreducible of degree 2, the two
            strands meet at a single degree-2 dot. That is quadratic reciprocity drawn as a picture:
            x² + 1 splits over p ≡ 1 mod 4, stays whole over p ≡ 3 mod 4, and ramifies over 2.
          </p>
          <p>
            The dashed line on the right is the <strong>generic fibre</strong> Spec ℚ[x], the fibre
            over the generic point (0) of Spec ℤ. Its closed points are the irreducible polynomials
            over ℚ, so each curve ends there, at its own generic point (f). The rose haze is the{' '}
            <strong>generic point</strong> (0) of the whole surface.
          </p>
        </DeepDive>
        <DeepDive title="Closure Is Containment" accentColor="rose">
          <p>
            The Zariski topology on Spec(R) declares the closed sets to be V(I) = &#123;𝔭 :
            I &sube; 𝔭&#125;, one for each ideal I. The smallest closed set containing a point
            𝔭 is V(𝔭), so the closure of a point is every prime that contains it. When 𝔮
            lies in the closure of 𝔭, we say 𝔭 <strong>specialises</strong> to 𝔮.
          </p>
          <p>
            That is the rule the demo applies when you click. A dot (p, g) is a maximal ideal, so
            nothing bigger contains it and it lights up alone: closed points are closed. A fibre (p)
            is contained in every (p, g), so its closure is the whole vertical line. A curve (f) is
            contained in (p, g) exactly when g divides f mod p, so its closure is the curve together
            with the dots it passes through. And (0) is contained in everything, so the generic
            point&rsquo;s closure is the whole surface. Points of different dimensions coexist in one
            space, ordered by specialisation: surface, then curves and fibres, then dots.
          </p>
          <p>
            The reading also runs backwards. Click a dot and the readout lists what specialises to
            it: (0), its fibre, and any drawn curve through it. A closed point remembers every
            irreducible closed set it lies on, because each one has a generic point sitting above it.
          </p>
        </DeepDive>
        <DeepDive title="Why No Two Points Can Be Separated" accentColor="rose">
          <p>
            The basic open sets are D(f) = Spec(R) ∖ V(f), the points where f does not
            vanish, and every open set is a union of them. In the second mode the demo picks f
            vanishing at B but not at A, and g vanishing at A but not B. For two dots on different
            fibres p and q it uses f = q and g = p; on the same fibre it uses the two polynomials
            themselves. So A &isin; D(f) and B &isin; D(g), as a Hausdorff space would want.
          </p>
          <p>
            But D(f) &cap; D(g) = D(fg), and since ℤ[x] is an integral domain, fg is never zero. So
            the generic point (0) lies in D(fg), and so does the fibre over every prime not dividing
            fg, and with each fibre almost all of its dots. However you edit f and g, green points
            remain. Every non-empty open set contains (0), and the closure of (0) is everything, so
            every non-empty open set is dense. Spec of an integral domain is irreducible, and an
            irreducible space with more than one point is never Hausdorff.
          </p>
          <p>
            This is not a defect. Polynomials are rigid: one that vanishes on a dense set vanishes
            everywhere, and the topology says exactly that. Each D(f) is again an affine scheme,
            Spec R<sub>f</sub>, which is what lets sheaves on these huge open sets carry the
            algebra.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Spec ℤ[x] has closed points (p, g), fibres (p), horizontal curves (f) and a generic point (0).</li>
          <li>A curve V(f) meets the fibre over p at the irreducible factors of f mod p.</li>
          <li>The closure of a point is V(𝔭): every prime that contains it.</li>
          <li>D(f) &cap; D(g) = D(fg) always contains the generic point, so no two points can be separated.</li>
        </ul>
      </SummaryCard>
    </SchemesPageLayout>
  );
}
