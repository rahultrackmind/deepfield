# Deepfield — working notes for Claude Code

Deepfield is a space-science exploration lab: a real-scale 3D Universe explorer plus hands-on labs for
gravity, dark matter, antimatter and real space missions. Audience: students and scientists who want to
change a parameter and see what the physics does. Owner: Rahul (frontend engineer, Angular/TypeScript).

## Commands

- `npm start` — dev server at http://localhost:4200
- `npm run check` — lint + unit tests + production build for every project (run before finishing any task)
- `npx nx test physics` — physics unit tests (fast; run after touching any formula)
- `npx nx graph` — see how the projects depend on each other
- `npm run build:pages` — build for GitHub Pages (base href `/deepfield/`); `.github/workflows/deploy-pages.yml` runs it on every push to `master` and deploys
- `npm run build:artifact` — build for the claude.ai artifact (hash routing, base href `./`; swaps `router-location.ts` for `router-location.hash.ts`)
- After changing dependencies, commit `package-lock.json` too: CI runs `npm ci`, which fails if the lock file is out of sync

## Layout (Nx monorepo, Angular 22, standalone components, zoneless, signals)

| Project     | Path                      | Tag          | What lives there                                                                                          |
| ----------- | ------------------------- | ------------ | --------------------------------------------------------------------------------------------------------- |
| deepfield   | apps/deepfield            | type:app     | Shell, routes, home page, `/design` style guide, global styles (tokens in `public/design/tokens.css`)     |
| physics     | packages/physics          | type:physics | Pure TypeScript formulas, SI units. No Angular, no DOM. Every function unit-tested                        |
| data        | packages/data             | type:data    | Real datasets: bodies (NASA fact sheets, J2000 elements), missions (agency dates)                         |
| ui          | packages/ui               | type:ui      | Slider, Stat, Segmented, LineChart (SVG), LabHeader, SourceNote, formatters, `animationLoop`, `fitCanvas` |
| explorer    | packages/explorer         | type:feature | `/explore`: Three.js Solar System engine (`lib/engine`) + info panel; `/explore/galaxy`: original explorer in an iframe |
| gravity     | packages/labs/gravity     | type:feature | Weigh yourself, N-body orbit experiments, extreme gravity (GR), gravity train                             |
| dark-matter | packages/labs/dark-matter | type:feature | Rotation curves (vs Gaia data), switch-off galaxy, lensing ray tracer, cosmic budget                      |
| antimatter  | packages/labs/antimatter  | type:feature | Bubble-chamber tracks, annihilation energy, history                                                       |
| missions    | packages/labs/missions    | type:feature | Mission replays (Chandrayaan-3, Apollo 11, MOM, Perseverance, Voyager 1, JWST), Hohmann planner           |

Module boundaries are enforced by ESLint: app → feature/ui/physics/data; feature → ui/physics/data;
ui, physics and data depend only on themselves. Keep formulas out of components: add them to `physics`
with a test, then call them from the lab.

## Design system

Read `DESIGN.md` before any UI work. Tokens live in `apps/deepfield/public/design/tokens.css` and are shared by the app and the explorer; the `/design` route renders them live. Never hard-code colours, fonts or sizes in components.

## Conventions

- Components: standalone, `ChangeDetectionStrategy.OnPush`, `input()`/`model()`/`signal()`/`computed()`, inline templates for small components, `@if/@for/@switch` control flow.
- Canvas animation: use `animationLoop()` from `@deepfield/ui` (runs outside Angular, stops on destroy) and `fitCanvas()` for crisp HiDPI drawing. Push readouts to signals every few frames, not every frame.
- Units: SI inside `physics` unless the module says otherwise (dark-matter uses kpc, km/s, M☉ and says so). Format for display only at the edge with `fmt`, `fmtDuration`, `fmtDistance`, `fmtEnergy`, `fmtSpeed`.
- Mobile first: test at 412 px wide. Bottom tab bar on phones, top nav on ≥900 px. Pages use `.df-page`, `.df-card`, `.df-grid.two`, `.df-stats`.
- Copy is plain English for a curious non-specialist, with the precise model named in a `df-source` note.

## Science rules (important)

1. Every real number needs a source: put the citation in a code comment next to the constant and in the figure's `df-source` note.
2. Say what is modelled. Simplifications (circular orbits, spherical mass, Newtonian gravity, illustrative presets) must be stated where the user sees the result. Never present an illustrative value as measured.
3. Never invent data points. If a dataset is not available, use a published fit and label it as one (see `milkyWayEilers2019`).
4. Add a unit test that checks a new formula against a known textbook or published value before using it in a lab.

## Explorer

`/explore` is the new engine in `packages/explorer/src/lib/engine` (Three.js 0.187, `three/addons`):

- `catalog.ts`: every object (Sun, planets, Pluto, 21 moons, 6 spacecraft) with radius, texture, NASA model and a
  `position(jd)` function. Planets use JPL approximate elements and the Moon the Almanac series (`@deepfield/physics`
  `ephemeris.ts`); other moons are circular equatorial orbits; spacecraft say what is approximate in `approx`.
- Orientation: IAU WGCCRE rotation models (`bodyToEcliptic`), so day and night, tilts and surface sites are real.
  Note the IAU measures W from the equator's node: Earth's W is GMST − 90° (tested via the sub-solar point).
- `materials.ts`: shaders (day/night Earth, clouds, atmosphere, Saturn's ring with shadow, galactic sky). Every shader
  must include the logarithmic depth buffer chunks, each `#include` on its own line.
- `engine.ts`: floating origin (positions in km, re-centred on the camera target each frame), log-distance flights,
  labels as DOM buttons in an overlay, point sprites for far bodies, models lazy-loaded within 30,000 km.
- `solar-explorer.ts` + `info.ts`: the Angular shell (search, info panel with NASA photo and fact sheet, time bar,
  compare sizes, keyboard). Facts come from `FACT_SHEET` / `MAJOR_MOONS` in `@deepfield/data`.

Assets in `apps/deepfield/public/assets` (not linted or formatted): textures and NASA photos come from
`tools/assets/fetch_assets.py`, run by `.github/workflows/assets.yml` (the sandbox cannot reach those hosts);
models from NASA-3D-Resources, cleaned with `tools/blender/prepare_model.py`. Credits: `assets/credits.json`.

Still to port from the classic explorer: stars, constellations, galaxies, the universe scale and landing on terrain.
Then let labs open the explorer at a body (`/explore?body=mars&lat=…&lon=…`).

## Ideas backlog

- Porkchop plot (launch date × arrival date Δv) using a Lambert solver; real ephemerides (VSOP87 or JPL Horizons exports).
- Run the N-body sandbox in a Web Worker; add 3D view; save/share experiment state in the URL.
- SPARC rotation-curve database (175 galaxies, Lelli et al. 2016) for real per-galaxy fits; Bullet Cluster lensing map.
- Capacitor Android build and PWA offline support.

## Testing screens

Build, serve `dist/apps/deepfield/browser` with an SPA fallback, and take Playwright screenshots at 412×860.
Canvas labs need a real browser; unit tests run in Node/jsdom, so keep canvas code out of tests and test the maths in `physics`.

<!-- nx configuration start-->
<!-- Leave the start & end comments to automatically receive updates. -->

# General Guidelines for working with Nx

- For navigating/exploring the workspace, invoke the `nx-workspace` skill first - it has patterns for querying projects, targets, and dependencies
- When running tasks (for example build, lint, test, e2e, etc.), always prefer running the task through `nx` (i.e. `nx run`, `nx run-many`, `nx affected`) instead of using the underlying tooling directly
- Prefix nx commands with the workspace's package manager (e.g., `pnpm nx build`, `npm exec nx test`) - avoids using globally installed CLI
- You have access to the Nx MCP server and its tools, use them to help the user
- For Nx plugin best practices, check `node_modules/@nx/<plugin>/PLUGIN.md`. Not all plugins have this file - proceed without it if unavailable.
- NEVER guess CLI flags - always check nx_docs or `--help` first when unsure

## Scaffolding & Generators

- For scaffolding tasks (creating apps, libs, project structure, setup), ALWAYS invoke the `nx-generate` skill FIRST before exploring or calling MCP tools

## When to use nx_docs

- USE for: advanced config options, unfamiliar flags, migration guides, plugin configuration, edge cases
- DON'T USE for: basic generator syntax (`nx g @nx/react:app`), standard commands, things you already know
- The `nx-generate` skill handles generator discovery internally - don't call nx_docs just to look up generator syntax

<!-- nx configuration end-->
