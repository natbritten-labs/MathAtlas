# MathAtlas — guide for coding agents

MathAtlas is an interactive math site built with Next.js 15, TypeScript, React 19, Three.js, D3 and Tailwind CSS v4. Each module covers one topic with interactive demos and narrated lessons.

**Read [CONTRIBUTING.md](CONTRIBUTING.md) first.** It has the house style, the step-by-step guide to adding a module, and the pull request conventions. This file only adds what an agent needs on top of that.

## Commands

- `npm run dev`: dev server (Turbopack)
- `npm run build`: production build
- `npm run test:run`: Vitest once (`npm test` watches)
- `npm run typecheck`: generate the search index, then type-check
- `npm run lint` and `npm run knip`: both run in CI
- `npm run knip:production`: exports unused outside tests and tooling. Findings need manual review, and a nonzero exit is expected until reviewed
- `npm run generate-icons`: regenerate the app icons from `public/icon.svg`

Don't run `npm run build` while a dev server is running in the same checkout: both write to `.next/`.

## Deploys

Merging to `main` deploys through `.github/workflows/deploy.yml`: GitHub Actions builds the site and uploads the output to Vercel. Merges that land during a deploy ship together in the next one. Vercel's own Git builds are off in `vercel.json` because they are billed per CPU minute, so don't turn them back on or run `vercel deploy` without `--prebuilt`.

## Narration audio (maintainers)

Lesson audio is read by a model of Nat's voice, or is a human recording listed in `lib/recorded-narrations.json`. `getAudioPath` prefers the recording. Audio is stored in Vercel Blob: recordings at content-addressed paths, synthesized audio at a fixed path per lesson under `NARRATION_FOLDER` (`lib/audio-config.ts`).

**Synthesized audio** is made on Nat's machine by the separate `mathatlas-voice` project. After a new or changed script is merged, narrate it there, then upload it:

```
npm run publish-narrations -- <module>/<slug>
```

A lesson has no audio until this is done. The script uploads only files that differ from Blob, and `--dry-run` counts them first. Listeners who played the old audio may hear it from their browser cache for up to an hour.

The earlier ElevenLabs audio is still in Blob under `audio/<module>/`. `generate-audio` and its GitHub workflow write there, which the site no longer reads, so don't run them for new lessons.

**Recordings** are made in Reading Room, a separate recording app that reads `narrations/` directly. `npm run publish-recording -- <module>/<slug>` takes the newest export (or `--file <mp3>`), uploads it to Blob and adds it to the manifest; `--dry-run` checks first. Commit the manifest change in a PR. If the spoken wording diverged from the `.txt`, reconcile the script using the export's `review.md`. The script warns when the text changed since recording. Reconcile before publishing: the manifest stores a hash of the script, and a test fails if a recorded lesson's script changes afterwards.

To change a recorded lesson's wording, edit the script, record it again and publish, all in one PR. If it says something wrong and can't be re-recorded soon, remove its manifest entry, fix the script, merge, then narrate it with the voice model.

Open `narration` issues are the re-recording queue.

`publish-narrations` and `publish-recording` need `BLOB_READ_WRITE_TOKEN`, which only maintainers have.

## Conventions

- Knip keeps `eslint-config-next` as a documented exception, because ESLint uses it through FlatCompat.
- `KITE_AREA` is an intentional alias for `SQRT3` with a separate mathematical meaning.
- `knip:production` findings are review candidates, not a deletion list. Declarations can be used inside their own modules, and development scripts are intentional.
- Commits: imperative mood, no co-author lines, logical groupings.
- Feature flags are applied once per module by `app/<module>/layout.tsx`; pages never check them.
