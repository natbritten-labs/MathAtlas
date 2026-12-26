# MathAtlas

[![Tests](https://github.com/natbritten-labs/MathAtlas/actions/workflows/test.yml/badge.svg)](https://github.com/natbritten-labs/MathAtlas/actions/workflows/test.yml)

Interactive, narrated math lessons, each built around a demo you can play with.

**Try it at [mathatlas.app](https://mathatlas.app)**

[![A torus knot demo from the Knot Theory module: a 3D knot wound on a torus beside its crossing number, genus and braid word, with sliders for p and q](docs/images/knot-theory-torus-knots.webp)](https://mathatlas.app/knot-theory/torus-knots-and-braids)

<p>
  <a href="https://mathatlas.app"><img src="docs/images/homepage.webp" width="49%" alt="The MathAtlas homepage: a search box above a grid of module cards"></a>
  <a href="https://mathatlas.app/atlas"><img src="docs/images/atlas.webp" width="49%" alt="The atlas page: a force-directed graph of every module and the connections between them"></a>
</p>

## What's inside

- **90+ modules**, each on one topic: group theory, fractals, knot theory, the Riemann hypothesis, quantum field theory, statistics, game theory, macroeconomics and many more. Most are mathematics; the physics, computer science and economics modules have atlases of their own, a spin of the globe away.
- **850+ lessons**, every one with an audio narration and its transcript.
- **2,700+ interactive demos**, in 3D (Three.js), on canvas and in SVG (D3). The math is computed live, not pre-rendered.
- **An atlas** of how the modules connect, and **search** across the lessons.

There are no quizzes, no accounts and no required order. Open any lesson and start playing.

The module registry, [`lib/modules.ts`](lib/modules.ts), has the exact list.

## Stack

[Next.js 15](https://nextjs.org) (App Router), React 19, TypeScript, [Three.js](https://threejs.org), [D3](https://d3js.org), Tailwind CSS v4 and [Vitest](https://vitest.dev). The site is hosted on Vercel, and the narration audio is served from Vercel Blob.

## Run it locally

You need Node.js 20 or later.

```bash
git clone https://github.com/natbritten-labs/MathAtlas.git
cd MathAtlas
npm install
npm run dev
```

Then open [localhost:3000](http://localhost:3000). No setup or environment variables are needed; [`.env.example`](.env.example) lists the optional ones. Narration audio isn't stored in this repository, so the audio player won't play locally.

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
lib/          the module registry, lesson lists and the math behind the demos
narrations/   one narration script per lesson
__tests__/    tests, mostly for the math in lib/
```

## Contributing

Bug reports, corrections to the math and improvements to demos are all welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for the house style and how lessons and modules are added.

## Privacy

The site uses [Vercel Web Analytics](https://vercel.com/docs/analytics/privacy-policy), which sets no cookies. Besides page views, it records when a lesson's demo is first used, when its narration is played or finished, and when it is shared with its share button (not how or where), with only the module and lesson attached. The events are in [`lib/analytics.ts`](lib/analytics.ts).

## License

Code: [MIT](LICENSE). Narration scripts and audio: [CC BY-NC 4.0](LICENSE-CONTENT). The knot tables in `lib/knots/data/` are KnotInfo's data (C. Livingston and A. H. Moore, *KnotInfo: Table of Knot Invariants*, knotinfo.org); cite KnotInfo if you reuse them. The record table in `lib/goldbach/records.ts` comes from the [OEIS](https://oeis.org) (sequences A025018 and A025019), licensed under CC BY-SA 4.0. The numbers of groups in `lib/group-theory/group-counts.ts` come from OEIS sequence A000001, under the same licence.

The networks in `lib/graph-theory/data/` are derived from other people's data and keep the terms of their sources, not the MIT license. Each file says how it was made:

- `airports.ts`: [OpenFlights](https://openflights.org/data), under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- `venice.ts`: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- `worm.ts`: H. Yim, D. T. Choe, J. A. Bae et al., [Nature Communications 15, 1546 (2024)](https://doi.org/10.1038/s41467-024-45943-3), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- `baseball.ts`: The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at "[www.retrosheet.org](https://www.retrosheet.org)".

Some Relativity data and one picture keep the terms of their sources too:

- `lib/relativity/data/gw250114.ts`: LIGO Scientific, Virgo and KAGRA Collaborations, [Gravitational Wave Open Science Center](https://gwosc.org), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- `lib/relativity/data/union3.ts`: [Union3](https://github.com/rubind/union3_release) (D. Rubin et al.), under its own MIT license.
- `lib/relativity/data/dimuons.ts`: CMS collaboration, [CERN Open Data record 545](https://opendata.cern.ch/record/545), CC0.
- `public/lensing/hubble-ultra-deep-field.jpg`: NASA, ESA, and S. Beckwith (STScI) and the HUDF Team, ESA/Hubble, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Some Cosmology data keep the terms of their sources as well. Each file names the paper and the archive:

- `lib/cosmology/data/sparc.ts`: [SPARC](https://doi.org/10.5281/zenodo.16284118) (F. Lelli, S. S. McGaugh and J. M. Schombert), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- `lib/cosmology/data/boss.ts`: [Sloan Digital Sky Survey](https://www.sdss.org), A. J. Ross et al. (2017), public domain.
- `lib/cosmology/data/firas.ts`: COBE/FIRAS, D. J. Fixsen et al. (1996), from NASA's [LAMBDA archive](https://lambda.gsfc.nasa.gov), a work of the US government.
- `lib/cosmology/data/planck.ts` and `lib/cosmology/data/near-stars.ts`: values measured by ESA's Planck and Hipparcos missions, quoted with citation; the sources state no license.

So do the measurements in Chaos:

- `lib/chaos/data/real-pendulum.ts`: [MultiArm-Pendulum](https://doi.org/10.5281/zenodo.6633719) (K. Kaheman et al.), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- `lib/chaos/data/circuit.ts`: [L. Minati (2026)](https://doi.org/10.5281/zenodo.22857591), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); see also [arXiv:2610.13388](https://arxiv.org/abs/2610.13388).
- `lib/chaos/data/forecasts.ts`: weather data by [Open-Meteo.com](https://open-meteo.com), from forecasts of ECMWF and NOAA, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- `lib/chaos/data/asteroids.ts`: counts from the [JPL Small-Body Database](https://ssd.jpl.nasa.gov/tools/sbdb_query.html), a work of the US government.
