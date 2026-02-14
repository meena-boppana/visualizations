# Math Visualizations

Interactive math visualizations designed for classroom use.

## Local Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

To emulate GitHub Pages project-path hosting locally, set a base path:

```bash
VITE_BASE_PATH=/your-repo-name/ npm run build
```

## Add A New Visualization

1. Create a new visualization component under `src/visualizations/<your-topic>/`.
2. Export metadata (`slug`, `title`, `summary`, `tags`) from that module.
3. Register it in `src/visualizations/registry.ts` by adding a new `VisualizationModule` entry.
4. Run `npm run build` (or `npm run generate-pages`) to auto-generate `viz/<slug>/index.html`.
5. Confirm it appears on the homepage and loads at `/viz/<slug>/`.

## Deploy To GitHub Pages

This repository includes a Pages workflow at `.github/workflows/deploy-pages.yml`.
On push to `main`, CI will:

1. Install dependencies
2. Run tests
3. Build the app
4. Publish `dist/` to GitHub Pages

Set `VITE_BASE_PATH` in repository Actions variables if needed for custom path behavior.
