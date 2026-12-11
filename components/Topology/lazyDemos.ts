'use client';

import dynamic from 'next/dynamic';

// The 3D demos bring in three.js, the largest part of a lesson's script.
// Loading them on demand keeps it out of the first load: each lesson wraps
// them in ClientOnly, which holds their space until the code has arrived.

export const EulerBuilder = dynamic(() => import('./Basics/EulerBuilder').then((m) => m.EulerBuilder));
export const MugToDoughnut = dynamic(() => import('./Basics/MugToDoughnut').then((m) => m.MugToDoughnut));
export const HairyBall = dynamic(() => import('./FixedPoints/HairyBall').then((m) => m.HairyBall));
export const GlueInSpace = dynamic(() => import('./GluingAndQuotients/GlueInSpace').then((m) => m.GlueInSpace));
export const HornedSphere = dynamic(() => import('./JordanCurve/HornedSphere').then((m) => m.HornedSphere));
export const RobotArmTorus = dynamic(() => import('./Manifolds/RobotArmTorus').then((m) => m.RobotArmTorus));
