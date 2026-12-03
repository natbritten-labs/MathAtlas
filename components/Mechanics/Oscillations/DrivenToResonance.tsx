'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { DecayPanel } from './DecayPanel';
import { DrivenPanel } from './DrivenPanel';
import { SwingPanel } from './SwingPanel';

/**
 * Resonance in three settings: a mass on a spring shaken by a motor, the
 * same mass plucked and left to die away, and a swing pushed by taps.
 */

type Panel = 'driven' | 'decay' | 'swing';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'driven', label: 'Shake the support' },
  { value: 'decay', label: 'Pluck it and let it die away' },
  { value: 'swing', label: 'Push a swing' },
];

const NOTES: { title: string; text: string }[] = [
  {
    title: 'Tuning a radio',
    text: 'The tuner is an electrical circuit with a natural frequency. Signals from every station reach it at once; only the one near that frequency builds up a large response. A high Q means a narrow peak, and a sharper choice of station.',
  },
  {
    title: 'A wine glass and a singer',
    text: 'A good glass rings for seconds when tapped, so its Q is large. A loud note held at exactly the ringing pitch can build the vibration up until the glass breaks. It has been done on camera; it is hard, because the peak is so narrow.',
  },
  {
    title: 'MRI',
    text: 'In a strong magnet, the nuclei of hydrogen atoms have a natural frequency set by the field. A scanner drives them with radio waves at that frequency and listens to the response. The R in MRI is resonance.',
  },
  {
    title: 'Tacoma Narrows, 1940',
    text: 'Usually given as the classic example of resonance, and it was not one. No outside push kept time with the bridge. A steady wind fed energy into a twisting motion that the motion itself amplified: aeroelastic flutter, a self-excited instability.',
  },
  {
    title: 'The Millennium Bridge, 2000',
    text: 'London’s footbridge swayed sideways on its opening day. Walkers on a swaying deck adjust their steps to keep their balance, and the sideways pushes of a large crowd doing so fed the sway and made it grow: a feedback between the crowd and the bridge. Dampers were added and it reopened in 2002.',
  },
];

export function DrivenToResonance() {
  const [panel, setPanel] = useState<Panel>('driven');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which experiment to run" />
      </div>
      {panel === 'driven' && <DrivenPanel />}
      {panel === 'decay' && <DecayPanel />}
      {panel === 'swing' && <SwingPanel />}
      <div className="border-t p-4">
        <h4 className="mb-2 text-sm font-semibold">Resonance in the world, and two things that are not quite it</h4>
        <dl className="grid gap-x-6 gap-y-3 text-xs text-muted-foreground sm:grid-cols-2">
          {NOTES.map((note) => (
            <div key={note.title}>
              <dt className="font-semibold text-foreground">{note.title}</dt>
              <dd>{note.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </DemoFrame>
  );
}
