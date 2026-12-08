# cli/
> L2 | Parent: ../GEMINI.md

Headless Node.js CLI (`moklu` / `pixeldeck`) for scripted Playwright PNG/JPEG store-compliant export and project locale manifest round-trips.

Member list
- `index.mjs`: Executable CLI entrypoint (`parseArgs` via `indexOf('=')`, help text including `--format`/`--max-bytes`/`--opaque`, and subcommand dispatch for `export`, `locale-manifest`, and `locale-import`).
- `export.mjs`: Playwright Chromium headless export runner (`runExport`, `parseExportFormat`, `parseMaxBytes`, `parseOpaqueFlag`, `resolveExportComplianceOptions`, `resolveOutputFilename`, `startServer`, `closeServer`, `collectAssetRefsFromProject`, `resolveAssetAliases`); serves `dist/`, injects `window.__EXPORT_CONFIG__` with format/byte-cap/opaque overrides, validates PNG/JPEG binaries and byte limits, and manages static server error/close lifecycles.
- `locale.mjs`: Project localization manifest extractor and importer (`buildLocaleManifest`, `applyLocaleManifest`, `runLocaleManifest`, `runLocaleImport`).
- `png-output.mjs`: Strict PNG and JPEG binary decoder (`decodeValidatedPng`, `decodeValidatedJpeg`, `decodeValidatedExportImage`) verifying IHDR/SOI/SOF0-SOF2/EOI headers, exact or proportional downscaled dimensions, and optional `maxBytes` limits before writing exported files to disk.
- `batch.example.yaml`: Sample multi-job YAML configuration for `export --config=<path>` demonstrating per-job `format`, `max-bytes`, and `opaque` overrides.
- `README.md`: Usage guide, flag reference (including store-compliance `--format`, `--max-bytes`, `--opaque`), and output naming contract for the CLI.
- `index.test.mjs`: Vitest suite verifying `parseArgs`, store-compliance option parsers (`--format`, `--max-bytes`, `--opaque`), `.png`/`.jpg` filename resolution, and `startServer`/`closeServer` port error and release semantics.
- `export-assets.test.mjs`: Vitest suite verifying project asset reference collection and filename alias resolution.
- `locale.test.mjs`: Vitest suite verifying locale manifest extraction and re-import round-trips.
- `png-output.test.mjs`: Vitest suite verifying PNG signature/IHDR, JPEG SOI/SOF0-SOF2/EOI, proportional downscale, and `maxBytes` integrity checks.

[PROTOCOL]: Update this header on change, then check GEMINI.md
