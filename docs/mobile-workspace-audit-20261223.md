# Mobile workspace audit — December 23, 2026

## Scope and result

Baseline: published main `cedc15d33b1283630900658ab9232b2d2c5dc579`. A real Chromium 158 touch-emulated browser in the cloud sandbox loaded the staged, previously verified Partwise distribution. All 25 catalogue workspaces opened at five sizes (390×740, 320×720, 844×390, 820×1180, 1180×820) after a representative interaction, and again at 320×720 and 844×390 in the default working state: 175 combinations total. Zero route failures or uncaught page errors. This is not exhaustive feature coverage or physical Android/iOS certification. No external AI, machine operation, or customer data.

## Findings and verified fixes

| Finding | Affected workspaces | Result |
|---|---|---|
| Snap popup anchored to previous viewport; three checkbox left edges at −4px | Parametric CAD, Guided Shapes, Gear pair, Raised lettering | Reposition and clamp. 12 clipped targets → 0, all four real interaction regressions passed. |
| Whole-plate focus button unreachable in short landscape | Guided Shapes, Parametric CAD | Reparent existing action to visible work area while landscape. 528×75 and 528×175 drawing areas → 844×334 in focus; restoration and portrait/landscape switching verified. |
| Floor Planner canvas completely offscreen on 320×720 and zero height on 844×390; horizontal overflow in Design 2D | Floor planner | Cap and scroll the header/drawing tool regions, support existing hide control, cap portrait side panels, and stack panels on portrait touch tablets. 320px drawing height 0→219px visible, 844px drawing height 0→164px, tablet design canvas width 170→820px. Five-size Design 2D strict audit passed: zero clipping/overflow/page/probe/scroll findings. |
| Architecture landscape viewport only 108px high, native compact panel button not present in this orientation | Architecture | Confirmed and recorded. A more consistent focus/restore UX and usable tool regions need a separate focused fix; do not claim this is resolved. |

The enhanced audit records canvas footprint and sampled hit targets (heuristics; nested iframes and open menus must be visually interpreted). No changes to 3D Studio geometry, print manufacturing or external machine paths. The original mobile Studio Hide/Show fix passed the current audit as well. A staged runtime equivalent patch was tested, not a fresh full vendor branch build. Before merging this new branch, rebuild all vendor/root outputs from exact source, run the regression commands, and verify deployment. Source generation inputs for the Floor Planner were brought into sync; regeneration itself still needs verification.

## Workspaces checked

3D modeling, Parametric CAD, Sculpting, Architecture, Sign maker, 3D printing, Guided shapes, Interactive tutorials, Academy, CAM studio, 3D sketch, Lathe, Brick builder, Voxel modeling, Neon signs, Layerscape, Mesh to STEP, Cosplay workshop, Color lithophane, Scan studio, Marble run, Game studio, Floor planner, Gear pair, Raised lettering. Selected controls were exercised where a safe local fixture and probe existed; route coverage does not mean each individual button was tested at every state.

## Evidence and commands

See the paired red/green screenshots and JSON summaries in `mobile-workspace-audit-evidence/`. Baseline strict findings intentionally include failures; do not treat a red result as passing. Focused candidate regressions passed.

```sh
PW_TOOLS='Guided shapes|Parametric CAD' PW_PROBE=1 PW_PROBE_FIRST=1 PW_WORKSHOP_FOCUS_TEST=1 PW_COLOR_SCHEME=dark PW_SIZES='[[390,740],[320,720],[844,390],[390,740]]' PW_AUDIT_STRICT=1 npm run test:mobile-tools
PW_TOOLS='Gear pair|Raised lettering' PW_PROBE=1 PW_PROBE_FIRST=1 PW_SIZES='[[390,740],[320,720],[844,390],[390,740]]' PW_AUDIT_STRICT=1 npm run test:mobile-tools
PW_TOOLS='Floor planner' PW_PROBE=1 PW_PROBE_FIRST=1 PW_SCROLL_PROBE=1 PW_SIZES='[[390,740],[320,720],[844,390],[820,1180],[1180,820]]' PW_AUDIT_STRICT=1 npm run test:mobile-tools
```

Next: fix Architecture compact landscape focus controls, inspect additional modal and selected-object states, validate physical Android and iPad, and run a fresh branch build. Keep main unchanged until authorized.
