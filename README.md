# Deepfield

A space-science exploration lab. Fly through a real-scale Universe, then change the physics and see what happens.

- **Explore** — the Milky Way, real stars and constellations, the Solar System, and landings on planets with real maps.
- **Gravity lab** — weigh yourself on 17 worlds, N-body experiments (remove the Sun, a heavier Jupiter, a Voyager-style gravity assist, the three-body figure 8), clocks and tides near neutron stars and black holes, and falling through a planet.
- **Dark matter lab** — the Milky Way rotation curve against Gaia measurements, a galaxy whose dark matter you can switch off, a gravitational-lensing ray tracer, and the evidence and candidates.
- **Antimatter lab** — pair production, positron and antiproton annihilation in a simulated bubble chamber, E = mc² calculator, history.
- **Missions** — Chandrayaan-3, Apollo 11, Mangalyaan, Perseverance, Voyager 1 and Webb, plus a Hohmann transfer planner with launch windows.

## Run it

Requires Node 22 or newer.

```bash
npm install
npm start            # http://localhost:4200
npm run check        # lint + tests + production build
```

Every push to `master` deploys to GitHub Pages (`.github/workflows/deploy-pages.yml`) at https://rahultrackmind.github.io/deepfield/, built with `npm run build:pages` (base href `/deepfield/`). Turn it on once under Settings → Pages → Source: GitHub Actions.

To build the copy hosted as a claude.ai artifact, run `npm run build:artifact`: it uses hash URLs (`#/missions/apollo-11`) and a relative base, because the artifact host cannot serve `index.html` for every path.

The production build is a static site in `dist/apps/deepfield/browser`. Any static host works (S3 + CloudFront, Amplify, Netlify); configure it to serve `index.html` for unknown paths so deep links like `/missions/apollo-11` work.

## Structure

An Nx monorepo: one Angular app (`apps/deepfield`) and libraries for physics (pure TypeScript, unit-tested), data, UI components and one library per lab. See `CLAUDE.md` for the architecture, conventions and the rules the science content follows.

## Design

See `DESIGN.md` and the live `/design` page: Sora, Inter and JetBrains Mono (self-hosted), a deep-space palette with Ion blue and Solar amber, and one token file shared by the app and the explorer.

## Data and credits

Natural Earth (public domain) · HYG star database v4.1 (CC BY-SA 4.0) · d3-celestial (BSD-3) · Three.js (MIT) · Sora, Inter, JetBrains Mono (OFL) · NASA Planetary Fact Sheet (NSSDCA) · Eilers et al. 2019 (Milky Way rotation) · Planck 2018 cosmological parameters. Mission dates from NASA, ISRO and ESA.
