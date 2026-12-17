# Notice

## This project: JumpStart 3D — Signage Version (Mario Mazza, 2026)

This repository is Mario Mazza's project: JumpStart 3D plus one added tool,
**Signs — Channel Letters** (see `src/signs.js`, `src/signs.html` and
`tools/signs/`). This project is released under the **MIT License** (see
[LICENSE](LICENSE)), under an exception granted to Mario Mazza for this
version. Third-party components keep their own licenses (see `LICENSES/` and
`tools/signs/LICENSE-*.txt`). The Signs builder is **OpenSign3D**, Mario
Mazza's own open-source sign builder, ported into JumpStart's helper-page
pattern; its bundled fonts keep their OFL/Apache licenses (see
`tools/signs/FONTS.md`).

## License in one place

This project is released under the **MIT License**; the full text is
in [LICENSE](LICENSE). Under the exception granted to Mario Mazza for this
version, the MIT terms apply to this project as a whole, including the
additions it carries.

The bundled libraries and fonts keep their own licenses (see "Third-party
software" below). Additional license texts are kept in `LICENSES/`.

The drawing bench's reference cases (`test/drawbench/cases/`: test pictures, truth files and
recipes) are dedicated to the public domain under CC0 1.0; see
[test/drawbench/cases/SOURCES.md](test/drawbench/cases/SOURCES.md).

## Third-party software

The bundled libraries and fonts keep their own licenses, listed in
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md), full texts under `LICENSES/`:

- three.js r169 (MIT)
- replicad 1.1.0 and replicad-opencascadejs 1.1.0 (MIT; the OpenCascade
  kernel inside is LGPL 2.1)
- opentype.js 1.3.4 (MIT)
- Flatbush and Flatqueue (ISC)
- Manifold 3.5.4 (Apache-2.0; the mesh-boolean engine for joins and cuts with an imported mesh, in `third_party/manifold-3d/`) and Clipper2 (Boost Software License 1.0), which is compiled into it
- Poppins, Liberation, IBM Plex and Barlow fonts (SIL Open Font License 1.1)
- three.js r128 (MIT; built into the Floor Planner page)
- the Text tool's 42 extra fonts (SIL Open Font License 1.1, or Apache-2.0 for six of them; each listed in `LICENSES/fonts-more.txt`)
