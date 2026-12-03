/**
 * Audio narration path helpers
 */
import recordedNarrations from './recorded-narrations.json';

export interface RecordedNarration {
  /** Content-addressed Blob path, so a new recording never reuses a cached URL. */
  path: string;
  /** Hash of the narration script when the recording was published. */
  scriptHash: string;
}

// Lessons narrated in Nat's own voice, keyed by "<module>/<slug>".
// Written by scripts/publish-recording.mjs; everything else uses ElevenLabs audio.
const RECORDED: Record<string, RecordedNarration> = recordedNarrations;

/**
 * The narration and audio folder for a module route. Nested routes flatten, so
 * '/economics/supply-and-demand' narrates from narrations/economics-supply-and-demand/
 * and every narration folder stays one level deep.
 */
export function narrationModule(moduleRoute: string): string {
  return moduleRoute.replace(/^\//, '').replaceAll('/', '-');
}

/**
 * Returns the public audio path for a given module and page slug.
 * Example: getAudioPath('complex-analysis', 'basics') → '/audio/complex-analysis/basics.mp3'
 */
export function getAudioPath(moduleRoute: string, slug: string): string {
  const moduleName = narrationModule(moduleRoute);
  const file = RECORDED[`${moduleName}/${slug}`]?.path ?? `audio/${moduleName}/${slug}.mp3`;
  const blobUrl = process.env.NEXT_PUBLIC_BLOB_URL;
  if (blobUrl) {
    return `${blobUrl}/${file}`;
  }
  return `/${file}`;
}
