'use client';

import dynamic from 'next/dynamic';

// The 3D demos bring in three.js, the largest part of a lesson's script.
// Loading them on demand keeps it out of the first load: each lesson wraps
// them in ClientOnly, which holds their space until the code has arrived.

export const BushVolume = dynamic(() => import('./Hairbrush/BushVolume').then((m) => m.BushVolume));
export const HairbrushDemo = dynamic(() => import('./Hairbrush/HairbrushDemo').then((m) => m.HairbrushDemo));
export const PlaninessGrains = dynamic(() => import('./ThreeDimensions/PlaninessGrains').then((m) => m.PlaninessGrains));
export const StickyScales = dynamic(() => import('./ThreeDimensions/StickyScales').then((m) => m.StickyScales));
export const WolffAxioms = dynamic(() => import('./ThreeDimensions/WolffAxioms').then((m) => m.WolffAxioms));
