import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * False during server rendering and hydration, true afterwards. Chaotic
 * iterations amplify the last-bit differences between Node's and the
 * browser's Math.exp, so numbers computed from them (Lyapunov exponents,
 * when twin paths part) must only be shown once the page runs in the browser.
 */
export function useMounted(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
