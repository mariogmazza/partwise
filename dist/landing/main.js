const tabs = [...document.querySelectorAll('[role="tab"]')];
const data = {
  design: [
    "Design studio",
    "A simple start. Room to grow.",
    "Build with solids, holes, text and sketches. Edit dimensions, explore every angle and follow a guided project at your own pace.",
    "The Partwise design editor with Pip the robot open as editable parts",
  ],
  cad: [
    "CAD workshop",
    "Make precision part of the process.",
    "Constrain a sketch, extrude a profile and refine the feature history. Explore sculpting, architecture, CAM and specialist builders from the same workshop.",
    "The CAD workshop with two parametric gears, sketches and editable extrusion history",
  ],
  signmaker: [
    "Sign maker",
    "Put your name in lights.",
    "Design channel letters, illuminated signs and panel cutouts. Set the shell, back and face dimensions, then send a 3MF copy straight to print prep.",
    "The channel-letter builder with text, dimensions and export controls",
  ],
  print: [
    "Print prep",
    "Make the big idea fit.",
    "Check your printer volume, separate colors, tune insert fit and split oversized models. Inspect each piece and export to your slicer.",
    "The print workspace with a pair of colored gears and printer dimensions",
  ],
};
function select(tab, focus = false) {
  tabs.forEach((t) => {
    t.setAttribute("aria-selected", String(t === tab));
    t.tabIndex = t === tab ? 0 : -1;
  });
  const [title, heading, description, alt] = data[tab.dataset.tab];
  document
    .querySelector("#workspace-panel")
    .setAttribute("aria-labelledby", tab.id);
  document.querySelector("#workspace-title").textContent = title;
  document.querySelector("#workspace-heading").textContent = heading;
  document.querySelector("#workspace-description").textContent = description;
  const img = document.querySelector("#workspace-image");
  img.src = "/landing/" + tab.dataset.tab + ".webp";
  img.alt = alt;
  if (focus) tab.focus();
}
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => select(tab));
  tab.addEventListener("keydown", (e) => {
    const direction = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    const index =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? tabs.length - 1
          : direction
            ? (i + direction + tabs.length) % tabs.length
            : undefined;
    if (index !== undefined) {
      e.preventDefault();
      select(tabs[index], true);
    }
  });
});

// Keep the poster in place until the viewer chooses to load and play the film.
const film = document.querySelector('#partwise-film video');
const filmPlay = document.querySelector('.film-play');
const filmError = document.querySelector('.film-error');
if (film && filmPlay && filmError) {
  filmPlay.hidden = false;
  film.controls = false; // use the accessible poster button until playback starts
  filmPlay.addEventListener('click', async () => {
    filmPlay.disabled = true;
    filmError.hidden = true;
    try {
      film.controls = true;
      await film.play();
      filmPlay.hidden = true;
      film.focus({preventScroll:true});
    } catch {
      filmError.hidden = false;
    } finally { filmPlay.disabled = false; }
  });
  film.addEventListener('playing', () => { filmPlay.hidden = true; });
  film.addEventListener('ended', () => {
    filmPlay.querySelector('span').textContent = 'Replay film';
    filmPlay.setAttribute('aria-label','Replay Partwise film');
    filmPlay.hidden = false;
  });
  film.addEventListener('error', () => { filmError.hidden = false; });
}
