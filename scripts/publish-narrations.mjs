// Upload lesson audio made with the MathAtlas voice model (the separate mathatlas-voice project).
//
//   npm run publish-narrations -- [<module>[/<slug>] ...] [--from folder] [--dry-run]
//
// Reads <module>/<slug>.mp3 from --from (default ../mathatlas-voice/out/audio) and uploads the
// files Blob doesn't already have to NARRATION_FOLDER (lib/audio-config.ts).
import { createHash } from 'crypto';
import { existsSync, readFileSync, readdirSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { list, put } from '@vercel/blob';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
if (existsSync(join(ROOT, '.env.local'))) process.loadEnvFile(join(ROOT, '.env.local'));
const FOLDER = readFileSync(join(ROOT, 'lib', 'audio-config.ts'), 'utf-8').match(/NARRATION_FOLDER = '([^']+)'/)[1];
const PARALLEL = 16;

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const fromAt = args.indexOf('--from');
const from = resolve(fromAt >= 0 ? args[fromAt + 1] : join(ROOT, '..', 'mathatlas-voice', 'out', 'audio'));
const only = args.filter((a, i) => !a.startsWith('--') && (fromAt < 0 || i !== fromAt + 1));
const token = process.env.BLOB_READ_WRITE_TOKEN;
if (!token) fail('BLOB_READ_WRITE_TOKEN not set. Add it to .env.local.');

const narrations = join(ROOT, 'narrations');
const lessons = readdirSync(narrations, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .flatMap((d) => readdirSync(join(narrations, d.name)).map((f) => `${d.name}/${f.replace(/\.txt$/, '')}`))
  .filter((lesson) => !only.length || only.includes(lesson) || only.includes(lesson.split('/')[0]));
if (!lessons.length) fail(`No narration scripts match ${only.join(', ')}.`);
const silent = lessons.filter((lesson) => !existsSync(join(from, `${lesson}.mp3`)));
if (silent.length) fail(`No audio in ${from} for:\n  ${silent.join('\n  ')}`);

const uploaded = new Map();
let cursor;
do {
  const page = await list({ prefix: `${FOLDER}/`, limit: 1000, cursor, token });
  for (const blob of page.blobs) uploaded.set(blob.pathname, blob.etag?.replaceAll('"', ''));
  cursor = page.cursor;
} while (cursor);

const queue = [];
for (const lesson of lessons) {
  const audio = readFileSync(join(from, `${lesson}.mp3`));
  if (uploaded.get(`${FOLDER}/${lesson}.mp3`) !== createHash('md5').update(audio).digest('hex')) queue.push(lesson);
}
console.log(`${lessons.length} lessons, ${lessons.length - queue.length} already up to date, ${queue.length} to upload to ${FOLDER}/`);
if (dryRun) process.exit(0);

let done = 0;
const failed = [];
const total = queue.length;
async function worker() {
  for (let lesson = queue.shift(); lesson; lesson = queue.shift()) {
    try {
      await put(`${FOLDER}/${lesson}.mp3`, readFileSync(join(from, `${lesson}.mp3`)), {
        access: 'public',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'audio/mpeg',
        // The URL is reused when a lesson is narrated again, so don't let browsers keep it for long.
        cacheControlMaxAge: 60 * 60,
        token,
      });
      if (++done % 100 === 0) console.log(`  ${done}/${total}`);
    } catch (error) {
      failed.push(`${lesson}: ${error.message}`);
    }
  }
}
await Promise.all(Array.from({ length: PARALLEL }, worker));
console.log(`Uploaded ${done}.`);
if (failed.length) fail(`${failed.length} failed; run this again to retry:\n  ${failed.join('\n  ')}`);
