import type { ModuleId } from '@/lib/modules';

/**
 * Feature flags. Everything is enabled by default; an environment variable set
 * to 'false' turns a feature off.
 */

/** A section that can be switched off: a math module, or the Economics Atlas. */
export type FlaggedSection = ModuleId | 'economics';

/**
 * The environment variable that disables a section: the id upper-cased, with
 * dashes as underscores, e.g. NEXT_PUBLIC_GALOIS_THEORY_ENABLED for
 * 'galois-theory' and NEXT_PUBLIC_ECONOMICS_ENABLED for the Economics Atlas.
 */
export function moduleFlagName(id: FlaggedSection): string {
  return `NEXT_PUBLIC_${id.toUpperCase().replace(/-/g, '_')}_ENABLED`;
}

/**
 * Whether a module (or the Economics Atlas) is switched on. Set its variable
 * (see moduleFlagName) to 'false' to disable it: every route under /<id> then
 * redirects home (via app/<id>/layout.tsx), and it drops out of the homepage,
 * sitemap, atlas graph and search.
 *
 * Server only: the variable name is computed, so Next cannot inline it into a
 * client bundle. Static pages read it at build time, as they always have.
 */
export function isModuleEnabled(id: FlaggedSection): boolean {
  return process.env[moduleFlagName(id)] !== 'false';
}

/**
 * Audio Narration Feature Flag
 *
 * Controls audiobook-style narration on lesson pages.
 * When disabled, the audio player is hidden even if MP3 files exist.
 *
 * To disable: Set environment variable NEXT_PUBLIC_AUDIO_NARRATION_ENABLED=false
 */
export function isAudioNarrationEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_AUDIO_NARRATION_ENABLED === 'false') {
    return false;
  }

  return true;
}

/**
 * Hook for client-side feature flag checking
 * Use this in client components
 */
export function useAudioNarrationFlag(): boolean {
  return isAudioNarrationEnabled();
}
