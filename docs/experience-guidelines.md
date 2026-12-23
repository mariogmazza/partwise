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
