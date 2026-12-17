# Partwise 1.0.0

The first release brings 3D design and fabrication into a guided, installable workspace. Start with a robot, gears or a nameplate, explore the tools and send a geometry copy to print preparation.

## Included

- A responsive landing page, workspace search, guided projects and a local design library.
- The Layerling design editor for shapes, sketches, measurement, assembly and CAD and mesh exchange.
- The JumpStart 3D workshop with beginner and parametric modes, feature history, sculpting, architecture, interactive tutorials and specialist builders.
- OpenSign3D channel letters alongside neon tools, with a direct multipart 3MF transfer to print prep.
- Bed-aware spatial splitting, color separation, individually scaled inserts, dowel checks, piece inspection and STL and 3MF export.
- A PWA manifest and shared service worker. The shell and print tools cache after an online load. Open additional editors and tools online before using them offline.

## Downloads

- **Partwise-1.0.0-pwa.zip** contains the complete static website and PWA, all local editor assets, documentation, notices and corresponding source.zip.
- **Partwise-1.0.0-source.zip** contains the Partwise and modified vendored editor source, lockfiles, generators, tests and license texts.
- **SHA256SUMS.txt** records SHA-256 hashes for both archives and these release notes.

Download assets from this release page. GitHub's automatic source archives contain the tracked source, without installed dependencies or production builds. Access to the release requires repository access while the repository is private.

## Use and installation

Extract the PWA archive and serve its contents from the root of a dedicated HTTPS origin. The landing page is index.html and the workspace is app.html. Serve JavaScript and WebAssembly with their correct MIME types. localhost also works for local use. Opening HTML files directly cannot enable PWA installation or offline caching.

Open Partwise before installing it. Use Install app in Chrome or Edge, Share then Add to Home Screen in iPhone or iPad Safari, or Add to Dock in recent macOS Safari. Keep independent native exports of designs saved in browser storage.

## Validation and current boundaries

Geometry tests cover automatic and manual splitting, color groups, printer fit, alignment pins and volume conservation, including 1% insert shrink. The browser integration check covers a mobile guided project, parametric gears, sign transfer, three-piece splitting and offline editor reload. Chromium and WebKit checks ran on Linux. Physical device behavior and physical print fit have not been verified.

Transfers create geometry copies. Native history, sketch constraints and undo stay in the original editor. Some specialist canvases use their own export panels. The embedded editors retain their own toolbars and some overlapping commands. Print prep still needs a slicer. CAM output needs machine-specific review. Online sharing, external AI, MCP and machine connections need their own services or setup.

The noncommercial model-splitting reference was independently reimplemented. Semantic identification of painted eyes or markings, automatic per-region sockets and complete slicer project fidelity are not included. See ANALYSIS.md for the complete comparison, import limits and licensing decisions.

Partwise is distributed under AGPL-3.0-only with upstream attribution in NOTICE.md. Retain the notices and provide corresponding source when hosting modifications.
