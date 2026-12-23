# Chisel mobile Open/Export clipping

The owner's Android screenshot showed only the right edge of the parent Workshop Open/Export popup. A direct Chromium touch test with the native Workshop build reproduced it at 390×680 CSS px, DPR 2: the menu rectangle was x=-186, width=242, y=84, height=588. The old right-aligned absolute menu was anchored to the wrapped leftmost toolbar button. The before and after comparison uses the same blank native Chisel canvas. On the fixed build its rectangle was x=8, width=360, y=84, height=588, without horizontal overflow.

The fixed menu stayed in-bounds during live resize: 320×720, 844×390, 820×1180, 1180×820 and 390×680. The native menu scrolled 628px to its end; sticky Close and Escape dismissed it without changing the canvas. The separate Chisel export popup was also in bounds at 390px and after resize to 320px, with Escape restoring its closed state. No export or machine command was executed.

These are emulated viewport tests, not a physical Android certification.
