'use client';

/**
 * The state behind the tiling instrument.
 *
 * Every lesson in this module shows the same canvas and turns on one more of its
 * capabilities. For that to feel like one instrument rather than ten demos, the
 * reader's settings have to survive the walk from one lesson to the next, so
 * they live in `localStorage` under a single key and every lesson reads the same
 * one by default.
 *
 * Two hazards come with that, and both are handled here rather than at the call
 * site. `localStorage` does not exist while the page is rendered on the server,
 * so the first render always uses the defaults and the stored state is applied
 * in an effect — otherwise React's hydration would find two different trees.
 * And stored state is user-editable and outlives code changes, so everything
 * read back is checked field by field against what the current build allows;
 * anything unrecognised falls back to the default rather than reaching the
 * canvas.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { METATILES, type Metatile } from '@/lib/aperiodic/metatiles';

/** How the tiles are coloured. */
export type ColourMode = 'type' | 'orientation' | 'reflection' | 'hierarchy' | 'flat';

const COLOUR_MODES: readonly ColourMode[] = [
  'type',
  'orientation',
  'reflection',
  'hierarchy',
  'flat',
];

export type OverlayName = 'supertiles' | 'matchingRules' | 'corners';

const OVERLAY_NAMES: readonly OverlayName[] = ['supertiles', 'matchingRules', 'corners'];

type Overlays = Record<OverlayName, boolean>;

/** Where the camera is: the world point at the centre, and pixels per world unit. */
export interface ViewTransform {
  x: number;
  y: number;
  scale: number;
}

export interface TilingState {
  seed: Metatile;
  generations: number;
  colourMode: ColourMode;
  /** Which level the hierarchy colouring and the supertile overlay refer to. */
  hierarchyLevel: number;
  overlays: Overlays;
  /** Null until the canvas has measured itself and fitted the patch. */
  view: ViewTransform | null;
}

/**
 * What a lesson lets the reader touch.
 *
 * Lesson 1 has not met the substitution yet, so it passes `generations: false`
 * and the control is not rendered — but the state still holds a generation,
 * because the canvas has to draw something.
 */
export interface TilingCapabilities {
  pan?: boolean;
  zoom?: boolean;
  seed?: boolean;
  generations?: boolean;
  hierarchyLevel?: boolean;
  /** Modes the reader may switch between; false hides the control entirely. */
  colouring?: readonly ColourMode[] | false;
  /** Overlays the reader may toggle; false hides the control entirely. */
  overlays?: readonly OverlayName[] | false;
  /** Clicking a tile reports its place in the hierarchy. */
  inspect?: boolean;
}

const DEFAULT_CAPABILITIES: Required<TilingCapabilities> = {
  pan: true,
  zoom: true,
  seed: true,
  generations: true,
  hierarchyLevel: true,
  colouring: COLOUR_MODES,
  overlays: OVERLAY_NAMES,
  inspect: true,
};

/**
 * The largest generation the instrument will build.
 *
 * Measured on this machine, building from an H seed: 2.0 ms at generation 4
 * (5,104 tiles), 7.2 ms at generation 5 (35,317), 51 ms at generation 6
 * (242,962) and 685 ms at generation 7 (1,667,659). Generation 7 also holds
 * about 25 MB — 14 bytes a tile across the type, rotation, position and parent
 * arrays. Six is the last one that builds without a visible pause, so it is the
 * cap, and the lessons say so rather than offering a control that stalls.
 */
export const MAX_GENERATIONS = 6;

export const DEFAULT_STATE: TilingState = {
  seed: 'H',
  generations: 3,
  colourMode: 'type',
  hierarchyLevel: 1,
  overlays: { supertiles: false, matchingRules: false, corners: false },
  view: null,
};

export const STORAGE_KEY = 'mathatlas.aperiodic.instrument.v1';

/* ------------------------------------------------------------------ */
/* Reading back what was stored                                        */
/* ------------------------------------------------------------------ */

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Turn whatever was in storage into a state, keeping only the fields that make
 * sense and defaulting the rest. Never throws.
 */
export function sanitiseState(raw: unknown, maxGenerations = MAX_GENERATIONS): TilingState {
  const base: TilingState = {
    ...DEFAULT_STATE,
    overlays: { ...DEFAULT_STATE.overlays },
    generations: Math.min(DEFAULT_STATE.generations, maxGenerations),
  };
  if (typeof raw !== 'object' || raw === null) return base;
  const value = raw as Record<string, unknown>;

  if (typeof value.seed === 'string' && (METATILES as readonly string[]).includes(value.seed)) {
    base.seed = value.seed as Metatile;
  }
  if (isFiniteNumber(value.generations)) {
    base.generations = Math.max(0, Math.min(maxGenerations, Math.round(value.generations)));
  }
  if (
    typeof value.colourMode === 'string' &&
    (COLOUR_MODES as readonly string[]).includes(value.colourMode)
  ) {
    base.colourMode = value.colourMode as ColourMode;
  }
  if (isFiniteNumber(value.hierarchyLevel)) {
    base.hierarchyLevel = Math.max(0, Math.min(base.generations, Math.round(value.hierarchyLevel)));
  }
  if (typeof value.overlays === 'object' && value.overlays !== null) {
    const overlays = value.overlays as Record<string, unknown>;
    for (const name of OVERLAY_NAMES) {
      if (typeof overlays[name] === 'boolean') base.overlays[name] = overlays[name];
    }
  }
  if (typeof value.view === 'object' && value.view !== null) {
    const view = value.view as Record<string, unknown>;
    if (isFiniteNumber(view.x) && isFiniteNumber(view.y) && isFiniteNumber(view.scale)) {
      // A scale of zero or less would divide by zero on the first screen-to-world
      // conversion, and a huge one would overflow the path builder.
      if (view.scale > 1e-6 && view.scale < 1e6) {
        base.view = { x: view.x, y: view.y, scale: view.scale };
      }
    }
  }
  return base;
}

/** Restrict a state to what the current lesson allows. */
export function applyCapabilities(
  state: TilingState,
  capabilities: TilingCapabilities,
  fallback: TilingState,
): TilingState {
  const next = { ...state, overlays: { ...state.overlays } };
  if (capabilities.seed === false) next.seed = fallback.seed;
  if (capabilities.generations === false) next.generations = fallback.generations;
  if (capabilities.hierarchyLevel === false) next.hierarchyLevel = fallback.hierarchyLevel;
  if (capabilities.colouring === false) next.colourMode = fallback.colourMode;
  else if (capabilities.colouring && !capabilities.colouring.includes(next.colourMode)) {
    next.colourMode = capabilities.colouring[0] ?? fallback.colourMode;
  }
  const allowed = capabilities.overlays === false ? [] : (capabilities.overlays ?? OVERLAY_NAMES);
  for (const name of OVERLAY_NAMES) {
    if (!allowed.includes(name)) next.overlays[name] = fallback.overlays[name];
  }
  next.hierarchyLevel = Math.max(0, Math.min(next.generations, next.hierarchyLevel));
  return next;
}

/* ------------------------------------------------------------------ */
/* The hook                                                            */
/* ------------------------------------------------------------------ */

interface UseTilingStateOptions {
  defaults?: Partial<TilingState>;
  capabilities?: TilingCapabilities;
  maxGenerations?: number;
  /** Share one key across lessons — that sharing is the point. */
  storageKey?: string;
  /** Set false for a canvas that should not remember anything. */
  persist?: boolean;
}

interface TilingStateHandle {
  state: TilingState;
  /** False until the stored state has been read, so the canvas can wait. */
  hydrated: boolean;
  set: <K extends keyof TilingState>(key: K, value: TilingState[K]) => void;
  setView: (view: ViewTransform) => void;
  toggleOverlay: (name: OverlayName) => void;
  reset: () => void;
  capabilities: Required<TilingCapabilities>;
  maxGenerations: number;
}

export function useTilingState(options: UseTilingStateOptions = {}): TilingStateHandle {
  const maxGenerations = Math.max(0, Math.min(options.maxGenerations ?? MAX_GENERATIONS, MAX_GENERATIONS));
  const persist = options.persist ?? true;
  const storageKey = options.storageKey ?? STORAGE_KEY;

  // `capabilities` and `defaults` are written inline at the call site, so a new
  // object arrives on every render. Keying the memos on the *contents* instead
  // of the reference is what stops the hydrating effect below from re-running
  // forever — which it did, until it exhausted the heap.
  const capabilitiesKey = JSON.stringify(options.capabilities ?? {});
  const defaultsKey = JSON.stringify(options.defaults ?? {});

  const capabilities = useMemo<Required<TilingCapabilities>>(
    () => ({ ...DEFAULT_CAPABILITIES, ...(JSON.parse(capabilitiesKey) as TilingCapabilities) }),
    [capabilitiesKey],
  );

  const fallback = useMemo<TilingState>(() => {
    const supplied = JSON.parse(defaultsKey) as Partial<TilingState>;
    const merged: TilingState = {
      ...DEFAULT_STATE,
      ...supplied,
      overlays: { ...DEFAULT_STATE.overlays, ...supplied.overlays },
    };
    merged.generations = Math.max(0, Math.min(maxGenerations, merged.generations));
    merged.hierarchyLevel = Math.max(0, Math.min(merged.generations, merged.hierarchyLevel));
    return merged;
  }, [defaultsKey, maxGenerations]);

  // The first render must not touch localStorage, or the server and the client
  // would disagree about the markup.
  const [state, setState] = useState<TilingState>(fallback);
  const [hydrated, setHydrated] = useState(false);
  const capabilitiesRef = useRef(capabilities);
  capabilitiesRef.current = capabilities;

  useEffect(() => {
    if (!persist) {
      setHydrated(true);
      return;
    }
    let stored: TilingState | null = null;
    try {
      const text = window.localStorage.getItem(storageKey);
      if (text) stored = sanitiseState(JSON.parse(text), maxGenerations);
    } catch {
      stored = null;
    }
    if (stored) {
      setState(applyCapabilities(stored, capabilitiesRef.current, fallback));
    }
    setHydrated(true);
  }, [persist, storageKey, maxGenerations, fallback]);

  useEffect(() => {
    if (!persist || !hydrated) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // Storage can be full or disabled. The instrument still works; it just
      // forgets, which is better than throwing inside a render effect.
    }
  }, [persist, hydrated, storageKey, state]);

  const set = useCallback(
    <K extends keyof TilingState>(key: K, value: TilingState[K]) => {
      setState((previous) => {
        const next = { ...previous, [key]: value };
        if (key === 'generations') {
          next.generations = Math.max(0, Math.min(maxGenerations, next.generations));
          next.hierarchyLevel = Math.min(next.hierarchyLevel, next.generations);
        }
        if (key === 'hierarchyLevel') {
          next.hierarchyLevel = Math.max(0, Math.min(next.generations, next.hierarchyLevel));
        }
        return next;
      });
    },
    [maxGenerations],
  );

  const setView = useCallback((view: ViewTransform) => {
    setState((previous) => ({ ...previous, view }));
  }, []);

  const toggleOverlay = useCallback((name: OverlayName) => {
    setState((previous) => ({
      ...previous,
      overlays: { ...previous.overlays, [name]: !previous.overlays[name] },
    }));
  }, []);

  const reset = useCallback(() => {
    setState({ ...fallback, overlays: { ...fallback.overlays }, view: null });
  }, [fallback]);

  return { state, hydrated, set, setView, toggleOverlay, reset, capabilities, maxGenerations };
}
