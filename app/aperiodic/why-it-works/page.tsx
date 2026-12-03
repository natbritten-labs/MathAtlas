'use client';

import Link from 'next/link';
import { AperiodicPageLayout } from '@/components/Aperiodic/AperiodicPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { InflationFactor } from '@/components/Aperiodic/WhyItWorks/InflationFactor';
import { SupertileGrowth } from '@/components/Aperiodic/WhyItWorks/SupertileGrowth';
import { IrrationalDensities } from '@/components/Aperiodic/WhyItWorks/IrrationalDensities';
import { TilingCanvas } from '@/components/Aperiodic/Instrument/TilingCanvas';

export default function WhyItWorksPage() {
  return (
    <AperiodicPageLayout slug="why-it-works">
      <section className="mb-12">
        <p className="text-lg text-foreground/80">
          Showing a shape tiles takes one example. Showing it can never repeat
          means ruling out every tiling at once, and two arguments do it.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          One Number Runs the Whole Thing
        </h2>
        <p className="text-foreground/80 mb-4">
          Change the seed and watch the growth column settle towards 6.854 from
          above.
        </p>
        <InflationFactor />
        <DeepDive title="Showing a Shape Cannot Repeat" accentColor="amber">
          <p>
            Proving that a tile <em>can</em> tile the plane takes one construction.
            Proving that it can <em>never</em> do so periodically is a claim about
            every tiling that shape admits — infinitely many of them, most of which
            nobody will ever draw. The way out is to show that every one of them
            has a rigid internal structure, and then that the structure and a
            period cannot coexist.
          </p>
          <p>
            The hats themselves are the wrong unit for this. They do not obey a
            substitution rule. What the proof does first is group them into four
            clusters — H, T, P and F — show that every hat tiling decomposes into
            those clusters and in only one way, and then show that the clusters
            themselves group into larger clusters of the same four kinds, forever.
          </p>
        </DeepDive>
        <DeepDive title="One Number Runs the Whole Thing" accentColor="amber">
          <p>
            Each cluster type, when it becomes a larger cluster, is built from a
            fixed recipe of the four kinds. Write those four recipes as a matrix
            and the entire growth of the tiling is one linear map applied over and
            over. Its largest eigenvalue is{' '}
            <strong>φ⁴ = (7 + 3√5)/2 = 6.854101966…</strong>, and that is the
            factor the tile count multiplies by at every step.
          </p>
          <p>
            Change the seed and watch the growth column.
            After the first step it comes down towards 6.854 from above,
            whichever tile you start from — the boundary of a small patch is a
            large fraction of it, and that fraction shrinks as the patch grows.
            The eigenvalue is what is left. The first step is the exception: a T
            supertile has only four children, so it starts below and jumps up.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Hierarchy Beats Any Fixed Vector
        </h2>
        <p className="text-foreground/80 mb-4">
          Set the candidate period as long as the slider allows, then walk the
          level up. The blue arrow all but vanishes against the growing
          supertile.
        </p>
        <SupertileGrowth />
        <DeepDive title="The Hierarchy Beats Any Fixed Vector" accentColor="amber">
          <p>
            Suppose a hat tiling had a period: a translation <em>v</em>, not zero,
            carrying the tiling exactly onto itself. Because the decomposition into
            clusters is unique, that translation has to carry the clusters onto
            clusters too — and then the level-2 clusters onto level-2 clusters, and
            so on at every level.
          </p>
          <p>
            But the clusters grow. Areas multiply by φ⁴ each level, so lengths
            multiply by φ² ≈ 2.618, without limit. Fix any <em>v</em> you like and
            go far enough up the hierarchy: eventually a single supertile is
            enormous compared with <em>v</em>, and a shift by <em>v</em> lands
            inside the same supertile rather than on a different one — which
            contradicts it being a symmetry of a decomposition into distinct
            supertiles. The only vector that survives every level is zero.
          </p>
          <p>
            Set the candidate period as long as the
            slider allows, then walk the level up. The blue arrow is drawn at the
            same scale as the supertile every time, and by level 4 it has all but
            vanished. The table carries the same arithmetic out to level 10,
            where an H supertile covers 174 million times the area of the H it
            stands for.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Every Tile Knows Where It Lives
        </h2>
        <p className="text-foreground/80 mb-4">
          Turn on the outlines and set the level to 1, then 4; no outline
          crosses another. Then click a tile and read its chain.
        </p>
        <TilingCanvas
          storageKey="mathatlas.aperiodic.instrument.v1"
          capabilities={{
            pan: true,
            zoom: true,
            seed: true,
            generations: true,
            hierarchyLevel: true,
            colouring: ['hierarchy', 'type', 'orientation', 'reflection', 'flat'],
            overlays: ['supertiles', 'corners'],
            inspect: true,
          }}
          defaults={{ generations: 4, colourMode: 'hierarchy', overlays: { supertiles: true, matchingRules: false, corners: false } }}
          caption="Colour by generation and raise the level: the same tiles, grouped more coarsely each time."
        />
        <DeepDive title="Every Tile Knows Where It Lives" accentColor="amber">
          <p>
            The argument above is only as good as the word <em>unique</em>. What
            makes it work is that a tile&rsquo;s position in the hierarchy is not a
            choice: given the tiling, each tile belongs to one level-1 supertile,
            which belongs to one level-2 supertile, and the chain is forced all the
            way up.
          </p>
          <p>
            Click any tile below and the instrument prints its chain. Turn on the
            supertile outlines and move the level slider to watch the same tiles
            regrouped at each scale — the regrouping is nested, never crossing,
            which is the visual form of the same fact.
          </p>
          <p>
            Set the level to 1 and then to 4 with the
            outlines on. No outline ever crosses another: the level-4 supertiles
            are unions of level-3 ones, exactly. Then click a tile and read the
            chain — a nesting like P ⊂ F₁ ⊂ H₂ ⊂ H₃, one line that fixes the
            tile&rsquo;s place at every scale at once.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Densities That No Repeat Could Produce
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the substitution count up from zero and watch the proportions
          settle. Only H lands on a fraction.
        </p>
        <IrrationalDensities />
        <DeepDive title="Densities That No Repeat Could Produce" accentColor="amber">
          <p>
            There is a second argument, shorter and entirely numerical. A periodic
            tiling has a fundamental domain: one finite patch, repeated. Every
            proportion you could measure in it — how many H per T, what fraction of
            hats are reflected — is a count of things in that one patch divided by
            another count in the same patch. It is a ratio of integers.
          </p>
          <p>
            In the hat tiling those proportions are the matrix&rsquo;s dominant
            eigenvector, and they are irrational. The cleanest one:{' '}
            <strong>φ⁴ unreflected hats for every reflected hat</strong>. A tiling
            in which one hat in 7.854 is a mirror image cannot be built by repeating
            any finite patch, because 7.854 is not a fraction.
          </p>
          <p>
            Drag the substitution count up from zero.
            The proportions start at a quarter each and walk to their limits
            within a dozen steps. H settles on exactly one third — the only
            rational one of the four — while P goes to √5 − 2 and F to 2 − φ.
          </p>
        </DeepDive>
        <DeepDive title="What This Does and Does Not Settle" accentColor="amber">
          <p>
            Both arguments start from the hierarchy, and the hierarchy is the part
            this page assumes rather than proves. Showing that every hat tiling
            decomposes into H, T, P and F clusters — and in exactly one way — is
            the long half of the 2023 paper, done by an exhaustive analysis of how
            hats can meet. What the machinery above adds is that once you have it,
            aperiodicity follows twice over. The tile that needs no reflections at
            all came{' '}
            <Link
              href="/aperiodic/the-spectre"
              className="text-module hover:underline"
            >
              two months later
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The hats group uniquely into H, T, P and F clusters.</li>
          <li>Each level multiplies area by &phi;&#8308; &asymp; 6.854.</li>
          <li>Supertiles outgrow any fixed shift, so no period survives.</li>
          <li>One hat in &phi;&#8308; + 1 is reflected, a ratio no repeat could produce.</li>
        </ul>
      </section>
    </AperiodicPageLayout>
  );
}
