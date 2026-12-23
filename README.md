<p align="center">
  <img src="public/logo.svg" width="72" height="72" alt="Partwise logo" />
</p>

<h1 align="center">Partwise</h1>

<p align="center">
  <strong>Big ideas. Made piece by piece.</strong><br />
  Sketch a part, sculpt a character, build a sign and get it ready to print, all in one guided 3D workspace that runs in your browser.
</p>

<p align="center">
  <a href="https://mariogmazza.github.io/partwise/app.html"><strong>Open Partwise</strong></a>
  &nbsp;·&nbsp;
  <a href="https://mariogmazza.github.io/partwise/">Visit the website</a>
  &nbsp;·&nbsp;
  <a href="https://github.com/mariogmazza/partwise/releases/latest">Download the latest release</a>
</p>

<p align="center">
  <a href="https://mariogmazza.github.io/partwise/"><img src="docs/screenshots/landing.png" alt="The Partwise website" width="900" /></a>
</p>

## What is Partwise?

Partwise is a free 3D design and fabrication workspace. You can model something from simple shapes, switch to precise parametric CAD, sculpt, design a light-up sign, and then split and prepare the result for your 3D printer. It works on desktop, tablet and phone, needs no account, and installs like a regular app.

## Features

- **Guided projects.** Start with Pip the robot, a pair of meshing gears or a custom nameplate, and learn by doing.
- **Design studio.** Build with solids and holes, text and sketches. Edit dimensions, group, align and measure.
- **CAD workshop.** Beginner and advanced modes, constrained sketches, a full feature history, sculpting, architecture, lessons and specialist builders, including CAM tools.
- **Sign maker.** Channel letters with fonts or your own artwork, wall, face and back settings, LED planning and neon-style builders.
- **Print prep.** Check your model against your printer's bed, split oversized models into parts with alignment pins, separate colors into inserts, estimate material and export.
- **Works with your files.** Import and export STL, 3MF, OBJ and STEP. Use **Send to** to move a copy of your model from one workspace to the next.
- **Find tools quickly.** Open All tools to browse categories or search the complete catalogue. On a phone the catalogue opens as a touch-friendly sheet. Ctrl K (or ⌘ K) opens the shell search; CAD workshop has its own in-editor tool search.
- **Private by default.** Your designs are saved in your browser on your own device. Projects are not synchronized between devices; download and import a copy to move a design.
- **Works offline.** Install it as an app and keep working without a connection on the tools you have already opened.

## Screenshots

**Home.** Start a new design, import a file or pick a guided project.

![Partwise home screen](docs/screenshots/home.webp)

**CAD workshop.** Parametric gears with sketches and a feature timeline.

![CAD workshop with meshing gears](docs/screenshots/cad-workshop.webp)

**Sign maker.** A step-by-step quick start for channel letter signs.

![Sign maker quick start](docs/screenshots/sign-maker.webp)

**Print prep.** Check the size against your printer, then split and export.

![Print prep with model setup](docs/screenshots/print-prep.webp)

## Use it online

Open **[mariogmazza.github.io/partwise/app.html](https://mariogmazza.github.io/partwise/app.html)** in a modern browser. That's it. Nothing to download and no sign-up.

## Install it as an app

Installing puts Partwise on your home screen or dock, opens it in its own window and lets it work offline.

| Device | How to install |
|---|---|
| **Windows, Mac, Linux, ChromeOS (Chrome or Edge)** | Open Partwise, then click the install icon in the address bar, or open the browser menu and choose **Install Partwise**. You can also use **Install app** in the Partwise sidebar. |
| **Android (Chrome)** | Open Partwise, tap the **⋮** menu, then **Add to Home screen** or **Install app**. |
| **iPhone and iPad (Safari)** | Open Partwise in Safari, tap **Share**, then **Add to Home Screen**. |
| **Mac (Safari)** | Open Partwise in Safari, then choose **File › Add to Dock**. |

**Using it offline:** let the first load finish while you are online, then open each workspace and tool you plan to use once while still online. After that they open without a connection. Reconnect now and then to get updates.

## Download and run it yourself

Every [release](https://github.com/mariogmazza/partwise/releases/latest) includes a ready-built copy of the whole app.

1. Download **Partwise-1.0.1-pwa.zip** (or the newest version) from the release page and unzip it.
2. Open a terminal in the unzipped folder and start a small local web server with one of these:
   ```sh
   npx serve .
   ```
   ```sh
   python3 -m http.server 8080
   ```
3. Open the address it shows (for example <http://localhost:8080/>) for the website, or add `/app.html` to go straight to the workspace. You can install it as an app from there too.

To host it for others, upload everything in the folder to the root of any HTTPS static host, keeping the folder structure. Opening `index.html` directly from your disk won't work, because browsers only run installable apps from a web address.

**Checking your download (optional):** the release also has **SHA256SUMS.txt**. On Mac or Linux run `shasum -a 256 -c SHA256SUMS.txt` (or `sha256sum -c SHA256SUMS.txt`) in the download folder.

## Tips

- **Saving your work.** Designs are kept in your browser's storage. Clearing your browser data removes them, so use **My designs** to download copies of anything you want to keep.
- **Moving between workspaces.** **Send to** passes a copy of the geometry. The editable history stays in the workspace where you made it.
- **Before you print.** Check the size of each part and orient it in your slicer. Print a test joint before committing to a large split model.
- **CAM output.** Always check toolpaths, workholding and machine settings before cutting.

## Requirements

A recent version of Chrome, Edge or Safari, or another modern browser with WebGL 2 and WebAssembly. Complex models run best on a device with plenty of memory.

## Build from source

You need Linux (or WSL), Node 24, npm, `zip`, and a few GB of free memory and disk space.

```sh
npm ci
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

Then open <http://127.0.0.1:4173/>. The first build compiles the bundled editors and can take several minutes. `npm run release` packages the zip files and checksums into `release/`.

## License

Partwise is licensed under AGPL-3.0-only. See [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md).

### Mobile tool audit

After `npm run build`, run `npm run test:mobile-tools` to visit every catalogue
entry in a fresh touch-enabled browser context. The default viewports are
320×720, 390×844, 820×1180, and landscape 844×390 and 1180×820; each route verifies its actual tool workspace,
records document widths, clipped and small targets, page errors, and captures
screenshots in `mobile-audit-results/`. Set `PW_PROBE=1` to attempt an additional
safe local touch interaction in each tool. Example for a focused repeat:

```sh
PW_TOOLS='Parametric CAD|Architecture|CAM studio' PW_PROBE=1 PW_AUDIT_STRICT=1 npm run test:mobile-tools
```

No AI services, customer data, machine connections or manufacturing actions are
needed. These checks are browser-emulated responsiveness and navigation checks,
not a certificate of physical touch-device behavior or the correctness of every
CAD, fabrication, drawing, or game feature. The audit records any unavailable
control rather than treating it as passed.

### Development handoff

See [HANDOFF.md](HANDOFF.md) for the tested review branch, build/deployment instructions, test commands, limits, and remaining work. Coding assistants should also read [AGENTS.md](AGENTS.md).
