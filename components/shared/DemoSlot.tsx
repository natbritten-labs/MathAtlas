'use client';

import { createContext, type ReactNode } from 'react';
import { EmbedDialog } from './EmbedDialog';

export const DemoIdentity = createContext<string | undefined>(undefined);

// Custom demos without shared fields still get a default-state embed. When
// DemoShare mounts it takes over so the lesson only shows one Embed action.
export function DemoSlot({ id, children }: { id: string; children: ReactNode }) {
  return (
    <DemoIdentity value={id}>
      <div data-demo-slot={id}>
        {children}
        <div className="flex justify-end text-xs text-muted-foreground [[data-demo-slot]:has([data-demo-share]:not([hidden]))_&]:hidden">
          <EmbedDialog id={id} snapshot={() => ''} />
        </div>
      </div>
    </DemoIdentity>
  );
}
