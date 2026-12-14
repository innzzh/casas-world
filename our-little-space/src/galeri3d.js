// Galeri Kenangan versi 3D (three.js). Dimuat terpisah (dynamic import) biar halaman utama tetap ringan.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

// Posisi bingkai di room.glb (satuan meter, sumbu model: x kiri-kanan, y kedalaman, z tinggi)
const SLOTS = [
  { x: -4.8, d: 3.0, side: "l" }, { x: 4.8, d: 3.0, side: "r" },
  { x: -4.8, d: 5.7, side: "l" }, { x: 4.8, d: 5.7, side: "r" },
  { x: -4.8, d: 8.4, side: "l" }, { x: 4.8, d: 8.4, side: "r" },
  { x: 0, d: 11.7, side: "b" },
];
export const PER_ROOM = SLOTS.length;
const FRAME_H = 2.05; // tinggi tengah bingkai
// area yang nggak bisa dilewatin pinguin (x1,x2,d1,d2)
const BLOCKS = [
  [-1.6, 1.6, 6.55, 7.7],   // sofa
  [-1.0, 1.0, 4.4, 5.6],    // meja
  [-1.6, 1.6, 10.45, 11.2], // konsol
  [-4.5, -3.3, 1.75, 2.65], // tanaman kiri
  [3.3, 4.5, 8.95, 9.85],   // tanaman kanan
];
const DIRS = ["front", "back", "right", "left"];

// Model disimpan sebagai glTF JSON (buffer base64). Dirakit jadi GLB di memori,
// biar nggak ada request "data:" yang suka diblokir sebagian browser/WebView.
async function loadRoom(url) {
  const res = await fetch(url); if (!res.ok) throw new Error("room " + res.status);
  const j = await res.json(); const buf = j.buffers[0];
  const b64 = buf.uri.slice(buf.uri.indexOf(",") + 1); const raw = atob(b64);
  const bin = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bin[i] = raw.charCodeAt(i);
  delete buf.uri; buf.byteLength = bin.length;
  let js = new TextEncoder().encode(JSON.stringify(j));
  const jl = Math.ceil(js.length / 4) * 4, bl = Math.ceil(bin.length / 4) * 4;
  const out = new Uint8Array(12 + 8 + jl + 8 + bl); const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true);
  dv.setUint32(12, jl, true); dv.setUint32(16, 0x4E4F534A, true); out.set(js, 20); for (let i = 20 + js.length; i < 20 + jl; i++) out[i] = 0x20;
  const o = 20 + jl; dv.setUint32(o, bl, true); dv.setUint32(o + 4, 0x004E4942, true); out.set(bin, o + 8);
  return new GLTFLoader().parseAsync(out.buffer, "");
}

export async function mountGallery(container, opts) {
  const { base = "./", onNear, onReady, onBack } = opts;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#1a1c3a");
  scene.fog = new THREE.Fog("#1a1c3a", 16, 30);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 80);

  scene.add(new THREE.HemisphereLight("#fff6ea", "#5a4a6e", 1.25));
  const sun = new THREE.DirectionalLight("#fff2dd", 1.1); sun.position.set(3, 8, 2); scene.add(sun);
  const warm = [[-4.4, 4.4], [-4.4, 8], [4.4, 4.4], [4.4, 8]];
  warm.forEach(([x, d]) => { const l = new THREE.PointLight("#ffd9a0", 2.2, 6, 1.6); l.position.set(x, 2.5, -d); scene.add(l); });

  // ruangan
  const room = new THREE.Group(); room.rotation.x = -Math.PI / 2; scene.add(room);
  const gltf = await loadRoom(base + "galeri/room.json");
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    if (/lamp_glow/.test(o.name)) { o.material = new THREE.MeshBasicMaterial({ color: "#fff1c4" }); }
    if (/window_glass/.test(o.name)) { o.material = new THREE.MeshBasicMaterial({ color: "#9fb4ff", transparent: true, opacity: .55 }); }
    if (o.material && o.material.isMeshStandardMaterial) { o.material.roughness = Math.max(.55, o.material.roughness ?? 1); o.material.metalness = 0; }
  });
  room.add(gltf.scene);

  // bingkai foto
  const texLoader = new THREE.TextureLoader(); texLoader.setCrossOrigin("anonymous");
  const plates = SLOTS.map((s, i) => {
    const w = s.side === "b" ? 2.1 : 1.1, h = s.side === "b" ? 1.1 : .8;
    const mat = new THREE.MeshBasicMaterial({ color: "#efe9df" });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(s.side === "b" ? 0 : s.x, FRAME_H + (s.side === "b" ? .1 : 0), -(s.side === "b" ? 11.68 : s.d));
    if (s.side === "l") m.rotation.y = Math.PI / 2;
    if (s.side === "r") m.rotation.y = -Math.PI / 2;
    m.userData = { slot: i, w, h };
    scene.add(m);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(w + .22, h + .22), new THREE.MeshBasicMaterial({ color: "#fff6d6", transparent: true, opacity: 0 }));
    glow.position.copy(m.position); glow.rotation.copy(m.rotation); glow.translateZ(-.005); scene.add(glow);
    m.userData.glow = glow;
    return m;
  });
  let photoIdx = []; let token = 0;
  function setPhotos(list) { // list: [{src, index}]
    const my = ++token; photoIdx = list.map(p => p ? p.index : -1);
    plates.forEach((m, i) => {
      const p = list[i];
      if (m.material.map) { m.material.map.dispose(); m.material.map = null; }
      m.material.color.set(p ? "#d9d3c8" : "#efe9df"); m.material.needsUpdate = true; m.visible = true;
      if (!p) return;
      texLoader.load(p.src, tex => {
        if (my !== token) { tex.dispose(); return; }
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
        const ia = tex.image.width / tex.image.height, fa = m.userData.w / m.userData.h;
        if (ia > fa) { tex.repeat.set(fa / ia, 1); tex.offset.set((1 - fa / ia) / 2, 0); } else { tex.repeat.set(1, ia / fa); tex.offset.set(0, (1 - ia / fa) / 2); }
        m.material.map = tex; m.material.color.set("#ffffff"); m.material.needsUpdate = true;
      }, undefined, () => { if (p.fallback && p.fallback !== p.src) texLoader.load(p.fallback, tex => { if (my !== token) return; tex.colorSpace = THREE.SRGBColorSpace; m.material.map = tex; m.material.color.set("#fff"); m.material.needsUpdate = true; }); });
    });
  }

  // pinguin (sprite 4 arah)
  const ptex = {}; DIRS.forEach(d => { ptex[d] = [0, 1, 2, 3].map(i => { const t = texLoader.load(`${base}galeri/pg_${d}_${i}.webp`); t.colorSpace = THREE.SRGBColorSpace; return t; }); });
  const pmat = new THREE.SpriteMaterial({ map: ptex.back[0], transparent: true });
  const peng = new THREE.Sprite(pmat); peng.scale.set(.95 * .79, .95, 1); peng.center.set(.5, 0); scene.add(peng);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(.32, 24), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: .25, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.scale.set(1, .6, 1); scene.add(shadow);

  const st = { x: 0, d: .9, dir: "back", f: 0, ft: 0, idle: 0, cx: 0, cd: -3.6, input: { x: 0, y: 0 }, keys: {}, near: -1 };
  const blocked = (x, d) => x < -4.45 || x > 4.45 || d < .5 || d > 11.25 || BLOCKS.some(([x1, x2, d1, d2]) => x > x1 - .28 && x < x2 + .28 && d > d1 - .28 && d < d2 + .28);

  function resize() { const w = container.clientWidth, h = container.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 78 : 55; camera.updateProjectionMatrix(); }
  resize(); const ro = new ResizeObserver(resize); ro.observe(container);

  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
  function pick(clientX, clientY) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(plates)[0];
    return hit ? photoIdx[hit.object.userData.slot] : -1;
  }

  let raf, last = performance.now(), running = true;
  const tick = now => {
    if (!running) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const k = st.keys;
    let ix = st.input.x + ((k.ArrowRight || k.d) ? 1 : 0) - ((k.ArrowLeft || k.a) ? 1 : 0);
    let iy = st.input.y + ((k.ArrowUp || k.w) ? 1 : 0) - ((k.ArrowDown || k.s) ? 1 : 0);
    ix = Math.max(-1, Math.min(1, ix)); iy = Math.max(-1, Math.min(1, iy));
    const moving = Math.abs(ix) > .12 || Math.abs(iy) > .12;
    if (moving) {
      const sp = 2.6 * dt; const nx = st.x + ix * sp, nd = st.d + iy * sp;
      if (!blocked(nx, st.d)) st.x = nx; if (!blocked(st.x, nd)) st.d = nd;
      st.dir = Math.abs(iy) >= Math.abs(ix) ? (iy > 0 ? "back" : "front") : (ix > 0 ? "right" : "left");
      st.ft += dt; if (st.ft > .1) { st.ft = 0; st.f = (st.f + 1) % 4; } st.idle = 0;
    } else { st.f = 0; st.idle += dt; if (st.idle > 4) st.dir = "front"; }
    pmat.map = ptex[st.dir][st.f];
    peng.position.set(st.x, 0, -st.d); shadow.position.set(st.x, .012, -st.d);
    // kamera ngikutin dari belakang
    const tall = camera.aspect < .85;
    const tx = st.x * (tall ? .85 : .55), td = st.d - (tall ? 4.3 : 4.1);
    st.cx += (tx - st.cx) * Math.min(1, dt * 4); st.cd += (td - st.cd) * Math.min(1, dt * 4);
    if (tall) { camera.position.set(st.cx, 4.3, -st.cd); camera.lookAt(st.cx, .55, -(st.cd + 5.4)); }
    else { camera.position.set(st.cx, 2.35, -st.cd); camera.lookAt(st.cx * .9, 1.05, -(st.cd + 6)); }
    // foto terdekat
    let best = -1, bd = 2.3;
    SLOTS.forEach((s, i) => { if (photoIdx[i] < 0 || photoIdx[i] == null) return; const dd = Math.hypot((s.side === "b" ? 0 : s.x) - st.x, s.d - st.d); if (dd < bd) { bd = dd; best = i; } });
    plates.forEach((m, i) => { const g = m.userData.glow.material; const t = i === best ? .9 : 0; g.opacity += (t - g.opacity) * Math.min(1, dt * 8); });
    const ni = best >= 0 ? photoIdx[best] : -1;
    if (ni !== st.near) { st.near = ni; onNear && onNear(ni); }
    const atBack = st.d > 9.9 && Math.abs(st.x) < 2.6;
    if (atBack !== st.atBack) { st.atBack = atBack; onBack && onBack(atBack); }
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  onReady && onReady();

  return {
    setPhotos,
    state: st,
    pick,
    reset() { st.x = 0; st.d = .9; st.dir = "back"; st.cx = 0; st.cd = -3.6; },
    destroy() { running = false; cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); scene.traverse(o => { o.geometry && o.geometry.dispose(); const m = o.material; if (m) { (Array.isArray(m) ? m : [m]).forEach(x => { x.map && x.map.dispose(); x.dispose(); }); } }); renderer.domElement.remove(); },
  };
}

export function webglOk() { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } }
