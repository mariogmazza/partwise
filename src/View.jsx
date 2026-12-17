import React, { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import {
  Orbit,
  Hand,
  Grid2X2,
  Box,
  Minus,
  Plus,
  Scan,
  Maximize,
  Minimize,
  ChevronDown,
  Mouse,
  View,
} from "lucide-react";
import { V, axes, clamp, round } from "./mesh";

function drawModel(m) {
  const g = new T.BufferGeometry(),
    v = new Float32Array(m.t.length * 3),
    c = new Float32Array(v.length);
  const colors = m.palette.map((s) => new T.Color(s));
  for (let i = 0; i < m.t.length; i++) {
    const j = m.t[i] * 3,
      k = i * 3;
    v[k] = m.p[j];
    v[k + 1] = m.p[j + 1];
    v[k + 2] = m.p[j + 2];
    colors[m.ids[Math.floor(i / 3)]].toArray(c, k);
  }
  g.setAttribute("position", new T.BufferAttribute(v, 3));
  g.setAttribute("color", new T.BufferAttribute(c, 3));
  if (m.t.length < 240000) toCreasedNormals(g, 0.54);
  else g.computeVertexNormals();
  let material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.52,
    metalness: 0.075,
    side: T.DoubleSide,
  });
  // Cool rim light and a glossy visor on the demonstration rocket.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
   bool lens=distance(diffuseColor.rgb,vec3(.01764,.11697,.24228))<.001;
   if(lens)roughnessFactor=.17;`,
      )
      .replace(
        "#include <opaque_fragment>",
        `
    if(lens){
     vec3 ray=reflect(-normalize(vViewPosition),normal);
     outgoingLight*=.48+smoothstep(-.3,.9,ray.y);
     outgoingLight+=vec3(.34,.53,.69)*smoothstep(.01,.09,ray.y)*.45;
     float band=ray.y-ray.x*.42;
     outgoingLight+=vec3(.7,.84,1.)*smoothstep(.31,.39,band)*(1.-smoothstep(.55,.64,band))*(1.-smoothstep(-.2,.1,ray.x));
    }
    #include <opaque_fragment>`,
      );
  };
  const mesh = new T.Mesh(g, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
function gridFloor() {
  let mesh = new T.Mesh(
    new T.PlaneGeometry(8000, 8000),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `varying vec2 pos;void main(){pos=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 pos;
 float line(float n){vec2 c=pos/n;vec2 d=abs(fract(c-.5)-.5)/max(fwidth(c),vec2(.0001));return 1.-min(min(d.x,d.y),1.);}
 void main(){float opacity=.135*line(20.)+.065*line(100.);
 gl_FragColor=vec4(.48,.55,.64,opacity*(1.-smoothstep(220.,1070.,length(pos))));}`,
    }),
  );
  mesh.position.z = -0.4;
  mesh.renderOrder = -3;
  return mesh;
}
function shadow() {
  let c = document.createElement("canvas");
  c.width = c.height = 256;
  let ctx = c.getContext("2d"),
    gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [n, a] of [
    [0, 0.42],
    [0.38, 0.24],
    [0.65, 0.09],
    [1, 0],
  ])
    gradient.addColorStop(n, "rgba(31,47,70," + a + ")");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  let plane = new T.Mesh(
    new T.PlaneGeometry(355, 326),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  plane.position.set(18, 9, -0.2);
  plane.renderOrder = -2;
  return plane;
}
function dispose(group) {
  group.traverse((x) => {
    x.geometry?.dispose();
    x.material?.map?.dispose();
    x.material?.dispose();
  });
  group.clear();
}
const directions = {
  Home: [0.65, -1, 0.47],
  Front: [0, -1, 0.00001],
  Right: [1, 0, 0.00001],
  Top: [0, -0.0001, 1],
  Back: [0, 1, 0.00001],
  Left: [-1, 0, 0.00001],
};
function makeScene(el, update) {
  let renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  el.append(renderer.domElement);
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 12000);
  cam.up.set(0, 0, 1);
  let ctrl = new OrbitControls(cam, renderer.domElement);
  ctrl.minZoom = 0.22;
  ctrl.maxZoom = 6;
  const world = new T.Group(),
    solids = new T.Group(),
    planes = new T.Group(),
    grid = gridFloor(),
    spot = shadow();
  let ambient = new T.HemisphereLight(0xf2f7ff, 0xc2c7d3, 1.69);
  ambient.position.set(0, 0, 1);
  const floor = new T.Mesh(
    new T.PlaneGeometry(1800, 1800),
    new T.ShadowMaterial({
      opacity: 0.095,
      color: 0x26354a,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  floor.position.z = -0.1;
  floor.renderOrder = -1;
  floor.receiveShadow = true;
  scene.add(floor, world, grid, spot, ambient);
  world.add(solids, planes);
  let light = (pos, c, i) => {
    let l = new T.DirectionalLight(c, i);
    l.position.set(...pos);
    scene.add(l);
    return l;
  };
  let key = light([-390, -480, 760], 0xfff6ea, 2.1);
  light([300, 360, 430], 0xfffefa, 2.4);
  light([390, -400, 250], 0xdbeaff, 0.47);
  key.castShadow = true;
  Object.assign(key.shadow.camera, {
    top: 400,
    bottom: -400,
    left: -400,
    right: 400,
    near: 5,
    far: 1800,
  });
  key.shadow.mapSize.set(1536, 1536);
  key.shadow.radius = 23;
  key.shadow.bias = -0.00038;
  key.shadow.normalBias = 1.2;
  let raf = 0;
  function render() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      renderer.render(scene, cam);
      const q = cam.quaternion.clone().invert();
      update({
        zoom: Math.round(cam.zoom * 100),
        axis: V.map((a) =>
          new T.Vector3(...V.map((i) => +(a === i))).applyQuaternion(q),
        ),
      });
    });
  }
  ctrl.addEventListener("change", render);
  let s = {
    floor,
    world,
    solids,
    grid,
    spot,
    planes,
    ctrl,
    cam,
    render,
    scale: 1,
    height: 160,
    width: 260,
  };
  function resize() {
    let w = el.clientWidth,
      h = el.clientHeight;
    if (!w || !h) return;
    let size = Math.max(482, (s.width * (w < 550 ? 1.25 : 1.55) * h) / w);
    cam.top = size / 2;
    cam.bottom = -cam.top;
    cam.right = (size * w) / h / 2;
    cam.left = -cam.right;
    cam.updateProjectionMatrix();
    renderer.setSize(w, h);
    render();
  }
  let obs = new ResizeObserver(resize);
  obs.observe(el);
  s.home = (side = "Home") => {
    ctrl.target.set(0, 0, s.height - 14);
    cam.position
      .set(...directions[side])
      .normalize()
      .multiplyScalar(1700)
      .add(ctrl.target);
    cam.zoom = 1;
    ctrl.update();
    resize();
  };
  s.zoom = (n) => {
    cam.zoom = clamp(n, 0.22, 6);
    cam.updateProjectionMatrix();
    render();
  };
  s.close = () => {
    obs.disconnect();
    ctrl.dispose();
    cancelAnimationFrame(raf);
    dispose(scene);
    key.shadow.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
  s.home();
  return s;
}
export function Icon({ icon: I, label, active, onClick, children, ...rest }) {
  return (
    <button
      type="button"
      className={"icon " + (active ? "active" : "")}
      aria-label={label}
      title={label}
      onClick={onClick}
      {...rest}
    >
      <I size={19} />
      {children}
    </button>
  );
}
export default function Viewport({
  model,
  pieces,
  explode,
  selected,
  cuts,
  full,
  setFull,
  onFile,
}) {
  const root = useRef(),
    scene = useRef();
  const [state, update] = useState({ zoom: 100, axis: [] }),
    [pan, setPan] = useState(false),
    [grid, setGrid] = useState(true),
    [wire, setWire] = useState(false),
    [views, setViews] = useState(false),
    [error, setError] = useState(false),
    [drag, setDrag] = useState(false);
  useEffect(() => {
    try {
      scene.current = makeScene(root.current, update);
      return scene.current.close;
    } catch (e) {
      console.error(e);
      setError(true);
    }
  }, []);
  useEffect(() => {
    let s = scene.current;
    if (!model || !s) return;
    dispose(s.solids);
    let dims = model.dims;
    s.scale = 320 / Math.max(...dims);
    s.world.scale.setScalar(s.scale);
    s.height = (dims[2] * s.scale) / 2;
    s.width = Math.max(dims[0], dims[1]) * s.scale;
    s.spot.scale.set(
      Math.max(0.2, (dims[0] * s.scale) / 210),
      Math.max(0.2, (dims[1] * s.scale) / 210),
      1,
    );
    for (let m of pieces || [model]) s.solids.add(drawModel(m));
    if (s.last !== model.t || s.split !== !!pieces) {
      s.home();
      s.last = model.t;
      s.split = !!pieces;
    }
    s.render();
  }, [model, pieces]);
  useEffect(() => {
    let s = scene.current;
    if (!s || !model) return;
    dispose(s.planes);
    if (cuts)
      cuts.forEach((list, a) =>
        list.forEach((pos) => {
          let dims = model.dims;
          let g = new T.PlaneGeometry(
            dims[a === 0 ? 2 : 0] * 1.17,
            dims[a === 1 ? 2 : 1] * 1.17,
          );
          let face = new T.Mesh(
            g,
            new T.MeshBasicMaterial({
              color: 0x3681fa,
              transparent: true,
              opacity: 0.24,
              side: T.DoubleSide,
              depthWrite: false,
            }),
          );
          face.add(
            new T.LineSegments(
              new T.EdgesGeometry(g),
              new T.LineBasicMaterial({ color: 0x1263ee }),
            ),
          );
          face.rotation.y = a === 0 ? Math.PI / 2 : 0;
          face.rotation.x = a === 1 ? Math.PI / 2 : 0;
          face.position.set(0, 0, dims[2] / 2);
          face.position.setComponent(a, pos);
          s.planes.add(face);
        }),
      );
    s.solids.children.forEach((mesh, i) => {
      mesh.material.wireframe = wire;
      mesh.visible = selected === null || !pieces || selected === i;
      if (pieces) {
        let m = pieces[i],
          f = explode / 100;
        let dir = new T.Vector3(...m.center);
        dir.z -= model.dims[2] / 2;
        if (dir.length() < 0.01 || (!m.cell && m.palette.length === 1))
          dir.set(Math.cos(i * 2.4), Math.sin(i * 2.4), (i % 3) - 1);
        mesh.position.copy(dir.normalize().multiplyScalar((f * 68) / s.scale));
      }
    });
    s.world.position.z = pieces ? explode * 0.69 : 0;
    s.world.scale.setScalar(s.scale * (pieces ? 1 - explode * 0.0034 : 1));
    s.floor.visible = !wire && !pieces;
    s.spot.visible = !wire;
    s.grid.visible = grid;
    s.ctrl.mouseButtons.LEFT = pan ? T.MOUSE.PAN : T.MOUSE.ROTATE;
    s.ctrl.touches.ONE = pan ? T.TOUCH.PAN : T.TOUCH.ROTATE;
    s.render();
  }, [model, pieces, explode, selected, cuts, wire, pan, grid]);
  useEffect(() => {
    const key = (e) => {
      if (e.target.tagName === "INPUT") return;
      if (e.key === "Escape") {
        setFull(false);
        setViews(false);
      }
      if (e.key === "f") scene.current?.home();
      if (e.key === "+" || e.key === "-")
        scene.current?.zoom((state.zoom / 100) * (e.key === "+" ? 1.2 : 0.83));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [state.zoom]);
  let sc = scene.current;
  return (
    <main
      className="viewport"
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        onFile(e.dataTransfer.files[0]);
      }}
    >
      <div
        className={"canvas " + (pan ? "pan" : "")}
        ref={root}
        onPointerDown={() => setViews(false)}
      />
      {drag && <div className="drop">Drop a model to open it</div>}
      {error && (
        <div className="glerror">
          The 3D view requires WebGL 2. Enable hardware acceleration and reload.
        </div>
      )}
      <div className="viewSelect">
        <button className="float" onClick={() => setViews(!views)}>
          <Box size={17} /> {"3D view"} <ChevronDown size={14} />
        </button>
        {views && (
          <div className="menu">
            {Object.keys(directions).map((name) => (
              <button
                key={name}
                onClick={() => {
                  sc?.home(name);
                  setViews(false);
                }}
              >
                {name}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="toolbox float">
        <Icon
          icon={Orbit}
          label="Orbit"
          active={!pan}
          onClick={() => setPan(false)}
        />
        <Icon
          icon={Hand}
          label="Pan"
          active={pan}
          onClick={() => setPan(true)}
        />
        <hr />
        <Icon
          icon={Grid2X2}
          label="Toggle grid"
          active={grid}
          onClick={() => setGrid(!grid)}
        />
        <Icon
          icon={View}
          label="Wireframe"
          active={wire}
          onClick={() => setWire(!wire)}
        />
        <hr />
        <Icon
          icon={full ? Minimize : Maximize}
          label={full ? "Exit full view" : "Full view"}
          onClick={() => setFull(!full)}
        />
      </div>
      <svg className="axes" viewBox="-52 -52 104 104" aria-label="View axes">
        {state.axis.map(({ x, y }, i) => (
          <g
            key={i}
            onClick={() => sc?.home(["Right", "Front", "Top"][i])}
            style={{ cursor: "pointer" }}
          >
            <path
              stroke={["#df5962", "#2eab7b", "#3982ed"][i]}
              strokeWidth="2.1"
              d={"M0 0L" + x * 35 + " " + -y * 35}
            />
            <circle
              cx={x * 35}
              cy={-y * 35}
              r="10"
              fill={["#df5962", "#2eab7b", "#3982ed"][i]}
            />
            <text
              textAnchor="middle"
              fill="white"
              fontSize="11"
              fontWeight="700"
              x={x * 35}
              y={-y * 35 + 4}
            >
              {axes[i]}
            </text>
          </g>
        ))}
        <circle r="4" fill="#929dac" />
      </svg>
      <div className="zoom float">
        <Icon
          icon={Minus}
          label="Zoom out"
          onClick={() => sc?.zoom(state.zoom / 125)}
        />
        <button onClick={() => sc?.zoom(1)}>{state.zoom}%</button>
        <Icon
          icon={Plus}
          label="Zoom in"
          onClick={() => sc?.zoom(state.zoom / 80)}
        />
        <hr />
        <Icon icon={Scan} label="Fit to view (F)" onClick={() => sc?.home()} />
      </div>
      <div className="hint">
        <Mouse size={15} /> Drag to orbit <b>·</b> Scroll to zoom
      </div>
    </main>
  );
}
