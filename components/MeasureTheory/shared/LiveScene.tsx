'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { SpaceScene } from '@/components/Fractals/shared/SpaceScene';
import { disposeObject3D } from '@/components/shared/disposeThree';

/**
 * The shared 3D scene for content that is rebuilt while a slider moves. The old content is thrown
 * away only once the new has been drawn, so that the graphics card can go on using the programs it
 * has: compiling them again at every step would make the slider stutter.
 */
export function LiveScene({ build, contentKey, onFrame, ...rest }: React.ComponentProps<typeof SpaceScene>) {
  const spare = useRef<THREE.Object3D | null>(null);
  const drop = () => {
    if (spare.current) disposeObject3D(spare.current);
    spare.current = null;
  };
  useEffect(() => drop, []);
  return (
    <SpaceScene
      {...rest}
      contentKey=""
      build={() => new THREE.Group()}
      onFrame={(holder) => {
        drop();
        if (holder.userData.key !== contentKey) {
          holder.userData.key = contentKey;
          const old = holder.children[0];
          if (old) holder.remove(old);
          spare.current = old ?? null;
          holder.add(build());
        }
        onFrame?.(holder);
      }}
    />
  );
}
