'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { LossChart } from './LossChart';
import { QRPanel } from './QRPanel';

/**
 * Demo 3, "A = QR, and why algorithms matter": the factorisation of the reader's matrix as a stretch
 * and shear (R) followed by a turn (Q), and a chart of how three ways of computing Q lose orthogonality
 * on ill-conditioned matrices. One component per tab, so the 3D scene exists only on its tab.
 */
export function QRAndAlgorithms() {
  const [tab, setTab] = useState<'qr' | 'loss'>('qr');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose the part"
          options={[
            { value: 'qr', label: 'A = QR' },
            { value: 'loss', label: 'Why algorithms matter' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </div>
      {tab === 'qr' ? <QRPanel /> : <LossChart />}
    </DemoFrame>
  );
}
