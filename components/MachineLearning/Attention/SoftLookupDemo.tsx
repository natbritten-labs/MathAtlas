'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { FONT } from '@/components/CollatzConjecture/shared/chart';
import { softmaxRow } from '@/lib/machine-learning/attention';
import { PlaneView, Legend } from '../shared/PlaneView';
import { INK } from '../shared/palette';
import { placeLabels } from '../shared/labels';

/**
 * Attention as a soft dictionary lookup in two dimensions. Five keys (sky) each carry a value; the
 * query (yellow) scores every key by a dot product, softmax turns the scores into weights, and the
 * output is the weighted average of the values. Drag anything.
 */

const VALUES = [10, 25, 40, 70, 90];
const START: [number, number][] = [
  [1.2, 0.4],
  [0.3, 1.3],
  [-1.1, 0.9],
  [-0.9, -1.0],
  [0.8, -1.2],
];

export function SoftLookupDemo() {
  const [keys, setKeys] = useState(START);
  const [query, setQuery] = useState<[number, number]>([1.0, 0.6]);
  const [sharpness, setSharpness] = useState(1);
  const scale = sharpness / Math.sqrt(2);
  const scores = keys.map((k) => k[0] * query[0] + k[1] * query[1]);
  const weights = softmaxRow(scores.map((s) => s * scale));
  const output = weights.reduce((s, w, i) => s + w * VALUES[i], 0);
  const top = weights.reduce((bi, w, i) => (w > weights[bi] ? i : bi), 0);
  const qNorm = Math.hypot(query[0], query[1]);

  let callout: React.ReactNode;
  if (weights[top] > 0.9)
    callout = (
      <>
        Key {top + 1} takes {(100 * weights[top]).toFixed(0)}% of the weight, so the output, {output.toFixed(1)}, is nearly its value {VALUES[top]}: a hard lookup, like a
        dictionary. Lengthening the query or raising the sharpness pushes attention this way.
      </>
    );
  else if (Math.max(...weights) - Math.min(...weights) < 0.1)
    callout = (
      <>
        The weights are nearly equal, so the output, {output.toFixed(1)}, is close to the plain average of all values ({(VALUES.reduce((a, b) => a + b, 0) / VALUES.length).toFixed(1)}).
        A short query or low sharpness makes attention spread out.
      </>
    );
  else
    callout = (
      <>
        Every key gets some weight, most of all key {top + 1} ({(100 * weights[top]).toFixed(0)}%), whose direction best matches the query. The output, {output.toFixed(1)}, is a
        blend. Because the weights vary smoothly as you drag, the whole lookup has gradients, which is what lets a network learn where to look.
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <PlaneView
          domain={{ x0: -2, x1: 2, y0: -2, y1: 2 }}
          label="Five key vectors and a query vector; line thickness shows each key's attention weight"
          maxSize={380}
          points={[...keys.map(([x, y]) => ({ x, y, fill: INK.train, r: 6 })), { x: query[0], y: query[1], fill: INK.pick, r: 7 }]}
          onDragPoint={(i, x, y) => {
            if (i === keys.length) setQuery([x, y]);
            else setKeys((ks) => ks.map((k, j) => (j === i ? [x, y] : k)));
          }}
        >
          {({ sx, sy, size }) => {
            const texts = [...keys.map((_, i) => `key ${i + 1}: value ${VALUES[i]}`), 'query'];
            const at = [...keys, query];
            const labels = placeLabels(
              at.map(([x, y], i) => ({ x: sx(x), y: sy(y), text: texts[i] })),
              size,
              size,
              FONT.tick,
            );
            return (
              <g fontSize={FONT.tick}>
                <line x1={sx(0)} y1={sy(0)} x2={sx(query[0])} y2={sy(query[1])} stroke={INK.pick} strokeWidth={2} />
                {keys.map(([x, y], i) => (
                  <line key={i} x1={sx(query[0])} y1={sy(query[1])} x2={sx(x)} y2={sy(y)} stroke={INK.model} strokeOpacity={0.25 + 0.75 * weights[i]} strokeWidth={0.5 + 8 * weights[i]} />
                ))}
                {labels.map((l, i) => (
                  <text key={i} x={l.x} y={l.y} textAnchor={l.anchor} fill={i === keys.length ? INK.pick : INK.text}>
                    {texts[i]}
                  </text>
                ))}
              </g>
            );
          }}
        </PlaneView>
        <div className="flex items-end gap-2" role="img" aria-label="Attention weights for the five keys">
          {weights.map((w, i) => (
            <div key={i} className="flex flex-1 flex-col items-center text-xs" style={{ color: INK.dim, fontSize: FONT.tick }}>
              <span style={{ color: INK.text }}>{w.toFixed(2)}</span>
              <div style={{ height: Math.max(2, 60 * w), width: '100%', background: INK.model, opacity: 0.85 }} />
              <span>key {i + 1}</span>
            </div>
          ))}
        </div>
        <Legend
          items={[
            { colour: INK.train, label: 'keys' },
            { colour: INK.pick, label: 'query' },
            { colour: INK.model, label: 'attention weight', line: true },
          ]}
        />
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="Query direction"
            value={Math.round((Math.atan2(query[1], query[0]) * 180) / Math.PI)}
            displayValue={`${Math.round((Math.atan2(query[1], query[0]) * 180) / Math.PI)}°`}
            min={-180}
            max={180}
            step={5}
            onValueChange={(a) => setQuery([qNorm * Math.cos((a * Math.PI) / 180), qNorm * Math.sin((a * Math.PI) / 180)])}
          />
          <LabeledSlider
            label="Query length"
            value={qNorm}
            displayValue={qNorm.toFixed(2)}
            min={0}
            max={2.5}
            step={0.05}
            onValueChange={(l) => {
              const a = Math.atan2(query[1], query[0]);
              setQuery([l * Math.cos(a), l * Math.sin(a)]);
            }}
          />
        </div>
        <LabeledSlider label="Sharpness" value={sharpness} displayValue={`×${sharpness.toFixed(1)}`} min={0} max={6} step={0.1} onValueChange={setSharpness} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={output.toFixed(1)} label="output: weighted average of values" />
          <DemoStat value={`key ${top + 1}`} label="most attended" />
          <DemoStat value={qNorm.toFixed(2)} label="query length" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Weights = softmax(q·kᵢ × sharpness / √2), output = Σ weightᵢ × valueᵢ. Drag the query or any key; sharpness 1 is the standard 1/√d scaling for d = 2.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
