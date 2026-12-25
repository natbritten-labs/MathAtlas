'use client';

import dynamic from 'next/dynamic';

/** Demos that come with a large file of data, which is fetched only when the demo is near. */
export const DijkstraShortestPath = dynamic(() => import('./Paths/DijkstraShortestPath').then((m) => m.DijkstraShortestPath), { ssr: false });
export const CloseTheAirports = dynamic(() => import('./RealNetworks/CloseTheAirports').then((m) => m.CloseTheAirports), { ssr: false });
export const GroupsInABrain = dynamic(() => import('./RealNetworks/GroupsInABrain').then((m) => m.GroupsInABrain), { ssr: false });
export const BusyBridges = dynamic(() => import('./RealNetworks/BusyBridges').then((m) => m.BusyBridges), { ssr: false });
