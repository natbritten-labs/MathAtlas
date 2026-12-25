'use client';

import { useDeferredValue, useMemo } from 'react';
import type { Rules } from '@/lib/proof-assistants/kernel';
import { type FileReport, arithmeticKernel, checkFile } from '@/lib/proof-assistants/session';

/** Check a text whenever it changes. Typing stays quick, because the check may lag a moment behind. */
export function useCheck(source: string, rules?: Partial<Rules>): FileReport {
  const text = useDeferredValue(source);
  return useMemo(() => checkFile(text, arithmeticKernel(), rules), [text, rules]);
}
