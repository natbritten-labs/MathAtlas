'use client';

import React, { useRef, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { clamp, drawLine, drawScreenText, pointerPos, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { indifferenceCurve, mapLevels, mrs, utility, type Preference } from '@/lib/economics/consumer-choice/utility';
import {
  GOODS,
  axisLabel,
  betterThanRegion,
  drawGoodsAxes,
  drawHandle,
  drawIndifference,
  drawIndifferenceMap,
  fillPolygon,
  fmt,
  goodsView,
  inQuadrant,
} from '../shared/chart';

/**
 * An indifference map for four kinds of taste. Drag the bundle: the pink
 * curve through it is every bundle exactly as good, the shaded region every
 * bundle strictly better, and the dashed tangent has slope −MRS.
 */

const HEIGHT = 400;
const X_MAX = 12;

type Kind = 'cobb-douglas' | 'substitutes' | 'complements' | 'quasilinear';

const KINDS: { value: Kind; label: string }[] = [
  { value: 'cobb-douglas', label: 'Coffee & books' },
  { value: 'substitutes', label: 'Coffee & tea' },
  { value: 'complements', label: 'Coffee & milk' },
  { value: 'quasilinear', label: 'Coffee & everything else' },
];

const Y_MAX: Record<Kind, number> = { 'cobb-douglas': 12, substitutes: 12, complements: 12, quasilinear: 24 };

export function IndifferenceMap() {
  const [kind, setKind] = useState<Kind>('cobb-douglas');
  const [param, setParam] = useState<Record<Kind, number>>({ 'cobb-douglas': 0.5, substitutes: 1, complements: 1, quasilinear: 6 });
  const [bx, setBx] = useState(4);
  const [by, setBy] = useState(6);
  const [shade, setShade] = useState(true);
  const viewRef = useRef<PlotView | null>(null);
  const draggingRef = useRef(false);

  const k = param[kind];
  const pref: Preference =
    kind === 'cobb-douglas'
      ? { kind, a: k }
      : kind === 'substitutes'
        ? { kind, a: k, b: 1 }
        : kind === 'complements'
          ? { kind, a: 1, b: k }
          : { kind, a: k };
  const goods = GOODS[kind];
  const yMax = Y_MAX[kind];
  const by2 = Math.min(by, yMax);
  const u = utility(pref, bx, by2);
  const m = mrs(pref, bx, by2);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = goodsView(width, height, X_MAX, yMax);
      viewRef.current = view;
      drawGoodsAxes(ctx, view, axisLabel(goods.x), axisLabel(goods.y));
      inQuadrant(ctx, view, () => {
        drawIndifferenceMap(ctx, view, pref, mapLevels(pref, X_MAX, yMax, 9));
        if (shade) fillPolygon(ctx, view, betterThanRegion(view, indifferenceCurve(pref, u, X_MAX, yMax * 1.02)), 'rgba(240, 171, 252, 0.13)');
        drawIndifference(ctx, view, pref, u, { width: 3 });
        if (Number.isFinite(m)) drawLine(ctx, view, bx, by2, -m, { color: 'rgba(226, 232, 240, 0.6)', width: 1.25, dash: [6, 5] });
      });
      drawHandle(ctx, view.sx(bx), view.sy(by2), ECON.indifference, draggingRef.current);
      if (shade) drawScreenText(ctx, 'preferred to the bundle', view.sx(X_MAX) - 10, 10, { color: ECON.indifference, align: 'right' });
      drawScreenText(ctx, 'drag the bundle', width - 10, height - 36, { color: ECON.muted, align: 'right', font: '11px ui-sans-serif, system-ui, sans-serif' });
    },
    [kind, k, bx, by2, shade]
  );

  const moveTo = (mx: number, my: number) => {
    const view = viewRef.current;
    if (!view) return;
    setBx(clamp(view.wx(mx), 0.2, X_MAX));
    setBy(clamp(view.wy(my), 0.2, yMax));
  };

  const paramSlider =
    kind === 'cobb-douglas' ? (
      <LabeledSlider label="Weight on coffee, a" value={k} displayValue={fmt(k, 2)} min={0.1} max={0.9} step={0.01} onValueChange={(v) => setParam({ ...param, [kind]: v })} />
    ) : kind === 'substitutes' ? (
      <LabeledSlider label="Cups of tea one coffee is worth" value={k} displayValue={fmt(k, 2)} min={0.25} max={4} step={0.05} onValueChange={(v) => setParam({ ...param, [kind]: v })} />
    ) : kind === 'complements' ? (
      <LabeledSlider label="Milk portions per coffee" value={k} displayValue={fmt(k, 2)} min={0.5} max={3} step={0.05} onValueChange={(v) => setParam({ ...param, [kind]: v })} />
    ) : (
      <LabeledSlider label="Love of coffee, a" value={k} displayValue={fmt(k, 1)} min={1} max={10} step={0.1} onValueChange={(v) => setParam({ ...param, [kind]: v })} />
    );

  const story: Record<Kind, React.ReactNode> = {
    'cobb-douglas': (
      <>
        <strong>Cobb-Douglas</strong>, U = x<sup>a</sup>y<sup>1−a</sup>: smooth curves bowed toward the origin. With many
        books and little coffee you would give up a lot of books for a cup; with lots of coffee, hardly any. Mixtures beat
        extremes.
      </>
    ),
    substitutes: (
      <>
        <strong>Perfect substitutes</strong>, U = ax + y: straight lines. One coffee is always worth {fmt(k, 2)} cups of
        tea, however much of either you have, so the MRS never changes.
      </>
    ),
    complements: (
      <>
        <strong>Perfect complements</strong>, U = min(x, y/{fmt(k, 2)}): L-shapes. Coffee is only useful with {fmt(k, 2)}{' '}
        portions of milk; extra coffee without milk, or milk without coffee, adds nothing. The MRS is infinite on the
        vertical arm, zero on the horizontal arm and undefined at the corner.
      </>
    ),
    quasilinear: (
      <>
        <strong>Quasilinear</strong>, U = a√x + y, with y dollars of spending on everything else. Every curve is the
        same curve shifted up, so the MRS depends only on coffee: how much the next cup is worth in dollars does not depend
        on how rich you are.
      </>
    ),
  };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-pointer"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`Indifference map for ${goods.x.name.toLowerCase()} and ${goods.y.name.toLowerCase()}. The highlighted curve passes through ${fmt(bx, 1)} ${goods.x.unit} and ${fmt(by2, 1)} ${goods.y.unit}, where the marginal rate of substitution is ${Number.isFinite(m) ? fmt(m, 2) : 'undefined'}.`}
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          moveTo(...pointerPos(e));
        }}
        onPointerMove={(e) => draggingRef.current && moveTo(...pointerPos(e))}
        onPointerUp={() => (draggingRef.current = false)}
        onPointerCancel={() => (draggingRef.current = false)}
      />
      <DemoControls>
        <OptionGroup aria-label="Pair of goods" options={KINDS} value={kind} onValueChange={setKind} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`(${fmt(bx, 1)}, ${fmt(by2, 1)})`} label={`bundle (${goods.x.unit}, ${goods.y.unit})`} tone="fuchsia" />
          <DemoStat value={fmt(u, 2)} label="utility (only the ranking matters)" tone="fuchsia" />
          <DemoStat value={m === Infinity ? '∞' : Number.isFinite(m) ? fmt(m, 2) : 'undefined'} label={`MRS: ${goods.y.unit} you would give for one more ${goods.x.unit.replace(/s$/, '')}`} />
        </div>
        <DemoCallout tone="fuchsia">{story[kind]}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          {paramSlider}
          <LabeledSlider label={goods.x.name} value={bx} displayValue={fmt(bx, 1)} min={0.2} max={X_MAX} step={0.1} onValueChange={setBx} />
          <LabeledSlider label={goods.y.name} value={by2} displayValue={fmt(by2, 1)} min={0.2} max={yMax} step={0.1} onValueChange={setBy} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={shade} onPressedChange={setShade}>
            Shade the better bundles
          </ToggleButton>
        </div>
        <DemoNote>
          Indifference curves never cross: if they did, one bundle would sit on two different utility levels. Curves
          further from the origin are better, because more of a good is better here.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
