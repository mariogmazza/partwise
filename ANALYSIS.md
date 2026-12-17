# Partwise design and fabrication review

## From first sketch to finished part

The home screen groups tools by task. A first-time user can open Pip the robot, change an individual component and send a copy for a size check. A CAD user can start with a constrained sketch and edit the feature history. A sign maker can work directly with channel letters and panel cutouts. Print preparation is optional throughout.

| Workspace | Integrated implementation | What stays editable |
|---|---|---|
| Design studio | Layerling static editor, sketch tools, solids, assembly, measurement, colors, import and export, multilingual guides | Native Layerling projects and their objects |
| CAD workshop | JumpStart beginner and advanced modes, sketch constraints, feature history, sculpting, architecture, specialist tools, tutorials and Academy | Workshop documents and native feature trees. Specialist builders use their own save and export options |
| Print prep | Bed-aware cuts adapted from bigprint, Layerling geometry, independent paint grouping and guided review | Current mesh and setup. Export the original before replacing it |

A single application shell owns navigation, search, installation, lessons and cross-workspace file transfer. It embeds the two full editors as same-origin documents so their shortcuts, canvas tools and event handlers stay isolated. They retain their own toolbars and some overlapping commands. My designs indexes local projects from both editors. The print model uses a separate autosave slot. This distribution runs without a hosted account or a connected desktop application.

**Transfer boundaries.** Send to passes a new file to the receiving editor. STEP can preserve supported solids, 3MF can carry colors and meshes, and STL carries triangles. Sketch constraints, timeline edits, native brushes and undo stacks stay in the source project. Sign maker sends multipart 3MF files directly. Other specialist canvases may need their own export command. Server-backed sharing, remote AI, MCP clients and desktop machine connections require separate services or setup. An installed PWA does not supply these services.

## JumpStart and sign design

The [JumpStart 3D community fork](https://github.com/mariogmazza/jumpstart-3d/tree/7e1e61bb5cc7d836bf56aef00158775353aaf524) builds on the [original MIT edition](https://github.com/mariogmazza/jumpstart3d). Its local project manager, modeling kernel, modeling modes, tool helpers and teaching library are integrated once in vendor/lab. The browser bridge creates native parametric example designs and handles model exchange. The fork's advanced modeling and interactive lessons complement the direct manipulation and sketch workflow in Layerling.

The [signs fork](https://github.com/mariogmazza/jumpstart-3d-signs/tree/32340089dbdccaffe1f274126fc70c04e79380d5) contributes its OpenSign3D channel-letter editor, including artwork, dimensions, shell and face settings, LED planning and output. It is registered alongside the existing neon builder. These tools serve different fabrication methods. Their shared upstream editor is bundled only once.

## Print preparation strategy

Partwise takes a model from a size decision to a set of solids you can inspect and export. The crucial question is whether a cut solves a real problem. A model that fits can stay whole. A model that exceeds the printer volume needs spatial cuts. A painted model may need material boundaries first, followed by spatial cuts only on the oversized groups.

## What the four checkouts contained

All four main branches were cloned and inspected. The comparison covers Git identities, tracked inventories, licenses, documentation, representative implementation paths and test evidence. It is a design and engineering review, without a line-by-line security audit or an execution of each upstream test suite.

| Repository and revision | Tracked files | Decision |
|---|---:|---|
| [henmedia/layerling](https://github.com/henmedia/layerling/tree/dca32684f63e3e54411e62081de64b9162aff36e) | 4,326 | Integrate its editor in Design studio and reuse its mesh and printer libraries in Print prep. |
| [mariogmazza/layerling](https://github.com/mariogmazza/layerling/tree/dca32684f63e3e54411e62081de64b9162aff36e) | 4,326 | Same commit and tree. Maintain a single implementation. |
| [mariogmazza/bigprint](https://github.com/mariogmazza/bigprint/tree/79f285ac8eb738fae51e5a6661d9158c879c991e) | 49 | Adapt bed-aware spatial splitting, joint checks, assembly output and cost estimation for a browser worker. |
| [mariogmazza/automated-3d-model-splitting](https://github.com/mariogmazza/automated-3d-model-splitting/tree/88074cad4517f2141e965b25c9d7762cc19b82ca) | 206 | Independently implement the decision to keep or combine colors, visual inspection and warnings. Exclude the noncommercial code and assets. |

The two Layerling snapshots resolve to commit `dca32684f63e3e54411e62081de64b9162aff36e` and tree `ebe41f2b09032448eb67d46d0d94fd19e9c12c16`. This establishes equality of the tracked snapshots at review time. The projects can diverge later.

## How the print features were chosen

### Layerling supplies the browser geometry

Layerling already has grid cutting, connectors, print-bed fit, color separation and import/export. Print prep combines these with bed planning in a single path. It uses one model measured in millimeters with Z up. Its editing surface has four primitives, union and subtraction, per-axis or linked scaling, quarter-turn rotations, color changes, undo and redo. The same mesh drives preview and export.

The [editor library](https://github.com/henmedia/layerling/tree/dca32684f63e3e54411e62081de64b9162aff36e/apps/web/src/lib) contains the modules for these decisions. The adapted threemfImport reader resolves transforms, model units and component references. boundedUnzip limits inflated data. gridWeld shares coincident mesh corners. colorSplit estimates the material beneath a painted face from surface distances and patch depth. Its level sets produce complementary solids and a list of details too fine to separate. threemfExport and filamentNumbers write colors and map known filament numbers. Where available, incoming full-face Bambu or Orca filament codes are decoded against the project palette. A partially painted triangle with subdivision data may lose paint and prompts a warning.

The catalog includes 243 profiles. Partwise offers the 228 rectangular profiles and a custom rectangular volume. A round bed needs a different containment test. The fit calculation subtracts the margin once from each available dimension and tests an axis-aligned box. Confirm the actual usable area, clamps and toolhead limits for your machine.

### bigprint supplies the oversized-print workflow

[split.py](https://github.com/mariogmazza/bigprint/blob/79f285ac8eb738fae51e5a6661d9158c879c991e/bigprint/split.py) plans cuts from usable dimensions and optimizes cross-section area. [connectors.py](https://github.com/mariogmazza/bigprint/blob/79f285ac8eb738fae51e5a6661d9158c879c991e/bigprint/connectors.py) assesses material on both sides of a seam. The original Python workflow can also orient, hollow, label and repair. Partwise implements a narrower local algorithm in mesh.js and engine.js using Manifold WebAssembly.

For each axis the initial section count is the ceiling of model extent divided by usable bed extent. Auto mode tests up to thirteen positions near each equal cut, retaining only positions that keep adjacent sections within limits. A small spacing penalty breaks ties. This local search costs less work than a global search and can miss a globally better cut. Custom grid lets you change section counts and shift the planes on each axis. Empty cells are discarded. Oversized manual results stay visible with warnings.

Each eligible neighbor pair gets up to two alignment pins. A wider, longer probe checks surrounding material on both sides before the actual sockets are cut. If a joint has no viable position, the app reports it. The defaults are 6 mm diameter, 20 mm length and 0.4 mm diametral clearance. Pin stock and both halves of the socket have separate geometry. The ZIP names parts and records joint axes and centers. The 3MF preserves assembly positions with pins set beside the model. Arrange parts in a slicer before printing.

### Automated 3D Model Splitting informs the review

The [English overview](https://github.com/mariogmazza/automated-3d-model-splitting/blob/88074cad4517f2141e965b25c9d7762cc19b82ca/README.en.md) and the split3mf recognition, region review, interface and quality-report modules describe a staged assistant workflow for painted Bambu projects. Its strongest contribution is the user's decision about small markings and the chance to catch missing details before printing. Its PolyForm Noncommercial license is distinct from the AGPL licenses. Partwise uses its own review interface and the AGPL color geometry above. No Python skill, model assets or installation step is bundled.

Each color can contain multiple disconnected shells. Partwise lets you keep a color, merge it into the main color, set the depth on imported paint, isolate the result, view an exploded assembly and optionally split oversized groups to fit. Select the main body and optionally separate disconnected inserts into individual outputs. Shrink each positive insert about its own bounding-box center before bed cuts. A 1% adjustment gives 99% linear size. The volume check accounts for the intended cubic change. A group containing a negative shell stays unscaled to preserve cavities. This is proportional scaling, so the clearance varies with shape and size. Irregular shapes can interfere. Color splitting allows up to 128 output parts. Full semantic recognition of eyes or markings, automatic per-region sockets and AMS project fidelity remain outside this implementation. Rendered seams are approximations. Test clearances on your own printer.

## Print choices and limits

| Need | What Partwise does | What to check |
|---|---|---|
| Start without CAD experience | A procedural rocket, three steps, a guide, printable-size feedback and a scale-to-fit shortcut | Scaling changes all functional dimensions. |
| Edit precisely | Numeric size, shape placement, grid counts and offsets, bed margin, pin dimensions and fit | Use Design studio or CAD workshop for STEP, sketch constraints, threads and history. |
| Work locally | IndexedDB for the current input and settings, service worker for the versioned build, geometry in a disposable worker | Offline use needs a successful first load. Exports and large imports still use main-thread memory. |
| Inspect before slicing | Solid and volume checks, fit and disconnected-shell warnings, isolated preview, assembly notes | A volume check cannot certify wall strength, overhangs, tolerances or adhesion. |
| Estimate material | Approximate shell volume from area × 1.2 mm, capped at solid volume, plus selected infill in the remainder, density and price | Excludes supports, purge and waste. It does not hollow the mesh. |
| Exchange files | STL and OBJ geometry, supported 3MF colors and assemblies, binary STL ZIP, 3MF output | STL and OBJ assume millimeters and Z up. OBJ material libraries, textures, slicer instructions and support generation are omitted. |

The browser import limits are 60 MB, 750,000 triangles and 96 MiB of selected decompressed 3MF data. Up to 64 input colors can be displayed. The imported color solver targets up to 16 colors, with small or additional colors potentially joining the main body. A spatial plan is limited to 64 cells. On memory-constrained devices, simplify early. Invalid or open meshes may need external repair. A complete print workflow still requires a slicer. Review the fit of pins, seams and individual pieces before committing material.

## Verification

- The original rocket has 36,270 triangles. At approximately 213.48 × 207.69 × 320 mm, the default A1 plan cut it at Z = 124 mm. The resulting heights were 124 and 196 mm. Two 6 × 20 mm pins were generated.
- Independent parsing of the binary STL bundle and 3MF model verified positive signed volumes and oppositely paired edges for both parts and both pins. The uncut STL passed the same checks. The manual X-only test retained the 320 mm height and raised the intended oversized warning.
- The rocket uses six precomputed material bodies for fast separation. The generic surface solver initially failed on this elaborate sample. With automatic bed fitting, those six bodies yield seven groups. The separate imported-paint path was tested with a two-color cube and the reference project's 238,156-triangle cat head. The latter produced three color groups, two flagged for multiple shells. This differs from semantic splitting by individual features.
- Headless Chromium and WebKit tests exercised touch actions, offline reload, cutting, ZIP and 3MF download, STL, OBJ and 3MF import, and shape subtraction. Layout checks covered widths from 320 to 1440 CSS pixels. These are browser-engine checks on Linux. Physical iOS, Android, Windows and macOS hardware, installed home-screen behavior and physical print fit have not been verified.

The source distribution includes the lockfile, original sample generator, geometry tests, build script, notices and licenses. Review the linked upstream licenses if adding functionality from those projects.

## Integrated workspace checks

In headless Chromium a 50 × 30 × 20 mm studio box retained its dimensions in Print prep. The robot lesson imported 66 editable bodies. The gear and nameplate lessons opened with feature histories. Transferring the paired gears preserved separate colors. The local design list showed projects from both editors. The design editor reopened after the browser went offline following an online visit. Phone-sized touch emulation covered home, the robot lesson, sculpting, architecture and signs. These checks cover representative paths, not every helper, device or manufacturing operation.

The Sign maker example transferred as 2,768 triangles at 531.44 mm wide. Auto split produced three groups within the selected 256 mm bed. The review correctly warned that the thin surfaces had no safe pin locations. The insert test compared the main body volume before and after 1% shrink and checked the combined insert volume against 0.99 cubed.
