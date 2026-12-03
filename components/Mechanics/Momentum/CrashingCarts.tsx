'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CartsPanel } from './CartsPanel';
import { CradlePanel } from './CradlePanel';

/**
 * Collisions on a line: two carts with any masses, velocities and
 * bounciness, with the contact force resolved in time; and a Newton's cradle.
 */

type View = 'carts' | 'cradle';

const VIEWS: { value: View; label: string }[] = [
  { value: 'carts', label: 'Two carts' },
  { value: 'cradle', label: 'Newton’s cradle' },
];

export function CrashingCarts() {
  const [view, setView] = useState<View>('carts');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={VIEWS} value={view} onValueChange={setView} aria-label="Which collision to study" />
      </div>
      {view === 'carts' ? <CartsPanel /> : <CradlePanel />}
    </DemoFrame>
  );
}
