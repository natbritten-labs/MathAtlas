'use client';

import dynamic from 'next/dynamic';

/** Demos that need the 3D library, which is fetched only when the demo is near. */
export const ProductCube = dynamic(() => import('./Products/ProductCube').then((m) => m.ProductCube), { ssr: false });
