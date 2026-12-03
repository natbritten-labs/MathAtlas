// Publish a narration recorded in Reading Room, replacing ElevenLabs audio for one lesson.
//
//   npm run publish-recording -- <module>/<slug> [--file narration.mp3] [--dry-run]
//
// Without --file, uses the newest Reading Room export for the lesson
// (READING_ROOM_DATA, default ../reading-room/.data). Uploads to a content-addressed
// Blob path and records it in lib/recorded-narrations.json; commit that file to publish.
import { createHash } from 'crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { head, put } from '@vercel/blob';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = join(ROOT, 'lib', 'recorded-narrations.json');
if (existsSync(join(ROOT, '.env.local'))) process.loadEnvFile(join(ROOT, '.env.local'));

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const fileArg = args.includes('--file') ? args[args.indexOf('--file') + 1] : null;
const lesson = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--file');

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(lesson || '')) {
  fail('Usage: npm run publish-recording -- <module>/<slug> [--file narration.mp3] [--dry-run]');
}
const [mod, slug] = lesson.split('/');
const narrationFile = join(ROOT, 'narrations', mod, `${slug}.txt`);
if (!existsSync(narrationFile)) fail(`No narration at narrations/${lesson}.txt`);

function latestReadingRoomExport() {
  const dataDir = resolve(process.env.READING_ROOM_DATA || join(ROOT, '..', 'reading-room', '.data'));
  const dir = join(dataDir, 'exports', `atlas--${mod}--${slug}`);
  if (!existsSync(dir)) fail(`No Reading Room export for ${lesson} in ${dataDir}. Assemble a preview first, or pass --file.`);
  const exports = readdirSync(dir)
    .filter((id) => existsSync(join(dir, id, 'manifest.json')) && existsSync(join(dir, id, 'narration.mp3')))
    .map((id) => ({ dir: join(dir, id), ...JSON.parse(readFileSync(join(dir, id, 'manifest.json'), 'utf-8')) }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (!exports.length) fail(`No finished Reading Room export in ${dir}.`);
  const latest = exports[0];
  // Reading Room hashes the narration text it recorded from. A mismatch means the
  // script changed since recording; the audio may no longer match the page.
  const current = createHash('sha256').update(readFileSync(narrationFile, 'utf-8')).digest('hex');
  if (latest.sourceHash !== current) {
    console.warn(`Warning: narrations/${lesson}.txt changed since this recording. Reconcile the text with the wording review.`);
  }
  console.log(`Using Reading Room export from ${latest.createdAt}`);
  return join(latest.dir, 'narration.mp3');
}

const mp3Path = fileArg ? resolve(fileArg) : latestReadingRoomExport();
if (!existsSync(mp3Path)) fail(`File not found: ${mp3Path}`);
const audio = readFileSync(mp3Path);
const isMp3 = audio.subarray(0, 3).toString('latin1') === 'ID3' || (audio[0] === 0xff && (audio[1] & 0xe0) === 0xe0);
if (!isMp3) fail(`${mp3Path} is not an MP3.`);

// The transcript is the narration script, so a published recording locks its wording:
// __tests__/audio/recorded-narrations.test.ts fails if the script changes without a new recording.
const script = readFileSync(narrationFile, 'utf-8').replaceAll('\r\n', '\n');
const scriptHash = createHash('sha256').update(script).digest('hex').slice(0, 12);
const digest = createHash('sha256').update(audio).digest('hex').slice(0, 12);
const blobPath = `audio/recorded/${mod}/${slug}.${digest}.mp3`;
const manifest = JSON.parse(readFileSync(MANIFEST, 'utf-8'));
if (manifest[lesson]?.path === blobPath && manifest[lesson].scriptHash === scriptHash) {
  console.log(`${lesson} already points to ${blobPath}. Nothing to do.`);
  process.exit(0);
}

console.log(`${dryRun ? '[dry run] Would publish' : 'Publishing'} ${(audio.length / 1024).toFixed(0)} KB → ${blobPath}`);
if (dryRun) process.exit(0);

const token = process.env.BLOB_READ_WRITE_TOKEN;
if (!token) fail('BLOB_READ_WRITE_TOKEN not set. Add it to .env.local.');
const exists = await head(blobPath, { token }).then(() => true, () => false);
if (!exists) {
  const blob = await put(blobPath, audio, {
    access: 'public',
    addRandomSuffix: false,
    contentType: 'audio/mpeg',
    token,
  });
  console.log(`Uploaded ${blob.url}`);
}

manifest[lesson] = { path: blobPath, scriptHash };
const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(MANIFEST, `${JSON.stringify(sorted, null, 2)}\n`);
console.log(`Updated lib/recorded-narrations.json. Commit it and deploy to switch ${lesson} to your recording.`);
