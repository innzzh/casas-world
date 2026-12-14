// Galeri Kenangan: satu aula besar (sampai 500 bingkai) + pinguin yang dijalanin pakai analog.
// Dimuat terpisah (dynamic import) biar halaman utama tetap ringan.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export const CAPACITY = 500;
const HALL_W = 44;            // lebar gedung (x: -22..22)
const PH_W = .94, PH_H = .62; // ukuran foto
const FR_W = 1.12, FR_H = .8; // ukuran bingkai
const FRAME_Y = 1.6;          // tinggi tengah bingkai
const PART_H = 2.7, PART_T = .22; // sekat pameran
const CW_T = .3;              // tebal dinding antar ruang
const HH = 6.2;               // tinggi plafon
const DW = 1.6;               // setengah lebar pintu antar ruang
const DIRS = ["front", "back", "right", "left"];
const DOOR = 1.6;            // setengah lebar pintu ke ruang penghargaan
const AW = 14, AD = 18;      // ukuran ruang penghargaan
const DEPTH = 102;
const LOUNGE = { x1: -4.8, x2: 4.8, d1: 87.6, d2: 98.4 };
// balkon lantai 2 di kiri-kanan lobi (|x| antara xi..22), tangga di sebelahnya
const BAL = { y: 3, xi: 18.4, d1: .6, d2: 11.4, sb: 11.4, s1: 4.9, s2: 7.5 }; // tangga turun dari pinggir balkon ke tengah lobi
// ruang rahasia di balik lemari buku (dinding kiri ruang Lavender)
const SR = { x1: -46, x2: -22, d1: 83, d2: 105, door: 94, dw: 1.1 };
function groundAt(x, d) {
  const ax = Math.abs(x);
  if (d < 11.9) {
    if (ax >= BAL.xi && d >= BAL.d1 && d <= BAL.d2) return BAL.y;
    if (ax >= BAL.sb && ax < BAL.xi && d >= BAL.s1 && d <= BAL.s2) return BAL.y * (ax - BAL.sb) / (BAL.xi - BAL.sb);
  }
  return 0;
}
// ruangan-ruangan galeri, dari pintu masuk ke belakang. Tiap ruang punya suasana sendiri
export const ZONES = [
  { name: "Lobi", d1: 0, d2: 12, panel: "#3a3f7a", trim: "#d8b46a", rug: "#7a2a3c", fx: "dust", floor: "marble" },
  { name: "Biru Malam", d1: 12, d2: 24, panel: "#2f3474", trim: "#d8b46a", rug: "#3d4390" },
  { name: "Senja", d1: 24, d2: 36, panel: "#c9786a", trim: "#e7b56a", rug: "#e3a07f", fx: "dust" },
  { name: "Taman Mint", d1: 36, d2: 50, panel: "#5f9c84", trim: "#d8c690", rug: "#8cc3a8", fx: "leaf", floor: "grass" },
  { name: "Salju", d1: 50, d2: 62, panel: "#7fa6d1", trim: "#e6edf6", rug: "#dbe8f7", fx: "snow", floor: "snow" },
  { name: "Sakura", d1: 62, d2: 74, panel: "#d98aa5", trim: "#f1c7a0", rug: "#f2b9cb", fx: "petal" },
  { name: "Langit Malam", d1: 74, d2: 86, panel: "#1d2048", trim: "#c9b06b", rug: "#3b3570", fx: "firefly", floor: "night" },
  { name: "Lavender", d1: 86, d2: DEPTH, panel: "#8f7fcf", trim: "#e2cf9d", rug: "#cfc3f2", fx: "bubble" },
];
// dinding pemisah antar ruang + posisi pintunya (sengaja nggak lurus biar kerasa menjelajah)
const CROSS = [[12, [-11, 0, 11]], [24, [-15, 6]], [36, [0]], [50, [-11, 11]], [62, [-4, 15]], [74, [-9, 15]], [86, [11, -6]]];

// ---------- tata letak ----------
function buildLayout() {
  const walls = []; // {x1,x2,d1,d2,h,kind,zone}
  const h = (x, d, len, kind = "part") => walls.push({ x1: x - len / 2, x2: x + len / 2, d1: d - PART_T / 2, d2: d + PART_T / 2, h: PART_H, kind });
  const v = (x, d, len, kind = "part") => walls.push({ x1: x - PART_T / 2, x2: x + PART_T / 2, d1: d - len / 2, d2: d + len / 2, h: PART_H, kind });
  // Biru Malam: sekat zig-zag
  h(-16, 16, 7); h(-4, 16, 7); h(8, 16, 7); h(-10, 20, 7); h(2, 20, 7); h(14, 20, 7);
  // Senja: lorong-lorong memanjang
  v(-17, 29, 6.5); v(-10, 31, 6.5); v(-3, 29, 6.5); v(4, 31, 6.5); v(11, 29, 6.5); v(18, 31, 6.5);
  // Taman: papan pajang kecil di antara pohon
  h(-15, 43, 2.6); h(15, 42.5, 2.6); h(3.5, 39.6, 2.6); v(-19.5, 46.5, 2.6); h(14, 47.6, 2.6);
  // Salju: ceruk-ceruk dari dinding samping + dua sekat tengah
  h(-19, 54, 6); h(-19, 58.5, 6); h(19, 54, 6); h(19, 58.5, 6); h(-6.5, 57, 5); h(6.5, 57, 5);
  // Sakura: lingkaran sekat di sekitar pohon besar
  h(0, 63.6, 3.2); h(0, 72.4, 3.2); v(-4.9, 68, 3.2); v(4.9, 68, 3.2); v(-15, 68, 7); v(15, 68, 7);
  // Langit Malam
  h(-15, 78, 7); h(3, 78, 7); h(-14, 82, 7); h(6, 82, 7); v(17.5, 80, 4);
  // Lavender: dua sekat panjang mengapit area duduk
  v(-13, 94, 8); v(13, 94, 8); h(-17.5, 90, 5); h(17.5, 98, 5);
  // dinding antar ruang (dipotong di pintu)
  CROSS.forEach(([d, doors]) => {
    const cuts = doors.map(x => [x - DW, x + DW]).sort((a, b) => a[0] - b[0]);
    let x0 = -HALL_W / 2;
    cuts.forEach(([a, b]) => { if (a > x0) walls.push({ x1: x0, x2: a, d1: d - CW_T / 2, d2: d + CW_T / 2, h: HH, kind: "cross" }); x0 = b; });
    if (x0 < HALL_W / 2) walls.push({ x1: x0, x2: HALL_W / 2, d1: d - CW_T / 2, d2: d + CW_T / 2, h: HH, kind: "cross" });
  });
  const zoneOf = d => { for (let i = 0; i < ZONES.length; i++) if (d < ZONES[i].d2) return i; return ZONES.length - 1; };
  walls.forEach(w => { w.zone = zoneOf((w.d1 + w.d2) / 2); });

  // tempat bingkai
  const slots = [];
  const along = (len, step, margin) => { const n = Math.max(1, Math.floor((len - margin * 2) / step) + 1); const used = (n - 1) * step; return [...Array(n)].map((_, k) => -used / 2 + k * step); };
  walls.forEach(w => {
    const horiz = w.x2 - w.x1 > w.d2 - w.d1; const cx = (w.x1 + w.x2) / 2, cd = (w.d1 + w.d2) / 2;
    const len = horiz ? w.x2 - w.x1 : w.d2 - w.d1; const half = horiz ? (w.d2 - w.d1) / 2 : (w.x2 - w.x1) / 2;
    if (w.kind === "cross" && len < 1.8) return;
    const offs = w.kind === "cross" ? along(len, 2.2, .9) : along(len, 1.9, .75);
    offs.forEach(o => {
      if (horiz) { const x = cx + o; if (Math.abs(x) > HALL_W / 2 - .7) return;
        slots.push({ x, d: cd - half - .02, rot: 0, zd: cd - .5 }); slots.push({ x, d: cd + half + .02, rot: Math.PI, zd: cd + .5 }); }
      else { const d = cd + o; slots.push({ x: cx + half + .02, d, rot: Math.PI / 2, zd: d }); slots.push({ x: cx - half - .02, d, rot: -Math.PI / 2, zd: d }); }
    });
  });
  // dinding samping & dinding belakang
  const nearCross = d => CROSS.some(([cd]) => Math.abs(d - cd) < .95) || walls.some(w => w.kind === "part" && w.x1 <= -HALL_W / 2 + .1 && Math.abs(d - (w.d1 + w.d2) / 2) < .7) ;
  for (let d = 1.4; d < BAL.d2 - .5; d += 1.65) [-1, 1].forEach(sg => slots.push({ x: sg * (HALL_W / 2 - .14), d, rot: -sg * Math.PI / 2, zd: d, y: BAL.y + FRAME_Y }));
  for (let d = 1.6; d < DEPTH - .9; d += 2.1) {
    if (d < 12) continue;
    if (!nearCross(d) && Math.abs(d - SR.door) > 3.2) slots.push({ x: -HALL_W / 2 + .14, d, rot: Math.PI / 2, zd: d });
    if (!(CROSS.some(([cd]) => Math.abs(d - cd) < .95) || walls.some(w => w.kind === "part" && w.x2 >= HALL_W / 2 - .1 && Math.abs(d - (w.d1 + w.d2) / 2) < .7))) slots.push({ x: HALL_W / 2 - .14, d, rot: -Math.PI / 2, zd: d });
  }
  for (let x = -HALL_W / 2 + 1.5; x <= HALL_W / 2 - 1.5; x += 2.1) if (Math.abs(x) > DOOR + .9 && (x < -14 || x > 14 || true)) slots.push({ x, d: DEPTH - .14, rot: 0, zd: DEPTH });
  // urutan foto: dari pintu masuk ke dalam
  slots.sort((a, b) => (Math.round(a.zd * 2) - Math.round(b.zd * 2)) || (a.x - b.x) || (a.rot - b.rot));
  return { depth: DEPTH, walls, slots: slots.slice(0, CAPACITY), zoneOf, total: slots.length };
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

// lantai kayu: papan-papan dengan warna dan serat yang beda-beda
function parquetTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d");
  const tones = ["#b07d52", "#a8744a", "#b88a5e", "#9f6d45", "#bd9064", "#a97a50"];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ph = 32;
  for (let y = 0; y < 512; y += ph) {
    let x = -Math.floor(rnd() * 200);
    while (x < 512) {
      const w = 160 + Math.floor(rnd() * 140);
      g.fillStyle = tones[Math.floor(rnd() * tones.length)]; g.fillRect(x, y, w, ph);
      g.globalAlpha = .1; for (let k = 0; k < 7; k++) { g.strokeStyle = rnd() > .5 ? "#6d4527" : "#e0b88a"; g.lineWidth = 1 + rnd() * 1.5; const yy = y + 3 + rnd() * (ph - 6); g.beginPath(); g.moveTo(x, yy); g.bezierCurveTo(x + w * .3, yy + (rnd() - .5) * 5, x + w * .7, yy + (rnd() - .5) * 5, x + w, yy + (rnd() - .5) * 3); g.stroke(); }
      g.globalAlpha = 1; g.fillStyle = "rgba(60,35,18,.55)"; g.fillRect(x, y, 2, ph); x += w;
    }
    g.fillStyle = "rgba(60,35,18,.45)"; g.fillRect(0, y, 512, 1.5);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function dotTexture() { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.45, "rgba(255,255,255,.85)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function glowTexture(inner = "rgba(255,236,200,.95)") {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  const gr = g.createRadialGradient(64, 40, 0, 64, 52, 64); gr.addColorStop(0, inner); gr.addColorStop(.5, "rgba(255,226,180,.35)"); gr.addColorStop(1, "rgba(255,220,170,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function tileTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "#e3cfae"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#d7c09b"; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128);
  g.strokeStyle = "#c2a57c"; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---------- pinguin 3D (dibikin dari bentuk dasar, ringan) ----------
const PG_GEO = {};
function pgGeo() {
  if (PG_GEO.sph) return PG_GEO;
  PG_GEO.sph = new THREE.SphereGeometry(1, 22, 16);
  PG_GEO.half = new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  PG_GEO.beak = new THREE.ConeGeometry(.045, .1, 12);
  PG_GEO.ring = new THREE.TorusGeometry(1, .28, 8, 20);
  PG_GEO.disc = new THREE.CircleGeometry(1, 18);
  const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .022 : .05, a = i / 10 * Math.PI * 2 + Math.PI / 2; i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  PG_GEO.star = new THREE.ExtrudeGeometry(st, { depth: .012, bevelEnabled: false });
  PG_GEO.spike = new THREE.ConeGeometry(.035, .09, 6);
  return PG_GEO;
}
const PG_MAT = {};
function pgMat() {
  if (PG_MAT.dark) return PG_MAT;
  const S = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...o });
  Object.assign(PG_MAT, {
    dark: S("#30323f", { roughness: .55 }), white: S("#fbf8f3", { roughness: .7 }), orange: S("#f4a23a", { roughness: .45 }),
    black: S("#111118", { roughness: .15 }), shine: new THREE.MeshBasicMaterial({ color: "#ffffff" }),
    pink: new THREE.MeshBasicMaterial({ color: "#ff9fb4", transparent: true, opacity: .7 }),
    hat: S("#8eb0dc", { roughness: .9 }), scarf: S("#9fc6ee", { roughness: .9 }), metal: S("#a3a8b5", { metalness: .75, roughness: .3 }),
    glass: S("#d9ecff", { metalness: .3, roughness: .05, transparent: true, opacity: .55, envMapIntensity: 2 }),
    gold: S("#ffcf4a", { metalness: .85, roughness: .25, emissive: "#6a4300", emissiveIntensity: .35 }),
  });
  return PG_MAT;
}
let AURA_TEX = null;
function auraTex() {
  if (AURA_TEX) return AURA_TEX;
  const mk = (w, draw) => { const c = document.createElement("canvas"); c.width = c.height = w; draw(c.getContext("2d"), w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  AURA_TEX = {
    ring: mk(256, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, w * .2, w / 2, w / 2, w * .5); gr.addColorStop(0, "rgba(255,190,60,0)"); gr.addColorStop(.52, "rgba(245,180,40,.85)"); gr.addColorStop(.62, "rgba(255,225,130,.75)"); gr.addColorStop(.75, "rgba(240,170,40,.35)"); gr.addColorStop(1, "rgba(240,160,30,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w);
      g.fillStyle = "rgba(255,250,220,.9)"; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.beginPath(); g.arc(w / 2 + Math.cos(a) * w * .36, w / 2 + Math.sin(a) * w * .36, 4, 0, 7); g.fill(); } }),
    glow: mk(128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, "rgba(255,200,80,.8)"); gr.addColorStop(.5, "rgba(250,180,50,.3)"); gr.addColorStop(1, "rgba(240,160,30,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); }),
    star: mk(64, (g, w) => { const c = w / 2; const gr = g.createRadialGradient(c, c, 0, c, c, c); gr.addColorStop(0, "rgba(255,250,215,1)"); gr.addColorStop(.3, "rgba(255,200,60,.95)"); gr.addColorStop(1, "rgba(240,160,30,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(c, 0); g.quadraticCurveTo(c, c, w, c); g.quadraticCurveTo(c, c, c, w); g.quadraticCurveTo(c, c, 0, c); g.quadraticCurveTo(c, c, c, 0); g.fill(); }),
  };
  return AURA_TEX;
}
function makePenguin() {
  const G = pgGeo(), Mt = pgMat();
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const add = (parent, geo, mat, pos, scl, rot) => { const m = new THREE.Mesh(geo, mat); if (pos) m.position.set(...pos); if (scl) m.scale.set(...scl); if (rot) m.rotation.set(...rot); m.castShadow = true; parent.add(m); return m; };
  // badan & perut
  add(body, G.sph, Mt.dark, [0, .37, 0], [.33, .36, .3]);
  add(body, G.sph, Mt.white, [0, .34, .12], [.26, .29, .2]);
  // kaki
  const footL = add(body, G.sph, Mt.orange, [-.12, .035, .1], [.1, .045, .15]);
  const footR = add(body, G.sph, Mt.orange, [.12, .035, .1], [.1, .045, .15]);
  // sirip (pivot di bahu)
  const flip = s => { const p = new THREE.Group(); p.position.set(s * .3, .55, 0); body.add(p); add(p, G.sph, Mt.dark, [s * .03, -.17, 0], [.07, .21, .13]); p.rotation.z = s * .25; return p; };
  const flipL = flip(-1), flipR = flip(1);
  // syal
  add(body, G.ring, Mt.scarf, [0, .6, 0], [.25, .25, .23], [Math.PI / 2, 0, 0]);
  const tail = add(body, G.sph, Mt.scarf, [.13, .46, .2], [.07, .14, .03], [0, 0, -.15]);
  add(body, G.star, Mt.white, [.13, .44, .232]);
  // kepala
  const head = new THREE.Group(); head.position.y = .78; body.add(head);
  add(head, G.sph, Mt.dark, [0, 0, 0], [.3, .27, .28]);
  [-1, 1].forEach(s => add(head, G.sph, Mt.white, [s * .085, -.035, .19], [.14, .16, .1]));
  add(head, G.sph, Mt.white, [0, -.1, .18], [.19, .11, .1]);
  const eyes = [];
  [-1, 1].forEach(s => { eyes.push(add(head, G.sph, Mt.black, [s * .09, -.035, .283], [.036, .044, .03]), add(head, G.sph, Mt.shine, [s * .09 + .013, -.016, .31], [.012, .012, .008]));
    const ck = add(head, G.disc, Mt.pink, [s * .16, -.09, .272], [.04, .028, 1], [0, s * .55, 0]); ck.castShadow = false; });
  add(head, G.beak, Mt.orange, [0, -.072, .32], [1.1, 1, 1.1], [Math.PI / 2, 0, 0]);
  // kupluk + kacamata
  add(head, G.half, Mt.hat, [0, .085, 0], [.315, .25, .3]);
  add(head, G.ring, Mt.hat, [0, .095, 0], [.3, .3, .22], [Math.PI / 2, 0, 0]);
  add(head, G.sph, Mt.white, [0, .345, 0], [.075, .075, .075]);
  [-1, 1].forEach(s => { add(head, G.ring, Mt.metal, [s * .085, .2, .235], [.065, .065, .065], [-.55, 0, 0]); add(head, G.disc, Mt.glass, [s * .085, .2, .238], [.055, .055, 1], [-.55, 0, 0]); });
  // mahkota (hadiah ruang rahasia)
  const crown = new THREE.Group(); crown.position.y = .4; head.add(crown); crown.visible = false;
  add(crown, new THREE.CylinderGeometry(.1, .1, .05, 16, 1, true), Mt.gold);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(crown, G.spike, Mt.gold, [Math.cos(a) * .1, .06, Math.sin(a) * .1]); }
  // aura emas (hadiah jackpot): cahaya lembut, lingkaran di kaki, kilau yang naik pelan
  const aura = new THREE.Group(); aura.visible = false; root.add(aura);
  { const T2 = auraTex(); const ring = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: T2.ring, transparent: true, depthWrite: false, opacity: .9 })); ring.rotation.x = -Math.PI / 2; ring.position.y = .02; aura.add(ring); aura.userData.ring = ring;
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T2.glow, transparent: true, depthWrite: false, opacity: .22 })); glow.scale.set(1.4, 1.7, 1); glow.position.y = .6; aura.add(glow); aura.userData.glow = glow;
    aura.userData.sp = []; for (let i = 0; i < 14; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T2.star, transparent: true, depthWrite: false })); sp.userData.a = i * 2.4; sp.userData.r = .32 + (i % 4) * .07; sp.userData.o = i / 14; aura.add(sp); aura.userData.sp.push(sp); } }
  // air mata (buat yang sedih)
  const cry = () => [-1, 1].forEach(s => { add(head, G.sph, Mt.glass, [s * .1, -.1, .29], [.016, .03, .014]); add(head, G.sph, Mt.glass, [s * .105, -.16, .28], [.013, .022, .012]); });
  // mata merem (buat yang tidur)
  const sleep = () => { eyes.forEach(e => e.visible = false); [-1, 1].forEach(s => add(head, new THREE.TorusGeometry(.032, .009, 6, 12, Math.PI), Mt.black, [s * .09, -.03, .292], null, [0, 0, Math.PI])); };
  return { root, body, head, flipL, flipR, footL, footR, tail, crown, aura, sleep, cry, face: 0, ph: 0 };
}
// gerakan pinguin: jalan goyang, sirip ngepak, lompat, joget, duduk
function animPenguin(p, o, dt, t) {
  // o: { x, y, d, dir (arah dunia), moving, speed, run, jump (0..1 progress or -1), dance, sit }
  let want = Math.PI - (o.dir || 0);
  if (o.dance) want += t * 6;
  if (o.sit) want = 0;
  let diff = Math.atan2(Math.sin(want - p.face), Math.cos(want - p.face)); p.face += diff * Math.min(1, dt * (o.dance ? 20 : 10));
  p.root.rotation.y = p.face + (o.spin || 0);
  const k = Math.min(1, dt * 12);
  if (o.moving) p.ph += dt * (o.run ? 15 : 10) * Math.min(1.4, .5 + (o.speed || 2) / 3);
  const s = Math.sin(p.ph);
  let wad = 0, fl = .25, fr = .25, lift = 0, footA = 0, headT = 0;
  if (o.moving) { wad = s * .14; fl = .35 + Math.abs(s) * .35; fr = .35 + Math.abs(Math.cos(p.ph)) * .35; lift = Math.abs(s) * .04; footA = s; headT = -s * .06; }
  else { const b = Math.sin(t * 2); fl = fr = .22 + b * .04; headT = Math.sin(t * .7) * .05; }
  if (o.dance) { wad = Math.sin(t * 9) * .22; fl = 1.2 + Math.sin(t * 12) * .6; fr = 1.2 + Math.cos(t * 12) * .6; lift = Math.abs(Math.sin(t * 9)) * .1; }
  if (o.jump >= 0) { fl = fr = 1.5; }
  let fx2 = 0, hx = 0, hz = null, spin = o.spin || 0; if (o.hug) { fl = fr = .15; fx2 = -1.25; } if (o.push) { fl = fr = .3; fx2 = -1.5; }
  // emote = gerakan badan
  if (o.emo && !o.moving) { const e = o.emo.e, et = o.emo.t;
    if (e === "👋") { fr = 2.3 + Math.sin(et * 14) * .5; headT = Math.sin(et * 3) * .1; }
    else if (e === "🙌") { fl = fr = 2.8; lift += Math.abs(Math.sin(et * 7)) * .14; }
    else if (e === "🎉") { fl = fr = 2.4 + Math.sin(et * 14) * .35; lift += Math.abs(Math.sin(et * 6)) * .28; if (et < .8) spin += et / .8 * Math.PI * 2; }
    else if (e === "👏") { fx2 = -1.35; fl = fr = -.15 + Math.abs(Math.sin(et * 15)) * .55; lift += Math.abs(Math.sin(et * 15)) * .02; }
    else if (e === "😂") { wad = Math.sin(et * 24) * .07; hx = -.35; fx2 = -.7; fl = fr = .05; lift += Math.abs(Math.sin(et * 12)) * .03; }
    else if (e === "😭") { hx = .38; fx2 = -2; fl = fr = .25; wad = Math.sin(et * 3) * .07; }
    else if (e === "🔥") { lift += Math.abs(Math.sin(et * 12)) * .16; fl = fr = 1.3 + Math.sin(et * 24) * .5; wad = Math.sin(et * 12) * .08; }
    else if (e === "❤️" || e === "😍") { wad = Math.sin(et * 4) * .16; fx2 = -1.1; fl = fr = .2; hz = Math.sin(et * 4) * .15; lift += Math.abs(Math.sin(et * 4)) * .04; }
    else if (e === "😴") { hz = .38; hx = .22; fl = fr = .1; wad = .05; lift -= .02; } }
  p.flipL.rotation.x += (fx2 - p.flipL.rotation.x) * k; p.flipR.rotation.x += (fx2 - p.flipR.rotation.x) * k;
  p.body.rotation.z += (wad - p.body.rotation.z) * k;
  p.flipL.rotation.z += (-fl - p.flipL.rotation.z) * k; p.flipR.rotation.z += (fr - p.flipR.rotation.z) * k;
  p.footL.position.z = .1 + footA * .07; p.footR.position.z = .1 - footA * .07;
  p.footL.position.y = .035 + Math.max(0, footA) * .03; p.footR.position.y = .035 + Math.max(0, -footA) * .03;
  if (o.sit) { p.footL.position.z = p.footR.position.z = .2; p.footL.position.y = p.footR.position.y = .08; }
  p.head.rotation.z += ((hz != null ? hz : headT) - p.head.rotation.z) * k; p.head.rotation.x += (hx - p.head.rotation.x) * k;
  p.tail.rotation.z = -.15 + (o.moving ? Math.sin(p.ph * 2) * .25 : 0);
  let y = (o.y || 0) + lift;
  if (o.jump >= 0) y += Math.sin(Math.PI * o.jump) * .6;
  const sq = o.jump >= 0 ? 1 : 1 + Math.sin(t * 2.2) * .012;
  p.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  p.root.position.set(o.x, y, -o.d); if (spin) p.root.rotation.y = p.face + spin;
  if (p.aura.visible) { const u = p.aura.userData; u.ring.rotation.z = t * .6; const pl = 1 + Math.sin(t * 2.4) * .08; u.ring.scale.set(pl, pl, 1); u.glow.material.opacity = .18 + Math.sin(t * 2.4) * .05;
    u.sp.forEach(sp => { const k = (t * .35 + sp.userData.o) % 1, a = sp.userData.a + t * .8; sp.position.set(Math.cos(a) * sp.userData.r, .05 + k * 1.45, Math.sin(a) * sp.userData.r); const z = .09 * Math.sin(Math.PI * k) + .02; sp.scale.set(z, z, 1); sp.material.opacity = Math.sin(Math.PI * k); }); }
}

export async function mountGallery(container, opts) {
  const { base = "./", onNear, onReady, onZone, onAward, onMap, onSeat, onNearOther, onSpot, onFish, onNote, onAct, onSecret, awards = [], awardsTitle = "", awardsClosing = "" } = opts;
  const L = buildLayout(); const DEPTH = L.depth, SLOTS = L.slots;
  const mobile = window.matchMedia("(max-width: 700px)").matches || window.innerWidth < 700;
  const renderer = new THREE.WebGLRenderer({ antialias: !mobile, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(mobile ? 1.25 : 1.6, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#25294d");
  scene.fog = new THREE.Fog("#2a2a45", 14, 34);
  // pantulan cahaya ruangan (bikin emas, kayu mengkilap & piano kelihatan nyata), dihitung sekali aja
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); scene.environmentIntensity = .45; }
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 60);
  scene.add(new THREE.HemisphereLight("#fff7ee", "#5a5070", 1.15));
  const sun = new THREE.DirectionalLight("#fff1df", 1.2); sun.position.set(-6, 14, 8); scene.add(sun);
  { renderer.shadowMap.type = THREE.PCFShadowMap; sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 50; sun.shadow.bias = -.0008; scene.add(sun.target); }

  const zoneOf = L.zoneOf;
  const M = new THREE.Matrix4(), C = new THREE.Color();
  const Q = new THREE.Quaternion(), S1 = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const DECOR_BLOCKS = [];
  const ANIM = []; // fungsi animasi dekorasi: f(t, dt)
  let AO_MESH = null;
  let SAK_TREE = null;
  const cvTex = (w, hh, draw, rep) => { const c = document.createElement("canvas"); c.width = w; c.height = hh; draw(c.getContext("2d"), w, hh); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
  const noise = (g, w, hh, n, cols, a = .08, r = 2) => { g.globalAlpha = a; for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(Math.random() * w, Math.random() * hh, Math.random() * r + .5, 0, 7); g.fill(); } g.globalAlpha = 1; };
  const flat = (mesh, x, d, y = .005) => { mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, y, -d); scene.add(mesh); return mesh; };

  // ---------- lantai ----------
  const tex = parquetTexture(); tex.repeat.set(HALL_W / 5, (DEPTH + 6) / 5);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, DEPTH + 6), new THREE.MeshStandardMaterial({ map: tex, roughness: .42, metalness: 0, envMapIntensity: 1.2 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -(DEPTH - 6) / 2 - 3); floor.receiveShadow = true; scene.add(floor);
  ZONES.forEach(z => {
    const w = HALL_W, len = z.d2 - z.d1, cd = (z.d1 + z.d2) / 2;
    if (z.floor === "marble") {
      const t = cvTex(512, 512, (g, W) => { const s = W / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#e9e3d8" : "#d9d0c2"; g.fillRect(i * s, j * s, s, s); } noise(g, W, W, 500, ["#b9ae9c", "#fff"], .12, 3); g.strokeStyle = "#c2b59f"; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, W); g.moveTo(0, i * s); g.lineTo(W, i * s); g.stroke(); } }, [w / 6, len / 6]);
      flat(new THREE.Mesh(new THREE.PlaneGeometry(w, len + 3), new THREE.MeshStandardMaterial({ map: t, roughness: .16, metalness: 0, envMapIntensity: 1.6 })), 0, cd - 1.5).receiveShadow = true;
    } else if (z.floor === "grass") {
      const t = cvTex(256, 256, (g, W) => { g.fillStyle = "#6f9f58"; g.fillRect(0, 0, W, W); noise(g, W, W, 2600, ["#86b866", "#5a8a46", "#9ccc78", "#4f7a3c"], .5, 1.6); }, [w / 4, len / 4]);
      flat(new THREE.Mesh(new THREE.PlaneGeometry(w, len - CW_T), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })), 0, cd).receiveShadow = true;
    } else if (z.floor === "snow") {
      const t = cvTex(256, 256, (g, W) => { g.fillStyle = "#eef4fb"; g.fillRect(0, 0, W, W); noise(g, W, W, 900, ["#ffffff", "#d6e3f2", "#c9d9ec"], .55, 2.4); }, [w / 5, len / 5]);
      flat(new THREE.Mesh(new THREE.PlaneGeometry(w, len - CW_T), new THREE.MeshStandardMaterial({ map: t, roughness: .75 })), 0, cd).receiveShadow = true;
    } else if (z.floor === "night") {
      const t = cvTex(256, 256, (g, W) => { g.fillStyle = "#191b34"; g.fillRect(0, 0, W, W); noise(g, W, W, 300, ["#2c2f55", "#0f1024"], .5, 3); g.strokeStyle = "#2a2d52"; g.lineWidth = 2; g.strokeRect(0, 0, W, W); }, [w / 3, len / 3]);
      flat(new THREE.Mesh(new THREE.PlaneGeometry(w, len - CW_T), new THREE.MeshStandardMaterial({ map: t, roughness: .18, metalness: .1, envMapIntensity: 1.4 })), 0, cd).receiveShadow = true;
    }
  });

  // ---------- dinding luar ----------
  const wallMat = new THREE.MeshStandardMaterial({ color: "#f3ede3", roughness: .95 });
  const WH = 4.2; // tinggi ruang penghargaan
  const mkWall = (w, x, d, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, HH), wallMat); m.position.set(x, HH / 2, -d); m.rotation.y = ry; scene.add(m); return m; };
  [[0, SR.door - SR.dw], [SR.door + SR.dw, DEPTH]].forEach(([a, b]) => mkWall(b - a, -HALL_W / 2, (a + b) / 2, Math.PI / 2)); mkWall(DEPTH, HALL_W / 2, DEPTH / 2, -Math.PI / 2);
  { const lt = new THREE.Mesh(new THREE.PlaneGeometry(SR.dw * 2, HH - 2.6), wallMat); lt.position.set(-HALL_W / 2, 2.6 + (HH - 2.6) / 2, -SR.door); lt.rotation.y = Math.PI / 2; scene.add(lt); }
  const sideW = HALL_W / 2 - DOOR; mkWall(sideW, -(DOOR + sideW / 2), DEPTH, 0); mkWall(sideW, DOOR + sideW / 2, DEPTH, 0);
  { const lint = new THREE.Mesh(new THREE.PlaneGeometry(DOOR * 2, HH - 3.2), wallMat); lint.position.set(0, 3.2 + (HH - 3.2) / 2, -DEPTH); scene.add(lint); }
  // dinding depan (di belakang pintu masuk)
  { const fw = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, HH), wallMat); fw.position.set(0, HH / 2, -(-3)); fw.rotation.y = Math.PI; scene.add(fw); }
  // pita warna ruangan di dinding samping + list
  const trimMat = new THREE.MeshStandardMaterial({ color: "#d8b46a", metalness: .6, roughness: .35 }), baseMat = new THREE.MeshStandardMaterial({ color: "#3a2f45", roughness: .6 });
  ZONES.forEach(z => { const len = z.d2 - z.d1; const mat = new THREE.MeshStandardMaterial({ color: z.panel, roughness: .9 });
    [-1, 1].forEach(s => { const segs = s < 0 && SR.door > z.d1 && SR.door < z.d2 ? [[z.d1, SR.door - SR.dw], [SR.door + SR.dw, z.d2]] : [[z.d1, z.d2]];
      segs.forEach(([a, b]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b - a, 2.3), mat); m.position.set(s * (HALL_W / 2 - .02), 1.55, -(a + b) / 2); m.rotation.y = -s * Math.PI / 2; scene.add(m); }); }); });
  { const bm = new THREE.MeshStandardMaterial({ color: ZONES[ZONES.length - 1].panel }); [-1, 1].forEach(sg => { const b = new THREE.Mesh(new THREE.PlaneGeometry(sideW, 2.3), bm); b.position.set(sg * (DOOR + sideW / 2), 1.55, -(DEPTH - .02)); scene.add(b); }); }
  [-1, 1].forEach(sg => { const top = new THREE.Mesh(new THREE.BoxGeometry(.18, .22, DEPTH + 3), trimMat); top.position.set(sg * (HALL_W / 2 - .09), HH - .11, -(DEPTH - 3) / 2); const rail = new THREE.Mesh(new THREE.BoxGeometry(.08, .07, DEPTH + 3), trimMat); rail.position.set(sg * (HALL_W / 2 - .04), 2.72, -(DEPTH - 3) / 2); const bb = new THREE.Mesh(new THREE.BoxGeometry(.06, .2, DEPTH + 3), baseMat); bb.position.set(sg * (HALL_W / 2 - .03), .1, -(DEPTH - 3) / 2); scene.add(top, rail, bb); });
  // pintu emas ke ruang penghargaan
  { const gold = new THREE.MeshStandardMaterial({ color: "#d8b46a", metalness: .5, roughness: .35 });
    [-1, 1].forEach(sg => { const post = new THREE.Mesh(new THREE.BoxGeometry(.25, 3.1, .3), gold); post.position.set(sg * (DOOR + .12), 1.55, -DEPTH); scene.add(post); });
    const top = new THREE.Mesh(new THREE.BoxGeometry(DOOR * 2 + .5, .25, .3), gold); top.position.set(0, 3.1, -DEPTH); scene.add(top);
    const t = cvTex(512, 96, g => { g.fillStyle = "#23264a"; g.beginPath(); rrect(g, 2, 2, 508, 92, 20); g.fill(); g.fillStyle = "#f3d38f"; g.font = "600 46px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Ruang Penghargaan", 256, 50); });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.8, .52), new THREE.MeshBasicMaterial({ map: t })); sign.position.set(0, 3.55, -(DEPTH - .05)); scene.add(sign); }

  // ---------- plafon ----------
  { const ceil = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, DEPTH + 3), new THREE.MeshStandardMaterial({ color: "#e9dcc6", roughness: .9, emissive: "#4a3f36", emissiveIntensity: .6 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, HH, -(DEPTH - 3) / 2); scene.add(ceil);
    const nb = Math.ceil(DEPTH / 4) + 1; const beams = new THREE.InstancedMesh(new THREE.BoxGeometry(HALL_W, .28, .22), new THREE.MeshStandardMaterial({ color: "#8a6242", roughness: .6 }), nb);
    for (let i = 0; i < nb; i++) { M.makeTranslation(0, HH - .14, -(i * 4)); beams.setMatrixAt(i, M); } scene.add(beams);
    const sky = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ color: "#fff6e2" }), nb * 3); let si = 0;
    for (let i = 0; i < nb - 1; i++) { const d = i * 4 + 2; const z = ZONES[zoneOf(d)]; if (z.floor === "night") continue; [-11, 0, 11].forEach(x => { M.makeRotationX(Math.PI / 2); M.setPosition(x, HH - .01, -d); sky.setMatrixAt(si++, M); }); } sky.count = si; scene.add(sky); }

  // ---------- sekat & dinding antar ruang ----------
  const W = L.walls; const unit = new THREE.BoxGeometry(1, 1, 1);
  const wallMesh = new THREE.InstancedMesh(unit, new THREE.MeshStandardMaterial({ roughness: .85 }), W.length);
  const capMesh = new THREE.InstancedMesh(unit, new THREE.MeshStandardMaterial({ roughness: .4, metalness: .5 }), W.length * 2);
  const baseMesh = new THREE.InstancedMesh(unit, new THREE.MeshStandardMaterial({ color: "#2d2638", roughness: .55 }), W.length);
  let ci = 0; const SC = new THREE.Vector3();
  W.forEach((w, i) => {
    const cx = (w.x1 + w.x2) / 2, cd = (w.d1 + w.d2) / 2, sx = w.x2 - w.x1, sz = w.d2 - w.d1, z = ZONES[w.zone];
    Q.identity(); P.set(cx, w.h / 2, -cd); SC.set(sx, w.h, sz); M.compose(P, Q, SC); wallMesh.setMatrixAt(i, M);
    wallMesh.setColorAt(i, C.set(w.kind === "cross" ? "#f3ede3" : z.panel));
    P.set(cx, .08, -cd); SC.set(sx + .02, .16, sz + .05); M.compose(P, Q, SC); baseMesh.setMatrixAt(i, M);
    if (w.kind === "cross") {
      // pita warna di kedua sisi (sisi depan ikut ruang sebelumnya, sisi belakang ikut ruang berikutnya)
      [[-1, ZONES[Math.max(0, w.zone - 1)]], [1, ZONES[w.zone]]].forEach(([sg, zz]) => { P.set(cx, 1.55, -(cd + sg * (sz / 2 + .012))); SC.set(sx, 2.3, .02); M.compose(P, Q, SC); capMesh.setMatrixAt(ci, M); capMesh.setColorAt(ci++, C.set(zz.panel)); });
    } else { P.set(cx, w.h + .04, -cd); SC.set(sx + .1, .08, sz + .08); M.compose(P, Q, SC); capMesh.setMatrixAt(ci, M); capMesh.setColorAt(ci++, C.set(z.trim)); }
  });
  capMesh.count = ci; wallMesh.castShadow = true; wallMesh.receiveShadow = true; scene.add(wallMesh, capMesh, baseMesh);
  // ambang atas pintu antar ruang + papan nama ruangan di atas pintu
  CROSS.forEach(([d, doors], ci2) => doors.forEach(x => {
    const lt = new THREE.Mesh(new THREE.BoxGeometry(DW * 2, HH - 3.2, CW_T), wallMat); lt.position.set(x, 3.2 + (HH - 3.2) / 2, -d); scene.add(lt);
    const arch = new THREE.Mesh(new THREE.BoxGeometry(DW * 2 + .3, .18, CW_T + .12), trimMat); arch.position.set(x, 3.2, -d); scene.add(arch);
    [-1, 1].forEach(sg => { const p = new THREE.Mesh(new THREE.BoxGeometry(.14, 3.2, CW_T + .12), trimMat); p.position.set(x + sg * (DW + .07), 1.6, -d); scene.add(p); });
    const next = ZONES[ci2 + 1], prev = ZONES[ci2];
    [[next, -1], [prev, 1]].forEach(([zz, sg]) => { const t = cvTex(512, 112, g => { g.fillStyle = zz.panel; g.beginPath(); rrect(g, 4, 4, 504, 104, 26); g.fill(); g.strokeStyle = zz.trim; g.lineWidth = 7; g.stroke(); g.fillStyle = "#fff"; g.font = "600 52px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(zz.name, 256, 60); });
      const s = new THREE.Mesh(new THREE.PlaneGeometry(2.3, .5), new THREE.MeshBasicMaterial({ map: t })); s.position.set(x, 3.75, -(d + sg * (CW_T / 2 + .02))); if (sg > 0) s.rotation.y = Math.PI; scene.add(s); });
  }));
  // bayangan lembut di kaki dinding (biar kerasa nempel ke lantai)
  { const aoT = cvTex(64, 64, (g, w2, h2) => { const gr = g.createLinearGradient(0, 0, 0, h2); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(.5, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, w2, h2); });
    const ao = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: aoT, transparent: true, opacity: .32, depthWrite: false, color: "#000" }), W.length + 2);
    W.forEach((w, i) => { const horiz = w.x2 - w.x1 > w.d2 - w.d1; const cx = (w.x1 + w.x2) / 2, cd = (w.d1 + w.d2) / 2;
      Q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2); if (!horiz) Q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2));
      P.set(cx, .009, -cd); SC.set((horiz ? w.x2 - w.x1 : w.d2 - w.d1) + .5, 1.3, 1); M.compose(P, Q, SC); ao.setMatrixAt(i, M); });
    [-1, 1].forEach((sg, k) => { Q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2)); P.set(sg * HALL_W / 2, .009, -DEPTH / 2); SC.set(DEPTH, 1.6, 1); M.compose(P, Q, SC); ao.setMatrixAt(W.length + k, M); });
    ao.renderOrder = 1; scene.add(ao); AO_MESH = ao; }

  // ---------- bingkai foto ----------
  const frameMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(FR_W, FR_H, .06), new THREE.MeshStandardMaterial({ roughness: .3, metalness: .65 }), SLOTS.length);
  const plateMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(PH_W + .07, PH_H + .07), new THREE.MeshStandardMaterial({ color: "#f6f1e8", roughness: 1 }), SLOTS.length);
  const lampBar = new THREE.InstancedMesh(new THREE.BoxGeometry(.46, .05, .07), new THREE.MeshStandardMaterial({ color: "#c9a25e", metalness: .8, roughness: .3 }), SLOTS.length);
  const lampArm = new THREE.InstancedMesh(new THREE.BoxGeometry(.03, .03, .2), lampBar.material, SLOTS.length);
  const wash = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.7, 1.55), new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending }), SLOTS.length);
  SLOTS.forEach((s, i) => {
    Q.setFromAxisAngle(UP, s.rot); const n = new THREE.Vector3(0, 0, 1).applyQuaternion(Q);
    P.set(s.x, (s.y || FRAME_Y), -s.d); M.compose(P, Q, S1); frameMesh.setMatrixAt(i, M); frameMesh.setColorAt(i, C.set(ZONES[zoneOf(s.zd)].trim));
    P.set(s.x, (s.y || FRAME_Y), -s.d).addScaledVector(n, .033); M.compose(P, Q, S1); plateMesh.setMatrixAt(i, M);
    P.set(s.x, (s.y || FRAME_Y) + FR_H / 2 + .16, -s.d).addScaledVector(n, .2); M.compose(P, Q, S1); lampBar.setMatrixAt(i, M);
    P.set(s.x, (s.y || FRAME_Y) + FR_H / 2 + .16, -s.d).addScaledVector(n, .1); M.compose(P, Q, S1); lampArm.setMatrixAt(i, M);
    P.set(s.x, (s.y || FRAME_Y) + .12, -s.d).addScaledVector(n, .012); M.compose(P, Q, S1); wash.setMatrixAt(i, M);
    s.nx = n.x; s.nz = n.z;
  });
  scene.add(wash, frameMesh, plateMesh, lampBar, lampArm);

  // ---------- lampu gantung ----------
  const lampPos = [];
  ZONES.forEach(z => { if (z.floor === "grass" || z.floor === "night") return; const len = z.d2 - z.d1; [.3, .7].forEach(f => [-11, 0, 11].forEach(x => lampPos.push([x, z.d1 + len * f]))); });
  const bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(.17, 12, 8), new THREE.MeshBasicMaterial({ color: "#fff1c9" }), lampPos.length);
  const shade = new THREE.InstancedMesh(new THREE.ConeGeometry(.34, .3, 14, 1, true), new THREE.MeshStandardMaterial({ color: "#d8b46a", side: THREE.DoubleSide, roughness: .35, metalness: .6 }), lampPos.length);
  const cord = new THREE.InstancedMesh(new THREE.CylinderGeometry(.012, .012, 1.75, 4), new THREE.MeshBasicMaterial({ color: "#6b6577" }), lampPos.length);
  lampPos.forEach(([x, d], i) => { M.makeTranslation(x, 4.25, -d); bulb.setMatrixAt(i, M); M.makeTranslation(x, 4.42, -d); shade.setMatrixAt(i, M); M.makeTranslation(x, 5.33, -d); cord.setMatrixAt(i, M); });
  scene.add(bulb, shade, cord);
  // pot kecil di atas sekat panjang
  const longParts = W.filter(w => w.kind === "part" && Math.max(w.x2 - w.x1, w.d2 - w.d1) >= 5);
  const potM = new THREE.InstancedMesh(new THREE.CylinderGeometry(.16, .12, .22, 10), new THREE.MeshStandardMaterial({ color: "#f1ebe1", roughness: .8 }), longParts.length * 2);
  const bushM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.24, 1), new THREE.MeshStandardMaterial({ color: "#6fa57f", roughness: .9, flatShading: true }), longParts.length * 2);
  longParts.forEach((w, i) => { const horiz = w.x2 - w.x1 > w.d2 - w.d1; [-1, 1].forEach((sd, k) => {
    const x = horiz ? (sd < 0 ? w.x1 + .4 : w.x2 - .4) : (w.x1 + w.x2) / 2, d = horiz ? (w.d1 + w.d2) / 2 : (sd < 0 ? w.d1 + .4 : w.d2 - .4);
    M.makeTranslation(x, PART_H + .19, -d); potM.setMatrixAt(i * 2 + k, M); M.makeTranslation(x, PART_H + .42, -d); bushM.setMatrixAt(i * 2 + k, M); bushM.setColorAt(i * 2 + k, C.set(["#6fa57f", "#88b98d", "#5e9a7d", "#c98aa5"][(i + k) % 4])); }); });
  scene.add(potM, bushM);

  // ---------- pohon ----------
  const trunkM = new THREE.MeshStandardMaterial({ color: "#6b4a33", roughness: .9 });
  const leafM = { round: new THREE.MeshStandardMaterial({ color: "#5f9a55", roughness: .85, flatShading: true }), sakura: new THREE.MeshStandardMaterial({ color: "#f4b3c9", roughness: .8, flatShading: true }), pine: new THREE.MeshStandardMaterial({ color: "#3f6f55", roughness: .85, flatShading: true }), snow: new THREE.MeshStandardMaterial({ color: "#f7fbff", roughness: .7, flatShading: true }) };
  const ico = new THREE.IcosahedronGeometry(1, 1), cone = new THREE.ConeGeometry(1, 1.3, 9);
  function tree(x, d, kind, s = 1) {
    const g = new THREE.Group(); g.position.set(x, 0, -d); scene.add(g);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(.12 * s, .2 * s, (kind === "pine" ? 1 : 2.2) * s, 8), trunkM); tr.position.y = (kind === "pine" ? .5 : 1.1) * s; g.add(tr);
    if (kind === "pine") { [[1.1, 1.4], [.85, 2.2], [.6, 2.9]].forEach(([r, y]) => { const c = new THREE.Mesh(cone, leafM.pine); c.scale.set(r * s, s, r * s); c.position.y = y * s; g.add(c); const sn = new THREE.Mesh(cone, leafM.snow); sn.scale.set(r * s * .55, s * .4, r * s * .55); sn.position.y = (y + .42) * s; g.add(sn); }); }
    else { const pts = kind === "sakura" ? [[0, 3, 0, 1.5], [1, 2.7, .3, 1.1], [-1, 2.8, -.2, 1.15], [.3, 3.4, -.8, 1], [-.4, 2.6, .9, .95], [.8, 3.3, .8, .9]] : [[0, 2.7, 0, 1], [.6, 2.4, .3, .75], [-.55, 2.5, -.2, .8], [.1, 3.2, -.2, .7]];
      pts.forEach(([a, b, c, r]) => { const m = new THREE.Mesh(ico, leafM[kind]); m.position.set(a * s, b * s, c * s); m.scale.setScalar(r * s); m.rotation.set(a, b, c); g.add(m); }); }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    DECOR_BLOCKS.push([x - .3 * s, x + .3 * s, d - .3 * s, d + .3 * s]);
    ANIM.push(t => { g.rotation.z = Math.sin(t * .7 + x) * .012; });
    return g;
  }
  // bangku
  const benchSpots = [[-8.6, 10], [8.6, 10], [-10, 18], [-7, 48.6], [0, 59.6], [-9, 65], [9, 71.2], [-4, 80]];
  const seat = new THREE.InstancedMesh(new THREE.BoxGeometry(1.9, .1, .5), new THREE.MeshStandardMaterial({ color: "#b98a5e", roughness: .55 }), benchSpots.length);
  const legs = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, .4, .38), new THREE.MeshStandardMaterial({ color: "#2f3474", roughness: .8 }), benchSpots.length);
  const cushion = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, .06, .42), new THREE.MeshStandardMaterial({ roughness: 1 }), benchSpots.length);
  benchSpots.forEach(([x, d], i) => { M.makeTranslation(x, .45, -d); seat.setMatrixAt(i, M); M.makeTranslation(x, .2, -d); legs.setMatrixAt(i, M); M.makeTranslation(x, .53, -d); cushion.setMatrixAt(i, M); cushion.setColorAt(i, C.set(ZONES[zoneOf(d)].rug)); });
  seat.castShadow = legs.castShadow = true; scene.add(seat, legs, cushion);
  benchSpots.forEach(([x, d]) => DECOR_BLOCKS.push([x - .95, x + .95, d - .25, d + .25]));

  // ---------- Lobi: air mancur, tanaman besar, berkas cahaya ----------
  {
    const stone = new THREE.MeshStandardMaterial({ color: "#efe7da", roughness: .45 });
    const F = { x: 0, d: 6.6 };
    const prof = [[0, 0], [2.1, 0], [2.2, .1], [2.2, .55], [2.05, .6], [1.95, .25], [0, .25]].map(([a, b]) => new THREE.Vector2(a, b));
    const basin = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), stone); basin.position.set(F.x, 0, -F.d); basin.castShadow = true; scene.add(basin);
    const waterM = new THREE.MeshStandardMaterial({ color: "#5fb2d4", roughness: .05, metalness: .2, transparent: true, opacity: .85, envMapIntensity: 2 });
    const water = new THREE.Mesh(new THREE.CircleGeometry(1.97, 48), waterM); water.rotation.x = -Math.PI / 2; water.position.set(F.x, .5, -F.d); scene.add(water);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(.22, .32, 1.4, 20), stone); ped.position.set(F.x, .9, -F.d); scene.add(ped);
    const bowl = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.9, .15], [.95, .3], [.85, .32], [0, .2]].map(([a, b]) => new THREE.Vector2(a, b)), 36), stone); bowl.position.set(F.x, 1.55, -F.d); scene.add(bowl);
    const w2 = new THREE.Mesh(new THREE.CircleGeometry(.84, 36), waterM); w2.rotation.x = -Math.PI / 2; w2.position.set(F.x, 1.82, -F.d); scene.add(w2);
    // percikan air
    const SN = mobile ? 90 : 160; const sg = new THREE.BufferGeometry(); const sp = new Float32Array(SN * 3), sv = new Float32Array(SN * 3);
    const reset = i => { const a = Math.random() * 7; sp[i * 3] = F.x; sp[i * 3 + 1] = 2.2; sp[i * 3 + 2] = -F.d; sv[i * 3] = Math.cos(a) * (.5 + Math.random() * .4); sv[i * 3 + 1] = 1.6 + Math.random() * .9; sv[i * 3 + 2] = Math.sin(a) * (.5 + Math.random() * .4); };
    for (let i = 0; i < SN; i++) { reset(i); sp[i * 3 + 1] = -9; }
    sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    const spray = new THREE.Points(sg, new THREE.PointsMaterial({ color: "#d9f3ff", size: .07, transparent: true, opacity: .8, depthWrite: false })); spray.frustumCulled = false; scene.add(spray);
    let k0 = 0; ANIM.push((t, dt) => { if (st.d > 22) return; for (let n = 0; n < 4; n++) reset(k0++ % SN);
      for (let i = 0; i < SN; i++) { if (sp[i * 3 + 1] < -5) continue; sv[i * 3 + 1] -= 4.5 * dt; sp[i * 3] += sv[i * 3] * dt; sp[i * 3 + 1] += sv[i * 3 + 1] * dt; sp[i * 3 + 2] += sv[i * 3 + 2] * dt; if (sp[i * 3 + 1] < .5) sp[i * 3 + 1] = -9; }
      sg.attributes.position.needsUpdate = true; water.material.opacity = .82 + Math.sin(t * 2) * .03; });
    DECOR_BLOCKS.push([F.x - 2.2, F.x + 2.2, F.d - 2.2, F.d + 2.2]);
    // berkas cahaya dari atap
    const beamM = new THREE.MeshBasicMaterial({ color: "#fff3d6", transparent: true, opacity: .07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    [[-3.5, 5], [3, 8], [0, 3]].forEach(([x, d], i) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(.9, 2.2, HH, 20, 1, true), beamM.clone()); c.position.set(x, HH / 2, -d); c.rotation.z = .12 * (i - 1); scene.add(c); ANIM.push(t => { c.material.opacity = .05 + Math.sin(t * .8 + i * 2) * .02; }); });
    // pot tanaman besar di sudut lobi
    [[-13.6, 11], [13.6, 11]].forEach(([x, d]) => { const pot = new THREE.Mesh(new THREE.CylinderGeometry(.6, .45, .9, 20), new THREE.MeshStandardMaterial({ color: "#2f3474", roughness: .4, metalness: .2 })); pot.position.set(x, .45, -d); scene.add(pot); const t = tree(x, d, "round", .7); t.position.y = .8; });
    // karpet bundar
    flat(new THREE.Mesh(new THREE.RingGeometry(2.6, 3.6, 48), new THREE.MeshStandardMaterial({ color: "#7a2a3c", roughness: 1 })), F.x, F.d, .012);
    // papan selamat datang
    const t = cvTex(1024, 220, g => { g.fillStyle = "#23264a"; g.beginPath(); rrect(g, 4, 4, 1016, 212, 40); g.fill(); g.strokeStyle = "#d8b46a"; g.lineWidth = 8; g.stroke(); g.fillStyle = "#f3d38f"; g.font = "600 92px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Galeri Kenangan Casa", 512, 96); g.fillStyle = "#cfd2f5"; g.font = "600 38px Manrope, sans-serif"; g.fillText("selamat jalan-jalan ♡", 512, 172); });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.12), new THREE.MeshBasicMaterial({ map: t })); sign.position.set(0, 4.7, -(12 - CW_T / 2 - .03)); sign.rotation.y = 0; scene.add(sign);
  }

  // ---------- Taman Mint: kolam ikan, pohon, jalan setapak ----------
  {
    const PD = { x: -7, d: 44, r: 2.6 };
    const water = new THREE.Mesh(new THREE.CircleGeometry(PD.r, 48), new THREE.MeshStandardMaterial({ color: "#2f7f8f", roughness: .04, metalness: .25, envMapIntensity: 2.2 })); water.rotation.x = -Math.PI / 2; water.position.set(PD.x, .06, -PD.d); scene.add(water);
    const rim = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.32, 0), new THREE.MeshStandardMaterial({ color: "#a9a296", roughness: .8, flatShading: true }), 30);
    for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2; Q.setFromEuler(new THREE.Euler(i, i * 2, 0)); P.set(PD.x + Math.cos(a) * (PD.r + .15), .12, -(PD.d + Math.sin(a) * (PD.r + .15))); SC.set(1 + (i % 3) * .15, .7, 1); M.compose(P, Q, SC); rim.setMatrixAt(i, M); } scene.add(rim);
    const lily = new THREE.MeshStandardMaterial({ color: "#5d9d4c", roughness: .8, side: THREE.DoubleSide });
    [[-1, .5], [.8, -.9], [1.2, 1], [-.4, -1.4]].forEach(([a, b]) => { const l = new THREE.Mesh(new THREE.CircleGeometry(.32, 16, .3, 5.8), lily); l.rotation.x = -Math.PI / 2; l.position.set(PD.x + a, .075, -(PD.d + b)); scene.add(l); });
    const koiM = [new THREE.MeshStandardMaterial({ color: "#ff7a3d", roughness: .4 }), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .4 }), new THREE.MeshStandardMaterial({ color: "#ffb13d", roughness: .4 })];
    const kois = koiM.map((m, i) => { const k = new THREE.Mesh(new THREE.SphereGeometry(.14, 10, 6), m); k.scale.set(1.9, .5, .8); scene.add(k); return k; });
    ANIM.push(t => { if (Math.abs(st.d - PD.d) > 16) return; kois.forEach((k, i) => { const a = t * (.35 + i * .08) + i * 2.1, r = 1.1 + i * .4;
      if (feedT > 0 && feedAt) { const tx = feedAt.x + Math.cos(t * 3 + i * 2) * .3, td = feedAt.d + Math.sin(t * 3 + i * 2) * .3; const cx2 = k.position.x, cd2 = -k.position.z; const nx = cx2 + (tx - cx2) * .04, nd = cd2 + (td - cd2) * .04; k.rotation.y = Math.atan2(-(nd - cd2), nx - cx2); k.position.set(nx, .035, -nd); }
      else { k.position.set(PD.x + Math.cos(a) * r, .035, -(PD.d + Math.sin(a) * r)); k.rotation.y = -a; } }); });
    DECOR_BLOCKS.push([PD.x - PD.r - .2, PD.x + PD.r + .2, PD.d - PD.r - .2, PD.d + PD.r + .2]);
    tree(9, 45, "round", 1.35); tree(-17, 38.6, "round"); tree(17.5, 46.5, "round", .9); tree(-15.5, 48, "round", .85); tree(3.5, 48.3, "round", .8); tree(18, 38.8, "round", .9); tree(-11.5, 41, "round", .7);
    // jalan setapak batu
    const stoneM = new THREE.InstancedMesh(new THREE.CylinderGeometry(.42, .45, .05, 14), new THREE.MeshStandardMaterial({ color: "#d9d2c3", roughness: .9 }), 40); let k = 0;
    const path = [[0, 36.6], [.6, 37.8], [.2, 39], [-1.2, 40.2], [-2.4, 41.4], [-3.6, 42.6], [-3.4, 44.2], [-2.6, 45.6], [-3.6, 46.8], [-5.2, 47.6], [-7.2, 47.4], [-9, 47.8], [-10.4, 48.9], [-11, 49.6],
      [-2.2, 45.6], [-.8, 46.2], [.8, 46.6], [2.2, 47], [3.8, 46.4], [5.6, 46.8], [7.2, 47.6], [8.8, 48.2], [10.2, 48.9], [11, 49.6]];
    path.forEach(([x, d], i) => { Q.identity(); P.set(x, .025, -d); SC.set(1 - (i % 3) * .1, 1, 1); M.compose(P, Q, SC); stoneM.setMatrixAt(k++, M); }); stoneM.count = k; scene.add(stoneM);
    // bunga-bunga kecil
    const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.08, 0), new THREE.MeshStandardMaterial({ roughness: .8 }), 160); let fi = 0;
    for (let i = 0; i < 400 && fi < 160; i++) { const x = (Math.random() - .5) * 42, d = 36.6 + Math.random() * 13; if (Math.hypot(x - PD.x, d - PD.d) < PD.r + .6) continue; M.makeTranslation(x, .06, -d); fl.setMatrixAt(fi, M); fl.setColorAt(fi++, C.set(["#ffd1e0", "#fff3a6", "#d6c6ff", "#ffffff"][i % 4])); }
    fl.count = fi; scene.add(fl);
  }

  // ---------- Salju: pohon cemara & patung es ----------
  {
    tree(-5, 52.6, "pine", 1.1); tree(5, 60.6, "pine", 1); tree(-12, 60.2, "pine", 1.2); tree(13.5, 52.8, "pine", .95); tree(11, 60.6, "pine", .8);
    const iceM = new THREE.MeshStandardMaterial({ color: "#cdeeff", roughness: .05, metalness: .1, transparent: true, opacity: .78, envMapIntensity: 2.5, emissive: "#2a6f9a", emissiveIntensity: .25 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1, .5, 6), iceM); base.position.set(0, .25, -55.6); scene.add(base);
    const ice = new THREE.Group(); ice.position.set(0, .5, -55.6); scene.add(ice);
    [[0, 1.1, 0, .55, 1.7], [.42, .7, .1, .3, 1], [-.4, .65, -.15, .32, 1.1], [.1, .5, .45, .25, .8], [-.15, .55, -.45, .25, .7]].forEach(([x, y, z, r, hh]) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(r, 0), iceM); m.scale.y = hh / r * .7; m.position.set(x, y, z); ice.add(m); });
    ANIM.push(t => { ice.rotation.y = t * .25; });
    DECOR_BLOCKS.push([-1, 1, 54.6, 56.6]);
    const snowPile = new THREE.InstancedMesh(new THREE.SphereGeometry(.5, 10, 6), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .85 }), 14);
    for (let i = 0; i < 14; i++) { const x = (i % 2 ? 1 : -1) * (20.8 - (i % 3) * .3), d = 51 + i * .8; Q.identity(); P.set(x, 0, -d); SC.set(1.4, .35, 1); M.compose(P, Q, SC); snowPile.setMatrixAt(i, M); } scene.add(snowPile);
  }

  // ---------- Sakura: pohon besar di tengah ----------
  {
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.75, .45, 32), new THREE.MeshStandardMaterial({ color: "#efe7da", roughness: .5 })); pl.position.set(0, .22, -68); scene.add(pl);
    const soil = new THREE.Mesh(new THREE.CircleGeometry(1.55, 32), new THREE.MeshStandardMaterial({ color: "#5a4030", roughness: 1 })); soil.rotation.x = -Math.PI / 2; soil.position.set(0, .455, -68); scene.add(soil);
    const big = tree(0, 68, "sakura", 1.25); big.position.y = .45; SAK_TREE = big; DECOR_BLOCKS.push([-1.8, 1.8, 66.2, 69.8]);
    tree(-19.5, 64, "sakura", .8); tree(19.5, 72.3, "sakura", .75);
    const pet = new THREE.InstancedMesh(new THREE.CircleGeometry(.05, 5), new THREE.MeshStandardMaterial({ color: "#f6bcd0", roughness: 1, side: THREE.DoubleSide }), 220);
    for (let i = 0; i < 220; i++) { const a = Math.random() * 7, r = 1.8 + Math.random() * 5; Q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, a)); P.set(Math.cos(a) * r, .012, -(68 + Math.sin(a) * r)); M.compose(P, Q, S1); pet.setMatrixAt(i, M); } scene.add(pet);
  }

  // ---------- Langit Malam: plafon penuh bintang & bulan ----------
  {
    const z = ZONES.find(q => q.floor === "night"); const len = z.d2 - z.d1;
    const dark = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, len - CW_T), new THREE.MeshBasicMaterial({ color: "#0d0f24" })); dark.rotation.x = Math.PI / 2; dark.position.set(0, HH - .3, -(z.d1 + len / 2)); scene.add(dark);
    const N = 500; const g = new THREE.BufferGeometry(); const p = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { p[i * 3] = (Math.random() - .5) * (HALL_W - 1); p[i * 3 + 1] = HH - .32 - Math.random() * .4; p[i * 3 + 2] = -(z.d1 + .5 + Math.random() * (len - 1)); }
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    const stars = new THREE.Points(g, new THREE.PointsMaterial({ map: dotTexture(), color: "#fff6d8", size: .12, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(stars);
    ANIM.push(t => { stars.material.opacity = .75 + Math.sin(t * 2.2) * .2; });
    const moon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 32, 20), new THREE.MeshStandardMaterial({ color: "#fff3cf", emissive: "#ffe9a8", emissiveIntensity: .9, roughness: .9 })); moon.position.set(14, 4.6, -(z.d1 + 3)); scene.add(moon);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(255,240,190,1)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .6 })); halo.scale.set(5, 5, 1); halo.position.copy(moon.position); scene.add(halo);
    // titik cahaya di lantai
    const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(.06, 10), new THREE.MeshBasicMaterial({ color: "#9fb4ff" }), 120); let k = 0;
    for (let d = z.d1 + .8; d < z.d2 - .5 && k < 120; d += .55) [-9, 15].forEach(x => { if (k >= 120) return; M.makeRotationX(-Math.PI / 2); M.setPosition(x + Math.sin(d) * .6, .012, -d); dots.setMatrixAt(k++, M); }); dots.count = k; scene.add(dots);
  }
  // Lavender: pot lavender
  { const pots = new THREE.InstancedMesh(new THREE.CylinderGeometry(.28, .22, .45, 14), new THREE.MeshStandardMaterial({ color: "#efe7da", roughness: .6 }), 8);
    const lav = new THREE.InstancedMesh(new THREE.ConeGeometry(.08, .55, 5), new THREE.MeshStandardMaterial({ color: "#9b7fd6", roughness: .8 }), 8 * 9); let li = 0;
    [[-20.5, 88], [20.5, 88], [-20.5, 100.5], [20.5, 100.5], [-8, 88.3], [8, 100.5], [-8, 100.5], [8, 88.3]].forEach(([x, d], i) => { M.makeTranslation(x, .22, -d); pots.setMatrixAt(i, M); for (let k = 0; k < 9; k++) { M.makeTranslation(x + Math.cos(k) * .13, .7 + (k % 3) * .06, -(d + Math.sin(k) * .13)); lav.setMatrixAt(li++, M); } DECOR_BLOCKS.push([x - .35, x + .35, d - .35, d + .35]); });
    scene.add(pots, lav); }
  // ---------- balkon lantai 2 di lobi ----------
  {
    const lz = ZONES[0];
    const topT = parquetTexture(); topT.repeat.set(1, 3);
    const boxM = new THREE.MeshStandardMaterial({ color: lz.panel, roughness: .8 });
    const topM = new THREE.MeshStandardMaterial({ map: topT, roughness: .45, envMapIntensity: 1.2 });
    const glassM = new THREE.MeshStandardMaterial({ color: "#cfe6ff", roughness: .05, metalness: .2, transparent: true, opacity: .22, envMapIntensity: 2, side: THREE.DoubleSide, depthWrite: false });
    const stepM = new THREE.MeshStandardMaterial({ color: "#efe7da", roughness: .5 });
    const W2 = HALL_W / 2 - BAL.xi, L2 = BAL.d2 - BAL.d1, cd = (BAL.d1 + BAL.d2) / 2;
    [-1, 1].forEach(sg => {
      const cx = sg * (BAL.xi + W2 / 2);
      const box = new THREE.Mesh(new THREE.BoxGeometry(W2, BAL.y - .02, L2), boxM); box.position.set(cx, (BAL.y - .02) / 2, -cd); box.castShadow = box.receiveShadow = true; scene.add(box);
      const top = new THREE.Mesh(new THREE.PlaneGeometry(W2, L2), topM); top.rotation.x = -Math.PI / 2; top.position.set(cx, BAL.y + .001, -cd); top.receiveShadow = true; scene.add(top);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(.12, .14, L2 + .12), trimMat); lip.position.set(sg * BAL.xi, BAL.y - .05, -cd); scene.add(lip);
      // pagar kaca + pegangan emas (ada celah di ujung atas tangga)
      const gap1 = BAL.s1, gap2 = BAL.s2;
      [[BAL.d1, gap1], [gap2, BAL.d2]].forEach(([a, b]) => { const len = b - a, m = (a + b) / 2;
        const gl = new THREE.Mesh(new THREE.PlaneGeometry(len, .9), glassM); gl.rotation.y = Math.PI / 2; gl.position.set(sg * BAL.xi, BAL.y + .5, -m); scene.add(gl);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(.06, .06, len), trimMat); rail.position.set(sg * BAL.xi, BAL.y + .97, -m); scene.add(rail);
        for (let q = a; q <= b + .01; q += Math.max(.5, len / Math.ceil(len / 1.6))) { const post = new THREE.Mesh(new THREE.BoxGeometry(.05, 1, .05), trimMat); post.position.set(sg * BAL.xi, BAL.y + .5, -q); scene.add(post); } });
      [BAL.d1, BAL.d2].forEach(q => { const gl = new THREE.Mesh(new THREE.PlaneGeometry(W2, .9), glassM); gl.position.set(cx, BAL.y + .5, -q); scene.add(gl); const rail = new THREE.Mesh(new THREE.BoxGeometry(W2, .06, .06), trimMat); rail.position.set(cx, BAL.y + .97, -q); scene.add(rail); });
      // tangga: turun dari pinggir balkon ke arah tengah lobi
      const n = 16, run = BAL.xi - BAL.sb, sl = run / n, sw = BAL.s2 - BAL.s1, sm = (BAL.s1 + BAL.s2) / 2;
      const steps = new THREE.InstancedMesh(new THREE.BoxGeometry(sl + .02, 1, sw), stepM, n);
      for (let i = 0; i < n; i++) { const ax = BAL.sb + (i + .5) * sl, hh = BAL.y * (i + 1) / n; Q.identity(); P.set(sg * ax, hh / 2, -sm); SC.set(1, hh, 1); M.compose(P, Q, SC); steps.setMatrixAt(i, M); }
      steps.castShadow = steps.receiveShadow = true; scene.add(steps);
      const carpet = new THREE.InstancedMesh(new THREE.BoxGeometry(sl + .02, .02, sw - .5), new THREE.MeshStandardMaterial({ color: "#7a2a3c", roughness: 1 }), n);
      for (let i = 0; i < n; i++) { const ax = BAL.sb + (i + .5) * sl; M.makeTranslation(sg * ax, BAL.y * (i + 1) / n + .011, -sm); carpet.setMatrixAt(i, M); } scene.add(carpet);
      const len = Math.hypot(run, BAL.y), ang = Math.atan2(BAL.y, run);
      [BAL.s1 + .04, BAL.s2 - .04].forEach(q => {
        const hr = new THREE.Mesh(new THREE.BoxGeometry(len, .06, .06), trimMat); hr.position.set(sg * (BAL.sb + run / 2), BAL.y / 2 + .95, -q); hr.rotation.z = sg * ang; scene.add(hr);
        const sk = new THREE.Mesh(new THREE.BoxGeometry(len, .22, .08), trimMat); sk.position.set(sg * (BAL.sb + run / 2), BAL.y / 2 + .02, -q); sk.rotation.z = sg * ang; scene.add(sk);
        for (let ax = BAL.sb + .3; ax < BAL.xi; ax += .7) { const hh = BAL.y * (ax - BAL.sb) / run; const post = new THREE.Mesh(new THREE.BoxGeometry(.04, .95, .04), trimMat); post.position.set(sg * ax, hh + .48, -q); scene.add(post); }
        const np = new THREE.Mesh(new THREE.CylinderGeometry(.09, .11, 1.1, 12), trimMat); np.position.set(sg * (BAL.sb + .05), .55, -q); scene.add(np);
        const ball = new THREE.Mesh(new THREE.SphereGeometry(.12, 14, 10), trimMat); ball.position.set(sg * (BAL.sb + .05), 1.15, -q); scene.add(ball);
        DECOR_BLOCKS.push([sg * (BAL.sb + .05) - .15, sg * (BAL.sb + .05) + .15, q - .15, q + .15]);
      });
      // pot tanaman di balkon
      [1.6, 10.2].forEach(d => { const pot = new THREE.Mesh(new THREE.CylinderGeometry(.42, .32, .7, 18), new THREE.MeshStandardMaterial({ color: "#efe7da", roughness: .5 })); pot.position.set(sg * 20.6, BAL.y + .35, -d); scene.add(pot); const t = tree(sg * 20.6, d, "round", .55); t.position.y = BAL.y + .6; DECOR_BLOCKS.pop(); });
    });
  }

  // ---------- ruang rahasia: tempat nongkrong anak Casa ----------
  const SECRET = { open: false, t: 0, shelf: null, lid: null, chestOpen: false };
  const SECRET_G = new THREE.Group(); SECRET_G.visible = false; scene.add(SECRET_G);
  {
    const add = o => { SECRET_G.add(o); return o; };
    const SH = 5, cx = (SR.x1 + SR.x2) / 2, cd = (SR.d1 + SR.d2) / 2, sw = SR.x2 - SR.x1, sl = SR.d2 - SR.d1;
    const fT = parquetTexture(); fT.repeat.set(4, 4);
    const fl = add(new THREE.Mesh(new THREE.PlaneGeometry(sw, sl), new THREE.MeshStandardMaterial({ map: fT, roughness: .5, color: "#e8c9a6" }))); fl.rotation.x = -Math.PI / 2; fl.position.set(cx, 0, -cd);
    // wallpaper langit: awan, bintang, hati, pinguin kecil
    const wpT = cvTex(512, 512, (g, W) => { const gr = g.createLinearGradient(0, 0, 0, W); gr.addColorStop(0, "#8fc9f3"); gr.addColorStop(1, "#b9dff9"); g.fillStyle = gr; g.fillRect(0, 0, W, W);
      let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      g.fillStyle = "rgba(255,255,255,.75)"; for (let i = 0; i < 7; i++) { const x = rnd() * W, y = rnd() * W; [[0, 0, 34], [28, 6, 26], [-28, 8, 24], [12, -12, 22]].forEach(([a, b, r]) => { g.beginPath(); g.ellipse((x + a + W) % W, (y + b + W) % W, r, r * .8, 0, 0, 7); g.fill(); }); }
      g.font = "26px serif"; g.textAlign = "center"; g.textBaseline = "middle"; for (let i = 0; i < 10; i++) g.fillText(["⭐", "💛", "✨", "🩷"][i % 4], rnd() * W, rnd() * W);
      for (let i = 0; i < 5; i++) { const x = 40 + rnd() * (W - 80), y = 40 + rnd() * (W - 80); g.fillStyle = "#2c2f3d"; g.beginPath(); g.ellipse(x, y, 13, 17, 0, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x, y + 3, 8, 11, 0, 0, 7); g.fill(); g.fillStyle = "#8eb0dc"; g.beginPath(); g.ellipse(x, y - 13, 12, 7, 0, Math.PI, 0); g.fill(); g.fillStyle = "#f4a23a"; g.beginPath(); g.arc(x, y - 4, 2.5, 0, 7); g.fill(); } }, [1, 1]);
    const wm = new THREE.MeshStandardMaterial({ map: wpT, roughness: .9 });
    const ceil = add(new THREE.Mesh(new THREE.PlaneGeometry(sw, sl), new THREE.MeshStandardMaterial({ color: "#fff6ee", roughness: .9, emissive: "#5a4a45", emissiveIntensity: .5 }))); ceil.rotation.x = Math.PI / 2; ceil.position.set(cx, SH, -cd);
    const back = add(new THREE.Mesh(new THREE.PlaneGeometry(sl, SH), wm)); back.position.set(SR.x1, SH / 2, -cd); back.rotation.y = Math.PI / 2;
    [[SR.d1, Math.PI], [SR.d2, 0]].forEach(([d, ry]) => { const w = add(new THREE.Mesh(new THREE.PlaneGeometry(sw, SH), wm)); w.position.set(cx, SH / 2, -d); w.rotation.y = ry; });
    [[SR.d1, SR.door - SR.dw], [SR.door + SR.dw, SR.d2]].forEach(([a, b]) => { const w = add(new THREE.Mesh(new THREE.PlaneGeometry(b - a, SH), wm)); w.position.set(SR.x2 - .01, SH / 2, -(a + b) / 2); w.rotation.y = -Math.PI / 2; });
    { const w = add(new THREE.Mesh(new THREE.PlaneGeometry(SR.dw * 2, SH - 2.6), wm)); w.position.set(SR.x2 - .01, 2.6 + (SH - 2.6) / 2, -SR.door); w.rotation.y = -Math.PI / 2; }
    const sign = add(new THREE.Mesh(new THREE.PlaneGeometry(5, 1.07), new THREE.MeshBasicMaterial({ map: cvTex(1024, 220, g => { g.shadowColor = "#ffffff"; g.shadowBlur = 20; g.fillStyle = "#2f4f9a"; g.font = "italic 600 96px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Hai, penjelajah ✦", 512, 100); g.shadowBlur = 0; g.fillStyle = "#7a4a8a"; g.font = "600 40px Manrope, sans-serif"; g.fillText("kamu udah nemu semua ikan emas", 512, 182); }), transparent: true })));
    sign.position.set(SR.x1 + .02, 3.1, -cd); sign.rotation.y = Math.PI / 2;
    // lampu kerlip
    const fairy = add(new THREE.InstancedMesh(new THREE.SphereGeometry(.045, 8, 6), new THREE.MeshBasicMaterial({ color: "#fff" }), 200)); let fi = 0;
    const cols = ["#ffd27a", "#ffb3e6", "#a8e6ff", "#c9ffb3"];
    for (let k = 0; k < 60; k++) { const d = SR.d1 + .3 + k * (sl - .6) / 59; M.makeTranslation(SR.x1 + .05, SH - .4 - Math.abs(Math.sin(k * .5)) * .3, -d); fairy.setMatrixAt(fi, M); fairy.setColorAt(fi++, C.set(cols[k % 4])); }
    [SR.d1 + .05, SR.d2 - .05].forEach(d => { for (let k = 0; k < 60; k++) { const x = SR.x1 + .3 + k * (sw - .6) / 59; M.makeTranslation(x, SH - .4 - Math.abs(Math.sin(k * .5)) * .3, -d); fairy.setMatrixAt(fi, M); fairy.setColorAt(fi++, C.set(cols[(k + 1) % 4])); } });
    fairy.count = fi;
    { const pl = new THREE.PointLight("#fff0dc", 16, 28, 1.1); pl.position.set(cx, SH - .6, -cd); scene.add(pl); SECRET.light = pl; }
    // lis dinding bawah warna pink biar nggak polos
    { const wz = new THREE.MeshStandardMaterial({ color: "#4a8fd0", roughness: .85 });
      const wsc = (w, x, d, ry) => { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, 1.1), wz)); m.position.set(x, .55, -d); m.rotation.y = ry; };
      wsc(sl, SR.x1 + .01, cd, Math.PI / 2); wsc(sw, cx, SR.d1 + .01, 0); wsc(sw, cx, SR.d2 - .01, Math.PI);
      [[SR.d1, SR.door - SR.dw], [SR.door + SR.dw, SR.d2]].forEach(([a2, b2]) => wsc(b2 - a2, SR.x2 - .02, (a2 + b2) / 2, -Math.PI / 2));
      const lamps = add(new THREE.InstancedMesh(new THREE.CylinderGeometry(.5, .5, .05, 24), new THREE.MeshBasicMaterial({ color: "#fff3dd" }), 9)); let li2 = 0;
      [-1, 0, 1].forEach(i => [-1, 0, 1].forEach(j => { M.makeTranslation(cx + i * 7, SH - .03, -(cd + j * 6.5)); lamps.setMatrixAt(li2++, M); })); }
    // wallpaper diulang tiap 2,6 meter
    SECRET_G.children.forEach(o => { if (o.material === wm && o.geometry.parameters) { const { width, height } = o.geometry.parameters; const uv = o.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width / 2.6, uv.getY(i) * height / 2.6); uv.needsUpdate = true; } });
    // bingkai foto anak Casa di dinding (fotonya dimuat pas ruangan dibuka)
    SECRET.frames = [];
    { const fwood = new THREE.MeshStandardMaterial({ color: "#f3e6cf", roughness: .5 });
      [[SR.x2 - .03, 86.4, 2.3, -Math.PI / 2], [SR.x2 - .03, 89.2, 2.5, -Math.PI / 2], [SR.x2 - .03, 100.1, 2.5, -Math.PI / 2], [SR.x2 - .03, 103.2, 2.3, -Math.PI / 2],
       [SR.x1 + .03, 85.0, 2.6, Math.PI / 2], [SR.x1 + .03, 90.6, 2.7, Math.PI / 2], [SR.x1 + .03, 98.2, 2.7, Math.PI / 2], [SR.x1 + .03, 101.6, 3.35, Math.PI / 2]].forEach(([x, d, y, ry], i) => {
        const g = new THREE.Group(); g.position.set(x, y, -d); g.rotation.y = ry; g.rotation.z = (i % 3 - 1) * .03; add(g);
        const fr = new THREE.Mesh(new THREE.BoxGeometry(1.3, .95, .05), fwood); g.add(fr);
        const ph = new THREE.Mesh(new THREE.PlaneGeometry(1.14, .79), new THREE.MeshBasicMaterial({ color: "#dfe9f3" })); ph.position.z = .03; g.add(ph);
        const heart = new THREE.Mesh(new THREE.PlaneGeometry(.22, .22), new THREE.MeshBasicMaterial({ map: cvTex(64, 64, gg => { gg.font = "48px serif"; gg.textAlign = "center"; gg.textBaseline = "middle"; gg.fillText(["💙", "⭐", "🩷", "✨"][i % 4], 32, 36); }), transparent: true })); heart.position.set(.55, .4, .04); g.add(heart);
        SECRET.frames.push(ph); }); }
    // tulisan neon
    { const neon = add(new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), new THREE.MeshBasicMaterial({ map: cvTex(1024, 256, g => { g.shadowColor = "#ff6fb5"; g.shadowBlur = 40; g.strokeStyle = "#ffd1ea"; g.lineWidth = 10; g.font = "italic 700 150px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.strokeText("Casa ♡", 512, 128); g.shadowBlur = 0; g.fillStyle = "#fff5fb"; g.fillText("Casa ♡", 512, 128); }), transparent: true, depthWrite: false })));
      neon.position.set(-40.2, 3.75, -(SR.d1 + .03)); }
    // ---- isi ruangan: ditulis di koordinat lama lalu disebar ke ruangan yang lebih luas ----
    const S0 = { x1: -38, x2: -22, d1: 86, d2: 102 }; const SRN = SR;
    const T = (x, d) => [-22 + (x + 22) * 1.5, 94 + (d - 94) * 1.375];
    const childStart = SECRET_G.children.length, blockStart = DECOR_BLOCKS.length;
    // karpet
    [["#c76a9b", -28, 94, 3], ["#6a8fc7", -34.5, 98.5, 2.2], ["#8fc76a", -26, 99.6, 2.4]].forEach(([c, x, d, r]) => { const rug = add(new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshStandardMaterial({ color: c, roughness: 1 }))); rug.rotation.x = -Math.PI / 2; rug.position.set(x, .01, -d); });
    const block = (x1, x2, d1, d2) => DECOR_BLOCKS.push([x1, x2, d1, d2]);
    // ---- furnitur ----
    const wood = new THREE.MeshStandardMaterial({ color: "#7a4a2a", roughness: .7 }), dark = new THREE.MeshStandardMaterial({ color: "#1d1d26", roughness: .4 });
    const goldB = new THREE.MeshStandardMaterial({ color: "#ffcf4a", metalness: .85, roughness: .25 });
    const box = (w, h, dd, mat, x, y, d, ry = 0) => { const m = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), mat)); m.position.set(x, y, -d); m.rotation.y = ry; return m; };
    const bean = (x, d, c, r = .6) => { const b = add(new THREE.Mesh(new THREE.SphereGeometry(r, 18, 10), new THREE.MeshStandardMaterial({ color: c, roughness: .95 }))); b.scale.y = .5; b.position.set(x, r * .45, -d); block(x - r * .8, x + r * .8, d - r * .8, d + r * .8); };
    const sofa = (x, d, ry, c) => { const g = new THREE.Group(); g.position.set(x, 0, -d); g.rotation.y = ry; add(g); const m = new THREE.MeshStandardMaterial({ color: c, roughness: .9 });
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(2.2, .42, .9), m); s1.position.y = .21; g.add(s1); const s2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, .7, .22), m); s2.position.set(0, .6, -.34); g.add(s2);
      [-1, 1].forEach(sg => { const a = new THREE.Mesh(new THREE.BoxGeometry(.22, .58, .9), m); a.position.set(sg * 1.0, .4, 0); g.add(a); }); };
    const table = (x, d, r = .55) => { const t = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, .06, 24), wood)); t.position.set(x, .48, -d); const l = add(new THREE.Mesh(new THREE.CylinderGeometry(.06, .1, .46, 10), wood)); l.position.set(x, .23, -d); block(x - r, x + r, d - r, d + r); };
    // pojok game: TV besar
    const tvT = cvTex(512, 288, (g, w, h) => { const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, "#7fc8ff"); sky.addColorStop(1, "#d8f0ff"); g.fillStyle = sky; g.fillRect(0, 0, w, h);
      [[40, 220, 120, "#5bbf5b"], [200, 180, 90, "#f2c14e"], [330, 140, 110, "#e8625c"], [440, 100, 70, "#8a6bd6"]].forEach(([x, y, ww, c]) => { g.fillStyle = c; g.fillRect(x, y, ww, 22); g.fillStyle = "#0003"; g.fillRect(x, y + 18, ww, 4); });
      const av = (x, y, c) => { g.fillStyle = "#f5d36b"; g.fillRect(x + 6, y - 46, 22, 20); g.fillStyle = c; g.fillRect(x, y - 26, 34, 24); g.fillStyle = "#3b4a8c"; g.fillRect(x + 2, y - 2, 12, 2); g.fillRect(x + 20, y - 2, 12, 2); g.fillStyle = "#222"; g.fillRect(x + 11, y - 40, 3, 3); g.fillRect(x + 20, y - 40, 3, 3); };
      av(70, 220, "#2f8fd8"); av(225, 180, "#e84a7f"); av(350, 140, "#4caf50"); g.fillStyle = "#fff"; g.font = "800 22px Manrope, sans-serif"; g.fillText("LEVEL 12", 18, 32); g.fillText("⭐ 340", w - 110, 32); });
    box(.1, 1.1, 1.9, dark, S0.x1 + .06, 1.5, 99.5);
    const scr = add(new THREE.Mesh(new THREE.PlaneGeometry(1.78, 1.0), new THREE.MeshBasicMaterial({ map: tvT }))); scr.position.set(S0.x1 + .115, 1.5, -99.5); scr.rotation.y = Math.PI / 2;
    box(.5, .5, 2.2, wood, S0.x1 + .3, .25, 99.5); block(S0.x1, S0.x1 + .6, 98.3, 100.7);
    // pojok baca AU: rak buku + sofa + bantal
    const shelfM = new THREE.MeshStandardMaterial({ color: "#5a3a26", roughness: .7 });
    const books2 = add(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .8 }), 260)); let b2 = 0;
    const bookCols = ["#c0392b", "#2f6f9f", "#e0b04a", "#4c8a5a", "#8a4fa0", "#d97b52", "#f2e6d0"];
    [[-28.6], [-25.4]].forEach(([x0]) => { box(2.8, 2.6, .4, shelfM, x0, 1.3, S0.d2 - .22); block(x0 - 1.4, x0 + 1.4, S0.d2 - .45, S0.d2);
      [.3, .9, 1.5, 2.1].forEach(y => { let x = x0 - 1.3; while (x < x0 + 1.25 && b2 < 260) { const w = .06 + Math.random() * .06, h2 = .38 + Math.random() * .14; Q.identity(); P.set(x + w / 2, y + h2 / 2, -(S0.d2 - .3)); SC.set(w, h2, .28); M.compose(P, Q, SC); books2.setMatrixAt(b2, M); books2.setColorAt(b2++, C.set(bookCols[b2 % 7])); x += w + .01; } }); });
    books2.count = b2;
    sofa(-27, 98.8, Math.PI, "#b46a8f"); block(-28.1, -25.9, 98.35, 99.25);
    bean(-24, 100.2, "#ffd27a"); bean(-29.8, 100.6, "#a8d8ff");
    // tempat makan: meja + martabak & minuman
    table(-28.8, 91.6, .75);
    const plate = add(new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .04, 20), new THREE.MeshStandardMaterial({ color: "#f3efe6" }))); plate.position.set(-28.8, .53, -91.6);
    const mart = add(new THREE.Mesh(new THREE.CylinderGeometry(.27, .27, .07, 8, 1, false, 0, Math.PI * 1.6), new THREE.MeshStandardMaterial({ color: "#d9a24e", roughness: .6 }))); mart.position.set(-28.8, .58, -91.6);
    [[-28.35, 91.25], [-29.2, 91.95], [-28.4, 92.05]].forEach(([x, d], i) => { const cup = add(new THREE.Mesh(new THREE.CylinderGeometry(.06, .05, .16, 12), new THREE.MeshStandardMaterial({ color: ["#ff8fb1", "#7fc8ff", "#ffd27a"][i], roughness: .4 }))); cup.position.set(x, .59, -d); });
    // tempat gosip: meja bundar kecil + camilan
    table(-31.4, 95.6, .5);
    const snack = add(new THREE.Mesh(new THREE.SphereGeometry(.22, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#ffb347", roughness: .8 }))); snack.position.set(-31.4, .51, -95.6);
    // mangkok mie di meja makan
    const bowlM = new THREE.MeshStandardMaterial({ color: "#f4f1ea", roughness: .35 }), noodleM = new THREE.MeshStandardMaterial({ color: "#f2d27a", roughness: .8 }), stickM = new THREE.MeshStandardMaterial({ color: "#a0703f", roughness: .6 });
    [[-28.55, 92.05], [-29.25, 91.3], [-28.25, 91.25]].forEach(([x, d], i) => { const bw = add(new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), bowlM)); bw.position.set(x, .65, -d);
      const nd = add(new THREE.Mesh(new THREE.CircleGeometry(.11, 16), noodleM)); nd.rotation.x = -Math.PI / 2; nd.position.set(x, .63, -d);
      if (i === 0) [-.02, .02].forEach(o => { const st2 = add(new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .3, 5), stickM)); st2.position.set(x + o, .75, -(d - .05)); st2.rotation.set(.5, 0, .3); }); });
    // barang-barang: kaleng, camilan, kotak pizza, kulkas mini, lampu lantai, poster, polaroid, jam, gitar
    const itemM = new THREE.MeshStandardMaterial({ roughness: .5 });
    const cans = add(new THREE.InstancedMesh(new THREE.CylinderGeometry(.045, .045, .13, 10), itemM, 26)); let ci2 = 0;
    const canCols = ["#e84a5f", "#2f8fd8", "#f2c14e", "#4caf50", "#ff8fb1"];
    [[-35.2, 99.6], [-35.4, 97.9], [-33.2, 95.9], [-33.3, 94.2], [-31.9, 95.2], [-30.9, 96.1], [-30.7, 95.0], [-24.6, 99.6], [-25.3, 101.2], [-27.9, 101.2], [-37.2, 91.0], [-36.0, 89.9], [-30.9, 87.6], [-29.9, 87.9], [-25.5, 92.2], [-22.7, 95.6], [-23.5, 101.4], [-34.9, 101.4], [-29.0, 98.0], [-26.2, 95.8], [-33.0, 92.2], [-35.8, 93.4], [-31.8, 90.4], [-25.0, 96.5], [-37.0, 97.2], [-22.8, 88.0]]
      .forEach(([x, d], i) => { Q.setFromEuler(new THREE.Euler(i % 4 === 0 ? Math.PI / 2 : 0, i, 0)); P.set(x, i % 4 === 0 ? .045 : .065, -d); M.compose(P, Q, S1); cans.setMatrixAt(ci2, M); cans.setColorAt(ci2++, C.set(canCols[i % 5])); });
    const bags = add(new THREE.InstancedMesh(new THREE.BoxGeometry(.28, .34, .1), itemM, 10)); let bi2 = 0;
    [[-33.6, 96.9], [-31.0, 94.0], [-35.1, 100.9], [-26.0, 101.0], [-37.0, 96.4], [-30.4, 97.2], [-24.0, 89.9], [-36.6, 88.8], [-29.6, 93.4], [-23.1, 97.6]].forEach(([x, d], i) => { Q.setFromEuler(new THREE.Euler(-1.3, i * 1.7, .2)); P.set(x, .06, -d); M.compose(P, Q, S1); bags.setMatrixAt(bi2, M); bags.setColorAt(bi2++, C.set(["#ff9f43", "#e84a5f", "#8a6bd6", "#2fb380"][i % 4])); });
    { const pz = box(.55, .06, .55, new THREE.MeshStandardMaterial({ color: "#d9b38c", roughness: .8 }), -33.5, .03, 97.2, .3); const pzT = add(new THREE.Mesh(new THREE.CircleGeometry(.22, 16, 0, Math.PI * 1.5), new THREE.MeshStandardMaterial({ color: "#e8a14a", roughness: .7 }))); pzT.rotation.x = -Math.PI / 2; pzT.position.set(-33.5, .065, -97.2); }
    { box(.6, .9, .6, new THREE.MeshStandardMaterial({ color: "#f3f1ec", roughness: .3, metalness: .2 }), -22.7, .45, 100.3); box(.04, .3, .04, dark, -22.42, .65, 100.0); block(-23.0, -22.3, 100.0, 100.6); }
    [[-37.4, 101.4], [-22.6, 86.6], [-37.4, 86.6], [-22.6, 101.6]].forEach(([x, d]) => { const pole = add(new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, 1.7, 8), dark)); pole.position.set(x + (x < -30 ? .45 : -.45), .85, -d); const shd = add(new THREE.Mesh(new THREE.ConeGeometry(.26, .32, 16, 1, true), new THREE.MeshStandardMaterial({ color: "#ffe3b0", emissive: "#ffcf80", emissiveIntensity: .7, side: THREE.DoubleSide }))); shd.position.set(x + (x < -30 ? .45 : -.45), 1.8, -d); });
    const poster = (x, d, ry, draw) => { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(.9, 1.25), new THREE.MeshBasicMaterial({ map: cvTex(256, 356, draw) }))); m.position.set(x, 2.3, -d); m.rotation.y = ry; };
    poster(-35.5, S0.d1 + .02, 0, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#ff8fb1"); gr.addColorStop(1, "#8a6bd6"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "800 44px Manrope, sans-serif"; g.textAlign = "center"; g.fillText("CASA", w / 2, 150); g.font = "700 26px Manrope, sans-serif"; g.fillText("est. 14.02.2026", w / 2, 195); g.font = "80px serif"; g.fillText("🐧", w / 2, 300); });
    poster(-33.9, S0.d1 + .02, 0, (g, w, h) => { g.fillStyle = "#23264a"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd27a"; g.font = "800 34px Manrope, sans-serif"; g.textAlign = "center"; g.fillText("MABAR", w / 2, 120); g.fillText("MALAM INI", w / 2, 160); g.font = "90px serif"; g.fillText("🎮", w / 2, 280); });
    poster(-32.3, S0.d1 + .02, 0, (g, w, h) => { g.fillStyle = "#7fc8ff"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "90px serif"; g.textAlign = "center"; g.fillText("⭐", w / 2, 150); g.font = "800 30px Manrope, sans-serif"; g.fillText("fan corner", w / 2, 250); });
    { const line = add(new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 6, 4), dark)); line.rotation.z = Math.PI / 2; line.position.set(-27, 3.15, -(S0.d2 - .05));
      const pol = add(new THREE.InstancedMesh(new THREE.PlaneGeometry(.32, .38), new THREE.MeshBasicMaterial({ color: "#fff" }), 14)); for (let i = 0; i < 14; i++) { Q.setFromEuler(new THREE.Euler(0, Math.PI, (i % 2 ? .12 : -.1))); P.set(-29.8 + i * .43, 2.92, -(S0.d2 - .06)); M.compose(P, Q, S1); pol.setMatrixAt(i, M); pol.setColorAt(i, C.set(["#ffe3f6", "#e3f2ff", "#fff6d6", "#e8ffe3"][i % 4])); } }
    { const clk = add(new THREE.Mesh(new THREE.CircleGeometry(.32, 32), new THREE.MeshBasicMaterial({ map: cvTex(128, 128, (g, w) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = "#23264a"; g.lineWidth = 6; g.stroke(); g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 24); g.moveTo(64, 64); g.lineTo(94, 72); g.stroke(); }) }))); clk.position.set(S0.x1 + .03, 2.1, -89.5); clk.rotation.y = Math.PI / 2; }
    { const gt = new THREE.Group(); gt.position.set(-22.7, 0, -86.9); gt.rotation.set(0, -.6, .25); add(gt); const bodyG = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 10), new THREE.MeshStandardMaterial({ color: "#c47a3a", roughness: .4 })); bodyG.scale.set(1, 1.25, .35); bodyG.position.y = .32; gt.add(bodyG); const neck = new THREE.Mesh(new THREE.BoxGeometry(.06, .6, .03), dark); neck.position.y = .82; gt.add(neck); }
    // karaoke: panggung kecil + mic + speaker
    const stage = add(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, .18, 32), new THREE.MeshStandardMaterial({ color: "#3a2f45", roughness: .5 }))); stage.position.set(-24.6, .09, -88);
    const mic = add(new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 1.25, 6), dark)); mic.position.set(-24.6, .8, -88.65);
    const micH = add(new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), dark)); micH.position.set(-24.6, 1.45, -88.65);
    [-26.2, -23].forEach(x => { box(.4, .9, .35, dark, x, .45, 87.1); const cone2 = add(new THREE.Mesh(new THREE.CircleGeometry(.12, 16), new THREE.MeshStandardMaterial({ color: "#444", roughness: .3 }))); cone2.position.set(x, .55, -(87.1 - .18)); cone2.rotation.y = Math.PI; block(x - .25, x + .25, 86.9, 87.35); });
    // speaker soundboard
    box(.45, .7, .35, dark, -32.6, .35, 101.3); block(-32.85, -32.35, 101.1, 101.5);
    // pojok tidur

    // tanaman
    [[-37.3, 86.6], [-22.8, 86.6], [-22.8, 101.4], [-37.3, 101.4]].forEach(([x, d]) => { const pot = add(new THREE.Mesh(new THREE.CylinderGeometry(.3, .24, .5, 14), new THREE.MeshStandardMaterial({ color: "#efe7da", roughness: .6 }))); pot.position.set(x, .25, -d); const bu = add(new THREE.Mesh(new THREE.IcosahedronGeometry(.42, 1), new THREE.MeshStandardMaterial({ color: "#5f9a55", roughness: .9, flatShading: true }))); bu.position.set(x, .8, -d); block(x - .3, x + .3, d - .3, d + .3); });

    // ---- penguin-penguin (dibikin satu-satu lalu digabung biar ringan) ----
    const npcRoots = []; const LIVE = []; SECRET.LIVE = LIVE;
    const bubbles = [];
    const bubble = (text, x, y, d) => { const c = document.createElement("canvas"); const g0 = c.getContext("2d"); g0.font = "700 46px Manrope, sans-serif";
      const tw = Math.ceil(g0.measureText(text).width) + 64; c.width = Math.max(180, tw + 8); c.height = 160; const g = c.getContext("2d"); g.font = "700 46px Manrope, sans-serif"; const W2 = c.width;
      g.fillStyle = "rgba(255,255,255,.97)"; g.beginPath(); rrect(g, 4, 10, W2 - 8, 104, 34); g.fill(); g.beginPath(); g.moveTo(W2 / 2 - 20, 112); g.lineTo(W2 / 2 + 20, 112); g.lineTo(W2 / 2, 146); g.fill();
      g.fillStyle = "#23264a"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, W2 / 2, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const w = W2 / 512 * 1.05; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); sp.scale.set(w, w * 160 / W2, 1); sp.center.set(.5, 0); sp.position.set(x, y, -d); add(sp); bubbles.push(sp); return sp; };
    const icon = (e, x, y, d, s = .42) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cvTex(128, 128, g => { g.font = "96px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(e, 64, 72); }), transparent: true, depthWrite: false })); sp.scale.set(s, s, 1); sp.position.set(x, y, -d); add(sp); return sp; };
    // ry: arah hadap. 0 = ke -d, PI = ke +d, PI/2 = ke +x, -PI/2 = ke -x
    const face = (x, d, tx, td) => Math.atan2(tx - x, -(td - d)) ;
    const npc = (x, d, ry, pose = {}) => { const p = makePenguin(); p.root.position.set(x, pose.y || 0, -d); p.root.rotation.y = ry;
      if (pose.fl != null) p.flipL.rotation.z = -pose.fl; if (pose.fr != null) p.flipR.rotation.z = pose.fr; if (pose.fx != null) { p.flipL.rotation.x = p.flipR.rotation.x = pose.fx; }
      if (pose.fxr != null) p.flipR.rotation.x = pose.fxr; if (pose.fxl != null) p.flipL.rotation.x = pose.fxl;
      if (pose.hx) p.head.rotation.x = pose.hx; if (pose.hz) p.head.rotation.z = pose.hz; if (pose.lean) p.body.rotation.x = pose.lean; if (pose.tilt) p.body.rotation.z = pose.tilt;
      if (pose.sit) { p.footL.position.set(-.12, .06, .22); p.footR.position.set(.12, .06, .22); }
      if (pose.phone) { const ph = new THREE.Mesh(new THREE.BoxGeometry(.12, .2, .02), PG_MAT.black || dark); ph.position.set(0, .46, .42); ph.rotation.x = -1.0; p.body.add(ph); }
      if (pose.pad) { const pd = new THREE.Mesh(new THREE.BoxGeometry(.2, .06, .12), PG_MAT.black || dark); pd.position.set(0, .5, .3); p.body.add(pd); }
      if (pose.book) { const bk = new THREE.Mesh(new THREE.BoxGeometry(.26, .2, .03), new THREE.MeshStandardMaterial({ color: pose.book })); bk.position.set(0, .48, .4); bk.rotation.x = -.9; p.body.add(bk); }
      if (pose.cr) p.crown.visible = true;
      if (pose.live) { add(p.root); LIVE.push({ p, kind: pose.live, ph: Math.random() * 7 }); } else { scene.add(p.root); npcRoots.push(p.root); } if (!pose.noBlock) block(x - .32, x + .32, d - .32, d + .32); return p; };
    const lie = (x, d, ry, y = .6) => { const p = npc(x, d, 0, { fl: .1, fr: .1 }); p.root.position.y = y; p.root.rotation.set(0, ry, Math.PI / 2 - .2); return p; };

    // boneka besar + peti
    { const pl = makePenguin(); pl.root.scale.setScalar(1.6); pl.root.position.set(-37.2, 0, -87.0); pl.root.rotation.y = Math.PI / 2 + .6; pl.crown.visible = true; pl.flipR.rotation.z = 1.3; scene.add(pl.root); npcRoots.push(pl.root); block(-37.9, -36.4, 86.3, 87.7); }
    // 1) main game di TV (3)
    [98.6, 99.5, 100.4].forEach((d, i) => { npc(-35.9, d, -Math.PI / 2, { sit: true, fx: -1.2, fl: .15, fr: .15, lean: .1, pad: 1, tilt: i === 1 ? .12 : 0, live: "game" }); });
    bubble("dikit lagi menang!!", -35.9, 1.45, 98.6, 1.2); bubble("WOI JANGAN DORONG", -35.9, 1.75, 100.4, 1.25);
    // 2) soundboard: satu muter soundboard, satu tutup kuping, satu ketawa
    npc(-32.6, 100.5, Math.PI, { phone: 1, fx: -1.3, fl: .2, fr: .2 }); icon("🔊", -32.6, 1.45, 100.5); icon("📢", -32.2, 1.2, 101.2, .35);
    npc(-31.4, 99.6, face(-31.4, 99.6, -32.6, 100.5), { fl: 2.6, fr: 2.6, hz: .15 }); bubble("STOP SOUNDBOARD 😭", -31.4, 1.45, 99.6, 1.35);
    npc(-33.6, 99.4, face(-33.6, 99.4, -32.6, 100.5), { tilt: .08, hx: -.3, fx: -.7, fl: .05, fr: .05 }); icon("😂", -33.6, 1.4, 99.4);
    // 3) pojok baca AU (5 pembaca + 2 yang debat Tim Siena vs Tim Gel)
    npc(-27.6, 99.0, Math.PI, { sit: true, phone: 1, fx: -1.4, fl: .1, fr: .1, hx: .3, y: .25, noBlock: 1 }); bubble("AU part 37 😳", -27.6, 1.65, 99.0);
    npc(-26.4, 99.0, Math.PI, { sit: true, book: "#c0392b", fx: -1.3, fl: .1, fr: .1, hx: .35, y: .25, noBlock: 1 }); bubble("JANGAN SPOILER!", -26.4, 1.9, 99.0, 1.15);
    npc(-24, 100.2, Math.PI * .85, { sit: true, phone: 1, fx: -1.4, fl: .1, fr: .1, hx: .3, lean: -.2, y: .32, noBlock: 1 }); 
    npc(-29.8, 100.6, Math.PI * 1.1, { sit: true, book: "#2f6f9f", fx: -1.3, fl: .1, fr: .1, hx: .35, y: .32, noBlock: 1 }); icon("📖", -29.8, 1.45, 100.6, .35);

    npc(-27.6, 96.9, Math.PI / 2 - .3, { fl: 2.2, fr: .3, lean: .12 }); bubble("TIM SIENA!!", -27.6, 1.45, 96.9, 1.1);
    npc(-26.5, 96.9, -Math.PI / 2 + .3, { fl: .3, fr: 2.3, lean: .12 }); bubble("TIM GEL lah!", -26.5, 1.75, 96.9, 1.1); icon("⚡", -27.05, 1.1, 96.9, .38);
    // 4) bukpus: nanya bukpus, ditabok
    npc(-31.2, 88.4, Math.PI / 2, { fl: .2, fr: .9, hz: .25, tilt: -.15 }); bubble("bukpus jam berapa?", -31.2, 1.45, 88.4, 1.2); icon("💥", -30.85, 1.05, 88.4, .45);
    npc(-30.3, 88.4, -Math.PI / 2, { fl: .3, fr: 2.4, lean: .15 }); bubble("BUKAN BULAN PUASA 😤", -30.3, 1.75, 88.4, 1.4);
    // 5) perang bantal (bercanda, bukan berantem beneran)
    { const pilM = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .95 }), pilM2 = new THREE.MeshStandardMaterial({ color: "#ffd1e3", roughness: .95 });
      const pillow = (p, m, side = 1) => { const pl = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), m); pl.scale.set(.27, .1, .19); pl.position.set(side * .03, -.45, .06); pl.rotation.z = .3; (side > 0 ? p.flipR : p.flipL).add(pl); };
      const a1 = npc(-35.0, 92.6, Math.PI / 2, { fl: .4, fr: 2.6, lean: .12, live: "pillow" }); pillow(a1, pilM);
      const a2 = npc(-33.9, 92.6, -Math.PI / 2, { fl: 2.2, fr: .5, lean: -.15, tilt: .15, live: "dodge" }); pillow(a2, pilM2, -1);
      const a3 = npc(-35.4, 91.3, Math.PI / 2 + .5, { fl: .3, fr: 2.3, live: "pillow" }); pillow(a3, pilM2);
      bubble("rasakan nih! 😆", -35.0, 1.5, 92.6); bubble("ampun ampun 😂", -33.9, 1.8, 92.6); bubble("aku ikutan!!", -35.4, 1.5, 91.3);
      const feathers = add(new THREE.InstancedMesh(new THREE.PlaneGeometry(.06, .025), new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide }), 24));
      for (let i = 0; i < 24; i++) { Q.setFromEuler(new THREE.Euler(Math.random() * 3, Math.random() * 3, Math.random() * 3)); P.set(-34.45 + (Math.random() - .5) * 1.4, .5 + Math.random() * 1.2, -(92.4 + (Math.random() - .5) * 1.2)); M.compose(P, Q, S1); feathers.setMatrixAt(i, M); } }
    // 6) tidur
    // kasur kecil: kasur + bantal di kepala + selimut, pinguin tidur telentang
    const bed = (x, d, ry, col) => { const G = new THREE.Group(); G.position.set(x, 0, -d); G.rotation.y = ry;
      const mat = new THREE.Mesh(new THREE.BoxGeometry(1.0, .24, 1.75), new THREE.MeshStandardMaterial({ color: "#f3efe6", roughness: .9 })); mat.position.set(0, .12, -.1); G.add(mat);
      const pil = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .95 })); pil.scale.set(.36, .09, .2); pil.position.set(0, .3, -.66); G.add(pil);
      const p = makePenguin(); p.sleep(); p.root.rotation.x = -Math.PI / 2; p.root.position.set(0, .54, .25); p.flipL.rotation.z = -.15; p.flipR.rotation.z = .15; p.head.rotation.x = .12; G.add(p.root);
      const blM = new THREE.MeshStandardMaterial({ color: col, roughness: .95, side: THREE.DoubleSide });
      const bl = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .78, 24, 1, true, Math.PI / 2 - .4, Math.PI + .8), blM); bl.rotation.x = Math.PI / 2; bl.position.set(0, .4, .06); G.add(bl);
      const fold = new THREE.Mesh(new THREE.TorusGeometry(.5, .045, 8, 24, Math.PI + .8), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .95 })); fold.rotation.z = -.4; fold.position.set(0, .4, -.33); G.add(fold);
      scene.add(G); npcRoots.push(G); const c2 = Math.abs(Math.cos(ry)), s2 = Math.abs(Math.sin(ry)); const hx2 = .5 * c2 + .9 * s2, hd2 = .9 * c2 + .5 * s2; block(x - hx2, x + hx2, d - hd2, d + hd2);
      const hx3 = x - Math.sin(ry) * .45, hd3 = d + Math.cos(ry) * .45; icon("💤", hx3, 1.15, hd3, .38); };
    bed(-37.0, 89.3, 0, "#c9b3ff"); bed(-35.5, 89.1, .2, "#a8d8ff");
    // 7) karaoke lagu galau + yang dengerin duduk merenung
    npc(-24.6, 88.3, Math.PI, { y: .18, fr: 1.1, fl: .35, fxr: -1.2, hx: -.2, live: "sing" }); bubble("m!p sesi potret 🎶", -24.6, 1.65, 88.3);
    { const SG = [-24.6, 88.3]; const sad = (x, d, txt, by) => { const p = npc(x, d, face(x, d, ...SG), { sit: true, y: -.12, fl: .05, fr: .05, fx: -.35, hx: .42, lean: .18 }); p.cry(); if (txt) bubble(txt, x, by || 1.15, d); return p; };
      sad(-25.6, 90.6, "kok jadi galau ya…"); sad(-23.8, 90.9, "😢"); sad(-26.8, 89.5, "inget seseorang 🥲"); sad(-22.9, 89.4, null); sad(-27.9, 90.4, "lagunya kena banget", 1.15);
      icon("💧", -22.9, 1.05, 89.4, .3); }
    // 8) gosip di meja bundar
    [[-31.4, 94.6], [-32.4, 95.6], [-31.4, 96.6], [-30.4, 95.6]].forEach(([x, d], i) => npc(x, d, face(x, d, -31.4, 95.6), { fl: i === 1 ? 1 : .25, fr: i === 3 ? 1.1 : .25, lean: .1, tilt: i === 0 ? .1 : 0 }));
    bubble("eh tau nggak…", -32.4, 1.45, 95.6, 1.05); bubble("HAH SERIUS?", -30.4, 1.75, 95.6, 1.05); bubble("fomo banget lu 🙄", -31.4, 1.45, 96.6, 1.1);
    npc(-32.3, 97.5, face(-32.3, 97.5, -31.4, 95.6), { fl: 2.3, fr: 2.3, lean: .15 }); bubble("ikut dong ikut!!", -32.3, 1.75, 97.5, 1.05);
    // 9) mabar game HP
    [[-34.4, 95.5], [-34.4, 96.4], [-34.4, 94.6]].forEach(([x, d]) => npc(x, d, Math.PI / 2, { sit: true, phone: 1, fx: -1.4, fl: .1, fr: .1, hx: .3 }));
    bubble("push rank gaskeun", -34.4, 1.45, 95.5, 1.15);
    // 10) makan martabak
    npc(-29.8, 91.6, Math.PI / 2, { fr: 1.0, fl: .25, hz: .12 }); bubble("maksi apa guys?", -29.8, 1.45, 91.6, 1.1);
    npc(-27.8, 91.6, -Math.PI / 2, { fl: .25, fr: 1.4 }); bubble("mie.", -27.8, 1.45, 91.6, .7);
    npc(-28.8, 92.7, 0, { fx: -1.4, fl: .1, fr: .1, hx: .3 }); bubble("mie terus 🍜", -28.8, 1.75, 92.7, .95);
    // 11) selfie
    npc(-32.6, 90.3, 0, { fr: 2.4, fl: .3, tilt: .1 }); npc(-31.8, 90.3, 0, { fl: 2.2, fr: .3, tilt: -.1 }); icon("📸", -32.2, 1.5, 90.0, .35);
    // 12) yang baru dateng & nyapa
    npc(-36.4, 92.0, Math.PI / 2, { fr: 2.3, fl: .3 }); bubble("halo semuaa 👋", -36.4, 1.45, 92.0, 1.1);

    // ======== biar makin hidup ========
    // bendera segitiga warna-warni di langit-langit
    { const flags = add(new THREE.InstancedMesh(new THREE.CircleGeometry(.16, 3), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 140)); let fi2 = 0; const fc = ["#ff8fb1", "#ffd27a", "#7fc8ff", "#9be38f", "#c9b3ff"];
      [[S0.d1 + 3, S0.d2 - 3, S0.x1 + 1], [S0.d1 + 3, S0.d2 - 3, SR.x2 - 1]].forEach(() => {});
      [87, 94, 101].forEach((d, r) => { for (let k = 0; k < 40 && fi2 < 140; k++) { const x = SRN.x1 + .3 + k * (sw - .6) / 39, sag = Math.sin(k / 39 * Math.PI) * .45; Q.setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2)); P.set(x, SH - .35 - sag, -d); M.compose(P, Q, S1); flags.setMatrixAt(fi2, M); flags.setColorAt(fi2++, C.set(fc[(k + r) % 5])); } });
      flags.count = fi2; flags.userData.keep = 1; }
    // balon-balon yang ngambang
    const BAL_N = 26; const balloons = add(new THREE.InstancedMesh(new THREE.SphereGeometry(.2, 14, 10), new THREE.MeshStandardMaterial({ roughness: .25, metalness: .05 }), BAL_N));
    const balData = []; for (let i = 0; i < BAL_N; i++) { const x = SRN.x1 + .6 + Math.random() * (sw - 1.2), d = SRN.d1 + .6 + Math.random() * (sl - 1.2); balData.push([x, d, SH - .45 - Math.random() * .4, Math.random() * 7]); balloons.userData.keep = 1; balloons.setColorAt(i, C.set(["#ff5f7e", "#ffd23f", "#4fc3f7", "#81e07a", "#b388ff", "#ff9f43"][i % 6])); }
    // bola disko di atas panggung + titik-titik cahaya muter di lantai
    const disco = add(new THREE.Mesh(new THREE.IcosahedronGeometry(.32, 2), new THREE.MeshStandardMaterial({ color: "#e8eef5", metalness: 1, roughness: .12, flatShading: true, envMapIntensity: 2.5 }))); disco.position.set(-24.6, SH - .7, -88.6);
    const dcord = add(new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .4, 4), dark)); dcord.position.set(-24.6, SH - .2, -88.6);
    let DISCO = [-24.6, 88.6], TANK = [-29.5, 86.3];
    const spots = add(new THREE.InstancedMesh(new THREE.CircleGeometry(.16, 14), new THREE.MeshBasicMaterial({ transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending }), 18));
    for (let i = 0; i < 18; i++) spots.setColorAt(i, C.set(["#ff5f7e", "#4fc3f7", "#ffd23f", "#b388ff", "#81e07a"][i % 5]));
    // akuarium kecil
    { box(1.5, .8, .5, wood, -29.5, .4, S0.d1 + .3); block(-30.3, -28.7, S0.d1, S0.d1 + .6);
      const glass = add(new THREE.Mesh(new THREE.BoxGeometry(1.4, .7, .42), new THREE.MeshStandardMaterial({ color: "#9fe0ff", transparent: true, opacity: .35, roughness: .05, metalness: .1, envMapIntensity: 2 }))); glass.position.set(-29.5, 1.16, -(S0.d1 + .3));
      const sand = add(new THREE.Mesh(new THREE.BoxGeometry(1.36, .06, .38), new THREE.MeshStandardMaterial({ color: "#f1d9a6" }))); sand.position.set(-29.5, .84, -(S0.d1 + .3));
      [[-29.9, "#5a9d4c"], [-29.1, "#3f8a5a"]].forEach(([x, c]) => { const w = add(new THREE.Mesh(new THREE.ConeGeometry(.05, .45, 5), new THREE.MeshStandardMaterial({ color: c }))); w.position.set(x, 1.08, -(S0.d1 + .3)); }); }
    const tankFish = [0, 1, 2, 3].map(i => { const f = add(new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), new THREE.MeshStandardMaterial({ color: ["#ff7a3d", "#ffd23f", "#4fc3f7", "#ff8fb1"][i] }))); f.scale.set(1.8, 1, .7); return f; });
    // kolam bola + 2 penguin lagi main di dalamnya
    { const PX = -26.1, PD = 94.4, H2 = 1.1; const wallM = new THREE.MeshStandardMaterial({ color: "#ff8fb1", roughness: .6 });
      [[0, -H2, 2.2, .12], [0, H2, 2.2, .12], [-H2, 0, .12, 2.2], [H2, 0, .12, 2.2]].forEach(([ox, od, w, dd]) => box(w, .45, dd, wallM, PX + ox, .225, PD + od));
      const balls = add(new THREE.InstancedMesh(new THREE.SphereGeometry(.075, 8, 6), new THREE.MeshStandardMaterial({ roughness: .4 }), 320));
      for (let i = 0; i < 320; i++) { M.makeTranslation(PX + (Math.random() - .5) * 2, .07 + Math.random() * .28, -(PD + (Math.random() - .5) * 2)); balls.setMatrixAt(i, M); balls.setColorAt(i, C.set(["#ff5f7e", "#ffd23f", "#4fc3f7", "#81e07a", "#b388ff"][i % 5])); }
      block(PX - H2 - .1, PX + H2 + .1, PD - H2 - .1, PD + H2 + .1);
      const a = npc(PX - .45, PD + .3, Math.PI * .8, { fl: 2.6, fr: 2.6, noBlock: 1, live: "bounce", y: -.2 });
      const b = npc(PX + .45, PD - .35, -Math.PI * .3, { fl: .4, fr: .4, noBlock: 1 }); b.root.position.y = -.55;
      icon("🤸", PX - .45, 1.35, PD + .3, .38); bubble("sini masuk!!", PX + .45, 1.05, PD - .35); }
    // mesin jackpot
    const SLOT = { x: -22.75, d: 96.7 };
    { const g = new THREE.Group(); g.position.set(SLOT.x, 0, -SLOT.d); g.rotation.y = -Math.PI / 2; add(g);
      const red = new THREE.MeshStandardMaterial({ color: "#d7263d", roughness: .35, metalness: .3 });
      const bodyS = new THREE.Mesh(new THREE.BoxGeometry(.9, 1.5, .6), red); bodyS.position.y = .75; g.add(bodyS);
      const topS = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, .6, 20, 1, false, 0, Math.PI), goldB); topS.rotation.set(0, 0, Math.PI / 2); topS.position.y = 1.5; g.add(topS);
      const scrS = new THREE.Mesh(new THREE.PlaneGeometry(.72, .32), new THREE.MeshBasicMaterial({ map: cvTex(256, 112, (gg, w, h) => { gg.fillStyle = "#fff8e6"; gg.fillRect(0, 0, w, h); gg.font = "64px serif"; gg.textAlign = "center"; gg.textBaseline = "middle"; ["🐧", "🐧", "🐧"].forEach((e, i) => gg.fillText(e, 44 + i * 84, 60)); }) })); scrS.position.set(0, 1.05, .305); g.add(scrS);
      const lbl = new THREE.Mesh(new THREE.PlaneGeometry(.8, .2), new THREE.MeshBasicMaterial({ map: cvTex(256, 64, (gg, w, h) => { gg.fillStyle = "#d7263d"; gg.fillRect(0, 0, w, h); gg.fillStyle = "#ffd23f"; gg.font = "800 40px Manrope, sans-serif"; gg.textAlign = "center"; gg.textBaseline = "middle"; gg.fillText("JACKPOT", w / 2, h / 2 + 2); }) })); lbl.position.set(0, 1.46, .306); g.add(lbl);
      const lever = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .55, 8), goldB); lever.position.set(.52, 1.05, 0); g.add(lever);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), red); knob.position.set(.52, 1.33, 0); g.add(knob);
      const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.03, 8, 6), new THREE.MeshBasicMaterial({ color: "#fff" }), 16); for (let i = 0; i < 16; i++) { const tt = i / 15; M.makeTranslation(-.42 + tt * .84, .4 + (i % 2) * .02, .305); bulbs.setMatrixAt(i, M); bulbs.setColorAt(i, C.set(i % 2 ? "#ffd23f" : "#ff5f7e")); } g.add(bulbs);
      SECRET.slot = { g, lever, knob, bulbs }; block(SLOT.x - .4, SLOT.x + .4, SLOT.d - .55, SLOT.d + .55); }
    bubble("coba jackpot dong!", -23.9, 1.45, 97.6); npc(-23.9, 97.6, -Math.PI / 2 - .5, { fr: 1.6, fl: .3 });
    // kue ulang tahun dengan lilin di meja gosip
    { const cake = add(new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .16, 20), new THREE.MeshStandardMaterial({ color: "#ffe3f0", roughness: .7 }))); cake.position.set(-31.15, .6, -95.85);
      const fl3 = add(new THREE.InstancedMesh(new THREE.SphereGeometry(.018, 6, 5), new THREE.MeshBasicMaterial({ color: "#ffcf4a" }), 3)); [-.06, 0, .06].forEach((o, i) => { M.makeTranslation(-31.15 + o, .74, -95.85); fl3.setMatrixAt(i, M); }); }
    // animasi (cuma jalan pas ruangan kelihatan)
    ANIM.push((t, dt) => { if (!SECRET_G.visible) return;
      const party = SECRET.partyT > 0; if (party) SECRET.partyT -= dt;
      // penguin yang bergerak
      LIVE.forEach(l => { const p = l.p; if (l.by == null) { l.by = p.root.position.y; l.ry = p.root.rotation.y; l.fl = p.flipL.rotation.z; l.fr = p.flipR.rotation.z; } const ph = t + l.ph;
        if (party && l.kind !== "game") { p.root.position.y = l.by + Math.abs(Math.sin(ph * 7)) * .15; p.root.rotation.y = l.ry + ph * 3; p.flipL.rotation.z = -(1.6 + Math.sin(ph * 12) * .8); p.flipR.rotation.z = 1.6 + Math.cos(ph * 12) * .8; p.body.rotation.z = Math.sin(ph * 9) * .2; return; }
        if (l.kind === "dance") { p.root.rotation.y = l.ry + Math.sin(ph * 2) * .7; p.body.rotation.z = Math.sin(ph * 8) * .2; p.flipL.rotation.z = -(1.2 + Math.sin(ph * 8) * .9); p.flipR.rotation.z = 1.2 + Math.cos(ph * 8) * .9; p.root.position.y = l.by + Math.abs(Math.sin(ph * 8)) * .08; }
        else if (l.kind === "wave") { p.flipL.rotation.z = -(2.2 + Math.sin(ph * 6) * .5); p.flipR.rotation.z = 2.2 + Math.sin(ph * 6 + 1) * .5; p.root.position.y = l.by + Math.abs(Math.sin(ph * 6)) * .05; }
        else if (l.kind === "sing") { p.body.rotation.z = Math.sin(ph * 2) * .1; p.head.rotation.x = -.2 + Math.sin(ph * 2) * .1; p.flipL.rotation.z = -(.35 + Math.abs(Math.sin(ph * 2)) * .8); }
        else if (l.kind === "pillow") { p.flipR.rotation.z = 1.4 + (Math.sin(ph * 5) * .5 + .5) * 1.4; p.body.rotation.x = .05 + Math.sin(ph * 5) * .12; }
        else if (l.kind === "dodge") { p.body.rotation.z = .15 + Math.sin(ph * 5) * .2; p.root.position.y = l.by + Math.abs(Math.sin(ph * 5)) * .06; }
        else if (l.kind === "game") { p.body.rotation.x = .1 + Math.sin(ph * 9) * .05; p.body.rotation.z = Math.sin(ph * 3) * .12; }
        else if (l.kind === "bounce") { p.root.position.y = l.by + Math.abs(Math.sin(ph * 4)) * .45; } });
      if (SECRET.disks) SECRET.disks.forEach((dk, i) => dk.rotation.y = t * (party ? 9 : 2) * (i ? -1 : 1));
      if (SECRET.btn) SECRET.btn.material.emissiveIntensity = .4 + Math.abs(Math.sin(t * 4)) * .8;
      // lampu pesta
      if (SECRET.light) { if (party) { SECRET.light.color.setHSL((t * .4) % 1, .9, .6); SECRET.light.intensity = 18 + Math.sin(t * 12) * 6; spots.material.opacity = .85; if (Math.random() < dt * 1.8) confetti(SR.x1 + 3 + Math.random() * 18, 3.2, SR.d1 + 3 + Math.random() * 16, 50); }
        else if (SECRET.wasParty) { SECRET.light.color.set("#fff0dc"); SECRET.light.intensity = 16; spots.material.opacity = .5; } SECRET.wasParty = party; }
      // bintang jatuh di atap kaca
      { const sh = SECRET.shoot; sh.next -= dt; if (sh.next <= 0 && sh.t <= 0) { sh.t = 1; sh.next = 2.5 + Math.random() * 4; sh.x0 = -34 + Math.random() * 4; sh.d0 = 91.5 + Math.random() * 3; }
        if (sh.t > 0) { sh.t -= dt * 1.4; const k = 1 - sh.t; sh.m.position.set(sh.x0 + k * 7, SH - .05, -(sh.d0 + k * 2.2)); sh.m.rotation.z = -.3; sh.m.material.opacity = Math.sin(Math.PI * k) * .95; } else sh.m.material.opacity = 0; }
      for (let i = 0; i < BAL_N; i++) { const [x, d, y, ph] = balData[i]; M.makeTranslation(x + Math.sin(t * .4 + ph) * .08, y + Math.sin(t * .9 + ph) * .08, -d); balloons.setMatrixAt(i, M); } balloons.instanceMatrix.needsUpdate = true;
      disco.rotation.y = t * .8;
      for (let i = 0; i < 18; i++) { const a = t * .7 + i * .35, r = .6 + (i % 4) * .55; Q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)); P.set(DISCO[0] + Math.cos(a) * r, .2 + (r < 1.3 ? .0 : -.18), -(DISCO[1] + Math.sin(a) * r)); M.compose(P, Q, S1); spots.setMatrixAt(i, M); } spots.instanceMatrix.needsUpdate = true;
      tankFish.forEach((f, i) => { const a = t * (.5 + i * .12) + i * 1.7; f.position.set(TANK[0] + Math.cos(a) * .5, 1.0 + i * .08 + Math.sin(t * 1.3 + i) * .04, -(TANK[1] + Math.sin(a) * .12)); f.rotation.y = -a + (Math.sin(a) > 0 ? Math.PI : 0); });
      if (SECRET.slot) { const k = Math.floor(t * 6); for (let i = 0; i < 16; i++) SECRET.slot.bulbs.setColorAt(i, C.set((i + k) % 2 ? "#ffd23f" : "#ff5f7e")); SECRET.slot.bulbs.instanceColor.needsUpdate = true;
        if (SECRET.pull > 0) { SECRET.pull = Math.max(0, SECRET.pull - dt); const e = Math.sin(Math.PI * (1 - SECRET.pull / .5)); SECRET.slot.lever.rotation.x = e * .9; SECRET.slot.knob.position.set(.52, 1.33 - e * .2, e * .25); } } });
    SECRET.SLOT = SLOT;
    // meja DJ + tombol pesta
    const DJ = { x: -28.0, d: 87.0 };
    { const g = new THREE.Group(); g.position.set(DJ.x, 0, -DJ.d); add(g);
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.6, .9, .6), new THREE.MeshStandardMaterial({ color: "#23264a", roughness: .4, metalness: .3 })); desk.position.y = .45; g.add(desk);
      const front = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .5), new THREE.MeshBasicMaterial({ map: cvTex(256, 86, (gg, w, h) => { const gr = gg.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, "#ff5f7e"); gr.addColorStop(.5, "#b388ff"); gr.addColorStop(1, "#4fc3f7"); gg.fillStyle = gr; gg.fillRect(0, 0, w, h); gg.fillStyle = "#fff"; gg.font = "800 34px Manrope, sans-serif"; gg.textAlign = "center"; gg.textBaseline = "middle"; gg.fillText("DJ CASA", w / 2, h / 2 + 2); }) })); front.position.set(0, .5, .305); g.add(front);
      [-.45, .45].forEach(x => { const disk = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .03, 24), new THREE.MeshStandardMaterial({ color: "#111", roughness: .2 })); disk.position.set(x, .915, 0); g.add(disk); SECRET.disks = (SECRET.disks || []).concat(disk); });
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(.09, .1, .06, 18), new THREE.MeshStandardMaterial({ color: "#ff2d55", emissive: "#ff2d55", emissiveIntensity: .6 })); btn.position.set(0, .93, .12); g.add(btn); SECRET.btn = btn;
      block(DJ.x - .85, DJ.x + .85, DJ.d - .35, DJ.d + .35); }
    bubble("pencet tombol merahnya!", -28.0, 1.55, 87.0);
    SECRET.DJ = DJ;
    // atap kaca: langit malam penuh bintang + bintang jatuh
    { const skyT = cvTex(1024, 768, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 50, w / 2, h / 2, w * .7); gr.addColorStop(0, "#2a2f7a"); gr.addColorStop(1, "#0b0d2a"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 700; i++) { const r = Math.random(); g.fillStyle = `rgba(255,255,255,${.3 + Math.random() * .7})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, r < .9 ? .9 : 1.9, 0, 7); g.fill(); }
        g.globalAlpha = .25; const au = g.createLinearGradient(0, h * .2, w, h * .6); au.addColorStop(0, "rgba(120,255,200,0)"); au.addColorStop(.5, "rgba(120,255,200,1)"); au.addColorStop(1, "rgba(160,120,255,0)"); g.fillStyle = au; g.beginPath(); g.ellipse(w * .5, h * .42, w * .55, h * .12, -.25, 0, 7); g.fill(); g.globalAlpha = 1; });
      const SW = 9, SL = 7; const sky = add(new THREE.Mesh(new THREE.PlaneGeometry(SW, SL), new THREE.MeshBasicMaterial({ map: skyT }))); sky.rotation.x = Math.PI / 2; sky.position.set(-30, SH - .02, -94); sky.userData.keep = 1;
      [[0, -SL / 2, SW, .14], [0, SL / 2, SW, .14], [-SW / 2, 0, .14, SL], [SW / 2, 0, .14, SL]].forEach(([ox, od, w, dd]) => { const m = add(new THREE.Mesh(new THREE.BoxGeometry(w, .14, dd), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .5 }))); m.position.set(-30 + ox, SH - .08, -(94 + od)); m.userData.keep = 1; });
      for (let k = 1; k < 3; k++) { const m = add(new THREE.Mesh(new THREE.BoxGeometry(.08, .1, SL), new THREE.MeshStandardMaterial({ color: "#ffffff" }))); m.position.set(-30 - SW / 2 + k * SW / 3, SH - .07, -94); m.userData.keep = 1; }
      const shoot = add(new THREE.Mesh(new THREE.PlaneGeometry(1.1, .035), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))); shoot.rotation.x = Math.PI / 2; shoot.userData.keep = 1; SECRET.shoot = { m: shoot, t: 0, next: 2 }; }
    // sebar isi ruangan ke ruangan baru yang lebih luas (ukuran barang tetap, cuma posisinya)
    const V = new THREE.Vector3(), Qd = new THREE.Quaternion(), Sd = new THREE.Vector3();
    SECRET_G.children.slice(childStart).forEach(o => { if (o.userData.keep) return;
      if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.decompose(V, Qd, Sd); const [nx, nd] = T(V.x, -V.z); V.x = nx; V.z = -nd; M.compose(V, Qd, Sd); o.setMatrixAt(i, M); } o.instanceMatrix.needsUpdate = true; }
      else { const [nx, nd] = T(o.position.x, -o.position.z); o.position.x = nx; o.position.z = -nd; } });
    npcRoots.forEach(r => { const [nx, nd] = T(r.position.x, -r.position.z); r.position.x = nx; r.position.z = -nd; });
    DISCO = T(...DISCO); TANK = T(...TANK); { const [a2, b2] = T(SLOT.x, SLOT.d); SLOT.x = a2; SLOT.d = b2; } { const [a3, b3] = T(DJ.x, DJ.d); DJ.x = a3; DJ.d = b3; }
    // gabungin semua penguin jadi beberapa mesh aja per bahan (biar ringan dirender)
    const byMat = new Map();
    npcRoots.forEach(r => { r.updateMatrixWorld(true); r.traverse(o => { if (!o.isMesh || !o.visible) return; let vis = true; let q = o; while (q) { if (!q.visible) { vis = false; break; } q = q.parent; } if (!vis) return;
      const gg = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()); gg.applyMatrix4(o.matrixWorld); ["uv1", "uv2"].forEach(a => gg.deleteAttribute(a)); if (!gg.attributes.uv) gg.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(gg.attributes.position.count * 2), 2));
      Object.keys(gg.attributes).forEach(a => { if (!["position", "normal", "uv"].includes(a)) gg.deleteAttribute(a); });
      if (!byMat.has(o.material)) byMat.set(o.material, []); byMat.get(o.material).push(gg); }); scene.remove(r); });
    byMat.forEach((list, mat) => { const merged = mergeGeometries(list, false); list.forEach(g => g.dispose()); if (merged) add(new THREE.Mesh(merged, mat)); });

    // peti harta karun
    const [chx, chd] = T(-37.25, 94); const chest = new THREE.Group(); chest.position.set(chx, 0, -chd); chest.rotation.y = Math.PI / 2; add(chest);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, .6, .75), wood); base.position.y = .3; chest.add(base);
    [-.45, 0, .45].forEach(x => { const b = new THREE.Mesh(new THREE.BoxGeometry(.07, .62, .77), goldB); b.position.set(x, .3, 0); chest.add(b); });
    const lid = new THREE.Group(); lid.position.set(0, .6, -.375); chest.add(lid);
    const lm = new THREE.Mesh(new THREE.CylinderGeometry(.375, .375, 1.2, 20, 1, false, 0, Math.PI), wood); lm.rotation.z = Math.PI / 2; lm.position.z = .375; lid.add(lm);
    const coins = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .08, 20), goldB); coins.scale.z = .6; coins.position.y = .58; chest.add(coins);
    const glowC = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(255,214,110,1)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); glowC.scale.set(2.6, 2.6, 1); glowC.position.y = 1; chest.add(glowC);
    SECRET.lid = lid; SECRET.chestGlow = glowC; block(-37.9, -36.6, cd - .7, cd + .7);
    // lemari buku (pintu rahasia) di sisi aula
    const shelf = new THREE.Group(); shelf.position.set(-HALL_W / 2 + .22, 0, -SR.door); scene.add(shelf);
    const frameS = new THREE.Mesh(new THREE.BoxGeometry(.42, 2.7, 2.4), shelfM); frameS.position.y = 1.35; shelf.add(frameS);
    const books = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .8 }), 60); let bi = 0;
    [.35, .95, 1.55, 2.15].forEach(y => { let z = -1.05; while (z < 1.0 && bi < 60) { const w = .07 + Math.random() * .06, h2 = .38 + Math.random() * .14; Q.identity(); P.set(.22, y + h2 / 2, z + w / 2); SC.set(.3, h2, w); M.compose(P, Q, SC); books.setMatrixAt(bi, M); books.setColorAt(bi++, C.set(bookCols[bi % bookCols.length])); z += w + .01; }
      const sh2 = new THREE.Mesh(new THREE.BoxGeometry(.4, .04, 2.3), shelfM); sh2.position.set(.02, y - .02, 0); shelf.add(sh2); });
    books.count = bi; shelf.add(books);
    SECRET.shelf = shelf; SECRET.chest = { x: chx, d: chd };
    for (let i = blockStart; i < DECOR_BLOCKS.length; i++) { const [x1, x2, d1, d2] = DECOR_BLOCKS[i]; const [nx, nd] = T((x1 + x2) / 2, (d1 + d2) / 2); const hx = (x2 - x1) / 2, hd = (d2 - d1) / 2; DECOR_BLOCKS[i] = [nx - hx, nx + hx, nd - hd, nd + hd]; }
  }
  // ---------- benda yang bisa dimainin ----------
  const FOUNT = { x: 0, d: 6.6 }, POND = { x: -7, d: 44 }, SAKURA = { x: 0, d: 68 };
  const NIGHT = ZONES.find(q => q.floor === "night");
  const coinGeo = new THREE.CylinderGeometry(.07, .07, .015, 16), coinMat = new THREE.MeshStandardMaterial({ color: "#ffcf4a", metalness: .9, roughness: .25, emissive: "#5a3a00", emissiveIntensity: .3 });
  const flying = []; // {m, t, dur, from, to, h, done}
  const coins = [];
  const ripples = [];
  const ringGeo = new THREE.RingGeometry(.85, 1, 32);
  function ripple(x, y, d, size = 1) { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: .7, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, -d); m.scale.setScalar(.05); scene.add(m); ripples.push({ m, t: 0, size }); }
  // kelopak sakura yang jatuh pas pohon digoyang
  const PN2 = 220; const pg2 = new THREE.BufferGeometry(); const pp2 = new Float32Array(PN2 * 3), pv2 = new Float32Array(PN2); for (let i = 0; i < PN2; i++) pp2[i * 3 + 1] = -9;
  pg2.setAttribute("position", new THREE.BufferAttribute(pp2, 3));
  const petals = new THREE.Points(pg2, new THREE.PointsMaterial({ map: dotTexture(), color: "#f7b6cd", size: .13, transparent: true, depthWrite: false })); petals.frustumCulled = false; scene.add(petals);
  let shakeT = 0;
  const lanterns = [];
  const lanternGlow = new THREE.SpriteMaterial({ map: glowTexture("rgba(255,190,110,1)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .75 });
  const lanternMat = new THREE.MeshStandardMaterial({ color: "#ffb35c", emissive: "#ff8a2a", emissiveIntensity: 1.1, roughness: .7, transparent: true, opacity: .92 });
  const lanternGeo = new THREE.CylinderGeometry(.16, .12, .34, 12, 1, true);
  let feedT = 0, feedAt = null;
  const FX_ACT = {
    party() { SECRET.partyT = 20; onAct && onAct("party"); },
    coin(p) { const a = Math.random() * 7, r = .3 + Math.random() * 1.3; const to = { x: FOUNT.x + Math.cos(a) * r, d: FOUNT.d + Math.sin(a) * r };
      const m = new THREE.Mesh(coinGeo, coinMat); scene.add(m); flying.push({ m, t: 0, dur: .9, from: { x: p.x, y: (p.y || 0) + .9, d: p.d }, to: { ...to, y: .5 }, h: 1.4, end: () => { ripple(to.x, .51, to.d, 1.2); m.position.y = .27; m.rotation.set(Math.random() * .3, 0, Math.random() * .3); coins.push(m); if (coins.length > 60) { const o = coins.shift(); scene.remove(o); } } }); },
    feed(p) { feedT = 8; const a = Math.atan2(p.d - POND.d, p.x - POND.x); feedAt = { x: POND.x + Math.cos(a) * 1.6, d: POND.d + Math.sin(a) * 1.6 };
      for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.03, 6, 4), new THREE.MeshStandardMaterial({ color: "#c98a4a" })); scene.add(m); const to = { x: feedAt.x + (Math.random() - .5) * .8, d: feedAt.d + (Math.random() - .5) * .8, y: .07 };
        flying.push({ m, t: -i * .04, dur: .6, from: { x: p.x, y: (p.y || 0) + .8, d: p.d }, to, h: .6, end: () => { ripple(to.x, .07, to.d, .4); setTimeout(() => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }, 2500); } }); } },
    sakura() { shakeT = 1.6; for (let i = 0; i < PN2; i++) { const a = Math.random() * 7, r = Math.random() * 3.2; pp2[i * 3] = SAKURA.x + Math.cos(a) * r; pp2[i * 3 + 1] = 2.6 + Math.random() * 2.2; pp2[i * 3 + 2] = -(SAKURA.d + Math.sin(a) * r); pv2[i] = Math.random() * 7; } },
    lantern(p) { const g = new THREE.Group(); const body = new THREE.Mesh(lanternGeo, lanternMat); g.add(body); const top = new THREE.Mesh(new THREE.CylinderGeometry(.1, .16, .04, 12), new THREE.MeshStandardMaterial({ color: "#7a3a1a" })); top.position.y = .19; g.add(top);
      const gl = new THREE.Sprite(lanternGlow); gl.scale.set(1.2, 1.2, 1); g.add(gl); g.position.set(p.x, (p.y || 0) + 1.2, -p.d); scene.add(g);
      lanterns.push({ g, x: p.x + (Math.random() - .5) * .6, d: p.d + (Math.random() - .5) * .6, top: HH - .9 - Math.random() * 1.4, ph: Math.random() * 7 }); if (lanterns.length > 40) { const o = lanterns.shift(); scene.remove(o.g); } },
  };
  function stepPlay(dt, t) {
    for (let i = flying.length - 1; i >= 0; i--) { const f = flying[i]; f.t += dt; if (f.t < 0) continue; const k = Math.min(1, f.t / f.dur);
      f.m.position.set(f.from.x + (f.to.x - f.from.x) * k, f.from.y + (f.to.y - f.from.y) * k + Math.sin(Math.PI * k) * f.h, -(f.from.d + (f.to.d - f.from.d) * k)); f.m.rotation.x += dt * 12;
      if (k >= 1) { flying.splice(i, 1); f.end && f.end(); } }
    for (let i = ripples.length - 1; i >= 0; i--) { const r = ripples[i]; r.t += dt; const s2 = (.1 + r.t * 1.4) * r.size; r.m.scale.setScalar(s2); r.m.material.opacity = Math.max(0, .7 - r.t * .6); if (r.t > 1.2) { scene.remove(r.m); r.m.material.dispose(); ripples.splice(i, 1); } }
    if (shakeT > 0) { shakeT = Math.max(0, shakeT - dt); if (SAK_TREE) SAK_TREE.rotation.z = Math.sin(t * 28) * .05 * shakeT; }
    let anyP = false; for (let i = 0; i < PN2; i++) { if (pp2[i * 3 + 1] < -5) continue; anyP = true; pp2[i * 3 + 1] -= dt * .55; pp2[i * 3] += Math.sin(t * 2 + pv2[i]) * dt * .5; pp2[i * 3 + 2] += Math.cos(t * 1.7 + pv2[i]) * dt * .3; if (pp2[i * 3 + 1] < .03) pp2[i * 3 + 1] = -9; }
    if (anyP) pg2.attributes.position.needsUpdate = true;
    lanterns.forEach(l => { const y = l.g.position.y; l.g.position.y = y < l.top ? y + dt * .45 : l.top + Math.sin(t + l.ph) * .08; l.g.position.x = l.x + Math.sin(t * .4 + l.ph) * .2; l.g.position.z = -(l.d + Math.cos(t * .3 + l.ph) * .2); });
    if (feedT > 0) feedT -= dt;
  }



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
    { const c = new THREE.Mesh(new THREE.PlaneGeometry(AW, AD), new THREE.MeshStandardMaterial({ color: "#3a2232", roughness: .8 })); c.rotation.x = Math.PI / 2; c.position.set(0, WH, -(A0 + AD / 2)); scene.add(c); }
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
  W.forEach(w => BLOCKS.push([w.x1 - .1, w.x2 + .1, w.d1 - .12, w.d2 + .12]));
  DECOR_BLOCKS.forEach(b => BLOCKS.push(b));
  const CAM_BLOCKS = W.map(w => [w.x1 - .25, w.x2 + .25, w.d1 - .3, w.d2 + .3]);
  CAM_BLOCKS.push([-HALL_W / 2, -DOOR + .2, DEPTH - .3, DEPTH + .3], [DOOR - .2, HALL_W / 2, DEPTH - .3, DEPTH + .3]);

  const blocked0 = (x, d) => BLOCKS.some(([x1, x2, d1, d2]) => x > x1 - .5 && x < x2 + .5 && d > d1 - .5 && d < d2 + .5) || (d > LOUNGE.d1 - .5 && d < LOUNGE.d2 + .5 && Math.abs(x) < LOUNGE.x2 + .3) || Math.abs(x) > HALL_W / 2 - .8 && d < DEPTH;
  // ---------- piano di dekat pintu masuk ----------
  const PIANO = { x: -7.2, d: 3.3 };
  {
    const black = new THREE.MeshStandardMaterial({ color: "#0c0b10", roughness: .14, metalness: .15, envMapIntensity: 1.4 });
    const g = new THREE.Group(); g.position.set(PIANO.x, 0, -PIANO.d); g.rotation.y = Math.PI * .12; scene.add(g);
    const sh = new THREE.Shape(); sh.moveTo(-.75, -.8); sh.lineTo(.75, -.8); sh.lineTo(.75, .2); sh.bezierCurveTo(.75, .75, .2, .55, .05, .85); sh.bezierCurveTo(-.15, 1.15, -.75, 1.1, -.75, .7); sh.closePath();
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .32, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 18 }), black);
    body.rotation.x = -Math.PI / 2; body.position.y = .62; g.add(body);
    const lid = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .02, bevelEnabled: false, curveSegments: 18 }), black);
    const hinge = new THREE.Group(); hinge.position.set(-.75, .97, 0); hinge.rotation.z = .55; g.add(hinge); lid.rotation.x = -Math.PI / 2; lid.position.x = .75; hinge.add(lid);
    const prop = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .62, 6), black); prop.position.set(.15, 1.2, -.3); prop.rotation.z = -.5; g.add(prop);
    [[-.62, .72], [.62, .72], [-.1, -.7]].forEach(([x, z]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(.045, .035, .62, 10), black); l.position.set(x, .31, -z); g.add(l); });
    const kb = new THREE.Mesh(new THREE.BoxGeometry(1.5, .07, .24), black); kb.position.set(0, .8, .92); g.add(kb);
    const wk = new THREE.Mesh(new THREE.BoxGeometry(1.4, .025, .16), new THREE.MeshStandardMaterial({ color: "#f7f3ea", roughness: .35 })); wk.position.set(0, .845, .95); g.add(wk);
    const bkM = new THREE.InstancedMesh(new THREE.BoxGeometry(.022, .02, .09), black, 20); let bi = 0; const Mk = new THREE.Matrix4();
    for (let k = 0; k < 28; k++) if ([0, 1, 3, 4, 5].includes(k % 7) && bi < 20) { Mk.makeTranslation(-.7 + (k + 1) * (1.4 / 28), .866, .92); bkM.setMatrixAt(bi++, Mk); } bkM.count = bi; g.add(bkM);
    const lines = new THREE.InstancedMesh(new THREE.BoxGeometry(.003, .027, .16), new THREE.MeshBasicMaterial({ color: "#bdb6a8" }), 27); for (let k = 1; k < 28; k++) { Mk.makeTranslation(-.7 + k * (1.4 / 28), .846, .95); lines.setMatrixAt(k - 1, Mk); } g.add(lines);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(.55, .3, .02), black); stand.position.set(0, 1.02, .78); stand.rotation.x = -.25; g.add(stand);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(.8, .08, .34), black); bench.position.set(0, .48, 1.45); g.add(bench);
    const cush = new THREE.Mesh(new THREE.BoxGeometry(.76, .05, .3), new THREE.MeshStandardMaterial({ color: "#7a2a3c", roughness: .9 })); cush.position.set(0, .54, 1.45); g.add(cush);
    [[-.34, -.13], [.34, -.13], [-.34, .13], [.34, .13]].forEach(([x, z]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(.04, .46, .04), black); l.position.set(x, .23, 1.45 + z); g.add(l); });
    const rug = new THREE.Mesh(new THREE.CircleGeometry(1.7, 40), new THREE.MeshStandardMaterial({ color: "#5c2b3e", roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, .007, .2); g.add(rug);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    BLOCKS.push([PIANO.x - .95, PIANO.x + .95, PIANO.d - 1.1, PIANO.d + 1]); CAM_BLOCKS.push([PIANO.x - 1.2, PIANO.x + 1.2, PIANO.d - 1.3, PIANO.d + 1.9]);
  }

  const START0 = { x: 0, d: 1.6 };
  // ---------- ikan emas tersembunyi (koleksi) ----------
  const FISH_KEY = "casa-galeri-ikan";
  let fishFound = []; try { fishFound = JSON.parse(localStorage.getItem(FISH_KEY) || "[]"); } catch { fishFound = []; }
  const FISH = [];
  {
    // satu ikan per ruangan + satu di ruang penghargaan, posisinya acak tapi tetap sama tiap kali dibuka
    let sd0 = 11; const rnd = () => (sd0 = (sd0 * 16807) % 2147483647) / 2147483647;
    ZONES.forEach((z, zi) => { for (let k = 0; k < 60; k++) { const x = (rnd() - .5) * (HALL_W - 3), d = z.d1 + 1.4 + rnd() * (z.d2 - z.d1 - 2.8); if (!blocked0(x, d) && Math.hypot(x - START0.x, d - START0.d) > 4) { FISH.push({ id: zi, x, d }); break; } } });
    FISH.push({ id: 90, x: AW / 2 - 1.6, d: DEPTH + 3.2 });
    const f0 = FISH.find(f => f.id === 0); if (f0) { f0.x = -20.2; f0.d = 6.4; f0.y = BAL.y; }
    const fs = new THREE.Shape(); fs.moveTo(-.22, 0); fs.bezierCurveTo(-.1, .16, .14, .15, .2, 0); fs.bezierCurveTo(.14, -.15, -.1, -.16, -.22, 0); fs.moveTo(.17, 0); fs.lineTo(.34, .13); fs.lineTo(.3, 0); fs.lineTo(.34, -.13); fs.closePath();
    const fgeo = new THREE.ExtrudeGeometry(fs, { depth: .05, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 2, curveSegments: 10 }); fgeo.center();
    const fmat = new THREE.MeshStandardMaterial({ color: "#ffcf4a", metalness: .85, roughness: .22, emissive: "#7a4d00", emissiveIntensity: .45 });
    const gl = new THREE.SpriteMaterial({ map: glowTexture("rgba(255,214,110,1)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .8 });
    const eye = new THREE.MeshBasicMaterial({ color: "#2b2340" });
    FISH.forEach(f => { const m = new THREE.Group(); const body = new THREE.Mesh(fgeo, fmat); m.add(body); [-1, 1].forEach(sz => { const e = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 6), eye); e.position.set(-.13, .03, sz * .045); m.add(e); });
      const glow = new THREE.Sprite(gl); glow.scale.set(.9, .9, 1); m.add(glow); m.position.set(f.x, .75 + (f.y || 0), -f.d); f.m = m; f.got = fishFound.includes(f.id); m.visible = !f.got; scene.add(m); });
  }
  function stepFish(dt, now) {
    const t = now / 1000;
    FISH.forEach((f, k) => { if (f.got) return; f.m.rotation.y = t * 1.6 + k; f.m.position.y = .75 + (f.y || 0) + Math.sin(t * 2.2 + k) * .08;
      if (Math.hypot(f.x - st.x, f.d - st.d) < .75 && Math.abs((f.y || 0) - st.y) < 1) { f.got = true; f.m.visible = false; fishFound.push(f.id); try { localStorage.setItem(FISH_KEY, JSON.stringify(fishFound)); } catch {} confetti(f.x, 1 + (f.y || 0), f.d, 45); popEmote(() => ({ x: st.x, d: st.d }), "🐟"); onFish && onFish(FISH.filter(q => q.got).length, FISH.length, true); } });
  }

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
    const mesh = new THREE.Mesh(photoGeo, mat); mesh.position.set(s.x + s.nx * .045, (s.y || FRAME_Y), -s.d + s.nz * .045); mesh.rotation.y = s.rot; mesh.userData.slot = i;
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
  let NEAR_LOAD = mobile ? 11 : 14, FAR_DROP = NEAR_LOAD + 5;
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

  // pinguin 3D
  const me3 = makePenguin(); scene.add(me3.root);
  try { me3.crown.visible = localStorage.getItem("casa-galeri-mahkota") === "1"; me3.aura.visible = localStorage.getItem("casa-galeri-aura") === "1"; } catch {}
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(.32, 24), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: .25, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.scale.set(1, .6, 1); scene.add(shadow);

  const START = { x: 0, d: 1.6 };
  const st = { y: 0, x: START.x, d: START.d, dir: "back", f: 0, ft: 0, idle: 0, cx: 0, cd: START.d - 4.6, input: { x: 0, y: 0 }, keys: {}, near: -1, bob: 0, zone: -1, yaw: 0, basis: 0, lock: false, pitch: 0, dragging: false, vx: 0, vd: 0, run: false, zoom: 1, target: null, jumpT: 0, danceT: 0, sitting: null, canSit: null };
  const inWalls = (x, d) => {
    if (d < .4) return false;
    if (SECRET.open && x < -HALL_W / 2 + .5 && Math.abs(d - SR.door) < SR.dw - .3 && x > SR.x2 - .6) return true;   // lewat pintu rahasia
    if (SECRET.open && x <= SR.x2 - .6) return x > SR.x1 + .45 && d > SR.d1 + .45 && d < SR.d2 - .45;
    if (d <= DEPTH - .45) return x > -HALL_W / 2 + .45 && x < HALL_W / 2 - .45;
    if (d < DEPTH + .45) return Math.abs(x) < DOOR - .35;               // lewat pintu
    return d < DEPTH + AD - .45 && Math.abs(x) < AW / 2 - .45;            // di ruang penghargaan
  };
  const blocked = (x, d) => !inWalls(x, d) || (x < -HALL_W / 2 + .8 && x > -HALL_W / 2 - .2 && Math.abs(d - (SR.door + (SECRET.open ? 2.4 : 0))) < 1.45) ||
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
  function setFx(kind) { fx = kind || null; fxPts.visible = !!fx && QUALITY !== "rendah"; if (fx) { const [c, sz, op, bl] = FX[fx]; fxMat.color.set(c); fxMat.size = sz; fxMat.opacity = op; fxMat.blending = bl; fxMat.needsUpdate = true; } }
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
  const others = new Map(); const ADMS = new Set(); let QUALITY = "tinggi";
  function nameTag(text, adm) {
    if (adm) text = "👑 " + text;
    const c = document.createElement("canvas"); c.width = 256; c.height = 64; const g = c.getContext("2d");
    g.font = "700 30px Manrope, sans-serif"; const w = Math.min(244, g.measureText(text).width + 34);
    g.fillStyle = adm ? "rgba(214,160,40,.95)" : "rgba(35,38,74,.86)"; g.beginPath(); rrect(g, (256 - w) / 2, 8, w, 48, 24); g.fill();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 128, 33);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); sp.scale.set(1.1, .275, 1); sp.center.set(.5, 0); return sp;
  }
  function upsertOther(id, o) {
    let v = others.get(id);
    if (!v) {
      const pg = makePenguin(); scene.add(pg.root);
      const sh = new THREE.Mesh(shadow.geometry, shadow.material); sh.rotation.x = -Math.PI / 2; sh.scale.set(1, .6, 1); scene.add(sh);
      const tag = nameTag(o.name || "Tamu", ADMS.has(id)); scene.add(tag);
      v = { adm: ADMS.has(id), pg, sh, tag, y: o.y || 0, ty: o.y || 0, x: o.x, d: o.d, tx: o.x, td: o.d, dir: typeof o.dir === "number" ? o.dir : Math.PI, f: 0, ft: 0, name: o.name, seen: performance.now() };
      others.set(id, v);
    }
    if ((o.name && o.name !== v.name) || v.adm !== ADMS.has(id)) { v.adm = ADMS.has(id); scene.remove(v.tag); v.tag.material.map.dispose(); v.tag.material.dispose(); v.tag = nameTag(o.name || v.name || "Tamu", v.adm); scene.add(v.tag); v.name = o.name || v.name; }
    if (!(v.knockUntil > performance.now())) { v.tx = o.x; v.td = o.d; } v.ty = o.y || 0; if (typeof o.dir === "number") v.dir = o.dir; v.moving = !!o.moving; v.seen = performance.now(); v.pg.crown.visible = !!o.cr; v.pg.aura.visible = !!o.au;
    if (o.act && o.actT && o.actT !== v.actT) { v.actT = o.actT; if (o.act === "jump" || o.act === "tos") v.jumpT = .6; if (o.act === "dance") v.danceT = 4; if (o.act === "hug") v.hugT = 1.8; if (o.act === "push") v.pushT = .45; if (FX_ACT[o.act]) FX_ACT[o.act]({ x: v.x, d: v.d, y: v.y }, true); }
    v.sit = o.sit || null;
    if (o.note != null && o.noteT && o.noteT !== v.noteT) { v.noteT = o.noteT; onNote && onNote(o.note, Math.hypot(v.x - st.x, v.d - st.d)); popEmote(() => others.has(id) ? { x: v.x, d: v.d } : null, "🎵"); }
    if (o.em && o.emT && o.emT !== v.emT) { v.emT = o.emT; v.emo = { e: o.em, t: 0, dur: o.em === "😴" ? 5 : 2.6 }; popEmote(() => others.has(id) ? { x: v.x, d: v.d } : null, o.em); if (o.em === "🎉") confetti(v.x, 1.4, v.d, 40); }
  }
  function removeOther(id) { const v = others.get(id); if (!v) return; scene.remove(v.pg.root, v.sh, v.tag); v.tag.material.map.dispose(); v.tag.material.dispose(); others.delete(id); }
  function stepOthers(dt, now) {
    others.forEach((v, id) => {
      if (now - v.seen > 9000) { removeOther(id); return; }
      v.x += (v.tx - v.x) * Math.min(1, dt * 6); v.d += (v.td - v.d) * Math.min(1, dt * 6);
      v.y += (v.ty - v.y) * Math.min(1, dt * 6);
      const mv = v.moving || Math.hypot(v.tx - v.x, v.td - v.d) > .05;
      if (v.jumpT > 0) v.jumpT = Math.max(0, v.jumpT - dt);
      if (v.danceT > 0) v.danceT = Math.max(0, v.danceT - dt);
      const y = v.sit ? v.sit - .22 : v.y;
      if (v.kx || v.kd) { const f = Math.exp(-2.4 * dt); const mx = v.kx * dt, md = v.kd * dt; v.x += mx; v.d += md; v.tx += mx; v.td += md; v.kx *= f; v.kd *= f; if (Math.hypot(v.kx, v.kd) < .05) v.kx = v.kd = 0; }
      if (v.spinT > 0) v.spinT = Math.max(0, v.spinT - dt);
      if (v.hugT > 0) v.hugT -= dt; if (v.pushT > 0) v.pushT -= dt; if (v.emo) { v.emo.t += dt; if (v.emo.t > v.emo.dur) v.emo = null; }
      animPenguin(v.pg, { x: v.x, y, d: v.d, dir: v.dir, moving: mv && !v.sit, speed: 3, jump: v.jumpT > 0 ? 1 - v.jumpT / .6 : -1, dance: v.danceT > 0, sit: !!v.sit, hug: v.hugT > 0, push: v.pushT > 0, emo: v.emo, spin: v.spinT > 0 ? (1 - v.spinT / .9) * Math.PI * 4 : 0 }, dt, now / 1000);
      v.sh.position.set(v.x, .011 + v.y, -v.d); v.sh.visible = !v.sit; v.tag.position.set(v.x, 1.32 + y + (v.jumpT > 0 ? Math.sin(Math.PI * (1 - v.jumpT / .6)) * .6 : 0), -v.d);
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
    ZONES.forEach(z => { mg.fillStyle = z.panel + "55"; mg.fillRect(0, sy(z.d2), map.width, sy(z.d1) - sy(z.d2)); });
    mg.fillStyle = "rgba(255,255,255,.55)"; W.forEach(w => mg.fillRect(sx(w.x1), sy(w.d2), Math.max(2, (w.x2 - w.x1) / HALL_W * MW * 2), Math.max(2, sy(w.d1) - sy(w.d2))));
    mg.fillStyle = "rgba(255,214,150,.5)"; mg.fillRect(sx(LOUNGE.x1), sy(LOUNGE.d2), (LOUNGE.x2 - LOUNGE.x1) / HALL_W * MW * 2, (LOUNGE.d2 - LOUNGE.d1) / DEPTH * MH * 2);
    mg.fillStyle = "#fff6d6"; for (let i = 0; i < photos.length; i++) if (photos[i]) { const s = SLOTS[i]; mg.fillRect(sx(s.x) - 1.5, sy(s.d) - 1.5, 3, 3); }
    mg.fillStyle = "#e9d7ff"; mg.fillRect(sx(PIANO.x) - 3, sy(PIANO.d) - 3, 6, 6);
    mg.fillStyle = "#ff8fb1"; mg.beginPath(); mg.arc(sx(st.x), sy(st.d), 5, 0, Math.PI * 2); mg.fill();
  }

  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
  function pick(clientX, clientY) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const ho = null;
    const ms = []; live.forEach(v => v.mesh && ms.push(v.mesh)); const hp = ray.intersectObjects(ms)[0];
    if (ho && (!hp || ho.distance < hp.distance)) { const id = ho.object.userData.oid; const v = others.get(id); if (v) return { type: "other", id, name: v.name }; }
    if (hp) { const idx = photos[hp.object.userData.slot]?.index; if (idx != null) return { type: "photo", index: idx }; }
    const pt = new THREE.Vector3(); if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), pt)) { const x = pt.x, d = -pt.z; if (Math.hypot(x - st.x, d - st.d) < 25 && !blocked(x, d)) return { type: "floor", x, d }; }
    return null;
  }
  // titik teleport tiap ruangan
  const SPOTS = [["Lobi", "⛲", 0, 1.6, 0], ["Balkon", "🏛️", 20, 5.6, Math.PI], ["Biru Malam", "💙", 0, 13.4, 0], ["Senja", "🌅", 6, 25.4, 0], ["Taman Mint", "🌿", 0, 37.4, 0], ["Salju", "❄️", -11, 51.4, 0], ["Sakura", "🌸", -4, 63.4, 0], ["Langit Malam", "🌙", -9, 75.4, 0], ["Lavender", "💜", 11, 87.4, 0], ["Ruang Penghargaan", "🏆", 0, DEPTH + 1.4, 0], ["Ruang Rahasia", "🗝️", -23.1, 94, -Math.PI / 2]];
  let SHOW_SECRET = false;
  function goSpot(name) { const sp = SPOTS.find(q => q[0] === name); if (!sp) return; if (name === "Ruang Rahasia" && !SECRET.open) { if (!SHOW_SECRET && !SECRET.guest) return; SECRET.open = true; SECRET.t = 1; SECRET.shelf.position.z = -(SR.door + 2.4); }
    if (st.sitting) standUp(); st.target = null; st.vx = st.vd = 0; st.x = sp[2]; st.d = sp[3]; st.y = groundAt(st.x, st.d); st.yaw = sp[4]; st.wdir = sp[4]; st.pitch = 0;
    st.cx = st.x - Math.sin(st.yaw) * 4.6; st.cd = st.d - Math.cos(st.yaw) * 4.6; st.cdist = null; stream(st.x, st.d); }
  function jumpTo(i) {
    const s = SLOTS[i]; if (!s) return;
    let x = s.x + s.nx * 1.6, d = s.d - s.nz * 1.6;
    if (blocked(x, d)) { x = s.x + s.nx * 2.2; d = s.d - s.nz * 2.2; }
    st.x = x; st.d = d; st.y = groundAt(x, d); st.yaw = Math.atan2(-s.nx, s.nz); st.wdir = st.yaw; st.dir = "back";
    st.cx = x - Math.sin(st.yaw) * 4.6; st.cd = d - Math.cos(st.yaw) * 4.6;
    stream(st.x, st.d);
  }


  function sitDown() { const sp = st.canSit; if (!sp) return false; st.sitting = sp; st.target = null; st.vx = st.vd = 0; onSeat && onSeat(true); return true; }
  function standUp() { const sp = st.sitting; if (!sp) return; st.sitting = null; const [ax, ad] = blocked(sp.stand[0], sp.stand[1]) ? sp.alt : sp.stand; st.x = ax; st.d = ad; onSeat && onSeat(!!st.canSit); }
  let raf, last = performance.now(), running = true, mapT = 0;
  const tick = now => {
    if (!running) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    // lagi lihat foto: galeri diem dulu biar HP nggak berat
    if (document.body.classList.contains("gal-open")) { raf = requestAnimationFrame(tick); return; }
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
      const kd2 = Math.exp(-2.4 * dt); st.kx = (st.kx || 0) * kd2; st.kd = (st.kd || 0) * kd2; if (Math.hypot(st.kx, st.kd) < .05) st.kx = st.kd = 0;
      const nx = st.x + (st.vx + st.kx) * dt, nd = st.d + (st.vd + st.kd) * dt;
      // pinguin nggak bisa nembus pinguin lain (tapi kalau udah keburu nempel, boleh menjauh)
      const okH = (x, d) => { if (Math.abs(groundAt(x, d) - st.y) >= .5) return false;
        for (const v of others.values()) { if (v.sit || Math.abs((v.y || 0) - st.y) > 1) continue; const dn = Math.hypot(v.x - x, v.d - d); if (dn < .62 && dn < Math.hypot(v.x - st.x, v.d - st.d)) return false; } return true; };
      if (!blocked(nx, st.d) && okH(nx, st.d)) st.x = nx; else { st.vx = 0; st.kx = -st.kx * .35; }
      if (!blocked(st.x, nd) && okH(st.x, nd)) st.d = nd; else { st.vd = 0; st.kd = -st.kd * .35; }
      st.y = groundAt(st.x, st.d);
      if (st.target && !st.vx && !st.vd) st.target = null;
    }
    const speed = Math.hypot(st.vx, st.vd); const moving = speed > .25 && !st.sitting;
    st.lock = moving;
    if (moving) {
      st.wdir = Math.atan2(st.vx, st.vd);
      st.ft += dt; if (st.ft > .1 * Math.min(1.6, 3 / speed)) { st.ft = 0; st.f = (st.f + 1) % 4; } st.idle = 0;
      st.bob = Math.abs(Math.sin(now * (run ? .026 : .018))) * (run ? .06 : .035);
    } else { st.f = 0; st.idle += dt; st.bob = Math.sin(now * .0018) * .012; }
    // aksi: lompat, joget, duduk
    if (st.jumpT > 0) st.jumpT = Math.max(0, st.jumpT - dt);
    if (st.danceT > 0) st.danceT = Math.max(0, st.danceT - dt);
    if (st.sitting) { st.x = st.sitting.x; st.d = st.sitting.d; }
    const y = st.sitting ? st.sitting.y - .22 : st.y;
    if (st.hugT > 0) st.hugT -= dt; if (st.pushT > 0) st.pushT -= dt; if (st.spinT > 0) st.spinT = Math.max(0, st.spinT - dt);
    if (st.emo) { st.emo.t += dt; if (st.emo.t > st.emo.dur) st.emo = null; }
    animPenguin(me3, { x: st.x, y, d: st.d, dir: st.wdir || 0, moving, speed, run, jump: st.jumpT > 0 ? 1 - st.jumpT / .6 : -1, dance: st.danceT > 0, sit: !!st.sitting, hug: st.hugT > 0, push: st.pushT > 0, emo: st.emo, spin: st.spinT > 0 ? (1 - st.spinT / .9) * Math.PI * 4 : 0 }, dt, now / 1000);
    shadow.position.set(st.x, .012 + st.y, -st.d); shadow.visible = !st.sitting;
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
      const inSec = st.x < -HALL_W / 2 - .3;
      const hitCam = inSec ? (qx < SR.x1 + .3 || qd < SR.d1 + .3 || qd > SR.d2 - .3 || (qx > SR.x2 - .2 && Math.abs(qd - SR.door) > SR.dw - .2))
        : ((st.y < 1.5 && qd < 12 && Math.abs(qx) > BAL.xi - .25 && qd > BAL.d1 - .25 && qd < BAL.d2 + .25) || qx < -HALL_W / 2 + .3 || qx > HALL_W / 2 - .3 || (qd > DEPTH + .3 && Math.abs(qx) > AW / 2 - .3) || CAM_BLOCKS.some(([x1, x2, d1, d2]) => qx > x1 && qx < x2 && qd > d1 && qd < d2));
      if (hitCam) { tb = Math.max(.9, t - .35); break; }
    }
    // jarak kamera dihaluskan: cepat maju kalau ketutup, pelan mundur lagi (biar nggak loncat-loncat)
    st.cdist = st.cdist == null ? tb : st.cdist + (tb - st.cdist) * Math.min(1, dt * (tb < st.cdist ? 9 : 2));
    const cd = st.cdist;
    const tx = st.x - fwd[0] * cd, td = st.d - fwd[1] * cd;
    const ck = st.dragging ? 1 : Math.min(1, dt * 6);
    st.cx += (tx - st.cx) * ck; st.cd += (td - st.cd) * ck;
    const close = Math.max(0, 1 - cd / back);
    const camY = Math.max(1.45, (tall ? 3 : 2.6) + st.pitch * 1.6 - close * 1.15);
    camera.position.set(st.cx, Math.min(st.x < -HALL_W / 2 - .3 ? 3.2 : 99, camY + st.y), -st.cd);
    camera.lookAt(st.x + fwd[0] * 1.4, .95 + st.y, -(st.d + fwd[1] * 1.4));
    // muat/lepas foto
    streamT += dt; if (streamT > .25) { streamT = 0; stream(st.x, st.d); }
    // foto terdekat (yang ada di depan pinguin)
    let best = -1, bd = 2.4;
    for (let i = 0; i < photos.length; i++) {
      if (!photos[i]) continue; const s = SLOTS[i]; const dd = Math.hypot(s.x - st.x, s.d - st.d);
      if (dd < bd && Math.abs((s.y || FRAME_Y) - FRAME_Y - st.y) < 1) { const front = (st.x - s.x) * s.nx + (s.d - st.d) * s.nz; if (front > 0) { bd = dd; best = i; } }
    }
    if (best >= 0) { const s = SLOTS[best]; glow.position.set(s.x + s.nx * .01, (s.y || FRAME_Y), -s.d + s.nz * .01); glow.rotation.y = s.rot; }
    glow.material.opacity += ((best >= 0 ? .9 : 0) - glow.material.opacity) * Math.min(1, dt * 8);
    const ni = best >= 0 ? photos[best].index : -1;
    if (ni !== st.near) { st.near = ni; onNear && onNear(ni); }
    const zn = st.x < -HALL_W / 2 - .5 ? 98 : st.d > DEPTH ? 99 : (st.d < 12 && st.y > 2.4) ? 97 : zoneOf(st.d); if (zn !== st.zone) { st.zone = zn; setFx(zn >= 97 ? (zn === 98 ? "firefly" : "dust") : ZONES[zn].fx); onZone && onZone(zn === 99 ? "Ruang Penghargaan" : zn === 98 ? "Ruang Rahasia" : zn === 97 ? "Balkon" : ZONES[zn].name, zn); }
    // penghargaan terdekat
    let ba = -1, bad = 2.2; if (st.d > DEPTH) AWARD_SPOTS.forEach(sp => { const dd = Math.hypot(sp.x - st.x, sp.d - st.d); if (dd < bad) { bad = dd; ba = sp.i; } });
    if (ba !== st.award) { st.award = ba; onAward && onAward(ba); if (ba >= 0) { const sp = AWARD_SPOTS.find(q => q.i === ba); if (sp) confetti(sp.x, 1.6, sp.d, 60); } }
    if (sun.castShadow) { sun.position.set(st.x - 6, 14, -st.d + 8); sun.target.position.set(st.x, 0, -st.d); }
    stepFx(dt, now); stepOthers(dt, now); stepFish(dt, now); { const tt = now / 1000; for (let i = 0; i < ANIM.length; i++) ANIM[i](tt, dt); }
    // pinguin lain yang paling deket (buat tombol sapa) & tempat spesial (piano)
    { let bo = null, bdist = 2; others.forEach((v, id) => { const dd = Math.hypot(v.x - st.x, v.d - st.d); if (dd < bdist) { bdist = dd; bo = id; } });
      if (bo !== st.nearOther) { st.nearOther = bo; onNearOther && onNearOther(bo ? { id: bo, name: others.get(bo).name } : null); }
      const low = st.y < 1;
      const sp = !low ? null : Math.hypot(PIANO.x - st.x, PIANO.d - st.d) < 2.3 ? "piano" : Math.hypot(FOUNT.x - st.x, FOUNT.d - st.d) < 3.9 ? "fountain" : Math.hypot(POND.x - st.x, POND.d - st.d) < 4.3 ? "pond"
        : Math.hypot(SAKURA.x - st.x, SAKURA.d - st.d) < 3.7 ? "sakura" : (st.d > NIGHT.d1 + .5 && st.d < NIGHT.d2 - .5) ? "lantern" : (!SECRET.open && st.x < -19.3 && Math.abs(st.d - SR.door) < 2.4) ? "shelf" : (SECRET.open && SECRET.SLOT && Math.hypot(SECRET.SLOT.x - st.x, SECRET.SLOT.d - st.d) < 1.9) ? "jackpot" : (SECRET.open && SECRET.DJ && Math.hypot(SECRET.DJ.x - st.x, SECRET.DJ.d - st.d) < 2) ? "party" : null;
      if (sp !== st.spot) { st.spot = sp; onSpot && onSpot(sp); } }
    // pintu rahasia kebuka kalau semua ikan udah ketemu
    if (!SECRET.open && st.spot === "shelf" && FISH.every(f => f.got)) { SECRET.open = true; SECRET.t = 0; confetti(-21, 1.6, SR.door, 60); onSecret && onSecret("open"); }
    if (SECRET.open && SECRET.t < 1) { SECRET.t = Math.min(1, SECRET.t + dt / 1.6); const e = 1 - Math.pow(1 - SECRET.t, 3); SECRET.shelf.position.z = -(SR.door + 2.4 * e); }
    // tamu undangan admin: begitu keluar dari ruang rahasia, lemari nutup lagi (kecuali udah punya 9 ikan / admin)
    if (SECRET.guest) { if (st.x < -HALL_W / 2 - 1) SECRET.guestIn = true; else if (SECRET.guestIn && st.x > -HALL_W / 2 + 1.2) { SECRET.guest = false; SECRET.guestIn = false; if (!FISH.every(f => f.got) && !SHOW_SECRET) { SECRET.open = false; SECRET.closeT = 1; onSecret && onSecret("closed"); } } }
    if (!SECRET.open && SECRET.closeT > 0) { SECRET.closeT = Math.max(0, SECRET.closeT - dt / 1.2); const e = Math.pow(SECRET.closeT, 2); SECRET.shelf.position.z = -(SR.door + 2.4 * e); }
    if (SECRET.open && !SECRET.chestOpen && Math.hypot(SECRET.chest.x - st.x, SECRET.chest.d - st.d) < 1.9) { SECRET.chestOpen = true; SECRET.ct = 0; confetti(SECRET.chest.x, 1.2, SECRET.chest.d, 120); me3.crown.visible = true; try { localStorage.setItem("casa-galeri-mahkota", "1"); } catch {} onSecret && onSecret("crown"); }
    if (SECRET.chestOpen && SECRET.ct < 1) { SECRET.ct = Math.min(1, SECRET.ct + dt / 1.2); SECRET.lid.rotation.x = -1.9 * (1 - Math.pow(1 - SECRET.ct, 3)); SECRET.chestGlow.material.opacity = .85 * SECRET.ct; }
    SECRET_G.visible = st.x < -16 && st.d > 80;
    if (SECRET_G.visible && !SECRET.photosLoaded && photos.length) { SECRET.photosLoaded = true; const list = photos.filter(Boolean); const n2 = SECRET.frames.length;
      SECRET.frames.forEach((ph, i) => { const pp = list[Math.floor((i + .5) * list.length / n2) % list.length]; if (!pp) return; texLoader.load(pp.src, t => { t.colorSpace = THREE.SRGBColorSpace; const ia = t.image.width / t.image.height, fa = 1.14 / .79; if (ia > fa) { t.repeat.set(fa / ia, 1); t.offset.set((1 - fa / ia) / 2, 0); } else { t.repeat.set(1, ia / fa); t.offset.set(0, (1 - ia / fa) / 2); } ph.material.map = t; ph.material.color.set("#fff"); ph.material.needsUpdate = true; }); }); }
    // di ruang rahasia kabutnya dijauhin biar warna dinding tetap cerah
    { const inS = st.x < -HALL_W / 2 - .5; if (inS !== st.inSecFog) { st.inSecFog = inS; if (inS) { st.fogN = scene.fog.near; st.fogF = scene.fog.far; scene.fog.near = 40; scene.fog.far = 80; } else if (st.fogN != null) { scene.fog.near = st.fogN; scene.fog.far = st.fogF; } } }
    stepPlay(dt, now / 1000);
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
    emote(e) { if (st.sitting && e !== "😴") standUp(); st.emo = { e, t: 0, dur: e === "😴" ? 5 : 2.6 }; popEmote(() => ({ x: st.x, d: st.d }), e); if (e === "😴") setTimeout(() => popEmote(() => ({ x: st.x, d: st.d }), "💤"), 900); if (e === "🎉" || e === "👏") confetti(st.x, 1.5, st.d, e === "🎉" ? 70 : 30); },
    goAwards() { st.y = 0; st.x = 0; st.d = DEPTH + 1.4; st.yaw = 0; st.wdir = 0; st.basis = 0; st.cx = 0; st.cd = st.d - 4.6; st.dir = "back"; },
    goHall() { st.y = 0; st.x = START.x; st.d = START.d; st.yaw = 0; st.wdir = 0; st.basis = 0; st.cx = START.x; st.cd = START.d - 4.6; st.dir = "back"; },
    mapData() { return { W: HALL_W, depth: DEPTH, AW, AD, door: DOOR, walls: W.map(w => ({ x1: w.x1, x2: w.x2, d1: w.d1, d2: w.d2, cross: w.kind === "cross" })), rooms: ZONES.map(z => ({ name: z.name, d1: z.d1, d2: z.d2, color: z.panel })), spots: SPOTS.filter(q => q[0] !== "Ruang Rahasia" || SECRET.open || SHOW_SECRET).map(q => ({ name: q[0], icon: q[1] })), marks: [{ x: 0, d: 6.6, i: "⛲" }, { x: PIANO.x, d: PIANO.d, i: "🎹" }, { x: -7, d: 44, i: "🪷" }, { x: 9, d: 45, i: "🌳" }, { x: 0, d: 55.6, i: "❄️" }, { x: 0, d: 68, i: "🌸" }, { x: 14, d: 77, i: "🌙" }, { x: 0, d: 93, i: "🛋️" }, { x: 0, d: DEPTH + AD - 3.4, i: "🏆" }], lounge: { ...LOUNGE }, awards: AWARD_SPOTS.map(a => ({ x: a.x, d: a.d })), photos: photos.map((p, i) => p ? { x: SLOTS[i].x, d: SLOTS[i].d } : null).filter(Boolean), me: { x: st.x, d: st.d }, others: [...others.entries()].map(([id, v]) => ({ id, name: v.name, x: v.x, d: v.d, adm: ADMS.has(id) })) }; },
    look(dx, dy) { st.yaw += dx * .0055; st.pitch = Math.max(-.25, Math.min(.7, st.pitch + dy * .003)); if (!st.lock) st.basis = st.yaw; },
    setDragging(v) { st.dragging = v; },
    removeOther,
    me() { return { x: +st.x.toFixed(2), d: +st.d.toFixed(2), y: +st.y.toFixed(2), dir: +(st.wdir || 0).toFixed(2), moving: !!st.lock, sit: st.sitting ? st.sitting.y : 0, cr: me3.crown.visible ? 1 : 0, au: me3.aura.visible ? 1 : 0 }; },
    pullSlot() { SECRET.pull = .5; },
    setAura(v) { me3.aura.visible = !!v; try { localStorage.setItem("casa-galeri-aura", v ? "1" : "0"); } catch {} confetti(st.x, 1.4, st.d, 90); },
    goSpot,
    // grafik: "rendah" | "sedang" | "tinggi"
    setQuality(q) { QUALITY = q; const dpr = window.devicePixelRatio || 1;
      renderer.setPixelRatio(q === "rendah" ? Math.min(.85, dpr) : q === "sedang" ? Math.min(1.15, dpr) : Math.min(1.6, dpr)); resize();
      const sh = q === "tinggi"; if (sh !== renderer.shadowMap.enabled) { renderer.shadowMap.enabled = sh; sun.castShadow = sh; scene.traverse(o => { const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => x.needsUpdate = true); }); }
      wash.visible = q !== "rendah"; if (AO_MESH) AO_MESH.visible = q !== "rendah";
      NEAR_LOAD = q === "rendah" ? 8 : q === "sedang" ? 11 : 15; FAR_DROP = NEAR_LOAD + 4;
      camera.far = q === "rendah" ? 32 : 60; scene.fog.near = q === "rendah" ? 9 : 14; scene.fog.far = q === "rendah" ? 26 : 34; camera.updateProjectionMatrix(); },
    // efek dorong langsung kelihatan di layar yang ngedorong (posisi aslinya nyusul dari HP dia)
    knockOther(id, dx, dd) { const v = others.get(id); if (!v) return; v.kx = dx * 9; v.kd = dd * 9; v.jumpT = .6; v.spinT = .9; v.knockUntil = performance.now() + 1300; popEmote(() => others.has(id) ? { x: v.x, d: v.d } : null, "💫"); },
    // dipanggil admin ke ruang rahasia (akses sementara)
    adminInvite() { SECRET.guest = true; SECRET.guestIn = false; SECRET.closeT = 0; if (!SECRET.open) { SECRET.open = true; SECRET.t = 1; SECRET.shelf.position.z = -(SR.door + 2.4); } },
    adminSecret(v) { SHOW_SECRET = !!v; },
    openSecret() { if (!SECRET.open) { SECRET.open = true; SECRET.t = 0; onSecret && onSecret("open"); } },
    otherPos(id) { const v = others.get(id); return v ? { x: v.x, d: v.d, y: v.y } : null; },
    faceTo(x, d) { st.wdir = Math.atan2(x - st.x, d - st.d); },
    hug() { if (st.sitting) standUp(); st.hugT = 1.8; },
    pushAnim() { st.pushT = .45; },
    push(dx, dd) { if (st.sitting) standUp(); st.target = null; st.emo = null; st.kx = dx * 9; st.kd = dd * 9; st.jumpT = .6; st.spinT = .9; popEmote(() => ({ x: st.x, d: st.d }), "💫"); },
    setHidden(v) { me3.root.visible = !v; shadow.visible = !v; },
    goTo(x, d) { if (st.sitting) standUp(); st.target = null; st.vx = st.vd = 0; let tx = x, td = d; for (let k = 0; k < 12 && blocked(tx, td); k++) { tx = x + Math.cos(k) * (.6 + k * .15); td = d + Math.sin(k) * (.6 + k * .15); } if (blocked(tx, td)) return; st.x = tx; st.d = td; st.y = groundAt(tx, td); st.cx = st.x - Math.sin(st.yaw) * 4.6; st.cd = st.d - Math.cos(st.yaw) * 4.6; st.cdist = null; stream(st.x, st.d); },
    setAdmin(id, v) { if (v === ADMS.has(id)) return; v ? ADMS.add(id) : ADMS.delete(id); const o = others.get(id); if (o) { o.adm = v; scene.remove(o.tag); o.tag.material.map.dispose(); o.tag.material.dispose(); o.tag = nameTag(o.name || "Tamu", v); scene.add(o.tag); } },
    play(kind) { if (FX_ACT[kind]) FX_ACT[kind]({ x: st.x, d: st.d, y: st.y }); },
    secretOpen() { return SECRET.open; },
    walkTo(x, d) { if (st.sitting) standUp(); st.target = { x, d }; },
    setRun(v) { st.run = !!v; },
    jump() { if (st.sitting) standUp(); if (st.jumpT <= 0) st.jumpT = .6; },
    dance() { if (st.sitting) standUp(); st.danceT = 4; },
    toggleSit() { if (st.sitting) { standUp(); return false; } return sitDown(); },
    isSitting() { return !!st.sitting; },
    zoomBy(f) { st.zoom = Math.max(.6, Math.min(1.6, st.zoom * f)); },
    say(key, text) { if (key === "me") say("me", text, () => ({ x: st.x, d: st.d, y: st.sitting ? st.sitting.y : 0 })); else say(key, text, () => { const v = others.get(key); return v ? { x: v.x, d: v.d, y: v.sit || 0 } : null; }); },
    fish() { return { got: FISH.filter(q => q.got).length, total: FISH.length }; },
    note() { popEmote(() => ({ x: st.x, d: st.d }), "🎵"); },
    walkToOther(id) { const v = others.get(id); if (!v) return; if (st.sitting) standUp(); const a = Math.atan2(st.x - v.x, st.d - v.d); st.target = { x: v.x + Math.sin(a) * .9, d: v.d + Math.cos(a) * .9 }; },
    resetFish() { fishFound = []; try { localStorage.removeItem(FISH_KEY); } catch {} FISH.forEach(f => { f.got = false; f.m.visible = true; }); },
    emoteOther(id, e) { const v = others.get(id); if (v) popEmote(() => others.has(id) ? { x: v.x, d: v.d } : null, e); },
    snapshot() { renderer.render(scene, camera); try { return renderer.domElement.toDataURL("image/jpeg", .9); } catch { return null; } },
    reset() { st.y = 0; st.x = START.x; st.d = START.d; st.dir = "back"; st.yaw = 0; st.cx = START.x; st.cd = START.d - 4.6; st.keys = {}; st.input = { x: 0, y: 0 }; },
    destroy() { running = false; cancelAnimationFrame(raf); ro.disconnect(); live.forEach(v => dropSlot(v)); [...others.keys()].forEach(removeOther); renderer.dispose(); scene.traverse(o => { o.geometry && o.geometry.dispose(); const m = o.material; if (m) { (Array.isArray(m) ? m : [m]).forEach(x => { x.map && x.map.dispose(); x.dispose(); }); } }); renderer.domElement.remove(); map.remove(); },
  };
}

export function webglOk() { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } }
