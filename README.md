# Partwise

Partwise is an installable 3D design and fabrication workspace. Start from a guided project, import a file, or search All tools. Open Help & support for the source and project analysis.

- Design studio contains the Layerling modeling and sketch editor. Combine solids and holes, edit dimensions, build assemblies, and work with CAD and mesh files.
- CAD workshop contains JumpStart 3D, including beginner tools, parametric history, sculpting, architecture, lessons, specialist builders and CAM. Sign maker includes the OpenSign3D workflow.
- Print prep checks dimensions, separates colors and oversized prints, adds dowels, estimates material and exports pieces.

Use Send to for a geometry copy. Keep your editable design in the original workspace. Sign maker sends a multipart 3MF directly. Other specialist builders have their own export panels. Verify toolpaths, workholding and machine settings before using any CAM output.

[Open the hosted landing page and workspace](https://partwise-studio.blackotter257.chatgpt.site). The hosted edition currently requires the owner’s ChatGPT access.

## Release 1.0.0

[Download the release](https://github.com/mariogmazza/partwise/releases/tag/v1.0.0) for a complete PWA, corresponding source and SHA-256 checksums. The landing page is served at / and the workspace at /app.html. The hosted edition and download links are private while their access settings remain private.

After a successful production build, run `npm run release` in a fresh checkout. Artifacts go in the ignored release/ directory. Release notes are in RELEASE_NOTES.md. Verify downloaded archives with `sha256sum -c SHA256SUMS.txt` on Linux or the equivalent SHA-256 tool on your platform.

## Build from source

Use a Linux environment with Node 24, npm, the Info-ZIP zip command and several GB of RAM and disk space. From the source root run `npm ci`, `npm test`, then `npm run build`. The first build also installs and compiles the two vendored editors. This can take several minutes. Run `npm run build:all` to regenerate them after vendor edits. When adding vendor files regenerate vendor-files.txt with `git -c core.quotePath=false ls-files vendor > vendor-files.txt` after staging. For a local check run `npm run preview -- --host 127.0.0.1 --port 4173` and open http://127.0.0.1:4173/ for the landing page or /app.html for the workspace. The Vite dev server alone only runs the shell and print components. The service worker and downloads are production build features.

For browser integration tests after building, run `npm run test:browser` with CHROMIUM_PATH set to the local Chromium executable, or install the Playwright Chromium browser using the CLI in vendor/lab. To regenerate the channel-letter bundle after editing tools/signs, run `python3 tools/make_signs.py` inside vendor/lab before rebuilding the workshop.

## Install and host

Serve all the files in dist together from the root of a dedicated HTTPS origin, preserving subfolders, source.zip, the manifest and sw.js. A prebuilt distribution already contains these files. localhost is also a secure context. Use a static server that serves .wasm as application/wasm and .js as JavaScript. The sample loader accepts both gzip files and server-decoded sample data. Opening index.html as a local file cannot register a service worker.

Allow the first load to finish online. Open each editor and tool online before offline use. The shell and print resources are preloaded. Larger assets and reference pages are cached as visited. Chrome or Edge can install from the address bar or browser menu. On iPhone and iPad use Safari, Share, Add to Home Screen. On recent macOS Safari use File, Add to Dock. Revisit while online after updating. Normal editing uses browser storage on this device. Browser settings and storage pressure can clear it. Optional online services and links have separate requirements. Keep independent exports. The print workspace retains a single current model. History, preview pieces and material estimates are session state.

## Practice in Print prep

1. Keep the 320 mm rocket and Bambu Lab A1 selected. Continue to Split and leave Auto split and pins on.
2. Generate parts. Drag the exploded view slider. Select either part to isolate it, then select it again to see all parts.
3. Export the ZIP for separate STLs and pin notes, or the 3MF for color and assembly coordinates. Check dimensions and orient each component in your slicer. Print a test joint before committing to the model.
4. To try modeling, use Add shape, New, Box. Then subtract a cylinder at the top face with X and Y set to 10 mm. Use Undo to revert.
5. For painted files, select By color and decide which details should remain part of the main body. Choose a main body and try 1% shrink on the inserts for extra fit clearance. Supported encodings and limits are in ANALYSIS.md.

## Requirements and licensing

Use a modern browser with WebGL 2, WebAssembly, module workers and IndexedDB. A device with more memory is preferable for complex paint. See ANALYSIS.md for verification and limits. Partwise is licensed under AGPL-3.0-only. See LICENSE and NOTICE.md. Serve corresponding source with the app, including after modifications.

## Prepare Sites hosting

The downloaded PWA is a complete ordinary static build. For Sites' 256 MiB static asset limit, run `python3 scripts/prepare-hosting.py` after building. It creates hosted-dist with compact guide pages, font data and a small browser decoder. All languages and tools remain included. The hosted decoder uses DecompressionStream, supported in current Chromium and Safari browsers. Host the generated files at the origin root. Use Sites' standard static deployment manifest with its directory set to the generated output path. The preparation script expects the 1.0.0 source download to be available on GitHub. Update its release URL when preparing a later version.
