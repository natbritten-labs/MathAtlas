'use client';

import React from 'react';
import { DemoCallout } from '@/components/shared/DemoControls';
import { BlackHoleViewer } from '../shared/BlackHoleViewer';

/** The ray tracer with a thin disk of glowing gas from 6M to 20M. */
export function DiskViewDemo() {
  return (
    <BlackHoleViewer initial={{ r: 40, inclinationDeg: 80, disk: true, fovDeg: 45 }} diskControls>
      {(s) => (
        <DemoCallout>
          {!s.disk ? (
            <>The disk is off. Switch it back on to see how its light is bent: the part behind the hole appears lifted above it, and the underside peeks out below the shadow.</>
          ) : !s.beaming ? (
            <>
              With redshift and beaming off, every part of the disk shows its own colour and brightness, as if the gas stood still. The shape is still bent: light from behind the hole arcs over the
              top. Turn the effects back on to see what an observer would really record.
            </>
          ) : s.inclinationDeg < 25 ? (
            <>
              Seen from nearly above, the gas moves almost across your line of sight, so the Doppler boost is small on both sides. The whole disk is dimmed and reddened a little, by gravity and by the time
              dilation of fast-moving gas.
            </>
          ) : (
            <>
              The gas turns anticlockwise seen from above, so on the left it comes towards you. There it is blueshifted and beamed several times brighter; on the right it recedes and dims. The
              arc over the top is the far side of the disk, its light bent up and over the hole; the thin ring below the shadow is the underside.
            </>
          )}
        </DemoCallout>
      )}
    </BlackHoleViewer>
  );
}
