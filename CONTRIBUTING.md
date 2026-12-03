# Contributing to MathAtlas

Thanks for helping. MathAtlas is maintained by one person, Nat Britten, who reviews every pull request and narrates the lessons.

| You'd like to | How |
|---|---|
| Report a bug or a mistake in the math | Open an issue |
| Fix a bug, correct the math, or improve a demo | Open a pull request |
| Add a lesson to an existing module | Open a pull request with its narration script (an issue first is welcome) |
| Add a new module | Open an issue first, and wait for a yes before building it |
| Change a narration script | Depends on whether the lesson has been recorded: see [Narration](#narration) |
| Add or replace audio | Not something we take: see [Narration](#narration) |

## Getting set up

```bash
npm install
npm run dev
```

No environment variables are needed to run the site. [`.env.example`](.env.example) lists the optional ones.

The narration audio isn't in the repository, so the audio player won't play locally. That's expected.

Before opening a pull request, run these checks:

```bash
npm run test:run
npm run typecheck
npm run lint
npm run knip
npm run build
```

## House style

These rules keep the site feeling like one place rather than many.

- **Demo first.** Each lesson is built around something to play with. Narration and explanation support the demo, and longer theory goes in a collapsible deep-dive section.
- **No quizzes and no "playground" lessons.** Every demo is already the playground.
- **No required order.** Don't write "prerequisites" or "you should first learn". Point to related modules with a "See also:" paragraph instead.
- **Name modules by topic**, not by course: "Integral Calculus", never "Calculus II". Call them modules, not subjects.
- **Keep the math out of the components.** Put it in `lib/<module>/` with Vitest tests, so the drawing code only draws.
- **Never hand-type counts.** Lesson and demo counts come from the registry (`moduleCountsText(id)`).
- **Cite recent results.** Lessons about new discoveries name the paper and date, because claims age.
- Three.js scenes use a dark background (`0x0a0a1a` or `0x050510`).

## Narration

Every lesson has a narration script in `narrations/<module>/<lesson-slug>.txt`. It is both what the listener hears and the transcript on the page. Nat is gradually recording every lesson; until a lesson is recorded, its audio is synthesized.

**You write words. The maintainer makes the audio.** Please don't include audio files in a pull request. Generating audio needs API keys, and all recordings are in Nat's voice.

- **New lessons need a script.** Write plain text, 200 to 400 words, conversational, meant to be heard rather than read. Add pronunciations for math terms and names to the `PRONUNCIATIONS` array in `scripts/generate-audio.mjs`.
- **Scripts that haven't been recorded** can be edited in a pull request like any other file.
- **Scripts that have been recorded** are locked, so the transcript keeps matching the voice. They're the lessons listed in [`lib/recorded-narrations.json`](lib/recorded-narrations.json), and a test fails if one changes. Open a "Narration suggestion" issue instead. Suggestions are collected for the next recording session; a factual mistake gets fixed sooner.

After your pull request is merged, the maintainer synthesizes audio for the new or changed lessons, so a new lesson may be silent for a short time. Nat records it later.

## Adding a lesson

1. Add it to the `<MODULE>_PAGES` array in `lib/<module>-config.ts`. Its position there is its position in the module.
2. Create `app/<module>/<lesson>/page.tsx`, following a neighbouring lesson.
3. Put demos in `components/<Module>/`, and their math in `lib/<module>/` with tests.
4. Write the [narration script](#narration).

## Adding a math module

Please agree on the module in an issue first.


`lib/modules.ts` (`MATH_MODULES`) is the single source of truth for math modules. The homepage cards, sitemap, atlas graph nodes, search index, overview counts and feature flags are all derived from it. `__tests__/registry/registry.test.ts` fails if routes, narrations, the sitemap, the atlas graph or accent colours drift from it.

### 1. Config and math library

- Create `lib/<module>-config.ts` with the `<MODULE>_PAGES` lesson array (slug, title, shortTitle, description, demoCount) in lesson order, plus the navigation functions the page layout passes on (see `lib/statistics-config.ts` for an example).
- Put the math in `lib/<module>/`, with tests in `__tests__/`.

### 2. Register the module

- Add an entry to `MATH_MODULES` in `lib/modules.ts` (id, title, description, longDescription, accentColor, features, `pages: <MODULE>_PAGES`). The id is the route folder name, and array order is homepage order.
- Add `<Module>Icon` to `components/shared/ModuleIcons.tsx` and register it in `MODULE_ICONS`. The compiler requires one per id.
- Create `app/<module>/layout.tsx` containing `export default moduleLayout('<module>');` (from `@/lib/module-layout`). It applies the feature flag to the overview and every lesson, so pages never check flags themselves. Setting `NEXT_PUBLIC_<ID>_ENABLED=false` (id upper-cased, dashes as underscores) hides the module everywhere.
- If the overview page has a "See also:" paragraph, add matching edges to `ATLAS_EDGES` in `lib/atlas-graph.ts`. The registry test compares them.

### 3. Pages

- Create `components/<Module>/<Module>PageLayout.tsx`, which wraps `ModulePageLayout` with the module's name, route and accent colour (matching the registry).
- Create `app/<module>/page.tsx`: the overview, a server component with a `metadata` export, `ModuleOverviewLayout` and the lesson grid.
- Create `app/<module>/<lesson>/page.tsx` for each lesson, with its demos, explanation and key takeaways.

### 4. Demo components

- Put demos in `components/<Module>/`.
- For Three.js, build the renderer, scene, camera and controls once in a mount-only effect, push slider values in through refs, handle resize, and clean up on unmount with `disposeObject3D` from `components/shared/disposeThree.ts`. Rebuilding the scene on every slider change leaks GPU memory and drops frames.
- Accent colours: blue, purple, teal, rose, orange, indigo, amber, cyan, emerald, violet, fuchsia.

The homepage, sitemap, atlas and search pick the module up from the registry automatically.

### 5. Narration

Write a script for every lesson, as described in [Narration](#narration). The registry test fails if one is missing.

### 6. Verify

- `npm run typecheck` and `npx vitest run __tests__/registry`
- `npm run build`, and check that every lesson route appears in the output

## The Economics Atlas (experimental)

`/economics` is a second atlas with the same module, lesson and demo structure. It is experimental and unlisted: reachable by URL, but not linked from the homepage, kept out of the sitemap and search, and marked `noindex`. Expect it to change more than the math modules.

An economics module differs from a math module in a few places:

- The lesson plan goes in `lib/economics/<module>/config.ts`, registered in `ECONOMICS_MODULES` in `lib/economics/atlas.ts`. Its functions live beside it in `lib/economics/<module>/`.
- The icon goes in `components/Economics/EconomicsIcons.tsx` (`ECONOMICS_ICONS`).
- There is no per-module layout or feature flag. Lessons use `<EconomicsPageLayout moduleId slug>` and overviews use `<EconomicsModuleOverview moduleId>`.
- Routes are `app/economics/<module>/<lesson>/page.tsx`, with demos in `components/Economics/<Module>/`.
- Charts use the shared `ECON` palette in `components/Economics/shared/palette.ts`.
- Narrations go in `narrations/economics-<module>/<slug>.txt`.

## Pull requests

- Fork the repository and branch off `main` with a short kebab-case name.
- Write commit messages in the imperative mood ("Add the Ramsey lesson"), grouped into logical commits.
- In the description, give a short summary and a test plan: what you ran and which pages you checked. Include a screenshot or clip for visual changes, because preview deployments aren't public.
- CI runs the tests, build, lint and knip once a maintainer approves the run.

## License

By contributing, you confirm that the work is yours to contribute, and you agree that:

- **Code** is released under the [MIT License](LICENSE).
- **Narration scripts** are released to the public under [CC BY-NC 4.0](LICENSE-CONTENT). You also grant Nat Britten a perpetual, worldwide, non-exclusive, royalty-free and irrevocable license to use, edit, record, synthesize, distribute and relicense them, including commercially. This keeps the narration usable as one work, for example in an app or a book.

You keep the copyright to what you contribute.
