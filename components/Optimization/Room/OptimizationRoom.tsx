'use client';

import { useState } from 'react';
import { RoomFrame } from '@/components/shared/room/RoomFrame';
import type { RoomOptions } from '@/components/shared/room/stage';
import { FACTS, INVITE, opening } from './words';

const REPLIES = [INVITE];
const LABEL = 'A frozen lake at first light, seen from high above. One closed line, cut by a small skater with a red scarf, visits thousands of marks once each and draws a crane with its wings spread. '
  + 'Arrow keys move a ring over the ice, and Enter adds a mark there, which the route takes in. Buttons below the picture show a hasty route, untangle it, bring back the best route found, or start again.';

/** On a screen higher than wide the crane rises instead of soaring, so the drawing is chosen once, when the room opens */
function choose() {
  const upright = typeof window !== 'undefined' && window.innerHeight > window.innerWidth * 1.05;
  const load = async () => {
    const [{ createRoom }, marks] = await Promise.all([import('./scene'), import('@/lib/optimization/marks')]);
    const drawing = (upright ? marks.banking : marks.soaring)();
    return (container: HTMLElement, options: RoomOptions) => createRoom(container, options, drawing);
  };
  return { load, words: opening(upright ? FACTS.banking : FACTS.soaring) };
}

export function OptimizationRoom() {
  const [{ load, words }] = useState(choose);
  return <RoomFrame title="Optimization &amp; Convexity" opening={words} replies={REPLIES} load={load} label={LABEL} />;
}
