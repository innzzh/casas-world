// Galeri Kenangan: satu aula besar (sampai 500 bingkai) + pinguin yang dijalanin pakai analog.
// Dimuat terpisah (dynamic import) biar halaman utama tetap ringan.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export const CAPACITY = 500;
const HALL_W = 44;            // lebar aula (x: -22..22)
const PH_W = .94, PH_H = .62; // ukuran foto
const FR_W = 1.12, FR_H = .8; // ukuran bingkai
const FRAME_Y = 1.6;          // tinggi tengah bingkai
const PART_LEN = 9, PART_H = 2.7, PART_T = .22; // sekat pameran
const COLS = [-16.5, -5.5, 5.5, 16.5];
const ROW_GAP = 4.6, ROW0 = 6;
const LOUNGE = { x1: -4.8, x2: 4.8, d1: 0, d2: 0 }; // diisi setelah aula dihitung
const DIRS = ["front", "back", "right", "left"];
const DOOR = 1.6;            // setengah lebar pintu ke ruang penghargaan
const AW = 14, AD = 18;      // ukuran ruang penghargaan
// suasana tiap bagian aula (dari pintu masuk ke belakang)
export const ZONES = [
  { name: "Biru Malam", panel: "#2f3474", trim: "#d8b46a", rug: "#3d4390" },
  { name: "Senja", panel: "#c9786a", trim: "#e7b56a", rug: "#e3a07f", fx: "dust" },
  { name: "Mint", panel: "#5f9c84", trim: "#d8c690", rug: "#8cc3a8", fx: "leaf" },
  { name: "Salju", panel: "#8fb3d9", trim: "#e6edf6", rug: "#dbe8f7", fx: "snow" },
  { name: "Sakura", panel: "#d98aa5", trim: "#f1c7a0", rug: "#f2b9cb", fx: "petal" },
  { name: "Langit Malam", panel: "#1d2048", trim: "#c9b06b", rug: "#3b3570", fx: "firefly" },
  { name: "Lavender", panel: "#9b8bd6", trim: "#e2cf9d", rug: "#cfc3f2", fx: "bubble" },
];

// ---------- tata letak aula ----------
function buildLayout() {
  // jumlah baris sekat ditambah sampai total bingkai >= CAPACITY
  for (let rows = 6; rows < 40; rows++) {
    const depth = ROW0 + (rows - 1) * ROW_GAP + 5;
    const lm = depth / 2; LOUNGE.d1 = lm - 5.4; LOUNGE.d2 = lm + 5.4;
    const parts = [];
    for (let r = 0; r < rows; r++) {
      const d = ROW0 + r * ROW_GAP;
      COLS.forEach(x => {
        const x1 = x - PART_LEN / 2, x2 = x + PART_LEN / 2;
        const hitLounge = x2 > LOUNGE.x1 - .8 && x1 < LOUNGE.x2 + .8 && d > LOUNGE.d1 - 1.2 && d < LOUNGE.d2 + 1.2;
        if (!hitLounge) parts.push({ x, d, r });
      });
    }
    const slots = [];
    const per = 6, step = PART_LEN / per;
    parts.forEach(p => {
      for (let k = 0; k < per; k++) {
        const x = p.x - PART_LEN / 2 + step * (k + .5);
        slots.push({ x, d: p.d - PART_T / 2 - .02, rot: 0, face: "f", zd: p.d });           // sisi yang ngadep pintu masuk
        slots.push({ x, d: p.d + PART_T / 2 + .02, rot: Math.PI, face: "b", zd: p.d });     // sisi belakang
      }
    });
    const wallStep = 1.5;
    for (let d = 3; d < depth - 1.2; d += wallStep) {
      slots.push({ x: -HALL_W / 2 + .14, d, rot: Math.PI / 2, face: "l", zd: d });
      slots.push({ x: HALL_W / 2 - .14, d, rot: -Math.PI / 2, face: "r", zd: d });
    }
    for (let x = -HALL_W / 2 + 1.5; x <= HALL_W / 2 - 1.5; x += wallStep) if (Math.abs(x) > DOOR + .9) slots.push({ x, d: depth - .14, rot: 0, face: "w", zd: depth });
    if (slots.length >= CAPACITY) {
      // urutan foto: dari pintu masuk ke dalam, kiri ke kanan
      slots.sort((a, b) => (Math.round(a.zd * 2) - Math.round(b.zd * 2)) || (a.x - b.x) || (a.face < b.face ? -1 : 1));
      return { depth, parts, slots: slots.slice(0, CAPACITY), rows };
    }
  }
}

// model ruangan lama dipakai buat furnitur area duduk di tengah aula
async function loadRoom(url) {
  const res = await fetch(url); if (!res.ok) throw new Error("room " + res.status);
  const j = await res.json(); const buf = j.buffers[0];
  const b64 = buf.uri.slice(buf.uri.indexOf(",") + 1); const raw = atob(b64);
  const bin = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bin[i] = raw.charCodeAt(i);
  delete buf.uri; buf.byteLength = bin.length;
  const js = new TextEncoder().encode(JSON.stringify(j));
  const jl = Math.ceil(js.length / 4) * 4, bl = Math.ceil(bin.length / 4) * 4;
  const out = new Uint8Array(12 + 8 + jl + 8 + bl); const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true);
  dv.setUint32(12, jl, true); dv.setUint32(16, 0x4E4F534A, true); out.set(js, 20); for (let i = 20 + js.length; i < 20 + jl; i++) out[i] = 0x20;
  const o = 20 + jl; dv.setUint32(o, bl, true); dv.setUint32(o + 4, 0x004E4942, true); out.set(bin, o + 8);
  return new GLTFLoader().parseAsync(out.buffer, "");
}
const KEEP = /sofa|coffee_table|table_|rug_|plant_|ottoman|console/;

function rrect(g, x, y, w, h, r) { if (g.roundRect) g.roundRect(x, y, w, h, r); else { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); } }

function tileTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "#e3cfae"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#d7c09b"; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128);
  g.strokeStyle = "#c2a57c"; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export async function mountGallery(container, opts) {
  const { base = "./", onNear, onReady, onZone, onAward, onMap, onSeat, awards = [], awardsTitle = "", awardsClosing = "" } = opts;
  const L = buildLayout(); const DEPTH = L.depth, SLOTS = L.slots;
  const mobile = window.matchMedia("(max-width: 700px)").matches || window.innerWidth < 700;
  const renderer = new THREE.WebGLRenderer({ antialias: !mobile, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(mobile ? 1.25 : 1.6, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#25294d");
  scene.fog = new THREE.Fog("#25294d", 13, 30);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 60);
  scene.add(new THREE.HemisphereLight("#fff7ee", "#555078", 1.5));
  const sun = new THREE.DirectionalLight("#fff1df", 1.2); sun.position.set(-6, 14, 8); scene.add(sun);
  if (!mobile) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 50; sun.shadow.bias = -.0008; scene.add(sun.target); }

  const zoneOf = d => Math.min(ZONES.length - 1, Math.max(0, Math.floor((d - 2) / ((DEPTH - 2) / ZONES.length))));

  // lantai, dinding luar
  const tex = tileTexture(); tex.repeat.set(HALL_W / 2, DEPTH / 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, DEPTH + 6), new THREE.MeshStandardMaterial({ map: tex, roughness: .9 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -(DEPTH - 6) / 2 - 3); floor.receiveShadow = true; scene.add(floor);
  const wallMat = new THREE.MeshStandardMaterial({ color: "#f3ede3", roughness: .95 });
  const WH = 4.2;
  const mkWall = (w, x, d, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, WH), wallMat); m.position.set(x, WH / 2, -d); m.rotation.y = ry; scene.add(m); return m; };
  mkWall(DEPTH, -HALL_W / 2, DEPTH / 2, Math.PI / 2); mkWall(DEPTH, HALL_W / 2, DEPTH / 2, -Math.PI / 2);
  const sideW = HALL_W / 2 - DOOR; mkWall(sideW, -(DOOR + sideW / 2), DEPTH, 0); mkWall(sideW, DOOR + sideW / 2, DEPTH, 0);
  { const lint = new THREE.Mesh(new THREE.PlaneGeometry(DOOR * 2, WH - 3), wallMat); lint.position.set(0, 3 + (WH - 3) / 2, -DEPTH); scene.add(lint); }
  // pita warna zona di dinding luar
  ZONES.forEach((z, i) => {
    const d1 = 2 + i * (DEPTH - 2) / ZONES.length, len = (DEPTH - 2) / ZONES.length;
    const mat = new THREE.MeshStandardMaterial({ color: z.panel, roughness: .9 });
    [-1, 1].forEach(s => { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 2.3), mat); m.position.set(s * (HALL_W / 2 - .02), 1.55, -(d1 + len / 2)); m.rotation.y = -s * Math.PI / 2; scene.add(m); });
  });
  { const bm = new THREE.MeshStandardMaterial({ color: ZONES[ZONES.length - 1].panel }); [-1, 1].forEach(sg => { const b = new THREE.Mesh(new THREE.PlaneGeometry(sideW, 2.3), bm); b.position.set(sg * (DOOR + sideW / 2), 1.55, -(DEPTH - .02)); scene.add(b); }); }
  // bingkai pintu emas + tulisan di atas pintu
  { const gold = new THREE.MeshStandardMaterial({ color: "#d8b46a", metalness: .5, roughness: .35 });
    [-1, 1].forEach(sg => { const post = new THREE.Mesh(new THREE.BoxGeometry(.25, 3.1, .3), gold); post.position.set(sg * (DOOR + .12), 1.55, -DEPTH); scene.add(post); });
    const top = new THREE.Mesh(new THREE.BoxGeometry(DOOR * 2 + .5, .25, .3), gold); top.position.set(0, 3.1, -DEPTH); scene.add(top);
    const c = document.createElement("canvas"); c.width = 512; c.height = 96; const g = c.getContext("2d"); g.fillStyle = "#23264a"; g.beginPath(); rrect(g, 2, 2, 508, 92, 20); g.fill(); g.fillStyle = "#f3d38f"; g.font = "600 46px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Ruang Penghargaan", 256, 50);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.8, .52), new THREE.MeshBasicMaterial({ map: t })); sign.position.set(0, 3.55, -(DEPTH - .05)); scene.add(sign); }

  // sekat pameran (instanced)
  const partGeo = new THREE.BoxGeometry(PART_LEN, PART_H, PART_T);
  const partMesh = new THREE.InstancedMesh(partGeo, new THREE.MeshStandardMaterial({ roughness: .85 }), L.parts.length);
  const capGeo = new THREE.BoxGeometry(PART_LEN + .1, .08, PART_T + .08);
  const capMesh = new THREE.InstancedMesh(capGeo, new THREE.MeshStandardMaterial({ roughness: .5 }), L.parts.length);
  const M = new THREE.Matrix4(), C = new THREE.Color();
  L.parts.forEach((p, i) => {
    const z = ZONES[zoneOf(p.d)];
    M.makeTranslation(p.x, PART_H / 2, -p.d); partMesh.setMatrixAt(i, M); partMesh.setColorAt(i, C.set(z.panel));
    M.makeTranslation(p.x, PART_H + .04, -p.d); capMesh.setMatrixAt(i, M); capMesh.setColorAt(i, C.set(z.trim));
  });
  partMesh.castShadow = true; scene.add(partMesh, capMesh);

  // bingkai + alas kosong (instanced)
  const frameMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(FR_W, FR_H, .05), new THREE.MeshStandardMaterial({ roughness: .5 }), SLOTS.length);
  const plateMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(PH_W, PH_H), new THREE.MeshStandardMaterial({ color: "#f1ebe1", roughness: 1 }), SLOTS.length);
  const Q = new THREE.Quaternion(), S1 = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  SLOTS.forEach((s, i) => {
    Q.setFromAxisAngle(UP, s.rot);
    const n = new THREE.Vector3(0, 0, 1).applyQuaternion(Q);
    P.set(s.x, FRAME_Y, -s.d); M.compose(P, Q, S1); frameMesh.setMatrixAt(i, M); frameMesh.setColorAt(i, C.set(ZONES[zoneOf(s.zd)].trim));
    P.set(s.x, FRAME_Y, -s.d).addScaledVector(n, .03); M.compose(P, Q, S1); plateMesh.setMatrixAt(i, M);
    s.nx = n.x; s.nz = n.z; // arah hadap (koordinat three)
  });
  scene.add(frameMesh, plateMesh);


  // ---------- dekorasi ----------
  const zoneLen = (DEPTH - 2) / ZONES.length;
  // karpet panjang di lorong tengah, warnanya ikut zona
  ZONES.forEach((z, i) => {
    const d1 = 2 + i * zoneLen; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, zoneLen - .2), new THREE.MeshStandardMaterial({ color: z.rug, roughness: 1 }));
    m.rotation.x = -Math.PI / 2; m.position.set(0, .006, -(d1 + zoneLen / 2)); scene.add(m);
  });
  // papan nama zona yang ngegantung di atas lorong tengah
  ZONES.forEach((z, i) => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 128; const g = c.getContext("2d");
    g.fillStyle = z.panel; g.beginPath(); rrect(g, 4, 4, 504, 120, 28); g.fill(); g.strokeStyle = z.trim; g.lineWidth = 8; g.stroke();
    g.fillStyle = "#fff"; g.font = "600 58px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(z.name, 256, 68);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .65), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
    const d = 2 + i * zoneLen + .6; sign.position.set(0, 4.05, -d); scene.add(sign);
    [-1.1, 1.1].forEach(x => { const w = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, 2.2, 4), new THREE.MeshBasicMaterial({ color: "#c9c3b5" })); w.position.set(x, 5.45, -d); scene.add(w); });
  });
  // lampu gantung di atas lorong (instanced)
  const lampPos = [];
  for (let d = 4; d < DEPTH - 1; d += ROW_GAP) [-11, 0, 11].forEach(x => lampPos.push([x, d + ROW_GAP / 2]));
  const bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(.17, 12, 8), new THREE.MeshBasicMaterial({ color: "#fff1c9" }), lampPos.length);
  const shade = new THREE.InstancedMesh(new THREE.ConeGeometry(.34, .3, 14, 1, true), new THREE.MeshStandardMaterial({ color: "#d8b46a", side: THREE.DoubleSide, roughness: .5 }), lampPos.length);
  const cord = new THREE.InstancedMesh(new THREE.CylinderGeometry(.012, .012, 2.6, 4), new THREE.MeshBasicMaterial({ color: "#6b6577" }), lampPos.length);
  lampPos.forEach(([x, d], i) => {
    M.makeTranslation(x, 4.25, -d); bulb.setMatrixAt(i, M);
    M.makeTranslation(x, 4.42, -d); shade.setMatrixAt(i, M);
    M.makeTranslation(x, 5.8, -d); cord.setMatrixAt(i, M);
  });
  scene.add(bulb, shade, cord);
  // pot tanaman kecil di atas sekat
  const potM = new THREE.InstancedMesh(new THREE.CylinderGeometry(.16, .12, .22, 10), new THREE.MeshStandardMaterial({ color: "#f1ebe1", roughness: .8 }), L.parts.length * 2);
  const bushM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.24, 0), new THREE.MeshStandardMaterial({ color: "#6fa57f", roughness: .9, flatShading: true }), L.parts.length * 2);
  L.parts.forEach((p, i) => [-1, 1].forEach((sd, k) => {
    const x = p.x + sd * (PART_LEN / 2 - .4);
    M.makeTranslation(x, PART_H + .19, -p.d); potM.setMatrixAt(i * 2 + k, M);
    M.makeTranslation(x, PART_H + .42, -p.d); bushM.setMatrixAt(i * 2 + k, M); bushM.setColorAt(i * 2 + k, C.set(["#6fa57f", "#88b98d", "#5e9a7d", "#c98aa5"][(i + k) % 4]));
  }));
  scene.add(potM, bushM);
  // bangku di lorong antar baris (setiap baris kedua), dapet tabrakan
  const benchSpots = [];
  L.parts.forEach(p => { if (p.r % 2 === 0 && p.d + ROW_GAP < DEPTH - 2) benchSpots.push([p.x, p.d + ROW_GAP / 2]); });
  const seat = new THREE.InstancedMesh(new THREE.BoxGeometry(1.9, .1, .5), new THREE.MeshStandardMaterial({ color: "#b98a5e", roughness: .7 }), benchSpots.length);
  const legs = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, .4, .38), new THREE.MeshStandardMaterial({ color: "#2f3474", roughness: .8 }), benchSpots.length);
  const cushion = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, .06, .42), new THREE.MeshStandardMaterial({ roughness: 1 }), benchSpots.length);
  benchSpots.forEach(([x, d], i) => {
    M.makeTranslation(x, .45, -d); seat.setMatrixAt(i, M);
    M.makeTranslation(x, .2, -d); legs.setMatrixAt(i, M);
    M.makeTranslation(x, .53, -d); cushion.setMatrixAt(i, M); cushion.setColorAt(i, C.set(ZONES[zoneOf(d)].rug));
  });
  seat.castShadow = legs.castShadow = true; scene.add(seat, legs, cushion);
  const DECOR_BLOCKS = benchSpots.map(([x, d]) => [x - .95, x + .95, d - .25, d + .25]);
  // patung pinguin (versi besar dari pinguin galeri) di ruang penghargaan
  const sd = DEPTH + AD - 3.4;
  const statue = new THREE.Group(); statue.position.set(0, 0, -sd); scene.add(statue);
  {
    const stone = new THREE.MeshStandardMaterial({ color: "#efe7da", roughness: .55 });
    const goldT = new THREE.MeshStandardMaterial({ color: "#f2c95e", metalness: .3, roughness: .35, emissive: "#5a4210", emissiveIntensity: .35 });
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, .35, 40), stone); b1.position.y = .175;
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(.9, .95, .45, 40), stone); b2.position.y = .575;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.92, .04, 10, 48), goldT); ring.rotation.x = Math.PI / 2; ring.position.y = .8;
    statue.add(b1, b2, ring);
    // patung: piala emas raksasa + maskot bintang lucu yang duduk di atasnya
    const gold = new THREE.MeshStandardMaterial({ color: "#f5cd62", metalness: .35, roughness: .28, emissive: "#6b4b12", emissiveIntensity: .3 });
    const cupPts = [[0, 0], [.55, 0], [.55, .08], [.22, .16], [.14, .5], [.18, .58], [.62, .78], [.74, 1.35], [.7, 1.4], [0, 1.15]].map(([x, y]) => new THREE.Vector2(x, y));
    const cupM = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 48), gold); cupM.position.y = .8; statue.add(cupM);
    [-1, 1].forEach(sg => { const h = new THREE.Mesh(new THREE.TorusGeometry(.26, .06, 12, 24, Math.PI * 1.2), gold); h.position.set(sg * .78, 1.95, 0); h.rotation.z = sg > 0 ? -Math.PI * .6 : Math.PI * 1.6; statue.add(h); });
    const big = new THREE.Group(); big.position.y = 2.25; statue.add(big);
    // bintang empuk
    const sh = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? .3 : .68; const x = Math.cos(a) * r, y = Math.sin(a) * r; k ? sh.lineTo(x, y) : sh.moveTo(x, y); } sh.closePath();
    const starG = new THREE.ExtrudeGeometry(sh, { depth: .26, bevelEnabled: true, bevelThickness: .14, bevelSize: .12, bevelSegments: 6, curveSegments: 8 }); starG.center();
    const starM = new THREE.MeshStandardMaterial({ color: "#ffd95e", roughness: .45, emissive: "#a8741a", emissiveIntensity: .25 });
    const star = new THREE.Mesh(starG, starM); star.position.y = .62; big.add(star);
    const face = new THREE.Group(); face.position.set(0, .6, .27); big.add(face);
    const black = new THREE.MeshBasicMaterial({ color: "#2b2340" }), white = new THREE.MeshBasicMaterial({ color: "#ffffff" }), blush = new THREE.MeshBasicMaterial({ color: "#ff8fb1", transparent: true, opacity: .85 });
    [-1, 1].forEach(sg => {
      const e = new THREE.Mesh(new THREE.SphereGeometry(.075, 16, 12), black); e.position.set(sg * .17, .06, 0); e.scale.z = .5; face.add(e);
      const hl = new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 6), white); hl.position.set(sg * .17 + .025, .09, .035); face.add(hl);
      const b = new THREE.Mesh(new THREE.CircleGeometry(.07, 16), blush); b.position.set(sg * .29, -.06, .01); face.add(b);
    });
    const smile = new THREE.Mesh(new THREE.TorusGeometry(.07, .018, 8, 16, Math.PI), black); smile.rotation.z = Math.PI; smile.position.set(0, -.05, .01); face.add(smile);
    // tangan kecil, yang kanan dadah
    const armM = starM; const armL = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .22, 6, 10), armM); armL.position.set(-.55, .45, .05); armL.rotation.z = -1.1; big.add(armL);
    const armR = new THREE.Group(); armR.position.set(.5, .55, .05); big.add(armR);
    const armRM = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .22, 6, 10), armM); armRM.position.y = .16; armR.add(armRM);
    // kaki kecil nongkrong di bibir piala
    [-1, 1].forEach(sg => { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(.08, .16, 6, 10), armM); leg.position.set(sg * .2, .05, .3); leg.rotation.x = 1.2; big.add(leg); });
    // mahkota mini
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(.17, .2, .14, 5, 1, true), gold); crown.position.set(.1, 1.4, 0); crown.rotation.z = -.25; crown.material.side = THREE.DoubleSide; big.add(crown);
    statue.userData.big = big; statue.userData.armR = armR; statue.userData.star = star;
    // kilauan di sekitar patung
    const spk = []; for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(.05), new THREE.MeshBasicMaterial({ color: "#fff3c4" })); m.userData.a = Math.random() * Math.PI * 2; m.userData.r = 1.1 + Math.random() * .6; m.userData.h = 1 + Math.random() * 2.2; statue.add(m); spk.push(m); }
    statue.userData.spk = spk;
  }
  DECOR_BLOCKS.push([-1.25, 1.25, sd - 1.25, sd + 1.25]);


  // ---------- ruang penghargaan ----------
  const AWARD_SPOTS = []; const TROPHIES = []; const BEAMS = [];
  {
    const A0 = DEPTH;
    const cv = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    // lantai marmer kotak-kotak
    const marble = cv(512, 512, (g, w) => { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? "#ece4d6" : "#20234a"; g.fillRect(x * 256, y * 256, 256, 256); }
      g.globalAlpha = .18; g.strokeStyle = "#ffffff"; for (let k = 0; k < 18; k++) { g.lineWidth = Math.random() * 2 + .5; g.beginPath(); let px = Math.random() * w, py = Math.random() * w; g.moveTo(px, py); for (let q = 0; q < 6; q++) { px += (Math.random() - .5) * 120; py += (Math.random() - .5) * 120; g.lineTo(px, py); } g.stroke(); }
      g.globalAlpha = 1; g.strokeStyle = "#c9a85c"; g.lineWidth = 4; g.strokeRect(0, 0, w, w); g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.moveTo(0, 256); g.lineTo(512, 256); g.stroke(); });
    marble.wrapS = marble.wrapT = THREE.RepeatWrapping; marble.repeat.set(AW / 2.4, AD / 2.4);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(AW, AD), new THREE.MeshStandardMaterial({ map: marble, roughness: .35, metalness: .05 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, .002, -(A0 + AD / 2)); scene.add(fl);
    const carpet = cv(64, 256, g => { g.fillStyle = "#9e2433"; g.fillRect(0, 0, 64, 256); g.fillStyle = "#d8b46a"; g.fillRect(0, 0, 5, 256); g.fillRect(59, 0, 5, 256); g.fillStyle = "#b52c3d"; for (let y = 0; y < 256; y += 32) g.fillRect(14, y + 8, 36, 2); });
    carpet.wrapT = THREE.RepeatWrapping; carpet.repeat.set(1, AD / 2);
    const run = new THREE.Mesh(new THREE.PlaneGeometry(2.3, AD - .4), new THREE.MeshStandardMaterial({ map: carpet, roughness: 1 })); run.rotation.x = -Math.PI / 2; run.position.set(0, .01, -(A0 + AD / 2)); scene.add(run);
    // dinding: panel bawah navy + motif damask merah anggur di atas
    const wallTex = cv(256, 512, (g, w, h) => { g.fillStyle = "#5a1f33"; g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(255,210,150,.10)"; for (let y = 30; y < h * .55; y += 70) for (let x = (y / 70 % 2) * 64; x < w; x += 128) { g.beginPath(); g.ellipse(x, y, 22, 32, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(x, y, 8, 14, 0, 0, Math.PI * 2); g.fillStyle = "rgba(255,210,150,.16)"; g.fill(); g.fillStyle = "rgba(255,210,150,.10)"; }
      g.fillStyle = "#c9a85c"; g.fillRect(0, h * .58, w, 6); g.fillStyle = "#1f2248"; g.fillRect(0, h * .58 + 6, w, h); g.strokeStyle = "#c9a85c"; g.lineWidth = 3; g.strokeRect(18, h * .64, w - 36, h * .3); });
    wallTex.wrapS = THREE.RepeatWrapping;
    const wmat = rep => { const t = wallTex.clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; t.repeat.set(rep, 1); return new THREE.MeshStandardMaterial({ map: t, roughness: .85 }); };
    const mk = (w, x, d, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, WH), wmat(w / 2.2)); m.position.set(x, WH / 2, -d); m.rotation.y = ry; scene.add(m); };
    mk(AD, -AW / 2, A0 + AD / 2, Math.PI / 2); mk(AD, AW / 2, A0 + AD / 2, -Math.PI / 2); mk(AW, 0, A0 + AD, 0);
    [-1, 1].forEach(sg => { const w = (AW / 2 - DOOR); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, WH), wmat(w / 2.2)); m.position.set(sg * (DOOR + w / 2), WH / 2, -(A0 + .01)); m.rotation.y = Math.PI; scene.add(m); });
    const goldM = new THREE.MeshStandardMaterial({ color: "#f2c95e", metalness: .3, roughness: .32, emissive: "#5a4210", emissiveIntensity: .35 });
    const cream = new THREE.MeshStandardMaterial({ color: "#f3ede3", roughness: .5 });
    // tirai merah di dinding belakang
    const drape = cv(128, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); for (let k = 0; k <= 8; k++) gr.addColorStop(k / 8, k % 2 ? "#7a1424" : "#b0243a"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, h - 30, w, 30); });
    [-1, 1].forEach(sg => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, WH - .2), new THREE.MeshStandardMaterial({ map: drape, roughness: .9 })); m.position.set(sg * 4.1, (WH - .2) / 2, -(A0 + AD - .05)); scene.add(m);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(.18, .05, 8, 16), goldM); tie.position.set(sg * 4.1, 1.5, -(A0 + AD - .12)); scene.add(tie); });
    // papan "Hall of Fame" berbingkai emas
    const hof = cv(1024, 420, (g, w, h) => { g.fillStyle = "#14163a"; g.beginPath(); rrect(g, 0, 0, w, h, 40); g.fill(); g.strokeStyle = "#d8b46a"; g.lineWidth = 14; g.beginPath(); rrect(g, 14, 14, w - 28, h - 28, 30); g.stroke();
      g.textAlign = "center"; g.fillStyle = "#f3d38f"; g.font = "600 112px Georgia, serif"; g.fillText("Hall of Fame", w / 2, 150);
      g.fillStyle = "#fff"; g.font = "500 44px Georgia, serif"; g.fillText(awardsTitle || "Casa", w / 2, 235);
      if (awardsClosing) { g.fillStyle = "#cfd2f5"; g.font = "italic 38px Georgia, serif"; g.fillText("“" + awardsClosing + "”", w / 2, 320); }
      g.fillStyle = "#d8b46a"; for (let k = -2; k <= 2; k++) { g.beginPath(); g.arc(w / 2 + k * 40, 370, k ? 6 : 9, 0, Math.PI * 2); g.fill(); } });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.3), new THREE.MeshBasicMaterial({ map: hof })); board.position.set(0, 2.7, -(A0 + AD - .06)); scene.add(board);
    // pilar
    for (let d = A0 + 1.3; d < A0 + AD - .8; d += 3.4) [-1, 1].forEach(sg => {
      const x = sg * (AW / 2 - .35); const col = new THREE.Mesh(new THREE.CylinderGeometry(.22, .25, WH - .4, 20), cream); col.position.set(x, (WH - .4) / 2 + .2, -d); scene.add(col);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(.62, .2, .62), goldM); cap.position.set(x, WH - .1, -d); scene.add(cap);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(.62, .2, .62), cream); foot.position.set(x, .1, -d); scene.add(foot);
      DECOR_BLOCKS.push([x - .35, x + .35, d - .35, d + .35]);
    });
    // tali beludru di pinggir karpet
    for (let d = A0 + 1.6; d < A0 + AD - 4.6; d += 2.2) [-1.45, 1.45].forEach((x, k) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(.04, .05, .95, 10), goldM); post.position.set(x, .475, -d); scene.add(post);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), goldM); knob.position.set(x, .98, -d); scene.add(knob);
      const baseP = new THREE.Mesh(new THREE.CylinderGeometry(.16, .18, .05, 16), goldM); baseP.position.set(x, .025, -d); scene.add(baseP);
      if (d + 2.2 < A0 + AD - 4.6) { const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, .9, -d), new THREE.Vector3(x, .62, -(d + 1.1)), new THREE.Vector3(x, .9, -(d + 2.2))); const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, .025, 6), new THREE.MeshStandardMaterial({ color: "#a01d32", roughness: .7 })); scene.add(rope); }
    });
    // lampu gantung kristal
    const chand = new THREE.Group(); chand.position.set(0, 3.35, -(A0 + AD / 2 - 1));
    const glowB = new THREE.MeshBasicMaterial({ color: "#fff3cf" });
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(.9, .04, 8, 40), goldM); r1.rotation.x = Math.PI / 2; chand.add(r1);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(.5, .035, 8, 32), goldM); r2.rotation.x = Math.PI / 2; r2.position.y = .35; chand.add(r2);
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; const b = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), glowB); b.position.set(Math.cos(a) * .9, .08, Math.sin(a) * .9); chand.add(b); const dr = new THREE.Mesh(new THREE.OctahedronGeometry(.05), glowB); dr.position.set(Math.cos(a) * .9, -.18, Math.sin(a) * .9); chand.add(dr); }
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1.6, 6), goldM); rod.position.y = 1.15; chand.add(rod);
    scene.add(chand); TROPHIES.chand = chand;
    const l1 = new THREE.PointLight("#ffe3a8", 4, 18, 1.3); l1.position.set(0, 3.1, -(A0 + AD / 2 - 1)); scene.add(l1);
    const l2 = new THREE.PointLight("#ffd9a0", 2.5, 12, 1.5); l2.position.set(0, 3, -(A0 + AD - 3)); scene.add(l2);
    // podium + piala + papan nama tiap penghargaan
    const per = Math.ceil(awards.length / 2), gap = (AD - 6.2) / Math.max(1, per - 1);
    const beamMat = new THREE.MeshBasicMaterial({ color: "#fff1c4", transparent: true, opacity: .1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    awards.forEach((a, i) => {
      const side = i < per ? -1 : 1, k = i < per ? i : i - per;
      const x = side * (AW / 2 - 1.35), d = A0 + 2.4 + k * gap;
      const base = new THREE.Mesh(new THREE.BoxGeometry(.78, .95, .78), cream); base.position.set(x, .475, -d); scene.add(base);
      const band = new THREE.Mesh(new THREE.BoxGeometry(.8, .07, .8), goldM); band.position.set(x, .9, -d); scene.add(band);
      const cup = new THREE.Group();
      const pts = [[0, 0], [.17, 0], [.17, .05], [.06, .09], [.04, .22], [.05, .26], [.21, .34], [.25, .58], [.23, .6], [0, .42]].map(([px, py]) => new THREE.Vector2(px, py));
      const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), goldM); body.material = goldM; cup.add(body);
      const h1 = new THREE.Mesh(new THREE.TorusGeometry(.09, .02, 8, 16, Math.PI * 1.3), goldM); h1.position.set(-.25, .47, 0); h1.rotation.z = Math.PI * .35; cup.add(h1);
      const h2 = h1.clone(); h2.position.x = .25; h2.rotation.z = -Math.PI * 1.35; cup.add(h2);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(.07), goldM); star.position.y = .72; cup.add(star);
      cup.position.set(x, .95, -d); scene.add(cup); TROPHIES.push(cup);
      const beam = new THREE.Mesh(new THREE.ConeGeometry(.6, 3.2, 24, 1, true), beamMat); beam.position.set(x, 2.55, -d); scene.add(beam); BEAMS.push(beam);
      // papan nama di dinding
      const plaque = cv(512, 300, g => {
        g.fillStyle = "#fffaf0"; g.beginPath(); rrect(g, 6, 6, 500, 288, 26); g.fill(); g.strokeStyle = "#d8b46a"; g.lineWidth = 10; g.stroke();
        g.textAlign = "center"; g.fillStyle = "#a07a2c"; g.font = "800 26px Manrope, sans-serif"; g.fillText("PENGHARGAAN #" + (i + 1), 256, 58);
        g.fillStyle = "#23264a"; g.font = "600 42px Georgia, serif"; const t1 = a.title || ""; if (g.measureText(t1).width > 470) g.font = "600 34px Georgia, serif"; g.fillText(t1, 256, 128);
        g.fillStyle = "#c2416a"; g.font = "800 50px Manrope, sans-serif"; const w = a.winner || "—"; if (g.measureText(w).width > 470) g.font = "800 38px Manrope, sans-serif"; g.fillText(w, 256, 205);
        if (a.note) { g.fillStyle = "#6b6f99"; g.font = "italic 24px Georgia, serif"; g.fillText(a.note, 256, 255); } });
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1, .05), goldM); frame.position.set(side * (AW / 2 - .04), 2.2, -d); frame.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(frame);
      const plq = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .88), new THREE.MeshBasicMaterial({ map: plaque }));
      plq.position.set(side * (AW / 2 - .075), 2.2, -d); plq.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(plq);
      DECOR_BLOCKS.push([x - .45, x + .45, d - .45, d + .45]);
      AWARD_SPOTS.push({ x, d, i, side });
    });
  }

  // furnitur area duduk di tengah
  const lounge = new THREE.Group(); lounge.rotation.x = -Math.PI / 2; const LD = (LOUNGE.d1 + LOUNGE.d2) / 2 - 6; lounge.position.z = -LD; scene.add(lounge);
  const BLOCKS = [];
  try {
    const gltf = await loadRoom(base + "galeri/room.json");
    gltf.scene.traverse(o => { if (o.isMesh) { o.visible = KEEP.test(o.name); if (o.material?.isMeshStandardMaterial) { o.material.roughness = Math.max(.55, o.material.roughness ?? 1); o.material.metalness = 0; } } });
    lounge.add(gltf.scene);
    [[-1.75, 1.75, 6.85, 8.15], [-1.12, 1.12, 4.25, 5.55], [-1.75, 1.75, 10.35, 11.2], [-4.55, -3.35, 1.0, 2.05], [3.35, 4.55, 9.2, 10.25], [-4.3, -3.0, 4.0, 5.0], [3.0, 4.3, 7.9, 8.9]]
      .forEach(([x1, x2, d1, d2]) => BLOCKS.push([x1, x2, d1 + LD, d2 + LD]));
  } catch (e) { console.warn("furnitur gagal dimuat", e); }
  // tempat duduk: bangku (2 kursi) + sofa di area duduk
  const SEATS = [];
  benchSpots.forEach(([x, d]) => [-.45, .45].forEach(o => SEATS.push({ x: x + o, d, y: .5, stand: [x + o, d - .75], alt: [x + o, d + .75] })));
  [-.7, .7].forEach(o => SEATS.push({ x: o, d: 7.25 + LD, y: .6, stand: [o, 6.2 + LD], alt: [o * 3, 6.2 + LD] }));
  L.parts.forEach(p => BLOCKS.push([p.x - PART_LEN / 2 - .1, p.x + PART_LEN / 2 + .1, p.d - PART_T / 2 - .3, p.d + PART_T / 2 + .3]));
  DECOR_BLOCKS.forEach(b => BLOCKS.push(b));
  const CAM_BLOCKS = L.parts.map(p => [p.x - PART_LEN / 2 - .25, p.x + PART_LEN / 2 + .25, p.d - PART_T / 2 - .35, p.d + PART_T / 2 + .35]);
  CAM_BLOCKS.push([-HALL_W / 2, -DOOR + .2, DEPTH - .3, DEPTH + .3], [DOOR - .2, HALL_W / 2, DEPTH - .3, DEPTH + .3]);

  // foto: cuma dimuat kalau deket pinguin
  const texLoader = new THREE.TextureLoader(); texLoader.setCrossOrigin("anonymous");
  const photoGeo = new THREE.PlaneGeometry(PH_W, PH_H);
  let photos = []; // [{src,fallback,index}] sesuai urutan slot
  const live = new Map(); // slot -> {mesh}
  function setPhotos(list) { photos = list.slice(0, SLOTS.length); live.forEach(v => dropSlot(v)); live.clear(); }
  function dropSlot(v) { if (v.mesh) { scene.remove(v.mesh); v.mesh.material.map?.dispose(); v.mesh.material.dispose(); } v.dead = true; }
  function loadSlot(i) {
    const p = photos[i]; if (!p) return; const s = SLOTS[i];
    const mat = new THREE.MeshBasicMaterial({ color: "#d9d3c8" });
    const mesh = new THREE.Mesh(photoGeo, mat); mesh.position.set(s.x + s.nx * .045, FRAME_Y, -s.d + s.nz * .045); mesh.rotation.y = s.rot; mesh.userData.slot = i;
    scene.add(mesh); const v = { mesh }; live.set(i, v);
    const apply = t => {
      if (v.dead) { t.dispose(); return; }
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      const ia = t.image.width / t.image.height, fa = PH_W / PH_H;
      if (ia > fa) { t.repeat.set(fa / ia, 1); t.offset.set((1 - fa / ia) / 2, 0); } else { t.repeat.set(1, ia / fa); t.offset.set(0, (1 - ia / fa) / 2); }
      mat.map = t; mat.color.set("#fff"); mat.needsUpdate = true;
    };
    texLoader.load(p.src, apply, undefined, () => { if (p.fallback && p.fallback !== p.src) texLoader.load(p.fallback, apply); });
  }
  const NEAR_LOAD = mobile ? 11 : 14, FAR_DROP = NEAR_LOAD + 5;
  let streamT = 0;
  function stream(px, pd) {
    for (let i = 0; i < photos.length; i++) {
      if (!photos[i]) continue; const s = SLOTS[i]; const dd = Math.hypot(s.x - px, s.d - pd);
      const v = live.get(i);
      if (!v && dd < NEAR_LOAD) loadSlot(i);
      else if (v && dd > FAR_DROP) { dropSlot(v); live.delete(i); }
    }
  }

  // sorotan bingkai terdekat
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(FR_W + .18, FR_H + .18), new THREE.MeshBasicMaterial({ color: "#fff6d6", transparent: true, opacity: 0, depthWrite: false }));
  scene.add(glow);

  // pinguin (sprite 4 arah)
  const ptex = {}; DIRS.forEach(d => { ptex[d] = [0, 1, 2, 3].map(i => { const t = texLoader.load(`${base}galeri/pg_${d}_${i}.webp`); t.colorSpace = THREE.SRGBColorSpace; return t; }); });
  const pmat = new THREE.SpriteMaterial({ map: ptex.back[0], transparent: true, alphaTest: .025, depthWrite: false });
  const peng = new THREE.Sprite(pmat); peng.scale.set(.9, 1.08, 1); peng.center.set(.5, 0); peng.renderOrder = 10; scene.add(peng);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(.32, 24), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: .25, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.scale.set(1, .6, 1); scene.add(shadow);

  const START = { x: 0, d: 1.6 };
  const st = { x: START.x, d: START.d, dir: "back", f: 0, ft: 0, idle: 0, cx: 0, cd: START.d - 4.6, input: { x: 0, y: 0 }, keys: {}, near: -1, bob: 0, zone: -1, yaw: 0, basis: 0, lock: false, pitch: 0, dragging: false, vx: 0, vd: 0, run: false, zoom: 1, target: null, jumpT: 0, danceT: 0, sitting: null, canSit: null };
  const inWalls = (x, d) => {
    if (d < .4) return false;
    if (d <= DEPTH - .45) return x > -HALL_W / 2 + .45 && x < HALL_W / 2 - .45;
    if (d < DEPTH + .45) return Math.abs(x) < DOOR - .35;               // lewat pintu
    return d < DEPTH + AD - .45 && Math.abs(x) < AW / 2 - .45;            // di ruang penghargaan
  };
  const blocked = (x, d) => !inWalls(x, d) ||
    BLOCKS.some(([x1, x2, d1, d2]) => x > x1 - .26 && x < x2 + .26 && d > d1 - .26 && d < d2 + .26);


  // partikel suasana sesuai zona (ngikutin pinguin)
  const dotTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.45, "rgba(255,255,255,.85)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const PN = mobile ? 90 : 150, BX = 14, BY = 3.6, BZ = 14;
  const pgeo = new THREE.BufferGeometry(); const ppos = new Float32Array(PN * 3); const pseed = new Float32Array(PN);
  for (let i = 0; i < PN; i++) { ppos[i * 3] = (Math.random() - .5) * BX; ppos[i * 3 + 1] = Math.random() * BY; ppos[i * 3 + 2] = (Math.random() - .5) * BZ; pseed[i] = Math.random() * 100; }
  pgeo.setAttribute("position", new THREE.BufferAttribute(ppos, 3));
  const fxMat = new THREE.PointsMaterial({ map: dotTex, size: .08, transparent: true, depthWrite: false, opacity: .9 });
  const fxPts = new THREE.Points(pgeo, fxMat); fxPts.visible = false; fxPts.frustumCulled = false; scene.add(fxPts);
  const FX = { snow: ["#ffffff", .09, 1, THREE.NormalBlending], petal: ["#f6a9c2", .11, .95, THREE.NormalBlending], leaf: ["#7fbf8f", .1, .9, THREE.NormalBlending], dust: ["#ffd79a", .06, .85, THREE.AdditiveBlending], firefly: ["#fff1a0", .13, 1, THREE.AdditiveBlending], bubble: ["#ffffff", .13, .45, THREE.NormalBlending] };
  let fx = null;
  function setFx(kind) { fx = kind || null; fxPts.visible = !!fx; if (fx) { const [c, sz, op, bl] = FX[fx]; fxMat.color.set(c); fxMat.size = sz; fxMat.opacity = op; fxMat.blending = bl; fxMat.needsUpdate = true; } }
  function stepFx(dt, now) {
    if (!fx) return; fxPts.position.set(st.x, 0, -st.d - 3); const a = pgeo.attributes.position.array, t = now / 1000;
    for (let i = 0; i < PN; i++) { const k = i * 3, sd = pseed[i];
      if (fx === "snow" || fx === "petal" || fx === "leaf") { a[k + 1] -= dt * (fx === "snow" ? .55 : .4) * (.7 + (sd % 1)); a[k] += Math.sin(t * 1.3 + sd) * dt * (fx === "snow" ? .15 : .45); if (a[k + 1] < 0) { a[k + 1] = BY; a[k] = (Math.random() - .5) * BX; } }
      else if (fx === "bubble") { a[k + 1] += dt * .35 * (.6 + (sd % 1)); a[k] += Math.sin(t + sd) * dt * .2; if (a[k + 1] > BY) { a[k + 1] = 0; a[k] = (Math.random() - .5) * BX; } }
      else { a[k] += Math.sin(t * .5 + sd) * dt * .18; a[k + 1] = ((a[k + 1] + Math.cos(t * .4 + sd * 1.7) * dt * .12) + BY) % BY; a[k + 2] += Math.sin(t * .3 + sd * 2.3) * dt * .18; }
    }
    pgeo.attributes.position.needsUpdate = true; if (fx === "firefly") fxMat.opacity = .65 + Math.sin(t * 3) * .3;
  }


  // ---------- confetti & emote ----------
  const CN = 260; const cgeo = new THREE.BufferGeometry(); const cpos = new Float32Array(CN * 3); const ccol = new Float32Array(CN * 3); const cvel = new Float32Array(CN * 3); const clife = new Float32Array(CN);
  cgeo.setAttribute("position", new THREE.BufferAttribute(cpos, 3)); cgeo.setAttribute("color", new THREE.BufferAttribute(ccol, 3));
  for (let i = 0; i < CN; i++) cpos[i * 3 + 1] = -99;
  const cmat = new THREE.PointsMaterial({ size: .09, vertexColors: true, transparent: true, depthWrite: false });
  const conf = new THREE.Points(cgeo, cmat); conf.frustumCulled = false; scene.add(conf);
  const CC = ["#ffd166", "#ef476f", "#06d6a0", "#8ab4ff", "#ffffff", "#f3a9c4"].map(c => new THREE.Color(c));
  let cnext = 0;
  function confetti(x, y, d, n = 70) {
    for (let k = 0; k < n; k++) { const i = cnext++ % CN; const a = Math.random() * Math.PI * 2, sp = 1.2 + Math.random() * 2.2;
      cpos[i * 3] = x; cpos[i * 3 + 1] = y; cpos[i * 3 + 2] = -d; cvel[i * 3] = Math.cos(a) * sp * .6; cvel[i * 3 + 1] = 2.5 + Math.random() * 2.5; cvel[i * 3 + 2] = Math.sin(a) * sp * .6; clife[i] = 2.2 + Math.random();
      const c = CC[k % CC.length]; ccol[i * 3] = c.r; ccol[i * 3 + 1] = c.g; ccol[i * 3 + 2] = c.b; }
    cgeo.attributes.color.needsUpdate = true;
  }
  function stepConfetti(dt) {
    let any = false;
    for (let i = 0; i < CN; i++) { if (clife[i] <= 0) continue; any = true; clife[i] -= dt;
      cvel[i * 3 + 1] -= 5.5 * dt; cvel[i * 3] *= .985; cvel[i * 3 + 2] *= .985;
      cpos[i * 3] += cvel[i * 3] * dt; cpos[i * 3 + 1] = Math.max(.02, cpos[i * 3 + 1] + cvel[i * 3 + 1] * dt); cpos[i * 3 + 2] += cvel[i * 3 + 2] * dt;
      if (clife[i] <= 0) cpos[i * 3 + 1] = -99; }
    if (any) cgeo.attributes.position.needsUpdate = true;
  }
  const emoteTex = {};
  const emoteOf = e => { if (!emoteTex[e]) { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"); g.font = "96px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(e, 64, 72); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; emoteTex[e] = t; } return emoteTex[e]; };
  const bubbles = [];
  function popEmote(getPos, e) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: emoteOf(e), transparent: true, depthWrite: false })); sp.scale.set(.55, .55, 1); sp.renderOrder = 12; scene.add(sp);
    bubbles.push({ sp, getPos, t: 0 });
  }
  function stepBubbles(dt) {
    for (let k = bubbles.length - 1; k >= 0; k--) { const b = bubbles[k]; b.t += dt; const p = b.getPos(); if (!p) { b.t = 9; }
      if (p) b.sp.position.set(p.x, 1.45 + b.t * .55, -p.d);
      const s = Math.min(1, b.t * 5) * .55; b.sp.scale.set(s, s, 1); b.sp.material.opacity = b.t > 1.4 ? Math.max(0, 1 - (b.t - 1.4) / .5) : 1;
      if (b.t > 1.9) { scene.remove(b.sp); b.sp.material.dispose(); bubbles.splice(k, 1); } }
  }

  // pengunjung lain (pinguin teman)
  const others = new Map();
  function nameTag(text) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 64; const g = c.getContext("2d");
    g.font = "700 30px Manrope, sans-serif"; const w = Math.min(244, g.measureText(text).width + 34);
    g.fillStyle = "rgba(35,38,74,.86)"; g.beginPath(); rrect(g, (256 - w) / 2, 8, w, 48, 24); g.fill();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 128, 33);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); sp.scale.set(1.1, .275, 1); sp.center.set(.5, 0); return sp;
  }
  function upsertOther(id, o) {
    let v = others.get(id);
    if (!v) {
      const mat = new THREE.SpriteMaterial({ map: ptex.front[0], transparent: true, alphaTest: .025, depthWrite: false });
      const sp = new THREE.Sprite(mat); sp.scale.set(.9, 1.08, 1); sp.center.set(.5, 0); scene.add(sp);
      const sh = new THREE.Mesh(shadow.geometry, shadow.material); sh.rotation.x = -Math.PI / 2; sh.scale.set(1, .6, 1); scene.add(sh);
      const tag = nameTag(o.name || "Tamu"); scene.add(tag);
      v = { sp, mat, sh, tag, x: o.x, d: o.d, tx: o.x, td: o.d, dir: typeof o.dir === "number" ? o.dir : Math.PI, f: 0, ft: 0, name: o.name, seen: performance.now() };
      others.set(id, v);
    }
    if (o.name && o.name !== v.name) { scene.remove(v.tag); v.tag.material.map.dispose(); v.tag.material.dispose(); v.tag = nameTag(o.name); scene.add(v.tag); v.name = o.name; }
    v.tx = o.x; v.td = o.d; if (typeof o.dir === "number") v.dir = o.dir; v.moving = !!o.moving; v.seen = performance.now();
    if (o.act && o.actT && o.actT !== v.actT) { v.actT = o.actT; if (o.act === "jump") v.jumpT = .6; if (o.act === "dance") v.danceT = 4; }
    v.sit = o.sit || null;
    if (o.em && o.emT && o.emT !== v.emT) { v.emT = o.emT; popEmote(() => others.has(id) ? { x: v.x, d: v.d } : null, o.em); if (o.em === "🎉") confetti(v.x, 1.4, v.d, 40); }
  }
  function removeOther(id) { const v = others.get(id); if (!v) return; scene.remove(v.sp, v.sh, v.tag); v.mat.dispose(); v.tag.material.map.dispose(); v.tag.material.dispose(); others.delete(id); }
  function stepOthers(dt, now) {
    others.forEach((v, id) => {
      if (now - v.seen > 9000) { removeOther(id); return; }
      v.x += (v.tx - v.x) * Math.min(1, dt * 6); v.d += (v.td - v.d) * Math.min(1, dt * 6);
      const mv = v.moving || Math.hypot(v.tx - v.x, v.td - v.d) > .05;
      if (mv) { v.ft += dt; if (v.ft > .1) { v.ft = 0; v.f = (v.f + 1) % 4; } } else v.f = 0;
      // arah sprite dilihat dari kamera kita
      let ang = "front";
      if (typeof v.dir === "number") { let rel = v.dir - st.yaw; rel = Math.atan2(Math.sin(rel), Math.cos(rel)); ang = Math.abs(rel) < Math.PI / 4 ? "back" : Math.abs(rel) > Math.PI * 3 / 4 ? "front" : rel > 0 ? "right" : "left"; }
      let y = mv ? Math.abs(Math.sin(now * .018)) * .03 : 0;
      if (v.jumpT > 0) { v.jumpT = Math.max(0, v.jumpT - dt); y += Math.sin(Math.PI * (1 - v.jumpT / .6)) * .6; }
      if (v.danceT > 0) { v.danceT = Math.max(0, v.danceT - dt); ang = ["front", "right", "back", "left"][Math.floor(now / 220) % 4]; v.f = Math.floor(now / 110) % 4; y += Math.abs(Math.sin(now * .014)) * .12; }
      if (v.sit) { y = v.sit; ang = "front"; v.f = 0; }
      v.mat.map = ptex[ang][v.f];
      v.sp.position.set(v.x, y, -v.d); v.sh.position.set(v.x, .011, -v.d); v.sh.visible = !v.sit; v.tag.position.set(v.x, 1.2 + y, -v.d);
      v.sp.userData.oid = id;
    });
  }

  // balon chat di atas kepala
  const chatBubbles = new Map(); // key -> sprite
  function wrap(g, text, max) { const words = text.split(/\s+/); const lines = []; let cur = ""; words.forEach(w => { const t = cur ? cur + " " + w : w; if (g.measureText(t).width > max && cur) { lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur); return lines.slice(0, 3); }
  function say(key, text, getPos) {
    const old = chatBubbles.get(key); if (old) { scene.remove(old.sp); old.sp.material.map.dispose(); old.sp.material.dispose(); }
    const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d"); g.font = "700 30px Manrope, sans-serif";
    const lines = wrap(g, text, 440); const w = Math.min(500, Math.max(...lines.map(l => g.measureText(l).width)) + 44), h = lines.length * 38 + 30;
    g.fillStyle = "rgba(255,255,255,.96)"; g.beginPath(); rrect(g, (512 - w) / 2, 256 - h - 22, w, h, 22); g.fill();
    g.beginPath(); g.moveTo(244, 234); g.lineTo(268, 234); g.lineTo(256, 252); g.fill();
    g.fillStyle = "#23264a"; g.textAlign = "center"; g.textBaseline = "middle"; lines.forEach((l, i) => g.fillText(l, 256, 256 - h - 22 + 34 + i * 38));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); sp.scale.set(2, 1, 1); sp.center.set(.5, 0); sp.renderOrder = 13; scene.add(sp);
    chatBubbles.set(key, { sp, getPos, t: 0 });
  }
  function stepChat(dt) {
    chatBubbles.forEach((b, key) => { b.t += dt; const p = b.getPos(); if (!p || b.t > 5.5) { scene.remove(b.sp); b.sp.material.map.dispose(); b.sp.material.dispose(); chatBubbles.delete(key); return; }
      b.sp.position.set(p.x, 1.35 + (p.y || 0), -p.d); b.sp.material.opacity = b.t > 5 ? (5.5 - b.t) * 2 : 1; });
  }
  // arah hadap dunia (buat dikirim ke orang lain) -> arah sprite dilihat dari kamera
  function worldDir() { return st.wdir || 0; }

  function resize() { const w = container.clientWidth, h = container.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 68 : 53; camera.updateProjectionMatrix(); }
  resize(); const ro = new ResizeObserver(resize); ro.observe(container);

  // peta kecil
  const TOT = DEPTH + AD;
  const map = document.createElement("canvas"); map.className = "g3-map"; const MW = 92, MH = Math.round(MW * TOT / HALL_W);
  map.width = MW * 2; map.height = MH * 2; map.style.width = MW + "px"; map.style.height = MH + "px"; container.appendChild(map);
  map.addEventListener("click", e => { e.stopPropagation(); onMap && onMap(); });
  map.addEventListener("pointerdown", e => e.stopPropagation()); map.addEventListener("pointerup", e => e.stopPropagation());
  const mg = map.getContext("2d"); const sx = x => (x + HALL_W / 2) / HALL_W * MW * 2, sy = d => (1 - d / TOT) * MH * 2;
  function drawMap() {
    mg.clearRect(0, 0, map.width, map.height);
    mg.fillStyle = "rgba(20,22,46,.72)"; mg.fillRect(0, sy(DEPTH), map.width, map.height - sy(DEPTH));
    mg.fillStyle = "rgba(216,180,106,.55)"; mg.fillRect(sx(-AW / 2), 0, AW / HALL_W * MW * 2, sy(DEPTH));
    mg.fillStyle = "#f3d38f"; AWARD_SPOTS.forEach(a => mg.fillRect(sx(a.x) - 2, sy(a.d) - 2, 4, 4));
    mg.fillStyle = "#7fe0ff"; others.forEach(v => { mg.beginPath(); mg.arc(sx(v.x), sy(v.d), 4, 0, Math.PI * 2); mg.fill(); });
    mg.fillStyle = "rgba(255,255,255,.28)"; L.parts.forEach(p => mg.fillRect(sx(p.x - PART_LEN / 2), sy(p.d) - 1.5, PART_LEN / HALL_W * MW * 2, 3));
    mg.fillStyle = "rgba(255,214,150,.5)"; mg.fillRect(sx(LOUNGE.x1), sy(LOUNGE.d2), (LOUNGE.x2 - LOUNGE.x1) / HALL_W * MW * 2, (LOUNGE.d2 - LOUNGE.d1) / DEPTH * MH * 2);
    mg.fillStyle = "#fff6d6"; for (let i = 0; i < photos.length; i++) if (photos[i]) { const s = SLOTS[i]; mg.fillRect(sx(s.x) - 1.5, sy(s.d) - 1.5, 3, 3); }
    mg.fillStyle = "#ff8fb1"; mg.beginPath(); mg.arc(sx(st.x), sy(st.d), 5, 0, Math.PI * 2); mg.fill();
  }

  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
  function pick(clientX, clientY) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const os = []; others.forEach(v => os.push(v.sp)); const ho = ray.intersectObjects(os)[0];
    const ms = []; live.forEach(v => v.mesh && ms.push(v.mesh)); const hp = ray.intersectObjects(ms)[0];
    if (ho && (!hp || ho.distance < hp.distance)) { const id = ho.object.userData.oid; const v = others.get(id); if (v) return { type: "other", id, name: v.name }; }
    if (hp) { const idx = photos[hp.object.userData.slot]?.index; if (idx != null) return { type: "photo", index: idx }; }
    const pt = new THREE.Vector3(); if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), pt)) { const x = pt.x, d = -pt.z; if (Math.hypot(x - st.x, d - st.d) < 25 && !blocked(x, d)) return { type: "floor", x, d }; }
    return null;
  }
  function jumpTo(i) {
    const s = SLOTS[i]; if (!s) return;
    let x = s.x + s.nx * 1.6, d = s.d - s.nz * 1.6;
    if (blocked(x, d)) { x = s.x + s.nx * 2.2; d = s.d - s.nz * 2.2; }
    st.x = x; st.d = d; st.yaw = Math.atan2(-s.nx, s.nz); st.wdir = st.yaw; st.dir = "back";
    st.cx = x - Math.sin(st.yaw) * 4.6; st.cd = d - Math.cos(st.yaw) * 4.6;
    stream(st.x, st.d);
  }


  function sitDown() { const sp = st.canSit; if (!sp) return false; st.sitting = sp; st.target = null; st.vx = st.vd = 0; onSeat && onSeat(true); return true; }
  function standUp() { const sp = st.sitting; if (!sp) return; st.sitting = null; const [ax, ad] = blocked(sp.stand[0], sp.stand[1]) ? sp.alt : sp.stand; st.x = ax; st.d = ad; onSeat && onSeat(!!st.canSit); }
  let raf, last = performance.now(), running = true, mapT = 0;
  const tick = now => {
    if (!running) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const k = st.keys;
    let ix = st.input.x + ((k.ArrowRight || k.d) ? 1 : 0) - ((k.ArrowLeft || k.a) ? 1 : 0);
    let iy = st.input.y + ((k.ArrowUp || k.w) ? 1 : 0) - ((k.ArrowDown || k.s) ? 1 : 0);
    ix = Math.max(-1, Math.min(1, ix)); iy = Math.max(-1, Math.min(1, iy));
    const mag = Math.hypot(ix, iy); if (mag > 1) { ix /= mag; iy /= mag; }
    const steer = Math.abs(ix) > .12 || Math.abs(iy) > .12;
    if (steer) { st.target = null; if (st.sitting) standUp(); st.danceT = 0; }
    // arah yang diinginkan di dunia
    let wx = 0, wd = 0;
    if (steer) { const fb = [Math.sin(st.yaw), Math.cos(st.yaw)], rb = [Math.cos(st.yaw), -Math.sin(st.yaw)]; wx = ix * rb[0] + iy * fb[0]; wd = ix * rb[1] + iy * fb[1]; }
    else if (st.target && !st.sitting) { const dx = st.target.x - st.x, dd = st.target.d - st.d, dist = Math.hypot(dx, dd); if (dist < .2) st.target = null; else { const s2 = Math.min(1, dist / .6); wx = dx / dist * s2; wd = dd / dist * s2; } }
    const run = st.run || k.Shift; const vmax = run ? 5.4 : 3;
    const acc = (wx || wd) ? 7 : 11;
    st.vx += (wx * vmax - st.vx) * Math.min(1, dt * acc); st.vd += (wd * vmax - st.vd) * Math.min(1, dt * acc);
    if (!st.sitting) {
      const nx = st.x + st.vx * dt, nd = st.d + st.vd * dt;
      if (!blocked(nx, st.d)) st.x = nx; else st.vx = 0;
      if (!blocked(st.x, nd)) st.d = nd; else st.vd = 0;
      if (st.target && !st.vx && !st.vd) st.target = null;
    }
    const speed = Math.hypot(st.vx, st.vd); const moving = speed > .25 && !st.sitting;
    st.lock = moving;
    if (moving) {
      st.wdir = Math.atan2(st.vx, st.vd);
      st.ft += dt; if (st.ft > .1 * Math.min(1.6, 3 / speed)) { st.ft = 0; st.f = (st.f + 1) % 4; } st.idle = 0;
      st.bob = Math.abs(Math.sin(now * (run ? .026 : .018))) * (run ? .06 : .035);
    } else { st.f = 0; st.idle += dt; st.bob = Math.sin(now * .0018) * .012; }
    // arah gambar pinguin dihitung dari arah hadapnya di dunia, jadi dia tetap ngadep ke arah terakhir dia jalan
    { let rel = (st.wdir || 0) - st.yaw; rel = Math.atan2(Math.sin(rel), Math.cos(rel)); st.dir = Math.abs(rel) < Math.PI / 4 ? "back" : Math.abs(rel) > Math.PI * 3 / 4 ? "front" : rel > 0 ? "right" : "left"; }
    // aksi: lompat, joget, duduk
    let y = st.bob;
    if (st.jumpT > 0) { st.jumpT = Math.max(0, st.jumpT - dt); const t = 1 - st.jumpT / .6; y += Math.sin(Math.PI * t) * .6; }
    if (st.danceT > 0) { st.danceT = Math.max(0, st.danceT - dt); const q = Math.floor(now / 220) % 4; st.dir = ["front", "right", "back", "left"][q]; st.f = Math.floor(now / 110) % 4; y += Math.abs(Math.sin(now * .014)) * .12; }
    if (st.sitting) { st.x = st.sitting.x; st.d = st.sitting.d; y = st.sitting.y; st.dir = st.sitting.dir || "front"; st.f = 0; }
    pmat.map = ptex[st.dir][st.f];
    peng.position.set(st.x, y, -st.d); shadow.position.set(st.x, .012, -st.d); shadow.visible = !st.sitting;
    const sq = st.jumpT > 0 ? 1 : (moving ? 1.08 + Math.abs(Math.sin(now * .018)) * .035 : 1.08);
    peng.scale.y = st.jumpT > 0 ? 1.15 : sq;
    // tempat duduk terdekat
    let seat = null, sdist = 1.4; if (!st.sitting) SEATS.forEach(sp => { const dd = Math.hypot(sp.x - st.x, sp.d - st.d); if (dd < sdist) { sdist = dd; seat = sp; } });
    if ((seat ? 1 : 0) !== (st.canSit ? 1 : 0) || seat !== st.canSit) { st.canSit = seat; onSeat && onSeat(!!seat || !!st.sitting); }
    // kamera ngikutin dari belakang
    const tall = camera.aspect < .85; const back = (tall ? 5 : 4.6) * st.zoom;
    const fwd = [Math.sin(st.yaw), Math.cos(st.yaw)];
    // kamera nggak boleh nembus/ketutup sekat: kalau ada sekat di antara pinguin & kamera, kamera maju
    let tb = back;
    for (let t = .5; t <= back; t += .2) {
      const qx = st.x - fwd[0] * t, qd = st.d - fwd[1] * t;
      if (qx < -HALL_W / 2 + .3 || qx > HALL_W / 2 - .3 || (qd > DEPTH + .3 && Math.abs(qx) > AW / 2 - .3) || CAM_BLOCKS.some(([x1, x2, d1, d2]) => qx > x1 && qx < x2 && qd > d1 && qd < d2)) { tb = Math.max(2, t - .35); break; }
    }
    // jarak kamera dihaluskan: cepat maju kalau ketutup, pelan mundur lagi (biar nggak loncat-loncat)
    st.cdist = st.cdist == null ? tb : st.cdist + (tb - st.cdist) * Math.min(1, dt * (tb < st.cdist ? 9 : 2));
    const cd = st.cdist;
    const tx = st.x - fwd[0] * cd, td = st.d - fwd[1] * cd;
    const ck = st.dragging ? 1 : Math.min(1, dt * 6);
    st.cx += (tx - st.cx) * ck; st.cd += (td - st.cd) * ck;
    const close = Math.max(0, 1 - cd / back);
    const camY = (tall ? 3 : 2.6) + st.pitch * 1.6 + close * .5;
    camera.position.set(st.cx, camY, -st.cd);
    camera.lookAt(st.x + fwd[0] * 1.4, .95, -(st.d + fwd[1] * 1.4));
    // muat/lepas foto
    streamT += dt; if (streamT > .25) { streamT = 0; stream(st.x, st.d); }
    // foto terdekat (yang ada di depan pinguin)
    let best = -1, bd = 2.4;
    for (let i = 0; i < photos.length; i++) {
      if (!photos[i]) continue; const s = SLOTS[i]; const dd = Math.hypot(s.x - st.x, s.d - st.d);
      if (dd < bd) { const front = (st.x - s.x) * s.nx + (s.d - st.d) * s.nz; if (front > 0) { bd = dd; best = i; } }
    }
    if (best >= 0) { const s = SLOTS[best]; glow.position.set(s.x + s.nx * .01, FRAME_Y, -s.d + s.nz * .01); glow.rotation.y = s.rot; }
    glow.material.opacity += ((best >= 0 ? .9 : 0) - glow.material.opacity) * Math.min(1, dt * 8);
    const ni = best >= 0 ? photos[best].index : -1;
    if (ni !== st.near) { st.near = ni; onNear && onNear(ni); }
    const zn = st.d > DEPTH ? 99 : zoneOf(st.d); if (zn !== st.zone) { st.zone = zn; setFx(zn === 99 ? "dust" : ZONES[zn].fx); onZone && onZone(zn === 99 ? "Ruang Penghargaan" : ZONES[zn].name, zn); }
    // penghargaan terdekat
    let ba = -1, bad = 2.2; if (st.d > DEPTH) AWARD_SPOTS.forEach(sp => { const dd = Math.hypot(sp.x - st.x, sp.d - st.d); if (dd < bad) { bad = dd; ba = sp.i; } });
    if (ba !== st.award) { st.award = ba; onAward && onAward(ba); if (ba >= 0) { const sp = AWARD_SPOTS.find(q => q.i === ba); if (sp) confetti(sp.x, 1.6, sp.d, 60); } }
    if (!mobile) { sun.position.set(st.x - 6, 14, -st.d + 8); sun.target.position.set(st.x, 0, -st.d); }
    stepFx(dt, now); stepOthers(dt, now);
    if (st.d > DEPTH - 6) { const t = now / 1000; TROPHIES.forEach((c, i) => { c.rotation.y = t * .6 + i; c.position.y = .95 + Math.sin(t * 1.6 + i) * .025; });
      BEAMS.forEach((b, i) => { b.material.opacity = .08 + Math.sin(t * 1.3 + i) * .03; }); if (TROPHIES.chand) TROPHIES.chand.rotation.y = t * .12;
      const big = statue.userData.big; if (big) { big.position.y = 2.25 + Math.sin(t * 1.6) * .05; big.rotation.z = Math.sin(t * 1.1) * .05;
        statue.userData.armR.rotation.z = -.6 + Math.sin(t * 6) * .55;
        statue.userData.spk.forEach((m, k) => { const a = m.userData.a + t * .5; m.position.set(Math.cos(a) * m.userData.r, m.userData.h + Math.sin(t * 2 + k) * .15, Math.sin(a) * m.userData.r); m.rotation.y = t * 2; m.scale.setScalar(.6 + Math.abs(Math.sin(t * 3 + k)) * .8); }); } }
    stepConfetti(dt); stepBubbles(dt); stepChat(dt);
    mapT += dt; if (mapT > .12) { mapT = 0; drawMap(); }
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  onReady && onReady();

  return {
    capacity: SLOTS.length,
    setPhotos,
    state: st,
    pick,
    jumpTo,
    upsertOther,
    emote(e) { popEmote(() => ({ x: st.x, d: st.d }), e); if (e === "🎉" || e === "👏") confetti(st.x, 1.5, st.d, e === "🎉" ? 70 : 30); },
    goAwards() { st.x = 0; st.d = DEPTH + 1.4; st.yaw = 0; st.wdir = 0; st.basis = 0; st.cx = 0; st.cd = st.d - 4.6; st.dir = "back"; },
    goHall() { st.x = START.x; st.d = START.d; st.yaw = 0; st.wdir = 0; st.basis = 0; st.cx = START.x; st.cd = START.d - 4.6; st.dir = "back"; },
    mapData() { return { W: HALL_W, depth: DEPTH, AW, AD, door: DOOR, parts: L.parts.map(p => ({ x: p.x, d: p.d, len: PART_LEN })), lounge: { ...LOUNGE }, awards: AWARD_SPOTS.map(a => ({ x: a.x, d: a.d })), photos: photos.map((p, i) => p ? { x: SLOTS[i].x, d: SLOTS[i].d } : null).filter(Boolean), me: { x: st.x, d: st.d }, others: [...others.values()].map(v => ({ name: v.name, x: v.x, d: v.d })) }; },
    look(dx, dy) { st.yaw += dx * .0055; st.pitch = Math.max(-.25, Math.min(.7, st.pitch + dy * .003)); if (!st.lock) st.basis = st.yaw; },
    setDragging(v) { st.dragging = v; },
    removeOther,
    me() { return { x: +st.x.toFixed(2), d: +st.d.toFixed(2), dir: +(st.wdir || 0).toFixed(2), moving: !!st.lock, sit: st.sitting ? st.sitting.y : 0 }; },
    walkTo(x, d) { if (st.sitting) standUp(); st.target = { x, d }; },
    setRun(v) { st.run = !!v; },
    jump() { if (st.sitting) standUp(); if (st.jumpT <= 0) st.jumpT = .6; },
    dance() { if (st.sitting) standUp(); st.danceT = 4; },
    toggleSit() { if (st.sitting) { standUp(); return false; } return sitDown(); },
    isSitting() { return !!st.sitting; },
    zoomBy(f) { st.zoom = Math.max(.6, Math.min(1.6, st.zoom * f)); },
    say(key, text) { if (key === "me") say("me", text, () => ({ x: st.x, d: st.d, y: st.sitting ? st.sitting.y : 0 })); else say(key, text, () => { const v = others.get(key); return v ? { x: v.x, d: v.d, y: v.sit || 0 } : null; }); },
    emoteOther(id, e) { const v = others.get(id); if (v) popEmote(() => others.has(id) ? { x: v.x, d: v.d } : null, e); },
    snapshot() { renderer.render(scene, camera); try { return renderer.domElement.toDataURL("image/jpeg", .9); } catch { return null; } },
    reset() { st.x = START.x; st.d = START.d; st.dir = "back"; st.yaw = 0; st.cx = START.x; st.cd = START.d - 4.6; st.keys = {}; st.input = { x: 0, y: 0 }; },
    destroy() { running = false; cancelAnimationFrame(raf); ro.disconnect(); live.forEach(v => dropSlot(v)); [...others.keys()].forEach(removeOther); renderer.dispose(); scene.traverse(o => { o.geometry && o.geometry.dispose(); const m = o.material; if (m) { (Array.isArray(m) ? m : [m]).forEach(x => { x.map && x.map.dispose(); x.dispose(); }); } }); renderer.domElement.remove(); map.remove(); },
  };
}

export function webglOk() { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } }
