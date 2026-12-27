import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/DiffEquations/shared/Part';
import { BringItDownDemo } from '@/components/DiffEquations/Push/BringItDownDemo';
import { CrowdBridgeDemo } from '@/components/DiffEquations/Push/CrowdBridgeDemo';
import { ProtectTowerDemo } from '@/components/DiffEquations/Push/ProtectTowerDemo';

export const metadata: Metadata = {
  title: 'Resonance: Towers and Bridges | Differential Equations | MathAtlas',
  description: 'Shake a tower at its own rhythm until it breaks, protect it with a tuned mass as in Taipei 101, and march a crowd over the Millennium Bridge until it sways.',
};

export default function PushingBackPage() {
  return (
    <DiffEquationsPageLayout slug="pushing-back">
      <Opening title="Resonance: Towers and Bridges">
        How can a gentle push bring down a tower? By coming at the right moment, again and again. Everything that swings has rhythms of its own. Here you find them, break a building with them, and then use the same mathematics to protect one.
      </Opening>

      <Part title="Bring It Down" intro="The push is weak and never gets stronger. Change only its rhythm until something gives way." demo={<BringItDownDemo />} minHeight={1350}>
        <Prose>
          Each storey is a spring, each floor a mass, and Newton’s law joins them into a system. When the ground moves in a steady rhythm, the tower ends up moving in the same rhythm. How far it moves depends on how close that rhythm is to one of its own.
        </Prose>
        <Formula>x″ + 2ζω<sub>0</sub> x′ + ω<sub>0</sub>² x = F cos ωt &nbsp; ⟹ &nbsp; size in the end = F / √((ω<sub>0</sub>² − ω²)² + 4ζ²ω<sub>0</sub>²ω²)</Formula>
        <Prose>
          With little damping ζ, the size at ω = ω<sub>0</sub> is about 1/(2ζ) times what a still push of the same strength would do. For two per cent of damping that is a factor of 25. A tower of n floors has n such rhythms, and at each of them it bends in a different shape. A soft ground floor gathers most of the bend in one place. Many buildings have collapsed in that way in earthquakes.
        </Prose>
        <Fact name="Steady swings">
          Let M and K be symmetric and positive definite, and let C be symmetric and positive definite too. Then the system Mx″ + Cx′ + Kx = F cos ωt has exactly one solution with period 2π/ω, and every other solution approaches it as time goes on.
        </Fact>
        <Drawer title="Was this what broke the Tacoma Narrows Bridge?">
          <p>Not in this way, although it is often said. On 7 November 1940 a steady wind of about 40 miles an hour twisted the bridge to pieces. There was no outside rhythm that happened to match. The twisting deck itself shaped the air flow, and the air fed energy into the twist: the total damping had become negative. Engineers call it flutter. K. Yusuf Billah and Robert Scanlan set the matter right for physics teachers in 1991. It is closer to the bridge full of people further down than to the tower above.</p>
        </Drawer>
      </Part>

      <Part title="Protect the Tower" intro="A heavy ball hangs inside. Tune its rhythm and its damping so that no wind can swing the tower far." demo={<ProtectTowerDemo />} minHeight={1250}>
        <Prose>
          A second mass on a spring can take over the swing of the first. Tuned well, a ball with one per cent of the mass does the work of a great deal of damping. In Taipei 101 a steel ball of 660 tonnes hangs between the 87th and the 92nd floor. In typhoon Soudelor, in August 2015, it swung a full metre from its place.
        </Prose>
        <Fact name="Den Hartog’s setting">
          Take a mass without damping, pushed by a force of steady rhythm, with a damper of mass ratio μ. If the damper’s rhythm is 1/(1 + μ) times that of the mass, then for every strength of its damping the response passes through two points of equal height, √(1 + 2/μ) times the still response. A damping share of √(3μ/(8(1 + μ))) puts the two peaks close to those points.
        </Fact>
        <Prose>
          Jacob den Hartog and John Ormondroyd worked out the theory in 1928. Look at what it does: it does not aim for the smallest sway at one rhythm, but for the smallest worst case.
        </Prose>
      </Part>

      <Part title="One Person Too Many" intro="Let people walk on to the bridge one by one. When does it begin to sway?" demo={<CrowdBridgeDemo />} minHeight={1100}>
        <Prose>
          On 10 June 2000 London opened its Millennium Bridge, and tens of thousands of people came to walk over it. The bridge began to sway by up to seven centimetres to each side, and two days later it was closed. Tests by its engineers, Arup, showed that each walker works on average like a damper with the wrong sign.
        </Prose>
        <Formula>m x″ + (c − N·c<sub>p</sub>) x′ + k x = 0: &nbsp; the sway grows once N &gt; c / c<sub>p</sub></Formula>
        <Prose>
          So there is a limit, not a gradual effect. In one of the tests people were added a few at a time. With 156 of them walking no sway could be seen, and with ten more it began within seconds. For a long time the story was that the crowd fell into step first. In 2021 Igor Belykh and colleagues argued the other way round: single walkers keeping their balance are enough to start the sway, and walking in step comes afterwards, if at all. The repair added dampers, and the bridge has been still since 2002.
        </Prose>
      </Part>

      <Closing points={[
        'Near its own rhythm a system answers a weak push with a large swing. Damping sets the limit.',
        'A small tuned mass can take up the swing of a large one.',
        'Negative damping needs no rhythm from outside: once the total falls below zero, any small sway grows.',
      ]}>
        <Link href="/diff-equations/second-order" className={LINK}>Second-Order Equations</Link> for a single spring, <ModuleLink href="/waves-and-optics/damping-and-resonance">Damping and Resonance</ModuleLink> for swings, glasses and radio, and <Link href="/diff-equations/kicks-and-responses" className={LINK}>Kicks and Responses</Link> for finding all rhythms with a single tap.
      </Closing>
    </DiffEquationsPageLayout>
  );
}
