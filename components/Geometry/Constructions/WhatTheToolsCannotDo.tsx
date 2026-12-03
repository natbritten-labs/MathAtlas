'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { ArithmeticPanel } from './ArithmeticPanel';
import { PolygonsPanel } from './PolygonsPanel';
import { TrisectionPanel } from './TrisectionPanel';

/**
 * The reach of straightedge and compass: arithmetic on lengths (and square
 * roots), the angle that cannot be trisected (with a near miss and
 * Archimedes' cheat), and which regular polygons can be built.
 */

type Tab = 'arithmetic' | 'trisect' | 'polygons';
const TABS: { value: Tab; label: string }[] = [
  { value: 'arithmetic', label: 'Arithmetic with a compass' },
  { value: 'trisect', label: 'Trisecting an angle' },
  { value: 'polygons', label: 'Regular polygons' },
];

export function WhatTheToolsCannotDo() {
  const [tab, setTab] = useState<Tab>('arithmetic');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Panel" className="justify-start" />
      </DemoControls>
      {tab === 'arithmetic' && <ArithmeticPanel />}
      {tab === 'trisect' && <TrisectionPanel />}
      {tab === 'polygons' && <PolygonsPanel />}
    </DemoFrame>
  );
}
