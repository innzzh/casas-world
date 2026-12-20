// Galeri Kenangan: satu aula besar (sampai 500 bingkai) + pinguin yang dijalanin pakai analog.
// Dimuat terpisah (dynamic import) biar halaman utama tetap ringan.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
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
const AW = 24, AD = 28;      // ukuran ruang penghargaan
const DEPTH = 102;
const LOUNGE = { x1: -4.8, x2: 4.8, d1: 87.6, d2: 98.4 };
// balkon lantai 2 di kiri-kanan lobi (|x| antara xi..22), tangga di sebelahnya
const BAL = { y: 3, xi: 18.4, d1: .6, d2: 11.4, sb: 11.4, s1: 4.9, s2: 7.5 }; // tangga turun dari pinggir balkon ke tengah lobi
// ruang rahasia di balik lemari buku (dinding kiri ruang Lavender)
const SR = { x1: -49.2, x2: -22, d1: 80.8, d2: 107.2, door: 94, dw: 1.1 };
// ruang admin (staff only) di balik dinding kanan Taman Mint
const ADM = { x1: 22, x2: 40, d1: 34.5, d2: 52, door: 43, dw: 1.0, ok: false, open: 0 };
function groundAt(x, d) {
  if (d < -90) return -60;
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
    if (Math.abs(d - ADM.door) > 2.4 && !(CROSS.some(([cd]) => Math.abs(d - cd) < .95) || walls.some(w => w.kind === "part" && w.x2 >= HALL_W / 2 - .1 && Math.abs(d - (w.d1 + w.d2) / 2) < .7))) slots.push({ x: HALL_W / 2 - .14, d, rot: -Math.PI / 2, zd: d });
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
  PG_GEO.sph = new THREE.SphereGeometry(1, 30, 22);
  PG_GEO.half = new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  PG_GEO.beak = new THREE.ConeGeometry(.045, .1, 12);
  PG_GEO.ring = new THREE.TorusGeometry(1, .28, 8, 20);
  PG_GEO.disc = new THREE.CircleGeometry(1, 18);
  const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .022 : .05, a = i / 10 * Math.PI * 2 + Math.PI / 2; i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  PG_GEO.star = new THREE.ExtrudeGeometry(st, { depth: .012, bevelEnabled: false });
  PG_GEO.spike = new THREE.ConeGeometry(.035, .09, 6);
  return PG_GEO;
}
// tekstur bulu halus (abu-putih, ikut warna bahan)
let FEATHER = null;
function featherTex() { if (FEATHER) return FEATHER; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 136; y += 7) for (let x = (y / 7 % 2) * 5; x < 136; x += 10) { g.strokeStyle = `rgba(0,0,0,${.05 + Math.random() * .05})`; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, 5, .15 * Math.PI, .85 * Math.PI); g.stroke(); }
  FEATHER = new THREE.CanvasTexture(c); FEATHER.wrapS = FEATHER.wrapT = THREE.RepeatWrapping; FEATHER.repeat.set(3, 3); FEATHER.colorSpace = THREE.SRGBColorSpace; return FEATHER; }
const PG_MAT = {};
function pgMat() {
  if (PG_MAT.dark) return PG_MAT;
  const S = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...o });
  Object.assign(PG_MAT, {
    dark: S("#2b2d38", { roughness: .62, map: featherTex() }), white: S("#fbf8f3", { roughness: .78, map: featherTex() }), orange: S("#f4a23a", { roughness: .45 }),
    ear: S("#f7b733", { roughness: .55 }), toe: S("#e8902a", { roughness: .5 }),
    black: S("#111118", { roughness: .15 }), shine: new THREE.MeshBasicMaterial({ color: "#ffffff" }),
    pink: new THREE.MeshBasicMaterial({ color: "#ff9fb4", transparent: true, opacity: .7 }),
    hat: S("#8eb0dc", { roughness: .9 }), scarf: S("#9fc6ee", { roughness: .9 }), metal: S("#a3a8b5", { metalness: .75, roughness: .3 }),
    glass: S("#d9ecff", { metalness: .3, roughness: .05, transparent: true, opacity: .55, envMapIntensity: 2 }),
    gold: S("#ffcf4a", { metalness: .85, roughness: .25, emissive: "#6a4300", emissiveIntensity: .35 }),
  });
  return PG_MAT;
}
// bahan boneka (kain berbulu) buat penguin hiasan, biar beda dari pemain
const PL_MAT = {}; let PL_TEX = null;
function plushMat(col) {
  if (PL_MAT[col]) return PL_MAT[col];
  if (!PL_TEX) { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 2600; i++) { const v = 200 + Math.random() * 55 | 0; g.strokeStyle = `rgba(${v},${v},${v},.55)`; g.lineWidth = 1; const x = Math.random() * 128, y = Math.random() * 128, a = Math.random() * 6.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 3, y + Math.sin(a) * 3); g.stroke(); }
    PL_TEX = new THREE.CanvasTexture(c); PL_TEX.wrapS = PL_TEX.wrapT = THREE.RepeatWrapping; PL_TEX.repeat.set(3, 3); PL_TEX.colorSpace = THREE.SRGBColorSpace; }
  return (PL_MAT[col] = new THREE.MeshStandardMaterial({ color: col, map: PL_TEX, roughness: 1, metalness: 0, envMapIntensity: .4 }));
}
const PLUSH_COLS = ["#2c2e3a", "#30323f", "#282a34", "#33343f"]; const BOW_COLS = ["#f4a7bf", "#8fc3ec", "#f2cf72", "#8fd6b6", "#b9a3ec", "#ffb38a"]; let BOW_N = 0;
let AURA_TEX = null;
// aura bertingkat: 1 emas, 2 sakura, 3 es, 4 galaksi, 5 pelangi
const AURA_LV = [null, { n: "Emas", c: "#ffc24a" }, { n: "Sakura", c: "#ff8fc0" }, { n: "Es", c: "#7fd8ff" }, { n: "Galaksi", c: "#b38cff" }, { n: "Aurora", c: null }];
let AURA_TEX_W = null;
function auraTexW() { if (AURA_TEX_W) return AURA_TEX_W; const mk = (w, draw) => { const c = document.createElement("canvas"); c.width = c.height = w; draw(c.getContext("2d"), w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  AURA_TEX_W = { ring: mk(256, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, w * .2, w / 2, w / 2, w * .5); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(.52, "rgba(255,255,255,.85)"); gr.addColorStop(.62, "rgba(255,255,255,.7)"); gr.addColorStop(.75, "rgba(255,255,255,.3)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); g.fillStyle = "#fff"; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.beginPath(); g.arc(w / 2 + Math.cos(a) * w * .36, w / 2 + Math.sin(a) * w * .36, 4, 0, 7); g.fill(); } }),
    glow: mk(128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, "rgba(255,255,255,.85)"); gr.addColorStop(.5, "rgba(255,255,255,.3)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); }),
    star: mk(64, (g, w) => { const c = w / 2; const gr = g.createRadialGradient(c, c, 0, c, c, c); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.35, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(c, 0); g.quadraticCurveTo(c, c, w, c); g.quadraticCurveTo(c, c, c, w); g.quadraticCurveTo(c, c, 0, c); g.quadraticCurveTo(c, c, c, 0); g.fill(); }) };
  return AURA_TEX_W; }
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
function makePenguin(plush) {
  const G = pgGeo(), Mt0 = pgMat();
  const Mt = plush ? { ...Mt0, dark: plushMat(plush), white: plushMat("#fff6ec"), orange: plushMat("#ffb36b"), scarf: plushMat(plush) } : Mt0;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.rotation.order = "YXZ";
  const add = (parent, geo, mat, pos, scl, rot) => { const m = new THREE.Mesh(geo, mat); if (pos) m.position.set(...pos); if (scl) m.scale.set(...scl); if (rot) m.rotation.set(...rot); m.castShadow = true; parent.add(m); return m; };
  // badan & perut
  add(body, G.sph, Mt.dark, [0, .37, 0], [.33, .36, .3]);
  add(body, G.sph, Mt.white, [0, .34, .12], [.26, .29, .2]);
  // kaki
  const footL = add(body, G.sph, Mt.orange, [-.12, .035, .1], [.1, .045, .15]);
  const footR = add(body, G.sph, Mt.orange, [.12, .035, .1], [.1, .045, .15]);
  if (!plush) [footL, footR].forEach(f => [-1, 0, 1].forEach(k => { const t = new THREE.Mesh(G.sph, Mt.toe); t.scale.set(.25, .55, .3); t.position.set(k * .55, -.1, .85); f.add(t); }));
  // sirip (pivot di bahu)
  const flip = s => { const p = new THREE.Group(); p.position.set(s * .3, .55, 0); body.add(p); add(p, G.sph, Mt.dark, [s * .03, -.17, 0], [.07, .21, .13]); p.rotation.z = s * .25; return p; };
  const flipL = flip(-1), flipR = flip(1);
  // syal (pemain) / jahitan + label kain (boneka)
  let tail;
  if (!plush) { add(body, G.ring, Mt.scarf, [0, .6, 0], [.25, .25, .23], [Math.PI / 2, 0, 0]);
    tail = add(body, G.sph, Mt.scarf, [.13, .46, .2], [.07, .14, .03], [0, 0, -.15]);
    add(body, G.star, Mt.white, [.13, .44, .232]); }
  else { tail = add(body, G.sph, Mt.dark, [0, .12, -.27], [.08, .05, .06]);
    const stM = PL_MAT._st || (PL_MAT._st = new THREE.MeshStandardMaterial({ color: "#8a6f62", roughness: 1 }));
    for (let i = 0; i < 7; i++) { const a = -.95 + i * .32; add(body, G.sph, stM, [0, .34 + Math.sin(a) * .29, .12 + Math.cos(a) * .2 + .002], [.008, .022, .006], [-a, 0, 0]); }
    const tagM = PL_MAT._tag || (PL_MAT._tag = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, side: THREE.DoubleSide }));
    const tagR = PL_MAT._tagR || (PL_MAT._tagR = new THREE.MeshStandardMaterial({ color: "#ff6f91", roughness: 1 }));
    add(body, new THREE.BoxGeometry(.012, .1, .07), tagM, [.33, .2, -.02], null, [0, 0, .25]);
    add(body, new THREE.BoxGeometry(.014, .025, .05), tagR, [.333, .22, -.02], null, [0, 0, .25]); }
  // kepala
  const head = new THREE.Group(); head.position.y = .78; body.add(head);
  add(head, G.sph, Mt.dark, [0, 0, 0], [.3, .27, .28]);
  [-1, 1].forEach(s => add(head, G.sph, Mt.white, [s * .085, -.035, .19], [.14, .16, .1]));
  add(head, G.sph, Mt.white, [0, -.1, .18], [.19, .11, .1]);
  if (!plush) [-1, 1].forEach(s => add(head, G.sph, Mt.ear, [s * .2, -.09, .1], [.05, .085, .06], [0, 0, s * .4]));
  const eyes = [];
  if (plush) { const BT = PL_MAT._bt || (PL_MAT._bt = new THREE.CylinderGeometry(1, 1, 1, 16)); const btM = PL_MAT._btM || (PL_MAT._btM = new THREE.MeshStandardMaterial({ color: "#1d1a22", roughness: .25, metalness: .1 }));
    const hlM = PL_MAT._hl || (PL_MAT._hl = new THREE.MeshStandardMaterial({ color: "#5a5560", roughness: .5 }));
    [-1, 1].forEach(s => { const e = add(head, BT, btM, [s * .09, -.03, .278], [.042, .018, .042], [Math.PI / 2 - .25, 0, 0]); eyes.push(e);
      [-1, 1].forEach(h => eyes.push(add(head, G.sph, hlM, [s * .09 + h * .012, -.028, .29], [.007, .007, .004]))); }); }
  [-1, 1].forEach(s => { if (!plush) eyes.push(add(head, G.sph, Mt.black, [s * .09, -.035, .283], [.036, .044, .03]), add(head, G.sph, Mt.shine, [s * .09 + .013, -.016, .31], [.012, .012, .008]));
    const ck = add(head, G.disc, Mt.pink, [s * .16, -.09, .272], [.04, .028, 1], [0, s * .55, 0]); ck.castShadow = false; });
  add(head, G.beak, Mt.orange, [0, -.072, .32], [1.1, 1, 1.1], [Math.PI / 2, 0, 0]);
  // kupluk + kacamata (pemain aja)
  if (!plush) { add(head, G.half, Mt.hat, [0, .085, 0], [.315, .25, .3]);
  add(head, G.ring, Mt.hat, [0, .095, 0], [.3, .3, .22], [Math.PI / 2, 0, 0]);
  add(head, G.sph, Mt.white, [0, .345, 0], [.075, .075, .075]); }
  else { // pita kain di kepala (warna beda-beda) + jumbai bulu
    const bc = BOW_COLS[(BOW_N++) % BOW_COLS.length]; const bm = plushMat(bc); const bow = new THREE.Group(); bow.position.set(.13, .2, .08); bow.rotation.z = -.5; head.add(bow);
    [-1, 1].forEach(s => add(bow, G.sph, bm, [s * .07, 0, 0], [.07, .045, .03], [0, 0, s * .35])); add(bow, G.sph, bm, [0, 0, .005], [.028, .028, .028]);
    add(head, G.sph, Mt.dark, [0, .265, -.03], [.045, .06, .045]); }
  if (!plush) [-1, 1].forEach(s => { add(head, G.ring, Mt.metal, [s * .085, .2, .235], [.065, .065, .065], [-.55, 0, 0]); add(head, G.disc, Mt.glass, [s * .085, .2, .238], [.055, .055, 1], [-.55, 0, 0]); });
  // mahkota (hadiah ruang rahasia)
  const crown = new THREE.Group(); crown.position.y = .4; head.add(crown); crown.visible = false;
  add(crown, new THREE.CylinderGeometry(.1, .1, .05, 16, 1, true), Mt.gold);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(crown, G.spike, Mt.gold, [Math.cos(a) * .1, .06, Math.sin(a) * .1]); }
  // aura emas (hadiah jackpot): cahaya lembut, lingkaran di kaki, kilau yang naik pelan
  const aura = new THREE.Group(); aura.visible = false; root.add(aura);
  { const T2 = auraTexW(); const ring = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: T2.ring, transparent: true, depthWrite: false, opacity: .9 })); ring.rotation.x = -Math.PI / 2; ring.position.y = .02; aura.add(ring); aura.userData.ring = ring;
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T2.glow, transparent: true, depthWrite: false, opacity: .22 })); glow.scale.set(1.4, 1.7, 1); glow.position.y = .6; aura.add(glow); aura.userData.glow = glow;
    aura.userData.sp = []; for (let i = 0; i < 14; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T2.star, transparent: true, depthWrite: false })); sp.userData.a = i * 2.4; sp.userData.r = .32 + (i % 4) * .07; sp.userData.o = i / 14; aura.add(sp); aura.userData.sp.push(sp); } }
  // air mata (buat yang sedih)
  const cry = () => [-1, 1].forEach(s => { add(head, G.sph, Mt.glass, [s * .1, -.1, .29], [.016, .03, .014]); add(head, G.sph, Mt.glass, [s * .105, -.16, .28], [.013, .022, .012]); });
  // mata merem (buat yang tidur)
  let closed = null; const setEyes = on => { if (!closed && on) { closed = [-1, 1].map(s => add(head, new THREE.TorusGeometry(.032, .009, 6, 12, Math.PI), Mt.black, [s * .09, -.03, .292], null, [0, 0, Math.PI])); }
    if (closed) closed.forEach(c => c.visible = on); eyes.forEach(e => e.visible = !on); };
  const sleep = () => { eyes.forEach(e => e.visible = false); [-1, 1].forEach(s => add(head, new THREE.TorusGeometry(.032, .009, 6, 12, Math.PI), Mt.black, [s * .09, -.03, .292], null, [0, 0, Math.PI])); };
  const setAuraLv = lv => { lv = Math.max(0, Math.min(5, lv | 0)); aura.userData.lv = lv; aura.visible = lv > 0; if (!lv) return; const c = AURA_LV[lv].c || "#ff7ad9"; const u = aura.userData; [u.ring.material, u.glow.material, ...u.sp.map(q => q.material)].forEach(m => m.color.set(c)); };
  setAuraLv(0);
  return { root, body, head, flipL, flipR, footL, footR, tail, crown, aura, setAuraLv, sleep, cry, setEyes, face: 0, ph: 0 };
}
// gerakan pinguin: jalan goyang, sirip ngepak, lompat, joget, duduk
function animPenguin(p, o, dt, t) {
  // o: { x, y, d, dir (arah dunia), moving, speed, run, jump (0..1 progress or -1), dance, sit }
  let want = Math.PI - (o.dir || 0);
  if (o.dance) want += t * 6;
  if (o.sit) want = o.sitDir != null ? o.sitDir : 0; if (o.sleep && o.sitDir != null) want = o.sitDir;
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
  if ((o.sit || o.sleep) && !(o.emo && !o.moving)) { fl = fr = o.sleep ? .05 : .12; fx2 = o.sit ? -.35 : 0; wad = 0; }
  p.flipL.rotation.x += (fx2 - p.flipL.rotation.x) * k; p.flipR.rotation.x += (fx2 - p.flipR.rotation.x) * k;
  p.body.rotation.z += (wad - p.body.rotation.z) * k;
  p.flipL.rotation.z += (-fl - p.flipL.rotation.z) * k; p.flipR.rotation.z += (fr - p.flipR.rotation.z) * k;
  p.footL.position.z = .1 + footA * .07; p.footR.position.z = .1 - footA * .07;
  p.footL.position.y = .035 + Math.max(0, footA) * .03; p.footR.position.y = .035 + Math.max(0, -footA) * .03;
  if (o.sit) { p.footL.position.set(-.13, .1, .3); p.footR.position.set(.13, .1, .3); }
  { const fa = o.sit ? -.7 : 0; p.footL.rotation.x += (fa - p.footL.rotation.x) * k; p.footR.rotation.x += (fa - p.footR.rotation.x) * k; p.body.rotation.x += ((o.sit ? -.14 : 0) - p.body.rotation.x) * k; }
  p.head.rotation.z += ((hz != null ? hz : headT) - p.head.rotation.z) * k; p.head.rotation.x += (hx - p.head.rotation.x) * k;
  p.tail.rotation.z = -.15 + (o.moving ? Math.sin(p.ph * 2) * .25 : 0);
  let y = (o.y || 0) + lift;
  if (o.jump >= 0) y += Math.sin(Math.PI * o.jump) * .6;
  const sq = o.jump >= 0 ? 1 : 1 + Math.sin(t * 2.2) * .012;
  const sy = o.sit ? .9 : o.sleep ? 1 + Math.sin(t * 1.6) * .03 : 1; p.body.scale.set(1 / Math.sqrt(sq) * (o.sit ? 1.05 : 1), sq * sy, 1 / Math.sqrt(sq) * (o.sit ? 1.05 : 1));
  p.slk = (p.slk || 0) + ((o.sleep ? 1 : 0) - (p.slk || 0)) * Math.min(1, dt * 5); p.root.rotation.x = -Math.PI / 2 * p.slk; y += .31 * p.slk; if (p.setEyes) { const cl = p.slk > .5; if (cl !== p.eyesClosed) { p.eyesClosed = cl; p.setEyes(cl); } }
  p.root.position.set(o.x, y, -o.d); if (spin) p.root.rotation.y = p.face + spin;
  if (p.aura.visible && p.aura.userData.lv === 5) { const u = p.aura.userData, w = s => .55 + .22 * Math.sin(t * .7 + s); u.ring.material.color.setHSL(w(0), .85, .6); u.glow.material.color.setHSL(w(1.7), .8, .62); u.sp.forEach((q, i) => q.material.color.setHSL(w(i * .6), .9, .68)); }
  if (p.aura.visible) { const u = p.aura.userData; u.ring.rotation.z = t * .6; const pl = 1 + Math.sin(t * 2.4) * .08; u.ring.scale.set(pl, pl, 1); u.glow.material.opacity = .18 + Math.sin(t * 2.4) * .05;
    u.sp.forEach(sp => { const k = (t * .35 + sp.userData.o) % 1, a = sp.userData.a + t * .8; sp.position.set(Math.cos(a) * sp.userData.r, .05 + k * 1.45, Math.sin(a) * sp.userData.r); const z = .09 * Math.sin(Math.PI * k) + .02; sp.scale.set(z, z, 1); sp.material.opacity = Math.sin(Math.PI * k); }); }
}

export async function mountGallery(container, opts) {
  const { base = "./", onNear, onReady, onZone, onAward, onMap, onSeat, onNearOther, onSpot, onFish, onNote, onAct, onSecret, onObby, onAdmGuest, onCine, awards = [], awardsTitle = "", awardsClosing = "" } = opts;
  const L = buildLayout(); const DEPTH = L.depth, SLOTS = L.slots;
  const PIT = { x: 0, d: -999, n: 0 }; // kolam bola, diisi pas dibangun
  const AURA = (() => { let old = 0, mx = 0, pk = null; try { old = localStorage.getItem("casa-galeri-aura") === "1" ? 1 : 0; mx = +localStorage.getItem("casa-aura-max") || 0; const v = localStorage.getItem("casa-aura-pakai"); pk = v == null ? null : +v; } catch {} mx = Math.max(mx, old); return { max: Math.min(5, mx), pakai: Math.min(pk == null ? old : pk, Math.max(mx, old)) }; })();
  const auraSave = () => { try { localStorage.setItem("casa-aura-max", String(AURA.max)); localStorage.setItem("casa-aura-pakai", String(AURA.pakai)); localStorage.setItem("casa-galeri-aura", AURA.pakai ? "1" : "0"); } catch {} };
  const OB = { run: false, t0: 0, cp: null, cpN: 0, falls: 0, plats: [], sweeps: [], portal: { x: -41.2, d: 90.4 }, board: null };

  const mobile = window.matchMedia("(max-width: 700px)").matches || window.innerWidth < 700;
  const renderer = new THREE.WebGLRenderer({ antialias: !mobile, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(mobile ? 1.25 : 1.6, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#2a2a45");
  scene.fog = new THREE.Fog("#2a2a45", 14, 34);
  // pantulan cahaya ruangan (bikin emas, kayu mengkilap & piano kelihatan nyata), dihitung sekali aja
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); scene.environmentIntensity = .45; }
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 37);
  const HEMI = new THREE.HemisphereLight("#fff7ee", "#5a5070", 1.15); scene.add(HEMI);
  const sun = new THREE.DirectionalLight("#fff1df", 1.2); sun.position.set(-6, 14, 8); scene.add(sun);
  { renderer.shadowMap.type = THREE.PCFShadowMap; sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 50; sun.shadow.bias = -.0008; scene.add(sun.target); }

  const zoneOf = L.zoneOf;
  const M = new THREE.Matrix4(), C = new THREE.Color();
  const Q = new THREE.Quaternion(), S1 = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const DECOR_BLOCKS = [];
  const PLATS = []; const OBBY = { run: false, t0: 0, max: -1 }; // tantangan parkour di ruang rahasia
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

  // tekstur dinding: panel bawah, lis, damask halus. Putih/abu supaya ikut warna tiap ruangan
  const BAND_T = (() => { const c = document.createElement("canvas"); c.width = 256; c.height = 512; const g = c.getContext("2d"); const W2 = 256, H2 = 512;
    const wy = H2 * (1 - .34); // batas panel bawah
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, W2, wy);
    // damask
    const motif = (cx, cy, s2) => { g.save(); g.translate(cx, cy); g.fillStyle = "rgba(0,0,0,.07)"; g.strokeStyle = "rgba(0,0,0,.08)"; g.lineWidth = 2.2;
      g.beginPath(); g.ellipse(0, 0, 10 * s2, 16 * s2, 0, 0, 7); g.fill();
      [-1, 1].forEach(sx => { g.beginPath(); g.moveTo(0, -22 * s2); g.bezierCurveTo(sx * 30 * s2, -30 * s2, sx * 34 * s2, 6 * s2, sx * 10 * s2, 20 * s2); g.stroke(); g.beginPath(); g.ellipse(sx * 22 * s2, -6 * s2, 5 * s2, 9 * s2, sx * .5, 0, 7); g.fill(); });
      g.beginPath(); g.moveTo(0, -34 * s2); g.lineTo(5 * s2, -26 * s2); g.lineTo(0, -20 * s2); g.lineTo(-5 * s2, -26 * s2); g.fill(); g.restore(); };
    for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) motif(64 + k * 128 + (r % 2) * 64 - (r % 2 && k ? 256 : 0), 52 + r * 78, 1);
    for (let r = 0; r < 4; r++) if (r % 2) motif(-64 + 256, 52 + r * 78, 1);
    // lis (chair rail)
    g.fillStyle = "#ffffff"; g.fillRect(0, wy - 10, W2, 12); g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(0, wy + 2, W2, 4); g.fillStyle = "rgba(255,255,255,.9)"; g.fillRect(0, wy - 10, W2, 3);
    // panel bawah
    g.fillStyle = "#d4d4d4"; g.fillRect(0, wy + 6, W2, H2 - wy - 6);
    const px = 22, py = wy + 26, pw = W2 - 44, ph = H2 - wy - 52; g.fillStyle = "#dedede"; g.fillRect(px, py, pw, ph);
    g.fillStyle = "rgba(255,255,255,.75)"; g.fillRect(px, py, pw, 4); g.fillRect(px, py, 4, ph); g.fillStyle = "rgba(0,0,0,.16)"; g.fillRect(px, py + ph - 4, pw, 4); g.fillRect(px + pw - 4, py, 4, ph);
    g.fillStyle = "rgba(0,0,0,.05)"; g.fillRect(px + 14, py + 14, pw - 28, ph - 28);
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  // buat dinding sekat (instanced): pola diambil dari posisi dunia, jadi nggak melar
  const worldBand = mat => { mat.onBeforeCompile = sh => { sh.uniforms.bandMap = { value: BAND_T };
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP; varying vec3 vWN;").replace("#include <begin_vertex>", `#include <begin_vertex>
        { mat4 mm = modelMatrix;
        #ifdef USE_INSTANCING
          mm = modelMatrix * instanceMatrix;
        #endif
          vWP = (mm * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(mm) * objectNormal); }`);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform sampler2D bandMap;").replace("#include <map_fragment>", `#include <map_fragment>
        { float bu = abs(vWN.x) > .5 ? -vWP.z : vWP.x; float bv = clamp((vWP.y - .4) / 2.3, 0.001, .999); if (abs(vWN.y) < .5) diffuseColor.rgb *= texture2D(bandMap, vec2(bu / 1.6, bv)).rgb; }`); }; return mat; };
  // ---------- dinding luar ----------
  const wallMat = new THREE.MeshStandardMaterial({ color: "#f3ede3", roughness: .95 });
  const WH = 5.6; // tinggi ruang penghargaan
  const mkWall = (w, x, d, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, HH), wallMat); m.position.set(x, HH / 2, -d); m.rotation.y = ry; scene.add(m); return m; };
  [[0, SR.door - SR.dw], [SR.door + SR.dw, DEPTH]].forEach(([a, b]) => mkWall(b - a, -HALL_W / 2, (a + b) / 2, Math.PI / 2)); [[0, ADM.door - ADM.dw], [ADM.door + ADM.dw, DEPTH]].forEach(([a, b]) => mkWall(b - a, HALL_W / 2, (a + b) / 2, -Math.PI / 2));
  { const lt = new THREE.Mesh(new THREE.PlaneGeometry(ADM.dw * 2, HH - 2.6), wallMat); lt.position.set(HALL_W / 2, 2.6 + (HH - 2.6) / 2, -ADM.door); lt.rotation.y = -Math.PI / 2; scene.add(lt); }
  { const lt = new THREE.Mesh(new THREE.PlaneGeometry(SR.dw * 2, HH - 2.6), wallMat); lt.position.set(-HALL_W / 2, 2.6 + (HH - 2.6) / 2, -SR.door); lt.rotation.y = Math.PI / 2; scene.add(lt); }
  const sideW = HALL_W / 2 - DOOR; mkWall(sideW, -(DOOR + sideW / 2), DEPTH, 0); mkWall(sideW, DOOR + sideW / 2, DEPTH, 0);
  { const lint = new THREE.Mesh(new THREE.PlaneGeometry(DOOR * 2, HH - 3.2), wallMat); lint.position.set(0, 3.2 + (HH - 3.2) / 2, -DEPTH); scene.add(lint); }
  // dinding depan (di belakang pintu masuk)
  { const fw = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, HH), wallMat); fw.position.set(0, HH / 2, -(-3)); fw.rotation.y = Math.PI; scene.add(fw); }
  // pita warna ruangan di dinding samping + list
  const trimMat = new THREE.MeshStandardMaterial({ color: "#d8b46a", metalness: .6, roughness: .35 }), baseMat = new THREE.MeshStandardMaterial({ color: "#3a2f45", roughness: .6 });
  ZONES.forEach(z => { const len = z.d2 - z.d1; const mat = worldBand(new THREE.MeshStandardMaterial({ color: z.panel, roughness: .9 }));
    [-1, 1].forEach(s => { const segs = s < 0 && SR.door > z.d1 && SR.door < z.d2 ? [[z.d1, SR.door - SR.dw], [SR.door + SR.dw, z.d2]] : s > 0 && ADM.door > z.d1 && ADM.door < z.d2 ? [[z.d1, ADM.door - ADM.dw - .2], [ADM.door + ADM.dw + .2, z.d2]] : [[z.d1, z.d2]];
      segs.forEach(([a, b]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b - a, 2.3), mat); m.position.set(s * (HALL_W / 2 - .02), 1.55, -(a + b) / 2); m.rotation.y = -s * Math.PI / 2; scene.add(m); }); }); });
  { const bm = worldBand(new THREE.MeshStandardMaterial({ color: ZONES[ZONES.length - 1].panel })); [-1, 1].forEach(sg => { const b = new THREE.Mesh(new THREE.PlaneGeometry(sideW, 2.3), bm); b.position.set(sg * (DOOR + sideW / 2), 1.55, -(DEPTH - .02)); scene.add(b); }); }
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
  // lampu gantung di tiap ruangan (cuma beberapa mesh + titik cahaya, ringan)
  { const spots = []; ZONES.forEach((z, zi) => { if (zi === 0 || z.floor === "night" || z.floor === "grass") return; const len = z.d2 - z.d1; [.33, .67].forEach(f => [-6.5, 6.5].forEach(x => spots.push([x, z.d1 + len * f, z]))); });
    const n = spots.length, drop = 1.5, ly = HH - drop;
    const cord = new THREE.InstancedMesh(new THREE.CylinderGeometry(.012, .012, drop, 5), new THREE.MeshBasicMaterial({ color: "#3a3230" }), n);
    const shade = new THREE.InstancedMesh(new THREE.CylinderGeometry(.16, .42, .38, 24, 1, true), new THREE.MeshStandardMaterial({ roughness: .5, metalness: .3, side: THREE.DoubleSide }), n);
    const rim = new THREE.InstancedMesh(new THREE.TorusGeometry(.42, .018, 6, 28), new THREE.MeshStandardMaterial({ color: "#e2bf6e", metalness: .85, roughness: .3 }), n);
    const bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(.09, 12, 8), new THREE.MeshBasicMaterial({ color: "#fff4d6" }), n);
    const gp = new Float32Array(n * 3);
    spots.forEach(([x, d, z], i) => { M.makeTranslation(x, HH - drop / 2, -d); cord.setMatrixAt(i, M); M.makeTranslation(x, ly - .19, -d); shade.setMatrixAt(i, M); shade.setColorAt(i, C.set(z.panel));
      M.makeRotationX(Math.PI / 2); M.setPosition(x, ly - .38, -d); rim.setMatrixAt(i, M); M.makeTranslation(x, ly - .34, -d); bulb.setMatrixAt(i, M); gp[i * 3] = x; gp[i * 3 + 1] = ly - .4; gp[i * 3 + 2] = -d; });
    scene.add(cord, shade, rim, bulb);
    const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.BufferAttribute(gp, 3));
    const glowP = new THREE.Points(gg, new THREE.PointsMaterial({ map: glowTexture("rgba(255,226,170,1)"), size: 2.2, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(glowP);
    // genangan cahaya hangat di lantai bawah lampu
    const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: glowTexture("rgba(255,214,150,1)"), transparent: true, opacity: .16, depthWrite: false, blending: THREE.AdditiveBlending }), n);
    spots.forEach(([x, d], i) => { M.makeRotationX(-Math.PI / 2); M.setPosition(x, .02, -d); pool.setMatrixAt(i, M); }); scene.add(pool); }

  // ---------- sekat & dinding antar ruang ----------
  const W = L.walls; const unit = new THREE.BoxGeometry(1, 1, 1);
  const wallMesh = new THREE.InstancedMesh(unit, worldBand(new THREE.MeshStandardMaterial({ roughness: .85 })), W.length);
  const capMesh = new THREE.InstancedMesh(unit, worldBand(new THREE.MeshStandardMaterial({ roughness: .5, metalness: .2 })), W.length * 2);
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
  benchSpots.forEach(([x, d], i) => { DECOR_BLOCKS.push([x - .95, x + .95, d - .25, d + .25, .56]); PLATS.push({ i: -2, x, d, x0: x, d0: d, top: .56, th: .56, w: 1.9, dd: .5, g: null, mat: null, solid: true, stand: 0, back: 0, vx: 0, vd: 0 }); });

  // ---------- pusat perhatian tiap ruangan ----------
  const SCOPE = { x: 16.2, d: 17.6 }, SWING = { x: 13.8, d: 30.2, th: 0 }, ICE = { x: 8.5, d: 52.6, r: 2.1 }, FLOWER = { x: 8.2, d: 92.8 };
  { const brass = new THREE.MeshStandardMaterial({ color: "#c9a05a", metalness: .85, roughness: .28 }), woodD = new THREE.MeshStandardMaterial({ color: "#6b4630", roughness: .6 });
    // Biru Malam: teleskop kuningan di atas tripod kayu
    { const g = new THREE.Group(); g.position.set(SCOPE.x, 0, -SCOPE.d); g.rotation.y = -.6; scene.add(g);
      for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; const leg = new THREE.Mesh(new THREE.CylinderGeometry(.03, .035, 1.35, 8), woodD); leg.position.set(Math.cos(a) * .3, .64, Math.sin(a) * .3); leg.rotation.set(Math.sin(a) * .25, 0, -Math.cos(a) * .25); g.add(leg); }
      const hub = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), brass); hub.position.y = 1.3; g.add(hub);
      const tube = new THREE.Group(); tube.position.y = 1.36; tube.rotation.x = -.7; g.add(tube);
      const t1 = new THREE.Mesh(new THREE.CylinderGeometry(.09, .11, .95, 20), brass); t1.rotation.x = Math.PI / 2; tube.add(t1);
      const t2 = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .14, 20), brass); t2.rotation.x = Math.PI / 2; t2.position.z = -.5; tube.add(t2);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(.11, 20), new THREE.MeshStandardMaterial({ color: "#9fd0ff", metalness: .3, roughness: .05, envMapIntensity: 2.5 })); lens.position.z = -.575; lens.rotation.y = Math.PI; tube.add(lens);
      const eye = new THREE.Mesh(new THREE.CylinderGeometry(.035, .04, .18, 12), brass); eye.rotation.x = Math.PI / 2; eye.position.z = .55; tube.add(eye);
      [-.25, .2].forEach(z => { const r = new THREE.Mesh(new THREE.TorusGeometry(.105, .012, 6, 20), brass); r.position.z = z; tube.add(r); });
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(170,200,255,1)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .35 })); sp.scale.set(1.6, 1.6, 1); sp.position.set(0, 1.9, -.4); g.add(sp);
      ANIM.push(t => { if (Math.abs(st.d - SCOPE.d) > 14) return; tube.rotation.y = Math.sin(t * .25) * .3; sp.material.opacity = .25 + Math.sin(t * 1.7) * .1; });
      DECOR_BLOCKS.push([SCOPE.x - .45, SCOPE.x + .45, SCOPE.d - .45, SCOPE.d + .45]); }
    // Senja: ayunan kayu
    { const g = new THREE.Group(); g.position.set(SWING.x, 0, -SWING.d); g.rotation.y = Math.PI / 2; scene.add(g);
      [-1, 1].forEach(sg => [-1, 1].forEach(sz => { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.055, .065, 3.0, 10), woodD); leg.position.set(sg * 1.05, 1.42, sz * .55); leg.rotation.x = -sz * .2; g.add(leg); }));
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 2.4, 12), woodD); bar.rotation.z = Math.PI / 2; bar.position.y = 2.85; g.add(bar);
      const arm = new THREE.Group(); arm.position.y = 2.82; g.add(arm); SWING.arm = arm;
      [-.32, .32].forEach(x => { const rp = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 2.25, 6), new THREE.MeshStandardMaterial({ color: "#e8d7b5", roughness: .9 })); rp.position.set(x, -1.12, 0); arm.add(rp); });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(.8, .06, .34), new THREE.MeshStandardMaterial({ color: "#c99a66", roughness: .5 })); seat.position.y = -2.25; arm.add(seat);
      const cush = new THREE.Mesh(new THREE.BoxGeometry(.72, .05, .3), new THREE.MeshStandardMaterial({ color: "#f2b8a2", roughness: .9 })); cush.position.y = -2.2; arm.add(cush);
      // bunga merambat di palang
      const fm = new THREE.InstancedMesh(new THREE.SphereGeometry(.06, 8, 6), new THREE.MeshStandardMaterial({ roughness: .8 }), 26); for (let k = 0; k < 26; k++) { M.makeTranslation(-1.15 + k * .09, 2.85 + Math.sin(k * 1.7) * .08, Math.cos(k * 2.1) * .08); fm.setMatrixAt(k, M); fm.setColorAt(k, C.set(["#ffb38a", "#f4a7bf", "#fff1c9", "#8fd6b6"][k % 4])); } g.add(fm);
      ANIM.push((t, dt) => { if (Math.abs(st.d - SWING.d) > 14) return; if (!st.swing) SWING.th *= Math.exp(-dt * 1.2); arm.rotation.x = SWING.th; });
      [-1, 1].forEach(sg => DECOR_BLOCKS.push([SWING.x - .7, SWING.x + .7, SWING.d + sg * 1.05 - .12, SWING.d + sg * 1.05 + .12])); }
    // Salju: kolam es buat meluncur
    { const ice = new THREE.Mesh(new THREE.CircleGeometry(ICE.r, 48), new THREE.MeshStandardMaterial({ color: "#d4ecfb", roughness: .04, metalness: .1, envMapIntensity: 2.5, transparent: true, opacity: .92 })); ice.rotation.x = -Math.PI / 2; ice.position.set(ICE.x, .025, -ICE.d); scene.add(ice);
      const scr = new THREE.Mesh(new THREE.RingGeometry(.3, ICE.r - .2, 40, 1), new THREE.MeshBasicMaterial({ map: cvTex(256, 256, (g, w) => { g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 1.5; for (let k = 0; k < 40; k++) { g.beginPath(); g.arc(w / 2 + (Math.random() - .5) * 40, w / 2 + (Math.random() - .5) * 40, 30 + Math.random() * 90, Math.random() * 6, Math.random() * 6 + 1.2); g.stroke(); } }), transparent: true, depthWrite: false }));
      scr.rotation.x = -Math.PI / 2; scr.position.set(ICE.x, .03, -ICE.d); scene.add(scr);
      const rim = new THREE.InstancedMesh(new THREE.SphereGeometry(.22, 10, 8), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .95 }), 34); for (let k = 0; k < 34; k++) { const a = k / 34 * Math.PI * 2; M.makeScale(1.2, .55, 1.2); M.setPosition(ICE.x + Math.cos(a) * (ICE.r + .12), .05, -(ICE.d + Math.sin(a) * (ICE.r + .12))); rim.setMatrixAt(k, M); } scene.add(rim);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .34), new THREE.MeshBasicMaterial({ map: cvTex(320, 100, (g, w, h) => { g.fillStyle = "#6b4630"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff8ea"; g.font = "700 44px \"Chalkboard SE\", \"Comic Sans MS\", cursive"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("licin! ⛸️", w / 2, h / 2 + 3); }) }));
      sign.position.set(ICE.x - ICE.r - .4, .95, -(ICE.d - .3)); sign.rotation.y = .5; scene.add(sign); const sp2 = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .9, 6), woodD); sp2.position.set(ICE.x - ICE.r - .4, .45, -(ICE.d - .3)); scene.add(sp2); }
    // Lavender: kebun bunga yang bisa dipetik
    { const bedM = new THREE.MeshStandardMaterial({ color: "#8a6a52", roughness: .8 }), soil = new THREE.MeshStandardMaterial({ color: "#4b3628", roughness: 1 });
      const bx = new THREE.Mesh(new THREE.BoxGeometry(2.6, .35, 3.4), bedM); bx.position.set(FLOWER.x, .175, -FLOWER.d); scene.add(bx);
      const so = new THREE.Mesh(new THREE.BoxGeometry(2.4, .04, 3.2), soil); so.position.set(FLOWER.x, .36, -FLOWER.d); scene.add(so);
      const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(.012, .012, .5, 4), new THREE.MeshStandardMaterial({ color: "#5d8f4c" }), 90), heads = new THREE.InstancedMesh(new THREE.SphereGeometry(.06, 8, 6), new THREE.MeshStandardMaterial({ roughness: .7 }), 90), lav = new THREE.InstancedMesh(new THREE.CylinderGeometry(.025, .04, .22, 6), new THREE.MeshStandardMaterial({ color: "#9b7fd4", roughness: .8 }), 60);
      for (let k = 0; k < 90; k++) { const x = FLOWER.x - 1.1 + (k % 9) * .275 + (Math.random() - .5) * .1, d = FLOWER.d - 1.5 + Math.floor(k / 9) * .33 + (Math.random() - .5) * .1, h = .35 + Math.random() * .2; M.makeTranslation(x, .38 + h / 2, -d); stems.setMatrixAt(k, M); M.makeScale(1, .75, 1); M.setPosition(x, .38 + h, -d); heads.setMatrixAt(k, M); heads.setColorAt(k, C.set(["#f4a7bf", "#ffd27a", "#ffffff", "#ff8fa3", "#b9a3ec"][k % 5])); }
      for (let k = 0; k < 60; k++) { const x = FLOWER.x + (Math.random() - .5) * 2.3, d = FLOWER.d + (Math.random() - .5) * 3.1; M.makeTranslation(x, .5 + Math.random() * .25, -d); lav.setMatrixAt(k, M); }
      scene.add(stems, heads, lav);
      const bf = []; for (let k = 0; k < 3; k++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: cvTex(64, 64, (g) => { g.font = "48px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("🦋", 32, 36); }), transparent: true, depthWrite: false })); m.scale.set(.3, .3, 1); scene.add(m); bf.push(m); }
      ANIM.push(t => { if (Math.abs(st.d - FLOWER.d) > 14) return; bf.forEach((m, k) => m.position.set(FLOWER.x + Math.sin(t * .7 + k * 2) * 1.3, 1.0 + Math.sin(t * 2.3 + k) * .25, -(FLOWER.d + Math.cos(t * .5 + k * 2) * 1.6))); });
      DECOR_BLOCKS.push([FLOWER.x - 1.3, FLOWER.x + 1.3, FLOWER.d - 1.7, FLOWER.d + 1.7, .38]); PLATS.push({ i: -2, x: FLOWER.x, d: FLOWER.d, x0: FLOWER.x, d0: FLOWER.d, top: .38, th: .38, w: 2.6, dd: 3.4, g: null, mat: null, solid: true, stand: 0, back: 0, vx: 0, vd: 0 }); }
  }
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
    // bohlam ala bioskop di pinggir papan, nyala bergantian
    { const BN = 34; const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.055, 10, 8), new THREE.MeshBasicMaterial({ color: "#fff" }), BN); let bi = 0; const sz = -(12 - CW_T / 2 - .08);
      for (let k = 0; k < 12; k++) [4.7 + .66, 4.7 - .66].forEach(y => { M.makeTranslation(-2.75 + k * 5.5 / 11, y, sz); bulbs.setMatrixAt(bi++, M); });
      for (let k = 1; k < 6; k++) [-2.85, 2.85].forEach(x => { M.makeTranslation(x, 4.7 - .66 + k * 1.32 / 6, sz); bulbs.setMatrixAt(bi++, M); });
      bulbs.count = bi; scene.add(bulbs); const on = new THREE.Color("#fff1b8"), off = new THREE.Color("#8a6a3a");
      ANIM.push(t => { if (st.d > 20) return; const k = Math.floor(t * 4); for (let i = 0; i < bi; i++) bulbs.setColorAt(i, (i + k) % 3 ? on : off); bulbs.instanceColor.needsUpdate = true; }); }
    // lampu kristal besar di atas air mancur
    { const CH = new THREE.Group(); CH.position.set(F.x, HH, -F.d); scene.add(CH);
      const goldC = new THREE.MeshStandardMaterial({ color: "#e2bf6e", metalness: .9, roughness: .25 });
      const crys = new THREE.MeshStandardMaterial({ color: "#ffffff", metalness: .2, roughness: .02, transparent: true, opacity: .85, envMapIntensity: 3 });
      const flame = new THREE.MeshBasicMaterial({ color: "#fff0c2" });
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.1, 8), goldC); rod.position.y = -.55; CH.add(rod);
      const hub = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 12), goldC); hub.position.y = -1.25; CH.add(hub);
      [[1.25, -1.45, 12], [.75, -1.15, 8]].forEach(([r, y, n]) => { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, .035, 8, 48), goldC); ring.rotation.x = Math.PI / 2; ring.position.y = y; CH.add(ring);
        for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; const cx = Math.cos(a) * r, cz = Math.sin(a) * r;
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(.06, .04, .06, 10), goldC); cup.position.set(cx, y + .05, cz); CH.add(cup);
          const cnd = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .16, 8), new THREE.MeshStandardMaterial({ color: "#fbf6ea", roughness: .6 })); cnd.position.set(cx, y + .16, cz); CH.add(cnd);
          const fl = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 6), flame); fl.scale.y = 1.6; fl.position.set(cx, y + .28, cz); CH.add(fl);
          for (let q = 0; q < 2; q++) { const dr = new THREE.Mesh(new THREE.OctahedronGeometry(.045, 0), crys); dr.scale.y = 1.8; dr.position.set(cx * (1 - q * .06), y - .12 - q * .14, cz * (1 - q * .06)); CH.add(dr); } } });
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; const dr = new THREE.Mesh(new THREE.OctahedronGeometry(.07, 0), crys); dr.scale.y = 2; dr.position.set(Math.cos(a) * .35, -1.55 - (k % 2) * .18, Math.sin(a) * .35); CH.add(dr); }
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(255,226,160,1)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .55 })); glow.scale.set(4, 4, 1); glow.position.y = -1.3; CH.add(glow);
      ANIM.push(t => { if (st.d > 20) return; CH.rotation.y = Math.sin(t * .3) * .05; glow.material.opacity = .5 + Math.sin(t * 3) * .04; }); }
    // tiang + tali beludru di jalur masuk (ala museum)
    { const goldP = new THREE.MeshStandardMaterial({ color: "#e2bf6e", metalness: .85, roughness: .25 }), vel = new THREE.MeshStandardMaterial({ color: "#8e2f45", roughness: .7 });
      [-1, 1].forEach(sg => { const pts = [[sg * 1.7, .9], [sg * 1.7, 2.4]];
        pts.forEach(([x, d]) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, .05, 16), goldP); b.position.set(x, .025, -d); scene.add(b); const p = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .95, 10), goldP); p.position.set(x, .5, -d); scene.add(p); const k = new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 8), goldP); k.position.set(x, 1.0, -d); scene.add(k); DECOR_BLOCKS.push([x - .15, x + .15, d - .15, d + .15]); });
        const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(sg * 1.7, .92, -.9), new THREE.Vector3(sg * 1.7, .62, -1.65), new THREE.Vector3(sg * 1.7, .92, -2.4)); const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, .028, 8), vel); scene.add(rope); DECOR_BLOCKS.push([sg * 1.7 - .08, sg * 1.7 + .08, .9, 2.4]); }); }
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
    const SH = 6.2, cx = (SR.x1 + SR.x2) / 2, cd = (SR.d1 + SR.d2) / 2, sw = SR.x2 - SR.x1, sl = SR.d2 - SR.d1;
    const fT = parquetTexture(); fT.repeat.set(4, 4);
    const fl = add(new THREE.Mesh(new THREE.PlaneGeometry(sw, sl), new THREE.MeshStandardMaterial({ map: fT, roughness: .5, color: "#e8c9a6" }))); fl.rotation.x = -Math.PI / 2; fl.position.set(cx, 0, -cd);
    // wallpaper langit: awan, bintang, hati, pinguin kecil
    // wallpaper kalem: biru pudar + garis halus, nggak rame
    const wpT = cvTex(512, 512, (g, W) => { g.fillStyle = "#d6e6f2"; g.fillRect(0, 0, W, W);
      for (let x = 0; x < W; x += 64) { g.fillStyle = "rgba(255,255,255,.28)"; g.fillRect(x, 0, 22, W); g.fillStyle = "rgba(255,255,255,.14)"; g.fillRect(x + 30, 0, 3, W); }
      g.globalAlpha = .05; for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? "#fff" : "#7a93a8"; g.fillRect(Math.random() * W, Math.random() * W, 2, 2); } g.globalAlpha = 1; });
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
    { const wzT = cvTex(256, 220, (g, w, h) => { g.fillStyle = "#f4efe7"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, 16); g.fillStyle = "rgba(120,100,80,.25)"; g.fillRect(0, 16, w, 3); g.fillRect(0, h - 22, w, 22);
        const px = 26, py = 44, pw = w - 52, ph = h - 88; g.fillStyle = "rgba(255,255,255,.7)"; g.fillRect(px, py, pw, 3); g.fillRect(px, py, 3, ph); g.fillStyle = "rgba(120,100,80,.22)"; g.fillRect(px, py + ph - 3, pw, 3); g.fillRect(px + pw - 3, py, 3, ph); }, [1, 1]);
      const wz = new THREE.MeshStandardMaterial({ map: wzT, roughness: .6 });
      const wsc = (w, x, d, ry) => { const geo = new THREE.PlaneGeometry(w, 1.1); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * w / 1.3); const m = add(new THREE.Mesh(geo, wz)); m.position.set(x, .55, -d); m.rotation.y = ry; };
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
    // disebar lebih renggang + ada lorong kosong di tengah (dari pintu ke peti)
    const T = (x, d) => [-22 + (x + 22) * 1.7, 94 + (d - 94) * 1.5 + Math.sign(Math.round((d - 94) * 100)) * 1.2];
    const childStart = SECRET_G.children.length, blockStart = DECOR_BLOCKS.length;
    // karpet
    [["#f2b8c9", -28, 94, 3], ["#b5d3ee", -34.5, 98.5, 2.2], ["#f5dfa6", -26, 99.6, 2.4]].forEach(([c, x, d, r]) => { const rug = add(new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshStandardMaterial({ color: c, roughness: 1 }))); rug.rotation.x = -Math.PI / 2; rug.position.set(x, .01, -d); });
    const block = (x1, x2, d1, d2) => DECOR_BLOCKS.push([x1, x2, d1, d2]);
    // ---- furnitur ----
    const wood = new THREE.MeshStandardMaterial({ color: "#c99a66", roughness: .55 }), dark = new THREE.MeshStandardMaterial({ color: "#33395f", roughness: .4 });
    const goldB = new THREE.MeshStandardMaterial({ color: "#ffcf4a", metalness: .85, roughness: .25 });
    const RB = (w, h, dd, r = .05) => new RoundedBoxGeometry(w, h, dd, 3, Math.max(.005, Math.min(r, w / 2 - .002, h / 2 - .002, dd / 2 - .002)));
    const box = (w, h, dd, mat, x, y, d, ry = 0) => { const m = add(new THREE.Mesh(RB(w, h, dd), mat)); m.position.set(x, y, -d); m.rotation.y = ry; return m; };
    const bean = (x, d, c, r = .6) => { const b = add(new THREE.Mesh(new THREE.SphereGeometry(r, 18, 10), new THREE.MeshStandardMaterial({ color: c, roughness: .95 }))); b.scale.y = .5; b.position.set(x, r * .45, -d); block(x - r * .8, x + r * .8, d - r * .8, d + r * .8); };
    const sofa = (x, d, ry, c) => { const g = new THREE.Group(); g.position.set(x, 0, -d); g.rotation.y = ry; add(g); const m = new THREE.MeshStandardMaterial({ color: c, roughness: .85 });
      const mL = new THREE.MeshStandardMaterial({ color: new THREE.Color(c).lerp(new THREE.Color("#ffffff"), .35), roughness: .9 });
      const P2 = (geo, mat, px, py, pz) => { const o = new THREE.Mesh(geo, mat); o.position.set(px, py, pz); g.add(o); return o; };
      P2(RB(2.2, .3, .95, .12), m, 0, .25, 0); P2(RB(2.2, .66, .28, .13), m, 0, .62, -.34);
      [-1, 1].forEach(sg => { P2(RB(.28, .5, .95, .13), m, sg * .98, .45, 0); P2(new THREE.CylinderGeometry(.03, .025, .12, 8), goldB, sg * .95, .06, .35); P2(new THREE.CylinderGeometry(.03, .025, .12, 8), goldB, sg * .95, .06, -.38);
        P2(RB(.82, .16, .72, .07), mL, sg * .43, .47, .06); const pw = P2(new THREE.SphereGeometry(.2, 14, 10), mL, sg * .6, .74, -.17); pw.scale.set(1, .85, .45); pw.rotation.z = sg * .2; }); };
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
    const shelfM = new THREE.MeshStandardMaterial({ color: "#d9b48a", roughness: .6 });
    const books2 = add(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .8 }), 260)); let b2 = 0;
    const bookCols = ["#c0392b", "#2f6f9f", "#e0b04a", "#4c8a5a", "#8a4fa0", "#d97b52", "#f2e6d0"];
    [[-28.6], [-25.4]].forEach(([x0]) => { box(2.8, 2.6, .4, shelfM, x0, 1.3, S0.d2 - .22); block(x0 - 1.4, x0 + 1.4, S0.d2 - .45, S0.d2);
      [.3, .9, 1.5, 2.1].forEach(y => { let x = x0 - 1.3; while (x < x0 + 1.25 && b2 < 260) { const w = .06 + Math.random() * .06, h2 = .38 + Math.random() * .14; Q.identity(); P.set(x + w / 2, y + h2 / 2, -(S0.d2 - .3)); SC.set(w, h2, .28); M.compose(P, Q, SC); books2.setMatrixAt(b2, M); books2.setColorAt(b2++, C.set(bookCols[b2 % 7])); x += w + .01; } }); });
    books2.count = b2;
    sofa(-27, 98.8, Math.PI, "#e9a3ba"); block(-28.1, -25.9, 98.35, 99.25);
    bean(-24, 100.2, "#f5dfa6"); bean(-29.8, 100.6, "#b5d3ee");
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
    { box(.6, .9, .6, new THREE.MeshStandardMaterial({ color: "#f3f1ec", roughness: .3, metalness: .2 }), -22.7, .45, 100.3); box(.04, .3, .04, dark, -22.42, .65, 100.0); block(-23.0, -22.3, 100.0, 100.6); }
    [[-37.4, 101.4], [-22.6, 86.6], [-37.4, 86.6], [-22.6, 101.6]].forEach(([x, d]) => { const pole = add(new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, 1.7, 8), dark)); pole.position.set(x + (x < -30 ? .45 : -.45), .85, -d); const shd = add(new THREE.Mesh(new THREE.ConeGeometry(.26, .32, 16, 1, true), new THREE.MeshStandardMaterial({ color: "#ffe3b0", emissive: "#ffcf80", emissiveIntensity: .7, side: THREE.DoubleSide }))); shd.position.set(x + (x < -30 ? .45 : -.45), 1.8, -d); });
    { const line = add(new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 6, 4), dark)); line.rotation.z = Math.PI / 2; line.position.set(-27, 3.15, -(S0.d2 - .05));
      const pol = add(new THREE.InstancedMesh(new THREE.PlaneGeometry(.32, .38), new THREE.MeshBasicMaterial({ color: "#fff" }), 14)); for (let i = 0; i < 14; i++) { Q.setFromEuler(new THREE.Euler(0, Math.PI, (i % 2 ? .12 : -.1))); P.set(-29.8 + i * .43, 2.92, -(S0.d2 - .06)); M.compose(P, Q, S1); pol.setMatrixAt(i, M); pol.setColorAt(i, C.set(["#ffe3f6", "#e3f2ff", "#fff6d6", "#e8ffe3"][i % 4])); } }
    { const clk = add(new THREE.Mesh(new THREE.CircleGeometry(.32, 32), new THREE.MeshBasicMaterial({ map: cvTex(128, 128, (g, w) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = "#23264a"; g.lineWidth = 6; g.stroke(); g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 24); g.moveTo(64, 64); g.lineTo(94, 72); g.stroke(); }) }))); clk.position.set(S0.x1 + .03, 2.1, -89.5); clk.rotation.y = Math.PI / 2; }
    // karaoke: panggung kecil + mic + speaker
    const stage = add(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, .18, 32), new THREE.MeshStandardMaterial({ color: "#b9a3ec", roughness: .5 }))); stage.position.set(-24.6, .09, -88);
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
    const QUOTES = [];
    const bubble = (text, x, y, d) => { if (NO_NPC && !/pencet tombol|coba jackpot/.test(text)) { QUOTES.push(text); return null; } const c = document.createElement("canvas"); const g0 = c.getContext("2d"); g0.font = "700 46px Manrope, sans-serif";
      const tw = Math.ceil(g0.measureText(text).width) + 64; c.width = Math.max(180, tw + 8); c.height = 160; const g = c.getContext("2d"); g.font = "700 46px Manrope, sans-serif"; const W2 = c.width;
      g.fillStyle = "rgba(255,255,255,.97)"; g.beginPath(); rrect(g, 4, 10, W2 - 8, 104, 34); g.fill(); g.beginPath(); g.moveTo(W2 / 2 - 20, 112); g.lineTo(W2 / 2 + 20, 112); g.lineTo(W2 / 2, 146); g.fill();
      g.fillStyle = "#23264a"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, W2 / 2, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const w = W2 / 512 * 1.05; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); sp.scale.set(w, w * 160 / W2, 1); sp.center.set(.5, 0); sp.position.set(x, y, -d); add(sp); bubbles.push(sp); return sp; };
    const icons = [];
    const icon = (e, x, y, d, s = .42) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cvTex(128, 128, g => { g.font = "96px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(e, 64, 72); }), transparent: true, depthWrite: false })); sp.scale.set(s, s, 1); sp.position.set(x, y, -d); add(sp); icons.push(sp); return sp; };
    // ry: arah hadap. 0 = ke -d, PI = ke +d, PI/2 = ke +x, -PI/2 = ke -x
    const face = (x, d, tx, td) => Math.atan2(tx - x, -(td - d)) ;
    // tanpa penguin: tiap "orang" jadi tempat duduk + barang khasnya
    const NO_NPC = false; let plushN = 0; const seatCols = ["#ffb3c7", "#a8d8ff", "#ffe08a", "#b9f0c9", "#d6c6ff", "#ffc8a2"]; let seatN = 0;
    const phoneM = new THREE.MeshStandardMaterial({ color: "#1d1d26", roughness: .3 }), screenM = new THREE.MeshBasicMaterial({ color: "#bfe3ff" });
    const placeItem = (x, d, ry, pose) => { const y0 = (pose.y > 0 ? pose.y : 0) + .13;
      const cush = add(new THREE.Mesh(new THREE.CylinderGeometry(.34, .36, .13, 20), new THREE.MeshStandardMaterial({ color: seatCols[seatN++ % 6], roughness: 1 }))); cush.position.set(x, pose.y > 0 ? pose.y + .06 : .065, -d);
      const put = (m, ox = 0, oz = 0, rx = -Math.PI / 2, rz = 0) => { m.position.set(x + Math.cos(ry) * ox + Math.sin(ry) * oz, y0 + .01, -(d - Math.sin(ry) * ox + Math.cos(ry) * oz)); m.rotation.set(rx, 0, rz + ry); add(m); };
      if (pose.phone) { const ph = new THREE.Mesh(new THREE.BoxGeometry(.12, .2, .015), phoneM); put(ph, .05, 0, -Math.PI / 2, .4); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.1, .17), screenM); put(sc, .05, 0, -Math.PI / 2, .4); sc.position.y += .009; }
      if (pose.book) { const bk = new THREE.Mesh(new THREE.BoxGeometry(.3, .22, .03), new THREE.MeshStandardMaterial({ color: pose.book })); put(bk, -.05, 0, -Math.PI / 2, -.3); }
      if (pose.pad) { const pd = new THREE.Mesh(new THREE.BoxGeometry(.2, .06, .12), phoneM); put(pd, 0, 0, 0, .2); }
      if (!pose.phone && !pose.book && !pose.pad && Math.random() < .5) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(.05, .04, .12, 12), new THREE.MeshStandardMaterial({ color: ["#ff8fb1", "#7fc8ff", "#ffd27a"][seatN % 3] })); put(cup, .22, .12, 0); cup.position.y += .05; } };
    const npc = (x, d, ry, pose = {}) => { if (NO_NPC) { placeItem(x, d, ry, pose); const g = new THREE.Group(); g.position.set(x, 0, -d); return { root: g, flipL: new THREE.Group(), flipR: new THREE.Group(), body: new THREE.Group(), head: new THREE.Group(), crown: { visible: false }, cry() {}, sleep() {} }; }
      const p = makePenguin(PLUSH_COLS[(plushN++) % PLUSH_COLS.length]); p.root.position.set(x, pose.y || 0, -d); p.root.rotation.y = ry; p.root.scale.setScalar(.82);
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
    if (!NO_NPC) { const pl = makePenguin("#2c2e3a"); pl.root.scale.setScalar(1.6); pl.root.position.set(-37.2, 0, -87.0); pl.root.rotation.y = Math.PI / 2 + .6; pl.crown.visible = true; pl.flipR.rotation.z = 1.3; scene.add(pl.root); npcRoots.push(pl.root); block(-37.9, -36.4, 86.3, 87.7); }
    // 1) main game di TV (3)
    [98.6, 99.5, 100.4].forEach((d, i) => { npc(-35.9, d, -Math.PI / 2, { sit: true, fx: -1.2, fl: .15, fr: .15, lean: .1, pad: 1, tilt: i === 1 ? .12 : 0, live: "game" }); });
    bubble("dikit lagi menang!!", -35.9, 1.45, 98.6, 1.2); bubble("WOI JANGAN DORONG", -35.9, 1.75, 100.4, 1.25);
    // 2) soundboard: satu muter soundboard, satu tutup kuping, satu ketawa
    npc(-32.6, 100.5, Math.PI, { phone: 1, fx: -1.3, fl: .2, fr: .2 }); icon("🔊", -32.6, 1.45, 100.5); icon("📢", -32.2, 1.2, 101.2, .35);
    npc(-31.4, 99.6, face(-31.4, 99.6, -32.6, 100.5), { fl: 2.6, fr: 2.6, hz: .15 }); bubble("STOP SOUNDBOARD 😭", -31.4, 1.45, 99.6, 1.35);
    // 3) pojok baca AU (5 pembaca + 2 yang debat Tim Siena vs Tim Gel)
    npc(-27.6, 99.0, Math.PI, { sit: true, phone: 1, fx: -1.4, fl: .1, fr: .1, hx: .3, y: .25, noBlock: 1 }); bubble("AU part 37 😳", -27.6, 1.65, 99.0);
    npc(-26.4, 99.0, Math.PI, { sit: true, book: "#c0392b", fx: -1.3, fl: .1, fr: .1, hx: .35, y: .25, noBlock: 1 }); bubble("JANGAN SPOILER!", -26.4, 1.9, 99.0, 1.15);

    npc(-27.6, 96.9, Math.PI / 2 - .3, { fl: 2.2, fr: .3, lean: .12 }); bubble("TIM SIENA!!", -27.6, 1.45, 96.9, 1.1);
    npc(-26.5, 96.9, -Math.PI / 2 + .3, { fl: .3, fr: 2.3, lean: .12 }); bubble("TIM GEL lah!", -26.5, 1.75, 96.9, 1.1); icon("⚡", -27.05, 1.1, 96.9, .38);
    // 4) bukpus: nanya bukpus, ditabok
    npc(-31.2, 88.4, Math.PI / 2, { fl: .2, fr: .9, hz: .25, tilt: -.15 }); bubble("bukpus jam berapa?", -31.2, 1.45, 88.4, 1.2); icon("💥", -30.85, 1.05, 88.4, .45);
    npc(-30.3, 88.4, -Math.PI / 2, { fl: .3, fr: 2.4, lean: .15 }); bubble("BUKAN BULAN PUASA 😤", -30.3, 1.75, 88.4, 1.4);
    // 5) perang bantal (bercanda, bukan berantem beneran)
    { const pilM = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .95 }), pilM2 = new THREE.MeshStandardMaterial({ color: "#ffd1e3", roughness: .95 });
      const pillow = (p, m, side = 1) => { const pl = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), m); pl.scale.set(.27, .1, .19);
        if (NO_NPC) { pl.position.set(p.root.position.x + side * .5, .1, p.root.position.z - .3); pl.rotation.y = side; add(pl); return; }
        pl.position.set(side * .03, -.45, .06); pl.rotation.z = .3; (side > 0 ? p.flipR : p.flipL).add(pl); };
      const a1 = npc(-35.0, 92.6, Math.PI / 2, { fl: .4, fr: 2.6, lean: .12, live: "pillow" }); pillow(a1, pilM);
      const a2 = npc(-33.9, 92.6, -Math.PI / 2, { fl: 2.2, fr: .5, lean: -.15, tilt: .15, live: "dodge" }); pillow(a2, pilM2, -1);
      bubble("rasakan nih! 😆", -35.0, 1.5, 92.6); bubble("ampun ampun 😂", -33.9, 1.8, 92.6);
      const feathers = add(new THREE.InstancedMesh(new THREE.PlaneGeometry(.06, .025), new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide }), 24));
      for (let i = 0; i < 24; i++) { Q.setFromEuler(new THREE.Euler(Math.random() * 3, Math.random() * 3, Math.random() * 3)); P.set(-34.45 + (Math.random() - .5) * 1.4, .5 + Math.random() * 1.2, -(92.4 + (Math.random() - .5) * 1.2)); M.compose(P, Q, S1); feathers.setMatrixAt(i, M); } }
    // 6) tidur
    // kasur kecil: kasur + bantal di kepala + selimut, pinguin tidur telentang
    const bed = (x, d, ry, col) => { const G = new THREE.Group(); G.position.set(x, 0, -d); G.rotation.y = ry;
      const mat = new THREE.Mesh(new THREE.BoxGeometry(1.0, .24, 1.75), new THREE.MeshStandardMaterial({ color: "#f3efe6", roughness: .9 })); mat.position.set(0, .12, -.1); G.add(mat);
      const pil = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .95 })); pil.scale.set(.36, .09, .2); pil.position.set(0, .3, -.66); G.add(pil);
      const blM = new THREE.MeshStandardMaterial({ color: col, roughness: .95, side: THREE.DoubleSide });
      if (NO_NPC) { const fb = new THREE.Mesh(new THREE.BoxGeometry(1.02, .06, 1.0), blM); fb.position.set(0, .27, .22); fb.rotation.x = .02; G.add(fb); const fl2 = new THREE.Mesh(new THREE.BoxGeometry(1.02, .1, .18), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .95 })); fl2.position.set(0, .3, -.26); G.add(fl2); }
      else { const p = makePenguin("#2c2e3a"); p.root.scale.setScalar(.82); p.sleep(); p.root.rotation.x = -Math.PI / 2; p.root.position.set(0, .54, .25); p.flipL.rotation.z = -.15; p.flipR.rotation.z = .15; p.head.rotation.x = .12; G.add(p.root); }
      const bl = NO_NPC ? new THREE.Group() : new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .78, 24, 1, true, Math.PI / 2 - .4, Math.PI + .8), blM); if (!NO_NPC) { bl.rotation.x = Math.PI / 2; bl.position.set(0, .4, .06); G.add(bl); }
      if (!NO_NPC) { const fold = new THREE.Mesh(new THREE.TorusGeometry(.5, .045, 8, 24, Math.PI + .8), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .95 })); fold.rotation.z = -.4; fold.position.set(0, .4, -.33); G.add(fold); }
      scene.add(G); npcRoots.push(G); const c2 = Math.abs(Math.cos(ry)), s2 = Math.abs(Math.sin(ry)); const hx2 = .5 * c2 + .9 * s2, hd2 = .9 * c2 + .5 * s2; block(x - hx2, x + hx2, d - hd2, d + hd2);
      const hx3 = x - Math.sin(ry) * .45, hd3 = d + Math.cos(ry) * .45; icon("💤", hx3, 1.15, hd3, .38); };
    bed(-36.3, 89.2, .1, "#c9b3ff");
    // 7) karaoke lagu galau + yang dengerin duduk merenung
    npc(-24.6, 88.3, Math.PI, { y: .18, fr: 1.1, fl: .35, fxr: -1.2, hx: -.2, live: "sing" }); bubble("m!p sesi potret 🎶", -24.6, 1.65, 88.3);
    { const SG = [-24.6, 88.3]; const sad = (x, d, txt, by) => { const p = npc(x, d, face(x, d, ...SG), { sit: true, y: -.12, fl: .05, fr: .05, fx: -.35, hx: .42, lean: .18 }); p.cry(); if (txt) bubble(txt, x, by || 1.15, d); return p; };
      sad(-25.6, 90.6, "kok jadi galau ya…"); sad(-23.8, 90.9, "😢"); sad(-26.8, 89.5, "inget seseorang 🥲");
      }
    // 8) gosip di meja bundar
    [[-32.4, 95.6], [-30.4, 95.6]].forEach(([x, d], i) => npc(x, d, face(x, d, -31.4, 95.6), { fl: i === 0 ? 1 : .25, fr: i === 1 ? 1.1 : .25, lean: .1 }));
    bubble("eh tau nggak…", -32.4, 1.45, 95.6, 1.05); bubble("fomo banget lu 🙄", -30.4, 1.75, 95.6, 1.1);
    // 9) mabar game HP
    // 10) makan martabak
    npc(-29.8, 91.6, Math.PI / 2, { fr: 1.0, fl: .25, hz: .12 }); bubble("maksi apa guys?", -29.8, 1.45, 91.6, 1.1);
    npc(-27.8, 91.6, -Math.PI / 2, { fl: .25, fr: 1.4 }); bubble("mie.", -27.8, 1.45, 91.6, .7);
    npc(-28.8, 92.7, 0, { fx: -1.4, fl: .1, fr: .1, hx: .3 }); bubble("mie terus 🍜", -28.8, 1.75, 92.7, .95);
    // 11) selfie
    // 12) yang baru dateng & nyapa

    // ======== biar makin hidup ========
    // bendera segitiga warna-warni di langit-langit
    { const flags = add(new THREE.InstancedMesh(new THREE.CircleGeometry(.16, 3), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 140)); let fi2 = 0; const fc = ["#ff8fb1", "#ffd27a", "#7fc8ff", "#9be38f", "#c9b3ff"];
      [[S0.d1 + 3, S0.d2 - 3, S0.x1 + 1], [S0.d1 + 3, S0.d2 - 3, SR.x2 - 1]].forEach(() => {});
      [85.5, 94, 102.5].forEach((d, r) => { for (let k = 0; k < 40 && fi2 < 140; k++) { const x = SRN.x1 + .3 + k * (sw - .6) / 39, sag = Math.sin(k / 39 * Math.PI) * .45; Q.setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2)); P.set(x, SH - .35 - sag, -d); M.compose(P, Q, S1); flags.setMatrixAt(fi2, M); flags.setColorAt(fi2++, C.set(fc[(k + r) % 5])); } });
      flags.count = 0; flags.userData.keep = 1; }
    // karpet lorong dari pintu sampai peti
    { const run = add(new THREE.Mesh(new THREE.PlaneGeometry(SR.x2 - SR.x1 - 3, 1.5), new THREE.MeshStandardMaterial({ color: "#d9a0ad", roughness: 1 }))); run.rotation.x = -Math.PI / 2; run.position.set((SR.x1 + SR.x2) / 2 + .6, .013, -94); run.userData.keep = 1;
      const edge = add(new THREE.Mesh(new THREE.PlaneGeometry(SR.x2 - SR.x1 - 3, 1.7), new THREE.MeshStandardMaterial({ color: "#f1e6d4", roughness: 1 }))); edge.rotation.x = -Math.PI / 2; edge.position.set((SR.x1 + SR.x2) / 2 + .6, .011, -94); edge.userData.keep = 1; }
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
    // kue ulang tahun dengan lilin di meja gosip
    { const cake = add(new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .16, 20), new THREE.MeshStandardMaterial({ color: "#ffe3f0", roughness: .7 }))); cake.position.set(-31.15, .6, -95.85);
      const fl3 = add(new THREE.InstancedMesh(new THREE.SphereGeometry(.018, 6, 5), new THREE.MeshBasicMaterial({ color: "#ffcf4a" }), 3)); [-.06, 0, .06].forEach((o, i) => { M.makeTranslation(-31.15 + o, .74, -95.85); fl3.setMatrixAt(i, M); }); }
    // animasi (cuma jalan pas ruangan kelihatan)
    ANIM.push((t, dt) => { if (!SECRET_G.visible) return;
      const party = SECRET.partyT > 0; if (party) SECRET.partyT -= dt;
      // tulisan cuma muncul kalau kita deket, biar ruangan nggak semrawut
      for (let i = 0; i < bubbles.length; i++) { const b = bubbles[i]; const dd2 = Math.hypot(b.position.x - st.x, -b.position.z - st.d); b.visible = dd2 < 6.5; if (b.visible) b.material.opacity = Math.min(1, (6.5 - dd2) / 1.5); }
      for (let i = 0; i < icons.length; i++) { const b = icons[i]; b.visible = Math.hypot(b.position.x - st.x, -b.position.z - st.d) < 9; }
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
      { const sh = SECRET.shoot; sh.next -= dt; if (sh.next <= 0 && sh.t <= 0) { sh.t = 1; sh.next = 2.5 + Math.random() * 4; sh.x0 = cx - 4 + Math.random() * 4; sh.d0 = 91.5 + Math.random() * 3; }
        if (sh.t > 0) { sh.t -= dt * 1.4; const k = 1 - sh.t; sh.m.position.set(sh.x0 + k * 7, SH - .05, -(sh.d0 + k * 2.2)); sh.m.rotation.z = -.3; sh.m.material.opacity = Math.sin(Math.PI * k) * .95; } else sh.m.material.opacity = 0; }
      for (let i = 0; i < BAL_N; i++) { const [x, d, y, ph] = balData[i]; M.makeTranslation(x + Math.sin(t * .4 + ph) * .08, y + Math.sin(t * .9 + ph) * .08, -d); balloons.setMatrixAt(i, M); } balloons.instanceMatrix.needsUpdate = true;
      disco.rotation.y = t * .8;
      for (let i = 0; i < 18; i++) { const a = t * .7 + i * .35, r = .6 + (i % 4) * .55; Q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)); P.set(DISCO[0] + Math.cos(a) * r, .2 + (r < 1.3 ? .0 : -.18), -(DISCO[1] + Math.sin(a) * r)); M.compose(P, Q, S1); spots.setMatrixAt(i, M); } spots.instanceMatrix.needsUpdate = true;
      tankFish.forEach((f, i) => { const a = t * (.5 + i * .12) + i * 1.7; f.position.set(TANK[0] + Math.cos(a) * .5, 1.0 + i * .08 + Math.sin(t * 1.3 + i) * .04, -(TANK[1] + Math.sin(a) * .12)); f.rotation.y = -a + (Math.sin(a) > 0 ? Math.PI : 0); });
    });
    // meja DJ + tombol pesta
    const DJ = { x: -28.0, d: 87.0 };
    { const g = new THREE.Group(); g.position.set(DJ.x, 0, -DJ.d); add(g);
      const desk = new THREE.Mesh(RB(1.6, .9, .6, .08), new THREE.MeshStandardMaterial({ color: "#23264a", roughness: .4, metalness: .3 })); desk.position.y = .45; g.add(desk);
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
      const SW = 9, SL = 7; const sky = add(new THREE.Mesh(new THREE.PlaneGeometry(SW, SL), new THREE.MeshBasicMaterial({ map: skyT }))); sky.rotation.x = Math.PI / 2; sky.position.set(cx, SH - .02, -94); sky.userData.keep = 1;
      [[0, -SL / 2, SW, .14], [0, SL / 2, SW, .14], [-SW / 2, 0, .14, SL], [SW / 2, 0, .14, SL]].forEach(([ox, od, w, dd]) => { const m = add(new THREE.Mesh(new THREE.BoxGeometry(w, .14, dd), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .5 }))); m.position.set(cx + ox, SH - .08, -(94 + od)); m.userData.keep = 1; });
      for (let k = 1; k < 3; k++) { const m = add(new THREE.Mesh(new THREE.BoxGeometry(.08, .1, SL), new THREE.MeshStandardMaterial({ color: "#ffffff" }))); m.position.set(cx - SW / 2 + k * SW / 3, SH - .07, -94); m.userData.keep = 1; }
      const shoot = add(new THREE.Mesh(new THREE.PlaneGeometry(1.1, .035), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))); shoot.rotation.x = Math.PI / 2; shoot.userData.keep = 1; SECRET.shoot = { m: shoot, t: 0, next: 2 }; }
    // papan nama tiap pojok (digantung dari langit-langit)
    const sign2 = (txt, x, d, y = 3.4) => { const c = document.createElement("canvas"); const g0 = c.getContext("2d"); g0.font = "800 52px Manrope, sans-serif"; const w = Math.ceil(g0.measureText(txt).width) + 80; c.width = w; c.height = 112; const g = c.getContext("2d");
      g.fillStyle = "#7a4a2a"; g.beginPath(); rrect(g, 0, 0, w, 112, 26); g.fill(); g.fillStyle = "#f6e7cf"; g.beginPath(); rrect(g, 8, 8, w - 16, 96, 20); g.fill(); g.fillStyle = "#4a2f20"; g.font = "800 52px Manrope, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, w / 2, 60);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const W3 = w / 112 * .42; const m = add(new THREE.Mesh(new THREE.PlaneGeometry(W3, .42), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }))); m.position.set(x, y, -d); m.rotation.y = Math.PI / 2;
      [-1, 1].forEach(sg => { const r = add(new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, SH - y, 4), new THREE.MeshBasicMaterial({ color: "#8a6a4a" }))); r.position.set(x, y + (SH - y) / 2, -(d + sg * W3 * .4)); }); };
    if (NO_NPC) {
      sign2("🎮 Pojok Main Game", -35.9, 99.5, 3.5); sign2("🔊 Pojok Soundboard", -32.4, 100.4, 3.1); sign2("📖 Pojok Baca AU", -26.6, 99.8, 3.5); sign2("⚡ Tim Siena vs Tim Gel", -27.05, 96.9, 3.0);
      sign2("🍽️ Meja Bukpus", -30.8, 88.4, 3.3); sign2("🪶 Arena Perang Bantal", -34.6, 92.2, 3.5); sign2("😴 Tempat Bobo", -36.3, 89.0, 3.0); sign2("🎤 Panggung Galau", -24.6, 89.0, 3.6);
      sign2("🗣️ Meja Gosip", -31.4, 95.6, 3.2); sign2("📱 Tim Mabar", -34.4, 95.5, 2.9); sign2("🍜 Meja Maksi", -28.8, 91.8, 3.1); sign2("🫧 Kolam Bola", -26.1, 94.4, 3.3); sign2("📸 Spot Foto", -32.2, 90.3, 2.9); }
    // sebar isi ruangan ke ruangan baru yang lebih luas (ukuran barang tetap, cuma posisinya)
    const V = new THREE.Vector3(), Qd = new THREE.Quaternion(), Sd = new THREE.Vector3();
    SECRET_G.children.slice(childStart).forEach(o => { if (o.userData.keep) return;
      if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.decompose(V, Qd, Sd); const [nx, nd] = T(V.x, -V.z); V.x = nx; V.z = -nd; M.compose(V, Qd, Sd); o.setMatrixAt(i, M); } o.instanceMatrix.needsUpdate = true; }
      else { const [nx, nd] = T(o.position.x, -o.position.z); o.position.x = nx; o.position.z = -nd; } });
    npcRoots.forEach(r => { const [nx, nd] = T(r.position.x, -r.position.z); r.position.x = nx; r.position.z = -nd; });
    DISCO = T(...DISCO); TANK = T(...TANK); { const [a3, b3] = T(DJ.x, DJ.d); DJ.x = a3; DJ.d = b3; }
    // papan gabus berisi obrolan anak Casa + polaroid
    if (NO_NPC) {
      const corkT = cvTex(512, 160, (g, w, h) => { g.fillStyle = "#c79a64"; g.fillRect(0, 0, w, h); for (let i = 0; i < 1800; i++) { g.fillStyle = Math.random() < .5 ? "rgba(120,80,40,.35)" : "rgba(240,210,160,.35)"; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, [3, 1]);
      const frameW = new THREE.MeshStandardMaterial({ color: "#7a4a2a", roughness: .6 });
      const notes = QUOTES.slice(); const noteCols = ["#fff59d", "#ffccdf", "#c8f2ff", "#d7f7c4", "#ffe0b2", "#e6d6ff"];
      const board = (cx2, d, ry, wB, hB) => { const g = new THREE.Group(); g.position.set(cx2, 2.35, -d); g.rotation.y = ry; add(g); g.userData.keep = 1;
        const fr = new THREE.Mesh(new THREE.BoxGeometry(wB + .2, hB + .2, .06), frameW); g.add(fr); const ck = new THREE.Mesh(new THREE.PlaneGeometry(wB, hB), new THREE.MeshStandardMaterial({ map: corkT, roughness: 1 })); ck.position.z = .035; g.add(ck);
        const cols = Math.floor(wB / .85), rows = 2;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = -wB / 2 + .45 + c * (wB - .9) / (cols - 1), y = hB / 2 - .55 - r * (hB - 1.0); const tilt = (Math.random() - .5) * .16;
          if ((r + c) % 4 === 1) { // polaroid foto
            const card = new THREE.Mesh(new THREE.PlaneGeometry(.66, .6), new THREE.MeshBasicMaterial({ color: "#ffffff" })); card.position.set(x, y, .045); card.rotation.z = tilt; g.add(card);
            const ph = new THREE.Mesh(new THREE.PlaneGeometry(.58, .4), new THREE.MeshBasicMaterial({ color: "#dfe9f3" })); ph.position.set(0, .05, .002); card.add(ph); SECRET.frames.push(ph); }
          else if (notes.length) { const txt = notes.shift(); const t = cvTex(256, 256, (gg, w, h) => { gg.fillStyle = noteCols[(r * cols + c) % 6]; gg.fillRect(0, 0, w, h); gg.fillStyle = "rgba(0,0,0,.06)"; gg.fillRect(0, h - 18, w, 18);
              gg.fillStyle = "#3a2f45"; gg.textAlign = "center"; gg.textBaseline = "middle"; let fs = 34; gg.font = `700 ${fs}px "Comic Sans MS", "Chalkboard SE", Manrope, cursive`;
              const words = txt.split(" "); const lines = []; let ln = ""; words.forEach(wd => { const tr = ln ? ln + " " + wd : wd; if (gg.measureText(tr).width > 210 && ln) { lines.push(ln); ln = wd; } else ln = tr; }); lines.push(ln);
              lines.forEach((l, i) => gg.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * 42)); });
            const nt = new THREE.Mesh(new THREE.PlaneGeometry(.62, .62), new THREE.MeshBasicMaterial({ map: t })); nt.position.set(x, y, .045); nt.rotation.z = tilt; g.add(nt); }
          else continue;
          const pin = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 6), new THREE.MeshStandardMaterial({ color: ["#e84a5f", "#2f8fd8", "#ffcf4a"][c % 3], roughness: .3 })); pin.position.set(x, y + .27, .07); g.add(pin); } };
      board(-41.5, SR.d2 - .05, 0, 7.4, 2.3);
      board(-27.4, SR.d1 + .05, Math.PI, 6.6, 2.3);
      const hd = add(new THREE.Mesh(new THREE.PlaneGeometry(4.2, .55), new THREE.MeshBasicMaterial({ map: cvTex(768, 100, (g, w, h) => { g.fillStyle = "#3a2f45"; g.font = "italic 700 58px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("kata-kata anak Casa ✦", w / 2, h / 2 + 4); }), transparent: true }))); hd.position.set(-41.5, 3.85, -(SR.d2 - .06)); hd.rotation.y = 0; hd.userData.keep = 1;
    }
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
    // kolam bola (dibangun di posisi akhir, utuh)
    { const PX = -30.6, PD = 97.3, H2 = 1.2; const wallM = new THREE.MeshStandardMaterial({ color: "#f4a7bf", roughness: .55 }), rimM = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .5 });
      [[0, -H2, 2.6, .18], [0, H2, 2.6, .18], [-H2, 0, .18, 2.6], [H2, 0, .18, 2.6]].forEach(([ox, od, w, dd]) => { const m = add(new THREE.Mesh(RB(w, .5, dd, .08), wallM)); m.position.set(PX + ox, .25, -(PD + od)); const r = add(new THREE.Mesh(RB(w + .04, .07, dd + .04, .03), rimM)); r.position.set(PX + ox, .52, -(PD + od)); });
      const NB = 520, balls = add(new THREE.InstancedMesh(new THREE.SphereGeometry(.075, 8, 6), new THREE.MeshStandardMaterial({ roughness: .35 }), NB)); balls.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const bx = new Float32Array(NB), bd = new Float32Array(NB), by = new Float32Array(NB), vx = new Float32Array(NB), vd = new Float32Array(NB), vy = new Float32Array(NB), rest = new Float32Array(NB);
      for (let i = 0; i < NB; i++) { bx[i] = PX + (Math.random() - .5) * 2.1; bd[i] = PD + (Math.random() - .5) * 2.1; rest[i] = .07 + Math.random() * .34; by[i] = rest[i]; M.makeTranslation(bx[i], by[i], -bd[i]); balls.setMatrixAt(i, M); balls.setColorAt(i, C.set(["#f4a7bf", "#f2cf72", "#8fc3ec", "#8fd6b6", "#b9a3ec", "#ff8a8a"][i % 6])); }
      // dinding kolam bisa dilompatin, di dalamnya bisa jalan/nyelam
      const WT = .12; DECOR_BLOCKS.push([PX - H2 - WT, PX + H2 + WT, PD - H2 - WT, PD - H2 + WT, .55], [PX - H2 - WT, PX + H2 + WT, PD + H2 - WT, PD + H2 + WT, .55], [PX - H2 - WT, PX - H2 + WT, PD - H2, PD + H2, .55], [PX + H2 - WT, PX + H2 + WT, PD - H2, PD + H2, .55]);
      Object.assign(PIT, { x: PX, d: PD, r: H2 - .1, n: NB });
      PIT.inside = (x, d) => Math.abs(x - PX) < H2 - .08 && Math.abs(d - PD) < H2 - .08;
      PIT.splash = (x, d, pow = 1) => { for (let i = 0; i < NB; i++) { const dx = bx[i] - x, dd2 = bd[i] - d, r = Math.hypot(dx, dd2); if (r < 1.1 * pow) { const k = (1.1 * pow - r) / (1.1 * pow); vy[i] = Math.max(vy[i], (2 + Math.random() * 3.2) * k * pow); vx[i] += dx / (r + .05) * 2.2 * k; vd[i] += dd2 / (r + .05) * 2.2 * k; } } PIT.active = 3; };
      PIT.pushers = [];
      ANIM.push((t, dt2) => { const dt = Math.min(.05, dt2 || .016); if (!(PIT.active > 0) && !PIT.pushers.length) return; PIT.active = (PIT.active || 0) - dt; const P2 = PIT.pushers; let moved = false;
        const lim = H2 - .17;
        for (let i = 0; i < NB; i++) { let x = bx[i], d = bd[i], y = by[i];
          for (const q of P2) { const dx = x - q.x, dd2 = d - q.d, r = Math.hypot(dx, dd2); if (r < .42 && y < (q.top || 1.2)) { const k = (.42 - r) / .42; vx[i] += dx / (r + .02) * (5 + q.sp * 4) * k * dt * 6; vd[i] += dd2 / (r + .02) * (5 + q.sp * 4) * k * dt * 6; if (q.sp > .5) vy[i] = Math.max(vy[i], q.sp * .9 * k); } }
          if (Math.abs(vx[i]) + Math.abs(vd[i]) + Math.abs(vy[i]) < .003 && Math.abs(y - rest[i]) < .002) continue;
          vy[i] -= 9.8 * dt; x += vx[i] * dt; d += vd[i] * dt; y += vy[i] * dt;
          if (y < rest[i]) { y = rest[i]; vy[i] = Math.abs(vy[i]) > .8 ? -vy[i] * .3 : 0; vx[i] *= .82; vd[i] *= .82; } else { vx[i] *= .995; vd[i] *= .995; }
          if (x < PX - lim) { x = PX - lim; vx[i] = Math.abs(vx[i]) * .4; } if (x > PX + lim) { x = PX + lim; vx[i] = -Math.abs(vx[i]) * .4; }
          if (d < PD - lim) { d = PD - lim; vd[i] = Math.abs(vd[i]) * .4; } if (d > PD + lim) { d = PD + lim; vd[i] = -Math.abs(vd[i]) * .4; }
          bx[i] = x; bd[i] = d; by[i] = y; M.makeTranslation(x, y, -d); balls.setMatrixAt(i, M); moved = true; }
        if (moved) { balls.instanceMatrix.needsUpdate = true; PIT.active = Math.max(PIT.active, .4); } });
      npc(PX - .45, PD + .3, Math.PI * .8, { fl: 2.6, fr: 2.6, noBlock: 1, live: "bounce", y: -.2 }); }
    // ---- Obby Casa: balok melayang dari lantai sampai dekat atap, puncaknya ada piala aura emas ----
    { const PAL = [["#f4a7bf", "#ffd3e0"], ["#8fc3ec", "#cfe6fa"], ["#f2cf72", "#fff0b8"], ["#8fd6b6", "#cdf3e1"], ["#b9a3ec", "#e2d8ff"]];
      const arrowT = cvTex(128, 128, (g, w) => { g.fillStyle = "rgba(255,255,255,.85)"; g.font = "800 84px Manrope, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("⇄", w / 2, w / 2 + 4); });
      const stripeT = cvTex(128, 128, (g, w) => { g.fillStyle = "#ff9fbf"; g.fillRect(0, 0, w, w); g.fillStyle = "#ffe3ec"; for (let k = -w; k < w * 2; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 16, 0); g.lineTo(k + 16 - w, w); g.lineTo(k - w, w); g.fill(); } });
      // [x, d, puncak, lebar, panjang, jenis, gerak]
      const COURSE = [
        [-39.0, 90.6, .55, 1.4, 1.4], [-40.8, 89.0, 1.2, 1.1, 1.1], [-42.6, 87.4, 1.85, 1.0, 1.0], [-44.4, 85.6, 2.45, 1.0, 1.0],
        [-46.6, 84.0, 3.0, 1.1, 1.1], [-47.6, 87.5, 3.3, 1.1, 1.1, "mv", { ad: 1.5, per: 5 }], [-47.6, 91.0, 3.6, .9, .9, "van"],
        [-45.9, 92.8, 3.9, .9, .9, "mv", { ax: 1.5, per: 4 }], [-43.0, 94.6, 4.2, .7, .7], [-45.6, 96.6, 4.5, 1.8, 1.8, "top"]];
      [].forEach(([x, d, top, w, dd, kind, mv], i) => { const th = kind === "top" ? .4 : .32; const [c1, c2] = PAL[i % PAL.length];
        const g = new THREE.Group(); g.position.set(x, top - th / 2, -d); add(g);
        let mat;
        if (kind === "van") { mat = new THREE.MeshStandardMaterial({ map: stripeT, roughness: .5, transparent: true, opacity: .85 }); g.add(new THREE.Mesh(new THREE.BoxGeometry(w, th, dd), mat)); }
        else { mat = new THREE.MeshStandardMaterial({ color: c1, roughness: .45 }); g.add(new THREE.Mesh(new THREE.BoxGeometry(w, th, dd), mat));
          const cap = new THREE.Mesh(new THREE.BoxGeometry(w + .04, .07, dd + .04), new THREE.MeshStandardMaterial({ color: kind === "top" ? "#ffe7a3" : c2, roughness: .6 })); cap.position.y = th / 2 + .01; g.add(cap);
          const rim = new THREE.Mesh(new THREE.BoxGeometry(w + .06, .05, dd + .06), new THREE.MeshBasicMaterial({ color: "#ffffff" })); rim.position.y = -th / 2 + .03; g.add(rim); }
        if (kind === "mv") { const ar = new THREE.Mesh(new THREE.PlaneGeometry(w * .7, dd * .7), new THREE.MeshBasicMaterial({ map: arrowT, transparent: true, depthWrite: false })); ar.rotation.x = -Math.PI / 2; if (mv.ad) ar.rotation.z = Math.PI / 2; ar.position.y = th / 2 + .055; g.add(ar); }
        if (i === 0) { const lbl = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .3), new THREE.MeshBasicMaterial({ map: cvTex(256, 70, (gg, W) => { gg.fillStyle = "#ffffff"; gg.font = "800 44px Manrope, sans-serif"; gg.textAlign = "center"; gg.textBaseline = "middle"; gg.fillText("MULAI", W / 2, 37); }), transparent: true, depthWrite: false })); lbl.rotation.x = -Math.PI / 2; lbl.rotation.z = Math.PI / 2; lbl.position.y = th / 2 + .055; g.add(lbl); }
        const pl = { i, x, d, x0: x, d0: d, top, th, w, dd, g, mat, mv, solid: true, van: kind === "van", last: kind === "top", stand: 0, back: 0, vx: 0, vd: 0 };
        PLATS.push(pl);
        // balok rendah berdiri di lantai, jadi nggak bisa ditembus dari bawah
        if (top - th < 1) { const leg = new THREE.Mesh(new THREE.BoxGeometry(w * .9, top - th, dd * .9), new THREE.MeshStandardMaterial({ color: c2, roughness: .6 })); leg.position.y = -th / 2 - (top - th) / 2; g.add(leg); }
      });
      // perosotan spiral dari puncak ke lantai
      if (false) { const C = { x: -42.65, d: 97.3 }, R = 1.55, TURNS = 2.1, Y0 = 4.42, Y1 = .12, A0 = Math.PI; // mulai di sisi puncak
        const at = k => { const a = A0 - k * TURNS * Math.PI * 2; const x = C.x + Math.cos(a) * R, d = C.d + Math.sin(a) * R; const y = Y0 + (Y1 - Y0) * k; const ta = Math.atan2(-Math.sin(a) * -1, Math.cos(a)); const tx = Math.sin(a), td = -Math.cos(a); return [x, d, y, Math.atan2(tx, td)]; };
        const N = 160, cols = 5, pos = []; const idx = [];
        for (let i = 0; i <= N; i++) { const k = i / N; const a = A0 - k * TURNS * Math.PI * 2; const y = Y0 + (Y1 - Y0) * k - .05; const rx = Math.cos(a), rd = Math.sin(a);
          [[R - .45, .28], [R - .4, 0], [R, -.07], [R + .4, 0], [R + .45, .28]].forEach(([r, h]) => pos.push(C.x + rx * r, y + h, -(C.d + rd * r))); }
        for (let i = 0; i < N; i++) for (let j = 0; j < cols - 1; j++) { const a = i * cols + j, b = a + cols; idx.push(a, b, a + 1, a + 1, b, b + 1); }
        const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
        const sl = add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: "#f2cf72", roughness: .35, metalness: .05, side: THREE.DoubleSide })));
        const pole = add(new THREE.Mesh(new THREE.CylinderGeometry(.14, .18, Y0 + .3, 16), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .4 }))); pole.position.set(C.x, (Y0 + .3) / 2, -C.d);
        const cap = add(new THREE.Mesh(new THREE.ConeGeometry(.5, .5, 18), new THREE.MeshStandardMaterial({ color: "#f4a7bf", roughness: .5 }))); cap.position.set(C.x, Y0 + .55, -C.d);
        DECOR_BLOCKS.push([C.x - .3, C.x + .3, C.d - .3, C.d + .3]);
        const [ex, ed] = at(0); OBBY.slide = { x0: ex, d0: ed, dur: 2.8, at };
        // jembatan kecil dari puncak ke pintu perosotan
        const br = add(new THREE.Mesh(RB(.7, .12, .8, .04), new THREE.MeshStandardMaterial({ color: "#ffe7a3", roughness: .5 }))); br.position.set(-44.45, 4.44, -ed);
        PLATS.push({ i: 99, x: -44.45, d: ed, x0: 0, d0: 0, top: 4.5, th: .12, w: .7, dd: .8, g: br, mat: br.material, solid: true, last: true, stand: 0, back: 0, vx: 0, vd: 0, bridge: true }); }
      // trampolin
      { const TX = -31.8, TD = 104.6, TR = .95; const tg = new THREE.Group(); tg.position.set(TX, 0, -TD); add(tg);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(TR, .09, 10, 36), new THREE.MeshStandardMaterial({ color: "#8fc3ec", roughness: .4 })); rim.rotation.x = Math.PI / 2; rim.position.y = .28; tg.add(rim);
        for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const lg = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .28, 6), goldB); lg.position.set(Math.cos(a) * TR, .14, Math.sin(a) * TR); tg.add(lg); }
        const pad = new THREE.Group(); tg.add(pad); const mesh = new THREE.Mesh(new THREE.CircleGeometry(TR - .05, 32), new THREE.MeshStandardMaterial({ color: "#33395f", roughness: .8 })); mesh.rotation.x = -Math.PI / 2; mesh.position.y = .26; pad.add(mesh);
        const star = new THREE.Mesh(new THREE.CircleGeometry(.32, 5), new THREE.MeshBasicMaterial({ color: "#ffd27a" })); star.rotation.x = -Math.PI / 2; star.position.y = .265; pad.add(star);
        PLATS.push({ i: -1, x: TX, d: TD, x0: TX, d0: TD, top: .25, th: .25, w: TR * 1.6, dd: TR * 1.6, g: tg, mat: rim.material, solid: true, tramp: true, pad, sq: 0, stand: 0, back: 0, vx: 0, vd: 0 }); }
      // lampu awan yang melayang di langit-langit
      { const cm = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#fff1dc", emissiveIntensity: .75, roughness: 1 }); const CL = [];
        [[-33.6, 85.5, 5.2], [-26.8, 88.6, 5.35], [-30.6, 101.6, 5.25], [-25.2, 98.6, 5.1], [-35.8, 104.6, 5.3], [-28.4, 83.2, 5.2], [-24.6, 104.0, 5.35]].forEach(([x, d, y], i) => { const g = new THREE.Group(); g.position.set(x, y, -d); add(g);
          [[0, 0, 0, .5], [.5, -.05, .1, .38], [-.48, -.06, -.05, .36], [.18, .22, -.05, .34], [-.2, .18, .12, .3]].forEach(([ox, oy, oz, r]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), cm); b.position.set(ox, oy, oz); b.scale.y = .8; g.add(b); });
          const str = add(new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 6.2 - y, 4), new THREE.MeshBasicMaterial({ color: "#d8cfc4" }))); str.position.set(x, y + (6.2 - y) / 2, -d); CL.push([g, y, i]); });
        ANIM.push(t => { if (!SECRET_G.visible) return; CL.forEach(([g, y, i]) => { g.position.y = y + Math.sin(t * .7 + i) * .06; g.rotation.y = Math.sin(t * .3 + i) * .2; }); }); }
      // piala di puncak
      // portal ke Menara Obby
      { const PX = OB.portal.x, PD = OB.portal.d; const pg = new THREE.Group(); pg.position.set(PX, 0, -PD); pg.rotation.y = Math.PI / 2 + .35; add(pg);
        const ringM = new THREE.MeshStandardMaterial({ color: "#b9a3ec", roughness: .3, metalness: .4, emissive: "#5b3fa8", emissiveIntensity: .6 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, .13, 16, 48), ringM); ring.position.y = 1.25; pg.add(ring);
        const swT = cvTex(256, 256, (g, W) => { const gr = g.createRadialGradient(W / 2, W / 2, 4, W / 2, W / 2, W / 2); gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(.35, "rgba(190,160,255,.8)"); gr.addColorStop(.75, "rgba(120,170,255,.55)"); gr.addColorStop(1, "rgba(120,170,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, W);
          g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 5; for (let k = 0; k < 5; k++) { g.beginPath(); for (let a = 0; a < 9; a += .1) { const r = a * 13; g.lineTo(W / 2 + Math.cos(a + k * 1.26) * r, W / 2 + Math.sin(a + k * 1.26) * r); } g.stroke(); } });
        const disc = new THREE.Mesh(new THREE.CircleGeometry(.95, 40), new THREE.MeshBasicMaterial({ map: swT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); disc.position.y = 1.25; pg.add(disc);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.0, .14, 32), new THREE.MeshStandardMaterial({ color: "#2b2e35", roughness: .5 })); base.position.y = .07; pg.add(base);
        const lbl = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .36), new THREE.MeshBasicMaterial({ transparent: true, map: cvTex(400, 90, g => { g.fillStyle = "#fff"; g.font = "900 46px Manrope, sans-serif"; g.textAlign = "center"; g.fillText("MENARA OBBY", 200, 62); }) })); lbl.position.y = 2.55; pg.add(lbl);
        const lbl2 = lbl.clone(); lbl2.rotation.y = Math.PI; pg.add(lbl2);
        const pl = new THREE.PointLight("#b9a3ec", 1.2, 5); pl.position.y = 1.3; pg.add(pl);
        ANIM.push(t => { if (!SECRET_G.visible) return; disc.rotation.z = -t * 1.4; ring.rotation.z = t * .3; ringM.emissiveIntensity = .5 + Math.sin(t * 3) * .2; });
        block(PX - .6, PX + .6, PD - .6, PD + .6); }
      const TP = { x: OB.portal.x, top: 2.75, d: OB.portal.d }; const tro = new THREE.Group(); tro.position.set(TP.x, TP.top, -TP.d); add(tro);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(.22, .3, .35, 20), goldB); ped.position.y = .17; ped.visible = false; tro.add(ped);
      const stG = new THREE.Group(); stG.position.y = .85; tro.add(stG);
      { const st3 = new THREE.Mesh(PG_GEO.star || pgGeo().star, goldB); st3.scale.set(7, 7, 6); st3.position.z = -.04; stG.add(st3); }
      const T3 = auraTex(); const ring = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: T3.ring, transparent: true, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .03; tro.add(ring);
      const glo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T3.glow, transparent: true, depthWrite: false, opacity: .5 })); glo.scale.set(2.2, 2.2, 1); glo.position.y = .85; tro.add(glo);
      OBBY.trophy = { stG, ring, glo };
      // papan penunjuk kayu (dicat tangan) di dekat balok pertama
      { const plank = (txt, w, h, size, seed) => cvTex(Math.round(w * 300), Math.round(h * 300), (g, W, H) => { let sd = seed; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
            g.fillStyle = "#c08a55"; g.fillRect(0, 0, W, H);
            for (let k = 0; k < 26; k++) { const y = rnd() * H; g.strokeStyle = `rgba(${90 + rnd() * 40 | 0},${55 + rnd() * 25 | 0},30,${.18 + rnd() * .2})`; g.lineWidth = 1 + rnd() * 3; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 40) g.lineTo(x, y + Math.sin(x * .01 + k) * 4 + (rnd() - .5) * 3); g.stroke(); }
            g.fillStyle = "rgba(70,40,20,.35)"; [[18, H / 2], [W - 18, H / 2]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); });
            g.textBaseline = "middle"; g.font = `${size}px "Chalkboard SE", "Comic Sans MS", "Marker Felt", cursive`; const tw = [...txt].reduce((a, c) => a + g.measureText(c).width, 0); let x = (W - tw) / 2;
            [...txt].forEach((c, k) => { const cw = g.measureText(c).width; g.save(); g.translate(x + cw / 2, H / 2 + 4 + (rnd() - .5) * 6); g.rotate((rnd() - .5) * .14); g.fillStyle = "rgba(60,30,10,.35)"; g.fillText(c, -cw / 2 + 3, 3); g.fillStyle = k % 5 === 0 ? "#fff1c9" : "#fff8ea"; g.fillText(c, -cw / 2, 0); g.restore(); x += cw; }); });
        const SP = new THREE.Group(); SP.position.set(-37.2, 0, -89.1); SP.rotation.y = 2.0; add(SP);
        const darkW = new THREE.MeshStandardMaterial({ color: "#8a5a34", roughness: .8 });
        const post = new THREE.Mesh(new THREE.CylinderGeometry(.07, .085, 2.5, 10), darkW); post.position.y = 1.25; SP.add(post);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(.11, 12, 8), new THREE.MeshStandardMaterial({ color: "#f4a7bf", roughness: .5 })); knob.position.y = 2.53; SP.add(knob);
        const mkPlank = (txt, w, h, y, rz, tip, size, seed) => { const g = new THREE.Group(); g.position.set(tip * w * .32, y, .09); g.rotation.z = rz; SP.add(g);
          const tex = plank(txt, w, h, size, seed); const face = new THREE.MeshStandardMaterial({ map: tex, roughness: .75 }), side = new THREE.MeshStandardMaterial({ color: "#a8743f", roughness: .8 });
          const body = new THREE.Mesh(RB(w, h, .07, .025), [side, side, side, side, face, side]); g.add(body);
          const sh = new THREE.Shape(); sh.moveTo(0, -h / 2); sh.lineTo(h * .5, 0); sh.lineTo(0, h / 2); sh.closePath();
          const tipM = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .07, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: "#c08a55", roughness: .75 })); tipM.position.set(tip * w / 2, 0, -.035); if (tip < 0) tipM.scale.x = -1; g.add(tipM);
          [-1, 1].forEach(s2 => { const nail = new THREE.Mesh(new THREE.SphereGeometry(.018, 6, 5), PG_MAT.metal || darkW); nail.position.set(-tip * w * .32 + s2 * .03, 0, .045); g.add(nail); }); };
        mkPlank("Menara Obby", 1.7, .42, 2.05, .04, -1, 80, 7);
        mkPlank("masuk lewat portal", 1.45, .3, 1.55, -.05, -1, 46, 13);
        mkPlank("siapa paling cepat?", 1.5, .28, 1.12, .03, 1, 42, 29);
        // bendera kecil
        const fl = new THREE.Mesh(new THREE.PlaneGeometry(.38, .24), new THREE.MeshStandardMaterial({ color: "#f2cf72", roughness: .7, side: THREE.DoubleSide })); fl.position.set(.21, 2.3, 0); SP.add(fl);
        ANIM.push(t => { if (SECRET_G.visible) fl.rotation.y = Math.sin(t * 3) * .25; });
        block(-37.35, -37.05, 88.95, 89.25); }
    }
  }
  // ---------- Ruang Admin: arsip rekaman & surat (cuma admin yang bisa masuk) ----------
  const ADM_G = new THREE.Group(); ADM_G.visible = false; scene.add(ADM_G);
  { const A = ADM, cx = (A.x1 + A.x2) / 2, cd = (A.d1 + A.d2) / 2, w = A.x2 - A.x1, l = A.d2 - A.d1, H = 5; const add = o => { ADM_G.add(o); return o; };
    const RB2 = (x, y, z, r = .04) => new RoundedBoxGeometry(x, y, z, 3, Math.max(.005, Math.min(r, x / 2 - .002, y / 2 - .002, z / 2 - .002)));
    const pq = parquetTexture(); pq.repeat.set(w / 3, l / 3);
    const fl = add(new THREE.Mesh(new THREE.PlaneGeometry(w, l), new THREE.MeshStandardMaterial({ map: pq, color: "#e2cfb6", roughness: .45 }))); fl.rotation.x = -Math.PI / 2; fl.position.set(cx, .003, -cd);
    const ce = add(new THREE.Mesh(new THREE.PlaneGeometry(w, l), new THREE.MeshStandardMaterial({ color: "#d9dde3", roughness: .9 }))); ce.rotation.x = Math.PI / 2; ce.position.set(cx, H, -cd);
    // dinding hijau tua + panel kayu bawah
    const wallT = cvTex(256, 512, (g, W2, H2) => { g.fillStyle = "#7d8a9a"; g.fillRect(0, 0, W2, H2); g.globalAlpha = .06; for (let k = 0; k < 2500; k++) { g.fillStyle = k % 2 ? "#ffffff" : "#2c3440"; g.fillRect(Math.random() * W2, Math.random() * H2, 2, 2); } g.globalAlpha = 1;
      g.fillStyle = "#f2f2f0"; g.fillRect(0, H2 - 26, W2, 26); g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(0, H2 - 28, W2, 3); });
    wallT.wrapS = THREE.RepeatWrapping;
    const wm = len => { const t = wallT.clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; t.repeat.set(len / 1.8, 1); return new THREE.MeshStandardMaterial({ map: t, roughness: .85 }); };
    const wall = (len, x, d, ry) => { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(len, H), wm(len))); m.position.set(x, H / 2, -d); m.rotation.y = ry; };
    wall(l, A.x2, cd, -Math.PI / 2); wall(w, cx, A.d1, Math.PI); wall(w, cx, A.d2, 0);
    [[A.d1, A.door - A.dw], [A.door + A.dw, A.d2]].forEach(([a, b]) => wall(b - a, A.x1 + .01, (a + b) / 2, Math.PI / 2));
    { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(A.dw * 2, H - 2.6), wm(2))); m.position.set(A.x1 + .01, 2.6 + (H - 2.6) / 2, -A.door); m.rotation.y = Math.PI / 2; }
    const wood = new THREE.MeshStandardMaterial({ color: "#c7a37c", roughness: .5 }), woodL = new THREE.MeshStandardMaterial({ color: "#dcc09c", roughness: .45 }), brass = new THREE.MeshStandardMaterial({ color: "#2b2e35", metalness: .4, roughness: .35 });
    const paper = new THREE.MeshStandardMaterial({ color: "#f3ead8", roughness: .9 }), velvet = new THREE.MeshStandardMaterial({ color: "#5d6574", roughness: .95 });
    const box = (sx, sy, sz, mat, x, y, d, ry = 0, r = .04) => { const m = add(new THREE.Mesh(RB2(sx, sy, sz, r), mat)); m.position.set(x, y, -d); m.rotation.y = ry; return m; };
    // karpet
    const rug = add(new THREE.Mesh(new THREE.PlaneGeometry(8, 5.8), new THREE.MeshStandardMaterial({ map: cvTex(512, 372, (g, W2, H2) => { g.fillStyle = "#a9b4c2"; g.fillRect(0, 0, W2, H2); g.globalAlpha = .18; for (let k = 0; k < 4000; k++) { g.fillStyle = k % 2 ? "#ffffff" : "#5d6878"; g.fillRect(Math.random() * W2, Math.random() * H2, 2, 2); } g.globalAlpha = 1; g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 3; g.strokeRect(22, 22, W2 - 44, H2 - 44); }), roughness: 1 })));
    rug.rotation.x = -Math.PI / 2; rug.position.set(cx + .5, .01, -cd);
    // meja tulis + kursi + lampu meja + tumpukan surat (spot surat)
    const DX = cx + 2.6, DD = A.d1 + 2.4; A.desk = { x: DX, d: DD + 1.0 };
    box(2.2, .08, 1.0, woodL, DX, .78, DD, 0, .03); [-1, 1].forEach(sg => box(.5, .74, .9, wood, DX + sg * .82, .37, DD));
    box(.6, .62, .06, wood, DX, .48, DD + .42);
    const lampB = add(new THREE.Mesh(new THREE.CylinderGeometry(.1, .12, .04, 16), brass)); lampB.position.set(DX - .75, .84, -DD);
    const lampS = add(new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .4, 8), brass)); lampS.position.set(DX - .75, 1.04, -DD);
    const shade = add(new THREE.Mesh(new THREE.ConeGeometry(.2, .2, 20, 1, true), new THREE.MeshStandardMaterial({ color: "#2b2e35", emissive: "#2b2e35", emissiveIntensity: .25, side: THREE.DoubleSide }))); shade.position.set(DX - .75, 1.26, -DD);
    const bulb = add(new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffe9b0" }))); bulb.position.set(DX - .75, 1.18, -DD);
    const glowD = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(255,214,140,1)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .55 }))); glowD.scale.set(2.4, 2.4, 1); glowD.position.set(DX - .75, 1.05, -DD);
    for (let k = 0; k < 7; k++) { const e = box(.34, .012, .22, k % 3 === 1 ? new THREE.MeshStandardMaterial({ color: "#e9d6b4", roughness: .9 }) : paper, DX + .25 + (k % 2) * .05, .83 + k * .013, DD - .05, (k - 3) * .08, .004); }
    const seal = add(new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .01, 14), new THREE.MeshStandardMaterial({ color: "#a01f2e", roughness: .4 }))); seal.position.set(DX + .28, .925, -(DD - .05));
    const quill = add(new THREE.Mesh(new THREE.ConeGeometry(.02, .38, 6), new THREE.MeshStandardMaterial({ color: "#f5f1ea", roughness: .9 }))); quill.position.set(DX + .65, .9, -(DD + .1)); quill.rotation.set(.3, 0, 1.2);
    const chair = new THREE.Group(); chair.position.set(DX, 0, -(DD + .85)); chair.rotation.y = Math.PI; add(chair);
    [[0, .45, 0, .55, .08, .5], [0, .8, -.24, .55, .65, .06]].forEach(([x, y, z, a, b, c]) => { const m = new THREE.Mesh(RB2(a, b, c, .03), velvet); m.position.set(x, y, z); chair.add(m); });
    [[-.22, -.2], [.22, -.2], [-.22, .2], [.22, .2]].forEach(([x, z]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.025, .02, .42, 6), wood); m.position.set(x, .21, z); chair.add(m); });
    DECOR_BLOCKS.push([DX - 1.15, DX + 1.15, DD - .55, DD + .5]);
    // rak arsip berisi kotak & buku di dinding belakang
    const SX = A.x2 - .35;
    [[A.d1 + 1.2], [A.d2 - 1.2]].forEach(([d]) => { box(.6, 2.6, 2.2, wood, SX, 1.3, d, 0, .03);
      for (let r = 0; r < 4; r++) { const y = .35 + r * .62; for (let k = 0; k < 6; k++) { const c = ["#7a5a3a", "#3f5a4a", "#6e2436", "#c9a35c", "#e9d6b4", "#2f3a5a"][(k + r) % 6]; const m = box(.36, .42 + ((k * 7 + r) % 3) * .05, .26, new THREE.MeshStandardMaterial({ color: c, roughness: .8 }), SX - .12, y + .22, d - .85 + k * .34, 0, .02); } } });
    DECOR_BLOCKS.push([SX - .4, A.x2, A.d1 + .1, A.d1 + 2.3], [SX - .4, A.x2, A.d2 - 2.3, A.d2 - .1]);
    // gramofon di atas lemari kecil (spot rekaman)
    const GX = A.x2 - 1.0, GD = cd; A.radio = { x: GX - 1.1, d: GD };
    box(1.1, .82, .7, wood, GX, .41, GD, 0, .03); box(1.14, .05, .74, woodL, GX, .84, GD, 0, .02);
    const plat = add(new THREE.Mesh(new THREE.CylinderGeometry(.27, .27, .03, 28), new THREE.MeshStandardMaterial({ color: "#111", roughness: .25 }))); plat.position.set(GX - .05, .88, -GD); A.plat = plat;
    const lbl = add(new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .032, 20), new THREE.MeshStandardMaterial({ color: "#a01f2e" }))); lbl.position.set(GX - .05, .885, -GD); A.lbl = lbl;
    const arm = add(new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .32, 6), brass)); arm.rotation.z = Math.PI / 2 - .3; arm.rotation.y = .6; arm.position.set(GX + .17, .93, -(GD - .1));
    const neck = add(new THREE.Mesh(new THREE.CylinderGeometry(.03, .05, .45, 10), brass)); neck.position.set(GX + .32, 1.08, -(GD + .15)); neck.rotation.x = -.35;
    const horn = add(new THREE.Mesh(new THREE.LatheGeometry([[.03, 0], [.06, .2], [.14, .4], [.32, .6], [.42, .66]].map(([a, b]) => new THREE.Vector2(a, b)), 28), new THREE.MeshStandardMaterial({ color: "#c9a05a", metalness: .8, roughness: .3, side: THREE.DoubleSide }))); horn.position.set(GX + .32, 1.27, -(GD + .25)); horn.rotation.set(-.9, 0, .5);
    DECOR_BLOCKS.push([GX - .6, GX + .6, GD - .4, GD + .45]);
    // not musik yang melayang kalau lagi muter
    const notes = []; for (let k = 0; k < 5; k++) { const sp = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: cvTex(64, 64, g => { g.font = "44px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffe2a0"; g.fillText(k % 2 ? "♪" : "♫", 32, 36); }), transparent: true, depthWrite: false, opacity: 0 }))); sp.scale.set(.25, .25, 1); notes.push(sp); }
    A.notes = notes;
    // sofa + meja kopi + lampu lantai
    const sofa = new THREE.Group(); sofa.position.set(cx - 2.2, 0, -(cd + 2.9)); add(sofa);
    [[0, .3, 0, 2.2, .3, .9], [0, .68, -.36, 2.2, .6, .22], [-1.0, .48, 0, .26, .5, .9], [1.0, .48, 0, .26, .5, .9]].forEach(([x, y, z, a, b, c]) => { const m = new THREE.Mesh(RB2(a, b, c, .1), velvet); m.position.set(x, y, z); sofa.add(m); });
    DECOR_BLOCKS.push([cx - 3.4, cx - 1.0, cd + 2.4, cd + 3.4, .5]); PLATS.push({ i: -2, x: cx - 2.2, d: cd + 2.9, x0: cx - 2.2, d0: cd + 2.9, top: .45, th: .45, w: 2.2, dd: .9, g: null, mat: null, solid: true, stand: 0, back: 0, vx: 0, vd: 0 });
    A.sofa = { x: cx - 2.1, d: cd + 2.9 };
    // tempat duduk di ruang admin (arah hadap ikut kursinya)
    A.seats = [{ x: cx - 2.45, d: cd + 2.85, y: .42, dir: Math.PI, stand: [cx - .5, cd + 2.9], alt: [cx - 3.9, cd + 2.3] }, { x: cx - 1.75, d: cd + 2.85, y: .42, dir: Math.PI, stand: [cx - .5, cd + 2.9], alt: [cx - 3.9, cd + 2.3] },
      { x: DX, d: DD + .85, y: .44, dir: Math.PI, stand: [DX + .9, DD + 1.4], alt: [DX - .9, DD + 1.4] }];
    // bantal duduk di depan jendela buat merenung
    { const cu = add(new THREE.Mesh(new THREE.CylinderGeometry(.42, .45, .14, 24), new THREE.MeshStandardMaterial({ color: "#8d97a6", roughness: 1 }))); cu.position.set(cx - 2.3, .07, -(A.d2 - 1.45)); cu.scale.z = .85;
      A.win = { x: cx - 2.3, d: A.d2 - 1.45 }; A.seats.push({ x: cx - 2.3, d: A.d2 - 1.45, y: .06, dir: 0, reflect: true, stand: [cx - 2.3, A.d2 - 2.6], alt: [cx - 3.4, A.d2 - 2.2] }); }
    box(1.0, .06, .6, woodL, cx - 2.2, .42, cd + 1.7, 0, .02); [-1, 1].forEach(sg => box(.06, .38, .5, wood, cx - 2.2 + sg * .42, .2, cd + 1.7)); DECOR_BLOCKS.push([cx - 2.75, cx - 1.65, cd + 1.35, cd + 2.05]);
    const cup = add(new THREE.Mesh(new THREE.CylinderGeometry(.05, .04, .09, 12), paper)); cup.position.set(cx - 2.0, .5, -(cd + 1.7));
    const fpole = add(new THREE.Mesh(new THREE.CylinderGeometry(.02, .03, 1.6, 8), brass)); fpole.position.set(cx - 3.7, .8, -(cd + 3.1));
    const fsh = add(new THREE.Mesh(new THREE.CylinderGeometry(.18, .28, .3, 20, 1, true), new THREE.MeshStandardMaterial({ color: "#efe2c6", emissive: "#ffcf8a", emissiveIntensity: .5, side: THREE.DoubleSide }))); fsh.position.set(cx - 3.7, 1.65, -(cd + 3.1));
    const glowF = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(255,210,140,1)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .5 }))); glowF.scale.set(3, 3, 1); glowF.position.set(cx - 3.7, 1.5, -(cd + 3.1));
    // jendela palsu dengan langit malam + tirai
    const win = add(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshBasicMaterial({ map: cvTex(512, 320, (g, W2, H2) => { const gr = g.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, "#0d1033"); gr.addColorStop(1, "#2a2f66"); g.fillStyle = gr; g.fillRect(0, 0, W2, H2); for (let k = 0; k < 120; k++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .8 + .2})`; g.fillRect(Math.random() * W2, Math.random() * H2 * .8, 1.5, 1.5); } g.fillStyle = "#fff6d8"; g.beginPath(); g.arc(W2 * .75, H2 * .28, 26, 0, 7); g.fill(); g.fillStyle = "#2a2f66"; g.beginPath(); g.arc(W2 * .75 + 12, H2 * .28 - 6, 24, 0, 7); g.fill(); g.strokeStyle = "#5a3a26"; g.lineWidth = 14; g.strokeRect(0, 0, W2, H2); g.lineWidth = 8; g.beginPath(); g.moveTo(W2 / 2, 0); g.lineTo(W2 / 2, H2); g.moveTo(0, H2 / 2); g.lineTo(W2, H2 / 2); g.stroke(); }) })));
    win.position.set(cx - 1.5, 2.3, -(A.d2 - .02));
    [-1, 1].forEach(sg => { const c = add(new THREE.Mesh(new THREE.PlaneGeometry(.6, 2.2), new THREE.MeshStandardMaterial({ color: "#d8d2c8", roughness: 1, side: THREE.DoubleSide }))); c.position.set(cx - 1.5 + sg * 1.55, 2.1, -(A.d2 - .05)); });
    // papan nama di dinding
    const plq = add(new THREE.Mesh(new THREE.PlaneGeometry(2.2, .5), new THREE.MeshBasicMaterial({ map: cvTex(640, 146, (g, W2, H2) => { g.clearRect(0, 0, W2, H2); g.fillStyle = "rgba(255,255,255,.92)"; g.font = "300 74px Manrope, Helvetica, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("arsip casa", W2 / 2, H2 / 2); }), transparent: true })));
    plq.visible = false;
    // buku tamu di mimbar kecil dekat pintu
    { const LX = A.x1 + 1.5, LD = A.door - 2.6; const lec = new THREE.Group(); lec.position.set(LX, 0, -LD); lec.rotation.y = Math.PI / 2 + .5; add(lec);
      const post = new THREE.Mesh(new THREE.BoxGeometry(.16, 1.0, .16), wood); post.position.y = .5; lec.add(post); const foot = new THREE.Mesh(new THREE.BoxGeometry(.55, .05, .45), wood); foot.position.y = .025; lec.add(foot);
      const top = new THREE.Mesh(new THREE.BoxGeometry(.62, .04, .46), wood); top.position.y = 1.05; top.rotation.x = -.35; lec.add(top);
      const pages = new THREE.Mesh(new THREE.PlaneGeometry(.56, .38), new THREE.MeshStandardMaterial({ roughness: .9, map: cvTex(448, 304, g => { g.fillStyle = "#fbf6ea"; g.fillRect(0, 0, 448, 304); g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(222, 0, 4, 304);
        g.strokeStyle = "rgba(90,110,150,.25)"; g.lineWidth = 2; for (let y = 70; y < 300; y += 28) { g.beginPath(); g.moveTo(14, y); g.lineTo(210, y); g.moveTo(238, y); g.lineTo(434, y); g.stroke(); }
        g.fillStyle = "#3d4250"; g.font = "30px 'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive"; g.fillText("Buku Tamu", 30, 48); g.font = "18px 'Segoe Print', 'Comic Sans MS', cursive"; ["siapa aja", "yang mampir", "hari ini?"].forEach((t, k) => g.fillText(t, 250, 64 + k * 28)); }) }));
      pages.position.set(0, 1.075, 0); pages.rotation.x = -Math.PI / 2 - .35; lec.add(pages);
      const pen = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .16, 6), new THREE.MeshStandardMaterial({ color: "#2b2e35" })); pen.rotation.z = Math.PI / 2; pen.position.set(.12, 1.1, .05); lec.add(pen);
      DECOR_BLOCKS.push([LX - .35, LX + .35, LD - .35, LD + .35]); A.book = { x: LX, d: LD }; }
    { const DX = A.desk.x, DD = A.desk.d - 1.0;
    // spanduk "1 TAHUN CASA" yang setengah copot, nggak jadi dirayain
    { const word = "1 TAHUN CASA?".split(""), n = word.length, x0 = cx - 4.6, x1b = cx - .4, yTop = 3.5;
      const flagT = ch => cvTex(96, 128, (g, W2, H2) => { g.fillStyle = ["#c9b9d6", "#b9cbd9", "#d9c3b9", "#c4d3c0"][ch.charCodeAt(0) % 4]; g.beginPath(); g.moveTo(0, 0); g.lineTo(W2, 0); g.lineTo(W2 / 2, H2); g.closePath(); g.fill(); g.fillStyle = "#4a4f5a"; g.font = "800 46px Manrope, sans-serif"; g.textAlign = "center"; g.fillText(ch, W2 / 2, 54); });
      const pts = []; for (let k = 0; k < n; k++) { const t = k / (n - 1); if (t < .62) { const u = t / .62; pts.push([x0 + (x1b - x0) * .62 * u, yTop - Math.sin(u * Math.PI) * .28, 0]); } else { const u = (t - .62) / .38; pts.push([x0 + (x1b - x0) * .62 + u * .35, yTop - u * 1.75, 1]); } }
      for (let k = 0; k < n - 1; k++) { const [ax, ay] = pts[k], [bx, by] = pts[k + 1]; const L = Math.hypot(bx - ax, by - ay); const st2 = add(new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, L, 4), new THREE.MeshBasicMaterial({ color: "#d9cdb4" }))); st2.position.set((ax + bx) / 2, (ay + by) / 2, -(A.d1 + .05)); st2.rotation.z = Math.atan2(by - ay, bx - ax) - Math.PI / 2; }
      pts.forEach(([x, y, hang], k) => { if (word[k] === " ") return; const f = add(new THREE.Mesh(new THREE.PlaneGeometry(.3, .4), new THREE.MeshStandardMaterial({ map: flagT(word[k]), transparent: true, roughness: 1, side: THREE.DoubleSide }))); f.position.set(x, y - .2, -(A.d1 + .06)); f.rotation.y = Math.PI; f.rotation.z = hang ? .5 + k * .08 : (k % 2 ? .05 : -.05); const z0 = f.rotation.z; ANIM.push(t => { if (ADM_G.visible) f.rotation.z = z0 + Math.sin(t * .8 + k) * .03; }); });
      // satu bendera udah jatuh ke lantai
      const fl = add(new THREE.Mesh(new THREE.PlaneGeometry(.3, .4), new THREE.MeshStandardMaterial({ map: flagT("!"), transparent: true, roughness: 1 }))); fl.rotation.set(-Math.PI / 2, 0, .9); fl.position.set(x0 + (x1b - x0) * .62 + .6, .012, -(A.d1 + .6)); }
    // sticky note di dinding atas meja, makin lama makin pudar
    { const notes = [["mabar jumat jam 9!!", "#fff2a8", 1], ["jgn lupa ajak semua", "#ffd6e0", .85], ["ulang tahun Casa 14.02", "#d6ecff", .75], ["kangen kalian", "#e3f7d4", .6], ["...", "#fff2a8", .45]];
      notes.forEach(([t, c, a], k) => { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(.26, .26), new THREE.MeshStandardMaterial({ transparent: true, opacity: a, roughness: 1, map: cvTex(160, 160, (g, W2, H2) => { g.fillStyle = c; g.fillRect(0, 0, W2, H2); g.fillStyle = "rgba(0,0,0,.08)"; g.fillRect(0, 0, W2, 18); g.fillStyle = "#3d4250"; g.font = "26px 'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive"; const words = t.split(" "); let line = "", y = 52; words.forEach(w => { if ((line + w).length > 11) { g.fillText(line, 12, y); line = ""; y += 32; } line += w + " "; }); g.fillText(line, 12, y); }) })));
        m.position.set(DX - .9 + k * .36, 1.45 + (k % 2) * .3, -(A.d1 + .03)); m.rotation.set(0, Math.PI, (k - 2) * .07); });
      const fallen = add(new THREE.Mesh(new THREE.PlaneGeometry(.26, .26), new THREE.MeshStandardMaterial({ color: "#ffd6e0", roughness: 1 }))); fallen.rotation.set(-Math.PI / 2, 0, .6); fallen.position.set(DX - 1.5, .011, -(A.d1 + .9)); }
    // gantungan jaket: cuma satu hoodie yang masih dipakai, sisanya kosong
    { const HX0 = A.x1 + 1.0, HY = 1.95; box(2.6, .1, .05, wood, HX0 + 1.3, HY, A.d1 + .04); DECOR_BLOCKS.push([A.x1, HX0 + 2.7, A.d1, A.d1 + .5]);
      for (let k = 0; k < 6; k++) { const px = HX0 + .25 + k * .42; const peg = add(new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .14, 6), brass)); peg.rotation.x = Math.PI / 2; peg.position.set(px, HY, -(A.d1 + .11));
        const tag = add(new THREE.Mesh(new THREE.PlaneGeometry(.1, .06), new THREE.MeshStandardMaterial({ color: k === 1 ? "#fbf7ee" : "#d8d2c4", roughness: 1 }))); tag.position.set(px, HY - .1, -(A.d1 + .075)); tag.rotation.set(0, Math.PI, (k % 2 ? .2 : -.15));
        if (k === 1 || k === 4) { const col = k === 1 ? "#5d6574" : "#8a7f9a"; const hm = new THREE.MeshStandardMaterial({ color: col, roughness: 1 });
          const body = add(new THREE.Mesh(RB2(.42, .58, .12, .06), hm)); body.position.set(px, HY - .38, -(A.d1 + .14)); body.rotation.z = k === 4 ? .04 : -.03;
          const hood = add(new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), hm)); hood.position.set(px, HY - .06, -(A.d1 + .14)); hood.rotation.x = Math.PI;
          [-1, 1].forEach(sg => { const sl = add(new THREE.Mesh(RB2(.1, .5, .1, .04), hm)); sl.position.set(px + sg * .24, HY - .42, -(A.d1 + .14)); sl.rotation.z = sg * .08; }); } } }
    // tanaman yang udah layu di pojok, daunnya rontok
    { const PX = A.x1 + .55, PD = A.d1 + 2.3; const pot = add(new THREE.Mesh(new THREE.CylinderGeometry(.22, .17, .38, 18), new THREE.MeshStandardMaterial({ color: "#b98d6e", roughness: .9 }))); pot.position.set(PX, .19, -PD);
      const soil = add(new THREE.Mesh(new THREE.CircleGeometry(.2, 16), new THREE.MeshStandardMaterial({ color: "#4a3a2c", roughness: 1 }))); soil.rotation.x = -Math.PI / 2; soil.position.set(PX, .37, -PD);
      const stemM = new THREE.MeshStandardMaterial({ color: "#7d6a48", roughness: 1 }), leafM = new THREE.MeshStandardMaterial({ color: "#9c8a5a", roughness: 1, side: THREE.DoubleSide });
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; const g = new THREE.Group(); g.position.set(PX, .37, -PD); g.rotation.set(Math.cos(a) * .5, a, Math.sin(a) * .5 + .3); add(g); const sm = new THREE.Mesh(new THREE.CylinderGeometry(.008, .012, .6, 4), stemM); sm.position.y = .3; g.add(sm);
        const lf = new THREE.Mesh(new THREE.PlaneGeometry(.12, .2), leafM); lf.position.set(.04, .55, 0); lf.rotation.z = 1.3; g.add(lf); }
      for (let k = 0; k < 6; k++) { const lf = add(new THREE.Mesh(new THREE.PlaneGeometry(.1, .16), leafM)); lf.rotation.set(-Math.PI / 2, 0, k * 1.1); lf.position.set(PX + Math.cos(k * 2.1) * (.35 + k * .05), .012, -(PD + Math.sin(k * 2.1) * (.35 + k * .05))); }
      DECOR_BLOCKS.push([PX - .3, PX + .3, PD - .3, PD + .3]); }
    // dua mug di meja: satu kopi dingin, satu nggak pernah dipakai
    { [[DX + .85, DD - .25, "#e8e2d6", true], [DX + .5, DD - .32, "#9aa7b8", false]].forEach(([x, d, c, full]) => { const mm = new THREE.MeshStandardMaterial({ color: c, roughness: .5 }); const mug = add(new THREE.Mesh(new THREE.CylinderGeometry(.05, .045, .11, 16, 1, true), mm)); mug.position.set(x, .875, -d);
        const bot = add(new THREE.Mesh(new THREE.CircleGeometry(.045, 12), mm)); bot.rotation.x = -Math.PI / 2; bot.position.set(x, .822, -d); const hd = add(new THREE.Mesh(new THREE.TorusGeometry(.03, .008, 6, 12, Math.PI), mm)); hd.position.set(x + .05, .875, -d); hd.rotation.z = -Math.PI / 2;
        if (full) { const cf = add(new THREE.Mesh(new THREE.CircleGeometry(.046, 14), new THREE.MeshStandardMaterial({ color: "#3a2a1e", roughness: .2 }))); cf.rotation.x = -Math.PI / 2; cf.position.set(x, .9, -d); } }); }
    // kardus "kenangan" bertumpuk, satu masih kebuka
    { const KX = A.x2 - 4.6, KD = A.d2 - .6; const cb = new THREE.MeshStandardMaterial({ color: "#b58f63", roughness: .95 });
      const label = t => new THREE.MeshStandardMaterial({ roughness: .95, map: cvTex(200, 140, (g, W2, H2) => { g.fillStyle = "#b58f63"; g.fillRect(0, 0, W2, H2); g.fillStyle = "#c9a47a"; g.fillRect(0, 60, W2, 16); g.fillStyle = "#3d3428"; g.font = "28px 'Segoe Print', 'Comic Sans MS', cursive"; g.textAlign = "center"; g.fillText(t, W2 / 2, 118); }) });
      [[0, .22, 0, .6, .44, .45, "mabar 2026"], [.05, .62, .02, .5, .36, .4, "foto2"], [.75, .2, .15, .55, .4, .42, "kenangan"]].forEach(([x, y, d, a, b, c, t]) => { const m = add(new THREE.Mesh(new THREE.BoxGeometry(a, b, c), [cb, cb, cb, cb, cb, label(t)])); m.position.set(KX + x, y, -(KD - d)); m.rotation.y = Math.PI + (x ? .15 : -.05); });
      const flap = add(new THREE.Mesh(new THREE.PlaneGeometry(.55, .2), new THREE.MeshStandardMaterial({ color: "#a88459", side: THREE.DoubleSide }))); flap.position.set(KX + .75, .45, -(KD - .4)); flap.rotation.x = -.6;
      DECOR_BLOCKS.push([KX - .4, KX + 1.1, KD - .5, A.d2]); }
    }
    // lampu gantung
    const pend = add(new THREE.Mesh(new THREE.CylinderGeometry(.25, .45, .35, 24, 1, true), new THREE.MeshStandardMaterial({ color: "#2b2e35", emissive: "#ffcf8a", emissiveIntensity: .15, side: THREE.DoubleSide }))); pend.position.set(cx, 4.1, -cd);
    const pg2 = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(255,214,150,1)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .45 }))); pg2.scale.set(4, 4, 1); pg2.position.set(cx, 3.8, -cd);
    ANIM.push((t, dt) => { if (!ADM_G.visible || st.x < HALL_W / 2 - 4) return; const on = !!A.playing; A.plat.rotation.y += dt * (on ? 3.5 : 0); A.lbl.rotation.y = A.plat.rotation.y;
      A.notes.forEach((n, k) => { const ph = (t * .4 + k / 5) % 1; n.position.set(GX + .32 + Math.sin(t + k) * .3, 1.5 + ph * 1.4, -(GD + .4 + Math.cos(t * .7 + k) * .2)); n.material.opacity = on ? Math.sin(Math.PI * ph) * .9 : 0; });
      glowD.material.opacity = .5 + Math.sin(t * 2.3) * .05; });
  }
  // suasana sedih di ruang admin: foto kenangan, hujan di jendela, lilin, barang-barang yang ditinggal
  { const A = ADM, cx = (A.x1 + A.x2) / 2, cd = (A.d1 + A.d2) / 2; const add = o => { ADM_G.add(o); return o; }; A.frames = [];
    const frameW = new THREE.MeshStandardMaterial({ color: "#1f2228", roughness: .5 }), gold = new THREE.MeshStandardMaterial({ color: "#d6bc98", roughness: .55 });
    const photo = (x, y, d, ry, w, h, gm = frameW, tilt = 0) => { const g = new THREE.Group(); g.position.set(x, y, -d); g.rotation.set(0, ry, tilt); add(g);
      const fr = new THREE.Mesh(new THREE.BoxGeometry(w + .12, h + .12, .05), gm); g.add(fr); const mat = new THREE.Mesh(new THREE.PlaneGeometry(w + .02, h + .02), new THREE.MeshStandardMaterial({ color: "#efe6d4", roughness: 1 })); mat.position.z = .027; g.add(mat);
      const ph = new THREE.Mesh(new THREE.PlaneGeometry(w - .08, h - .08), new THREE.MeshStandardMaterial({ color: "#8d8a86", roughness: .8 })); ph.position.z = .03; g.add(ph); ph.userData.ar = (w - .08) / (h - .08); A.frames.push(ph); return g; };
    // dinding kiri (sebelah pintu) & dinding samping: foto-foto berbingkai
    photo(A.x1 + .04, 2.25, A.d1 + 2.0, Math.PI / 2, .9, 1.15, gold); photo(A.x1 + .04, 2.05, A.d2 - 2.1, Math.PI / 2, 1.1, .8);
    photo(cx - 3.4, 2.3, A.d1 + .04, Math.PI, .8, 1.0, frameW, .03); photo(cx - 2.1, 2.55, A.d1 + .04, Math.PI, .65, .5, gold, -.04); photo(cx - 2.1, 1.85, A.d1 + .04, Math.PI, .65, .5, frameW, .02);
    photo(cx + 3.6, 2.2, A.d2 - .04, 0, .85, 1.05, gold, -.02); photo(cx + 2.3, 2.35, A.d2 - .04, 0, .6, .75, frameW, .05);
    // foto kecil berdiri di meja, satu ketelungkup
    { const DX = A.desk.x, DD = A.desk.d - 1.0; const g = photo(DX + .62, .94, DD + .12, Math.PI + .3, .26, .32, gold); g.rotation.x = -.18;
      const fd = add(new THREE.Mesh(new THREE.BoxGeometry(.3, .02, .36), frameW)); fd.position.set(DX - .3, .83, -(DD + .2)); fd.rotation.y = .4; }
    // tali polaroid di atas sofa + lampu kerlip
    { const y0 = 2.55, d0 = cd + 3.9, n = 9; const line = add(new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 4.6, 4), new THREE.MeshBasicMaterial({ color: "#d9cdb4" }))); line.rotation.z = Math.PI / 2; line.position.set(cx - 2.2, y0 + .18, -(d0 + .3));
      for (let k = 0; k < n; k++) { const x = cx - 4.3 + k * .52, sag = Math.sin(k / (n - 1) * Math.PI) * .18; const g = new THREE.Group(); g.position.set(x, y0 - sag, -(d0 + .28)); g.rotation.set(0, 0, (k % 2 ? .1 : -.08)); add(g);
        g.position.y += .2; const hang = new THREE.Group(); hang.position.y = -.2; g.add(hang); const z0 = g.rotation.z, ph0 = k * 1.7;
        ANIM.push(t => { if (!ADM_G.visible) return; g.rotation.z = z0 + Math.sin(t * .9 + ph0) * .05; g.rotation.x = Math.sin(t * .7 + ph0 * .6) * .06; });
        if (k === 2 || k === 5 || k === 7) { const pin = new THREE.Mesh(new THREE.BoxGeometry(.03, .06, .015), new THREE.MeshStandardMaterial({ color: "#c9a35c" })); pin.position.set(0, .2, .01); hang.add(pin);
          if (k === 5) { const fg = new THREE.Group(); fg.position.set(x + .2, .012, -(d0 - .5)); fg.rotation.set(-Math.PI / 2, 0, .7); add(fg); fg.add(new THREE.Mesh(new THREE.PlaneGeometry(.34, .4), new THREE.MeshStandardMaterial({ color: "#efe9dc", roughness: 1 }))); const bk = new THREE.Mesh(new THREE.PlaneGeometry(.3, .3), new THREE.MeshStandardMaterial({ roughness: 1, map: cvTex(128, 128, g2 => { g2.fillStyle = "#efe9dc"; g2.fillRect(0, 0, 128, 128); g2.fillStyle = "#6a6f7a"; g2.font = "15px 'Segoe Print', 'Comic Sans MS', cursive"; g2.fillText("yg ini", 30, 56); g2.fillText("dulu paling rame", 8, 80); }) })); bk.position.z = .002; fg.add(bk); }
          continue; }
        const card = new THREE.Mesh(new THREE.PlaneGeometry(.34, .4), new THREE.MeshStandardMaterial({ color: "#fbf7ee", roughness: 1, side: THREE.DoubleSide })); hang.add(card);
        const ph = new THREE.Mesh(new THREE.PlaneGeometry(.29, .28), new THREE.MeshStandardMaterial({ color: "#8d8a86", roughness: .8 })); ph.position.set(0, .035, .002); ph.userData.ar = .29 / .28; hang.add(ph); A.frames.push(ph);
        const pin = new THREE.Mesh(new THREE.BoxGeometry(.03, .06, .015), new THREE.MeshStandardMaterial({ color: "#c9a35c" })); pin.position.set(0, .2, .01); hang.add(pin); }
      const fairy = add(new THREE.InstancedMesh(new THREE.SphereGeometry(.025, 6, 5), new THREE.MeshBasicMaterial({ color: "#ffd9a0" }), 22)); for (let k = 0; k < 22; k++) { const t = k / 21; M.makeTranslation(cx - 4.5 + t * 4.6, y0 + .14 - Math.sin(t * Math.PI) * .2 + (k % 2) * .03, -(d0 + .32)); fairy.setMatrixAt(k, M); } A.fairy = fairy; }
    // kotak kenangan di lantai dengan foto berserakan
    { const bx = cx - .4, bd = cd - 2.6; const boxM = new THREE.MeshStandardMaterial({ color: "#a8845c", roughness: .8 });
      [[0, .16, 0, .7, .32, .5]].forEach(([x, y, z, a, b, c]) => { const m = add(new THREE.Mesh(new THREE.BoxGeometry(a, b, c), boxM)); m.position.set(bx + x, y, -(bd + z)); m.rotation.y = .3; });
      const lid = add(new THREE.Mesh(new THREE.BoxGeometry(.74, .05, .54), boxM)); lid.position.set(bx + .65, .025, -(bd - .2)); lid.rotation.y = -.5;
      for (let k = 0; k < 5; k++) { const g = new THREE.Group(); g.position.set(bx - .4 + k * .25, .012 + k * .002, -(bd + .45 + (k % 2) * .15)); g.rotation.set(-Math.PI / 2, 0, (k - 2) * .45); add(g);
        const card = new THREE.Mesh(new THREE.PlaneGeometry(.22, .26), new THREE.MeshStandardMaterial({ color: "#fbf7ee", roughness: 1 })); g.add(card); const ph = new THREE.Mesh(new THREE.PlaneGeometry(.19, .18), new THREE.MeshStandardMaterial({ color: "#8d8a86" })); ph.position.set(0, .02, .002); ph.userData.ar = .19 / .18; g.add(ph); A.frames.push(ph); }
      DECOR_BLOCKS.push([bx - .45, bx + .45, bd - .35, bd + .35]); }
    // kertas diremas & amplop yang nggak jadi dikirim
    { const pm = new THREE.MeshStandardMaterial({ color: "#efe8da", roughness: 1, flatShading: true }); [[A.desk.x - 1.3, A.desk.d - .2], [A.desk.x + 1.2, A.desk.d + .3], [A.desk.x - .6, A.desk.d + .6], [cx - .9, cd + .2]].forEach(([x, d], k) => { const m = add(new THREE.Mesh(new THREE.IcosahedronGeometry(.08 + (k % 2) * .02, 0), pm)); m.position.set(x, .08, -d); m.rotation.set(k, k * 2, 0); });
      const env = add(new THREE.Mesh(new THREE.PlaneGeometry(.32, .2), new THREE.MeshStandardMaterial({ color: "#f3ead8", roughness: .9 }))); env.rotation.set(-Math.PI / 2, 0, .5); env.position.set(cx + .6, .012, -(cd - .9));
      const seal = add(new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .006, 12), new THREE.MeshStandardMaterial({ color: "#8a1c2a" }))); seal.position.set(cx + .6, .016, -(cd - .9)); }
    // vas bunga layu + teh dingin + kotak tisu di meja kopi
    { const tx = cx - 2.2, td = cd + 1.7; const vase = add(new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.07, .02], [.09, .12], [.05, .22], [.06, .26]].map(([a, b]) => new THREE.Vector2(a, b)), 16), new THREE.MeshStandardMaterial({ color: "#7d9aa8", roughness: .2, metalness: .1 }))); vase.position.set(tx + .3, .45, -td);
      for (let k = 0; k < 4; k++) { const st2 = add(new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .35, 4), new THREE.MeshStandardMaterial({ color: "#6b7a4a" }))); st2.position.set(tx + .3 + (k - 1.5) * .03, .82, -td); st2.rotation.z = (k - 1.5) * .35; const hd = add(new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), new THREE.MeshStandardMaterial({ color: "#8c5a6a", roughness: .9 }))); hd.position.set(tx + .3 + (k - 1.5) * .12, .9 - Math.abs(k - 1.5) * .12, -td); }
      [[tx + .3 + .02, .48], [tx + .3 - .14, .47]].forEach(([x, y], k) => { const pt = add(new THREE.Mesh(new THREE.PlaneGeometry(.04, .03), new THREE.MeshStandardMaterial({ color: "#8c5a6a", side: THREE.DoubleSide }))); pt.rotation.x = -Math.PI / 2; pt.position.set(x, y, -(td + .12 + k * .05)); });
      const tb = add(new THREE.Mesh(new THREE.BoxGeometry(.22, .1, .12), new THREE.MeshStandardMaterial({ color: "#e9e4f0", roughness: .8 }))); tb.position.set(tx - .3, .5, -td); const tis = add(new THREE.Mesh(new THREE.ConeGeometry(.04, .08, 5), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1 }))); tis.position.set(tx - .3, .58, -td); }
    // selimut terlipat di lengan sofa
    { const bm = new THREE.MeshStandardMaterial({ color: "#9aa7b8", roughness: 1 }); [0, 1, 2].forEach(k => { const f = add(new THREE.Mesh(new RoundedBoxGeometry(.5, .06, .7, 3, .03), bm)); f.position.set(cx - 1.2, .64 + k * .055, -(cd + 2.85)); f.rotation.y = .08 * (k - 1); }); }
    // lilin (di meja & lantai dekat jendela)
    { const wax = new THREE.MeshStandardMaterial({ color: "#f4ecdc", roughness: .7 }); const flames = [];
      [[A.desk.x + .9, .82, A.desk.d - 1.2, .14], [A.desk.x + .78, .82, A.desk.d - 1.05, .09], [cx - 1.0, 0, A.d2 - .6, .22], [cx - .75, 0, A.d2 - .5, .14], [cx - 2.0, 0, A.d2 - .55, .18]].forEach(([x, y, d, h]) => { const c = add(new THREE.Mesh(new THREE.CylinderGeometry(.04, .045, h, 12), wax)); c.position.set(x, y + h / 2, -d);
        const f = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(255,190,100,1)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); f.position.set(x, y + h + .05, -d); f.scale.set(.14, .22, 1); flames.push(f);
        const halo = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(255,170,90,1)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .35 }))); halo.position.copy(f.position); halo.scale.set(.9, .9, 1); flames.push(halo); });
      A.flames = flames; }
    // hujan di kaca jendela + cahaya bulan biru di lantai
    { const rainT = cvTex(256, 256, (g, w) => { g.clearRect(0, 0, w, w); for (let k = 0; k < 90; k++) { const x = Math.random() * w, y = Math.random() * w, l = 8 + Math.random() * 18; g.strokeStyle = `rgba(200,220,255,${.25 + Math.random() * .35})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y + l); g.stroke(); }
        for (let k = 0; k < 40; k++) { g.fillStyle = "rgba(210,230,255,.35)"; g.beginPath(); g.arc(Math.random() * w, Math.random() * w, 1.5 + Math.random() * 2.5, 0, 7); g.fill(); } }, [2, 1.3]);
      const rain = add(new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.5), new THREE.MeshBasicMaterial({ map: rainT, transparent: true, depthWrite: false }))); rain.position.set(cx - 1.5, 2.3, -(A.d2 - .04)); A.rainT = rainT;
      const beam = add(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.2), new THREE.MeshBasicMaterial({ map: glowTexture("rgba(150,180,255,1)"), transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending }))); beam.rotation.x = -Math.PI / 2; beam.position.set(cx - 1.5, .02, -(A.d2 - 2.3)); }
    ANIM.push((t, dt) => { if (!ADM_G.visible || st.x < HALL_W / 2 - 4) return; if (A.rainT) A.rainT.offset.y -= dt * .45;
      if (A.flames) A.flames.forEach((f, k) => { const fl = .85 + Math.sin(t * 9 + k * 1.7) * .08 + Math.sin(t * 23 + k) * .05; if (k % 2) f.material.opacity = .3 * fl; else f.scale.set(.14 * fl, .22 * (2 - fl), 1); });
      if (A.fairy) A.fairy.material.color.setHSL(.09, .9, .7 + Math.sin(t * 1.3) * .08); });
  }
  // cerita ruangan: dulu sering mabar bareng, sekarang jarang, padahal orang-orangnya masih ada
  { const A = ADM, cx = (A.x1 + A.x2) / 2, cd = (A.d1 + A.d2) / 2; const add = o => { ADM_G.add(o); return o; };
    const RB3 = (x, y, z, r = .04) => new RoundedBoxGeometry(x, y, z, 3, Math.max(.005, Math.min(r, x / 2 - .002, y / 2 - .002, z / 2 - .002)));
    const dark = new THREE.MeshStandardMaterial({ color: "#23262d", roughness: .45 }), oak = new THREE.MeshStandardMaterial({ color: "#c7a37c", roughness: .5 });
    // pojok game: rak TV + TV yang nampilin lobi kosong
    const TX = A.x1 + .45, TD = A.d2 - 3.2;
    { const st0 = add(new THREE.Mesh(RB3(.5, .45, 2.2, .03), oak)); st0.position.set(TX, .225, -TD);
      const tv = add(new THREE.Mesh(RB3(.08, .95, 1.65, .02), dark)); tv.position.set(TX + .02, 1.0, -TD);
      const scr = add(new THREE.Mesh(new THREE.PlaneGeometry(1.56, .86), new THREE.MeshBasicMaterial({ map: cvTex(640, 352, (g, W2, H2) => { const gr = g.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, "#1b2238"); gr.addColorStop(1, "#0e1220"); g.fillStyle = gr; g.fillRect(0, 0, W2, H2);
          g.fillStyle = "#8fa4c8"; g.font = "700 22px Manrope, sans-serif"; g.fillText("LOBI · CASA", 28, 42); g.fillStyle = "#ffffff"; g.font = "800 34px Manrope, sans-serif"; g.fillText("Menunggu pemain…", 28, 92);
          for (let k = 0; k < 8; k++) { const x = 28 + (k % 4) * 148, y = 128 + Math.floor(k / 4) * 92; g.fillStyle = k === 0 ? "rgba(143,214,182,.25)" : "rgba(255,255,255,.06)"; g.beginPath(); rrect(g, x, y, 136, 76, 12); g.fill(); g.strokeStyle = k === 0 ? "#8fd6b6" : "rgba(255,255,255,.15)"; g.setLineDash(k === 0 ? [] : [6, 6]); g.lineWidth = 2; g.stroke(); g.setLineDash([]);
            g.fillStyle = k === 0 ? "#ffffff" : "rgba(255,255,255,.35)"; g.font = "700 18px Manrope, sans-serif"; g.fillText(k === 0 ? "🐧 kamu" : "kosong", x + 16, y + 44); }
          g.fillStyle = "#ffd36b"; g.font = "800 26px Manrope, sans-serif"; g.textAlign = "right"; g.fillText("1/8", W2 - 28, 92); g.fillStyle = "rgba(255,255,255,.45)"; g.font = "600 16px Manrope, sans-serif"; g.fillText("terakhir main bareng: 4 bulan lalu", W2 - 28, H2 - 20); }) })));
      scr.position.set(TX + .065, 1.0, -TD); scr.rotation.y = Math.PI / 2; A.tvScr = scr;
      const tvGlow = add(new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.6), new THREE.MeshBasicMaterial({ map: glowTexture("rgba(120,150,230,1)"), transparent: true, opacity: .2, depthWrite: false, blending: THREE.AdditiveBlending }))); tvGlow.rotation.x = -Math.PI / 2; tvGlow.position.set(TX + 1.6, .02, -TD); A.tvGlow = tvGlow;
      DECOR_BLOCKS.push([A.x1, TX + .35, TD - 1.15, TD + 1.15]);
      // beanbag melingkar menghadap TV, kosong semua
      [["#8d97a6", 1.7, -1.0], ["#a89a8a", 2.1, 0], ["#7f8f86", 1.7, 1.0], ["#9a8fa6", 2.6, -1.6]].forEach(([c, ox, od], k) => { const r = .5; const b = add(new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshStandardMaterial({ color: c, roughness: 1 }))); b.scale.set(1, .55, 1); b.position.set(TX + ox, r * .45, -(TD + od));
        const dent = add(new THREE.Mesh(new THREE.SphereGeometry(r * .62, 16, 10), new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(.85), roughness: 1 }))); dent.scale.set(1, .25, 1); dent.position.set(TX + ox - .05, r * .62, -(TD + od)); DECOR_BLOCKS.push([TX + ox - .4, TX + ox + .4, TD + od - .4, TD + od + .4]);
        (A.seats = A.seats || []).push({ x: TX + ox, d: TD + od, y: .3, dir: -Math.PI / 2, stand: [TX + ox + .8, TD + od], alt: [TX + ox + .8, TD + od + .8] }); });
      // stik game berdebu di lantai
      const pad = (x, d, ry, col) => { const g = new THREE.Group(); g.position.set(x, .04, -d); g.rotation.y = ry; add(g); const m = new THREE.MeshStandardMaterial({ color: col, roughness: .7 });
        const body = new THREE.Mesh(RB3(.26, .05, .13, .025), m); g.add(body); [-1, 1].forEach(sg => { const h = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), m); h.scale.set(1, .5, 1.3); h.position.set(sg * .11, -.005, .05); g.add(h); const st1 = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .02, 10), dark); st1.position.set(sg * .05, .035, .0); g.add(st1); });
        const dust = new THREE.Mesh(new THREE.PlaneGeometry(.24, .11), new THREE.MeshBasicMaterial({ color: "#d8d4cc", transparent: true, opacity: .35, depthWrite: false })); dust.rotation.x = -Math.PI / 2; dust.position.y = .028; g.add(dust); };
      pad(TX + 1.1, TD - .4, .4, "#3a3d45"); pad(TX + 1.35, TD + .5, -.3, "#e8e6e2"); pad(TX + 2.0, TD - 1.0, 1.2, "#3a3d45"); pad(TX + 2.55, TD + .3, 2.6, "#c9cdd6");
      const cable = add(new THREE.Mesh(new THREE.TorusGeometry(.14, .012, 6, 24), dark)); cable.rotation.x = -Math.PI / 2; cable.position.set(TX + .75, .015, -(TD + .9));
      const hs = add(new THREE.Mesh(new THREE.TorusGeometry(.12, .025, 8, 20, Math.PI), dark)); hs.position.set(TX + .1, .55, -(TD - .8)); hs.rotation.set(0, Math.PI / 2, 0); }
    // kalender "mabar": awal tahun penuh tanda, makin ke sini makin kosong
    { const cal = add(new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.25), new THREE.MeshStandardMaterial({ map: cvTex(400, 500, (g, W2, H2) => { g.fillStyle = "#f6f4ef"; g.fillRect(0, 0, W2, H2); g.fillStyle = "#2b2e35"; g.font = "800 30px Manrope, sans-serif"; g.textAlign = "center"; g.fillText("jadwal mabar", W2 / 2, 46);
        const bl = ["Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des", "Jan"], marks = [10, 9, 8, 7, 6, 4, 3, 2, 1, 1, 0, 0];
        bl.forEach((m, k) => { const x = 22 + (k % 3) * 124, y = 72 + Math.floor(k / 3) * 104; g.strokeStyle = "rgba(0,0,0,.12)"; g.lineWidth = 2; g.strokeRect(x, y, 112, 94); g.fillStyle = "#6a7180"; g.font = "700 18px Manrope, sans-serif"; g.textAlign = "left"; g.fillText(m, x + 8, y + 22); if (k === 0) { g.fillStyle = "#d1495b"; g.font = "600 13px Manrope, sans-serif"; g.fillText("awal Casa ♡", x + 44, y + 22); } if (k === 11) { g.fillStyle = "rgba(0,0,0,.35)"; g.font = "italic 600 26px Georgia, serif"; g.fillText("?", x + 50, y + 66); }
          for (let q = 0; q < marks[k]; q++) { g.strokeStyle = "#d1495b"; g.lineWidth = 3; g.beginPath(); g.arc(x + 18 + (q % 5) * 20, y + 44 + Math.floor(q / 5) * 26, 8, 0, 7); g.stroke(); } });
        g.fillStyle = "#d1495b"; g.font = "italic 600 20px Georgia, serif"; g.textAlign = "center"; g.fillText("kapan lagi ya?", W2 * .78, H2 - 22); }), roughness: .9 })));
      cal.position.set(A.x1 + .03, 2.0, -(TD - 2.2)); cal.rotation.y = Math.PI / 2; }
    // HP di meja kopi: grup rame yang online, tapi ajakan mabar nggak dibales
    { const ph = add(new THREE.Mesh(RB3(.16, .012, .32, .02), dark)); ph.position.set(cx - 2.45, .47, -(cd + 1.6)); ph.rotation.y = .5;
      const sc = add(new THREE.Mesh(new THREE.PlaneGeometry(.145, .3), new THREE.MeshBasicMaterial({ map: cvTex(150, 310, (g, W2, H2) => { g.fillStyle = "#101418"; g.fillRect(0, 0, W2, H2); g.fillStyle = "#1f262d"; g.fillRect(0, 0, W2, 44); g.fillStyle = "#fff"; g.font = "700 13px Manrope, sans-serif"; g.fillText("Casa 🐧", 10, 20); g.fillStyle = "#3ddc84"; g.font = "600 10px Manrope, sans-serif"; g.fillText("● 23 online", 10, 36);
          g.fillStyle = "#2f6f5a"; g.beginPath(); rrect(g, 36, 220, 104, 40, 10); g.fill(); g.fillStyle = "#fff"; g.font = "600 11px Manrope, sans-serif"; g.fillText("ada yg mau mabar", 44, 236); g.fillText("malem ini? 🥺", 44, 252); g.fillStyle = "rgba(255,255,255,.5)"; g.font = "600 9px Manrope, sans-serif"; g.fillText("dibaca 18", 92, 274); }) })));
      sc.rotation.set(-Math.PI / 2, 0, .5); sc.position.set(cx - 2.45, .478, -(cd + 1.6)); const gl = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(120,200,170,1)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .3 }))); gl.scale.set(.7, .7, 1); gl.position.set(cx - 2.45, .55, -(cd + 1.6)); }
    // boneka "anak-anak Casa": masih ada, tapi duduk sendiri-sendiri, sibuk sama HP masing-masing
    { const sitAlone = (x, y, d, ry, sc) => { const p = makePenguin("#2c2e3a"); p.root.position.set(x, y, -d); p.root.rotation.y = ry; p.root.scale.setScalar(sc); p.footL.position.set(-.13, .1, .3); p.footR.position.set(.13, .1, .3); p.body.rotation.x = .12; p.head.rotation.x = .38; p.flipL.rotation.set(-1.2, 0, -.15); p.flipR.rotation.set(-1.2, 0, .15);
        const phn = new THREE.Mesh(new THREE.BoxGeometry(.1, .17, .015), dark); phn.position.set(0, .5, .36); phn.rotation.x = -.9; p.body.add(phn); const glow = new THREE.Mesh(new THREE.PlaneGeometry(.085, .15), new THREE.MeshBasicMaterial({ color: "#bfe3ff" })); glow.position.set(0, .5, .37); glow.rotation.x = -.9 - Math.PI; p.body.add(glow);
        const lt = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(170,210,255,1)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .35 })); lt.scale.set(.5, .5, 1); lt.position.set(0, .62, .3); p.body.add(lt); add(p.root); return p; };
      sitAlone(cx - 3.0, .44, cd + 2.9, 0, .78);            // ujung sofa
      sitAlone(A.x2 - .9, 0, A.d1 + 3.2, -Math.PI / 2 - .4, .72); // pojok dekat rak
      sitAlone(cx + .2, 0, A.d2 - .9, Math.PI * .9, .7);    // di bawah jendela, ngadep hujan
      sitAlone(TX + 3.3, 0, TD + 2.4, -2.2, .7);             // jauh dari beanbag
      DECOR_BLOCKS.push([A.x2 - 1.3, A.x2 - .5, A.d1 + 2.8, A.d1 + 3.6], [cx - .2, cx + .6, A.d2 - 1.3, A.d2 - .5], [TX + 2.9, TX + 3.7, TD + 2.0, TD + 2.8]); }
    ANIM.push(t => { if (!ADM_G.visible || st.x < HALL_W / 2 - 4) return; if (A.tvGlow) A.tvGlow.material.opacity = .17 + Math.sin(t * 1.4) * .03; });
  }
  // déjà vu: bayangan kenangan waktu dulu masih rame main bareng
  { const A = ADM, cx = (A.x1 + A.x2) / 2, cd = (A.d1 + A.d2) / 2; const add = o => { ADM_G.add(o); return o; };
    const TX = A.x1 + .45, TD = A.d2 - 3.2; const ghosts = [];
    const ghostMat = () => new THREE.MeshBasicMaterial({ color: "#bcd4ff", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    [[1.7, -1.0, -Math.PI / 2 - .3], [2.1, 0, -Math.PI / 2], [1.7, 1.0, -Math.PI / 2 + .3], [2.6, -1.6, -Math.PI / 2 - .5]].forEach(([ox, od, ry], k) => {
      const p = makePenguin(); const m = ghostMat(); p.root.traverse(o => { if (o.isMesh) { o.material = m; o.castShadow = false; } if (o.isSprite) o.visible = false; }); p.aura.visible = false; p.crown.visible = false;
      p.root.scale.setScalar(.8); p.root.position.set(TX + ox, .42, -(TD + od)); p.root.rotation.y = ry; p.footL.position.set(-.13, .1, .3); p.footR.position.set(.13, .1, .3); p.flipL.rotation.set(-1.1, 0, -.2); p.flipR.rotation.set(-1.1, 0, .2);
      add(p.root); ghosts.push({ p, m, ph: k * 1.7 }); });
    // emote samar di atas mereka (ketawa, seru)
    const emo = ["😂", "🔥", "🎉", "😆"].map((e, k) => { const sp = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: cvTex(64, 64, g => { g.font = "48px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(e, 32, 36); }), transparent: true, opacity: 0, depthWrite: false }))); sp.scale.set(.3, .3, 1); return sp; });
    // layar TV lama: lobi penuh
    const oldScr = add(new THREE.Mesh(new THREE.PlaneGeometry(1.56, .86), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, map: cvTex(640, 352, (g, W2, H2) => { const gr = g.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, "#2a3b6a"); gr.addColorStop(1, "#162040"); g.fillStyle = gr; g.fillRect(0, 0, W2, H2);
        g.fillStyle = "#9fb6e8"; g.font = "700 22px Manrope, sans-serif"; g.fillText("LOBI · CASA", 28, 42); g.fillStyle = "#ffffff"; g.font = "800 34px Manrope, sans-serif"; g.fillText("Siap main! 🎮", 28, 92);
        for (let k = 0; k < 8; k++) { const x = 28 + (k % 4) * 148, y = 128 + Math.floor(k / 4) * 92; g.fillStyle = "rgba(143,214,182,.25)"; g.beginPath(); rrect(g, x, y, 136, 76, 12); g.fill(); g.strokeStyle = "#8fd6b6"; g.lineWidth = 2; g.stroke(); g.fillStyle = "#ffffff"; g.font = "700 18px Manrope, sans-serif"; g.fillText("🐧 " + ["kamu", "siap", "gas", "ikut!", "otw", "wkwk", "ayo", "sini"][k], x + 16, y + 44); }
        g.fillStyle = "#8fd6b6"; g.font = "800 26px Manrope, sans-serif"; g.textAlign = "right"; g.fillText("8/8", W2 - 28, 92); g.fillStyle = "rgba(255,255,255,.55)"; g.font = "600 16px Manrope, sans-serif"; g.fillText("Februari", W2 - 28, H2 - 20); }) })));
    oldScr.position.set(TX + .07, 1.0, -TD); oldScr.rotation.y = Math.PI / 2;
    // jam dinding yang berhenti di 02.14
    { const clk = add(new THREE.Mesh(new THREE.CircleGeometry(.36, 40), new THREE.MeshStandardMaterial({ map: cvTex(256, 256, (g, w) => { g.fillStyle = "#f4f2ee"; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.strokeStyle = "#23262d"; g.lineWidth = 8; g.stroke();
        g.fillStyle = "#23262d"; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.fillRect(128 + Math.sin(a) * 100 - 3, 128 - Math.cos(a) * 100 - 8, 6, 16); }
        const hand = (a, l, wd) => { g.lineWidth = wd; g.lineCap = "round"; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); g.stroke(); };
        g.strokeStyle = "#23262d"; hand((2 + 14 / 60) / 12 * Math.PI * 2, 58, 9); hand(14 / 60 * Math.PI * 2, 88, 6); g.fillStyle = "#d1495b"; g.beginPath(); g.arc(128, 128, 7, 0, 7); g.fill(); }), roughness: .6 })));
      clk.position.set(A.x2 - .03, 3.1, -cd); clk.rotation.y = -Math.PI / 2; }
    // tulisan samar di dinding
    const words = add(new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: .0, map: cvTex(1024, 245, (g, W2, H2) => { g.clearRect(0, 0, W2, H2); g.fillStyle = "rgba(255,255,255,.95)"; g.textAlign = "center"; g.font = "italic 300 54px Georgia, serif"; g.fillText("dulu tiap malam rame di sini.", W2 / 2, 90); g.font = "italic 300 40px Georgia, serif"; g.fillText("sekarang masih ada kok, cuma… beda.", W2 / 2, 175); }) })));
    words.position.set(A.x1 + .04, 3.55, -(TD - .6)); words.rotation.y = Math.PI / 2;
    // tulisan jari di kaca jendela yang berembun
    { const fog = add(new THREE.Mesh(new THREE.PlaneGeometry(2.46, 1.46), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: cvTex(1024, 608, (g, W2, H2) => { g.fillStyle = "rgba(225,232,245,.42)"; g.fillRect(0, 0, W2, H2);
        for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .25})`; g.beginPath(); g.arc(Math.random() * W2, Math.random() * H2, Math.random() * 3 + .5, 0, 7); g.fill(); }
        g.globalCompositeOperation = "destination-out"; g.lineCap = "round"; g.lineJoin = "round"; g.font = "54px 'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive"; g.textAlign = "center";
        const lines = ["kapan ya bisa main", "di jakarta", "sama mereka?"]; lines.forEach((l, k) => { g.lineWidth = 9; g.strokeText(l, W2 / 2 + (k - 1) * 14, 180 + k * 120); g.fillText(l, W2 / 2 + (k - 1) * 14, 180 + k * 120); });
        g.beginPath(); g.moveTo(W2 / 2 + 230, 450); g.bezierCurveTo(W2 / 2 + 200, 410, W2 / 2 + 250, 390, W2 / 2 + 265, 420); g.bezierCurveTo(W2 / 2 + 280, 390, W2 / 2 + 330, 410, W2 / 2 + 300, 450); g.lineTo(W2 / 2 + 265, 485); g.closePath(); g.lineWidth = 7; g.stroke();
        g.globalCompositeOperation = "source-over"; for (let k = 0; k < 26; k++) { const x = W2 / 2 - 300 + Math.random() * 600, y = 140 + Math.random() * 360; g.strokeStyle = "rgba(230,238,255,.35)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - .5) * 4, y + 30 + Math.random() * 50); g.stroke(); } }) })));
      fog.position.set(cx - 1.5, 2.3, -(A.d2 - .06)); }
    // tiket ke Jakarta di meja, tanggalnya masih kosong
    { const tk = add(new THREE.Mesh(new THREE.PlaneGeometry(.42, .17), new THREE.MeshStandardMaterial({ roughness: .8, map: cvTex(420, 170, (g, W2, H2) => { g.fillStyle = "#fbfaf6"; g.fillRect(0, 0, W2, H2); g.fillStyle = "#7d8a9a"; g.fillRect(0, 0, W2, 34); g.fillStyle = "#fff"; g.font = "800 18px Manrope, sans-serif"; g.fillText("BOARDING PASS", 14, 23);
        g.fillStyle = "#23262d"; g.font = "800 40px Manrope, sans-serif"; g.fillText("??? → JKT", 14, 88); g.font = "600 16px Manrope, sans-serif"; g.fillStyle = "#6a7180"; g.fillText("penumpang: anak Casa", 14, 118); g.fillText("tanggal: ____", 14, 146);
        g.setLineDash([5, 5]); g.strokeStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.moveTo(300, 40); g.lineTo(300, H2); g.stroke(); g.setLineDash([]); g.fillStyle = "#d1495b"; g.font = "italic 600 15px Georgia, serif"; g.fillText("suatu hari", 318, 110); }) })));
      tk.rotation.set(-Math.PI / 2, 0, -.3); tk.position.set(A.desk.x - .2, .825, -(A.desk.d - 1.25)); }
    const BX = (sx, sy, sz, mat, x, y, d, ry = 0) => { const m = add(new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat)); m.position.set(x, y, -d); m.rotation.y = ry; return m; };
    const hand = "'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive";
    // laptop di meja: voice "mabar-malem" kosong, chat terakhir nggak ada yang bales
    { const LX = A.desk.x - .55, LD = A.desk.d - .95; const dark = new THREE.MeshStandardMaterial({ color: "#2b2e35", roughness: .4, metalness: .3 });
      BX(.5, .02, .34, dark, LX, .83, LD); const lid = new THREE.Group(); lid.position.set(LX, .84, -(LD - .17)); lid.rotation.x = .28; add(lid);
      const back = new THREE.Mesh(new THREE.BoxGeometry(.5, .32, .015), dark); back.position.y = .16; lid.add(back);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(.46, .28), new THREE.MeshBasicMaterial({ map: cvTex(460, 280, (g, W2, H2) => { g.fillStyle = "#1e2128"; g.fillRect(0, 0, W2, H2); g.fillStyle = "#2a2e37"; g.fillRect(0, 0, 130, H2);
        g.fillStyle = "#8b93a3"; g.font = "700 13px Manrope, sans-serif"; g.fillText("CASA 🐧", 12, 22); g.font = "600 12px Manrope, sans-serif"; ["# ngobrol", "# foto-foto", "🔊 mabar-malem", "🔊 nugas bareng", "🔊 galau"].forEach((c, k) => { g.fillStyle = k === 2 ? "#e6e9ef" : "#6d7483"; if (k === 2) { g.fillStyle = "#3a3f4a"; g.fillRect(6, 38 + k * 24, 118, 20); g.fillStyle = "#e6e9ef"; } g.fillText(c, 12, 52 + k * 24); });
        g.fillStyle = "#596070"; g.font = "italic 11px Manrope, sans-serif"; g.fillText("(kosong)", 26, 136);
        g.fillStyle = "#e6e9ef"; g.font = "700 14px Manrope, sans-serif"; g.fillText("# ngobrol", 146, 24); g.fillStyle = "#3a3f4a"; g.fillRect(140, 34, W2 - 150, 1);
        const msg = [["Iz", "ada yg on? 🥺", "#ffb3c7"], ["Iz", "mabar yuk, 1 aja gpp", "#ffb3c7"], ["Iz", "yaudah deh hehe", "#ffb3c7"]]; msg.forEach(([n, t2, c], k) => { g.fillStyle = c; g.font = "700 12px Manrope, sans-serif"; g.fillText(n, 146, 62 + k * 44); g.fillStyle = "#c9ced8"; g.font = "500 13px Manrope, sans-serif"; g.fillText(t2, 146, 80 + k * 44); });
        g.fillStyle = "#596070"; g.font = "italic 11px Manrope, sans-serif"; g.fillText("dibaca 23 · tidak ada balasan", 146, 214); g.fillStyle = "#2a2e37"; g.fillRect(140, 236, W2 - 150, 32); g.fillStyle = "#596070"; g.font = "12px Manrope, sans-serif"; g.fillText("Kirim pesan ke #ngobrol", 152, 257); }) }));
      scr.position.set(0, .16, -.009); scr.rotation.y = Math.PI; lid.add(scr);
      const lg = add(new THREE.PointLight("#9fb6ff", .25, 1.4)); lg.position.set(LX, 1.05, -(LD + .2)); }
    // kursi goyang dekat jendela, goyang sendiri pelan-pelan
    { const RX = cx + 2.0, RD = A.d2 - 1.7; const rw = new THREE.MeshStandardMaterial({ color: "#a9825c", roughness: .6 }); const rock = new THREE.Group(); rock.position.set(RX, 0, -RD); rock.rotation.y = Math.PI + .5; add(rock);
      [-1, 1].forEach(sg => { const r = new THREE.Mesh(new THREE.TorusGeometry(1.1, .025, 6, 24, .9), rw); r.rotation.set(0, Math.PI / 2, Math.PI * 1.5 - .45); r.position.set(sg * .26, 1.12, 0); rock.add(r); });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(.6, .05, .55), rw); seat.position.set(0, .42, 0); rock.add(seat);
      const cush = new THREE.Mesh(new THREE.BoxGeometry(.52, .06, .48), new THREE.MeshStandardMaterial({ color: "#c8bfb3", roughness: 1 })); cush.position.set(0, .47, 0); rock.add(cush);
      for (let k = 0; k < 5; k++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(.06, .7, .025), rw); sl.position.set(-.22 + k * .11, .8, .27); sl.rotation.x = -.18; rock.add(sl); }
      const top = new THREE.Mesh(new THREE.BoxGeometry(.62, .06, .05), rw); top.position.set(0, 1.15, .33); top.rotation.x = -.18; rock.add(top);
      [-1, 1].forEach(sg => { const lg = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .38, 6), rw); lg.position.set(sg * .26, .23, .2); rock.add(lg); const lf = lg.clone(); lf.position.z = -.2; rock.add(lf); const arm = new THREE.Mesh(new THREE.BoxGeometry(.05, .04, .5), rw); arm.position.set(sg * .3, .66, 0); rock.add(arm); });
      // selimut kecil yang ditinggal di sandaran
      const sh = new THREE.Mesh(new THREE.BoxGeometry(.56, .3, .03), new THREE.MeshStandardMaterial({ color: "#8996a8", roughness: 1 })); sh.position.set(0, .95, .36); sh.rotation.x = -.18; rock.add(sh);
      ANIM.push(t => { if (ADM_G.visible) rock.rotation.x = Math.sin(t * 1.1) * .07 * (.6 + .4 * Math.sin(t * .13)); });
      DECOR_BLOCKS.push([RX - .5, RX + .5, RD - .5, RD + .5]); }
    // kue ulang tahun yang nggak pernah dipotong, lilinnya belum dinyalain
    { const KX = cx + 3.2, KD = cd + 1.3; const tbl = new THREE.MeshStandardMaterial({ color: "#b48f69", roughness: .55 });
      const top = add(new THREE.Mesh(new THREE.CylinderGeometry(.48, .48, .04, 28), tbl)); top.position.set(KX, .6, -KD); const leg = add(new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .58, 8), tbl)); leg.position.set(KX, .3, -KD); const ft = add(new THREE.Mesh(new THREE.CylinderGeometry(.22, .24, .03, 18), tbl)); ft.position.set(KX, .015, -KD);
      const cream = new THREE.MeshStandardMaterial({ color: "#f2dcdc", roughness: .7 }); const cake = add(new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .14, 28), cream)); cake.position.set(KX, .69, -KD);
      const t2 = add(new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .1, 24), cream)); t2.position.set(KX, .81, -KD);
      const tt = add(new THREE.Mesh(new THREE.CircleGeometry(.125, 24), new THREE.MeshStandardMaterial({ roughness: .7, map: cvTex(128, 128, g => { g.fillStyle = "#f6efe6"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#c98a9a"; g.font = "700 26px " + hand; g.textAlign = "center"; g.fillText("Casa", 64, 62); g.font = "700 30px " + hand; g.fillText("1", 64, 96); }) }))); tt.rotation.x = -Math.PI / 2; tt.position.set(KX, .861, -KD);
      const band = add(new THREE.Mesh(new THREE.TorusGeometry(.2, .012, 6, 28), new THREE.MeshStandardMaterial({ color: "#d9a7b4" }))); band.rotation.x = Math.PI / 2; band.position.set(KX, .76, -KD);
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const c = add(new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, .07, 6), new THREE.MeshStandardMaterial({ color: ["#b9cbd9", "#d9c3b9", "#c9b9d6", "#c4d3c0"][k % 4] }))); c.position.set(KX + Math.cos(a) * .17, .79, -(KD + Math.sin(a) * .17)); }
      const plate = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .5 }); for (let k = 0; k < 8; k++) { const pl = add(new THREE.Mesh(new THREE.CylinderGeometry(.09, .07, .008, 16), plate)); pl.position.set(KX + .3, .625 + k * .009, -(KD - .12)); }
      const hat = add(new THREE.Mesh(new THREE.ConeGeometry(.07, .2, 14), new THREE.MeshStandardMaterial({ color: "#c9b9d6", roughness: .8 }))); hat.position.set(KX - .55, .05, -(KD + .3)); hat.rotation.set(Math.PI / 2, 0, .8);
      const card = add(new THREE.Mesh(new THREE.PlaneGeometry(.16, .11), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1, map: cvTex(160, 110, g => { g.fillStyle = "#fbf7ee"; g.fillRect(0, 0, 160, 110); g.fillStyle = "#4a4f5a"; g.font = "17px " + hand; g.fillText("nunggu", 14, 40); g.fillText("semuanya :)", 14, 72); }) }))); card.position.set(KX - .22, .66, -(KD - .25)); card.rotation.set(-.4, .3, 0);
      DECOR_BLOCKS.push([KX - .55, KX + .55, KD - .55, KD + .55]); }
    // meja makan buat 8 orang, udah disiapin rapi; cuma satu kursi yang ditarik
    { const MX = A.x2 - 3.6, MD = A.d2 - 5.0; const tw = new THREE.MeshStandardMaterial({ color: "#9c7a58", roughness: .55 }), cloth = new THREE.MeshStandardMaterial({ color: "#e9e3d8", roughness: 1 });
      BX(1.1, .06, 2.7, tw, MX, .74, MD); BX(1.16, .012, 2.76, cloth, MX, .776, MD); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => BX(.07, .72, .07, tw, MX + a * .45, .36, MD + b * 1.2));
      const run = add(new THREE.Mesh(new THREE.PlaneGeometry(.34, 2.6), new THREE.MeshStandardMaterial({ color: "#8996a8", roughness: 1 }))); run.rotation.x = -Math.PI / 2; run.position.set(MX, .784, -MD);
      const plate = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .4 }), glass = new THREE.MeshStandardMaterial({ color: "#dfe9f5", roughness: .05, transparent: true, opacity: .45 }), cw = new THREE.MeshStandardMaterial({ color: "#8a6a4c", roughness: .6 });
      for (let k = 0; k < 8; k++) { const side = k < 4 ? -1 : 1, d = MD - 1.0 + (k % 4) * .66, me = k === 5; const px = MX + side * .32;
        const pl = add(new THREE.Mesh(new THREE.CylinderGeometry(.12, .09, .012, 20), plate)); pl.position.set(px, .788, -d);
        const gl = add(new THREE.Mesh(new THREE.CylinderGeometry(.03, .025, .1, 12), glass)); gl.position.set(px - side * .12, .83, -(d - .14));
        const card = add(new THREE.Mesh(new THREE.PlaneGeometry(.1, .05), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1, map: cvTex(100, 50, g => { g.fillStyle = "#fbf7ee"; g.fillRect(0, 0, 100, 50); g.fillStyle = me ? "#d1495b" : "#7d8494"; g.font = "18px " + hand; g.textAlign = "center"; g.fillText(me ? "aku" : "🐧", 50, 33); }) }))); card.position.set(px - side * .02, .81, -(d + .12)); card.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2; card.rotation.x = -.3;
        // kursi
        const ch = new THREE.Group(); const out = me ? .5 : 0; ch.position.set(MX + side * (.78 + out), 0, -d); ch.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2; if (me) ch.rotation.y += .35; add(ch);
        const seat = new THREE.Mesh(new THREE.BoxGeometry(.42, .04, .42), cw); seat.position.y = .45; ch.add(seat); const bk = new THREE.Mesh(new THREE.BoxGeometry(.42, .5, .04), cw); bk.position.set(0, .72, -.2); ch.add(bk);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const lg = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .45, 6), cw); lg.position.set(a * .18, .225, b * .18); ch.add(lg); });
        if (!me) { const dust = new THREE.Mesh(new THREE.PlaneGeometry(.38, .38), new THREE.MeshStandardMaterial({ color: "#cfc8bd", transparent: true, opacity: .35, roughness: 1 })); dust.rotation.x = -Math.PI / 2; dust.position.y = .472; ch.add(dust); } }
      // lilin meja yang udah habis, belum pernah diganti
      [-.6, .6].forEach(o => { const cd2 = add(new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, .05, 10), new THREE.MeshStandardMaterial({ color: "#efe6d4" }))); cd2.position.set(MX, .81, -(MD + o)); const dr = add(new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, .01, 12), new THREE.MeshStandardMaterial({ color: "#efe6d4" }))); dr.position.set(MX, .79, -(MD + o)); });
      DECOR_BLOCKS.push([MX - 1.15, MX + 1.15, MD - 1.45, MD + 1.45]); }
    // petir di luar jendela
    const thL = add(new THREE.PointLight("#d6e4ff", 0, 14)); thL.position.set(cx - 1.5, 2.6, -(A.d2 - 1.2));
    const thW = add(new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.5), new THREE.MeshBasicMaterial({ color: "#eef4ff", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))); thW.position.set(cx - 1.5, 2.3, -(A.d2 - .08));
    // air mata kalau lagi duduk / rebahan / merenung di ruangan ini
    const tearM = new THREE.MeshStandardMaterial({ color: "#cfe6ff", roughness: .05, metalness: .1, transparent: true, opacity: .85 }); const tears = [0, 1, 2, 3].map(k => { const m = add(new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 6), tearM)); m.scale.y = 1.6; m.visible = false; return { m, t: k * .45 }; });
    const hp = new THREE.Vector3(), hq = new THREE.Vector3();
    ANIM.push((t, dt2) => { const dtt = dt2 || .016; if (!ADM_G.visible) return; const inR = st.x > A.x1 + .3;
      ADM.thunder = Math.max(0, (ADM.thunder || 0) - dtt * 1.6); const th = ADM.thunder; const fl = th > .55 ? (Math.random() < .5 ? 1 : .3) : th * th; thL.intensity = fl * 3.2; thW.material.opacity = fl * .7;
      const sad = inR && (st.sitting || st.sleeping) && !st.fp; tears.forEach((q, k) => { if (!sad) { q.m.visible = false; return; } q.t += dtt; const cyc = q.t % 1.8; if (cyc > .9) { q.m.visible = false; return; }
        me3.head.getWorldPosition(hp); hq.set(k % 2 ? .1 : -.1, 0, 0).applyQuaternion(me3.root.quaternion); q.m.visible = true; q.m.position.set(hp.x + hq.x, hp.y - .08 - cyc * cyc * .9, hp.z + hq.z); }); });
    ANIM.push(t => { if (!ADM_G.visible || st.x < HALL_W / 2 - 4) return;
      const near = Math.max(0, 1 - Math.hypot(st.x - (TX + 2), st.d - TD) / 7);
      ADM.flash = Math.max(0, (ADM.flash || 0) - .004); const fl = Math.min(1, ADM.flash * 1.6);
      ghosts.forEach((g2, k) => { const w = Math.max(0, Math.sin(t * .35 + g2.ph)); g2.m.opacity = Math.max((.05 + .32 * near) * w * w, fl * .55); g2.p.body.rotation.z = Math.sin(t * 3 + k) * .08; g2.p.flipL.rotation.z = -.2 - Math.abs(Math.sin(t * 6 + k)) * .2; g2.p.flipR.rotation.z = .2 + Math.abs(Math.cos(t * 6 + k)) * .2;
        const e = emo[k]; const ph = (t * .25 + k * .25) % 1; e.position.set(g2.p.root.position.x, 1.3 + ph * .6, g2.p.root.position.z); e.material.opacity = g2.m.opacity * 2.2 * Math.sin(Math.PI * ph); });
      const cyc = t % 11; const flash = cyc > 9.2 && cyc < 10.4 ? Math.min(1, (cyc - 9.2) * 5, (10.4 - cyc) * 5) * (Math.random() < .12 ? .4 : 1) : 0; oldScr.material.opacity = Math.max(flash, fl);
      words.material.opacity = .1 + .28 * near * (.7 + .3 * Math.sin(t * .6)); });
  }
  // pintu STAFF ONLY (kelihatan dari aula buat semua orang)
  { const A = ADM; const frameM = new THREE.MeshStandardMaterial({ color: "#3a2a22", roughness: .5 }), doorM = new THREE.MeshStandardMaterial({ color: "#5a3a2a", roughness: .5 }), gold = new THREE.MeshStandardMaterial({ color: "#d8b46a", metalness: .8, roughness: .3 });
    const X = HALL_W / 2 - .02; const leaves = [];
    [-1, 1].forEach(sg => { const post = new THREE.Mesh(new THREE.BoxGeometry(.2, 2.7, .2), frameM); post.position.set(X, 1.35, -(A.door + sg * (A.dw + .1))); scene.add(post); });
    const top = new THREE.Mesh(new THREE.BoxGeometry(.2, .2, A.dw * 2 + .4), frameM); top.position.set(X, 2.7, -A.door); scene.add(top);
    [-1, 1].forEach(sg => { const hinge = new THREE.Group(); hinge.position.set(X + .03, 0, -(A.door + sg * A.dw)); scene.add(hinge);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(.06, 2.58, A.dw), doorM); leaf.position.set(0, 1.29, sg * A.dw / 2); hinge.add(leaf);
      [.6, 1.7].forEach(y => { const pnl = new THREE.Mesh(new THREE.BoxGeometry(.08, .75, A.dw * .7), new THREE.MeshStandardMaterial({ color: "#4a2f22", roughness: .55 })); pnl.position.set(-.005, y, sg * A.dw / 2); hinge.add(pnl); });
      const kn = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 8), gold); kn.position.set(-.06, 1.15, sg * (A.dw - .14)); hinge.add(kn);
      leaves.push([hinge, sg]); });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .42), new THREE.MeshBasicMaterial({ map: cvTex(512, 144, (g, W2, H2) => { g.fillStyle = "#b3122a"; g.beginPath(); rrect(g, 0, 0, W2, H2, 18); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 6; g.beginPath(); rrect(g, 10, 10, W2 - 20, H2 - 20, 12); g.stroke(); g.fillStyle = "#fff"; g.font = "900 70px Manrope, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("STAFF ONLY", W2 / 2, H2 / 2 + 4); }) }));
    sign.position.set(X - .05, 3.05, -A.door); sign.rotation.y = -Math.PI / 2; scene.add(sign);
    const lockI = new THREE.Mesh(new THREE.PlaneGeometry(.22, .22), new THREE.MeshBasicMaterial({ map: cvTex(64, 64, g => { g.font = "48px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("🔒", 32, 36); }), transparent: true })); lockI.position.set(X - .08, 1.55, -A.door); lockI.rotation.y = -Math.PI / 2; scene.add(lockI); A.lockI = lockI;
    ANIM.push((t, dt) => { if (Math.abs(st.d - A.door) > 14) return; const near = A.ok && Math.abs(st.d - A.door) < 2.4 && Math.abs(st.x - HALL_W / 2) < 2.6; A.open += ((near ? 1 : 0) - A.open) * Math.min(1, dt * 4); leaves.forEach(([h, sg]) => h.rotation.y = sg * A.open * 1.45); lockI.visible = A.open < .1; }); }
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
  const thrown = [];
  ANIM.push((t, dt2) => { const dt = Math.min(.05, dt2 || .016); for (let k = thrown.length - 1; k >= 0; k--) { const b = thrown[k]; b.t += dt; b.vy -= 9.8 * dt; b.x += b.vx * dt; b.d += b.vd * dt; b.y += b.vy * dt;
      const gh = PIT.inside(b.x, b.d) ? .3 : groundAt(b.x, b.d) + .08; if (b.y < gh) { b.y = gh; if (Math.abs(b.vy) > 1.2) { b.vy = -b.vy * .55; b.vx *= .7; b.vd *= .7; if (PIT.inside(b.x, b.d)) PIT.splash(b.x, b.d, .5); } else { b.vy = 0; b.vx *= .9; b.vd *= .9; } }
      if (!b.hit) { const tgts = [{ x: st.x, d: st.d, y: st.y, me: true }, ...[...others.entries()].map(([id, v]) => ({ x: v.x, d: v.d, y: v.y || 0, id }))]; for (const q of tgts) { if (b.from === (q.me ? "me" : q.id) || b.t < .12) continue; if (Math.hypot(q.x - b.x, q.d - b.d) < .45 && b.y < q.y + 1.2 && b.y > q.y) { b.hit = true; b.vx *= -.3; b.vd *= -.3; popEmote(() => q.me ? { x: st.x, d: st.d } : others.has(q.id) ? { x: others.get(q.id).x, d: others.get(q.id).d } : null, "😵"); if (q.me) { st.kx = (st.kx || 0) + b.vx * -.6; st.kd = (st.kd || 0) + b.vd * -.6; } break; } } }
      b.m.position.set(b.x, b.y, -b.d); b.m.rotation.x += dt * 8; if (b.t > 3.2) { b.m.scale.setScalar(Math.max(.01, 1 - (b.t - 3.2) * 3)); } if (b.t > 3.55) { scene.remove(b.m); thrown.splice(k, 1); } } });
  const ballGeo = new THREE.SphereGeometry(.11, 14, 10), BALL_C = ["#f4a7bf", "#f2cf72", "#8fc3ec", "#8fd6b6", "#b9a3ec", "#ff8a8a"];
  const FX_ACT = {
    ball(p, remote) { const a = p.dir || 0, m = new THREE.Mesh(ballGeo, new THREE.MeshStandardMaterial({ color: BALL_C[Math.random() * 6 | 0], roughness: .3 })); m.castShadow = true; scene.add(m);
      const sp = 7.5; thrown.push({ m, t: 0, x: p.x + Math.sin(a) * .4, d: p.d + Math.cos(a) * .4, y: (p.y || 0) + 1.0, vx: Math.sin(a) * sp, vd: Math.cos(a) * sp, vy: 3.6, from: remote ? p.id : "me" }); if (thrown.length > 30) { const o = thrown.shift(); scene.remove(o.m); } },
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
  const AWARD_SPOTS = []; const TROPHIES = []; const BEAMS = []; const BOARD = { x: 0, d: DEPTH + 15.5 };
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
    [-1, 1].forEach(sg => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, WH - .2), new THREE.MeshStandardMaterial({ map: drape, roughness: .9 })); m.position.set(sg * 5.6, (WH - .2) / 2, -(A0 + AD - .05)); scene.add(m);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(.18, .05, 8, 16), goldM); tie.position.set(sg * 5.6, 1.7, -(A0 + AD - .12)); scene.add(tie); });
    // papan "Hall of Fame" berbingkai emas
    const hof = cv(1024, 420, (g, w, h) => { g.fillStyle = "#14163a"; g.beginPath(); rrect(g, 0, 0, w, h, 40); g.fill(); g.strokeStyle = "#d8b46a"; g.lineWidth = 14; g.beginPath(); rrect(g, 14, 14, w - 28, h - 28, 30); g.stroke();
      g.textAlign = "center"; g.fillStyle = "#f3d38f"; g.font = "600 112px Georgia, serif"; g.fillText("Hall of Fame", w / 2, 150);
      g.fillStyle = "#fff"; g.font = "500 44px Georgia, serif"; g.fillText(awardsTitle || "Casa", w / 2, 235);
      if (awardsClosing) { g.fillStyle = "#cfd2f5"; g.font = "italic 38px Georgia, serif"; g.fillText("“" + awardsClosing + "”", w / 2, 320); }
      g.fillStyle = "#d8b46a"; for (let k = -2; k <= 2; k++) { g.beginPath(); g.arc(w / 2 + k * 40, 370, k ? 6 : 9, 0, Math.PI * 2); g.fill(); } });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 3.04), new THREE.MeshBasicMaterial({ map: hof })); board.position.set(0, 3.3, -(A0 + AD - .06)); scene.add(board);
    // pilar
    for (let d = A0 + 1.3; d < A0 + AD - .8; d += 3.4) [-1, 1].forEach(sg => {
      const x = sg * (AW / 2 - .35); const col = new THREE.Mesh(new THREE.CylinderGeometry(.22, .25, WH - .4, 20), cream); col.position.set(x, (WH - .4) / 2 + .2, -d); scene.add(col);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(.62, .2, .62), goldM); cap.position.set(x, WH - .1, -d); scene.add(cap);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(.62, .2, .62), cream); foot.position.set(x, .1, -d); scene.add(foot);
      DECOR_BLOCKS.push([x - .35, x + .35, d - .35, d + .35]);
    });
    // tali beludru di pinggir karpet
    for (let d = A0 + 1.6; d < A0 + 10; d += 2.2) [-1.45, 1.45].forEach((x, k) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(.04, .05, .95, 10), goldM); post.position.set(x, .475, -d); scene.add(post);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), goldM); knob.position.set(x, .98, -d); scene.add(knob);
      const baseP = new THREE.Mesh(new THREE.CylinderGeometry(.16, .18, .05, 16), goldM); baseP.position.set(x, .025, -d); scene.add(baseP);
      if (d + 2.2 < A0 + 10) { const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, .9, -d), new THREE.Vector3(x, .62, -(d + 1.1)), new THREE.Vector3(x, .9, -(d + 2.2))); const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, .025, 6), new THREE.MeshStandardMaterial({ color: "#a01d32", roughness: .7 })); scene.add(rope); }
    });
    // ---- Papan Pesan Casa: papan gabus besar berdiri di tengah ruangan ----
    { const G = new THREE.Group(); G.position.set(BOARD.x, 0, -BOARD.d); scene.add(G);
      const woodB = new THREE.MeshStandardMaterial({ color: "#7a4e2e", roughness: .55 });
      const BW = 6.6, BH = 3.3, BY = 2.35;
      const c = document.createElement("canvas"); c.width = 2048; c.height = 1024; BOARD.cv = c; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; BOARD.tex = tex; drawBoard([]);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), new THREE.MeshStandardMaterial({ map: tex, roughness: .9 })); face.position.set(0, BY, .07); G.add(face);
      const back = new THREE.Mesh(new THREE.BoxGeometry(BW + .1, BH + .1, .1), woodB); back.position.set(0, BY, 0); G.add(back);
      [[0, BH / 2 + .09, BW + .44, .18], [0, -BH / 2 - .09, BW + .44, .18], [-BW / 2 - .13, 0, .26, BH + .36], [BW / 2 + .13, 0, .26, BH + .36]].forEach(([x, y, w, h]) => { const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, .2), woodB); f.position.set(x, BY + y, .02); G.add(f); });
      [-1, 1].forEach(sg => { const leg = new THREE.Mesh(new THREE.BoxGeometry(.16, BY - BH / 2 + .1, .16), woodB); leg.position.set(sg * (BW / 2 - .4), (BY - BH / 2) / 2, 0); G.add(leg); const ft = new THREE.Mesh(new THREE.BoxGeometry(.2, .1, .9), woodB); ft.position.set(sg * (BW / 2 - .4), .05, 0); G.add(ft); });
      const hd = new THREE.Mesh(new THREE.PlaneGeometry(3.6, .62), new THREE.MeshBasicMaterial({ map: cv(900, 155, (g, w, h) => { g.fillStyle = "#14163a"; g.beginPath(); rrect(g, 0, 0, w, h, 40); g.fill(); g.strokeStyle = "#d8b46a"; g.lineWidth = 8; g.beginPath(); rrect(g, 8, 8, w - 16, h - 16, 32); g.stroke(); g.fillStyle = "#f3d38f"; g.font = "600 70px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Papan Pesan Casa", w / 2, h / 2 + 4); }), transparent: true }));
      hd.position.set(0, BY + BH / 2 + .58, .03); G.add(hd);
      // lampu sorot kecil di atas papan
      [-1.8, 0, 1.8].forEach(x => { const arm = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .4, 6), goldM); arm.rotation.x = Math.PI / 2; arm.position.set(x, BY + BH / 2 + .14, .25); G.add(arm); const sh2 = new THREE.Mesh(new THREE.ConeGeometry(.1, .18, 14, 1, true), goldM); sh2.position.set(x, BY + BH / 2 + .1, .45); sh2.rotation.x = Math.PI * .75; G.add(sh2); });
      const wash2 = new THREE.Mesh(new THREE.PlaneGeometry(BW + 1, BH + .8), new THREE.MeshBasicMaterial({ map: glowTexture("rgba(255,230,180,1)"), transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending })); wash2.position.set(0, BY + .2, .1); G.add(wash2);
      DECOR_BLOCKS.push([BOARD.x - BW / 2 - .3, BOARD.x + BW / 2 + .3, BOARD.d - .5, BOARD.d + .5]);
      // karpet bundar + dua sofa beludru menghadap papan
      const rug = new THREE.Mesh(new THREE.CircleGeometry(4.2, 48), new THREE.MeshStandardMaterial({ color: "#7d2a3f", roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, .012, -(BOARD.d - 3.2)); scene.add(rug);
      const rug2 = new THREE.Mesh(new THREE.RingGeometry(3.7, 3.95, 48), new THREE.MeshStandardMaterial({ color: "#d8b46a", roughness: .8 })); rug2.rotation.x = -Math.PI / 2; rug2.position.set(0, .014, -(BOARD.d - 3.2)); scene.add(rug2);
      const vel = new THREE.MeshStandardMaterial({ color: "#2f3570", roughness: .85 });
      [-2.6, 2.6].forEach(x => { const sg = new THREE.Group(); sg.position.set(x, 0, -(BOARD.d - 4.6)); sg.rotation.y = Math.PI + (x < 0 ? .35 : -.35); scene.add(sg);
        const s1 = new THREE.Mesh(new THREE.BoxGeometry(1.9, .42, .85), vel); s1.position.y = .3; sg.add(s1); const s2 = new THREE.Mesh(new THREE.BoxGeometry(1.9, .6, .2), vel); s2.position.set(0, .72, -.34); sg.add(s2);
        [-1, 1].forEach(q => { const a = new THREE.Mesh(new THREE.BoxGeometry(.2, .5, .85), vel); a.position.set(q * .95, .5, 0); sg.add(a); const lg = new THREE.Mesh(new THREE.CylinderGeometry(.03, .02, .12, 8), goldM); lg.position.set(q * .85, .05, .3); sg.add(lg); });
        DECOR_BLOCKS.push([x - 1.05, x + 1.05, BOARD.d - 4.6 - .55, BOARD.d - 4.6 + .55]); });
      // tanaman besar di pojok
      [[-AW / 2 + 1.1, A0 + 1.2], [AW / 2 - 1.1, A0 + 1.2], [-AW / 2 + 1.1, A0 + AD - 1.2], [AW / 2 - 1.1, A0 + AD - 1.2]].forEach(([x, d]) => { const pot = new THREE.Mesh(new THREE.CylinderGeometry(.42, .32, .7, 18), goldM); pot.position.set(x, .35, -d); scene.add(pot);
        for (let k = 0; k < 7; k++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(.35, 10, 8), new THREE.MeshStandardMaterial({ color: k % 2 ? "#3f7a4a" : "#4f8f58", roughness: .8 })); lf.scale.set(.6, 1.5, .25); lf.position.set(x + Math.cos(k) * .2, 1.1 + (k % 3) * .2, -(d + Math.sin(k) * .2)); lf.rotation.set(Math.cos(k * 2) * .5, k, Math.sin(k) * .6); scene.add(lf); }
        DECOR_BLOCKS.push([x - .45, x + .45, d - .45, d + .45]); }); }
    // lampu gantung kristal
    const chand = new THREE.Group(); chand.position.set(0, WH - .9, -(A0 + 7));
    const glowB = new THREE.MeshBasicMaterial({ color: "#fff3cf" });
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(.9, .04, 8, 40), goldM); r1.rotation.x = Math.PI / 2; chand.add(r1);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(.5, .035, 8, 32), goldM); r2.rotation.x = Math.PI / 2; r2.position.y = .35; chand.add(r2);
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; const b = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), glowB); b.position.set(Math.cos(a) * .9, .08, Math.sin(a) * .9); chand.add(b); const dr = new THREE.Mesh(new THREE.OctahedronGeometry(.05), glowB); dr.position.set(Math.cos(a) * .9, -.18, Math.sin(a) * .9); chand.add(dr); }
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1.6, 6), goldM); rod.position.y = 1.15; chand.add(rod);
    scene.add(chand); TROPHIES.chand = chand;
    { const c = new THREE.Mesh(new THREE.PlaneGeometry(AW, AD), new THREE.MeshStandardMaterial({ color: "#3a2232", roughness: .8 })); c.rotation.x = Math.PI / 2; c.position.set(0, WH, -(A0 + AD / 2)); scene.add(c); }
    const l1 = new THREE.PointLight("#ffe3a8", 5, 24, 1.2); l1.position.set(0, WH - 1.2, -(A0 + 9)); scene.add(l1);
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
  const SEATS = []; (ADM.seats || []).forEach(sp => SEATS.push(sp));
  benchSpots.forEach(([x, d]) => [-.45, .45].forEach(o => SEATS.push({ x: x + o, d, y: .5, stand: [x + o, d - .75], alt: [x + o, d + .75] })));
  [-.7, .7].forEach(o => SEATS.push({ x: o, d: 7.25 + LD, y: .6, stand: [o, 6.2 + LD], alt: [o * 3, 6.2 + LD] }));
  W.forEach(w => BLOCKS.push([w.x1 - .1, w.x2 + .1, w.d1 - .12, w.d2 + .12]));
  DECOR_BLOCKS.forEach(b => BLOCKS.push(b));
  const CAM_BLOCKS = W.map(w => [w.x1 - .25, w.x2 + .25, w.d1 - .3, w.d2 + .3]);
  CAM_BLOCKS.push([-HALL_W / 2, -DOOR + .2, DEPTH - .3, DEPTH + .3], [DOOR - .2, HALL_W / 2, DEPTH - .3, DEPTH + .3]);

  const blocked0 = (x, d) => BLOCKS.some(([x1, x2, d1, d2]) => x > x1 - .5 && x < x2 + .5 && d > d1 - .5 && d < d2 + .5) || (d > LOUNGE.d1 - .5 && d < LOUNGE.d2 + .5 && Math.abs(x) < LOUNGE.x2 + .3) || Math.abs(x) > HALL_W / 2 - .8 && d < DEPTH;
  // ---------- piano di dekat pintu masuk ----------
  const PIANO = { x: -7.2, d: 3.3 };
  // kursi piano (cuma muat satu orang)
  const PIANO_SEAT = { x: -7.2 + Math.sin(Math.PI * .12) * 1.45, d: 3.3 - Math.cos(Math.PI * .12) * 1.45, y: .515, dir: -Math.PI * .12, piano: true, stand: [-6.2, 1.3], alt: [-7.9, 1.2] };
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
  try { me3.crown.visible = localStorage.getItem("casa-galeri-mahkota") === "1"; me3.setAuraLv(AURA.pakai); } catch {}
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(.32, 24), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: .25, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.scale.set(1, .6, 1); scene.add(shadow);

  const START = { x: 0, d: 1.6 };
  const st = { vy: 0, grounded: true, gy: 0, plat: null, y: 0, x: START.x, d: START.d, dir: "back", f: 0, ft: 0, idle: 0, cx: 0, cd: START.d - 4.6, input: { x: 0, y: 0 }, keys: {}, near: -1, bob: 0, zone: -1, yaw: 0, basis: 0, lock: false, pitch: 0, dragging: false, vx: 0, vd: 0, run: false, zoom: 1, target: null, jumpT: 0, danceT: 0, sitting: null, canSit: null };
  const inWalls = (x, d) => {
    if (d < .4) return false;
    if (SECRET.open && x < -HALL_W / 2 + .5 && Math.abs(d - SR.door) < SR.dw - .3 && x > SR.x2 - .6) return true;   // lewat pintu rahasia
    if (SECRET.open && x <= SR.x2 - .6) return x > SR.x1 + .45 && d > SR.d1 + .45 && d < SR.d2 - .45;
    if (ADM.ok && x >= HALL_W / 2 - .5 && x < ADM.x1 + .6 && Math.abs(d - ADM.door) < ADM.dw - .3) return true;   // lewat pintu admin
    if (ADM.ok && x >= ADM.x1 + .6) return x < ADM.x2 - .45 && d > ADM.d1 + .45 && d < ADM.d2 - .45;
    if (d <= DEPTH - .45) return x > -HALL_W / 2 + .45 && x < HALL_W / 2 - .45;
    if (d < DEPTH + .45) return Math.abs(x) < DOOR - .35;               // lewat pintu
    return d < DEPTH + AD - .45 && Math.abs(x) < AW / 2 - .45;            // di ruang penghargaan
  };
  const blocked = (x, d) => d < -90 ? false : !inWalls(x, d) || (x < -HALL_W / 2 + .8 && x > -HALL_W / 2 - .2 && Math.abs(d - (SR.door + (SECRET.open ? 2.4 : 0))) < 1.45) ||
    (!(st.y > 1.3 && x < -HALL_W / 2 - .3) && BLOCKS.some(([x1, x2, d1, d2, h]) => x > x1 - .26 && x < x2 + .26 && d > d1 - .26 && d < d2 + .26 && !(h && st.y >= h - .05)));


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
  // kembang api kecil (pakai partikel konfeti, nyebar ke segala arah)
  function burst(x, y, d, hue, n = 60) { const c1 = new THREE.Color().setHSL(hue, .9, .62), c2 = new THREE.Color("#ffffff");
    for (let k = 0; k < n; k++) { const i = cnext++ % CN; const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u), sp = 3.2 + Math.random() * .8;
      cpos[i * 3] = x; cpos[i * 3 + 1] = y; cpos[i * 3 + 2] = -d; cvel[i * 3] = r * Math.cos(a) * sp; cvel[i * 3 + 1] = u * sp + 2; cvel[i * 3 + 2] = r * Math.sin(a) * sp; clife[i] = 1.1 + Math.random() * .5;
      const c = k % 4 ? c1 : c2; ccol[i * 3] = c.r; ccol[i * 3 + 1] = c.g; ccol[i * 3 + 2] = c.b; }
    cgeo.attributes.color.needsUpdate = true; }
  function burstPetals(x, d) { const cs = [new THREE.Color("#f4a7bf"), new THREE.Color("#b9a3ec"), new THREE.Color("#ffd27a"), new THREE.Color("#ffffff")];
    for (let k = 0; k < 40; k++) { const i = cnext++ % CN; const a = Math.random() * Math.PI * 2, sp = .6 + Math.random() * 1.2; cpos[i * 3] = x; cpos[i * 3 + 1] = 1.2; cpos[i * 3 + 2] = -d; cvel[i * 3] = Math.cos(a) * sp; cvel[i * 3 + 1] = 1.5 + Math.random() * 1.5; cvel[i * 3 + 2] = Math.sin(a) * sp; clife[i] = 1.6 + Math.random(); const c = cs[k % 4]; ccol[i * 3] = c.r; ccol[i * 3 + 1] = c.g; ccol[i * 3 + 2] = c.b; }
    cgeo.attributes.color.needsUpdate = true; }
  const PUFFS = []; { const pt = glowTexture("rgba(255,255,255,.9)"); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(.25, .5, 28), new THREE.MeshBasicMaterial({ map: pt, color: "#f4ece0", transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); PUFFS.push({ m, t: 1 }); } }
  let puffN = 0; function puff(x, y, d, s2 = 1) { const p = PUFFS[puffN++ % PUFFS.length]; p.t = 0; p.s = s2; p.m.position.set(x, y + .03, -d); p.m.visible = true; }
  function stepPuffs(dt) { PUFFS.forEach(p => { if (p.t >= 1) return; p.t = Math.min(1, p.t + dt * 2.4); const k = p.t; p.m.scale.setScalar((.6 + k * 1.4) * p.s); p.m.material.opacity = (1 - k) * .7; if (k >= 1) p.m.visible = false; }); }
  function stepConfetti(dt) { stepPuffs(dt);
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
  const others = new Map(); const ADMS = new Set(); let QUALITY = "tinggi"; let MY_SK = 0;
  const tagTxt = o => (o.name || "Tamu") + (o.sk >= 2 ? " 🔥" + o.sk : "");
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
      const tag = nameTag(tagTxt(o), ADMS.has(id)); scene.add(tag);
      v = { adm: ADMS.has(id), pg, sh, tag, y: o.y || 0, ty: o.y || 0, x: o.x, d: o.d, tx: o.x, td: o.d, dir: typeof o.dir === "number" ? o.dir : Math.PI, f: 0, ft: 0, name: o.name, sk: o.sk || 0, seen: performance.now() };
      others.set(id, v);
    }
    if ((o.name && o.name !== v.name) || (o.sk || 0) !== v.sk || v.adm !== ADMS.has(id)) { v.adm = ADMS.has(id); v.sk = o.sk || 0; scene.remove(v.tag); v.tag.material.map.dispose(); v.tag.material.dispose(); v.tag = nameTag(tagTxt({ name: o.name || v.name, sk: v.sk }), v.adm); scene.add(v.tag); v.name = o.name || v.name; }
    if (!(v.knockUntil > performance.now())) { v.tx = o.x; v.td = o.d; } v.ty = o.y || 0; if (typeof o.dir === "number") v.dir = o.dir; v.moving = !!o.moving; v.seen = performance.now(); v.pg.crown.visible = !!o.cr; if ((v.pg.aura.userData.lv || 0) !== (o.au | 0)) v.pg.setAuraLv(o.au | 0);
    if (o.act && o.actT && o.actT !== v.actT) { v.actT = o.actT; if (o.act === "jump" || o.act === "tos") v.jumpT = .6; if (o.act === "dance") v.danceT = 4; if (o.act === "hug") v.hugT = 1.8; if (o.act === "push") v.pushT = .45; if (FX_ACT[o.act]) FX_ACT[o.act]({ x: v.x, d: v.d, y: v.y, dir: v.dir, id }, true); }
    v.sit = o.sit || null; v.sleepOn = !!o.sl; v.pn = !!o.pn; v.pd = !!o.pd;
    if (o.note != null && o.noteT && o.noteT !== v.noteT) { v.noteT = o.noteT; if (ADM.ok || v.x <= HALL_W / 2 + .2) onNote && onNote(o.note, Math.hypot(v.x - st.x, v.d - st.d)); popEmote(() => others.has(id) && (ADM.ok || v.x <= HALL_W / 2 + .2) ? { x: v.x, d: v.d } : null, "🎵"); }
    if (o.em && o.emT && o.emT !== v.emT) { v.emT = o.emT; v.emo = { e: o.em, t: 0, dur: o.em === "😴" ? 5 : 2.6 }; popEmote(() => others.has(id) && (ADM.ok || v.x <= HALL_W / 2 + .2) ? { x: v.x, d: v.d } : null, o.em); if (o.em === "🎉") confetti(v.x, 1.4, v.d, 40); }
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
      const y = v.sit ? v.sit + .05 : (PIT.inside && PIT.inside(v.x, v.d) && v.y < .3) ? v.y - (v.pd ? .74 : .16) : v.y;
      if (v.kx || v.kd) { const f = Math.exp(-2.4 * dt); const mx = v.kx * dt, md = v.kd * dt; v.x += mx; v.d += md; v.tx += mx; v.td += md; v.kx *= f; v.kd *= f; if (Math.hypot(v.kx, v.kd) < .05) v.kx = v.kd = 0; }
      if (v.spinT > 0) v.spinT = Math.max(0, v.spinT - dt);
      if (v.hugT > 0) v.hugT -= dt; if (v.pushT > 0) v.pushT -= dt; if (v.emo) { v.emo.t += dt; if (v.emo.t > v.emo.dur) v.emo = null; }
      animPenguin(v.pg, { x: v.x, y, d: v.d, dir: v.dir, moving: mv && !v.sit, speed: 3, jump: v.jumpT > 0 ? 1 - v.jumpT / .6 : -1, dance: v.danceT > 0, sit: !!v.sit, sleep: !!v.sleepOn, sitDir: v.sleepOn || v.pn ? Math.PI - (v.dir || 0) : undefined, hug: v.hugT > 0, push: v.pushT > 0, emo: v.emo, spin: v.spinT > 0 ? (1 - v.spinT / .9) * Math.PI * 4 : 0 }, dt, now / 1000);
      const hideAdm = !ADM.ok && v.x > HALL_W / 2 + .2; v.pg.root.visible = !hideAdm; v.tag.visible = !hideAdm;
      v.sh.position.set(v.x, .011 + v.y, -v.d); v.sh.visible = !v.sit && !hideAdm; v.tag.position.set(v.x, 1.32 + y + (v.jumpT > 0 ? Math.sin(Math.PI * (1 - v.jumpT / .6)) * .6 : 0), -v.d);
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
    mg.fillStyle = "#7fe0ff"; others.forEach(v => { if (!ADM.ok && v.x > HALL_W / 2 + .2) return; mg.beginPath(); mg.arc(sx(v.x), sy(v.d), 4, 0, Math.PI * 2); mg.fill(); });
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
  // ---------- Menara Obby: arena parkour terpisah di atas awan (d < -90), masuk lewat portal di ruang rahasia ----------
  const OB_G = new THREE.Group(); OB_G.visible = false; scene.add(OB_G);
  const inOB = () => st.d < -90;
  let obCullT = 0; ANIM.push((t, dt2) => { if (!OB_G.visible) return; obCullT -= (dt2 || .016); if (obCullT > 0) return; obCullT = .3;
    for (const c of OB_G.children) { if (c.userData.keep) continue; const cd = c.userData.dmid != null ? c.userData.dmid : -c.position.z; const span = c.userData.span || 75; c.visible = Math.abs(cd - st.d) < span; } });
  {
    const oadd = m => { OB_G.add(m); return m; };
    const RB = (w, h, dd, r = .05) => new RoundedBoxGeometry(w, h, dd, 3, Math.max(.005, Math.min(r, w / 2 - .002, h / 2 - .002, dd / 2 - .002)));
    // langit & lautan awan di bawah
    const sky = oadd(new THREE.Mesh(new THREE.SphereGeometry(160, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, map: cvTex(8, 256, (g, W2, H2) => { const gr = g.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, "#2c3e8f"); gr.addColorStop(.35, "#7b8fe0"); gr.addColorStop(.5, "#f6b9c9"); gr.addColorStop(.58, "#ffd9a8"); gr.addColorStop(1, "#ffeedd"); g.fillStyle = gr; g.fillRect(0, 0, W2, H2); }) })));
    sky.position.set(0, 0, 135); sky.userData.keep = true; ANIM.push(() => { if (OB_G.visible) sky.position.copy(camera.position); });
    const cloudM = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, emissive: "#ffe9f0", emissiveIntensity: .35 });
    let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    { const geo = new THREE.SphereGeometry(1, 9, 6); const M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3();
      for (let si = 0; si < 5; si++) { const parts = []; const base = -95 - si * 260; for (let k = 0; k < 26; k++) { const x = (rnd() - .5) * 90, d = base - rnd() * 175, y = -14 + rnd() * 5 + (k % 7 === 0 ? 20 : 0); const n = 3 + (rnd() * 3 | 0), sc = 2 + rnd() * 4;
          for (let jj = 0; jj < n; jj++) { const r = sc * (.5 + rnd() * .5); parts.push([x + (rnd() - .5) * sc * 2, y + (rnd() - .3) * sc * .4, d + (rnd() - .5) * sc, r]); } }
        const im = new THREE.InstancedMesh(geo, cloudM, parts.length); parts.forEach(([x, y, d, r], k) => { M2.compose(V.set(x, y, -d), Q, Sc.set(r, r * .55, r)); im.setMatrixAt(k, M2); }); im.userData.dmid = base - 88; im.userData.span = 180; im.frustumCulled = false; oadd(im); } }
    // balok-balok: [x, d, puncak, lebar, panjang, jenis, ekstra]
    const C = [
      [0, -100, 0, 10, 6, "start"],
      [0, -104.5, 0.3, 1.4, 1.4],
      [0.7, -106.55, 0.6, 1.2, 1.2],
      [-0.7, -108.45, 0.9, 1.1, 1.1],
      [0, -111.0, 1.1, 2, 2, "cp"],
      [0, -113.55, 1.3, 1.1, 1.1, "mv", { ax: 1.6, per: 4 }],
      [0, -116.1, 1.5, 2, 2, "cp"],
      [0, -120.6, 1.5, 1.6, 5, "belt", { vd: -1.3 }],
      [0, -125.1, 1.7, 2, 2, "cp"],
      [0, -128.25, 1.7, 2.8, 2.8, "spin", { w: .6 }],
      [0, -131.4, 1.9, 2, 2, "cp"],
      [0, -136.9, 1.9, 3.2, 7, "roll", { per: 2.8, sp: 2.3 }],
      [0, -142.4, 1.9, 2, 2, "cp"],
      [0, -145.9, 1.9, 3, 3, "sweep", { sp: 1.0, n: 1 }],
      [0, -149.4, 1.9, 2, 2, "cp"],
      [0, -152.2, 1.5, 1.6, 1.6, "tramp"],
      [0, -154.9, 3.9, 2, 2, "cp"],
      [0, -159.4, 3.9, 2.2, 5, "ice", { hammers: [-.9, 1.3] }],
      [0, -163.9, 3.9, 2, 2, "cp"],
      [0, -166.5, 3.9, 1.2, 1.2, "mv", { ay: 1.2, per: 4 }],
      [0, -169.1, 5.0, 2, 2, "cp"],
      [0.7, -171.45, 5.3, 1.1, 1.1],
      [-0.7, -173.27, 5.6, 1.05, 1.05],
      [0, -175.8, 5.8, 2, 2, "cp"],
      [0, -178.4, 6.0, 1.2, 1.2, "mv", { ax: 1.6, per: 3.6 }],
      [0, -181.0, 6.2, 2, 2, "cp"],
      [0, -184.5, 6.2, 1.4, 3, "belt", { vd: -2.4 }],
      [0, -188.0, 6.4, 2, 2, "cp"],
      [0, -191.5, 6.4, 3, 3, "sweep", { sp: 1.15, n: 1 }],
      [0, -195.0, 6.4, 2, 2, "cp"],
      [0, -198.06, 6.4, 2.6, 2.6, "spin", { w: -1.0 }],
      [0, -201.13, 6.4, 2, 2, "cp"],
      [0, -205.33, 6.4, 2.2, 4.4, "hammer", { hammers: [-1.2, 1.0] }],
      [0, -209.53, 6.4, 2, 2, "cp"],
      [0, -212.33, 6.0, 1.6, 1.6, "tramp"],
      [0, -215.53, 8.6, 3, 3, "end"]];
    // bintang bonus (sengaja agak keluar jalur)
    const STARS = [[0, -128.25, 3.1], [0.95, -120.6, 2.4], [-1.15, -136.9, 2.7], [0, -159.4, 5.1], [1.3, -169.1, 6.5], [0, -198.06, 7.8]];
    const PAL = [["#f4a7bf", "#ffd3e0"], ["#8fc3ec", "#cfe6fa"], ["#f2cf72", "#fff0b8"], ["#8fd6b6", "#cdf3e1"], ["#b9a3ec", "#e2d8ff"]];
    const vanT = cvTex(128, 128, (g, w) => { g.fillStyle = "#ff9fbf"; g.fillRect(0, 0, w, w); g.fillStyle = "#ffe3ec"; for (let k = -w; k < w * 2; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 16, 0); g.lineTo(k + 16 - w, w); g.lineTo(k - w, w); g.fill(); } });
    const STAGES = [
      { C, pal: PAL, tro: "#ffc24a" },
      { C: [
      [0, -360, 0, 6, 6, "start"],
      [0, -364.4, 0.3, 1.2, 1.2],
      [0.7, -366.35, 0.6, 1.2, 1.2],
      [-0.7, -368.3, 0.9, 1.2, 1.2],
      [0, -370.9, 1.1, 2, 2, "cp"],
      [0, -374.05, 1.1, 2.8, 2.8, "spin", { w: .8 }],
      [0, -377.34, 1.1, 2.8, 2.8, "spin", { w: -.8 }],
      [0, -380.49, 1.1, 2, 2, "cp"],
      [0, -382.69, 1.1, 1.2, 1.2, "mv", { ay: 0.9, per: 3.6, ph: 0.0 }],
      [0, -384.49, 1.1, 1.2, 1.2, "mv", { ay: 0.9, per: 3.6, ph: 0.9 }],
      [0, -386.29, 1.1, 1.2, 1.2, "mv", { ay: 0.9, per: 3.6, ph: 1.8 }],
      [0, -388.09, 1.1, 1.2, 1.2, "mv", { ay: 0.9, per: 3.6, ph: 2.7 }],
      [0, -389.89, 1.1, 1.2, 1.2, "mv", { ay: 0.9, per: 3.6, ph: 3.6 }],
      [0, -392.49, 1.3, 2, 2, "cp"],
      [0, -397.99, 1.3, 1.6, 7, "belt", { vd: -1.8 }],
      [0, -403.49, 1.3, 2, 2, "cp"],
      [0, -406.19, 1.4, 1.4, 1.4, "mv", { ax: 1.8, per: 4.0, rope: 1 }],
      [0, -408.59, 1.5, 1.4, 1.4, "mv", { ax: -1.8, per: 4.0, rope: 1 }],
      [0, -411.29, 1.7, 2, 2, "cp"],
      [0, -414.79, 1.7, 3, 3, "sweep", { sp: 1.1, n: 1 }],
      [0, -418.79, 1.7, 3, 3, "sweep", { sp: -1.1, n: 1 }],
      [0, -422.29, 1.7, 2, 2, "cp"],
      [0, -429.29, 1.7, 3.2, 10, "roll", { per: 2.6, sp: 2.6 }],
      [0, -436.29, 1.7, 2, 2, "cp"],
      [0, -442.29, 1.7, 2.6, 8, "rope", { n: 1, per: 3.4 }],
      [0, -448.29, 1.7, 2, 2, "cp"],
      [0, -451.09, 1.3, 1.6, 1.6, "tramp"],
      [0, -453.79, 3.7, 2, 2, "cp"],
      [0, -459.29, 3.7, 2.2, 7, "hammer", { hammers: [-2.2, 0, 2.2] }],
      [0, -464.79, 3.7, 2, 2, "cp"],
      [0.7, -467.12, 4.0, 1.05, 1.05],
      [-0.7, -468.92, 4.3, 1.05, 1.05],
      [0.7, -470.72, 4.6, 1.05, 1.05],
      [-0.7, -472.52, 4.9, 1.05, 1.05],
      [0, -475.04, 5.1, 2, 2, "cp"],
      [0, -477.84, 4.7, 1.6, 1.6, "tramp"],
      [0, -481.04, 7.3, 3, 3, "end"]], pal: [["#f4a7bf", "#ffd3e0"], ["#ffb3c9", "#ffe4ee"], ["#e98fb0", "#ffd0e0"]], tro: "#ff8fc0" },
      { C: [
      [0, -620, 0, 6, 6, "start"],
      [0, -627.5, 0, 2.2, 7, "ice", { hammers: [-2, 0, 2] }],
      [0, -633.0, 0, 2, 2, "cp"],
      [0, -635.2, 0, 1.2, 1.2, "mv", { ay: 0.9, per: 3.4, ph: 0.0 }],
      [0, -637.0, 0, 1.2, 1.2, "mv", { ay: 0.9, per: 3.4, ph: 0.9 }],
      [0, -638.8, 0, 1.2, 1.2, "mv", { ay: 0.9, per: 3.4, ph: 1.8 }],
      [0, -640.6, 0, 1.2, 1.2, "mv", { ay: 0.9, per: 3.4, ph: 2.7 }],
      [0, -642.4, 0, 1.2, 1.2, "mv", { ay: 0.9, per: 3.4, ph: 3.6 }],
      [0, -644.2, 0, 1.2, 1.2, "mv", { ay: 0.9, per: 3.4, ph: 4.5 }],
      [0, -646.8, 0.2, 2, 2, "cp"],
      [0, -651.8, 0.2, 2.4, 6, "belt", { vx: 1.5 }],
      [0, -656.8, 0.2, 2, 2, "cp"],
      [0, -659.87, 0.2, 2.6, 2.6, "spin", { w: -1.0 }],
      [0, -663.0, 0.2, 2.6, 2.6, "spin", { w: 1.0 }],
      [0, -666.06, 0.2, 2, 2, "cp"],
      [0, -668.66, 0.2, 1.2, 1.2, "mv", { ay: 1.2, per: 3.6 }],
      [0, -671.26, 1.3, 2, 2, "cp"],
      [0, -677.26, 1.3, 2.6, 8, "rope", { n: 2, per: 3.6 }],
      [0, -683.26, 1.3, 2, 2, "cp"],
      [0, -690.26, 1.3, 3.2, 10, "roll", { per: 2.3, sp: 2.8 }],
      [0, -697.26, 1.3, 2, 2, "cp"],
      [0, -699.96, 1.4, 1.4, 1.4, "mv", { ax: 2.0, per: 3.8, rope: 1 }],
      [0, -702.36, 1.5, 1.4, 1.4, "mv", { ax: -2.0, per: 3.8, rope: 1 }],
      [0, -704.76, 1.6, 1.4, 1.4, "mv", { ax: 2.0, per: 3.8, rope: 1 }],
      [0, -707.46, 1.8, 2, 2, "cp"],
      [0, -711.96, 1.8, 2.0, 5, "ice"],
      [0, -716.96, 1.8, 3, 3, "sweep", { sp: 1.1, n: 1 }],
      [0, -720.46, 1.8, 2, 2, "cp"],
      [0, -723.26, 1.4, 1.6, 1.6, "tramp"],
      [0, -725.76, 1.0, 1.6, 1.6, "tramp"],
      [0, -728.46, 3.0, 2, 2, "cp"],
      [0, -734.46, 3.0, 2.2, 8, "ice", { hammers: [-2.6, -.8, 1, 2.8] }],
      [0, -740.96, 3.3, 3, 3, "end"]], pal: [["#8fc3ec", "#cfe6fa"], ["#a9d6f5", "#e3f3ff"], ["#7fb3e0", "#c6e2fb"]], tro: "#7fd8ff" },
      { C: [
      [0, -880, 0, 6, 6, "start"],
      [0, -886.3, 0, 1.0, 5],
      [0, -890.8, 0, 2, 2, "cp"],
      [0, -893.35, 0.2, 1.1, 1.1, "mv", { ax: 2.0, per: 3.2 }],
      [0, -895.45, 0.4, 1.1, 1.1, "mv", { ax: -2.0, per: 3.2 }],
      [0, -898.0, 0.6, 2, 2, "cp"],
      [0, -900.2, 0.6, 1.2, 1.2, "mv", { ay: 1.0, per: 3.0, ph: 0.0 }],
      [0, -902.0, 0.6, 1.2, 1.2, "mv", { ay: 1.0, per: 3.0, ph: 0.9 }],
      [0, -903.8, 0.6, 1.2, 1.2, "mv", { ay: 1.0, per: 3.0, ph: 1.8 }],
      [0, -905.6, 0.6, 1.2, 1.2, "mv", { ay: 1.0, per: 3.0, ph: 2.7 }],
      [0, -907.4, 0.6, 1.2, 1.2, "mv", { ay: 1.0, per: 3.0, ph: 3.6 }],
      [0, -909.2, 0.6, 1.2, 1.2, "mv", { ay: 1.0, per: 3.0, ph: 4.5 }],
      [0, -911.0, 0.6, 1.2, 1.2, "mv", { ay: 1.0, per: 3.0, ph: 5.4 }],
      [0, -913.6, 0.8, 2, 2, "cp"],
      [0, -917.1, 0.8, 3, 3, "sweep", { sp: 1.2, n: 1 }],
      [0, -921.1, 0.8, 3, 3, "sweep", { sp: -1.3, n: 1 }],
      [0, -924.6, 0.8, 2, 2, "cp"],
      [0, -930.1, 0.8, 2.4, 7, "belt", { vx: -1.9 }],
      [0, -935.6, 0.8, 2, 2, "cp"],
      [0, -938.3, 0.9, 1.4, 1.4, "mv", { ax: 2.2, per: 3.4, rope: 1 }],
      [0, -940.7, 1.0, 1.4, 1.4, "mv", { ax: -2.2, per: 3.4, rope: 1 }],
      [0, -943.1, 1.1, 1.4, 1.4, "mv", { ax: 2.2, per: 3.4, rope: 1 }],
      [0, -945.8, 1.3, 2, 2, "cp"],
      [0, -948.78, 1.3, 2.4, 2.4, "spin", { w: 1.4 }],
      [0, -951.77, 1.3, 2, 2, "cp"],
      [0, -958.27, 1.3, 2.6, 9, "rope", { n: 3, per: 3.4 }],
      [0, -964.77, 1.3, 2, 2, "cp"],
      [0, -971.77, 1.3, 3.2, 10, "roll", { per: 2.0, sp: 3.1 }],
      [0, -978.77, 1.3, 2, 2, "cp"],
      [0, -981.57, 0.9, 1.6, 1.6, "tramp"],
      [0, -984.07, 0.5, 1.6, 1.6, "tramp"],
      [0, -986.77, 2.5, 2, 2, "cp"],
      [0, -992.27, 2.5, 2.0, 7, "hammer", { hammers: [-2.2, 0, 2.2] }],
      [0, -997.77, 2.5, 2, 2, "cp"],
      [0, -1000.37, 2.5, 1.2, 1.2, "mv", { ay: 1.2, per: 3.2 }],
      [0, -1002.97, 3.6, 2, 2, "cp"],
      [0, -1007.27, 3.6, 1.0, 5],
      [0, -1012.27, 3.9, 3, 3, "end"]], pal: [["#7a64c9", "#b9a3ec"], ["#5d4fa8", "#a596e8"], ["#9a7fe0", "#d4c5ff"]], tro: "#b38cff" },
      { C: [
      [0, -1140, 0, 6, 6, "start"],
      [0, -1147.0, 0, 1.6, 6, "belt", { vd: -2.2 }],
      [0, -1152.0, 0, 2, 2, "cp"],
      [0, -1154.2, 0, 1.2, 1.2, "mv", { ay: 1.0, per: 3.0, ph: 0.0 }],
      [0, -1156.0, 0, 1.2, 1.2, "mv", { ay: 1.0, per: 3.0, ph: 0.9 }],
      [0, -1157.8, 0, 1.2, 1.2, "mv", { ay: 1.0, per: 3.0, ph: 1.8 }],
      [0, -1159.6, 0, 1.2, 1.2, "mv", { ay: 1.0, per: 3.0, ph: 2.7 }],
      [0, -1161.4, 0, 1.2, 1.2, "mv", { ay: 1.0, per: 3.0, ph: 3.6 }],
      [0, -1163.2, 0, 1.2, 1.2, "mv", { ay: 1.0, per: 3.0, ph: 4.5 }],
      [0, -1165.8, 0.2, 2, 2, "cp"],
      [0, -1168.87, 0.2, 2.6, 2.6, "spin", { w: 1.2 }],
      [0, -1172.0, 0.2, 2.6, 2.6, "spin", { w: -1.3 }],
      [0, -1175.06, 0.2, 2, 2, "cp"],
      [0, -1181.06, 0.2, 2.2, 8, "ice", { hammers: [-2.6, -.8, 1, 2.8] }],
      [0, -1187.06, 0.2, 2, 2, "cp"],
      [0, -1189.76, 0.3, 1.4, 1.4, "mv", { ax: 2.2, per: 3.4, rope: 1 }],
      [0, -1192.16, 0.4, 1.4, 1.4, "mv", { ax: -2.2, per: 3.4, rope: 1 }],
      [0, -1194.56, 0.5, 1.4, 1.4, "mv", { ax: 2.2, per: 3.4, rope: 1 }],
      [0, -1197.26, 0.7, 2, 2, "cp"],
      [0, -1203.76, 0.7, 2.6, 9, "rope", { n: 3, per: 3.2 }],
      [0, -1210.26, 0.7, 2, 2, "cp"],
      [0, -1215.76, 0.7, 2.4, 7, "belt", { vx: 2.0 }],
      [0, -1221.26, 0.7, 2, 2, "cp"],
      [0, -1224.76, 0.7, 3, 3, "sweep", { sp: 1.25, n: 1 }],
      [0, -1228.76, 0.7, 3, 3, "sweep", { sp: -1.3, n: 1 }],
      [0, -1232.26, 0.7, 2, 2, "cp"],
      [0, -1239.76, 0.7, 3.2, 11, "roll", { per: 2.0, sp: 3.2 }],
      [0, -1247.26, 0.7, 2, 2, "cp"],
      [0, -1251.56, 0.7, 1.0, 5],
      [0, -1256.06, 0.7, 2, 2, "cp"],
      [0, -1258.66, 0.7, 1.2, 1.2, "mv", { ay: 1.2, per: 3.2 }],
      [0, -1261.26, 1.8, 2, 2, "cp"],
      [0, -1264.06, 1.4, 1.6, 1.6, "tramp"],
      [0, -1266.56, 1.0, 1.6, 1.6, "tramp"],
      [0, -1269.26, 3.0, 2, 2, "cp"],
      [0, -1274.76, 3.0, 2.0, 7, "hammer", { hammers: [-2.2, 0, 2.2] }],
      [0, -1280.26, 3.0, 2, 2, "cp"],
      [0.7, -1282.56, 3.3, 1.0, 1.0],
      [-0.7, -1284.31, 3.6, 1.0, 1.0],
      [0.7, -1286.06, 3.9, 1.0, 1.0],
      [0, -1288.56, 4.1, 2, 2, "cp"],
      [0, -1290.76, 4.1, 1.2, 1.2, "mv", { ay: 1.0, per: 2.8, ph: 0.0 }],
      [0, -1292.56, 4.1, 1.2, 1.2, "mv", { ay: 1.0, per: 2.8, ph: 0.9 }],
      [0, -1294.36, 4.1, 1.2, 1.2, "mv", { ay: 1.0, per: 2.8, ph: 1.8 }],
      [0, -1296.16, 4.1, 1.2, 1.2, "mv", { ay: 1.0, per: 2.8, ph: 2.7 }],
      [0, -1297.96, 4.1, 1.2, 1.2, "mv", { ay: 1.0, per: 2.8, ph: 3.6 }],
      [0, -1300.56, 4.3, 2, 2, "cp"],
      [0, -1303.36, 3.9, 1.6, 1.6, "tramp"],
      [0, -1306.56, 6.5, 3, 3, "end"]], pal: [["#5fe0c0", "#c9f7ec"], ["#7aa8ff", "#d6e4ff"], ["#b38cff", "#e6dbff"], ["#4fc3a1", "#bff0e0"]], tro: "#5fe0c0" }];
    OB.stages = [];
    STAGES.forEach((S, si) => { let cpN = 0; const PAL = S.pal; const SG = { si, start: null, end: null, cpN: 0 }; OB.stages.push(SG);
    S.C.forEach(([x, d, top, w, dd, kind, ex], i) => { const big = kind === "start" || kind === "end" || kind === "cp"; const th = big ? .6 : .34; const [c1, c2] = kind === "cp" ? ["#5fd08a", "#c9f5d9"] : kind === "end" ? ["#f2cf72", "#fff2c4"] : kind === "start" ? ["#8fa0c8", "#e6ebf7"] : PAL[i % PAL.length];
      const g = new THREE.Group(); g.position.set(x, top - th / 2, -d); oadd(g); let mat;
      if (kind === "tramp") { mat = new THREE.MeshStandardMaterial({ color: "#8fc3ec", roughness: .4 }); const rim = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2 + .05, th, 28), mat); g.add(rim); }
      else if (kind === "van") { mat = new THREE.MeshStandardMaterial({ map: vanT, roughness: .5, transparent: true, opacity: .85 }); g.add(new THREE.Mesh(new THREE.BoxGeometry(w, th, dd), mat)); }
      else if (kind === "spin") { mat = new THREE.MeshStandardMaterial({ color: "#b9a3ec", roughness: .45 }); const disc = new THREE.Group(); g.add(disc); disc.add(new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, th, 40), mat));
        const top2 = new THREE.Mesh(new THREE.CircleGeometry(w / 2 - .04, 40), new THREE.MeshStandardMaterial({ roughness: .6, map: cvTex(256, 256, (g2, W) => { for (let k = 0; k < 8; k++) { g2.fillStyle = k % 2 ? "#e2d8ff" : "#c9b6ff"; g2.beginPath(); g2.moveTo(W / 2, W / 2); g2.arc(W / 2, W / 2, W / 2, k * Math.PI / 4, (k + 1) * Math.PI / 4); g2.fill(); } }) })); top2.rotation.x = -Math.PI / 2; top2.position.y = th / 2 + .005; disc.add(top2); ex.disc = disc; }
      else if (kind === "belt") { mat = new THREE.MeshStandardMaterial({ color: "#2b2e35", roughness: .6 }); g.add(new THREE.Mesh(new THREE.BoxGeometry(w, th, dd), mat));
        const bt = cvTex(64, 128, g2 => { g2.fillStyle = "#3a3e48"; g2.fillRect(0, 0, 64, 128); g2.strokeStyle = "#ffd27a"; g2.lineWidth = 7; g2.lineCap = "round"; [24, 88].forEach(y => { g2.beginPath(); g2.moveTo(12, y + 18); g2.lineTo(32, y); g2.lineTo(52, y + 18); g2.stroke(); }); }); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(1, dd / 1.2);
        const belt = new THREE.Mesh(new THREE.PlaneGeometry(w - .1, dd - .05), new THREE.MeshStandardMaterial({ map: bt, roughness: .7 })); belt.rotation.x = -Math.PI / 2; if (ex.vd < 0) belt.rotation.z = Math.PI; if (ex.vx) { bt.center.set(.5, .5); bt.rotation = ex.vx > 0 ? Math.PI / 2 : -Math.PI / 2; bt.repeat.set(dd / 1.2, w / 1.2); } belt.position.y = th / 2 + .006; g.add(belt);
        [-1, 1].forEach(sg => { const roll = new THREE.Mesh(new THREE.CylinderGeometry(th / 2 + .02, th / 2 + .02, w + .04, 16), new THREE.MeshStandardMaterial({ color: "#d9dde3", metalness: .6, roughness: .3 })); roll.rotation.z = Math.PI / 2; roll.position.z = sg * dd / 2; g.add(roll); });
        ANIM.push(t => { if (OB_G.visible) bt.offset.y = -t * Math.abs(ex.vd || ex.vx) / 1.2; }); }
      else if (kind === "ice") { mat = new THREE.MeshStandardMaterial({ color: "#cfeaff", roughness: .05, metalness: .15, transparent: true, opacity: .9 }); g.add(new THREE.Mesh(RB(w, th, dd, .06), mat));
        const shine = new THREE.Mesh(new THREE.PlaneGeometry(w - .1, dd - .1), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: .25 })); shine.rotation.x = -Math.PI / 2; shine.position.y = th / 2 + .006; g.add(shine); }
      else { mat = new THREE.MeshStandardMaterial({ color: c1, roughness: .45 }); g.add(new THREE.Mesh(RB(w, th, dd, Math.min(.08, w / 6)), mat)); const cap = new THREE.Mesh(new THREE.BoxGeometry(w - .02, .05, dd - .02), new THREE.MeshStandardMaterial({ color: c2, roughness: .6 })); cap.position.y = th / 2; g.add(cap); }
      g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
      const pl = { i: -5, ob: true, x, d, x0: x, d0: d, top, top0: top, th, w: kind === "spin" ? w * .82 : w, dd: kind === "spin" ? dd * .82 : dd, g, mat, mv: kind === "mv" ? ex : null, solid: true, van: kind === "van", stand: 0, back: 0, vx: 0, vd: 0, obStart: kind === "start", obEnd: kind === "end",
        belt: kind === "belt" ? ex : null, spin: kind === "spin" ? ex : null, ice: kind === "ice" };
      if (kind === "mv" && ex.rope) { const rm = new THREE.MeshStandardMaterial({ color: "#d9c7a6", roughness: .9 }); [-1, 1].forEach(sg => { const r2 = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 5, 6), rm); r2.position.set(sg * (w / 2 - .12), th / 2 + 2.5, 0); g.add(r2); }); }
      if (kind === "mv" && ex.ay && ex.ph != null) { const col = new THREE.Mesh(new THREE.CylinderGeometry(.18, .22, 8, 10), new THREE.MeshStandardMaterial({ color: "#2b2e35", roughness: .5, metalness: .3 })); col.position.y = -th / 2 - 4; g.add(col); }
      if (kind === "rope") { // palang rendah yang nyapu jembatan bolak-balik: lompat pas lewat
        const RP = { x, d, dd, w, top, n: ex.n, per: ex.per, bars: [], pos: [] }; OB.ropes = OB.ropes || []; OB.ropes.push(RP);
        const bm = new THREE.MeshStandardMaterial({ color: "#ff5c8a", roughness: .35, emissive: "#5a0d28" });
        [-1, 1].forEach(sg => { const rail = new THREE.Mesh(new THREE.BoxGeometry(.12, .5, dd), new THREE.MeshStandardMaterial({ color: "#2b2e35", roughness: .5 })); rail.position.set(x + sg * (w / 2 + .1), top + .1, -d); oadd(rail); });
        for (let k = 0; k < ex.n; k++) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, w + .2, 10), bm); bar.rotation.z = Math.PI / 2; oadd(bar); RP.bars.push(bar); RP.pos.push(0); }
        ANIM.push(t => { if (!OB_G.visible || Math.abs(st.d - d) > 60) return; for (let k = 0; k < RP.n; k++) { const ph = k * Math.PI * 2 / RP.n; const bd2 = d + Math.sin(t * Math.PI * 2 / RP.per + ph) * (dd / 2 - .35); RP.pos[k] = bd2; RP.bars[k].position.set(x, top + .28, -bd2); } }); }
      if (kind === "roll") { // bola gede menggelinding ke arah pemain, harus menghindar ke samping
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, 1.2, 24, 1, true), new THREE.MeshStandardMaterial({ color: "#2b2e35", roughness: .5, side: THREE.DoubleSide })); pipe.rotation.x = Math.PI / 2; pipe.position.set(x, top + .8, -(d - dd / 2 - .3)); oadd(pipe);
        [-1, 1].forEach(sg => { const rail = new THREE.Mesh(new THREE.BoxGeometry(.08, .25, dd), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .5 })); rail.position.set(x + sg * (w / 2 - .04), top + .12, -d); oadd(rail); });
        const R = { x, d1: d - dd / 2, d2: d + dd / 2, w, top, per: ex.per, sp: ex.sp, t: 0, balls: [] }; OB.rollers = OB.rollers || []; OB.rollers.push(R);
        const ballM = ["#e84a5f", "#3d8bfd", "#f5b700", "#2ec27e"].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .35 })); let bi = 0;
        ANIM.push((t, dt2) => { if (!OB_G.visible || Math.abs(st.d - (R.d1 + R.d2) / 2) > 70) return; const dt = Math.min(.05, dt2 || .016); R.t -= dt;
          if (R.t <= 0) { R.t = R.per * (.75 + Math.random() * .5); const lane = [-1, 0, 1][Math.random() * 3 | 0] * (w / 2 - .55); const m = new THREE.Mesh(new THREE.SphereGeometry(.42, 20, 14), ballM[bi++ % 4]); m.castShadow = true; oadd(m); R.balls.push({ m, x: x + lane, d: R.d1 - .3, y: top + .42, vy: 0, rot: 0 }); }
          for (let k = R.balls.length - 1; k >= 0; k--) { const b = R.balls[k]; b.d += R.sp * dt; b.rot += R.sp * dt / .5; if (b.d > R.d2) { b.vy -= 12 * dt; b.y += b.vy * dt; } b.m.position.set(b.x, b.y, -b.d); b.m.rotation.x = -b.rot; if (b.y < top - 12) { OB_G.remove(b.m); R.balls.splice(k, 1); } } }); }
      if (kind === "wind") { // kipas angin di samping jembatan, anginnya datang-pergi
        const fanX = x - Math.sign(ex.fx) * (w / 2 + 1.1); const zone = { x1: x - w / 2 - .3, x2: x + w / 2 + .3, d1: d - dd / 2, d2: d + dd / 2, y1: top - .2, y2: top + 2.2, fx: ex.fx, per: ex.per, on: 0 }; OB.winds = OB.winds || []; OB.winds.push(zone);
        for (let k = 0; k < 3; k++) { const fd = d - dd / 2 + dd * (k + .5) / 3; const fg = new THREE.Group(); fg.position.set(fanX, top + .7, -fd); fg.rotation.y = Math.sign(ex.fx) > 0 ? Math.PI / 2 : -Math.PI / 2; oadd(fg);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(.55, .07, 10, 28), new THREE.MeshStandardMaterial({ color: "#8fc3ec", roughness: .4 })); fg.add(ring); const hub = new THREE.Group(); fg.add(hub);
          for (let b = 0; b < 4; b++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(.18, .5, .03), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .5 })); bl.position.y = .26; const pv = new THREE.Group(); pv.rotation.z = b * Math.PI / 2; pv.add(bl); hub.add(pv); }
          const stand = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .7 + 4, 8), new THREE.MeshStandardMaterial({ color: "#2b2e35" })); stand.position.y = -(.7 + 4) / 2; fg.add(stand);
          ANIM.push((t, dt2) => { if (OB_G.visible) hub.rotation.z += (dt2 || .016) * (4 + zone.on * 22); }); }
        const strk = []; const sm = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false });
        for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.9, .03), sm); m.position.set(x, top + .3 + Math.random() * 1.6, -(d - dd / 2 + Math.random() * dd)); m.userData.o = Math.random() * 4; oadd(m); strk.push(m); }
        ANIM.push(t => { if (!OB_G.visible) return; zone.on = Math.sin(t * Math.PI * 2 / zone.per) > .1 ? 1 : 0; sm.opacity = zone.on * .55; strk.forEach(m => { m.position.x = x - Math.sign(zone.fx) * 2 + ((t * 6 + m.userData.o) % 4) * Math.sign(zone.fx); }); }); }
      if (ex && ex.hammers) ex.hammers.forEach((hd, k) => { // palu ayun di atas jembatan
        const py = top + 3.2, L = 2.6; const piv = new THREE.Group(); piv.position.set(x, py, -(d + hd)); oadd(piv);
        const beam = new THREE.Mesh(new THREE.BoxGeometry(3.6, .14, .14), new THREE.MeshStandardMaterial({ color: "#2b2e35", roughness: .5 })); beam.position.set(x, py + .1, -(d + hd)); oadd(beam);
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, L, 8), new THREE.MeshStandardMaterial({ color: "#d9dde3", metalness: .6, roughness: .3 })); arm.position.y = -L / 2; piv.add(arm);
        const head = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .7, 18), new THREE.MeshStandardMaterial({ color: "#e84a5f", roughness: .35, emissive: "#4a0a14" })); head.rotation.z = Math.PI / 2; head.position.y = -L; piv.add(head);
        const hm = { x, d: d + hd, py, L, amp: .85, per: 3.4 + k * .6, ph: k * 1.7, a: 0, av: 0 }; OB.hammers = OB.hammers || []; OB.hammers.push(hm);
        ANIM.push(t => { if (!OB_G.visible) return; const a = hm.amp * Math.sin(t * Math.PI * 2 / hm.per + hm.ph); hm.av = a - hm.a; hm.a = a; piv.rotation.z = a; }); });
      if (kind === "cp") { pl.cp = ++cpN; const pole = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 1.6, 8), new THREE.MeshStandardMaterial({ color: "#ffffff" })); pole.position.set(w / 2 - .3, th / 2 + .8, -(dd / 2 - .3)); g.add(pole);
        const fl = new THREE.Mesh(new THREE.PlaneGeometry(.6, .4), new THREE.MeshStandardMaterial({ color: "#c9ccd3", side: THREE.DoubleSide })); fl.position.set(w / 2 - .3 + .3, th / 2 + 1.4, -(dd / 2 - .3)); g.add(fl); pl.flag = fl; }
      if (kind === "tramp") { pl.tramp = true; pl.sq = 0; const pad = new THREE.Group(); g.add(pad); const m = new THREE.Mesh(new THREE.CircleGeometry(w / 2 - .06, 28), new THREE.MeshStandardMaterial({ color: "#33395f", roughness: .8 })); m.rotation.x = -Math.PI / 2; m.position.y = th / 2 + .01; pad.add(m); const star = new THREE.Mesh(new THREE.CircleGeometry(.25, 5), new THREE.MeshBasicMaterial({ color: "#ffd27a" })); star.rotation.x = -Math.PI / 2; star.position.y = th / 2 + .015; pad.add(star); pl.pad = pad; }
      if (kind === "sweep") { const n = ex.n; const hub = new THREE.Group(); hub.position.y = th / 2; g.add(hub); const post = new THREE.Mesh(new THREE.CylinderGeometry(.12, .16, .5, 14), new THREE.MeshStandardMaterial({ color: "#2b2e35", metalness: .4, roughness: .4 })); post.position.y = .25; hub.add(post);
        const L = w / 2 - .05; for (let k = 0; k < n; k++) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, L * 2, 12), new THREE.MeshStandardMaterial({ color: "#e84a5f", roughness: .4, emissive: "#5a0d18" })); bar.rotation.z = Math.PI / 2; bar.rotation.y = k * Math.PI / n; bar.position.y = .38; hub.add(bar); }
        OB.sweeps.push({ pl, hub, n, L, sp: ex.sp, a: 0, y: .38 }); }
      if (kind === "end") { const tro = new THREE.Group(); tro.position.y = th / 2; g.add(tro); const ped = new THREE.Mesh(new THREE.CylinderGeometry(.25, .33, .4, 20), new THREE.MeshStandardMaterial({ color: S.tro, metalness: .6, roughness: .3, emissive: S.tro, emissiveIntensity: .25 })); ped.position.y = .2; tro.add(ped);
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(.32, .12, .45, 20, 1, true), ped.material); cup.position.y = .7; tro.add(cup); const st3 = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 8), ped.material); st3.position.y = 1.05; tro.add(st3);
        const T3 = auraTex(); const glo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T3.glow, transparent: true, depthWrite: false, opacity: .6 })); glo.scale.set(2.6, 2.6, 1); glo.position.y = .8; tro.add(glo);
        ANIM.push(t => { if (OB_G.visible) { tro.rotation.y = t * 1.2; glo.material.opacity = .45 + Math.sin(t * 3) * .15; } }); }
      if (kind === "start") { SG.start = pl; if (si === 0) OB.start = pl; } if (kind === "end") SG.end = pl;
      pl.stage = si; PLATS.push(pl); OB.plats.push(pl); }); SG.cpN = cpN; });
    OB.stars = STARS.map(([x, d, y]) => { const m = new THREE.Mesh(PG_GEO.star || pgGeo().star, new THREE.MeshStandardMaterial({ color: "#ffd27a", emissive: "#ffb020", emissiveIntensity: .7, metalness: .4, roughness: .3 })); m.scale.set(5, 5, 4); m.position.set(x, y, -d); oadd(m);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: auraTex().glow, transparent: true, depthWrite: false, opacity: .5 })); gl.scale.set(1.1, 1.1, 1); m.add(gl); gl.scale.set(.25, .25, 1); return { m, x, d, y, got: false }; });
    ANIM.push(t => { if (!OB_G.visible) return; OB.stars.forEach((s2, k) => { s2.m.rotation.y = t * 2 + k; s2.m.position.y = s2.y + Math.sin(t * 2.4 + k) * .08; s2.m.visible = !s2.got; }); });
    OB.portals = [];
    const mkPortal = (x, d, y0, label, sub, col, to) => { const pg = new THREE.Group(); pg.position.set(x, y0, -d); oadd(pg);
      const rm = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .55, roughness: .3 }); const ring = new THREE.Mesh(new THREE.TorusGeometry(.62, .08, 12, 40), rm); ring.position.y = .85; pg.add(ring);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(.56, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .5, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); disc.position.y = .85; pg.add(disc);
      const lockM = new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, map: cvTex(128, 128, g => { g.font = "80px sans-serif"; g.textAlign = "center"; g.fillText("🔒", 64, 92); }) }); const lock = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), lockM); lock.position.y = .85; lock.position.z = .01; pg.add(lock);
      const lb = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .42), new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, map: cvTex(320, 104, g => { g.fillStyle = "#fff"; g.font = "800 40px Manrope, sans-serif"; g.textAlign = "center"; g.fillText(label, 160, 46); if (sub) { g.font = "600 26px Manrope, sans-serif"; g.fillStyle = col; g.fillText(sub, 160, 88); } }) })); lb.position.y = 1.85; pg.add(lb);
      const P2 = { x, d, y: y0, to, ring, disc, lock, rm, col }; OB.portals.push(P2);
      ANIM.push(t => { if (!OB_G.visible) return; const locked = typeof to === "number" && to > AURA.max; disc.material.opacity = locked ? .12 : .38 + Math.sin(t * 3) * .14; ring.rotation.z = t; lock.visible = locked; rm.color.set(locked ? "#8a8f99" : col); rm.emissiveIntensity = locked ? .05 : .55; });
      return P2; };
    mkPortal(4.0, -97.8, 0, "KELUAR", "", "#8fc3ec", "exit");
    [1, 2, 3, 4].forEach(k => mkPortal(-4.0 + (k - 1) * 2.0, -97.6, 0, "TAHAP " + (k + 1), "aura " + AURA_LV[k + 1].n.toLowerCase(), STAGES[k].tro, k));
    OB.stages.forEach((SG, si) => { if (si) mkPortal(SG.start.x + 2.2, SG.start.d + 2.0, SG.start.top, "KEMBALI", "", "#8fc3ec", "hub"); });
    // tulisan nama tahap di start tiap tahap
    OB.stages.forEach((SG, si) => { if (!si) return; const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .62), new THREE.MeshBasicMaterial({ transparent: true, map: cvTex(512, 124, g => { g.fillStyle = "rgba(20,22,40,.75)"; g.fillRect(0, 0, 512, 124); g.fillStyle = "#fff"; g.font = "800 44px Manrope, sans-serif"; g.textAlign = "center"; g.fillText("TAHAP " + (si + 1), 256, 56); g.fillStyle = STAGES[si].tro; g.font = "700 28px Manrope, sans-serif"; g.fillText("hadiah: aura " + AURA_LV[si + 1].n.toLowerCase(), 256, 98); }) }));
      sg.position.set(SG.start.x, SG.start.top + 2.7, -(SG.start.d - 2.4)); sg.rotation.y = Math.PI; oadd(sg); });
    if (false) { const ex2 = { x: 2.2, d: -98.0 }; OB.exit = ex2; const pg = new THREE.Group(); pg.position.set(ex2.x, 0, -ex2.d); pg.rotation.y = -.6; oadd(pg);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.75, .09, 12, 40), new THREE.MeshStandardMaterial({ color: "#8fc3ec", emissive: "#2f6fb0", emissiveIntensity: .7, roughness: .3 })); ring.position.y = .95; pg.add(ring);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(.68, 32), new THREE.MeshBasicMaterial({ color: "#cfe6ff", transparent: true, opacity: .55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); disc.position.y = .95; pg.add(disc);
      const lb = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .26), new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, map: cvTex(300, 72, g => { g.fillStyle = "#fff"; g.font = "800 40px Manrope, sans-serif"; g.textAlign = "center"; g.fillText("KELUAR", 150, 50); }) })); lb.position.y = 1.95; pg.add(lb);
      ANIM.push(t => { if (OB_G.visible) { disc.material.opacity = .4 + Math.sin(t * 3) * .15; ring.rotation.z = t; } }); }
    // papan juara tiap tahap
    const mkBoard = (bx, bd, by, rot, sub, col) => {
    const bc = document.createElement("canvas"); bc.width = 512; bc.height = 640; const btex = new THREE.CanvasTexture(bc); btex.colorSpace = THREE.SRGBColorSpace;
    const bg = new THREE.Group(); bg.position.set(bx, by, -bd); bg.rotation.y = rot; oadd(bg);
    const frame = new THREE.Mesh(RB(2.1, 2.6, .12, .05), new THREE.MeshStandardMaterial({ color: "#2b2e35", roughness: .5 })); frame.position.y = 1.9; bg.add(frame);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 2.44), new THREE.MeshBasicMaterial({ map: btex })); face.position.set(0, 1.9, .065); bg.add(face);
    [-.8, .8].forEach(x => { const lg = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .7, 8), frame.material); lg.position.set(x, .35, 0); bg.add(lg); });
    return rows => { const g = bc.getContext("2d"), W = 512, H = 640; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#1d2240"); gr.addColorStop(1, "#3a2d5c"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = "#ffd27a"; g.font = "900 46px Manrope, sans-serif"; g.textAlign = "center"; g.fillText("🏆 PAPAN JUARA", W / 2, 70); g.fillStyle = "rgba(255,255,255,.6)"; g.font = "600 22px Manrope, sans-serif"; g.fillStyle = col || "rgba(255,255,255,.6)"; g.fillText(sub, W / 2, 104);
      g.textAlign = "left"; (rows || []).slice(0, 10).forEach((r, k) => { const y = 160 + k * 46; g.fillStyle = k === 0 ? "rgba(255,210,122,.22)" : k % 2 ? "rgba(255,255,255,.04)" : "rgba(255,255,255,.08)"; g.fillRect(24, y - 32, W - 48, 42);
        g.fillStyle = ["#ffd27a", "#d9dde3", "#e0a77a"][k] || "#ffffff"; g.font = "800 26px Manrope, sans-serif"; g.fillText(String(k + 1), 40, y); g.fillStyle = "#fff"; g.font = "700 26px Manrope, sans-serif"; g.fillText(String(r.nama || "?").slice(0, 16), 84, y);
        g.textAlign = "right"; g.fillStyle = "#9ff0c0"; g.font = "800 26px Manrope, sans-serif"; g.fillText((r.ms / 1000).toFixed(2) + "s", W - 40, y); g.textAlign = "left"; });
      if (!rows || !rows.length) { g.fillStyle = "rgba(255,255,255,.7)"; g.font = "600 26px Manrope, sans-serif"; g.textAlign = "center"; g.fillText("belum ada yang finish.", W / 2, 300); g.fillText("jadi yang pertama?", W / 2, 340); }
      btex.needsUpdate = true; };
    };
    OB.boards = OB.stages.map((SG, si) => si === 0 ? mkBoard(-3.9, -102.0, 0, 2.55, "Tahap 1 · aura emas", "#ffd27a") : mkBoard(SG.start.x - 2.4, SG.start.d - 2.0, SG.start.top, 2.55, `Tahap ${si + 1} · aura ${AURA_LV[si + 1].n.toLowerCase()}`, STAGES[si].tro));
    OB.drawBoard = (rows, si = 0) => { if (OB.boards[si]) OB.boards[si](rows); };
    OB.boards.forEach(f => f([]));
    // papan petunjuk
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .6), new THREE.MeshBasicMaterial({ transparent: true, map: cvTex(512, 128, g => { g.fillStyle = "rgba(20,22,40,.75)"; g.fillRect(0, 0, 512, 128); g.fillStyle = "#fff"; g.font = "800 44px Manrope, sans-serif"; g.textAlign = "center"; g.fillText("MENARA OBBY", 256, 58); g.fillStyle = "#ffd27a"; g.font = "600 24px Manrope, sans-serif"; g.fillText("lompat ke balok pertama = timer jalan", 256, 98); }) }));
    sign.position.set(0, 2.7, 102.4); sign.rotation.y = Math.PI; oadd(sign);
    ANIM.push((t, dt2) => { if (!OB_G.visible) return; const dt = Math.min(.05, dt2 || .016); OB.plats.forEach(p => { if (p.spin && p.spin.disc) p.spin.disc.rotation.y += p.spin.w * dt; }); OB.sweeps.forEach(s => { s.a += s.sp * dt; s.hub.rotation.y = s.a; s.hub.position.set(0, s.pl.th / 2, 0); }); });
  }
  // sapuan palang: kena = mental
  function obSweepHit() { for (const s of OB.sweeps) { const p = s.pl, by = p.top + s.y; if (st.y > by + .05 || st.y + 1.0 < by - .1) continue; const dx = st.x - p.x, dd = st.d - p.d; if (Math.hypot(dx, dd) > s.L + .3) continue;
      for (let k = 0; k < s.n; k++) { const a = s.a + k * Math.PI / s.n; const ux = Math.cos(a), ud = -Math.sin(a); const proj = dx * ux + dd * ud; const px = dx - ux * proj, pd = dd - ud * proj; const dist = Math.hypot(px, pd);
        if (dist < .38 && Math.abs(proj) < s.L) { const nx = px / (dist || 1), nd = pd / (dist || 1); const side = Math.sign(proj) || 1; const tx = -ud * side, td = ux * side; st.kx = (tx * 2.8 + nx * 1.6); st.kd = (td * 2.8 + nd * 1.6); st.vy = 3; st.grounded = false; st.plat = null; puff(st.x, st.y + .4, st.d, 1); onObby && onObby({ t: "hit" }); return; } } } }
  function obMech(dt) { const p = st.plat;
    if (p && p.ob && st.grounded !== false) {
      if (p.belt) { st.x += (p.belt.vx || 0) * dt; st.d += (p.belt.vd || 0) * dt; }
      if (p.spin) { const a = p.spin.w * dt, dx = st.x - p.x, dd = st.d - p.d; st.x = p.x + dx * Math.cos(a) - dd * Math.sin(a); st.d = p.d + dx * Math.sin(a) + dd * Math.cos(a); st.wdir = (st.wdir || 0) - a; } }
    (OB.winds || []).forEach(z => { if (z.on && st.x > z.x1 && st.x < z.x2 && st.d > z.d1 && st.d < z.d2 && st.y > z.y1 && st.y < z.y2) st.x += z.fx * dt; });
    (OB.rollers || []).forEach(R => R.balls.forEach(b => { if (Math.hypot(st.x - b.x, st.d - b.d) < .66 && st.y < b.y + .35 && st.y + 1 > b.y - .4) { st.kd = R.sp * 1.3; st.kx = (st.x >= b.x ? 1 : -1) * 1.2; st.vy = 3; st.grounded = false; st.plat = null; puff(st.x, st.y + .4, st.d, 1); onObby && onObby({ t: "hit" }); } }));
    (OB.ropes || []).forEach(RP => { if (Math.abs(st.x - RP.x) > RP.w / 2 + .2 || st.y > RP.top + .4 || st.y < RP.top - .5) return; RP.pos.forEach(bd2 => { if (Math.abs(st.d - bd2) < .28) { st.kd = (st.d > bd2 ? 1 : -1) * 2.4; st.vy = 3; st.grounded = false; st.plat = null; puff(st.x, st.y + .3, st.d, .8); onObby && onObby({ t: "hit" }); } }); });
    (OB.hammers || []).forEach(h => { const hx = h.x + Math.sin(h.a) * h.L, hy = h.py - Math.cos(h.a) * h.L; if (Math.abs(st.d - h.d) < .55 && Math.hypot(st.x - hx, st.y + .5 - hy) < .75) { const dir = Math.sign(h.av) || 1; st.kx = dir * 2.6; st.kd = 0; st.vy = 3; st.grounded = false; st.plat = null; puff(st.x, st.y + .5, st.d, 1.1); onObby && onObby({ t: "hit" }); } });
    if (OB.run) OB.stars.forEach(s2 => { if (!s2.got && Math.hypot(st.x - s2.x, st.d - s2.d) < .7 && Math.abs(st.y + .5 - s2.y) < 1.0) { s2.got = true; confetti(s2.x, s2.y, s2.d, 25); onObby && onObby({ t: "ob-star", n: OB.stars.filter(q => q.got).length, of: OB.stars.length }); } }); }
  function obStage(k) { OB.cur = k; OB.run = false; OB.cp = null; OB.backT = 0; OB.plats.forEach(p => { if (p.flag) p.flag.material.color.set("#c9ccd3"); }); OB.stars.forEach(q => { q.got = false; }); obRespawn(true); onObby && onObby({ t: "ob-stage", n: k + 1 }); }
  function obReset() { OB.cur = 0; OB.run = false; OB.cp = null; OB.falls = 0; OB.backT = 0; OB.plats.forEach(p => { if (p.flag) p.flag.material.color.set("#c9ccd3"); if (p.van) { p.solid = true; p.stand = 0; p.g.visible = true; } }); OB.stars.forEach(q => { q.got = false; }); obRespawn(true); onObby && onObby({ t: "ob-reset" }); }
  function obExit() { OB.run = false; OB.cp = null; OB.backT = 0; const p = OB.portal; st.x = p.x + 1.9; st.d = p.d - .6; st.y = 0; st.vy = 0; st.kx = st.kd = 0; st.grounded = true; st.plat = null; st.wdir = -Math.PI / 2; st.yaw = -Math.PI / 2; onObby && onObby({ t: "ob-exit" }); }
  function obRespawn(full) { const p = full || !OB.cp ? (OB.stages[OB.cur || 0].start) : OB.cp; st.x = p.x; st.d = p.d; st.y = p.top; st.vy = 0; st.kx = st.kd = 0; st.vx = st.vd = 0; st.grounded = true; st.plat = p; st.wdir = Math.PI; st.yaw = Math.PI; }
  function obLand(p) { if (!p || !p.ob) return; if (p.obStart) { if (OB.run && !OB.cp) { OB.run = false; OB.stars.forEach(q => { q.got = false; }); onObby && onObby({ t: "ob-reset" }); } return; }
    if (!OB.run && !OB.cp) { OB.run = true; OB.t0 = performance.now(); OB.falls = 0; onObby && onObby({ t: "ob-start", of: OB.stages[OB.cur || 0].cpN, stage: (OB.cur || 0) + 1 }); }
    if (p.cp && (!OB.cp || OB.cp.cp < p.cp)) { OB.cp = p; p.flag.material.color.set("#5fd08a"); confetti(p.x, p.top + 1.2, p.d, 40); onObby && onObby({ t: "ob-cp", n: p.cp, of: OB.stages[OB.cur || 0].cpN }); }
    if (p.obEnd && OB.run) { OB.run = false; const ms = Math.round(performance.now() - OB.t0); confetti(st.x, st.y + 1.4, st.d, 160); const lv = (OB.cur || 0) + 1, baru = lv > AURA.max; if (baru) AURA.max = lv; AURA.pakai = Math.max(AURA.pakai, lv); auraSave(); me3.setAuraLv(AURA.pakai); OB.cp = null; OB.backT = 5; onObby && onObby({ t: "ob-win", stage: lv, baru, aura: AURA_LV[lv].n, last: lv >= 5, ms, falls: OB.falls, stars: OB.stars.filter(q => q.got).length, of: OB.stars.length }); } }
  const BDAY_POS = { x: 5.2, d: 3.4, rot: -1.235 };
  // ---------- Papan ulang tahun anak Casa di lobi + dekorasi ultah kalau ada yang ultah hari ini ----------
  const BDAY = { list: [], today: [], board: null };
  const BDAY_G = new THREE.Group(); BDAY_G.visible = false; scene.add(BDAY_G);
  {
    const BX = BDAY_POS.x, BD = BDAY_POS.d, ROT = BDAY_POS.rot;
    const bc = document.createElement("canvas"); bc.width = 640; bc.height = 820; const btex = new THREE.CanvasTexture(bc); btex.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.Group(); g.position.set(BX, 0, -BD); g.rotation.y = ROT; scene.add(g);
    const wood = new THREE.MeshStandardMaterial({ color: "#8a5a34", roughness: .7 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.2, .1), wood); frame.position.y = 1.75; g.add(frame);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.05), new THREE.MeshStandardMaterial({ map: btex, roughness: .9 })); face.position.set(0, 1.75, .055); g.add(face);
    [-.7, .7].forEach(x => { const lg = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, .7, 8), wood); lg.position.set(x, .35, 0); g.add(lg); });
    const topper = new THREE.Mesh(new THREE.ConeGeometry(.16, .32, 16), new THREE.MeshStandardMaterial({ color: "#f4a7bf", roughness: .5 })); topper.position.set(0, 3.0, 0); g.add(topper);
    DECOR_BLOCKS.push([BX - .9, BX + .9, BD - .35, BD + .35]);
    BDAY.draw = () => { const c = bc.getContext("2d"), W = 640, H = 820, today = BDAY.today.length > 0;
      const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, today ? "#ffe1ec" : "#fdf6ea"); gr.addColorStop(1, today ? "#ffd27a" : "#f3e6d2"); c.fillStyle = gr; c.fillRect(0, 0, W, H);
      for (let k = 0; k < 60; k++) { c.fillStyle = ["#f4a7bf", "#8fc3ec", "#f2cf72", "#8fd6b6", "#b9a3ec"][k % 5]; c.globalAlpha = .35; c.fillRect((k * 97) % W, (k * 53) % 120, 8, 14); } c.globalAlpha = 1;
      c.fillStyle = "#4a2d1a"; c.textAlign = "center"; c.font = "900 52px Manrope, sans-serif"; c.fillText("🎂 ULANG TAHUN", W / 2, 92); c.font = "700 30px Manrope, sans-serif"; c.fillStyle = "#8a5a34"; c.fillText("anak-anak Casa", W / 2, 134);
      let y = 190;
      if (today) { c.fillStyle = "#e84a5f"; c.fillRect(30, y - 40, W - 60, 120); c.fillStyle = "#fff"; c.font = "900 34px Manrope, sans-serif"; c.fillText("HARI INI ULANG TAHUN!", W / 2, y); c.font = "800 40px Manrope, sans-serif"; c.fillText(BDAY.today.map(b => b.name).join(" & ").slice(0, 26), W / 2, y + 52); y += 130; }
      const BL = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
      const rows = BDAY.list.filter(b => b.days > 0).slice(0, today ? 7 : 9);
      c.textAlign = "left"; c.fillStyle = "#4a2d1a"; c.font = "800 26px Manrope, sans-serif"; c.fillText("Yang sebentar lagi:", 40, y + 10); y += 56;
      rows.forEach((b, k) => { c.fillStyle = k % 2 ? "rgba(255,255,255,.35)" : "rgba(255,255,255,.65)"; c.fillRect(30, y - 34, W - 60, 52);
        c.fillStyle = "#e84a5f"; c.font = "900 24px Manrope, sans-serif"; c.fillText(`${b.day} ${BL[b.month - 1]}`, 44, y); c.fillStyle = "#3a2a1e"; c.font = "700 28px Manrope, sans-serif"; c.fillText(String(b.name).slice(0, 18), 170, y);
        c.textAlign = "right"; c.fillStyle = "#8a5a34"; c.font = "600 22px Manrope, sans-serif"; c.fillText(b.days === 1 ? "besok!" : `${b.days} hari lagi`, W - 44, y); c.textAlign = "left"; y += 58; });
      if (!BDAY.list.length) { c.textAlign = "center"; c.fillStyle = "#8a5a34"; c.font = "600 26px Manrope, sans-serif"; c.fillText("belum ada data ulang tahun", W / 2, 420); }
      btex.needsUpdate = true; };
    BDAY.draw();
    // dekorasi pesta di lobi (cuma kelihatan kalau ada yang ultah hari ini)
    const COLS = ["#f4a7bf", "#8fc3ec", "#f2cf72", "#8fd6b6", "#b9a3ec", "#ff8a8a"];
    const balloons = []; let sd = 3; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const NBL = 34, bIm = new THREE.InstancedMesh(new THREE.SphereGeometry(.28, 14, 10), new THREE.MeshStandardMaterial({ roughness: .25, metalness: .1 }), NBL); BDAY_G.add(bIm);
    const sPos = new Float32Array(NBL * 6); const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3)); BDAY_G.add(new THREE.LineSegments(sGeo, new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: .7 })));
    for (let k = 0; k < NBL; k++) { const side = k % 2 ? 1 : -1; const x = side * (4 + rnd() * 13), d = 1 + rnd() * 10.5, y = 2.2 + rnd() * 2.6; bIm.setColorAt(k, new THREE.Color(COLS[k % COLS.length])); balloons.push({ x, d, y, ph: rnd() * 6 }); }
    const BM = new THREE.Matrix4(), BQ = new THREE.Quaternion(), BV = new THREE.Vector3(), BS = new THREE.Vector3(1, 1.2, 1), BE = new THREE.Euler();
    // spanduk huruf
    const bunt = new THREE.Group(); BDAY_G.add(bunt); BDAY.bunt = bunt;
    BDAY.buildBunting = () => { while (bunt.children.length) bunt.remove(bunt.children[0]); const txt = ("SELAMAT ULANG TAHUN " + BDAY.today.map(b => b.name.split(" ")[0]).join(" & ")).toUpperCase().slice(0, 34); const n = txt.length, span = Math.min(30, n * .62);
      [...txt].forEach((ch, k) => { const t = k / Math.max(1, n - 1); const x = -span / 2 + span * t, y = 4.7 - Math.sin(t * Math.PI) * .55; if (ch === " ") return;
        const f = new THREE.Mesh(new THREE.PlaneGeometry(.5, .62), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, map: cvTex(96, 120, c => { c.fillStyle = COLS[k % COLS.length]; c.beginPath(); c.moveTo(0, 0); c.lineTo(96, 0); c.lineTo(48, 120); c.closePath(); c.fill(); c.fillStyle = "#3a2a1e"; c.font = "900 52px Manrope, sans-serif"; c.textAlign = "center"; c.fillText(ch, 48, 58); }) }));
        f.position.set(x, y - .3, -7.5); bunt.add(f); });
      const rope = new THREE.Mesh(new THREE.TorusGeometry(span / 2, .01, 4, 40, Math.PI), new THREE.MeshBasicMaterial({ color: "#ffffff" })); rope.rotation.z = Math.PI; rope.scale.y = .55 / (span / 2); rope.position.set(0, 4.72, -7.5); bunt.add(rope); };
    // confetti jatuh
    const NC = 260, cpos = new Float32Array(NC * 3), ccol = new Float32Array(NC * 3); const C3 = new THREE.Color();
    for (let k = 0; k < NC; k++) { cpos[k * 3] = (rnd() - .5) * 40; cpos[k * 3 + 1] = rnd() * 6; cpos[k * 3 + 2] = -(rnd() * 12); C3.set(COLS[k % COLS.length]); ccol[k * 3] = C3.r; ccol[k * 3 + 1] = C3.g; ccol[k * 3 + 2] = C3.b; }
    const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.BufferAttribute(cpos, 3)); cg.setAttribute("color", new THREE.BufferAttribute(ccol, 3));
    const conf = new THREE.Points(cg, new THREE.PointsMaterial({ size: .09, vertexColors: true, transparent: true, opacity: .9 })); BDAY_G.add(conf);
    // kue besar di depan papan
    const cake = new THREE.Group(); cake.position.set(BX + Math.sin(ROT) * 1.3, 0, -(BD - Math.cos(ROT) * 1.3)); BDAY_G.add(cake);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(.45, .5, .7, 24), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .5 })); ped.position.y = .35; cake.add(ped);
    const t1 = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .3, 28), new THREE.MeshStandardMaterial({ color: "#f4a7bf", roughness: .6 })); t1.position.y = .85; cake.add(t1);
    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .24, 28), new THREE.MeshStandardMaterial({ color: "#fff4e6", roughness: .6 })); t2.position.y = 1.12; cake.add(t2);
    const flames = []; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; const cd = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .12, 6), new THREE.MeshStandardMaterial({ color: COLS[k] })); cd.position.set(Math.cos(a) * .18, 1.3, Math.sin(a) * .18); cake.add(cd);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffcf5a" })); fl.scale.y = 1.6; fl.position.set(Math.cos(a) * .18, 1.39, Math.sin(a) * .18); cake.add(fl); flames.push(fl); }
    const warm = new THREE.PointLight("#ffb36b", 1.2, 10); warm.position.set(0, 4, -6); BDAY_G.add(warm);
    DECOR_BLOCKS.push([cake.position.x - .55, cake.position.x + .55, -cake.position.z - .55, -cake.position.z + .55]);
    ANIM.push((t, dt2) => { if (!BDAY_G.visible) return; const dt = Math.min(.05, dt2 || .016);
      balloons.forEach((b, k) => { const y = b.y + Math.sin(t * 1.2 + b.ph) * .12; BQ.setFromEuler(BE.set(0, 0, Math.sin(t * .9 + b.ph) * .08)); BM.compose(BV.set(b.x, y, -b.d), BQ, BS); bIm.setMatrixAt(k, BM); sPos.set([b.x, y - .36, -b.d, b.x, .02, -b.d], k * 6); }); bIm.instanceMatrix.needsUpdate = true; sGeo.attributes.position.needsUpdate = true;
      for (let k = 0; k < NC; k++) { cpos[k * 3 + 1] -= dt * (.5 + (k % 5) * .12); cpos[k * 3] += Math.sin(t * 2 + k) * dt * .2; if (cpos[k * 3 + 1] < 0) cpos[k * 3 + 1] = 5.8; } cg.attributes.position.needsUpdate = true;
      flames.forEach((f, k) => { f.scale.y = 1.4 + Math.sin(t * 18 + k * 2) * .35; }); topper.rotation.y = t; warm.intensity = 1 + Math.sin(t * 3) * .2; });
  }
  const SPOTS = [["Lobi", "⛲", 0, 1.6, 0], ["Balkon", "🏛️", 20, 5.6, Math.PI], ["Biru Malam", "💙", 0, 13.4, 0], ["Senja", "🌅", 6, 25.4, 0], ["Taman Mint", "🌿", 0, 37.4, 0], ["Salju", "❄️", -11, 51.4, 0], ["Sakura", "🌸", -4, 63.4, 0], ["Langit Malam", "🌙", -9, 75.4, 0], ["Lavender", "💜", 11, 87.4, 0], ["Ruang Penghargaan", "🏆", 0, DEPTH + 1.4, 0], ["Ruang Rahasia", "🗝️", -23.1, 94, -Math.PI / 2], ["Ruang Admin", "🔐", 26, 43, Math.PI / 2]];
  let SHOW_SECRET = false;
  function goSpot(name) { if (name === "Ruang Admin" && !ADM.ok) return; st.vy = 0; st.grounded = true; st.plat = null; st.slide = null; const sp = SPOTS.find(q => q[0] === name); if (!sp) return; if (name === "Ruang Rahasia" && !SECRET.open) { if (!SHOW_SECRET && !SECRET.guest) return; SECRET.open = true; SECRET.t = 1; SECRET.shelf.position.z = -(SR.door + 2.4); }
    if (st.sitting) standUp(); st.target = null; st.vx = st.vd = 0; st.x = sp[2]; st.d = sp[3]; st.y = groundAt(st.x, st.d); st.yaw = sp[4]; st.wdir = sp[4]; st.pitch = 0;
    st.cx = st.x - Math.sin(st.yaw) * 4.6; st.cd = st.d - Math.cos(st.yaw) * 4.6; st.cdist = null; stream(st.x, st.d); }
  function jumpTo(i) { st.vy = 0; st.grounded = true; st.plat = null; st.slide = null;
    const s = SLOTS[i]; if (!s) return;
    let x = s.x + s.nx * 1.6, d = s.d - s.nz * 1.6;
    if (blocked(x, d)) { x = s.x + s.nx * 2.2; d = s.d - s.nz * 2.2; }
    st.x = x; st.d = d; st.y = groundAt(x, d); st.yaw = Math.atan2(-s.nx, s.nz); st.wdir = st.yaw; st.dir = "back";
    st.cx = x - Math.sin(st.yaw) * 4.6; st.cd = d - Math.cos(st.yaw) * 4.6;
    stream(st.x, st.d);
  }


  function sitDown() { const sp = st.canSit; if (!sp) return false; st.sitting = sp; if (sp.dir != null) st.wdir = sp.dir; st.target = null; st.vx = st.vd = 0; onSeat && onSeat(true); return true; }
  // isi papan pesan: kertas warna-warni ditempel pakai pin
  function drawBoard(list) { const c = BOARD.cv; if (!c) return; const g = c.getContext("2d"), W2 = c.width, H2 = c.height;
    g.fillStyle = "#c69a63"; g.fillRect(0, 0, W2, H2); let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 9000; i++) { g.fillStyle = rnd() < .5 ? "rgba(120,80,40,.28)" : "rgba(240,210,160,.3)"; g.fillRect(rnd() * W2, rnd() * H2, 2 + rnd() * 3, 2 + rnd() * 2); }
    const COL = { kuning: "#fff3a6", pink: "#ffd0e0", biru: "#cde9ff", hijau: "#d6f5cf", ungu: "#e6dbff", oranye: "#ffe0c2" };
    if (!list.length) { g.fillStyle = "#fffaf0"; g.save(); g.translate(W2 / 2, H2 / 2); g.rotate(-.03); g.fillRect(-520, -150, 1040, 300); g.fillStyle = "#3a2f45"; g.font = "700 64px \"Chalkboard SE\", \"Comic Sans MS\", cursive"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Belum ada pesan.", 0, -40); g.font = "600 48px \"Chalkboard SE\", \"Comic Sans MS\", cursive"; g.fillText("Jadi yang pertama nulis di sini ✎", 0, 50); g.restore(); BOARD.tex.needsUpdate = true; return; }
    const cols = 7, rows = 3, cw = W2 / cols, ch = H2 / rows; const show = list.slice(0, cols * rows);
    show.forEach((m, i) => { const r = Math.floor(i / cols), k = i % cols; sd = 101 + i * 7; const cx = cw * (k + .5) + (rnd() - .5) * 30, cy = ch * (r + .5) + (rnd() - .5) * 24, w = cw * .84, h = ch * .8;
      g.save(); g.translate(cx, cy); g.rotate((rnd() - .5) * .12);
      g.fillStyle = "rgba(0,0,0,.22)"; g.fillRect(-w / 2 + 6, -h / 2 + 8, w, h);
      g.fillStyle = COL[m.color] || COL.kuning; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = "rgba(0,0,0,.05)"; g.fillRect(-w / 2, h / 2 - 20, w, 20);
      g.fillStyle = "#3a2f45"; g.textAlign = "center"; g.textBaseline = "middle"; let fs = 34; g.font = `700 ${fs}px "Chalkboard SE", "Comic Sans MS", cursive`;
      const words = String(m.body || "").split(/\s+/); let lines = [], ln = ""; words.forEach(wd => { const tr = ln ? ln + " " + wd : wd; if (g.measureText(tr).width > w - 36 && ln) { lines.push(ln); ln = wd; } else ln = tr; }); lines.push(ln);
      if (lines.length > 5) { lines = lines.slice(0, 5); lines[4] = lines[4].replace(/.{0,2}$/, "…"); }
      lines.forEach((l, q) => g.fillText(l, 0, -18 + (q - (lines.length - 1) / 2) * 40));
      g.fillStyle = "rgba(58,47,69,.6)"; g.font = "600 24px Manrope, sans-serif"; g.fillText("— " + (m.author || "anonim"), 0, h / 2 - 38);
      g.fillStyle = ["#e84a5f", "#2f8fd8", "#ffcf4a", "#4caf50"][i % 4]; g.beginPath(); g.arc(0, -h / 2 + 14, 11, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,.6)"; g.beginPath(); g.arc(-3, -h / 2 + 11, 4, 0, 7); g.fill();
      g.restore(); });
    BOARD.tex.needsUpdate = true; }
  // fisika lompat beneran (cuma di ruang rahasia, buat Obby Casa)
  const inSR = () => st.x < -HALL_W / 2 - .3;
  const platHit = (x, d) => PLATS.some(p => p.solid && Math.abs(x - p.x) < p.w / 2 + .22 && Math.abs(d - p.d) < p.dd / 2 + .22 && st.y < p.top - .28 && st.y + 1.0 > p.top - p.th);
  const platUnder = (x, d, y) => { let g = d < -90 ? -60 : 0, gp = null; for (const p of PLATS) if (p.solid && Math.abs(x - p.x) < p.w / 2 + .1 && Math.abs(d - p.d) < p.dd / 2 + .1 && p.top <= y + .26 && p.top > g) { g = p.top; gp = p; } return [g, gp]; };
  function stepPlats(dt, tt) { PLATS.forEach(p => { const ox = p.x, od = p.d;
      if (p.mv) { const k = Math.sin(tt * 2 * Math.PI / p.mv.per + (p.mv.ph || 0)); if (p.mv.ax) p.x = p.x0 + k * p.mv.ax; if (p.mv.ad) p.d = p.d0 + k * p.mv.ad; if (p.mv.ay) p.top = p.top0 + k * p.mv.ay; p.g.position.set(p.x, p.top - p.th / 2, -p.d); }
      p.vx = p.x - ox; p.vd = p.d - od;
      if (p.tramp && p.sq > 0) { p.sq = Math.max(0, p.sq - dt * 2.5); p.pad.position.y = -Math.sin(p.sq * Math.PI * 3) * p.sq * .12; }
      if (p.van) { if (p.stand > 0) { p.stand += dt; if (p.stand > .8) { p.solid = false; p.stand = 0; p.back = 2.4; } }
        if (!p.solid) { p.back -= dt; if (p.back <= 0) p.solid = true; }
        p.g.visible = p.solid; p.mat.opacity = p.stand > 0 ? (Math.sin(p.stand * 40) > 0 ? .9 : .3) : .85; } });
    if (OBBY.trophy) { const tr = OBBY.trophy; tr.stG.rotation.y = tt * 1.6; tr.stG.position.y = .85 + Math.sin(tt * 2) * .08; tr.ring.rotation.z = tt * .6; tr.glo.material.opacity = .4 + Math.sin(tt * 2.4) * .12; } }
  // cari tempat kosong terdekat terus pindah ke situ
  function unstick() { st.stuckT = 0; const y0 = st.y; for (let k = 1; k < 60; k++) { const a = k * 2.4, r = .25 + k * .09; const x = st.x + Math.cos(a) * r, d = st.d + Math.sin(a) * r; st.y = groundAt(x, d); if (!blocked(x, d) && !platHit(x, d)) { st.x = x; st.d = d; st.vy = 0; st.grounded = true; st.plat = null; puff(x, st.y, d, .6); return true; } } st.y = y0; return false; }
  function api_jump() { if (st.sitting) standUp(); if (st.slide) return; if ((st.grounded !== false || (st.coyote || 0) > 0) && !(st.vy > 0)) { st.coyote = 0; st.vy = inOB() ? 7.3 : 6.3; st.grounded = false; puff(st.x, st.y, st.d, .7); onObby && onObby({ t: "jump" }); } else st.jbuf = .14; }
  function stepPhys(dt) {
    let py = st.y; let [g, gp] = platUnder(st.x, st.d, py); const gb = inSR() ? 0 : groundAt(st.x, st.d); if (gb >= g) { g = gb; gp = null; }
    if (st.vy <= 0 && st.grounded !== false && py > g && py - g < .4) { st.y = py = g; }
    if (st.vy > 0 || py > g + .001) { if (st.vy <= 0) st.boing = false; st.vy -= (st.vy > 0 ? (st.jumpHeld || st.boing ? 19 : 34) : 27) * dt; st.vy = Math.max(st.vy, -22); st.y += st.vy * dt; st.grounded = false;
      if (st.vy > 0) { for (const p of PLATS) if (p.solid && Math.abs(st.x - p.x) < p.w / 2 + .1 && Math.abs(st.d - p.d) < p.dd / 2 + .1 && py + 1.0 <= p.top - p.th + .02 && st.y + 1.0 > p.top - p.th) { st.y = p.top - p.th - 1.0; st.vy = 0; } }
      if (st.y <= g) { const iv = -st.vy; st.y = g; st.vy = 0; st.grounded = true; if (st.jbuf > 0) { st.jbuf = 0; st.rejump = true; } if (PIT.inside && PIT.inside(st.x, st.d) && iv > 1.5) PIT.splash(st.x, st.d, Math.min(1.4, iv / 5)); if (iv > 3) { puff(st.x, g, st.d, Math.min(1.6, iv / 7)); onObby && onObby({ t: "land", v: iv }); } landOn(gp); } }
    else { st.y = g; st.vy = 0; st.grounded = true; if (gp !== st.plat) landOn(gp); }
    if (st.grounded && gp && gp.tramp && st.plat !== gp) landOn(gp);
    st.gy = g;
    if (st.grounded && gp && (gp.vx || gp.vd)) { const nx = st.x + gp.vx, nd = st.d + gp.vd; if (!blocked(nx, nd)) { st.x = nx; st.d = nd; } }
    if (st.grounded && gp && gp.van && !gp.stand) gp.stand = .001;
    if (st.grounded && gp && gp.last && OBBY.slide && Math.hypot(st.x - OBBY.slide.x0, st.d - OBBY.slide.d0) < .75) { st.slide = { t: 0 }; onObby && onObby({ t: "slide" }); }
    if (st.rejump) { st.rejump = false; if (st.grounded && !st.slide) { st.vy = inOB() ? 7.3 : 6.3; st.grounded = false; puff(st.x, st.y, st.d, .7); onObby && onObby({ t: "jump" }); } } }
  function stopSwing() { if (!st.swing) return; st.swing = null; st.x = SWING.x - .9; st.d = SWING.d; st.y = 0; st.vy = 0; st.grounded = true; }
  function swingStep(dt) { st.swing.t += dt; const amp = Math.min(.75, .15 + st.swing.t * .1); SWING.th = Math.sin(st.swing.t * 2.1) * amp;
    const Ls = 2.17; st.x = SWING.x - Math.sin(SWING.th) * Ls; st.d = SWING.d; st.y = 2.82 - Math.cos(SWING.th) * Ls; st.wdir = Math.PI / 2; st.vx = st.vd = 0; st.gy = 0; st.grounded = true; }
  function slideStep(dt) { const S = OBBY.slide; st.slide.t += dt / S.dur; const k = Math.min(1, st.slide.t); const [x, d, y, a] = S.at(k); st.x = x; st.d = d; st.y = y; st.wdir = a; st.vx = st.vd = 0; st.gy = y;
    if (k >= 1) { st.slide = null; st.y = 0; st.vy = 0; st.grounded = true; st.plat = null; st.kx = Math.cos(a) * 0; const ex = S.at(1); st.kx = Math.sin(ex[3]) * 3; st.kd = Math.cos(ex[3]) * 3; } }
  function landOn(p) { const prev = st.plat; st.plat = p; if (p && p.ob) { obLand(p); if (!p.tramp) return; }
    if (p && p.tramp) { st.vy = 10.5; st.boing = true; st.grounded = false; st.spinT = .9; p.sq = 1; puff(p.x, .3, p.d, 1.8); st.plat = null; onObby && onObby({ t: "boing" }); return; }
    if (p) { if (p.i === 0 && !OBBY.run) { OBBY.run = true; OBBY.t0 = performance.now(); OBBY.max = 0; onObby && onObby({ t: "start" }); }
      if (OBBY.run && p.i > OBBY.max) { OBBY.max = p.i; if (!p.last) onObby && onObby({ t: "step", n: p.i, of: 9 }); }
      if (p.last && OBBY.run) { OBBY.run = false; const sec = (performance.now() - OBBY.t0) / 1000; me3.aura.visible = true; try { localStorage.setItem("casa-galeri-aura", "1"); } catch {} confetti(st.x, st.y + 1.4, st.d, 120); const bx = st.x, by = st.y, bd = st.d; [0, 350, 700, 1050, 1400].forEach((ms, k) => setTimeout(() => burst(bx + (Math.random() - .5) * 3, by + 1.4 + Math.random(), bd + (Math.random() - .5) * 3, (k * .19 + .05) % 1), ms)); onObby && onObby({ t: "win", s: sec }); } }
    else if (prev && OBBY.run) { OBBY.run = false; onObby && onObby({ t: "fall", n: OBBY.max, of: 9 }); } }
  // Foto Hari Ini: bingkai yang dapet sorot cahaya emas
  let DAILY = null;
  function dailyFx(s) {
    if (!DAILY) { const beamT = (() => { const c = document.createElement("canvas"); c.width = 16; c.height = 128; const g = c.getContext("2d"); const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "rgba(255,214,110,0)"); gr.addColorStop(.35, "rgba(255,214,110,.55)"); gr.addColorStop(1, "rgba(255,214,110,.05)"); g.fillStyle = gr; g.fillRect(0, 0, 16, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
      const G = new THREE.Group(); scene.add(G);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(.35, .85, 3.4, 24, 1, true), new THREE.MeshBasicMaterial({ map: beamT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); beam.position.y = 1.7; G.add(beam);
      const ring = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshBasicMaterial({ map: auraTex().ring, transparent: true, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .03; G.add(ring);
      const sp = []; for (let i = 0; i < 10; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: auraTex().star, transparent: true, depthWrite: false })); m.userData.o = i / 10; G.add(m); sp.push(m); }
      const lbl = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const c = document.createElement("canvas"); c.width = 512; c.height = 110; const g = c.getContext("2d"); g.fillStyle = "rgba(40,30,10,.78)"; g.beginPath(); rrect(g, 4, 4, 504, 102, 50); g.fill(); g.fillStyle = "#ffd27a"; g.font = "800 50px Manrope, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("✨ Foto Hari Ini", 256, 58); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(), transparent: true, depthWrite: false }));
      lbl.scale.set(1.5, .32, 1); lbl.position.y = 2.75; G.add(lbl);
      DAILY = { G, beam, ring, sp };
      ANIM.push(t => { const D = DAILY; D.ring.rotation.z = t * .5; D.beam.material.opacity = .75 + Math.sin(t * 2) * .2;
        D.sp.forEach((m, i) => { const k = (t * .3 + m.userData.o) % 1, a = i * 2.4 + t * .7; m.position.set(Math.cos(a) * .55, .1 + k * 2.8, Math.sin(a) * .25); const z = .12 * Math.sin(Math.PI * k) + .02; m.scale.set(z, z, 1); m.material.opacity = Math.sin(Math.PI * k); }); }); }
    DAILY.G.position.set(s.x + s.nx * .75, (s.y || 0), -s.d + s.nz * .75); }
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
    if (steer) { st.target = null; if (st.sitting) standUp(); st.danceT = 0; if (st.swing) stopSwing(); if (st.sleeping) st.sleeping = false; }
    // arah yang diinginkan di dunia
    let wx = 0, wd = 0;
    if (steer) { const fb = [Math.sin(st.yaw), Math.cos(st.yaw)], rb = [Math.cos(st.yaw), -Math.sin(st.yaw)]; wx = ix * rb[0] + iy * fb[0]; wd = ix * rb[1] + iy * fb[1]; }
    else if (st.target && !st.sitting) { const dx = st.target.x - st.x, dd = st.target.d - st.d, dist = Math.hypot(dx, dd); if (dist < .2) st.target = null; else { const s2 = Math.min(1, dist / .6); wx = dx / dist * s2; wd = dd / dist * s2; } }
    const run = st.run || k.Shift; const vmax = run ? 5.4 : 3;
    const onIce = (Math.hypot(st.x - ICE.x, st.d - ICE.d) < ICE.r && st.y < .1) || !!(st.plat && st.plat.ice && st.grounded !== false); const air = st.grounded === false; const acc = onIce ? 1.3 : air ? ((wx || wd) ? 9 : 2.5) : (wx || wd) ? 10 : 13;
    st.vx += (wx * vmax - st.vx) * Math.min(1, dt * acc); st.vd += (wd * vmax - st.vd) * Math.min(1, dt * acc);
    if (st.pitFly) { const f = st.pitFly; f.t += dt / .75; const k = Math.min(1, f.t); st.x = f.x0 + (f.x1 - f.x0) * k; st.d = f.d0 + (f.d1 - f.d0) * k; st.y = Math.sin(Math.PI * k) * 1.5 + (1 - k) * st.y * 0; st.vx = st.vd = 0; st.spinT = k < .9 ? .5 : 0;
      if (k >= 1) { st.pitFly = null; st.y = 0; st.vy = 0; st.grounded = true; PIT.splash(st.x, st.d, 1.35); puff(st.x, .3, st.d, 1.2); onObby && onObby({ t: "boing" }); } }
    else if (st.swing) swingStep(dt);
    else if (st.slide) slideStep(dt);
    else if (!st.sitting) {
      const kd2 = Math.exp(-2.4 * dt); st.kx = (st.kx || 0) * kd2; st.kd = (st.kd || 0) * kd2; if (Math.hypot(st.kx, st.kd) < .05) st.kx = st.kd = 0;
      const nx = st.x + (st.vx + st.kx) * dt, nd = st.d + (st.vd + st.kd) * dt;
      // pinguin nggak bisa nembus pinguin lain (tapi kalau udah keburu nempel, boleh menjauh)
      const sr = inSR(); const okH = (x, d) => { if (platHit(x, d)) return false; if (!sr) { const gh = groundAt(x, d); if (gh - st.y >= .5) return false; if (st.grounded !== false && st.y - gh >= .5 && groundAt(st.x, st.d) - gh >= .5) return false; }
        for (const v of others.values()) { if (v.sit || Math.abs((v.y || 0) - st.y) > 1) continue; const dn = Math.hypot(v.x - x, v.d - d); if (dn < .62 && dn < Math.hypot(v.x - st.x, v.d - st.d)) return false; } return true; };
      // kalau udah terlanjur nyangkut di dalam benda (misal jatuh dari obby), boleh jalan keluar
      const stuck = blocked(st.x, st.d) || platHit(st.x, st.d);
      if (stuck) { st.stuckT = (st.stuckT || 0) + dt; if (st.stuckT > 1.2) unstick(); } else st.stuckT = 0;
      if (stuck || (!blocked(nx, st.d) && okH(nx, st.d))) st.x = nx; else { st.vx = 0; st.kx = -st.kx * .35; }
      if (stuck || (!blocked(st.x, nd) && okH(st.x, nd))) st.d = nd; else { st.vd = 0; st.kd = -st.kd * .35; }
      stepPhys(dt); if (!sr && OBBY.run) { OBBY.run = false; onObby && onObby({ t: "quit" }); }
      if (st.jbuf > 0) st.jbuf -= dt;
      if (st.jumpHeld && st.grounded !== false && !(st.vy > 0) && !st.sitting) api_jump();
      if (st.grounded !== false && !(st.vy > 0)) st.coyote = .14; else st.coyote = Math.max(0, (st.coyote || 0) - dt);
      if (st.target && !st.vx && !st.vd) st.target = null;
    }
    if (PLATS.length && inSR()) stepPlats(dt, now / 1000);
    if (st.sleeping) { st.vx = st.vd = 0; st.zzT = (st.zzT || 0) - dt; if (st.zzT <= 0) { st.zzT = 2.6; popEmote(() => ({ x: st.x, d: st.d }), "💤"); } }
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
    const inPitNow = PIT.inside && PIT.inside(st.x, st.d) && st.y < .3; if (!inPitNow) st.dive = false;
    if (PIT.inside) { const P2 = []; if (inPitNow) P2.push({ x: st.x, d: st.d, sp: Math.hypot(st.vx, st.vd) / 3 + (st.dive ? .3 : 0), top: 1.2 }); others.forEach(v => { if (PIT.inside(v.x, v.d) && (v.y || 0) < .3) P2.push({ x: v.x, d: v.d, sp: Math.min(1.5, Math.hypot(v.tx - v.x, v.td - v.d) * 3), top: 1.2 }); }); PIT.pushers = P2;
      if (st.dive) { st.bubT = (st.bubT || 0) - dt; if (st.bubT <= 0) { st.bubT = 1.4 + Math.random(); popEmote(() => ({ x: st.x, d: st.d }), "🫧"); } } }
    const y = st.sitting ? st.sitting.y + .05 : inPitNow ? st.y - (st.dive ? .74 : .16) : st.y;
    if (st.hugT > 0) st.hugT -= dt; if (st.pushT > 0) st.pushT -= dt; if (st.spinT > 0) st.spinT = Math.max(0, st.spinT - dt);
    if (st.emo) { st.emo.t += dt; if (st.emo.t > st.emo.dur) st.emo = null; }
    animPenguin(me3, { x: st.x, y, d: st.d, dir: st.wdir || 0, moving, speed, run, jump: st.jumpT > 0 ? 1 - st.jumpT / .6 : (st.grounded === false ? 0 : -1), dance: st.danceT > 0, sit: !!st.sitting || !!st.swing, sitDir: st.swing || st.sleeping ? Math.PI - (st.wdir || 0) : st.sitting && st.sitting.dir != null ? Math.PI - st.sitting.dir : undefined, sleep: !!st.sleeping, hug: st.hugT > 0, push: st.pushT > 0, emo: st.emo, spin: st.spinT > 0 ? (1 - st.spinT / .9) * Math.PI * 4 : 0 }, dt, now / 1000);
    shadow.position.set(st.x, .012 + (st.gy != null ? st.gy : st.y), -st.d); shadow.visible = !st.sitting;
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
      const inAdm = st.x > HALL_W / 2 + .3;
      const hitCam = st.d < -90 ? false : inAdm ? (qx > ADM.x2 - .3 || qd < ADM.d1 + .3 || qd > ADM.d2 - .3 || qx < ADM.x1 + .3) : inSec ? (qx < SR.x1 + .3 || qd < SR.d1 + .3 || qd > SR.d2 - .3 || (qx > SR.x2 - .2 && Math.abs(qd - SR.door) > SR.dw - .2))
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
    if (st.cine) { const c = st.cine; c.t += dt; const u0 = Math.min(1, c.t / c.dur); const u = u0 * u0 * (3 - 2 * u0);
      const fx = Math.sin(st.wdir || 0), fz = Math.cos(st.wdir || 0), sx = fz, sz = -fx, H0 = .95 + st.y;
      const P = [[st.x + fx * 3.2, H0 + 3.6, st.d + fz * 3.2], [st.x + sx * 3.4 + fx * 1.2, H0 + 2.0, st.d + sz * 3.4 + fz * 1.2], [st.x + sx * 2.6 - fx * 2.2, H0 + 1.5, st.d + sz * 2.6 - fz * 2.2], [st.cx, Math.min(5.4, camY + st.y), st.cd]];
      const T = [[st.x, H0 - .3, st.d], [st.x, H0, st.d], [st.x + fx * 2, H0 + .4, st.d + fz * 2], [st.x + fwd[0] * 1.4, .95 + st.y, st.d + fwd[1] * 1.4]];
      const cr = pts => new THREE.CatmullRomCurve3(pts.map(([x, y, d]) => new THREE.Vector3(x, y, -d)), false, "centripetal").getPoint(u);
      camera.position.copy(cr(P)); camera.lookAt(cr(T)); if (u0 >= 1) { st.cine = null; onCine && onCine(false); } }
    else if (st.fp) { const eye = (st.sitting ? (st.sitting.y || 0) + .78 : st.sleeping ? .75 : 1.02) + st.y * (st.sitting ? 0 : 1); const lk = Math.max(-1.2, Math.min(1.2, (.3 - st.pitch) * 1.6));
      camera.position.set(st.x + fwd[0] * .18, eye, -(st.d + fwd[1] * .18)); camera.lookAt(st.x + fwd[0] * 3, eye + lk, -(st.d + fwd[1] * 3)); st.cx = st.x; st.cd = st.d; me3.root.visible = false; }
    else { if (!st.hideMe) me3.root.visible = true;
    camera.position.set(st.cx, Math.min(st.x < -HALL_W / 2 - .3 ? 5.7 : 99, camY + st.y), -st.cd);
    camera.lookAt(st.x + fwd[0] * 1.4, .95 + st.y, -(st.d + fwd[1] * 1.4)); }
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
    OB_G.visible = st.d < -60; BDAY_G.visible = BDAY.today.length > 0 && st.d > -1 && st.d < 16 && Math.abs(st.x) < 23;
    if (inOB()) { if (st.y < -9) { OB.falls++; obRespawn(); onObby && onObby({ t: "ob-fall" }); } obSweepHit(); obMech(dt);
      OB.pcool = Math.max(0, (OB.pcool || 0) - dt);
      if (!OB.run && !(OB.pcool > 0)) for (const P2 of OB.portals) { if (Math.hypot(st.x - P2.x, st.d - P2.d) < .65 && Math.abs(st.y - P2.y) < .8) { OB.pcool = 1.2;
          if (P2.to === "exit") obExit(); else if (P2.to === "hub") { obStage(0); } else if (P2.to > AURA.max) { onObby && onObby({ t: "ob-locked", n: P2.to + 1, need: P2.to }); st.d += .8; } else obStage(P2.to); break; } }
      if (OB.backT > 0) { OB.backT -= dt; if (OB.backT <= 0) obReset(); } }
    const zn = st.d < -90 ? 95 : st.x < -HALL_W / 2 - .5 ? 98 : st.x > HALL_W / 2 + .5 ? 96 : st.d > DEPTH ? 99 : (st.d < 12 && st.y > 2.4) ? 97 : zoneOf(st.d); if (zn !== st.zone) { st.zone = zn; setFx(zn === 95 ? null : zn >= 96 ? (zn === 98 ? "firefly" : "dust") : ZONES[zn].fx); onZone && onZone(zn === 95 ? "Menara Obby" : zn === 99 ? "Ruang Penghargaan" : zn === 98 ? "Ruang Rahasia" : zn === 97 ? "Balkon" : zn === 96 ? "Ruang Admin" : ZONES[zn].name, zn); }
    // penghargaan terdekat
    let ba = -1, bad = 2.2; if (st.d > DEPTH) AWARD_SPOTS.forEach(sp => { const dd = Math.hypot(sp.x - st.x, sp.d - st.d); if (dd < bad) { bad = dd; ba = sp.i; } });
    if (ba !== st.award) { st.award = ba; onAward && onAward(ba); if (ba >= 0) { const sp = AWARD_SPOTS.find(q => q.i === ba); if (sp) confetti(sp.x, 1.6, sp.d, 60); } }
    if (sun.castShadow) { sun.position.set(st.x - 6, 14, -st.d + 8); sun.target.position.set(st.x, 0, -st.d); }
    stepFx(dt, now); stepOthers(dt, now); stepFish(dt, now); { const tt = now / 1000; for (let i = 0; i < ANIM.length; i++) ANIM[i](tt, dt); }
    // pinguin lain yang paling deket (buat tombol sapa) & tempat spesial (piano)
    { let bo = null, bdist = 2; others.forEach((v, id) => { if (!ADM.ok && v.x > HALL_W / 2 + .2) return; const dd = Math.hypot(v.x - st.x, v.d - st.d); if (dd < bdist) { bdist = dd; bo = id; } });
      if (bo !== st.nearOther) { st.nearOther = bo; onNearOther && onNearOther(bo ? { id: bo, name: others.get(bo).name } : null); }
      const low = st.y < 1;
      const sp = (SECRET_G.visible && Math.hypot(st.x - OB.portal.x, st.d - OB.portal.d) < 2.3) ? "obby" : (ADM.ok && ADM.book && st.x > HALL_W / 2 + .5 && Math.hypot(st.x - ADM.book.x, st.d - ADM.book.d) < 1.5) ? "tamu" : !low && !(PIT.inside && PIT.inside(st.x, st.d)) ? null : (PIT.inside && Math.hypot(st.x - PIT.x, st.d - PIT.d) < 2.7) ? "kolam" : (ADM.ok && st.x > HALL_W / 2 + .5 && ADM.win && Math.hypot(st.x - ADM.win.x, st.d - ADM.win.d) < 1.9) ? "jendela" : (ADM.ok && st.x > HALL_W / 2 + .5 && ADM.sofa && Math.hypot(st.x - ADM.sofa.x, st.d - ADM.sofa.d) < 2.0) ? "sofa" : (ADM.ok && st.x > HALL_W / 2 + .5 && ADM.radio && Math.hypot(st.x - ADM.radio.x, st.d - ADM.radio.d) < 1.8) ? "rekaman" : (ADM.ok && st.x > HALL_W / 2 + .5 && ADM.desk && Math.hypot(st.x - ADM.desk.x, st.d - ADM.desk.d) < 1.8) ? "surat" : (!ADM.ok && st.x > HALL_W / 2 - 2.2 && Math.abs(st.d - ADM.door) < 1.6) ? "staff" : (st.d > DEPTH + 1 && Math.abs(st.x - BOARD.x) < 3.8 && st.d < BOARD.d && st.d > BOARD.d - 4.2) ? "board" : Math.hypot(PIANO.x - st.x, PIANO.d - st.d) < 2.3 ? "piano" : Math.hypot(FOUNT.x - st.x, FOUNT.d - st.d) < 3.9 ? "fountain" : Math.hypot(POND.x - st.x, POND.d - st.d) < 4.3 ? "pond"
        : Math.hypot(SAKURA.x - st.x, SAKURA.d - st.d) < 3.7 ? "sakura" : Math.hypot(SCOPE.x - st.x, SCOPE.d - st.d) < 2.5 ? "telescope" : (Math.hypot(SWING.x - st.x, SWING.d - st.d) < 2.2 || st.swing) ? "swing" : (Math.abs(FLOWER.x - st.x) < 3.0 && Math.abs(FLOWER.d - st.d) < 3.0) ? "flowers" : (st.d > NIGHT.d1 + .5 && st.d < NIGHT.d2 - .5 && st.x > -HALL_W / 2) ? "lantern" : (!SECRET.open && st.x < -19.3 && Math.abs(st.d - SR.door) < 2.4) ? "shelf" : (SECRET.open && SECRET.DJ && Math.hypot(SECRET.DJ.x - st.x, SECRET.DJ.d - st.d) < 2) ? "party" : null;
      if (sp !== st.spot) { st.spot = sp; onSpot && onSpot(sp); } }
    // pintu rahasia kebuka kalau semua ikan udah ketemu
    if (!SECRET.open && st.spot === "shelf" && FISH.every(f => f.got)) { SECRET.open = true; SECRET.t = 0; confetti(-21, 1.6, SR.door, 60); onSecret && onSecret("open"); }
    if (SECRET.open && SECRET.t < 1) { SECRET.t = Math.min(1, SECRET.t + dt / 1.6); const e = 1 - Math.pow(1 - SECRET.t, 3); SECRET.shelf.position.z = -(SR.door + 2.4 * e); }
    // tamu undangan admin: begitu keluar dari ruang rahasia, lemari nutup lagi (kecuali udah punya 9 ikan / admin)
    if (ADM.guest) { const inside = st.x > ADM.x1 + .2 && st.d > ADM.d1 && st.d < ADM.d2; if (inside) ADM.guestIn = true; else if (ADM.guestIn && st.x < ADM.x1 - .8) { ADM.guest = false; ADM.guestIn = false; setStaffFn(ADM.staff); onAdmGuest && onAdmGuest(false); } }
    if (SECRET.guest) { if (st.x < -HALL_W / 2 - 1) SECRET.guestIn = true; else if (SECRET.guestIn && st.x > -HALL_W / 2 + 1.2) { SECRET.guest = false; SECRET.guestIn = false; if (!FISH.every(f => f.got) && !SHOW_SECRET) { SECRET.open = false; SECRET.closeT = 1; onSecret && onSecret("closed"); } } }
    if (!SECRET.open && SECRET.closeT > 0) { SECRET.closeT = Math.max(0, SECRET.closeT - dt / 1.2); const e = Math.pow(SECRET.closeT, 2); SECRET.shelf.position.z = -(SR.door + 2.4 * e); }
    if (SECRET.open && !SECRET.chestOpen && Math.hypot(SECRET.chest.x - st.x, SECRET.chest.d - st.d) < 1.9) { SECRET.chestOpen = true; SECRET.ct = 0; confetti(SECRET.chest.x, 1.2, SECRET.chest.d, 120); me3.crown.visible = true; try { localStorage.setItem("casa-galeri-mahkota", "1"); } catch {} onSecret && onSecret("crown"); }
    if (SECRET.chestOpen && SECRET.ct < 1) { SECRET.ct = Math.min(1, SECRET.ct + dt / 1.2); SECRET.lid.rotation.x = -1.9 * (1 - Math.pow(1 - SECRET.ct, 3)); SECRET.chestGlow.material.opacity = .85 * SECRET.ct; }
    SECRET_G.visible = st.x < -16 && st.d > 80;
    if (SECRET_G.visible && !SECRET.photosLoaded && photos.length) { SECRET.photosLoaded = true; const list = photos.filter(Boolean); const n2 = SECRET.frames.length;
      SECRET.frames.forEach((ph, i) => { const pp = list[Math.floor((i + .5) * list.length / n2) % list.length]; if (!pp) return; texLoader.load(pp.src, t => { t.colorSpace = THREE.SRGBColorSpace; const ia = t.image.width / t.image.height, fa = 1.14 / .79; if (ia > fa) { t.repeat.set(fa / ia, 1); t.offset.set((1 - fa / ia) / 2, 0); } else { t.repeat.set(1, ia / fa); t.offset.set(0, (1 - ia / fa) / 2); } ph.material.map = t; ph.material.color.set("#fff"); ph.material.needsUpdate = true; }); }); }
    if (ADM_G.visible && st.x > HALL_W / 2 - 3 && !ADM.photosLoaded && photos.length) { ADM.photosLoaded = true; const list = photos.filter(Boolean); const n3 = ADM.frames.length;
      ADM.frames.forEach((ph, i) => { const pp = list[(i * 7 + 3) % list.length]; if (!pp) return; texLoader.load(pp.src, t => { try { const im = t.image, cv = document.createElement("canvas"); const sc = Math.min(1, 512 / Math.max(im.width, im.height)); cv.width = Math.max(2, im.width * sc | 0); cv.height = Math.max(2, im.height * sc | 0); const g = cv.getContext("2d"); g.filter = "grayscale(1) sepia(.18) contrast(.9) brightness(.92)"; g.drawImage(im, 0, 0, cv.width, cv.height); t.image = cv; t.needsUpdate = true; } catch {} t.colorSpace = THREE.SRGBColorSpace; const ia = t.image.width / t.image.height, fa = ph.userData.ar || 1; if (ia > fa) { t.repeat.set(fa / ia, 1); t.offset.set((1 - fa / ia) / 2, 0); } else { t.repeat.set(1, ia / fa); t.offset.set(0, (1 - ia / fa) / 2); } ph.material.map = t; ph.material.color.set("#d8d2cc"); ph.material.needsUpdate = true; }, undefined, () => {}); }); }
    { const inA = st.x > HALL_W / 2 + .5; const fv = st.d < -90 ? 62 : inA ? 70 : 55; if (Math.abs(camera.fov - fv) > .05) { camera.fov += (fv - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); } const tH = inA ? .46 : 1.15, tS = inA ? .3 : 1.2; HEMI.intensity += (tH - HEMI.intensity) * Math.min(1, dt * 2); sun.intensity += (tS - sun.intensity) * Math.min(1, dt * 2); }
    // di ruang rahasia kabutnya dijauhin biar warna dinding tetap cerah
    { const fk = st.d < -90 ? 2 : st.x < -HALL_W / 2 - .5 ? 1 : 0; if (fk !== st.fogK) { if (st.fogN == null) { st.fogN = scene.fog.near; st.fogF = scene.fog.far; st.camF = camera.far; } if (!st.fogC) st.fogC = scene.fog.color.clone(); if (st.camF == null) st.camF = 37; st.fogK = fk; if (fk === 2) scene.fog.color.set("#f2dccd"); else scene.fog.color.copy(st.fogC);
      if (fk === 2) { scene.fog.near = 70; scene.fog.far = 220; camera.far = 380; } else if (fk === 1) { scene.fog.near = 40; scene.fog.far = 80; camera.far = 83; } else { scene.fog.near = st.fogN; scene.fog.far = st.fogF; camera.far = st.camF; } camera.updateProjectionMatrix(); } }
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

  const setStaffFn = v => { ADM.staff = !!v; v = ADM.staff || ADM.guest; ADM.ok = !!v; ADM_G.visible = ADM.ok; if (!ADM.ok && st.x > HALL_W / 2 - .3) { st.x = HALL_W / 2 - 1.5; st.d = ADM.door; st.y = 0; } };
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
    mapData() { return { W: HALL_W, depth: DEPTH, AW, AD, door: DOOR, walls: W.map(w => ({ x1: w.x1, x2: w.x2, d1: w.d1, d2: w.d2, cross: w.kind === "cross" })), rooms: ZONES.map(z => ({ name: z.name, d1: z.d1, d2: z.d2, color: z.panel })), spots: SPOTS.filter(q => (q[0] !== "Ruang Rahasia" || SECRET.open || SHOW_SECRET) && (q[0] !== "Ruang Admin" || ADM.ok)).map(q => ({ name: q[0], icon: q[1] })), marks: [{ x: 0, d: 6.6, i: "⛲" }, { x: PIANO.x, d: PIANO.d, i: "🎹" }, { x: -7, d: 44, i: "🪷" }, { x: 9, d: 45, i: "🌳" }, { x: 0, d: 55.6, i: "❄️" }, { x: 0, d: 68, i: "🌸" }, { x: 14, d: 77, i: "🌙" }, { x: 0, d: 93, i: "🛋️" }, { x: 0, d: DEPTH + AD - 3.4, i: "🏆" }], lounge: { ...LOUNGE }, awards: AWARD_SPOTS.map(a => ({ x: a.x, d: a.d })), photos: photos.map((p, i) => p ? { x: SLOTS[i].x, d: SLOTS[i].d } : null).filter(Boolean), me: { x: st.x, d: st.d }, others: [...others.entries()].map(([id, v]) => ({ id, name: v.name, x: v.x, d: v.d, adm: ADMS.has(id) })) }; },
    look(dx, dy) { st.yaw += dx * .0055; st.pitch = Math.max(-.25, Math.min(.7, st.pitch + dy * .003)); if (!st.lock) st.basis = st.yaw; },
    setDragging(v) { st.dragging = v; },
    removeOther,
    me() { return { x: +st.x.toFixed(2), d: +st.d.toFixed(2), y: +st.y.toFixed(2), dir: +(st.wdir || 0).toFixed(2), moving: !!st.lock, sit: st.sitting ? st.sitting.y : 0, cr: me3.crown.visible ? 1 : 0, au: me3.aura.visible ? (me3.aura.userData.lv || 1) : 0, sk: MY_SK, sl: st.sleeping ? 1 : 0, pd: st.dive ? 1 : 0, pn: st.sitting && st.sitting.dir != null ? 1 : 0 }; },
    setStreak(n) { MY_SK = n | 0; },
    setDaily(i) { const s = SLOTS[i]; if (!s) { if (DAILY) DAILY.G.visible = false; return null; } dailyFx(s); DAILY.G.visible = true; const z = ZONES[zoneOf(s.d)]; return s.y ? "Balkon Lobi" : z ? z.name : null; },
    pullSlot() { SECRET.pull = .5; },
    setAura(v) { if (v) AURA.max = Math.max(AURA.max, 1); AURA.pakai = v ? Math.max(1, AURA.pakai) : 0; auraSave(); me3.setAuraLv(AURA.pakai); confetti(st.x, 1.4, st.d, 90); },
    auraState() { return { max: AURA.max, pakai: AURA.pakai, names: AURA_LV.map(a => a && a.n) }; },
    setAuraLv(lv) { lv = Math.max(0, Math.min(AURA.max, lv | 0)); AURA.pakai = lv; auraSave(); me3.setAuraLv(lv); if (lv) confetti(st.x, 1.4, st.d, 50); return lv; },
    goSpot,
    // grafik: "rendah" | "sedang" | "tinggi"
    setQuality(q) { QUALITY = q; const dpr = window.devicePixelRatio || 1;
      renderer.setPixelRatio(q === "rendah" ? Math.min(1, dpr) : q === "sedang" ? Math.min(1.15, dpr) : Math.min(1.6, dpr)); resize();
      const sh = q === "tinggi"; if (sh !== renderer.shadowMap.enabled) { renderer.shadowMap.enabled = sh; sun.castShadow = sh; scene.traverse(o => { const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => x.needsUpdate = true); }); }
      wash.visible = q !== "rendah"; if (AO_MESH) AO_MESH.visible = q !== "rendah";
      NEAR_LOAD = q === "rendah" ? 10 : q === "sedang" ? 12 : 15; FAR_DROP = NEAR_LOAD + 6;
      scene.fog.near = q === "rendah" ? 9 : 14; scene.fog.far = q === "rendah" ? 26 : 34; st.fogN = scene.fog.near; st.fogF = scene.fog.far; st.camF = scene.fog.far + 3; st.fogK = -1; },
    // efek dorong langsung kelihatan di layar yang ngedorong (posisi aslinya nyusul dari HP dia)
    knockOther(id, dx, dd) { const v = others.get(id); if (!v) return; v.kx = dx * 9; v.kd = dd * 9; v.jumpT = .6; v.spinT = .9; v.knockUntil = performance.now() + 1300; popEmote(() => others.has(id) && (ADM.ok || v.x <= HALL_W / 2 + .2) ? { x: v.x, d: v.d } : null, "💫"); },
    // dipanggil admin ke ruang rahasia (akses sementara)
    adminInvite() { SECRET.guest = true; SECRET.guestIn = false; SECRET.closeT = 0; if (!SECRET.open) { SECRET.open = true; SECRET.t = 1; SECRET.shelf.position.z = -(SR.door + 2.4); } },
    adminSecret(v) { SHOW_SECRET = !!v; },
    openSecret() { if (!SECRET.open) { SECRET.open = true; SECRET.t = 0; onSecret && onSecret("open"); } },
    otherPos(id) { const v = others.get(id); return v ? { x: v.x, d: v.d, y: v.y } : null; },
    faceTo(x, d) { st.wdir = Math.atan2(x - st.x, d - st.d); },
    hug() { if (st.sitting) standUp(); st.hugT = 1.8; },
    pushAnim() { st.pushT = .45; },
    push(dx, dd) { if (st.sitting) standUp(); st.target = null; st.emo = null; st.kx = dx * 9; st.kd = dd * 9; st.jumpT = .6; st.spinT = .9; popEmote(() => ({ x: st.x, d: st.d }), "💫"); },
    setHidden(v) { st.hideMe = !!v; me3.root.visible = !v && !st.fp; shadow.visible = !v; },
    cinematic(dur = 9) { st.cine = { t: 0, dur }; onCine && onCine(true); },
    skipCine() { if (st.cine) st.cine.t = st.cine.dur; },
    setPov(fp) { st.fp = !!fp; me3.root.visible = !st.fp && !st.hideMe; return st.fp; },
    admThunder() { ADM.thunder = 1; },
    goTo(x, d) { if (st.sitting) standUp(); st.target = null; st.vx = st.vd = 0; let tx = x, td = d; for (let k = 0; k < 12 && blocked(tx, td); k++) { tx = x + Math.cos(k) * (.6 + k * .15); td = d + Math.sin(k) * (.6 + k * .15); } if (blocked(tx, td)) return; st.x = tx; st.d = td; st.y = groundAt(tx, td); st.cx = st.x - Math.sin(st.yaw) * 4.6; st.cd = st.d - Math.cos(st.yaw) * 4.6; st.cdist = null; stream(st.x, st.d); },
    setAdmin(id, v) { if (v === ADMS.has(id)) return; v ? ADMS.add(id) : ADMS.delete(id); const o = others.get(id); if (o) { o.adm = v; scene.remove(o.tag); o.tag.material.map.dispose(); o.tag.material.dispose(); o.tag = nameTag(o.name || "Tamu", v); scene.add(o.tag); } },
    play(kind) { if (FX_ACT[kind]) FX_ACT[kind]({ x: st.x, d: st.d, y: st.y, dir: st.wdir || 0 }); },
    pitJump() { if (!PIT.inside) return false; if (st.sitting) standUp(); st.sleeping = false; const a = Math.atan2(PIT.d - st.d, PIT.x - st.x); st.pitFly = { t: 0, x0: st.x, d0: st.d, x1: PIT.x - Math.cos(a) * .3 + (Math.random() - .5) * .3, d1: PIT.d - Math.sin(a) * .3 + (Math.random() - .5) * .3 }; st.wdir = Math.atan2(st.pitFly.x1 - st.x, st.pitFly.d1 - st.d); return true; },
    pitDive(v) { st.dive = !!v && PIT.inside && PIT.inside(st.x, st.d); if (st.dive) PIT.splash(st.x, st.d, .7); return st.dive; },
    inPit() { return !!(PIT.inside && PIT.inside(st.x, st.d)); },
    secretOpen() { return SECRET.open; },
    walkTo(x, d) { if (st.sitting) standUp(); st.target = { x, d }; },
    setRun(v) { st.run = !!v; },
    jumpHold(v) { st.jumpHeld = !!v; if (v) api_jump(); },
    jump() { api_jump(); },
    obby() { return { run: OBBY.run, t0: OBBY.t0 }; },
    obbyEnter() { if (st.sitting) standUp(); st.sleeping = false; st.swing = null; st.slide = null; st.pitFly = null; OB.cur = 0; OB.run = false; OB.cp = null; OB.falls = 0; OB.plats.forEach(p => { if (p.flag) p.flag.material.color.set("#c9ccd3"); if (p.van) { p.solid = true; p.stand = 0; p.g.visible = true; } }); OB.stars.forEach(q => { q.got = false; }); obRespawn(true); st.pitch = .32; st.zoom = 1.05; onObby && onObby({ t: "ob-enter" }); return true; },
    obbyExit() { obExit(); },
    obbyStage(k) { if (k > AURA.max) return false; obStage(k); return true; },
    setBirthdays(list) { BDAY.list = list || []; const hadToday = BDAY.today.map(b => b.name).join(); BDAY.today = BDAY.list.filter(b => b.days === 0); BDAY.draw(); if (BDAY.today.map(b => b.name).join() !== hadToday) BDAY.buildBunting(); },
    obbyState() { return { run: OB.run, t: OB.run ? (performance.now() - OB.t0) / 1000 : 0, cp: OB.cp ? OB.cp.cp : 0, falls: OB.falls, inside: inOB() }; },
    obbyBoard(rows, si = 0) { OB.drawBoard && OB.drawBoard(rows, si); },
    admEntry() { return { x: ADM.x1 + 2.2, d: ADM.door }; },
    admGuest(v) { ADM.guest = !!v; ADM.guestIn = false; this.setStaff(ADM.staff); },
    setStaff(v) { ADM.staff = !!v; v = ADM.staff || ADM.guest; ADM.ok = !!v; ADM_G.visible = ADM.ok; if (!ADM.ok && st.x > HALL_W / 2 - .3) { st.x = HALL_W / 2 - 1.5; st.d = ADM.door; st.y = 0; } },
    inAdmin() { return st.x > HALL_W / 2 + .5; },
    lieSofa() { if (!ADM.sofa) return false; if (st.sitting) st.sitting = null; st.swing = null; st.x = ADM.sofa.x; st.d = ADM.sofa.d; st.y = .45; st.vy = 0; st.grounded = true; st.wdir = Math.PI / 2; st.vx = st.vd = 0; st.sleeping = true; st.zzT = 1.5; return true; },
    reflect() { const sp = (ADM.seats || []).find(q => q.reflect); if (!sp) return false; st.sleeping = false; st.sitting = sp; st.x = sp.x; st.d = sp.d; st.wdir = sp.dir; st.vx = st.vd = 0; st.yaw = 0; st.pitch = .02; st.zoom = .62; onSeat && onSeat(true); return true; },
    setRecordPlaying(v) { ADM.playing = !!v; },
    stopParty() { SECRET.partyT = 0; st.danceT = 0; },
    admFlash() { ADM.flash = 1; },
    setBoard(list) { drawBoard(list || []); },
    pianoBusy() { for (const v of others.values()) if (v.sit && Math.hypot(v.x - PIANO_SEAT.x, v.d - PIANO_SEAT.d) < .6) return v.name || "orang lain"; return null; },
    sitPiano() { const who = this.pianoBusy(); if (who) return { busy: who }; if (st.swing) stopSwing(); st.sleeping = false; if (st.sitting && !st.sitting.piano) standUp(); st.sitting = PIANO_SEAT; st.x = PIANO_SEAT.x; st.d = PIANO_SEAT.d; st.wdir = PIANO_SEAT.dir; st.target = null; st.vx = st.vd = 0; return { ok: true }; },
    leavePiano() { if (st.sitting && st.sitting.piano) standUp(); },
    sleep() { if (st.sitting) standUp(); if (st.swing) stopSwing(); st.sleeping = !st.sleeping; st.zzT = 0; return st.sleeping; },
    swing() { if (st.swing) { stopSwing(); return false; } if (st.sitting) standUp(); st.swing = { t: 0 }; return true; },
    pick() { const x = st.x, d = st.d; burstPetals(x, d); return true; },
    dance() { if (st.sitting) standUp(); st.danceT = 4; },
    toggleSit() { if (st.sitting) { standUp(); return false; } return sitDown(); },
    isSitting() { return !!st.sitting; },
    zoomBy(f) { st.zoom = Math.max(.6, Math.min(1.6, st.zoom * f)); },
    say(key, text) { if (key === "me") say("me", text, () => ({ x: st.x, d: st.d, y: st.sitting ? st.sitting.y : 0 })); else say(key, text, () => { const v = others.get(key); return v && (ADM.ok || v.x <= HALL_W / 2 + .2) ? { x: v.x, d: v.d, y: v.sit || 0 } : null; }); },
    fish() { return { got: FISH.filter(q => q.got).length, total: FISH.length }; },
    note() { popEmote(() => ({ x: st.x, d: st.d }), "🎵"); },
    walkToOther(id) { const v = others.get(id); if (!v) return; if (st.sitting) standUp(); const a = Math.atan2(st.x - v.x, st.d - v.d); st.target = { x: v.x + Math.sin(a) * .9, d: v.d + Math.cos(a) * .9 }; },
    resetFish() { fishFound = []; try { localStorage.removeItem(FISH_KEY); } catch {} FISH.forEach(f => { f.got = false; f.m.visible = true; }); },
    emoteOther(id, e) { const v = others.get(id); if (v) popEmote(() => others.has(id) && (ADM.ok || v.x <= HALL_W / 2 + .2) ? { x: v.x, d: v.d } : null, e); },
    snapshot() { renderer.render(scene, camera); try { return renderer.domElement.toDataURL("image/jpeg", .9); } catch { return null; } },
    reset() { st.y = 0; st.x = START.x; st.d = START.d; st.dir = "back"; st.yaw = 0; st.cx = START.x; st.cd = START.d - 4.6; st.keys = {}; st.input = { x: 0, y: 0 }; },
    destroy() { running = false; cancelAnimationFrame(raf); ro.disconnect(); live.forEach(v => dropSlot(v)); [...others.keys()].forEach(removeOther); renderer.dispose(); scene.traverse(o => { o.geometry && o.geometry.dispose(); const m = o.material; if (m) { (Array.isArray(m) ? m : [m]).forEach(x => { x.map && x.map.dispose(); x.dispose(); }); } }); renderer.domElement.remove(); map.remove(); },
  };
}

export function webglOk() { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } }
