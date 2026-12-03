'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { InversesPanel } from './InversesPanel';
import { ImagesPanel } from './ImagesPanel';

/** Demo 2, "Undo it": left and right inverses, and images and inverse images of subsets. */
export function UndoIt() {
  const [tab, setTab] = useState<'inverses' | 'images'>('inverses');
  return (
    <DemoFrame>
      <div className="border-b p-3 md:px-4">
        <OptionGroup
          aria-label="Choose a view"
          value={tab}
          onValueChange={setTab}
          options={[
            { value: 'inverses', label: 'Left and right inverses' },
            { value: 'images', label: 'Images and inverse images' },
          ]}
        />
      </div>
      <div className="p-3 md:p-4">{tab === 'inverses' ? <InversesPanel /> : <ImagesPanel />}</div>
      <DemoControls>
        {tab === 'inverses' ? (
          <DemoNote>
            Draw f in the first picture by dragging or tapping an element and then a target. The pictures beneath follow it: g goes from B back to a copy of A, and h
            goes from B into A and then f carries it back to a copy of B. The arrows of g can be redrawn; the inputs h uses are chosen with the buttons. Send everyone
            home lights the arrows one function at a time.
          </DemoNote>
        ) : (
          <DemoNote>
            Press elements to put them in or out of a subset; filled discs are the chosen subset and what it leads to. f⁻¹(V) means the inputs landing in V, which makes
            sense for every function. Redraw the arrows to change f.
          </DemoNote>
        )}
      </DemoControls>
    </DemoFrame>
  );
}
