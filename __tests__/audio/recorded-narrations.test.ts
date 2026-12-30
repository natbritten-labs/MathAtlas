import { createHash } from 'crypto';
import { existsSync, readFileSync } from 'fs';
import path from 'path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RecordedNarration } from '@/lib/audio-config';
import recorded from '@/lib/recorded-narrations.json';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.doUnmock('@/lib/recorded-narrations.json');
  vi.resetModules();
});

async function loadGetAudioPath(manifest: Record<string, RecordedNarration>) {
  vi.resetModules();
  vi.doMock('@/lib/recorded-narrations.json', () => ({ default: manifest }));
  return (await import('@/lib/audio-config')).getAudioPath;
}

describe('getAudioPath', () => {
  const manifest = {
    'schemes/affine-schemes': {
      path: 'audio/recorded/schemes/affine-schemes.0123456789ab.mp3',
      scriptHash: '0123456789ab',
    },
  };

  it('uses a recorded narration when the lesson has one', async () => {
    vi.stubEnv('NEXT_PUBLIC_BLOB_URL', 'https://blob.example');
    const getAudioPath = await loadGetAudioPath(manifest);
    expect(getAudioPath('/schemes', 'affine-schemes')).toBe(
      'https://blob.example/audio/recorded/schemes/affine-schemes.0123456789ab.mp3',
    );
  });

  it('uses the voice model for other lessons', async () => {
    vi.stubEnv('NEXT_PUBLIC_BLOB_URL', 'https://blob.example');
    const getAudioPath = await loadGetAudioPath(manifest);
    expect(getAudioPath('/schemes', 'the-spectrum')).toBe('https://blob.example/audio/nat-voice-1/schemes/the-spectrum.mp3');
  });

  it('serves local paths without a Blob URL', async () => {
    vi.stubEnv('NEXT_PUBLIC_BLOB_URL', '');
    const getAudioPath = await loadGetAudioPath(manifest);
    expect(getAudioPath('schemes', 'affine-schemes')).toBe('/audio/recorded/schemes/affine-schemes.0123456789ab.mp3');
    expect(getAudioPath('home', 'intro')).toBe('/audio/nat-voice-1/home/intro.mp3');
  });
});

describe('recorded narration manifest', () => {
  const entries = Object.entries(recorded as Record<string, RecordedNarration>);
  const scriptPath = (lesson: string) => path.join(process.cwd(), 'narrations', `${lesson}.txt`);

  it('points each lesson with a narration to a versioned recording', () => {
    for (const [lesson, entry] of entries) {
      expect(existsSync(scriptPath(lesson)), lesson).toBe(true);
      expect(entry.path).toMatch(new RegExp(`^audio/recorded/${lesson}\\.[0-9a-f]{12}\\.mp3$`));
    }
  });

  it('keeps the script of each recorded lesson as it was recorded', () => {
    const changed = entries
      .filter(([lesson]) => existsSync(scriptPath(lesson)))
      .filter(([lesson, entry]) => {
        const script = readFileSync(scriptPath(lesson), 'utf-8').replaceAll('\r\n', '\n');
        return createHash('sha256').update(script).digest('hex').slice(0, 12) !== entry.scriptHash;
      })
      .map(([lesson]) => `narrations/${lesson}.txt`);
    expect(
      changed,
      'These lessons have a human recording, so their scripts must match what was said. ' +
        'Undo the edit and open a "Narration suggestion" issue instead (see CONTRIBUTING.md).',
    ).toEqual([]);
  });
});
