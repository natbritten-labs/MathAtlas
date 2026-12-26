'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import type { TreeNode } from '@/lib/language-models/jobs';
import { Board, Caption, Key, ModelGate, TextField, plain, probText, shown, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';

/**
 * The tree of possible continuations: the model's three likeliest next tokens, theirs, and theirs again, each with
 * its probability. Always taking the top token (greedy) can miss the likeliest whole continuation, which beam search
 * and sampling find in different ways.
 */
export function GenerationTree() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const [text, setText] = useState('The old woman opened the door and saw');
  const [branch, setBranch] = useState(3);
  const ids = useMemo(() => (tok ? tok.encode(text).slice(-100) : []), [tok, text]);
  const { result } = useJob<{ nodes: TreeNode[] }>(lm, ids.length ? { kind: 'tree', ids, depth: 3, branch } : null, `${ids.join(',')}|${branch}`, 200);
  const nodes = useMemo(() => result?.nodes ?? [], [result]);
  const pathP = useMemo(() => {
    const out = new Float64Array(nodes.length);
    nodes.forEach((n, i) => (out[i] = n.p * (n.parent >= 0 ? out[n.parent] : 1)));
    return out;
  }, [nodes]);
  const children = (parent: number) => nodes.map((n, i) => [n, i] as const).filter(([n]) => n.parent === parent);
  const pathTo = (i: number) => {
    const out: number[] = [];
    for (let k = i; k >= 0; k = nodes[k].parent) out.unshift(k);
    return out;
  };
  const leaves = nodes.map((n, i) => i).filter((i) => nodes[i].depth === 3);
  const best = leaves.reduce((a, b) => (pathP[b] > pathP[a] ? b : a), leaves[0] ?? -1);
  const greedy = useMemo(() => {
    const out: number[] = [];
    let parent = -1;
    for (let d = 0; d < 3; d++) {
      const first = nodes.findIndex((n) => n.parent === parent);
      if (first < 0) break;
      out.push(first);
      parent = first;
    }
    return out;
  }, [nodes]);
  const bestPath = best >= 0 ? pathTo(best) : [];
  const words = (path: number[]) => (tok ? path.map((i) => tok.text(nodes[i].id)).join('') : '');
  const g = greedy[greedy.length - 1];
  const add = (i: number) => tok && setText((t) => t + pathTo(i).map((k) => tok.text(nodes[k].id)).join(''));

  const renderNode = (i: number): React.ReactNode => {
    const n = nodes[i];
    const onGreedy = greedy.includes(i);
    const onBest = bestPath.includes(i);
    return (
      <li key={i}>
        <button
          type="button"
          onClick={() => add(i)}
          className="my-0.5 inline-flex items-baseline gap-1.5 rounded px-1.5 py-0.5 text-left font-mono text-xs focus-visible:outline-2 focus-visible:outline-yellow-300"
          style={{ background: onBest ? 'rgba(253,224,71,0.22)' : onGreedy ? 'rgba(34,211,238,0.18)' : INK.panel, color: INK.text, outline: onBest && onGreedy ? `1px solid ${INK.predict}` : undefined }}
          aria-label={`${JSON.stringify(tok?.text(n.id))}, probability ${probText(n.p)}, whole path ${probText(pathP[i])}. Press to add it to the text.`}
        >
          {shown(tok?.text(n.id) ?? '')}
          <span style={{ color: INK.dim }}>{probText(n.p)}</span>
          {n.depth === 3 && <span style={{ color: onBest ? INK.picked : INK.dim }}>→ {probText(pathP[i])}</span>}
        </button>
        {children(i).length > 0 && (
          <ul className="ml-4 border-l pl-2" style={{ borderColor: INK.grid }}>
            {children(i).map(([, k]) => renderNode(k))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Caption>The {branch} likeliest next tokens, then the {branch} likeliest after each, three levels deep. Each shows its probability; the last level also shows the probability of the whole three-token path. Press any token to add its path to your text.</Caption>
          <ul className="max-h-[520px] overflow-y-auto">
            {children(-1).map(([, i]) => renderNode(i))}
          </ul>
          <Key items={[[INK.predict, 'greedy: always the top token'], [INK.picked, 'the likeliest three-token path shown']]} />
        </Board>
      </ModelGate>
      <DemoControls>
        <TextField label="Text so far (stays on this device)" value={text} onChange={setText} maxLength={400} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Branches" value={branch} onValueChange={setBranch} options={[2, 3, 4].map((b) => ({ value: b, label: `${b} branches` }))} />
          <ActionButton onClick={() => setText('The old woman opened the door and saw')}>Reset the text</ActionButton>
        </div>
        <Settled lm={lm} empty={!ids.length && 'Type a few words to begin.'}>
          <DemoCallout>
            {!nodes.length || !tok
              ? 'Growing the tree…'
              : best === g
                ? `Here greedy choice finds the likeliest path in the tree, “${plain(words(greedy))}”, with probability ${probText(pathP[g])}. That is still only one of thousands of possible continuations.`
                : `Greedy choice gives “${plain(words(greedy))}” (whole path ${probText(pathP[g])}), but the likeliest path shown is “${plain(words(bestPath))}” (${probText(pathP[best])}): a less likely first token led somewhere more certain. Beam search keeps several paths open to catch such cases.`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          Path probabilities multiply: three tokens of 50% each make a path of 12.5%. The tree shows only the top branches; there are {lm.info?.config.vocab.toLocaleString('en-US') ?? '1,024'} choices at every step, so three steps have over a
          billion paths, and a whole paragraph more paths than there are atoms in the universe.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
