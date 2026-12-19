'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fieldScanMisses } from '@/lib/data-structures/memory';
import { Cells } from '../shared/Cells';
import { INK, seriesColour } from '../shared/palette';

const FIELD_NAMES = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'm', 'q', 'r', 'g', 'b', 'a', 't', 'u', 'v', 'w'];

/**
 * Particles with several fields each, summed over one field. Stored as an array of records, each
 * read skips over the other fields; stored as one array per field, the reads are a straight scan.
 */
export function LayoutDemo() {
  const [fields, setFields] = useState(6);
  const [layout, setLayout] = useState<'aos' | 'soa'>('aos');
  const N = 4096;
  const aos = useMemo(() => fieldScanMisses('aos', N, fields), [fields]);
  const soa = useMemo(() => fieldScanMisses('soa', N, fields), [fields]);
  const shown = 32;
  const cells = Array.from({ length: shown }, (_, k) => {
    const f = layout === 'aos' ? k % fields : Math.floor(k / Math.ceil(shown / fields)) % fields;
    const rec = layout === 'aos' ? Math.floor(k / fields) : k % Math.ceil(shown / fields);
    const used = f === 0;
    return { text: `${FIELD_NAMES[f]}${rec}`, fill: used ? INK.current : seriesColour(f + 1) + '55', ink: used ? INK.background : INK.text };
  });
  const r = layout === 'aos' ? aos : soa;
  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <Cells
          cells={cells}
          label={layout === 'aos' ? 'Memory holding records one after another' : 'Memory holding one array per field'}
          indexLabel={(k) => String(k * 4)}
          minCell={34}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Fields per particle" value={fields} min={1} max={16} onValueChange={setFields} />
        <OptionGroup
          aria-label="Layout"
          value={layout}
          onValueChange={setLayout}
          options={[
            { value: 'aos', label: 'Array of records' },
            { value: 'soa', label: 'One array per field' },
          ]}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={aos.misses} label="misses, array of records" alarming={layout === 'aos' && fields > 1} />
          <DemoStat value={soa.misses} label="misses, one array per field" />
          <DemoStat value={`${(r.bytesLoaded / 1024).toFixed(0)} KB`} label="loaded to read 16 KB of x" />
        </div>
        <DemoCallout>
          {fields === 1
            ? 'With one field the two layouts are the same array.'
            : `Summing x over ${N} particles reads 16 KB of useful data. As records, each 64-byte block holds ${16 % fields ? `about ${(16 / fields).toFixed(1)}` : 16 / fields} x${fields === 16 ? '' : '’s'} and the rest is other fields carried along for nothing: ${(aos.misses / soa.misses).toFixed(0)}× the misses. As one array per field, every byte fetched is an x.`}
        </DemoCallout>
        <DemoNote>Each field is a 4-byte number. Yellow cells are the field being summed. Game engines and databases that scan one column at a time choose the second layout for exactly this reason.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
