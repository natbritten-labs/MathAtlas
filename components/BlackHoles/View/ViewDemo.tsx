'use client';

import React from 'react';
import { DemoCallout } from '@/components/shared/DemoControls';
import { einsteinRing, shadowAngle } from '@/lib/black-holes/schwarzschild';
import { BlackHoleViewer } from '../shared/BlackHoleViewer';
import { fmt } from '../shared/kit';

/** The ray-traced view of a bare black hole against the stars, with readouts tied to the distance. */
export function ViewDemo() {
  return (
    <BlackHoleViewer initial={{ r: 40, inclinationDeg: 90, disk: false }}>
      {(s) => {
        const ring = einsteinRing(s.r, 0);
        const shadow = (2 * shadowAngle(s.r) * 180) / Math.PI;
        return (
          <DemoCallout>
            {s.yawDeg > 90 || s.yawDeg < -90 ? (
              <>
                You are looking away from the hole. {s.r < 3 ? 'Inside the photon sphere the shadow fills more than half the sky, so it is behind you, all around the edge of the view.' : 'The stars behind you look almost normal; turn back to see the hole.'}
              </>
            ) : s.r > 3 ? (
              <>
                The black disc spans {fmt(shadow, shadow < 10 ? 2 : 1)}°: light from that region of the sky would have to come from inside the photon sphere, and none does. Around it,
                stars from right behind the hole are smeared into the Einstein ring{ring ? `, ${fmt((2 * ring.angle * 180) / Math.PI, 1)}° across` : ''}. Every star in the sky also appears again,
                squeezed into a thin band just outside the shadow{s.r > 20 ? '; fly in to watch the band widen.' : '.'}
              </>
            ) : (
              <>
                You are inside the photon sphere at 3M. The shadow now covers more than half of the whole sky: only light arriving from within {fmt(180 - shadow / 2, 0)}° of the direction straight away from the hole reaches
                you. Look away from the hole to see the whole universe crowded into a shrinking circle.
              </>
            )}
          </DemoCallout>
        );
      }}
    </BlackHoleViewer>
  );
}
