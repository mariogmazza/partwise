# Partwise experience guidelines

Partwise keeps its own light-blue identity while applying useful design patterns from Canva:

- **Find the tool, then focus on the work.** The complete search catalogue is grouped into five practical categories. Every category and search result works with mouse, keyboard and touch. The tool pane becomes a bottom sheet on narrow screens; it never removes an available tool based on device.
- **Consistent UI typography.** The licensed, locally bundled Inter variable font is used in the shell, Print prep, Design studio and CAD workshop. Weight and spacing create hierarchy; technical dimensions and code retain native numeric/monospace treatments. No Canva font assets are copied.
- **Shared interface colours.** The default light interfaces use cool neutral panels and a shared blue action colour. Native dark, high-contrast and alternate Studio palettes are preserved; model/material colours and native CAD canvas semantics are unaffected.
- **Motion that explains state.** Brief transitions on opening a dialog and button feedback, never on the precision CAD canvas. Reduced-motion preference disables the shell's motion.
- **Touch-first, not touch-only.** Primary shell controls target 44 CSS px where possible. Preserve editable dimensions, keyboard shortcuts and native canvas gestures. Maintain a complete searchable route to tools rather than forcing tiny text labels into the mobile editor header.

Sources of inspiration: [Canva's updated editor](https://www.canva.com/help/glow-up/), [typography and layout](https://www.canva.com/design-school/courses/typography-and-layout/), and [Match & Move](https://www.canva.com/design-school/resources/how-to-create-animations-with-match-and-move/). The original Partwise components, colors, logos and artwork remain the app's own.

## Device testing boundaries

The app is local-first; a design on one device does not silently appear on another. Manual file exchange is supported; collaboration and live cross-device sync are separate product requirements. Touch-responsive navigation is not proof that every embedded specialist tool has feature parity on a physical phone or tablet. Verify each workspace with a real touch device before calling it fully supported.

## Mobile CAD and sculpting references (owner feedback, December 23)

The owner shared screenshots of Nomad Sculpt, CAD Studio and Onshape. Use their interaction principles, not their logos, assets, colors or claimed performance. Partwise remains one application with a consistent shell, but each workspace should expose the controls that fit its own task.

- [Nomad's interface and shortcuts](https://nomadsculpt.com/manual/interface), [tools](https://nomadsculpt.com/manual/tools): keep the drawing central; expose the active brush and settings, quick actions and a reversible clean viewport. Sculpting now has a contextual preview-quality selector (Auto, Fast, Balanced, Sharp) connected to the existing renderer preference; the focus control hides the rails and settings without changing the sculpt.
- [Onshape's mobile feature tools](https://cad.onshape.com/help/Content/PartStudio/feature_tools.htm), [sketch tools](https://cad.onshape.com/help/Content/Sketch/sketch_tools.htm): a compact set of context-specific commands with further actions discoverable. Parametric CAD and Guided Shapes retain their native editing controls and the recently repaired fit/focus and snapping menus. Architecture uses a mobile-only selector for Build, Openings & stairs, Finishes & furniture, Site & simulation, View & levels, and Drawings & export, plus All tools; Select stays available. Desktop ribbon unchanged.
- [CAD Studio's official store listing](https://play.google.com/store/apps/details?id=com.kerry.a3dmodelingcadcamstudio): keep sketch/design, inspection, preparation and fabrication logically separate yet connected. Partwise Print prep retains the Model → Split → Review workflow; CAM retains Preview versus Cut settings and explicit export. Do not conflate appearance with verified geometry or transmit toolpaths to machinery in an automated UI test.
- Specialist workspaces (3D sketch, Lathe, Brick, Voxel, Sign, Neon, Layerscape, Lithophane, Mesh to STEP, Scan, Marble, Game, Cosplay and Floor Planner) should keep their own contextual commands, use compact scrollable or collapsible regions, and leave a genuine visible working canvas. Do not inject unrelated commands or remove native functionality merely to standardize appearance.
- Tutorials and Academy should guide actual relevant operations, not become permanently obstructive.

### Performance and verification

Measure visible canvas size, touch reachability, time to open a usable editor, actual renderer pixel dimensions, frame pacing during a representative gesture, memory and export correctness. Quality changes may reduce pixel load and defaults for **new** shapes according to existing renderer settings; they must not resample, simplify or otherwise alter an existing model. Keep the manufacturer's geometry and CAD dimensions independent of viewport rendering quality. Preserve explicit Auto/Fast/Balanced/Sharp choice; do not replace it with a hidden heuristic. Prefer event-driven updates and lazy-loaded specialists, do not add continuous polling or expensive animations just for styling. Pixel-budget measurements and software-emulated browser timings are not evidence that a physical Android device matches the reference apps' performance.

Validate phone portrait and landscape, portrait tablet, and desktop, in both ordinary and focused states. Real-device tests and complex-model performance remain independent release gates. Only make changes where a demonstrated usability or performance benefit exists.
