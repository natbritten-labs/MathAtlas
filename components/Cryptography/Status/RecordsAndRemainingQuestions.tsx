'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { QuestionsPanel } from './QuestionsPanel';
import { RecapPanel } from './RecapPanel';
import { RecordsPanel } from './RecordsPanel';

/**
 * Demo 3: records and remaining questions. The largest public cryptanalytic computations against
 * today's security levels, the open questions, and a recap of what every attack in the module needed.
 * One component per tab, so each canvas mounts fresh when chosen.
 */

type View = 'records' | 'questions' | 'recap';

export function RecordsAndRemainingQuestions() {
  const [view, setView] = useState<View>('records');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<View>
          aria-label="View"
          options={[
            { value: 'records', label: 'Records' },
            { value: 'questions', label: 'Open questions' },
            { value: 'recap', label: 'What each attack needed' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </DemoControls>
      {view === 'records' ? <RecordsPanel /> : view === 'questions' ? <QuestionsPanel /> : <RecapPanel />}
    </DemoFrame>
  );
}
