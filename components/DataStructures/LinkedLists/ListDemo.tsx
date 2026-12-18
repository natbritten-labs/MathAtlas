'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Algorithms/shared/TextField';
import { deleteAt, insertAt, listValues, makeList, reverse, type LinkedList, type ListOpResult } from '@/lib/data-structures/linked-list';
import { Cells } from '../shared/Cells';
import { Chain } from '../shared/Chain';
import { parseWhole } from '../shared/parse';
import { INK } from '../shared/palette';

const POOL = 24;

/**
 * A singly linked list whose nodes are scattered through a small memory. Insert or delete at any
 * position: the list walks from the head to get there, then rewrites one pointer.
 */
export function ListDemo() {
  const [seed, setSeed] = useState(1);
  const [list, setList] = useState<LinkedList>(() => makeList([3, 14, 15, 92, 65], POOL, 1));
  const [last, setLast] = useState<(ListOpResult & { what: string }) | null>(null);
  const [posText, setPosText] = useState('2');
  const [valText, setValText] = useState('7');
  const values = listValues(list);
  const n = values.length;
  const pos = parseWhole(posText, 0, n);
  const val = parseWhole(valText, 0, 999);
  const order: number[] = [];
  for (let p = list.head; p >= 0 && order.length <= POOL; p = list.pool[p]!.next) order.push(p);
  const walked = new Set(last?.walk ?? []);
  const fillFor = (cell: number) => (last?.cell === cell && last.what === 'insert' ? INK.done : last?.rewired === cell ? INK.moving : walked.has(cell) ? INK.current : INK.item);
  const chain = order.map((cell) => ({ label: String(list.pool[cell]!.value), sub: `@${cell}`, fill: fillFor(cell) }));
  const cells = list.pool.map((node, i) => (node ? { text: String(node.value), fill: fillFor(i) } : { text: '', fill: INK.empty }));
  const doInsert = () => {
    if (pos === null || val === null) return;
    const r = insertAt(list, pos, val, Math.floor(((seed * 7919 + n * 31) % POOL)));
    if (r.ok) {
      setList(r.list);
      setLast({ ...r, what: 'insert' });
    }
  };
  const doDelete = () => {
    if (pos === null || pos >= n) return;
    const r = deleteAt(list, pos);
    if (r.ok) {
      setList(r.list);
      setLast({ ...r, what: 'delete' });
    }
  };
  const posErr = pos === null ? `enter a position from 0 to ${n}` : null;
  const valErr = val === null ? 'enter a whole number from 0 to 999' : null;
  let callout: string;
  if (!last) callout = 'The list’s order comes only from its pointers: the nodes sit wherever memory was free. Insert or delete at a position.';
  else if (last.what === 'insert')
    callout = `To insert at position ${last.walk.length}, the list walked ${last.walk.length} node${last.walk.length === 1 ? '' : 's'} from the head (yellow), then wrote two pointers: the new node (green, in free cell ${last.cell}) points on, and ${last.rewired === -1 ? 'the head pointer' : `the node in cell ${last.rewired}`} (orange) points to it. Nothing else moved. An array would have shifted ${Math.max(0, n - 1 - last.walk.length)} item${n - 1 - last.walk.length === 1 ? '' : 's'}.`;
  else callout = `Deleting walked ${last.walk.length} node${last.walk.length === 1 ? '' : 's'} and rewrote one pointer to skip the node, freeing cell ${last.cell}. The walk is the expensive part: a list cannot jump to position k the way an array can.`;
  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <Chain items={chain} label={`The list in pointer order: ${values.join(', ')}`} />
        <div className="text-xs" style={{ color: INK.dim }}>
          Memory ({POOL} cells; dark cells are free):
        </div>
        <Cells cells={cells} label="The memory cells holding the nodes" minCell={26} maxCell={34} />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3">
          <TextField label={`Position (0 to ${n})`} value={posText} onChange={setPosText} error={posErr} numeric />
          <TextField label="Value to insert" value={valText} onChange={setValText} error={valErr} numeric />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={doInsert} disabled={pos === null || val === null || n >= POOL}>
            Insert
          </ActionButton>
          <ActionButton onClick={doDelete} disabled={pos === null || pos >= n}>
            Delete
          </ActionButton>
          <ActionButton
            onClick={() => {
              setList(reverse(list));
              setLast(null);
            }}
            disabled={n < 2}
          >
            Reverse
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              setList(makeList([3, 14, 15, 92, 65], POOL, seed + 1));
              setLast(null);
            }}
          >
            New memory layout
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={n} label="nodes" />
          <DemoStat value={last ? last.walk.length : '–'} label="nodes walked" />
          <DemoStat value={last ? (last.what === 'insert' ? 2 : 1) : '–'} label="pointers written" />
        </div>
        <DemoCallout>{n >= POOL ? 'Memory is full: delete a node first.' : callout}</DemoCallout>
        <DemoNote>Each node holds a value and the cell number of the next node (shown as @cell). Reverse turns every pointer round in one pass, moving no values.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
