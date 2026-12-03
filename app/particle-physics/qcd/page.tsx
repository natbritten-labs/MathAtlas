'use client';

import { ParticlePhysicsPageLayout } from '@/components/ParticlePhysics/ParticlePhysicsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ColorChargeVisualizer } from '@/components/ParticlePhysics/QCD/ColorChargeVisualizer';
import { GluonExchangeAnimation } from '@/components/ParticlePhysics/QCD/GluonExchangeAnimation';
import { ConfinementFluxTube } from '@/components/ParticlePhysics/QCD/ConfinementFluxTube';
import { AsymptoticFreedomExplorer } from '@/components/ParticlePhysics/QCD/AsymptoticFreedomExplorer';
import { ColorNeutralHadrons } from '@/components/ParticlePhysics/QCD/ColorNeutralHadrons';

export default function QCDPage() {
  return (
    <ParticlePhysicsPageLayout slug="qcd">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Theory of the Strong Force
        </h2>
        <p className="text-foreground/80 mb-4">
          The strong force has three kinds of charge, and its carriers carry charge too. That is why
          quarks never appear alone.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Color Charge
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between baryon and meson mode and drag the quarks to explore how colors combine.
          Notice that every real particle ends up white.
        </p>
        <ColorChargeVisualizer />
        <DeepDive title="Color Charge" accentColor="rose">
          <p>
            Quantum Chromodynamics (QCD) is the theory of the strong nuclear force. Unlike
            electromagnetism, QCD has <strong>three types of charge</strong> — red, green, and
            blue — and its force carriers (gluons) themselves carry color charge. This leads to
            two remarkable properties: confinement and asymptotic freedom.
          </p>
          <p>
            Just as electromagnetism has one charge (positive/negative), QCD has three: red,
            green, and blue. All observable particles must be &quot;white&quot; (color neutral) — either
            a color-anticolor pair (mesons) or all three colors (baryons).
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Gluon Exchange
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the exchanges with Prev and Next and watch each quark change color when a
          gluon passes between them.
        </p>
        <GluonExchangeAnimation />
        <DeepDive title="Gluon Exchange" accentColor="rose">
          <p>
            Gluons carry one color and one anti-color charge. When a gluon is exchanged
            between quarks, the quarks change color. There are 8 types of gluons (not 9,
            because the color singlet combination is excluded).
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Confinement & Flux Tubes
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the two quarks apart and watch the flux tube store energy. Keep pulling until it
          snaps into a new quark-antiquark pair.
        </p>
        <ConfinementFluxTube />
        <DeepDive title="Confinement & Flux Tubes" accentColor="rose">
          <p>
            Try to pull two quarks apart and the color field forms a &quot;flux tube&quot; — a string
            of gluon field energy. The energy stored grows linearly with distance. Eventually,
            there&apos;s enough energy to create a new quark-antiquark pair, and the string breaks
            into two hadrons. You can never isolate a single quark!
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Asymptotic Freedom
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag along the energy axis and watch &alpha;<sub>s</sub> fall. Notice the quarks in the
          picture below go from confined to nearly free.
        </p>
        <AsymptoticFreedomExplorer />
        <DeepDive title="Asymptotic Freedom" accentColor="rose">
          <p>
            At high energies (short distances), the strong coupling constant α<sub>s</sub> decreases —
            quarks behave almost as free particles. This is asymptotic freedom, discovered by
            Gross, Politzer, and Wilczek (2004 Nobel Prize). At low energies, α<sub>s</sub> → 1 and
            perturbation theory breaks down: this is the confinement regime.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Build Color-Neutral Hadrons
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag quarks and antiquarks into the build zone. Three colors make a baryon; a color and
          its anti-color make a meson.
        </p>
        <ColorNeutralHadrons />
        <DeepDive title="Build Color-Neutral Hadrons" accentColor="rose">
          <p>
            Only color-neutral combinations of quarks can exist as free particles. Build
            mesons (quark + antiquark) and baryons (three quarks) from the color palette.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Three color charges</strong> — red, green, blue; all hadrons must be color neutral</li>
          <li><strong>8 gluons</strong> — carry color-anticolor; self-interacting unlike photons</li>
          <li><strong>Confinement</strong> — quarks cannot be isolated; flux tubes break into new hadrons</li>
          <li><strong>Asymptotic freedom</strong> — quarks are nearly free at high energies</li>
        </ul>
      </section>
    </ParticlePhysicsPageLayout>
  );
}
