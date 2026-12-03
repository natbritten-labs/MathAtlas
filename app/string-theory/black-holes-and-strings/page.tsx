'use client';

import dynamic from 'next/dynamic';
import { StringTheoryPageLayout } from '@/components/StringTheory/StringTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
const LandscapeExplorer = dynamic(() => import('@/components/StringTheory/BlackHolesAndStrings/LandscapeExplorer').then(m => m.LandscapeExplorer), { ssr: false });
import { MicrostateCounter } from '@/components/StringTheory/BlackHolesAndStrings/MicrostateCounter';
import { EntropyAreaTiling } from '@/components/StringTheory/BlackHolesAndStrings/EntropyAreaTiling';
import { InfoParadoxTimeline } from '@/components/StringTheory/BlackHolesAndStrings/InfoParadoxTimeline';

export default function BlackHolesAndStringsPage() {
  return (
    <StringTheoryPageLayout slug="black-holes-and-strings">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Counting the Uncountable
        </h2>
        <p className="text-foreground/80">
          Black holes hold enormous entropy, and string theory was the first to
          count where it comes from. The same theory also allows a vast
          landscape of possible universes.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Entropy Is Area: One Bit per Four Planck Cells
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide the mass and watch the horizon tiling. The radius doubles, but
          the entropy quadruples.
        </p>
        <EntropyAreaTiling />
        <DeepDive title="Entropy Is Area: One Bit per Four Planck Cells" accentColor="indigo">
          <p>
            Thermodynamics says entropy counts microscopic states — the number of ways to
            rearrange a system&apos;s insides without changing its outside. Bekenstein and
            Hawking showed that a black hole carries enormous entropy,{' '}
            <strong>S = A/4</strong> in Planck units. But in classical general relativity
            a black hole is <strong>&quot;bald&quot;</strong>: mass, charge, and spin are
            its only features. What are the e<sup>S</sup> microstates? For twenty years no
            theory of gravity could say. In 1996, Strominger and Vafa answered it inside
            string theory by counting <strong>D-brane bound states</strong> — and got
            exactly A/4. This lesson follows that triumph, the information paradox it
            feeds into, and the sobering flip side: a <strong>landscape</strong> of
            perhaps 10&#8309;&#8304;&#8304; possible universes, and a theory still
            without direct experimental confirmation.
          </p>

          <p>
            The <strong>Bekenstein&ndash;Hawking formula</strong> S = A/4 is among the
            strangest results in physics. Entropy is normally extensive — double the
            volume, double the entropy. A black hole instead stores information as if its
            horizon were tiled into <strong>Planck-area cells</strong>, roughly one bit
            for every four cells, with the interior volume contributing nothing extra.
            Double the mass and the entropy quadruples. Any candidate theory of quantum
            gravity must reproduce this number microscopically — it is the one sharp
            quantitative target quantum gravity has.
          </p>
          <p>
            <strong>Try it:</strong> Slide the mass and watch the tiling. The radius
            doubles, but the entropy quadruples — area scaling in action. A solar-mass
            black hole holds about 10&#8311;&#8311; bits this way, vastly more than the
            star that formed it.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Strominger&ndash;Vafa: Counting D-Brane Microstates
        </h2>
        <p className="text-foreground/80 mb-4">
          Crank up the charges and watch the exact brane count (indigo) converge
          on the area prediction (amber). They match only at large charge.
        </p>
        <MicrostateCounter />
        <DeepDive title="Strominger&ndash;Vafa: Counting D-Brane Microstates" accentColor="indigo">
          <p>
            Strominger and Vafa studied a special <strong>extremal</strong> black hole —
            one carrying the maximum charge for its mass — built from a bound state of{' '}
            <strong>Q&#8321; D1-branes, Q&#8325; D5-branes, and n units of momentum</strong>.
            At weak coupling, this is not a black hole at all but a quantum system of
            branes whose states can be counted exactly, like counting the vibration
            patterns of a collection of strings stretched between branes. At strong
            coupling, the same object <em>is</em> a black hole with a horizon. Because
            supersymmetry protects the count, the answer carries across:
            ln&Omega; = 2&pi;&radic;(Q&#8321;Q&#8325;n) — precisely the horizon area over
            four. The bald black hole&apos;s hidden hair is stringy.
          </p>
          <p>
            <strong>Try it:</strong> Crank up the charges and watch the exact
            microscopic count (indigo) converge onto the gravitational area prediction
            (amber). At small charges the curves disagree — that&apos;s honest
            finite-size physics, and the match is only exact in the large-charge limit
            where the horizon is big and smooth.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Information Paradox and the Page Curve
        </h2>
        <p className="text-foreground/80 mb-4">
          Scrub through the evaporation. After the Page time, watch the emerald
          curve break away from Hawking&apos;s dashed red one.
        </p>
        <InfoParadoxTimeline />
        <DeepDive title="The Information Paradox and the Page Curve" accentColor="indigo">
          <p>
            The stakes go beyond bookkeeping. Hawking showed in 1974 that black holes
            evaporate, and his calculation says the outgoing radiation is exactly thermal
            — featureless — so when the hole is gone, everything that fell in is simply{' '}
            <strong>erased</strong>. That violates quantum mechanics, where information is
            never destroyed. Unitarity instead demands the <strong>Page curve</strong>:
            the radiation&apos;s entropy rises, turns over at the{' '}
            <strong>Page time</strong>, and returns to zero as the information leaks back
            out in subtle correlations. In 2019, calculations using the gravitational path
            integral and <strong>&quot;islands&quot;</strong> — with holography&apos;s
            entanglement-equals-geometry toolkit at their core — reproduced the Page
            curve from gravity itself. Most physicists now believe information escapes,
            though the mechanism is still being worked out.
          </p>
          <p>
            <strong>Try it:</strong> Scrub through the evaporation. Before the Page
            time, the radiation looks perfectly thermal and Hawking&apos;s curve is
            indistinguishable from the truth. The drama is entirely in the second half
            — watch the emerald curve break away from the dashed red one exactly when
            the hole has radiated half its entropy.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Landscape: 10&#8309;&#8304;&#8304; Universes?
        </h2>
        <p className="text-foreground/80 mb-4">
          Fly over the landscape and click valleys to compare their laws of
          physics. Find <em>our universe?</em>, then hit Regenerate.
        </p>
        <LandscapeExplorer />
        <DeepDive title="The Landscape: 10&#8309;&#8304;&#8304; Universes?" accentColor="indigo">
          <p>
            String theory&apos;s equations are unique, but their solutions are not. Every
            way of curling up the six extra dimensions — every choice of shape, flux, and
            brane arrangement — yields a different vacuum with its own particle content,
            forces, and cosmological constant. Estimates suggest{' '}
            <strong>~10&#8309;&#8304;&#8304;</strong> such vacua: the{' '}
            <strong>string landscape</strong>. Is our universe just one anthropically
            hospitable valley among them, as Weinberg&apos;s argument for a tiny
            cosmological constant suggests? Or do hidden consistency conditions — the{' '}
            <strong>swampland program</strong> — fence off most of the landscape and
            restore predictivity? This is the field&apos;s live frontier, and honesty
            requires saying it plainly: string theory remains{' '}
            <strong>experimentally unverified</strong>. No superpartners, no extra
            dimensions, and no stringy signatures have been observed to date.
          </p>
          <p>
            <strong>Try it:</strong> Fly over the landscape and click valleys to compare
            their &quot;laws of physics.&quot; Find the valley tagged{' '}
            <em>our universe?</em> — then hit Regenerate and notice that a whole new
            landscape appears, with our valley nowhere special. That arbitrariness is
            exactly what troubles critics, and what the swampland program hopes to tame.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Black hole entropy is S = A/4, set by horizon area.</li>
          <li>Strominger and Vafa counted D-brane microstates and got exactly A/4.</li>
          <li>The Page curve says information escapes an evaporating black hole.</li>
          <li>String theory allows perhaps 10&#8309;&#8304;&#8304; vacua, and remains experimentally unverified.</li>
        </ul>
      </section>
    </StringTheoryPageLayout>
  );
}
