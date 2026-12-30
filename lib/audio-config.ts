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

/**
 * Blob folder holding every lesson read by the model of Nat's voice (scripts/publish-narrations.mjs).
 * The earlier ElevenLabs audio is still in 'audio', so setting this back to 'audio' restores it.
 */
const NARRATION_FOLDER = 'audio/nat-voice-1';

// Lessons Nat recorded in person, keyed by "<module>/<slug>". These win over the voice model.
// Written by scripts/publish-recording.mjs.
const RECORDED: Record<string, RecordedNarration> = recordedNarrations;

/**
 * The narration and audio folder for a module route: '/statistics' narrates
 * from narrations/statistics/. A nested route would flatten ('/a/b' to a-b), so
 * every narration folder stays one level deep.
 */
export function narrationModule(moduleRoute: string): string {
  return moduleRoute.replace(/^\//, '').replaceAll('/', '-');
}

/**
 * Returns the public audio path for a given module and page slug.
 * Example: getAudioPath('complex-analysis', 'basics') → '/audio/nat-voice-1/complex-analysis/basics.mp3'
 */
export function getAudioPath(moduleRoute: string, slug: string): string {
  const moduleName = narrationModule(moduleRoute);
  const file = RECORDED[`${moduleName}/${slug}`]?.path ?? `${NARRATION_FOLDER}/${moduleName}/${slug}.mp3`;
  const blobUrl = process.env.NEXT_PUBLIC_BLOB_URL;
  if (blobUrl) {
    return `${blobUrl}/${file}`;
  }
  return `/${file}`;
}
