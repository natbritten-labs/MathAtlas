'use client';

import React from 'react';
import { LOGIC_GOALS } from '@/lib/proof-assistants/exercises';
import { ProofBoard } from '../shared/ProofBoard';

export function LogicBoard() {
  return <ProofBoard goals={LOGIC_GOALS} opening={{ id: 'dist', moves: 2 }} note="Only moves that do something are offered, though not all of them get you closer. You can prove any of these without the keyboard." />;
}
