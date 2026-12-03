'use client';

import React from 'react';
import { DemoFrame } from '@/components/shared/DemoControls';
import { FermiPanel } from './FermiPanel';
import { HeavyScalePanel } from './HeavyScalePanel';
import { LadderPanel } from './LadderPanel';
import { PanelHeading } from './shared';

/**
 * Why approximately right theories work: one example in full (Fermi's theory
 * of the weak force), the ladder of descriptions from molecules to the
 * unknown, and the Standard Model itself treated as one more rung.
 */
export function EffectiveTheories() {
  return (
    <DemoFrame>
      <PanelHeading step="A" title="A theory that is wrong, and works">
        Slide the energy from a nuclear decay up to a collider. Below about a GeV Fermi’s point interaction and the
        exchange of a W boson cannot be told apart; near 80 GeV they part company; by 617 GeV Fermi’s theory breaks a
        law of quantum mechanics.
      </PanelHeading>
      <FermiPanel />
      <PanelHeading step="B" title="The ladder">
        Drag the marker along 31 powers of ten in energy. Each band is a different theory, with its own particles and
        its own short list of measured numbers.
      </PanelHeading>
      <LadderPanel />
      <PanelHeading step="C" title="The Standard Model as one more rung">
        Choose the scale Λ where the Standard Model stops being the whole story, and read off what that would do to
        the neutrino masses, the energy of empty space and the Higgs boson.
      </PanelHeading>
      <HeavyScalePanel />
    </DemoFrame>
  );
}
