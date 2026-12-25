'use client';

import React from 'react';
import { NUMBER_GOALS } from '@/lib/proof-assistants/exercises';
import { ProofBoard } from '../shared/ProofBoard';

export function NumberBoard() {
  return <ProofBoard goals={NUMBER_GOALS} opening={{ id: 'zero', moves: 2 }} custom="∀ a b c : Nat, a + b + c = c + b + a" note="Known theorems such as add_comm and mul_add can be used in a typed move: rw [add_comm a b]. Write have h : a = b to prove a step of your own on the way." />;
}
