'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CompareLens } from './CompareLens';
import { GlueTab } from './GlueTab';

/** Glue two solid tori (lens spaces), and compare two lens spaces. One component per tab. */

type Tab = 'glue' | 'compare';

export function GlueSolidTori() {
  const [tab, setTab] = useState<Tab>('glue');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Panel"
          value={tab}
          onValueChange={setTab}
          options={[
            { value: 'glue', label: 'Glue two solid tori' },
            { value: 'compare', label: 'Compare two lens spaces' },
          ]}
        />
      </div>
      {tab === 'glue' ? <GlueTab /> : <CompareLens />}
    </DemoFrame>
  );
}
