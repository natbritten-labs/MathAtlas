'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { diagramOf, findKnot, prettyName } from '@/lib/knots/table';
import { KnotPicker } from '../shared/KnotPicker';
import { Knot } from '../shared/Knot';
import { SurfaceViewer3D } from './SurfaceViewer3D';
import { useSurface } from './useSurface';

/**
 * The surface Seifert's algorithm builds, in 3D: stacked discs and twisted bands, with the knot as
 * its edge. Colouring the two sides differently shows that the surface is orientable.
 */
export function SurfaceIn3D() {
  const [id, setId] = useState('4_1');
  const [colourBy, setColourBy] = useState<'circles' | 'sides'>('circles');
  const [showKnot, setShowKnot] = useState(true);
  const [spread, setSpread] = useState(false);
  const [rotate, setRotate] = useState(true);
  const [touched, setTouched] = useState(false);
  const d = useMemo(() => diagramOf(findKnot(id)!), [id]);
  const { S, surface } = useSurface(d, spread ? 0.6 : 0.32);
  const c = d.x.length;
  const s = S.circles.length;
  const levels = 1 + Math.max(0, ...S.circles.map((ci) => ci.depth));
  const twists = { pos: d.sign.filter((x) => x === 1).length, neg: d.sign.filter((x) => x === -1).length };
  const act = <T,>(f: (v: T) => void) => (v: T) => {
    setTouched(true);
    f(v);
  };

  return (
    <DemoFrame>
      <div className="grid gap-0 lg:grid-cols-[1fr_15rem]">
        <div onPointerDown={() => setTouched(true)}>
          <SurfaceViewer3D
            surface={surface}
            colourBy={colourBy}
            showKnot={showKnot}
            autoRotate={rotate}
            height={400}
            ariaLabel={`The Seifert surface of ${prettyName(id)}: ${s} discs on ${levels} levels joined by ${c} twisted bands. Drag to turn it.`}
          />
        </div>
        <div className="grid grid-cols-2 content-start gap-3 p-4 lg:grid-cols-1">
          <DemoStat value={s} label="Discs (Seifert circles)" tone="rose" />
          <DemoStat value={`${c} (${twists.pos}+, ${twists.neg}−)`} label="Bands (crossings)" />
          <DemoStat value={`${s} − ${c} = ${s - c}`} label="Euler characteristic" />
          <DemoStat value={S.genus} label="Genus: handles on the surface" tone="cyan" />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Colour</span>
          <OptionGroup
            aria-label="Colour the surface by"
            options={[
              { value: 'circles', label: 'Discs by circle' },
              { value: 'sides', label: 'The two sides' },
            ]}
            value={colourBy}
            onValueChange={act(setColourBy)}
          />
          <ToggleButton pressed={showKnot} onPressedChange={act(setShowKnot)}>
            Show the knot
          </ToggleButton>
          <ToggleButton pressed={spread} onPressedChange={act(setSpread)}>
            Spread the layers
          </ToggleButton>
          <ToggleButton pressed={rotate} onPressedChange={setRotate}>
            Turn
          </ToggleButton>
        </div>
        <KnotPicker value={id} onChange={act(setId)} max={8} />
        <DemoCallout>
          {!touched ? (
            <>
              This is the surface for <Knot name={id} />: {s} discs, one for each Seifert circle, joined by {c} bands with half twists. The cyan tube along its edge
              is the knot. Drag to turn it, or switch the colouring to see its two sides.
            </>
          ) : colourBy === 'sides' ? (
            <>
              Blue is one side of the surface and pink the other. Follow any band: it carries blue to blue and pink to pink, flipping over as it twists. A surface
              with two sides like this is <strong>orientable</strong>, and that is why the knot&rsquo;s direction (the arrows in Seifert&rsquo;s Algorithm, Step by Step) had to be chosen
              first. A M&ouml;bius band could never be coloured this way.
            </>
          ) : !showKnot ? (
            <>
              Without the tube the surface still has the knot&rsquo;s shape round its edge: the edge runs along each disc, then down one side of a band and up
              through the twist to the next disc. Discs plus bands with no holes punched in them: {s} − {c} = {s - c} is its Euler characteristic.
            </>
          ) : S.genus === 0 ? (
            <>This surface is a disc in disguise: genus 0. Only the unknot bounds a disc.</>
          ) : (
            <>
              A surface with one edge and Euler characteristic {s - c} is a sphere with {S.genus} {S.genus === 1 ? 'handle' : 'handles'} and a hole cut out:
              genus {S.genus}. {levels > 1 ? `Its discs sit on ${levels} levels because some Seifert circles lie inside others.` : 'All its discs lie side by side on one level.'}
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
