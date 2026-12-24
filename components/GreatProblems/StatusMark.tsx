import { CircleCheck, CircleDashed, CircleX, FileCheck, HelpCircle } from 'lucide-react';
import type { ProblemStatus } from '@/lib/great-problems/data';
import { STATUS_INFO } from '@/lib/great-problems/labels';

/** Each status has its own icon as well as its own colour and words. */
const MARKS: Record<ProblemStatus, { Icon: typeof CircleCheck; color: string }> = {
  proved: { Icon: CircleCheck, color: 'text-emerald-700 dark:text-emerald-400' },
  disproved: { Icon: CircleX, color: 'text-rose-700 dark:text-rose-400' },
  lean: { Icon: FileCheck, color: 'text-sky-700 dark:text-sky-400' },
  claimed: { Icon: CircleDashed, color: 'text-amber-700 dark:text-amber-400' },
  open: { Icon: HelpCircle, color: 'text-muted-foreground' },
};

export function StatusIcon({ status, className = 'size-4' }: { status: ProblemStatus; className?: string }) {
  const { Icon, color } = MARKS[status];
  return <Icon aria-hidden="true" className={`shrink-0 ${color} ${className}`} />;
}

export function StatusMark({ status }: { status: ProblemStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${MARKS[status].color}`}>
      <StatusIcon status={status} />
      {STATUS_INFO[status].label}
    </span>
  );
}
