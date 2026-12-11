# MathAtlas

[![Tests](https://github.com/natbritten-labs/MathAtlas/actions/workflows/test.yml/badge.svg)](https://github.com/natbritten-labs/MathAtlas/actions/workflows/test.yml)

Interactive, narrated math lessons. Live at **[mathatlas.app](https://mathatlas.app)**.

Each module covers one topic. Each lesson is built around a demo you can play with, plus a short audio walkthrough and its transcript. There are no quizzes and no required order.

## Run it locally

```bash
npm install
npm run dev
```

Then open [localhost:3000](http://localhost:3000). No setup or environment variables are needed. Narration audio isn't stored in this repository, so the audio player won't play locally.

## Checks

```bash
npm run test:run    # tests
npm run typecheck   # types
npm run lint        # lint
npm run knip        # unused code and dependencies
npm run build       # production build
```

## Layout

```
app/          one folder per module, one page per lesson
components/   the demos, grouped by module
lib/          lesson lists and the math behind the demos
narrations/   one narration script per lesson
__tests__/    tests, mostly for the math in lib/
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Privacy

The site uses [Vercel Web Analytics](https://vercel.com/docs/analytics/privacy-policy), which sets no cookies. Besides page views, it records when a lesson's demo is first used, when its narration is played or finished, and when it is shared with its share button (not how or where), with only the module and lesson attached. The events are in [`lib/analytics.ts`](lib/analytics.ts).

## License

Code: [MIT](LICENSE). Narration scripts and audio: [CC BY-NC 4.0](LICENSE-CONTENT). The knot tables in `lib/knots/data/` are KnotInfo's data (C. Livingston and A. H. Moore, *KnotInfo: Table of Knot Invariants*, knotinfo.org); cite KnotInfo if you reuse them.
