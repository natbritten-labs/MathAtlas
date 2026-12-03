'use client';

import React from 'react';
import { DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { PendulumPanel } from './PendulumPanel';
import { SpringPanel } from './SpringPanel';

/**
 * The two standard oscillators side by side (stacked on a narrow screen):
 * a mass on a spring, whose period ignores the amplitude exactly, and a
 * pendulum, whose period ignores it only for small swings.
 */
export function SpringAndPendulum() {
  return (
    <DemoFrame>
      <div className="grid divide-y lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        <SpringPanel />
        <PendulumPanel />
      </div>
      <div className="border-t p-4">
        <DemoNote>
          Lengths in metres, times in seconds, forces in newtons, energies in joules. On the charts each curve is scaled
          to its own largest value, so compare their timing, not their heights. Idealised: no friction or air
          resistance, a spring with no mass that obeys Hooke’s law exactly, and a pendulum that is a point mass on a
          rigid rod with no mass (a string would go slack above 90°). Both are stepped with the velocity Verlet method
          at 960 steps a second, which holds the energy steady to four or five digits without any correction. An arrow that
          would run off the picture is cut short. History: a
          pendulum that beats seconds is 0.994 m long, and in 1791 the French Academy considered defining the metre
          that way before choosing a fraction of the Earth’s meridian instead.
        </DemoNote>
      </div>
    </DemoFrame>
  );
}
