# Partwise — development handoff

**Last updated:** 2026-12-23 UTC  
**Repository:** https://github.com/mariogmazza/partwise  
**Current base:** `main` (mobile review merged 2026-12-23)  
**Retained review branch:** `sandbox/mobile-tool-audit-20261223`  
**Last tested product commit:** `858b52e14533fb041619bcfaf548322ce8e741e6`  
**Pre-merge main:** `62c539f0b5293526372e033bd85727b1f1357de2`  
**Verified fast-forward merge:** `4660d2839e5c9a8c204b5508a0a5e8805c87efd1`

Start here before changing the application. This document is for a developer or coding assistant taking over the project. The review branch contains the complete source changes, the responsive UI, regression harnesses, build and hosting scripts, and licenses. The handoff-only commit following the tested product commit does not change runtime code. The owner authorized the merge and main was fast-forwarded to the exact review commit on 2026-12-23. There were no conflicts or divergent commits. The review branch is retained for history. Start subsequent product work from current main on a new review branch; do not merge further changes without authorization. GitHub Pages automatically builds on main pushes; check the current workflow outcome before calling the public deployment verified.

## Current follow-up: mobile Your Designs library (2026-12-23)

- Review branch `sandbox/mobile-design-library-20261223` carries forward the private preview's landing-teaser review head `053a1f6b5dc6ca98dd9755ad8bee8b87c7d6a991`; public main remains unchanged pending owner approval.
- Owner Android screenshot of Architecture > Your Designs showed the popup wider than the viewport, with Close and card actions clipped. Reproduced from actual hosted-format version 9 in the application shell at 390×740: modal right edge 469.4px in a 390px frame, Close right 451.4px. The old grid auto track expanded to the intrinsic toolbar width.
- The native shared Workshop dialog is now bounded on both axes, with its header fixed, 44px Close on touch, wrapped header actions, independently scrolling body, and collapsible Backup & restore. The phone card layout prioritizes a small thumbnail beside the title and workspace type, with full-width touch actions (Open, Duplicate, Delete) below; new-design buttons share a compact row. Existing backup, folder, remote-tab, and project handlers remain intact.
- A second defect visible in the screenshot was reproduced: root tool launch used transient `setMode` so the Architecture/Chisel document was stored as Advanced. Routing now uses the editor's persisted mode switch; new Architecture and Chisel designs remember their mode. Already-saved documents with an ambiguous older mode are not automatically migrated.
- Baseline and fixed evidence: [before/after comparison](docs/mobile-designs-evidence/Partwise-Your-Designs-comparison.jpg), [reproduction measurements](docs/mobile-designs-evidence/repro.json). Staged Workshop tests in four modes at five screen sizes passed; after mode persistence changes, Architecture and Sculpting reopened in the correct mode. The final compact card build passed Architecture's five-size regression, backup expansion, Keep/confirmation cancellation, actual reopen of the same synthetic design, Close and Escape. Two existing native desktop backup specs passed with an actual synthetic backup download. Fresh locked Studio, Workshop and root builds succeeded. Root unit and seven tool-entry tests passed. Final full application 20 mode/viewport combinations passed zero route, page, probe, fixture, or clipping findings; each of the four native modes retained the matched saved mode (Architect, Beginner, Advanced, Chisel). Integrated mobile lesson, CAD/sign transfer, three-piece print split and offline Studio also passed. The hosted workshop files and prior video matched the checked build byte-for-byte. Final test results and actual screenshots are in docs/mobile-designs-evidence/. Product commit `b63072bab79f6840f510d9cf03556565b1358ccd`. Published owner-private preview version 10 on 2026-12-24 UTC; Sites confirmed deployment succeeded and current access remains owner-only. Review at [Partwise private preview](https://partwise-studio.mariobruh.chatgpt.site/app.html). Public GitHub Pages main is still the prior approved release; do not merge without owner approval.
- Reproduce: `CHROMIUM_PATH=/path/to/chromium PW_TOOLS='Architecture|Guided shapes|Parametric CAD|Sculpting' PW_PROBE=1 PW_PROBE_FIRST=1 PW_DESIGNS_TEST=1 PW_DPR=2 PW_COLOR_SCHEME=dark PW_SIZES='[[390,740],[320,720],[844,390],[820,1180],[1180,820]]' PW_AUDIT_STRICT=1 npm run test:mobile-tools`. No real project data, fabrication hardware or remote server was used. Physical Android remains to be checked by the owner.

## Previous follow-up: original landing-page film (2026-12-23)

- Review branch `sandbox/landing-teaser-20261223` carries forward the previously deployed private-preview review branch `sandbox/mobile-menu-fit-20261223` at `29a45c4692ee4867bc1febf5625e043272bda594`; no main merge without owner approval.
- The approved original 13.5-second Partwise Givemotion teaser is integrated into the landing page, not the editor. A link in the hero leads to a responsive navy presentation card, with a Play film button, native playback controls, portrait poster and an accessible text description. On narrow phones the film precedes the secondary CTA and description expansion. Landscape presents a viewport-height-bounded portrait player.
- `public/landing/partwise-teaser.mp4`: optimized 720×1280 H.264/AAC fast-start derivative of the original supplied 1080×1920 film, 848 KiB. Its WebP poster is 17 KiB. No autoplay; `preload="none"`; no external media calls. The PWA's generated service worker excludes MP4 from precache and fetch interception. Video is online-only by design; editor assets and previous tools remain unchanged.
- Existing decorative hero art protruded past narrow viewport edges and caused horizontal overflow; clip only the hero's decorative horizontal overflow. Mobile video width/aspect ratio, playback and scroll regression: `CHROMIUM_PATH=/path/to/chromium node scripts/test-landing-film.mjs` after building. The editable source and original audio are included in [docs/media/partwise-teaser](docs/media/partwise-teaser/README.md) and the corresponding-source archive. The film is an illustrative motion concept, not actual CAD/slicer footage.
- Verification: clean locked Studio and Workshop builds, root unit tests and complete root production build passed. Fresh release browser checks at 320×720, 390×844, 844×390, 820×1180 and 1440×900 all passed actual playback, responsive layout, zero pre-play MP4 fetches, native control restoration and transcript interactions with no failed responses or page errors. Integrated mobile lesson, CAD and sign transfer, 3-piece split and offline Studio also passed. Generated service worker excludes MP4 from install cache and fetch interception; verified source archive includes editable film source. Hosted MP4 matches the checked build byte-for-byte.
- Product commit `5d420d5a5544903795efa813fffbcc9f1b81d6e9`; media and editable source retained in Git. Published owner-private preview version 9 on 2026-12-24 UTC at [Partwise Studio preview](https://partwise-studio.mariobruh.chatgpt.site/#partwise-film). Deployment succeeded and access remains owner-only. See [browser results](docs/media/partwise-teaser/evidence/browser-results.json) and [verified desktop/mobile screenshots](docs/media/partwise-teaser/evidence/Partwise-film-landing-preview.jpg). Physical phone playback and public main release are not yet verified; main unchanged.

## Previous follow-up: mobile file menu fit (2026-12-23)

- Review branch `sandbox/mobile-menu-fit-20261223` is based on the published private preview's source review head `65350c733697ce035c27ec2da869e17817079ace`, preserving Architecture, Sculpting, Floor Planner and all earlier audit changes. Public main remains untouched pending owner approval.
- The owner's Android screenshot reproduced in the native Workshop at 390×680 CSS px: Open/Export had x=-186 and width=242 because the wrapped toolbar's leftmost button still right-aligned its absolute popup. `vendor/lab/src/phonefit.js` now fits the shared file and settings menus to the visible viewport, with bounded width and height, sticky Close on touch layouts, state synchronized to their triggers, and resize/keyboard/visual viewport handling.
- `vendor/lab/src/chisel.html` applies equivalent viewport bounds and clean dismissal to Chisel's own export popup. Native document/model logic is unchanged. No physical machining commands or cloud AI were used.
- Native before/after: [comparison](docs/mobile-menu-fit-evidence/chisel-comparison.png) and [reproduction](docs/mobile-menu-fit-evidence/direct-repro.md). Direct tests verified the menu remains inside 320, 390, 844, 820 and 1180px viewports with horizontal overflow eliminated, scrolling reaches the last item and Close/Escape work.
- Regression from the user's actual shell (after building): `CHROMIUM_PATH=/path/to/chromium PW_TOOLS='Sculpting|Architecture|Guided shapes|Parametric CAD' PW_PROBE=1 PW_PROBE_FIRST=1 PW_FILE_MENU_TEST=1 PW_DPR=2 PW_COLOR_SCHEME=dark PW_SIZES='[[390,740],[320,720],[844,390],[820,1180],[1180,820]]' PW_AUDIT_STRICT=1 npm run test:mobile-tools`. This explicitly opens file menus, resizes while open, checks viewport bounds, scrolls the list and dismisses with Close and Escape; also checks settings on tablet and the separate Chisel popup. Staged hosted-format shell regression passed all four modes at five viewport sizes (20 mode/size combinations, zero route, page, interaction or clipping findings). Fresh locked Studio and Workshop builds and root build succeeded; the fresh root mobile regression also passed all 20 mode/size combinations with zero route, page, interaction, or clipping findings. Integrated browser test also passed (mobile lesson, CAD/sign transfers, 3-piece split and offline Studio). Product commit `cd380a96f6126c305f538586856490800d06f04e`. Published owner-private preview version 8 on 2026-12-23: [Partwise Studio preview](https://partwise-studio.mariobruh.chatgpt.site). Deployment succeeded and get_site confirmed version 8 with unchanged owner-only access. Exact generated Workshop app, index and native Chisel helper matched the fresh locally tested build byte-for-byte in the hosting package. The final evidence files are in `docs/mobile-menu-fit-evidence/`. Physical Android remains to be verified by the owner; close and reopen the preview on Android so its service worker picks up the new version, without clearing saved designs.

## Previous follow-up: canvas-first mobile tools (2026-12-23)

Owner references: Nomad Sculpt, CAD Studio, and Onshape Android screenshots. See [experience guidelines](docs/experience-guidelines.md) for the tool-family mapping, sources, and boundaries.

- New review branch: `sandbox/canvas-first-mobile-20261223` based on `sandbox/mobile-workspace-audit-20261223` at `90c7acb4fb0dc86e2f947c1f65a84b7d8228d7e2`. This carries forward all previous mobile fixes. Public main remains the previously approved Studio Hide/Show release; no merge without approval.
- Architecture: mobile-only native command categories Build, Openings & stairs, Finishes & furniture, Site & simulation, View & levels, Drawings & export, All tools; Select remains available. Context commands keep their existing handlers. A reversible Hide controls / Show controls action fills the viewport without editing the building or changing the active mode. Distinct Hide panel action. Removed an unrelated mode suggestion from the compact architecture workspace.
- Sculpting: native Auto/Fast/Balanced/Sharp preview quality selector connected to existing shared renderer preferences; no extra per-frame pixel-ratio polling and no stacked quality toasts. Reversible clean view hides editor chrome, retains current brush, sculpt and camera, and keeps rotation controls in bounds. Desktop layout remains native.
- Verification: fresh Studio static export, lab build and root build all succeeded. Root test command passed; integrated browser test passed mobile lesson, CAD/sign transfer, three-piece split, offline Studio. Architecture focus increased 844×390 landscape drawing height from 108 to 334 CSS px. Sculpting increased from 458×168 to 844×334. Focus/restore passed at 320×720, 390×740, 844×390, 820×1180; desktop remained native. At DPR 2, Fast drew 458×168 pixels versus Sharp 916×336 (one-quarter of pixels); the same 4,794-triangle practice sphere was preserved. Not a physical-device FPS claim. Earlier candidate clipped the right camera arrow in portrait; the native helper was rebuilt with inset controls and five-size strict sculpt regression passed with zero findings. No external AI calls or physical machinery control.
- Targeted regression: `PW_TOOLS='Architecture|Sculpting' PW_PROBE=1 PW_PROBE_FIRST=1 PW_REFERENCE_FOCUS_TEST=1 PW_DPR=2 PW_COLOR_SCHEME=dark PW_SIZES='[[390,740],[320,720],[844,390],[820,1180],[1180,820]]' PW_AUDIT_STRICT=1 npm run test:mobile-tools`.
- Published owner-private preview version 7 on December 23, 2026 at [Partwise Studio preview](https://partwise-studio.mariobruh.chatgpt.site). Sites confirmed deployment succeeded. Exact tested source commit `fc41f8d11a2fa9610bd725ca5a3387bad7ec4ccb`; fresh package includes both rebuilt editors and corresponding-source archive. Hosted-format Architecture and Sculpting interaction tests at 320×720, 844×390 and 820×1180 passed with no findings. The public GitHub Pages main was not changed.
- All-catalog regression: 25/25 workspaces opened across 320×720, 844×390 and 820×1180 (75 combinations). No route, page, interaction, fixture or scroll failures. The only two findings were the portrait sculpt rotation-arrow clipping already corrected and reverified on the rebuilt matching helper at all five sizes. The raw earlier result and final targeted pass are retained in `docs/canvas-first-mobile-evidence/`. Physical Android/iPad tests and complex-model frame-rate/memory benchmarks remain separate; do not claim device certification or FPS parity. The corresponding-source archive now includes this handoff, AGENTS.md, and the earlier mobile audit report.

## Previous follow-up: all-tool mobile layout audit (2026-12-23)

- Latest source includes Snap viewport clamp, whole-plate button placement and Floor Planner responsive header/toolbar/panels. These fixes are on the new review branch only; public main remains the already-approved Studio Hide/Show release.

- Review branch: `sandbox/mobile-workspace-audit-20261223` from published main `cedc15d33b1283630900658ab9232b2d2c5dc579`. The preceding mobile Hide/Show release was fast-forwarded with owner approval; GitHub Pages run 51407901506 completed its full build and deploy successfully. Do not merge this new review without approval.
- Confirmed shared Snap menu defect: open Snap to in Parametric CAD or Guided Shapes at 390px, then resize to 320px. All three checkbox left edges were at -4px because the popup retained the old right offset. Reposition on resize and clamp all edges; preserve the menu state and snapping behavior. In the matched test, 6 clipped targets became 0; both workspaces opened with zero page/probe failures. Tested on staged artifact using equivalent targeted source patch to compiled workshop, not a newly rebuilt vendor bundle. Fresh branch build remains required before release.
- Targeted reproduction/test (after building): `PW_TOOLS='Parametric CAD|Guided shapes' PW_PROBE=1 PW_PROBE_FIRST=1 PW_COLOR_SCHEME=dark PW_SIZES='[[390,740],[320,720],[844,390],[390,740]]' PW_SCREENSHOT_WIDTHS=320 PW_AUDIT_STRICT=1 npm run test:mobile-tools`.
- Extended audit captures visible canvas dimensions and sampled hit targets, to distinguish a technically loaded page from a usable drawing area; these heuristics require visual confirmation, especially for modals and nested iframe editors.
- All-tool audit finished: 25×5 interacted viewport combinations plus 25×2 default-state combinations; zero route or uncaught page errors. Targeted staged regressions passed for the shared Snap menu (four tools), landscape whole-plate focus (Guided Shapes and Parametric CAD), and Floor Planner (five sizes). Architecture landscape still has a 108px drawing area and needs a focused follow-up. Full branch build, real device checks, and source generation verification remain pending. See [audit report](docs/mobile-workspace-audit-20261223.md) and its evidence. Do not operate external equipment.

## Previous follow-up: mobile Studio clean view (2026-12-23)

- Retained clean-view review branch: `sandbox/mobile-focus-controls-20261223` (based on main `153deee1376d7738f6251514d9ea826692851fe6`).
- Tested product commit: `b37d145bf5488a8cb3791d3511d43bfc56189453`. Owner approved merging this tested update on 2026-12-23. The previous main is its ancestor; publish by fast-forward only and verify the new GitHub Pages workflow.
- User's real Android feedback: the top tool ribbon and left camera rail should be able to disappear while modeling. The phone/tablet shell now has a persistent **Hide / Show** button. Hide removes the embedded Studio ribbon, camera rail, view cube, inspector and footer, expanding the actual canvas. Show restores all controls and the same selection without remounting or changing the model. Desktop retains its existing focus mode. The regular shell Home, Tools, download, and Send to controls remain accessible.
- Changed source: `src/home.jsx`, `src/home.css`, `public/assets/partwise-theme.css`, `scripts/audit-mobile-tools.mjs`. The shell's actual UI state controls a same-origin presentation attribute; no vendor editor source changed.
- Verified: real synthetic Rounded Box placement, Solid/Hole, pin, settings and camera scrolling, hide/show, selection preservation; at 390×844 the available canvas increased from 312×314 to 390×788. While hidden, portrait 390×740 and 320×720, tablet 820×1180 and landscape 844×390 all had full-width unobstructed canvas and a visible Show control; desktop mode restored original controls and returning to mobile restored the hidden state. Five-size strict check: zero route, page error, or clipping findings. Root tests, seven workspace entry tests, and the integrated mobile lesson, CAD/sign transfer, three-piece split and offline Studio test passed. This is emulated touch verification; real Android/Safari behavior still requires owner's device pass.
- Reproduce the focused test after building:

```sh
PW_TOOLS='3D modeling' PW_COLOR_SCHEME=dark PW_PROBE=1 PW_PROBE_FIRST=1 PW_STUDIO_SELECTION_TEST=1 PW_STUDIO_CLEAN_VIEW_TEST=1 PW_PROBE_SCREENSHOT='3D modeling' PW_AUDIT_STRICT=1 PW_SIZES='[[390,740],[320,720],[820,1180],[844,390],[1180,820]]' PW_AUDIT_OUT=studio-clean-view npm run test:mobile-tools
```

- Build provenance: root Vite compiled fresh on this branch; reused the unchanged previously verified vendor exports for the staged review. GitHub Pages run 51354995171 had already completed `npm ci`, `npm run build` and public deployment successfully on the merged main baseline. For new work, run a full branch build in CI or a suitable environment; do not equate a staged preview with fresh full vendor verification.
- Preview deployment: owner-private Sites version 6 published successfully on 2026-12-23; authenticated HTTP 200 confirmed the served shell bundle and theme CSS match the tested staging files. Next action after the authorized merge: verify the GitHub Pages build and deployment for the new main commit, then review on physical Android. The public site is [Partwise](https://mariogmazza.github.io/partwise/). Do not change sharing permissions or clear browser-local designs for troubleshooting.

## 1. What the application is

Partwise is a local-first browser-based 3D design, CAD and print/fabrication workspace. The main shell exposes 25 catalogue workspaces, including specialist helpers. Users should be able to discover the tools and complete normal workflows on a phone, tablet or desktop without assistance.

- Root React/Vite shell: `src/home.jsx`, `src/home.css`, `src/app.jsx`, `src/style.css`
- Catalogue and transfer: `src/toolLibrary.js`, `src/transfer.js`
- Geometry/print prep: `src/engine.js`, `test.mjs`
- Embedded Studio (modeling/sketch): `vendor/studio/apps/web/`
- Embedded CAD workshop and specialists: `vendor/lab/src/`
- Shared interface CSS: `public/assets/partwise-theme.css` (applied via `assemble.mjs`)
- Build and source archive: `build.mjs`, `assemble.mjs`, `release.mjs`
- Mobile test harness: `scripts/audit-mobile-tools.mjs`
- Integrated browser workflow: `integration.mjs`
- Hosting adaptation: `scripts/prepare-hosting.py`
- Design rules: `docs/experience-guidelines.md`

## 2. Delivered work and verification

The three product commits on the review branch contain the following:

| Commit | Change |
| --- | --- |
| `176c1892d289e15d67d90b178cae0d021886d7ba` | Mobile audit, consistent shell, responsive specialist panels, touch workflows, practice starters, fixes for print/CAD transfer and other workspace entry points. |
| `3eae6c725f73cdbc27790d21c3f572dce53cb488` | CAM preview and playback no longer overlap; separate Preview and Cut settings, including narrow landscape; correct Play/Pause label. |
| `858b52e14533fb041619bcfaf548322ce8e741e6` | Studio properties and camera controls dock away from the model on phone/tablet; minimized inspector frees drawing space; dimension pins remain in bounds; desktop layout unchanged. |

Measured in a touch-enabled Chromium environment, not claimed to be physical device certification:

- All 25 catalogue workspaces opened at **five sizes**, for 125 route/viewport combinations (320×720, 390×844, 820×1180, 844×390, 1180×820).
- Root tests, entry-workspace tests, specialist unit tests (one transient timing assertion passed on isolated rerun), integrated mobile lesson, CAD/sign transfers, three-piece print split and offline Studio passed.
- CAM follow-up: actual Preview/Cut settings switching, simulated Play/Pause and model toggle passed; zero mobile playback/canvas overlap. Five-size regression passed, including 390×740 with a 433px drawing area. No machine was connected.
- Studio follow-up: placed a Rounded Box using touch, selected Hole/Solid, pinned a dimension, collapsed/reopened inspector, and swiped both settings and camera rails. Five-size regression passed, no page errors, clipped targets or inspector/camera overlap in touch layouts. Desktop retains the existing movable inspector.
- Review site version 5 was published successfully, with the live theme CSS byte-for-byte matching the tested CSS. It is an owner-private preview; obtain the link or authorized access from the owner. Do not change sharing permissions without authorization.

**Build provenance:** the staged integrated preview used the verified unchanged prebuilt Studio export, rebuilt workshop assets and updated shell/theme. A full clean Studio export was attempted earlier but did not complete its type-check under the constrained cloud environment. The Studio follow-up is a CSS integration change, not a modification of the vendor Studio source. Do not represent the staged build as proof that a fresh full vendor build succeeded.

## 3. Run locally from source

Use Node 24 and npm, Git, Python 3, and `zip` on Linux or WSL. The first source build compiles the bundled editors and may take significant time and memory. Use a writable npm cache if the default cache is restricted.

```sh
git clone https://github.com/mariogmazza/partwise.git
cd partwise
git switch main
git pull --ff-only
npm ci
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

Open http://127.0.0.1:4173/app.html. The browser must be a modern version supporting WebGL 2 and WebAssembly. Do not use a file:// URL. A published release zip may predate the review branch; build the branch to get its current source. To package a normal release, use `npm run release` after the build and verify archive checksums.

## 4. Reproduce the tests

After building, install the Playwright Chromium binary when it is not already available:

```sh
cd vendor/lab
npx playwright install chromium
cd ../..
node --test scripts/mobile-tool-entry.test.mjs
npm run test:browser
PW_PROBE=1 PW_AUDIT_STRICT=1 npm run test:mobile-tools
```

Set `CHROMIUM_PATH` to an installed compatible Chromium executable if necessary. The audit writes screenshots, `report.json`, and `summary.json` to `mobile-audit-results/` or the directory named by `PW_AUDIT_OUT`. A full audit can take several minutes. It exercises representative safe local controls, not every operation of every tool.

Focused CAM and Studio checks:

```sh
PW_TOOLS='CAM studio' PW_COLOR_SCHEME=dark PW_PROBE=1 PW_PROBE_FIRST=1 PW_PROBE_SCREENSHOT='CAM studio' PW_AUDIT_STRICT=1 PW_SIZES='[[390,740],[320,720],[820,1180],[844,390],[1180,820]]' PW_AUDIT_OUT=cam-regression npm run test:mobile-tools

PW_TOOLS='3D modeling' PW_COLOR_SCHEME=dark PW_PROBE=1 PW_PROBE_FIRST=1 PW_STUDIO_SELECTION_TEST=1 PW_PROBE_SCREENSHOT='3D modeling' PW_AUDIT_STRICT=1 PW_SIZES='[[390,740],[320,720],[820,1180],[844,390],[1180,820]]' PW_AUDIT_OUT=studio-regression npm run test:mobile-tools
```

Inspect the actual screenshots plus JSON findings. A skipped/unavailable control, route error, failed action or clipping finding must not be silently recategorized as a pass.

## 5. Deployment and data safety

- Build `dist/` from the intended branch and verify the source archive contains the matching source changes. The `build.mjs` service-worker cache key must change when deployed assets change.
- Standard static hosting: publish the entire `dist/` directory to an HTTPS host; preserve directory structure and PWA/service-worker assets.
- For the owner's private Sites preview, stage using the existing hosting helper:

  ```sh
  python3 scripts/prepare-hosting.py --source dist --output hosted-dist --source-url https://github.com/mariogmazza/partwise/tree/sandbox/mobile-tool-audit-20261223
  ```

  Use an empty output directory and the authorized hosting workflow; preserve the site's access policy, verify the deployed version, and only replace the existing build after validation. Do not unpublish or widen access as a troubleshooting shortcut. Retain rollback to the previous confirmed version.
- Keep customer files, credentials, API keys, cookies, personal screenshots, access tokens, and local browser designs out of Git. Track all relevant source, fixtures that are safe to distribute, tests, assets/licenses, and documentation. Generated build output and dependencies are reproducible artifacts, not source files; use the release packaging workflow rather than committing node_modules or duplicate large binaries to the source branch.
- Designs are browser-local. Export/back up important designs before clearing data, and do not clear user storage just to refresh. An Android in-app link-opening failure was observed even while the authenticated demo server returned HTTP 200; opening via normal Chrome recovered access. Keep private-site sign-in and PWA update behavior in mind.
- CAD/CAM simulation is not proof that a machine output is safe or production-ready. Do not connect or send commands to physical equipment during automated testing.

## 6. What remains / next steps

1. Perform a real device pass on the owner's Android phone, iPhone/iPad Safari, and tablet landscape; test multiple selections, inspector scrolling, camera popovers, numeric edits with the on-screen keyboard, and menus under dynamic browser bars and larger font settings. The owner identified real-phone problems after the initial emulated audit; use that feedback as stronger evidence where it conflicts.
2. Run a clean build of both vendor editors on a sufficiently provisioned machine and verify the exact release archive. If it fails, record the real error and resolve before claiming a fully reproducible release.
3. Extend the feature-level checks beyond routing and selected controls: real local file import/export fixtures, geometry edge cases, offline updates and recovery, specialist operations (including CAD/CAM), cross-browser behavior, and performance on lower-memory phones. Never automate physical equipment.
4. Improve only demonstrated or high-value usability issues. Maintain the existing theme and working workflows; do not redesign for its own sake. Recreate the bug using the user's screenshot and relevant state, test a focused fix in both orientations, and provide actual before/after screenshots. Red = rejected, green = verified, amber = pending or unverified. Do not assert exhaustive correctness.
5. The mobile review is merged into main; retain its branch. For new work, branch from current main. When authorized to merge again, inspect the diff and required checks, resolve conflicts, and verify CI/deployment. This handoff is not a full production release-signoff.

## 7. Update this handoff at the end of each work session

Record the branch and exact product commit, what changed, tested commands with actual results, any failures and limitations, last deploy/version and access requirements, and the next actionable items. Commit the source and handoff together with any reusable safe test fixtures or documentation, verify the remote ref, then report the verified result. An unfinished item must stay explicitly open, not disappear into a chat history.
