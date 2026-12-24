'use client';

import React from 'react';
import { Scene3D } from '@/components/ComplexAnalysis/shared/Scene3D';

/**
 * The shared 3D scene, with its row of turning buttons under the picture on a phone. Laid over the
 * picture, as on wider screens, they would hide part of a scene that fills the whole width.
 */
export function SpaceScene(props: React.ComponentProps<typeof Scene3D>) {
  return (
    <div className="bg-[#0a0a1a] max-sm:[&>div>div:last-child]:static max-sm:[&>div>div:last-child]:justify-center max-sm:[&>div>div:last-child]:pb-3">
      <Scene3D {...props} />
    </div>
  );
}
