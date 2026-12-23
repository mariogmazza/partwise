import React, {
  useState,
  useRef,
  useEffect,
  useMemo,
  lazy,
  Suspense,
} from "react";
import { createRoot } from "react-dom/client";
import {
  Home,
  FolderOpen,
  GraduationCap,
  Box,
  Boxes,
  DraftingCompass,
  Settings2,
  Printer,
  LayoutGrid,
  BookOpen,
  CircleHelp,
  CloudCheck,
  HardDrive,
  Search,
  Command,
  Plus,
  Upload,
  ChevronRight,
  ChevronDown,
  ArrowRight,
  ArrowUpRight,
  Download,
  Menu,
  X,
  Type,
  House,
  Brush,
  Cog,
  Lightbulb,
  Waypoints,
  Scan,
  Layers,
  Component,
  Orbit,
  FileBox,
  Maximize2,
  Minimize2,
  Play,
  Check,
  RotateCw,
  SlidersHorizontal,
  UnfoldHorizontal,
  Armchair,
  Gamepad2,
  Blocks,
  BoxSelect,
  PenTool,
  Axis3D,
  Wrench,
  FileDown,
  TextCursorInput,
  Send,
  LoaderCircle,
  Keyboard,
  MonitorDown,
  Trash2,
  Shapes,
  Move3D,
  Workflow,
  Grid3X3,
  Route,
  TrainFront,
  Clock3,
  BookMarked,
  Dot,
  PanelRight,
  SquareStack,
  ScanLine,
  Puzzle,
  CloudOff,
  CheckCircle2,
  ArrowLeft,
  MousePointer2,
  Star,
  ExternalLink,
} from "lucide-react";
import {
  asFile,
  asInput,
  activateLab,
  editors,
  localLab,
  localStudio,
  sampleFile,
  until,
} from "./transfer";
import "./style.css";
import "./home.css";
import { toolCategories, filterTools } from "./toolLibrary.js";

const Print = lazy(() => import("./app.jsx"));
const tasks = [
  [
    "studio",
    "3D modeling",
    "Build with solids, text, holes, sketches and precision tools. STEP, DXF and SVG.",
    Box,
    "bracket",
    "#e4efff",
  ],
  [
    "advanced",
    "Parametric CAD",
    "Constrain sketches, extrude, loft, sweep, shell and edit features.",
    DraftingCompass,
    "gear",
    "#ddf5ee",
  ],
  [
    "chisel",
    "Sculpting",
    "Shape a practice sphere with brushes, or sculpt your own model.",
    Brush,
    "bunny",
    "#f0e8ff",
  ],
  [
    "arch",
    "Architecture",
    "Draw floor plans, landscape a site and test a building.",
    House,
    "house",
    "#ffebe2",
  ],
  [
    "signs",
    "Sign maker",
    "Create channel letters, illuminated signs and panel cutouts.",
    Type,
    "letters",
    "#fff2cf",
  ],
  [
    "print",
    "3D printing",
    "Scale, split, align and inspect pieces for your printer.",
    Printer,
    "rocket",
    "#e5eef8",
  ],
  [
    "beginner",
    "Guided shapes",
    "Start with drag-and-drop building blocks in the CAD workshop.",
    Shapes,
  ],
  [
    "tutorials",
    "Interactive tutorials",
    "Follow a lesson for beginners, advanced CAD, sculpting or architecture.",
    GraduationCap,
  ],
  [
    "academy",
    "Academy",
    "Learn with grade-based lessons, progress and design checks.",
    BookOpen,
  ],
  [
    "cam",
    "CAM studio",
    "Explore a practice block and simulate toolpaths. Review G-code before use.",
    Settings2,
  ],
  [
    "sketch3d",
    "3D sketch",
    "Draw tubes and pipes along paths in space.",
    Waypoints,
  ],
  ["lathe", "Lathe", "Turn a profile into a rotational solid.", RotateCw],
  ["bricks", "Brick builder", "Turn a practice block into interlocking bricks.", Blocks],
  [
    "voxel",
    "Voxel modeling",
    "Turn a practice block into a grid of colored cubes.",
    Grid3X3,
  ],
  [
    "neon",
    "Neon signs",
    "Design LED channels with a snap-in backing.",
    Lightbulb,
  ],
  [
    "layerscape",
    "Layerscape",
    "Build a layered scene, puzzle or cut kit from a photo.",
    Layers,
  ],
  ["meshstep", "Mesh to STEP", "Convert a mesh into a CAD solid.", FileBox],
  [
    "cosforge",
    "Cosplay workshop",
    "Design armor, helmets and custom costume pieces.",
    Armchair,
  ],
  [
    "colorLitho",
    "Color lithophane",
    "Make a backlit model from a photograph.",
    ScanLine,
  ],
  ["scanStudio", "Scan studio", "Work with images and scanned geometry.", Scan],
  ["marble", "Marble run", "Design and test a marble track.", Route],
  ["gameStudio", "Game studio", "Design a playable scene.", Gamepad2],
  [
    "floorplan",
    "Floor planner",
    "Plan rooms and furnishings in 2D and 3D.",
    LayoutGrid,
  ],
  ["gear", "Gear pair", "Start with a pair of editable spur gears.", Cog],
  [
    "nameplate",
    "Raised lettering",
    "Start a customizable nameplate with raised type.",
    Type,
  ],
];
const kinds = Object.fromEntries(tasks.map((t) => [t[0], t]));
const samples = [
  [
    "pip",
    "Pip the robot",
    "Explore a multipart model",
    "Beginner",
    Box,
    "#edecff",
    [
      "Select the visor or a boot on the plate. Each solid can be edited separately.",
      "Change the color in Properties. Use the view cube to see the robot from another side.",
      "Use Export to keep an editable project, or Send to → Print prep to check a copy.",
    ],
  ],
  [
    "gear",
    "Meshing gears",
    "Explore the feature history",
    "Intermediate",
    Cog,
    "#d9f7ed",
    [
      "Select a gear and inspect its sketches and extrude in the feature tree.",
      "Edit the extrusion distance to change the thickness. Keep the teeth aligned.",
      "Inspect the bore and export STEP to keep the solid geometry.",
    ],
  ],
  [
    "nameplate",
    "Custom nameplate",
    "Make a personalized tag",
    "Beginner",
    Type,
    "#ffefd6",
    [
      "Select the raised lettering. Inspect its text feature in the model tree.",
      "Edit the label or change its color. Check that it fits inside the plate.",
      "Use Send to → Print prep for a sized copy, or export 3MF directly.",
    ],
  ],
  [
    "bracket",
    "Mounting bracket",
    "Fit a functional part",
    "Intermediate",
    DraftingCompass,
    "#e4efff",
    [
      "Select the upright, base or either support. The holes are part of the mesh.",
      "Use the ruler to check the footprint. Adjust the width and position of the support.",
      "Inspect the assembly and send a copy to the printer workspace.",
    ],
  ],
  [
    "bunny",
    "Little rabbit",
    "Customize a character",
    "Beginner",
    Brush,
    "#efe9ff",
    [
      "Select an ear on the workplane.",
      "Change its color or rotation, then select the other ear to match it.",
      "Orbit around the assembly. Save the design before trying a new pose.",
    ],
  ],
  [
    "house",
    "Garden cottage",
    "Edit an architectural model",
    "Beginner",
    House,
    "#ffede4",
    [
      "Select a roof panel, door or window.",
      "Change the finish or move the windows along the wall.",
      "To draw your own floor plan, start Architecture from the tools menu.",
    ],
  ],
];
const panels = [
  ["home", "Home", Home],
  ["projects", "My designs", FolderOpen],
  ["learn", "Learn", GraduationCap],
];
const spaces = [
  ["studio", "Design studio", Box],
  ["lab", "CAD workshop", DraftingCompass],
  ["print", "Print prep", Printer],
];
const date = (n) =>
  new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(n || Date.now());
const tick = (ms) => new Promise((r) => setTimeout(r, ms));
const art = (id) => (id === "rocket" ? "./thumb.png" : "./art/" + id + ".png");
function Brand({ onClick }) {
  return (
    <button className="pwBrand" onClick={onClick} aria-label="Partwise home">
      <img src="./logo.svg" alt="" />
      Partwise
    </button>
  );
}
function Frame({ title, close, variant, children }) {
  const d = useRef();
  useEffect(() => {
    let n = d.current;
    n.showModal();
    return () => n.close();
  }, []);
  return (
    <dialog
      ref={d}
      aria-label={title}
      className={"pwDialog" + (variant === "tools" ? " pwToolDialog" : "")}
      onCancel={close}
      onClick={(e) => {
        if (e.target === d.current) close();
      }}
    >
      <div>
        <div className="pwRow">
          <h2>{title}</h2>
          <button className="pwSquare" aria-label="Close" onClick={close}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function PipDrawing() {
  return (
    <div className="pip" aria-hidden="true">
      <svg viewBox="0 0 480 280" fill="none">
        <g stroke="#86a5e5" strokeWidth="1.1" strokeDasharray="5 5">
          <path d="M101 222L218 190L389 222L269 255Z M101 222V51L218 21L389 51V222M101 51L269 84L389 51M269 84V255" />
          <path d="M407 41v188 M384 41h32 M384 229h32 M81 214l-34 13m206 31-34 13M60 225l172 39" />
        </g>
        <g stroke="#759cea" strokeWidth="1.3">
          <path d="M407 41v188m-4-183 4-6 4 6m-8 178 4 6 4-6M67 225l162 37" />
        </g>
        <g fill="white" stroke="#6c98e5" strokeWidth="1.7">
          {[
            [101, 222],
            [101, 51],
            [389, 51],
            [389, 222],
            [269, 255],
          ].map(([x, y]) => (
            <rect
              key={x + "-" + y}
              x={x - 4}
              y={y - 4}
              width={8}
              height={8}
              rx="1.4"
            />
          ))}
        </g>
        <g fill="#6586c4" fontSize="11" fontFamily="Inter" fontWeight="550">
          <text transform="translate(423 151) rotate(-90)">92.4 mm</text>
          <text transform="translate(111 250) rotate(13)">78.1 mm</text>
        </g>
      </svg>
      <img src={art("pip")} alt="" />
    </div>
  );
}
function Shell() {
  const [page, move] = useState("home"),
    [seen, mount] = useState({}),
    [drawer, menu] = useState(false),
    [modal, show] = useState(""),
    [busy, status] = useState(""),
    [error, fail] = useState(""),
    [notice, tell] = useState(""),
    [query, search] = useState(""),
    [toolCategory, selectToolCategory] = useState("all"),
    [projects, setProjects] = useState([]),
    [lesson, teach] = useState(null),
    [step, advance] = useState(0),
    [mini, minimize] = useState(false),
    [target, destination] = useState(""),
    [fmt, format] = useState("3mf"),
    [install, setInstall] = useState(null),
    [offline, setOffline] = useState(
      navigator.onLine ? "Device storage" : "Offline",
    ),
    [focus, fullscreen] = useState(false),
    [studioControlsHidden, setStudioControlsHidden] = useState(false),
    [compactStudio, setCompactStudio] = useState(() =>
      window.matchMedia("(max-width: 640px), (max-width: 900px) and (pointer: coarse), (max-height: 500px) and (pointer: coarse)").matches,
    );
  const frames = useRef({}),
    upload = useRef(),
    request = useRef(0);
  const win = (key) => frames.current[key]?.contentWindow;
  const mobileStudio = page === "studio" && compactStudio;
  const syncStudioControls = () => {
    // Both embedded editors are same-origin. This is only a presentation flag;
    // the Studio's selection, history, native toolbar and project stay mounted.
    const root = frames.current.studio?.contentDocument?.documentElement;
    if (root) root.toggleAttribute("data-partwise-clean-view", mobileStudio && studioControlsHidden);
  };
  useEffect(() => {
    const query = window.matchMedia("(max-width: 640px), (max-width: 900px) and (pointer: coarse), (max-height: 500px) and (pointer: coarse)");
    const change = () => setCompactStudio(query.matches);
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);
  useEffect(syncStudioControls, [mobileStudio, studioControlsHidden]);
  const close = () => {
    show("");
    menu(false);
    search("");
    selectToolCategory("all");
    destination("");
  };
  const panel = !editors[page];
  const signOpen = page === "lab" && win("lab")?.__app?.signs?.isOpen;
  const projectList = async () => {
    const st = (win("studio")?.partwiseProjects?.projects || localStudio()).map(
      (d) => ({ ...d, src: "studio", time: d.updatedAt }),
    );
    const lab = (await localLab()).map((d) => ({
      ...d,
      src: "lab",
      time: d.updated,
      thumbnailUrl: d.thumb,
    }));
    setProjects([...st, ...lab].sort((a, b) => b.time - a.time));
  };
  useEffect(() => {
    if (panel) projectList();
  }, [page]);
  useEffect(() => {
    const installable = (e) => {
      e.preventDefault();
      setInstall(e);
    };
    const net = () =>
      setOffline(navigator.onLine ? "Device storage" : "Offline");
    const key = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        show("tools");
      }
      if (e.key === "Escape") {
        menu(false);
        fullscreen(false);
      }
    };
    window.addEventListener("keydown", key);
    window.addEventListener("beforeinstallprompt", installable);
    window.addEventListener("online", net);
    window.addEventListener("offline", net);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("beforeinstallprompt", installable);
      window.removeEventListener("online", net);
      window.removeEventListener("offline", net);
    };
  }, []);
  useEffect(() => {
    let i = setTimeout(() => tell(""), 4200);
    return () => clearTimeout(i);
  }, [notice]);
  function to(p) {
    close();
    fullscreen(false);
    setStudioControlsHidden(false);
    move(p);
    if (editors[p]) {
      mount((v) => ({ ...v, [p]: true }));
      setTimeout(() => {
        const w = win(p);
        if (w) w.dispatchEvent(new w.Event("resize"));
      }, 100);
    }
  }
  async function back(p = "home") {
    const id = ++request.current;
    const workshop = page === "lab" ? win("lab")?.__app : null;
    if (workshop?.mode === "chisel") {
      // The sculpt editor is an embedded document. Its latest strokes must
      // reach the workshop project before the shell hides that document.
      status("Saving your sculpt…");
      try {
        await workshop.chisel.flush();
        if (id !== request.current) return;
        if (!(await workshop.projects.saveNow()))
          throw Error("Could not save the sculpt on this device. Export a copy before leaving.");
      } catch (e) {
        if (id === request.current) {
          status("");
          fail(e.message || String(e));
          show("error");
        }
        return;
      }
    } else if (workshop) workshop.projects?.saveNow();
    if (id !== request.current) return;
    status("");
    to(p);
    if (p === "projects" || p === "home") setTimeout(projectList, 480);
  }
  async function guard(label, fn) {
    let i = ++request.current;
    status(label);
    try {
      await fn(() => i === request.current);
    } catch (e) {
      if (i === request.current) {
        fail(e.message || String(e));
        show("error");
      }
    } finally {
      if (i === request.current) status("");
    }
  }
  async function prepare(p) {
    to(p);
    if (p === "print") return until(() => window.partwisePrint);
    if (p === "studio") return until(() => win(p)?.partwiseProjects);
    await until(() => win(p)?.partwiseLoaded && win(p)?.JS3D);
    return win(p);
  }
  const go = (p, task = "", opts = {}) =>
    guard("Opening " + editors[p] + "…", async (current) => {
      close();
      const f = opts.file,
        id = opts.id;
      if (!opts.lesson && (task || id || f)) teach(null);
      const w = await prepare(p);
      if (!current()) return;
      if (p === "studio") {
        let previous = w.current;
        if (id && id !== previous) w.open(id);
        else if (!id && (task === "studio" || f || !previous))
          w.create(opts.title || f?.name.replace(/\.[^.]+$/, ""));
        await until(
          () =>
            win(p)?.partwiseStudio &&
            win(p).partwiseProjects?.current &&
            (id
              ? win(p).partwiseProjects.current === id
              : !(task || f) || win(p).partwiseProjects.current !== previous),
        );
        if (f && current()) {
          status("Importing " + f.name + "…");
          await tick(260);
          const result = await win(p).partwiseStudio(
            "import_file",
            await asInput(f),
          );
          if (result?.warning) tell(result.warning);
          if (opts.lesson && current()) {
            await tick(400);
            const editor = win(p);
            const key = (key, code) =>
              editor.document.body.dispatchEvent(
                new editor.KeyboardEvent("keydown", {
                  key,
                  code,
                  bubbles: true,
                  cancelable: true,
                }),
              );
            if (current()) {
              key("f", "KeyF");
              await tick(320);
              if (current()) {
                key("Escape", "Escape");
                key("-", "Minus");
              }
            }
          }
        }
      } else if (p === "lab") {
        const app = w.__app;
        if (task || id || f) {
          if (app.mode === "arch" || app.mode === "chisel")
            await app.setMode("advanced");
          if (!current()) return;
          for (const k of [
            "signs",
            "layerscape",
            "floorplan",
            "meshstep",
            "neon",
            "cam",
            "colorLitho",
            "bricks",
            "lathe",
            "cosforge",
            "sketch3d",
            "voxel",
            "gameStudio",
            "scanStudio",
          ])
            if (app[k]?.isOpen && app[k].close) app[k].close();
          await app.projects.saveNow();
        }
        if (id) {
          if (!(await app.projects.openLocal(id)))
            throw Error("This design is no longer stored on this device.");
        } else if (task || f) {
          if (f && /\.json$/i.test(f.name)) await w.JS3D.load(await f.text());
          else {
            if (!["projects", "tutorials", "academy"].includes(task)) {
              await w.JS3D.newDesign(
                task === "beginner" ? "beginner" : "advanced",
              );
              let field = w.document.getElementById("docname");
              field.value =
                opts.title ||
                f?.name.replace(/\.[^.]+$/, "") ||
                kinds[task]?.[1] ||
                "New design";
              field.dispatchEvent(new w.Event("change", { bubbles: true }));
            }
            if (f) {
              status("Importing " + f.name + "…");
              await app.advanced.openModelFile(
                new w.File([await f.arrayBuffer()], f.name),
              );
            }
            if (task) await activateLab(w, task);
          }
        }
      } else if (f) {
        status("Preparing " + f.name + "…");
        await w.load(f);
      }
      if (opts.lesson) {
        teach({ ...opts.lesson, src: p });
        advance(0);
        minimize(false);
      }
    });
  function launch(k) {
    const practice = ["cam", "bricks", "voxel", "chisel"].includes(k);
    go(k === "studio" || k === "print" ? k : "lab", k, practice ? { title: `${kinds[k][1]} practice` } : {});
  }
  async function starter(s) {
    let [id, title, , , I, , steps] = s;
    const opts = { lesson: { title, steps }, title };
    if (["gear", "nameplate"].includes(id)) return go("lab", id, opts);
    close();
    await guard("Building " + title + "…", async (current) => {
      let file = await sampleFile(id);
      if (current()) await go("studio", "", { ...opts, file });
    });
  }
  async function outbound(f) {
    if (page === "studio") {
      let studio = win(page)?.partwiseStudio;
      if (!studio) throw Error("Open a design in Design studio first.");
      const r = await studio(
        f === "native" ? "save_project" : "export_mesh",
        f === "native" ? { history: "all" } : { format: f },
      );
      if (r.failedMerges)
        throw Error(
          "Some bodies could not be joined. Use the design’s Export panel to review them first.",
        );
      return asFile(r);
    }
    if (page === "lab") {
      const w = win(page),
        a = w.__app;
      if (a.signs?.isOpen) {
        const exportSign = a.signs.frame?.contentWindow?.partwiseSignFile;
        if (!exportSign) throw Error("Sign maker is still loading.");
        return exportSign();
      }
      if (a.neon?.isOpen || a.layerscape?.isOpen)
        throw Error(
          "Use Export inside this tool. Open the resulting model through Import file on Home to continue.",
        );
      if (a.mode === "arch" || a.mode === "chisel") await a.setMode("advanced");
      await w.JS3D.ready();
      const data = await w.JS3D.export(f === "native" ? "json" : f);
      return new File(
        [data],
        (w.__store.doc.name || "Workshop") +
          "." +
          (f === "native" ? "json" : f),
      );
    }
    return window.partwisePrint.export(f, f === "parts");
  }
  async function transfer(p, f) {
    close();
    await guard("Preparing a copy…", async (current) => {
      const file = await outbound(f);
      if (!current()) return;
      if (!p) {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(file);
        a.download = file.name;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        return;
      }
      await go(p, "", { file });
    });
  }
  const input = () => upload.current.click();
  const importModel = (f) => {
    if (!f) return;
    go(/\.json$/i.test(f.name) ? "lab" : "studio", "", { file: f });
  };
  const showTools = () => {
    menu(false);
    search("");
    selectToolCategory("all");
    show("tools");
  };
  function sidebar() {
    return (
      <div className="pwSide">
        <Brand onClick={() => back()} />
        <div className="pwNav">
          {panels.map(([id, t, I]) => (
            <button
              key={id}
              className={page === id ? "selected" : ""}
              onClick={() => back(id)}
            >
              <I />
              {t}
            </button>
          ))}
        </div>
        <div className="pwNav">
          <h4>Workspaces</h4>
          {spaces.map(([id, t, I]) => (
            <button
              key={id}
              onClick={() =>
                go(id, id === "lab" && !seen.lab ? "advanced" : "")
              }
            >
              <I />
              {t}
            </button>
          ))}
          <button onClick={showTools}>
            <LayoutGrid />
            All tools
          </button>
        </div>
        <div className="pwNav bottom">
          <button onClick={() => show("install")}>
            <MonitorDown />
            Install app
          </button>
          <button onClick={() => show("guide")}>
            <CircleHelp />
            Help & support
          </button>
          <div className="pwDevice">
            <HardDrive size={17} />
            <div>
              Saved locally<small>On this device</small>
            </div>
          </div>
        </div>
      </div>
    );
  }
  function designs() {
    return (
      <div className="designList">
        {projects.map((d) => (
          <button
            key={d.src + d.id}
            onClick={() => go(d.src, "", { id: d.id })}
          >
            <span>
              {typeof d.thumbnailUrl === "string" &&
              d.thumbnailUrl.startsWith("data:image/") ? (
                <img src={d.thumbnailUrl} />
              ) : d.src === "studio" ? (
                <Box />
              ) : (
                <DraftingCompass />
              )}
            </span>
            <div>
              <strong>{d.name}</strong>
              <small>
                {editors[d.src]} · {date(d.time)}
              </small>
            </div>
            <ChevronRight />
          </button>
        ))}
      </div>
    );
  }
  const prompt = (
    <div className="pwHero">
      <div className="pwIntro">
        <h1>What will you make?</h1>
        <p>Start a new design, import a file, or follow a guided project.</p>
        <div>
          <button className="pwBlue" onClick={() => launch("studio")}>
            <Plus />
            New design
          </button>
          <button className="pwOutline" onClick={input}>
            <Upload />
            Import file
          </button>
        </div>
      </div>
      <button
        className="pwRobot"
        onClick={() => starter(samples[0])}
        title="Customize Pip the robot"
        aria-label="Customize Pip the robot"
      >
        <PipDrawing />
      </button>
    </div>
  );
  const lessons = (
    <>
      <div className="pwRow pwSection">
        <h2>Guided projects</h2>
        {page === "home" && (
          <button onClick={() => back("learn")}>
            View all <ArrowRight />
          </button>
        )}
      </div>
      <div className="pwLessons">
        {samples.slice(0, page === "home" ? 3 : 6).map((s) => {
          let [id, title, desc, level, I, bg] = s;
          return (
            <button key={id} onClick={() => starter(s)}>
              <span style={{ background: bg }}>
                <I />
              </span>
              <div>
                <strong>{title}</strong>
                <small>{level} · 3 steps</small>
              </div>
              <ChevronRight />
            </button>
          );
        })}
      </div>
    </>
  );
  const matchedTools = filterTools(tasks, toolCategory, query);
  const popups = {
    tools: "All tools",
    guide: "Partwise guide",
    install: "Install Partwise",
    send: "Send a copy",
    error: "Couldn’t complete this action",
    download: "Save a copy",
  };
  const narrow = (
    <button
      className="pwSquare mobileOnly"
      aria-label="Open menu"
      onClick={() => menu(true)}
    >
      <Menu />
    </button>
  );
  return (
    <div className={"shell " + (focus ? "immersive" : "")}>
      <input
        hidden
        type="file"
        ref={upload}
        accept=".lyl,.skf,.json,.step,.stp,.stl,.obj,.3mf,.svg,.dxf,.zip"
        onChange={(e) => {
          importModel(e.target.files[0]);
          e.target.value = "";
        }}
      />
      {drawer && <div className="pwShade" onClick={() => menu(false)} />}
      {panel ? (
        <div
          className="pwHome"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            importModel(e.dataTransfer.files[0]);
          }}
        >
          <div className={"rail " + (drawer ? "shown" : "")}>{sidebar()}</div>
          <div className="pwPage" key={page}>
            <div className="pwTop">
              {narrow}
              <span>{panels.find((p) => p[0] === page)?.[1]}</span>
              <button className="pwSearch" onClick={showTools}>
                <Search size={17} />
                Search tools<kbd>Ctrl K</kbd>
              </button>
              <button
                className="pwSquare"
                aria-label="Quick help"
                onClick={() => show("guide")}
              >
                <CircleHelp size={21} />
              </button>
            </div>
            <div className="pwContent">
              {page === "home" && (
                <>
                  {prompt}
                  <div className="pwRow pwSection">
                    <h2>Start creating</h2>
                    <button onClick={showTools}>
                      All tools <ArrowRight />
                    </button>
                  </div>
                  <div className="pwTiles">
                    {tasks.slice(0, 6).map(([k, t, d, I, p, c]) => (
                      <button key={k} title={d} onClick={() => launch(k)}>
                        <div style={{ "--tile": c }}>
                          <img alt="" src={art(p)} />
                        </div>
                        <strong>{t}</strong>
                      </button>
                    ))}
                  </div>
                  {lessons}
                  {projects.length > 0 && (
                    <>
                      <div className="pwRow pwSection">
                        <h2>Recent designs</h2>
                        <button onClick={() => back("projects")}>
                          View all <ArrowRight />
                        </button>
                      </div>
                      {designs()}
                    </>
                  )}
                </>
              )}
              {page === "projects" && (
                <>
                  <div className="pwRow pwTitle">
                    <h1>My designs</h1>
                    <button className="pwBlue" onClick={input}>
                      <Upload />
                      Import file
                    </button>
                  </div>
                  <div className="pwMeta">
                    Native projects on this device. Use each workspace’s file
                    menu to manage versions and backups.
                  </div>
                  <div className="pwBar">
                    <button
                      className="pwOutline"
                      onClick={() => launch("studio")}
                    >
                      <Plus />
                      New design
                    </button>
                    <button
                      className="pwOutline"
                      onClick={() => go("lab", "projects")}
                    >
                      <FolderOpen />
                      Workshop files
                    </button>
                    <button className="pwOutline" onClick={() => go("print")}>
                      <Printer />
                      Last print
                    </button>
                  </div>
                  {projects.length ? (
                    designs()
                  ) : (
                    <div className="pwEmpty">
                      <FolderOpen size={36} />
                      <h2>Your projects will appear here</h2>
                      <p>Create a design or start with a guided project.</p>
                      <button className="pwBlue" onClick={() => back("learn")}>
                        Explore projects
                      </button>
                    </div>
                  )}
                </>
              )}
              {page === "learn" && (
                <>
                  <h1>Learn by making</h1>
                  <div className="pwMeta">
                    Follow a project at your own pace, or explore the complete
                    lessons and reference library.
                  </div>
                  <div className="pwBar">
                    <button
                      className="pwBlue"
                      onClick={() => launch("tutorials")}
                    >
                      <GraduationCap />
                      Tutorials
                    </button>
                    <button
                      className="pwOutline"
                      onClick={() => launch("academy")}
                    >
                      <BookMarked />
                      Academy
                    </button>
                    <button
                      className="pwOutline"
                      onClick={() => show("guide")}
                    >
                      <BookOpen />
                      Quick start guide
                    </button>
                  </div>
                  {lessons}
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="pwDock">
          <Brand onClick={() => back()} />
          <button className="pwSquare" aria-label="Home" onClick={() => back()}>
            <Home />
          </button>
          <button className="pwSpace" aria-label="All tools" onClick={showTools}>
            <LayoutGrid />
            <span className="pwSpaceTitle">{editors[page]}</span>
            <span className="pwSpaceCompact">Tools</span>
            <ChevronDown />
          </button>
          <div className="pwRight">
            {lesson?.src === page && (
              <button
                className="pwSquare"
                aria-label="Lesson"
                title="Lesson"
                onClick={() => minimize(!mini)}
              >
                <GraduationCap />
              </button>
            )}
            {mobileStudio ? (
              <button
                className="pwSquare pwControlToggle"
                title={studioControlsHidden ? "Show editor controls" : "Hide editor controls"}
                aria-label={studioControlsHidden ? "Show editor controls" : "Hide editor controls"}
                aria-pressed={studioControlsHidden}
                onClick={() => setStudioControlsHidden((hidden) => !hidden)}
              >
                {studioControlsHidden ? <Minimize2 /> : <Maximize2 />}
                <span>{studioControlsHidden ? "Show" : "Hide"}</span>
              </button>
            ) : (
              <button className="pwSquare" title="Focus mode" aria-label="Focus mode" onClick={() => fullscreen(true)}>
                <Maximize2 />
              </button>
            )}
            <button
              className="pwSquare"
              aria-label="Download design"
              title="Download design"
              onClick={() => {
                format(
                  page === "print" ||
                    (win("lab")?.__app?.signs?.isOpen && page === "lab")
                    ? "3mf"
                    : "native",
                );
                show("download");
              }}
            >
              <Download />
            </button>
            <button
              className="pwBlue pwSend"
              aria-label="Send to"
              onClick={() => {
                destination(page === "print" ? "studio" : "print");
                format("3mf");
                show("send");
              }}
            >
              <span>Send to</span> <ArrowRight />
            </button>
          </div>
        </div>
      )}
      {focus && (
        <button
          className="pwSquare pwExit"
          title="Exit focus mode"
          onClick={() => fullscreen(false)}
        >
          <Minimize2 />
        </button>
      )}
      {Object.keys(seen).map((k) => (
        <div
          className={"pwEditor " + (page === k ? "visible" : "")}
          key={k}
          inert={page !== k}
          aria-hidden={page !== k}
        >
          {k === "print" ? (
            <Suspense>
              <Print />
            </Suspense>
          ) : (
            <iframe
              ref={(e) => (frames.current[k] = e)}
              data-workspace={k}
              onLoad={k === "studio" ? syncStudioControls : undefined}
              src={k === "studio" ? "/studio.html" : "/workshop/index.html"}
              title={editors[k]}
              allow="fullscreen; clipboard-read; clipboard-write; camera; serial; usb"
            />
          )}
        </div>
      ))}
      {lesson?.src === page && !mini && (
        <div className="lessonBox">
          <div className="pwRow">
            <b>
              {lesson.title} · {step + 1}/3
            </b>
            <button
              className="pwSquare"
              title="Hide instructions"
              onClick={() => minimize(true)}
            >
              <X size={17} />
            </button>
          </div>
          <p>{lesson.steps[step]}</p>
          <div className="pwRow">
            <button disabled={step === 0} onClick={() => advance(step - 1)}>
              Previous
            </button>
            <button
              className="pwBlue"
              onClick={() => (step === 2 ? teach(null) : advance(step + 1))}
            >
              {step === 2 ? "Finish" : "Next"} <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}
      {busy && (
        <div className="pwWorking">
          <LoaderCircle /> {busy}
          <button onClick={() => back()}>Home</button>
        </div>
      )}
      {notice && <output>{notice}</output>}
      {modal && (
        <Frame title={popups[modal]} close={close} variant={modal}>
          {modal === "tools" && (
            <>
              <label className="search">
                <Search size={18} />
                <input
                  placeholder="Find a workspace or tool"
                  autoFocus={!window.matchMedia("(pointer: coarse)").matches}
                  value={query}
                  aria-label="Search all tools"
                  onChange={(e) => { search(e.target.value); selectToolCategory("all"); }}
                />
              </label>
              <div className="pwToolFilters" role="group" aria-label="Tool categories">
                {toolCategories.map((category) => (
                  <button key={category.id} aria-pressed={toolCategory === category.id}
                    onClick={() => selectToolCategory(category.id)}>{category.label}</button>
                ))}
              </div>
              <p className="pwToolCount" role="status">{matchedTools.length} {matchedTools.length === 1 ? 'tool' : 'tools'}</p>
              <div className="pwTools">
                {matchedTools.map(([k, t, d, I]) => (
                    <button key={k} onClick={() => launch(k)}>
                      <I />
                      <div>
                        {t}
                        <small>{d}</small>
                      </div>
                      <ChevronRight />
                    </button>
                  ))}
                {!matchedTools.length && <div className="pwNothing">
                  No matching tools. Try “sketch” or “print”, or choose All tools.
                </div>}
              </div>
            </>
          )}
          {modal === "error" && (
            <>
              <p>{error}</p>
              <button className="pwBlue" onClick={close}>
                Dismiss
              </button>
            </>
          )}
          {modal === "guide" && (
            <>
              <h3>1. Start a design</h3>
              <p>
                Use Design studio to make parts with shapes and sketches. CAD
                workshop adds feature history, sculpting, architecture, CAM and
                specialist tools. Search tools to begin a new project.
              </p>
              <h3>2. Keep the original</h3>
              <p>
                Use My designs to reopen projects on this device. Download a
                native copy to keep your history and editable objects. Export
                inside specialist tools before closing them.
              </p>
              <h3>3. Move between tools</h3>
              <p>
                Use Send to for a copy. STEP preserves supported solid geometry.
                3MF carries meshes and colors. Your original features stay in
                the source design. Review print files in a slicer and verify CAM
                output before machining.
              </p>
              <button className="pwBlue" onClick={() => back("learn")}>
                Open lessons
                <ArrowRight />
              </button>
              <p>
                <a href="./licenses.html" target="_blank" rel="noreferrer">
                  Licenses & source
                </a>
              </p>
              <small>Free software under the GNU AGPL, version 3.</small>
            </>
          )}
          {modal === "install" && (
            <>
              <p>
                Install this workspace from your browser on a secure connection.
                Let the first load finish online. Open each workspace while
                connected to cache its extra resources.
              </p>
              {install && (
                <button
                  className="pwBlue"
                  onClick={async () => {
                    await install.prompt();
                    setInstall(null);
                    close();
                  }}
                >
                  Install Partwise
                </button>
              )}
              <h3>iPhone and iPad</h3>
              <p>In Safari, choose Share → Add to Home Screen.</p>
              <h3>Android and desktop</h3>
              <p>
                Use Install app in Chrome or Edge. On recent macOS, Safari also
                offers Add to Dock.
              </p>
              <p>
                {offline} · Downloads and server integrations need a supported
                browser or service.
              </p>
            </>
          )}
          {["download", "send"].includes(modal) && (
            <>
              {modal === "send" && (
                <div className="pwBar">
                  {spaces
                    .filter(([p]) => p !== page)
                    .map(([p, t, I]) => (
                      <button
                        key={p}
                        className={p === target ? "pwBlue" : "pwOutline"}
                        onClick={() => {
                          destination(p);
                          format("3mf");
                        }}
                      >
                        <I />
                        {t}
                      </button>
                    ))}
                </div>
              )}
              <p>
                {modal === "send"
                  ? "The source design stays in its workspace. This creates a separate copy."
                  : "Keep a copy of your current design on this device."}
              </p>
              {[
                ...(modal === "download" && page !== "print"
                  ? [
                      [
                        "native",
                        "Editable project",
                        page === "lab" ? "Workshop JSON" : "Design studio LYL",
                      ],
                    ]
                  : []),
                ["3mf", "3MF", "Triangle meshes and colors"],
                ...(page === "print" && window.partwisePrint?.parts
                  ? [
                      [
                        "parts",
                        "3MF parts",
                        "Split assembly without loose pins",
                      ],
                    ]
                  : []),
                ...(page !== "print" && target !== "print"
                  ? [["step", "STEP", "Exact geometry for supported solids"]]
                  : []),
                ["stl", "STL", "Geometry only, in millimeters"],
              ]
                .filter(([key]) => !signOpen || key === "3mf")
                .map(([key, t, d]) => (
                  <button
                    className={"pwFormat " + (key === fmt ? "picked" : "")}
                    key={key}
                    onClick={() => format(key)}
                  >
                    <FileBox />
                    <div>
                      {t}
                      <small>{d}</small>
                    </div>
                    {key === fmt && <Check />}
                  </button>
                ))}
              <button className="pwBlue" onClick={() => transfer(target, fmt)}>
                {target ? "Send to " + editors[target] : "Download"}
                <ArrowRight />
              </button>
            </>
          )}
        </Frame>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<Shell />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("/sw.js")
    .catch((e) => console.warn("Offline use needs HTTPS", e));
