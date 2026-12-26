# Partwise — development handoff

**Last updated:** 2026-12-23 UTC  
**Repository:** https://github.com/mariogmazza/partwise  
**Current base:** `main` (mobile review merged 2026-12-23)  
**Retained review branch:** `sandbox/mobile-tool-audit-20261223`  
**Last tested product commit:** `858b52e14533fb041619bcfaf548322ce8e741e6`  
**Pre-merge main:** `62c539f0b5293526372e033bd85727b1f1357de2`  
**Verified fast-forward merge:** `4660d2839e5c9a8c204b5508a0a5e8805c87efd1`

Start here before changing the application. This document is for a developer or coding assistant taking over the project. The review branch contains the complete source changes, the responsive UI, regression harnesses, build and hosting scripts, and licenses. The handoff-only commit following the tested product commit does not change runtime code. The owner authorized the merge and main was fast-forwarded to the exact review commit on 2026-12-23. There were no conflicts or divergent commits. The review branch is retained for history. Start subsequent product work from current main on a new review branch; do not merge further changes without authorization. GitHub Pages automatically builds on main pushes; check the current workflow outcome before calling the public deployment verified.

## Current follow-up: mobile Studio clean view (2026-12-23)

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

## Strata integration (2026-12-26)

Review branch `sandbox/strata-local-chat-20261226` adds a strict loopback-only Strata provider for the CAD workshop AI panel, leveraging existing OpenAI-style model discovery and tool-call handling. Existing settings/providers are preserved during migration. Use desktop :8093/v1 or laptop :18080/v1, exact loaded model ID, no paid API. Owner updated the instruction: keep Ollama installed, launch on demand, compare both engines; do not remove or replace the existing default. Verify Strata on both computers and test one synthetic shape. Benchmark: `npm run bench:chat -- --provider strata --model EXACT_ID --cases J3-001` from vendor/lab (set JS3D_BENCH_URL first). No real project/model results claimed by mocked tests.

Verification in isolated cloud: fresh workshop `npm ci` and `npm run build` passed; 77 Node tests (existing score/fixture/regression suite plus Strata adapter and preflight) passed. Playwright site/single mock test was added but could not launch because the browser binary is absent; its official download returned HTTP 403 and the system chromium wrapper points to a missing executable. Real hardware model/tool calls are not verified; no merge until checked.

Windows build portability and opt-in installed Chromium support were added and tested (78 Node checks passed). Desktop Ollama's real J3-001 synthetic case returned a passing result in 22.76 s. Strata was blocked by browser CORS before the case could run. The site benchmark now optionally accepts `JS3D_BENCH_SITE_PORT` so a dedicated local Strata profile can allow only the exact matching origin; use `18765` and `cors_origins` containing `http://127.0.0.1:18765` (see vendor/lab/test/README.md). Default random loopback binding is unchanged; no wildcard or browser security bypass. Real Strata geometry outcome remains unverified until the exact-origin rerun.

### Verified desktop retest (supersedes the previous CORS-blocked status)

Exact product commit `605ca70ed07c14438aca327c3d965ef68b2ab226`; shared benchmark site build SHA-256 `ca08990a95740e05a5c9c3d879a5ceb10e62106735642b73fe5e6d409b1e7c27`. Manual cloud build and 79/79 targeted Node tests passed for this commit; this is not a GitHub Actions result.

The desktop's isolated standalone Strata profile ran on loopback :8093 with `offline=true` and allowed the one benchmark origin `http://127.0.0.1:18753`. Trusted-origin OPTIONS returned 204 and the exact Access-Control-Allow-Origin; an unrelated origin returned 204 without ACAO. The earlier Strata CORS-blocked run made zero tool calls, so was not a model-quality failure. The exact-origin retest completed, exit 0; the isolated runtime was stopped afterward.

| Local engine / machine | J3-001 synthetic box case duration | Result |
| --- | ---: | --- |
| Strata / desktop | 7.95 s | Pass, 4 tool calls |
| Ollama Gemma 12B / desktop | 22.76 s | Pass |
| Ollama Gemma 12B QAT / laptop | 26.005 s | Pass |

Each produced the same correct geometry: expected and actual volume 24,000 mm³, maximum bounding-box error 0 mm, expected and actual holes 0. All are single-case results (1/50 coverage), not an overall benchmark, performance guarantee, or production accuracy certification. This validates the desktop Strata path for the synthetic box; broader synthetic coverage and laptop Strata remain to be tested. Keep both local engines on demand, preserve Ollama defaults, and leave this review PR unmerged until the remaining verification is reviewed.
