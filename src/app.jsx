import { stl, assemblyBytes } from "./io";
import React, { useState as state, useRef, useEffect, useMemo } from "react";
import { createRoot } from "react-dom/client";
import { gunzipSync, strFromU8 } from "fflate";
import {
  Undo2,
  Redo2,
  ChevronDown,
  CloudCheck,
  Check,
  Download,
  Upload,
  Box,
  Boxes,
  Plus,
  ArrowRight,
  Link2,
  Link2Off,
  RotateCcw,
  Printer,
  Info,
  CircleHelp,
  Ellipsis,
  X,
  ArrowLeft,
  BookOpen,
  Search,
  Palette,
  Grid2X2,
  WandSparkles,
  LoaderCircle,
  Eye,
  EyeOff,
  ShieldCheck,
  FileBox,
  Rotate3D,
  CheckCircle2,
} from "lucide-react";
import "./style.css";
import Viewport, { Icon } from "./View";
import { PRINTER_PRESETS } from "./lib/printerPresets.generated";
import { loadModel, saveParts } from "./io";
import { demo, scaled, plan, V, axes, round, clamp, normalize } from "./mesh";
import { store } from "./storage";
const printers = PRINTER_PRESETS.filter((p) => !p.round && p.height > 0);
const defaultPrinter = printers.find((p) => p.id === "bambu-lab-a1");
const defaults = {
  fitColors: true,
  mode: "auto",
  margin: 5,
  smart: true,
  pins: true,
  diameter: 6,
  length: 20,
  clearance: 0.4,
  counts: [1, 1, 2],
  shift: [0, 0, 0],
  merge: [],
  depth: 0,
  shrink: 0,
  separateInserts: false,
};
const dimsText = (d) => d.map((n) => round(n)).join(" × ") + " mm";
const swap = (arr, i, val) => arr.map((v, j) => (i === j ? val : v));
function NumberBox({
  value,
  change,
  min = 0.1,
  max = 10000,
  label,
  suffix,
  prefix,
}) {
  const [v, set] = state(String(round(value)));
  useEffect(() => set(String(round(value))), [value]);
  return (
    <label className="number">
      {prefix}
      <input
        aria-label={label}
        type="number"
        step="any"
        inputMode="decimal"
        min={min}
        max={max}
        value={v}
        onFocus={(e) => e.target.select()}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.target.blur();
        }}
        onBlur={() => {
          let num = v === "" ? value : clamp(Number(v), min, max);
          if (num !== round(value)) change(num);
          set(String(round(num)));
        }}
      />
      {suffix}
    </label>
  );
}
function XYZ({ values, onChange, label = "Size", min, max }) {
  return (
    <div className="xyz">
      {axes.map((a, i) => (
        <NumberBox
          key={a}
          label={label + " " + a}
          value={values[i]}
          min={min}
          max={max}
          change={(n) => onChange(swap(values, i, n), i)}
          prefix={<b className={"letter l" + i}>{a}</b>}
        />
      ))}
    </div>
  );
}
function Range({ value, min = 0, max = 100, label, change }) {
  return (
    <input
      className="slider"
      type="range"
      aria-label={label}
      min={min}
      max={max}
      step="1"
      value={value}
      onChange={(e) => change(+e.target.value)}
      style={{
        "--progress": clamp(((value - min) * 100) / (max - min), 0, 100) + "%",
      }}
    />
  );
}
function Modal({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
    return () => ref.current?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <article>
        <div className="row">
          <h2>{title}</h2>
          <Icon label="Close" icon={X} onClick={close} />
        </div>
        {children}
      </article>
    </dialog>
  );
}
function PrinterPicker({ printer, pick }) {
  const [q, query] = state(""),
    [custom, set] = state([printer.width, printer.depth, printer.height]);
  return (
    <>
      <label className="search">
        <Search size={17} />
        <input
          placeholder="Search printers"
          aria-label="Search printers"
          value={q}
          onChange={(e) => query(e.target.value)}
        />
      </label>
      <div className="choices">
        {printers
          .filter((p) =>
            (p.vendor + " " + p.model).toLowerCase().includes(q.toLowerCase()),
          )
          .map((p) => (
            <button key={p.id} onClick={() => pick(p)}>
              <span>
                {p.vendor} {p.model}
                <small>{dimsText([p.width, p.depth, p.height])}</small>
              </span>
              {p.id === printer.id && <Check size={18} />}
            </button>
          ))}
      </div>
      <h3>Custom build volume (mm)</h3>
      <XYZ values={custom} onChange={set} min={10} max={3000} label="Printer" />
      <button
        className="primary"
        onClick={() =>
          pick({
            vendor: "Custom",
            model: "printer",
            width: custom[0],
            depth: custom[1],
            height: custom[2],
          })
        }
      >
        Use custom size
      </button>
    </>
  );
}
function ShapeEditor({ apply, model }) {
  const [kind, k] = state("Box"),
    [size, s] = state([50, 50, 50]),
    [mode, m] = state("New"),
    [pos, p] = state([0, 0, model.dims[2]]),
    [color, c] = state("#ff6938");
  return (
    <>
      <div className="segment">
        {["New", "Add", "Subtract"].map((a) => (
          <button
            key={a}
            className={mode === a ? "chosen" : ""}
            onClick={() => m(a)}
          >
            {a}
          </button>
        ))}
      </div>
      <p>
        {mode === "New"
          ? "Start a model from a primitive. Undo restores your previous model."
          : "Place the center in millimeters from the middle of the current footprint. Z starts at the base."}
      </p>
      <div className="shapes">
        {["Box", "Cylinder", "Sphere", "Cone"].map((a, i) => (
          <button
            key={a}
            className={a === kind ? "chosen" : ""}
            onClick={() => k(a)}
          >
            <span className={"primitive p" + i} style={{ "--shade": color }} />
            {a}
          </button>
        ))}
      </div>
      <h3>Dimensions (mm)</h3>
      <XYZ label="Shape" values={size} onChange={s} />
      {mode !== "New" && (
        <>
          <h3>Center (mm)</h3>
          <XYZ label="Center" values={pos} onChange={p} min={-10000} />
        </>
      )}
      {mode !== "Subtract" && (
        <label className="row gap">
          Color{" "}
          <input
            type="color"
            value={color}
            onChange={(e) => c(e.target.value)}
          />
        </label>
      )}
      <button
        className="primary"
        onClick={() => apply({ kind, mode, size, color, pos })}
      >
        {mode === "New" ? "Create model" : mode + " shape"}
        <ArrowRight />
      </button>
    </>
  );
}
const title = ["Model setup", "Split settings", "Review parts"];
export default function Print() {
  const [doc, setDoc] = state(null),
    [step, go] = state(0),
    [result, finish] = state(null),
    [modal, open] = state(""),
    [error, err] = state(""),
    [busy, wait] = state(""),
    [locked, lock] = state(true),
    [full, expand] = state(false),
    [explode, spread] = state(55),
    [selected, focus] = state(null),
    [saved, status] = state(false),
    [message, notify] = state(""),
    [filament, material] = state("PLA"),
    [infill, fill] = state(15),
    [price, cost] = state(22);
  const history = useRef([]),
    future = useRef([]),
    job = useRef(),
    file = useRef(),
    panel = useRef(),
    prior = useRef(0),
    cancel = useRef(false);
  const { source, dims, name, printer, options: o } = doc || {};
  const model = useMemo(
    () => (doc ? scaled(source, dims) : null),
    [source, dims],
  );
  let bed = printer ? [printer.width, printer.depth, printer.height] : [];
  let layout, problem;
  try {
    if (doc) layout = plan(dims, bed, o);
  } catch (e) {
    problem = e.message;
  }
  const pieces = result?.pieces;
  function resetView() {
    finish(null);
    focus(null);
    if (step === 2) go(1);
  }
  function change(update, drag = false) {
    if (!drag || Date.now() - prior.current > 500) {
      history.current.push(doc);
      if (history.current.length > 32) history.current.shift();
    }
    prior.current = drag ? Date.now() : 0;
    future.current = [];
    setDoc({ ...doc, ...update });
    resetView();
  }
  function undo(redo = false) {
    prior.current = 0;
    let a = redo ? future : history,
      b = redo ? history : future;
    if (!a.current.length || busy) return;
    b.current.push(doc);
    setDoc(a.current.pop());
    resetView();
    open("");
  }
  function setOpt(patch) {
    change({ options: { ...o, ...patch } });
  }
  function newDoc(data, title, sample = false) {
    let next = {
      source: { ...data, sample, original: data.dims },
      dims: data.dims,
      name: title,
      printer: printer || defaultPrinter,
      options: defaults,
    };
    if (doc) change(next);
    else setDoc(next);
    go(0);
    open("");
    expand(false);
    lock(true);
  }
  function fail(e) {
    wait("");
    err(e.message || String(e));
    open("Problem");
  }
  async function example() {
    try {
      newDoc(await demo(), "Orbit Rocket", true);
    } catch (e) {
      fail(e);
    }
  }
  useEffect(() => {
    store()
      .then((d) => (d?.source ? setDoc(d) : example()))
      .catch(example);
  }, []);
  useEffect(() => {
    if (!doc) return;
    status(false);
    let done = false;
    const save = () =>
      store(doc)
        .then(() => {
          if (!done) status(true);
        })
        .catch(() => notify("Storage unavailable. Export to keep your work."));
    const delaying = Date.now() - prior.current < 100;
    const id = delaying ? setTimeout(save, 180) : null;
    if (!delaying) save();
    const flush = () => {
      if (delaying) {
        clearTimeout(id);
        save();
      }
    };
    window.addEventListener("pagehide", flush);
    return () => {
      done = true;
      clearTimeout(id);
      window.removeEventListener("pagehide", flush);
    };
  }, [doc]);
  useEffect(() => {
    if (message) {
      let id = setTimeout(() => notify(""), 3200);
      return () => clearTimeout(id);
    }
  }, [message]);
  useEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
  }, [step]);
  useEffect(() => {
    const key = (e) => {
      if (!doc || modal || e.target.tagName === "INPUT") return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undo(e.shiftKey);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  async function load(f) {
    if (!f || busy) return;
    open("");
    cancel.current = false;
    wait("Reading model…");
    try {
      let loaded = await loadModel(f);
      if (!cancel.current) newDoc(loaded, f.name.replace(/\.[^.]+$/, ""));
      wait("");
    } catch (e) {
      fail(e);
    }
  }
  function stop() {
    cancel.current = true;
    job.current?.terminate();
    wait("");
  }
  async function work(shape) {
    open("");
    wait(shape ? "Building solid…" : "Checking mesh…");
    cancel.current = false;
    try {
      let bodies;
      if (!shape && o.mode === "color" && source.sample)
        bodies = JSON.parse(
          strFromU8(
            gunzipSync(
              new Uint8Array(await (await fetch("./bodies.gz")).arrayBuffer()),
            ),
          ),
        );
      if (cancel.current) return;
      let w = (job.current = new Worker(
        new URL("./worker.js", import.meta.url),
        { type: "module" },
      ));
      w.onerror = () => {
        w.terminate();
        fail(
          Error(
            "The geometry worker stopped. Try a smaller file or simplify the model.",
          ),
        );
      };
      w.onmessage = ({ data }) => {
        if (data.progress) return wait(data.progress);
        w.terminate();
        wait("");
        if (data.error)
          return fail(
            Error(
              data.error.includes("Aborted")
                ? "The kernel could not complete this cut. Try reducing the number of colors or using a grid."
                : data.error,
            ),
          );
        if (shape)
          newDoc(data.result, shape.mode === "New" ? shape.kind : name);
        else {
          finish(data.result);
          spread(55);
          focus(null);
          go(2);
        }
      };
      w.postMessage({
        model,
        options: { ...o, base },
        bed,
        action: shape ? "shape" : "split",
        shape,
        bodies,
      });
    } catch (e) {
      fail(e);
    }
  }
  useEffect(() => {
    if (!doc) return;
    window.partwisePrint = {
      load: async (f) => {
        const data = await loadModel(f);
        newDoc(data, f.name.replace(/\.[^.]+$/, ""));
      },
      export: async (format, all = false) => {
        if (format === "stl") return new File([stl(model)], name + ".stl");
        const parts = all && pieces ? pieces : [model];
        return new File(
          [assemblyBytes(name, parts, source.filaments)],
          name + ".3mf",
        );
      },
      name,
      parts: pieces?.length,
    };
    return () => {
      delete window.partwisePrint;
    };
  });
  const close = () => open("");
  if (!doc)
    return <div className="loading">{error || "Opening Partwise…"}</div>;
  let counts = source.palette.map(() => 0);
  for (const i of source.ids) counts[i]++;
  let colors = [...new Set(source.palette.filter((c, i) => counts[i]))];
  let base = colors.includes(o.main)
    ? o.main
    : source.palette[counts.indexOf(Math.max(...counts))];
  let scale = (dims[2] / source.dims[2]) * 100;
  function resize(n, drag) {
    change({ dims: source.dims.map((x) => (x * n) / 100) }, drag);
  }
  function setDims(values, i) {
    change({
      dims: locked ? dims.map((x) => (x * values[i]) / dims[i]) : values,
    });
  }
  let fit = Math.min(...dims.map((x, i) => (bed[i] - o.margin) / x));
  function rotate(a) {
    const p = source.p.slice(),
      j = (a + 1) % 3,
      k = (a + 2) % 3;
    for (let i = 0; i < p.length; i += 3) {
      p[i + j] = -source.p[i + k];
      p[i + k] = source.p[i + j];
    }
    let next = normalize({ ...source, sample: false, p }),
      d = dims.slice();
    [d[j], d[k]] = [d[k], d[j]];
    change({ source: next, dims: d });
  }
  let mass = pieces
    ? (pieces
        .concat(result.pins)
        .reduce(
          (total, m) =>
            total +
            Math.min(
              m.volume,
              m.area * 1.2 + ((m.volume - m.area * 1.2) * infill) / 100,
            ),
          0,
        ) *
        { PLA: 1.24, PETG: 1.27, ABS: 1.04 }[filament]) /
      1000
    : 0;
  const count = pieces?.length;
  function save(format, original = false) {
    const group = original ? [model] : pieces || [model];
    const summary = [
      name,
      printer.vendor + " " + printer.model,
      dimsText(bed),
      "Keep the original assembly coordinates in your slicer for alignment. Arrange parts on separate plates to print. Check support and orientation. Test one joint first.",
      ...group.map((m) => m.name + " — " + dimsText(m.dims)),
      ...(result?.joins || []).map(
        (j, i) =>
          "Pin " +
          (i + 1) +
          " joins parts " +
          j.between.join(" and ") +
          " along " +
          j.axis +
          " at " +
          j.xyz.join(", ") +
          " mm",
      ),
      ...(result?.warnings || []),
      "Estimated " +
        Math.round(mass) +
        " g of " +
        filament +
        " at " +
        infill +
        "% infill.",
    ].join("\n");
    try {
      saveParts(
        name,
        group,
        format,
        summary,
        original ? [] : result?.pins,
        source.filaments,
      );
      close();
      notify("Export prepared");
    } catch (e) {
      fail(e);
    }
  }
  function next() {
    if (step === 0) go(1);
    else if (step === 1) work();
    else open("Export");
  }
  function goto(i) {
    if (i === 2 && !result) {
      if (!problem) work();
      else go(1);
    } else go(i);
  }
  const opt = o.mode === "color",
    openFile = () => file.current.click();
  return (
    <div className={"app " + (full ? "full" : "")}>
      <input
        hidden
        ref={file}
        type="file"
        accept=".obj,.stl,.3mf"
        onChange={(e) => {
          load(e.target.files[0]);
          e.target.value = "";
        }}
      />
      <header>
        <div className="brand">
          <img src="./logo.svg" />
          Partwise
        </div>
        <div className="project">
          <button onClick={() => open("Project")}>
            <span>{name}</span>
            <ChevronDown size={15} />
          </button>
          {saved && (
            <CloudCheck
              size={18}
              aria-label="Saved on this device"
              title="Saved on this device"
            />
          )}
        </div>
        <nav>
          {["Model", "Split", "Review"].map((s, i) => (
            <React.Fragment key={s}>
              {i > 0 && <i />}
              <button
                onClick={() => goto(i)}
                aria-current={step === i ? "step" : undefined}
                className={step === i ? "current" : step > i ? "done" : ""}
              >
                <span>{step > i ? <Check size={14} /> : i + 1}</span>
                {s}
              </button>
            </React.Fragment>
          ))}
        </nav>
        <div className="actions">
          <Icon
            label="Undo"
            icon={Undo2}
            disabled={!history.current.length}
            onClick={() => undo()}
          />
          <Icon
            label="Redo"
            icon={Redo2}
            disabled={!future.current.length}
            onClick={() => undo(true)}
          />
          <hr />
          <Icon label="Help" icon={CircleHelp} onClick={() => open("Guide")} />
          <button
            aria-label="Export"
            className="export"
            onClick={() => open("Export")}
          >
            <Download size={17} />
            Export
          </button>
        </div>
      </header>
      <Viewport
        model={model}
        pieces={step === 2 ? pieces : null}
        cuts={step === 1 && !opt ? layout?.cuts : null}
        explode={explode}
        selected={selected}
        full={full}
        setFull={expand}
        onFile={load}
      />
      <aside>
        <section ref={panel}>
          <div className="heading row">
            <h1>{title[step]}</h1>
            <button className="guide" onClick={() => open("Guide")}>
              <BookOpen size={15} />
              Guide
            </button>
          </div>
          {step === 0 && (
            <>
              <div className="modelRow">
                <div className="thumb">
                  {source.sample ? (
                    <img src="./thumb.png" alt="" />
                  ) : (
                    <Boxes size={29} />
                  )}
                </div>
                <div className="meta">
                  <strong>{name}</strong>
                  <small>
                    {(source.t.length / 3).toLocaleString("en-US")} triangles
                  </small>
                </div>
                <Icon
                  label="Model options"
                  icon={Ellipsis}
                  onClick={() => open("Project")}
                />
              </div>
              <div className="pair">
                <button onClick={openFile}>
                  <Upload />
                  Import model
                </button>
                <button onClick={() => open("Shape")}>
                  <Plus />
                  Add shape
                </button>
              </div>
              {source.warning && <div className="alert">{source.warning}</div>}
              <hr />
              <div className="row">
                <h3>Dimensions</h3>
                <div className="unit">
                  mm{" "}
                  <button
                    className={locked ? "linked" : ""}
                    onClick={() => lock(!locked)}
                    aria-label={
                      locked ? "Unlock proportions" : "Lock proportions"
                    }
                    title={locked ? "Unlock proportions" : "Lock proportions"}
                  >
                    {locked ? <Link2 size={16} /> : <Link2Off size={16} />}
                  </button>
                </div>
              </div>
              <XYZ values={dims} onChange={setDims} />
              <div className="scale">
                <label>{locked ? "Scale" : "Z scale"}</label>
                <Range
                  label="Scale"
                  min={1}
                  max={200}
                  value={scale}
                  change={(n) =>
                    locked
                      ? resize(n, true)
                      : change(
                          { dims: swap(dims, 2, (n * source.dims[2]) / 100) },
                          true,
                        )
                  }
                />
                <NumberBox
                  label="Scale percent"
                  min={0.1}
                  max={10000}
                  value={scale}
                  change={(n) =>
                    locked
                      ? resize(n)
                      : setDims(swap(dims, 2, (n * source.dims[2]) / 100), 2)
                  }
                  suffix="%"
                />
                <Icon
                  icon={RotateCcw}
                  label="Reset size"
                  onClick={() => resize(100)}
                />
              </div>
              <hr />
              <h3>Printer</h3>
              <button className="printer" onClick={() => open("Printer")}>
                <Printer size={23} />
                <div className="meta">
                  <strong>
                    {printer.vendor} {printer.model}
                  </strong>
                  <small>{dimsText(bed)}</small>
                </div>
                <ChevronDown size={16} />
              </button>
              <div className={"notice " + (fit >= 0.99999 ? "ok" : "")}>
                {fit >= 0.99999 ? <CheckCircle2 /> : <Info />}
                <div>
                  <strong>
                    {fit >= 0.99999 ? "Fits your printer" : "Split required"}
                  </strong>
                  <p>
                    {fit >= 0.99999
                      ? "Continue to keep one piece or choose a custom split."
                      : "This model exceeds your build volume. We’ll split it into printable parts."}
                  </p>
                  {fit < 0.99999 && fit > 0 && (
                    <button
                      onClick={() => change({ dims: dims.map((x) => x * fit) })}
                    >
                      Scale to fit
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <p>
                Choose how to divide your model for the {printer.vendor}{" "}
                {printer.model}.
              </p>
              {["auto", "manual", "color"].map((mode, i) => {
                let I = [WandSparkles, Grid2X2, Palette][i];
                return (
                  <button
                    key={mode}
                    disabled={i === 2 && colors.length < 2}
                    className={"method " + (mode === o.mode ? "chosen" : "")}
                    onClick={() => setOpt({ mode })}
                  >
                    <I />
                    <div>
                      <strong>
                        {["Auto split", "Custom grid", "By color"][i]}
                      </strong>
                      <small>
                        {
                          [
                            "Fit each part to your printer",
                            "Set cuts along X, Y and Z",
                            colors.length > 1
                              ? "Separate colored regions"
                              : "Requires a multicolor 3MF",
                          ][i]
                        }
                      </small>
                    </div>
                    <i />
                  </button>
                );
              })}
              {o.mode === "manual" &&
                axes.map((a, i) => (
                  <div className="adjust" key={a}>
                    <div className="row">
                      <b className={"letter l" + i}>{a}</b>
                      <span>Sections</span>
                      <NumberBox
                        value={o.counts[i]}
                        change={(n) =>
                          setOpt({ counts: swap(o.counts, i, Math.round(n)) })
                        }
                        label={a + " sections"}
                        min={1}
                        max={16}
                      />
                    </div>
                    {o.counts[i] > 1 && (
                      <div className="row">
                        Offset{" "}
                        <Range
                          value={o.shift[i]}
                          min={-80}
                          max={80}
                          label={a + " offset"}
                          change={(v) => setOpt({ shift: swap(o.shift, i, v) })}
                        />
                        {o.shift[i]}%
                      </div>
                    )}
                  </div>
                ))}
              {opt ? (
                <>
                  <label className="row check gap">
                    Split oversized groups to fit
                    <input
                      type="checkbox"
                      checked={o.fitColors}
                      onChange={(e) => setOpt({ fitColors: e.target.checked })}
                    />
                  </label>
                  <h3>Insert fit</h3>
                  <label className="row gap">
                    Main body
                    <select
                      aria-label="Main body color"
                      value={base}
                      onChange={(e) =>
                        setOpt({
                          main: e.target.value,
                          merge: o.merge.filter(
                            (color) => color !== e.target.value,
                          ),
                        })
                      }
                    >
                      {colors.map((c) => (
                        <option value={c} key={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="row check">
                    Separate loose inserts
                    <input
                      type="checkbox"
                      checked={!!o.separateInserts}
                      onChange={(e) =>
                        setOpt({ separateInserts: e.target.checked })
                      }
                    />
                  </label>
                  <div className="row gap">
                    Shrink inserts
                    <NumberBox
                      label="Insert shrink"
                      min={0}
                      max={5}
                      suffix="%"
                      value={o.shrink ?? 0}
                      change={(shrink) => setOpt({ shrink })}
                    />
                  </div>
                  <p>
                    Use 0% for an exact split. At 1%, a 20 mm insert becomes
                    19.8 mm. Test the fit before printing the set.
                  </p>
                  <h3>Color groups</h3>
                  <p>
                    Uncheck small details to merge them with the main color.
                  </p>
                  {colors.map((c) => (
                    <label className="colorRow" key={c}>
                      <span style={{ background: c }} />
                      {c}
                      {c === base ? " · Main" : ""}
                      <input
                        type="checkbox"
                        disabled={c === base}
                        checked={!o.merge.includes(c)}
                        onChange={(e) =>
                          setOpt({
                            merge: e.target.checked
                              ? o.merge.filter((v) => v !== c)
                              : [...o.merge, c],
                          })
                        }
                      />
                    </label>
                  ))}
                  {!source.sample && (
                    <div className="row gap">
                      Depth (0 for auto)
                      <NumberBox
                        label="Depth"
                        value={o.depth}
                        min={0}
                        max={500}
                        suffix="mm"
                        change={(depth) => setOpt({ depth })}
                      />
                    </div>
                  )}
                </>
              ) : (
                <>
                  <hr />
                  {o.mode === "auto" && (
                    <label className="row check">
                      Prefer smaller cut faces
                      <input
                        type="checkbox"
                        checked={o.smart}
                        onChange={(e) => setOpt({ smart: e.target.checked })}
                      />
                    </label>
                  )}
                  <label className="row check">
                    Alignment pins
                    <input
                      type="checkbox"
                      checked={o.pins}
                      onChange={(e) => setOpt({ pins: e.target.checked })}
                    />
                  </label>
                  <details>
                    <summary>Advanced settings</summary>
                    {[
                      ["margin", "Bed margin", 0, 50],
                      ...(o.pins
                        ? [
                            ["diameter", "Pin diameter", 2, 25],
                            ["length", "Pin length", 4, 60],
                            ["clearance", "Diameter clearance", 0, 2],
                          ]
                        : []),
                    ].map(([key, label, min, max]) => (
                      <div className="row gap" key={key}>
                        {label}
                        <NumberBox
                          label={label}
                          value={o[key]}
                          min={min}
                          max={max}
                          suffix="mm"
                          change={(n) => setOpt({ [key]: n })}
                        />
                      </div>
                    ))}
                  </details>
                  {layout && (
                    <div className="notice">
                      <Info />
                      <p>
                        {layout.total === 1
                          ? o.mode === "manual"
                            ? "No cuts selected. Increase a section count to split."
                            : "This model fits in one piece. Choose Custom grid to add cuts."
                          : layout.total +
                            " planned cells. " +
                            (o.smart && o.mode === "auto"
                              ? "Cut positions may adjust to use less glue."
                              : "Empty cells are skipped.")}
                      </p>
                    </div>
                  )}
                </>
              )}
              {problem && <div className="alert">{problem}</div>}
            </>
          )}
          {step === 2 && result && (
            <>
              <div
                className={"notice " + (result.warnings.length ? "warn" : "ok")}
              >
                <ShieldCheck />
                <div>
                  <strong>
                    {count} {count === 1 ? "part" : "parts"} ·{" "}
                    {result.pins.length} pins
                  </strong>
                  <p>
                    {result.warnings.join(" ") ||
                      "Volume checked. All parts fit the selected build volume."}
                  </p>
                </div>
              </div>
              <div className="row gap">
                Exploded view{" "}
                <Range value={explode} label="Exploded view" change={spread} />
                {explode}%
              </div>
              <h3>Parts</h3>
              <p>Select a part to inspect it on its own.</p>
              {pieces.map((m, i) => (
                <button
                  key={i}
                  className={"part " + (selected === i ? "chosen" : "")}
                  onClick={() => focus(selected === i ? null : i)}
                >
                  {m.palette.length === 1 ? (
                    <i className="chip" style={{ background: m.palette[0] }} />
                  ) : (
                    <Box color={m.fits ? "#3675ed" : "#cd680f"} />
                  )}
                  <div className="meta">
                    <strong>
                      {m.name}
                      {m.fits ? null : " · Oversized"}
                    </strong>
                    <small>{dimsText(m.dims)}</small>
                  </div>
                  {selected === i ? <EyeOff /> : <Eye />}
                </button>
              ))}
              {selected !== null && (
                <button
                  className="secondary gap"
                  onClick={() =>
                    saveParts(
                      name + "-" + pieces[selected].name,
                      [pieces[selected]],
                      "stl",
                      "",
                    )
                  }
                >
                  <Download size={16} />
                  Save selected STL
                </button>
              )}
              {result.joins.length > 0 && (
                <details>
                  <summary>Pin placement</summary>
                  {result.joins.map((j, i) => (
                    <p key={i}>
                      Pin {i + 1} joins parts {j.between.join(" and ")} along{" "}
                      {j.axis} at {j.xyz.join(", ")} mm.
                    </p>
                  ))}
                </details>
              )}
              <hr />
              <h3>Material estimate</h3>
              <div className="row gap">
                <select
                  aria-label="Material"
                  value={filament}
                  onChange={(e) => material(e.target.value)}
                >
                  {["PLA", "PETG", "ABS"].map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
                <b>
                  {Math.round(mass)} g · ${((mass * price) / 1000).toFixed(2)}
                </b>
              </div>
              <details>
                <summary>Estimate settings</summary>
                <div className="row gap">
                  Infill
                  <NumberBox
                    label="Infill"
                    value={infill}
                    change={fill}
                    min={0}
                    max={100}
                    suffix="%"
                  />
                </div>
                <div className="row gap">
                  Price per kg
                  <NumberBox
                    label="Price"
                    value={price}
                    change={cost}
                    min={0}
                    prefix="$"
                  />
                </div>
                <p>
                  Approximation with 1.2 mm walls. Supports and waste excluded.
                </p>
              </details>
            </>
          )}
        </section>
        <footer>
          {step > 0 && (
            <Icon
              icon={ArrowLeft}
              label="Back"
              onClick={() => goto(step - 1)}
            />
          )}
          <button
            className="primary"
            disabled={step === 1 && !!problem}
            onClick={next}
          >
            {["Continue to split", "Generate parts", "Export parts"][step]}
            {step === 2 ? <Download /> : <ArrowRight />}
          </button>
        </footer>
      </aside>
      {message && <output>{message}</output>}
      {busy && (
        <Modal title={busy} close={stop}>
          <div className="spinner">
            <LoaderCircle size={32} />
          </div>
          <button className="secondary" onClick={stop}>
            Cancel
          </button>
        </Modal>
      )}
      {modal && (
        <Modal
          key={modal}
          close={close}
          title={
            {
              Shape: "Shape builder",
              Printer: "Select printer",
              Project: "Model options",
              Guide: "Partwise guide",
              Problem: "Couldn’t complete this step",
              Export: "Export model",
            }[modal]
          }
        >
          {modal === "Printer" && (
            <PrinterPicker
              printer={printer}
              pick={(p) => {
                change({ printer: p });
                close();
              }}
            />
          )}
          {modal === "Shape" && <ShapeEditor model={model} apply={work} />}
          {modal === "Project" && (
            <>
              <h3>Project name</h3>
              <input
                className="name"
                aria-label="Project name"
                defaultValue={name}
                maxLength={60}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.target.blur();
                }}
                onBlur={(e) => {
                  let n = e.target.value.trim();
                  if (n && n !== name) change({ name: n });
                }}
              />
              <h3>Rotate 90°</h3>
              <div className="pair">
                {axes.map((a, i) => (
                  <button
                    key={a}
                    onClick={() => {
                      rotate(i);
                      close();
                    }}
                  >
                    <Rotate3D />
                    {a}
                  </button>
                ))}
              </div>
              <h3>Model colors</h3>
              <div className="swatches">
                {source.palette.map(
                  (c, i) =>
                    counts[i] && (
                      <input
                        key={i}
                        type="color"
                        aria-label={"Color " + (i + 1)}
                        value={c}
                        onChange={(e) =>
                          change({
                            source: {
                              ...source,
                              filaments: {},
                              palette: swap(source.palette, i, e.target.value),
                            },
                            options: {
                              ...o,
                              merge: [],
                              main: undefined,
                              mode: "auto",
                            },
                          })
                        }
                      />
                    ),
                )}
              </div>
              <hr />
              <button className="option" onClick={example}>
                <Box />
                Restore sample rocket
              </button>
              <button className="option" onClick={openFile}>
                <Upload />
                Open STL, OBJ or 3MF
              </button>
              <p>
                Changes save on this device. Opening a file replaces the current
                model. Undo restores it during this session.
              </p>
            </>
          )}
          {modal === "Problem" && (
            <>
              <p>{error}</p>
              <button className="primary" onClick={close}>
                Got it
              </button>
            </>
          )}
          {modal === "Guide" && (
            <>
              <h3>1 · Set up your model</h3>
              <p>
                Try the rocket, import an STL, OBJ or 3MF, or create a solid
                with Add shape. STL and OBJ use millimeters and Z up. Pick your
                printer and check the size. Use Model options to rotate or
                recolor.
              </p>
              <h3>2 · Plan the cuts</h3>
              <p>
                Auto split uses the printer size minus a margin. Custom grid
                gives you control over each axis. By color makes separate solids
                from supported colored surfaces. It can take several minutes.
                Inspect fine details.
              </p>
              <h3>3 · Check and export</h3>
              <p>
                Separate the preview with the slider. Inspect each part. Print
                one joint as a test before committing to the full model. Open
                your files in a slicer to orient parts, add supports and prepare
                G-code.
              </p>
              <details>
                <summary>Controls and installation</summary>
                <p>
                  Drag to orbit, pinch to zoom and use two fingers to pan. A
                  mouse wheel zooms. F resets the camera. Use Ctrl or ⌘ Z to
                  undo.
                </p>
                <p>
                  After the first load, use your browser’s Install option or
                  Share → Add to Home Screen on iPhone and iPad. Models stay
                  local.
                </p>
              </details>
              <p>
                Independent AGPLv3 app with code from Layerling and bigprint.{" "}
                <a href="./source.zip" download>
                  Source and licenses
                </a>{" "}
                ·{" "}
                <a href="./analysis.html" target="_blank" rel="noreferrer">
                  Project analysis
                </a>
              </p>
            </>
          )}
          {modal === "Export" && (
            <>
              <p>
                {pieces
                  ? "Export all " +
                    count +
                    " parts and " +
                    result.pins.length +
                    " alignment pins."
                  : "Export the current model or continue to Split to create parts."}
              </p>
              {pieces && (
                <button className="option" onClick={() => save("zip")}>
                  <Boxes />
                  <div>
                    STL bundle (.zip)
                    <small>Individual solids and assembly notes</small>
                  </div>
                </button>
              )}
              <button className="option" onClick={() => save("3mf")}>
                <FileBox />
                <div>
                  3MF {pieces ? "assembly" : "model"}
                  <small>Preserve colors and positions</small>
                </div>
              </button>
              <button className="option" onClick={() => save("stl", true)}>
                <Box />
                <div>
                  Single STL<small>Full model without cuts or colors</small>
                </div>
              </button>
              {pieces && (
                <p>
                  Arrange parts on build plates in your slicer. Check
                  orientation, supports and pin fit before printing.
                </p>
              )}
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
