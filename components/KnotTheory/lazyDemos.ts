'use client';

import dynamic from 'next/dynamic';

// The 3D demos bring in three.js, the largest part of a lesson's script.
// Loading them on demand keeps it out of the first load: each lesson wraps
// them in ClientOnly, which holds their space until the code has arrived.

export const AlexanderBlindSpots = dynamic(() => import('./AlexanderPolynomial/AlexanderBlindSpots').then((m) => m.AlexanderBlindSpots));
export const AlexanderTwoWays = dynamic(() => import('./AlexanderPolynomial/AlexanderTwoWays').then((m) => m.AlexanderTwoWays));
export const FigureEightVolume = dynamic(() => import('./HyperbolicKnots/FigureEightVolume').then((m) => m.FigureEightVolume));
export const ThreeKinds = dynamic(() => import('./HyperbolicKnots/ThreeKinds').then((m) => m.ThreeKinds));
export const VolumeAtlas = dynamic(() => import('./HyperbolicKnots/VolumeAtlas').then((m) => m.VolumeAtlas));
export const JonesLive = dynamic(() => import('./JonesPolynomial/JonesLive').then((m) => m.JonesLive));
export const SpellingAKnot = dynamic(() => import('./KnotDiagrams/SpellingAKnot').then((m) => m.SpellingAKnot));
export const TurnTheKnot = dynamic(() => import('./KnotDiagrams/TurnTheKnot').then((m) => m.TurnTheKnot));
export const KnotGallery = dynamic(() => import('./KnotsInNature/KnotGallery').then((m) => m.KnotGallery));
export const PassOrReconnect = dynamic(() => import('./KnotsInNature/PassOrReconnect').then((m) => m.PassOrReconnect));
export const RandomLoops = dynamic(() => import('./KnotsInNature/RandomLoops').then((m) => m.RandomLoops));
export const CountOrIntegrate = dynamic(() => import('./LinkingNumber/CountOrIntegrate').then((m) => m.CountOrIntegrate));
export const LinkedAnyway = dynamic(() => import('./LinkingNumber/LinkedAnyway').then((m) => m.LinkedAnyway));
export const HardUnknot = dynamic(() => import('./ReidemeisterMoves/HardUnknot').then((m) => m.HardUnknot));
export const MovesLive = dynamic(() => import('./ReidemeisterMoves/MovesLive').then((m) => m.MovesLive));
export const SeifertMatrix = dynamic(() => import('./SeifertSurfaces/SeifertMatrix').then((m) => m.SeifertMatrix));
export const SurfaceIn3D = dynamic(() => import('./SeifertSurfaces/SurfaceIn3D').then((m) => m.SurfaceIn3D));
export const ConwayPair = dynamic(() => import('./SliceKnots/ConwayPair').then((m) => m.ConwayPair));
export const RibbonFilm = dynamic(() => import('./SliceKnots/RibbonFilm').then((m) => m.RibbonFilm));
export const SliceSieve = dynamic(() => import('./SliceKnots/SliceSieve').then((m) => m.SliceSieve));
export const MirrorTest = dynamic(() => import('./TheKnotTable/MirrorTest').then((m) => m.MirrorTest));
export const TableBrowser = dynamic(() => import('./TheKnotTable/TableBrowser').then((m) => m.TableBrowser));
export const BraidBuilder = dynamic(() => import('./TorusKnotsBraids/BraidBuilder').then((m) => m.BraidBuilder));
export const KnotFamilies = dynamic(() => import('./TorusKnotsBraids/KnotFamilies').then((m) => m.KnotFamilies));
export const NotAdditive = dynamic(() => import('./Unknotting/NotAdditive').then((m) => m.NotAdditive));
export const UntieIt = dynamic(() => import('./Unknotting/UntieIt').then((m) => m.UntieIt));
export const CutAndRejoin = dynamic(() => import('./WhatIsAKnot/CutAndRejoin').then((m) => m.CutAndRejoin));
export const FallsOpen = dynamic(() => import('./WhatIsAKnot/FallsOpen').then((m) => m.FallsOpen));
export const GrabAKnot = dynamic(() => import('./WhatIsAKnot/GrabAKnot').then((m) => m.GrabAKnot));
export const DetectionStrength = dynamic(() => import('./WhereItStands/DetectionStrength').then((m) => m.DetectionStrength));
export const UnknotDetectors = dynamic(() => import('./WhereItStands/UnknotDetectors').then((m) => m.UnknotDetectors));
