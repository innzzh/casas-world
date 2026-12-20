import React, { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Analytics } from "@vercel/analytics/react";
import { flushSync, createPortal } from "react-dom";
import { createClient } from "@supabase/supabase-js";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { motion, MotionConfig, AnimatePresence } from "motion/react";
import {
  Home, Heart, Images, Video, CalendarDays, BookHeart, Music2, Search,
  Send, Camera, Plus, LogIn, LogOut, Trash2, Pencil, Play, Pause,
  Sparkles, Clock3, Menu, X, ChevronRight, Shuffle, Star, UploadCloud, Link2, ExternalLink,
  Trophy, Hourglass, Lock, Unlock, Mail, ArrowRight, ArrowLeft, PlayCircle, Lightbulb, Bug, Palette, RotateCcw, Check, Mic, Users, Dices, MessageCircle, RefreshCw, CalendarPlus, Globe, Zap, Megaphone, Brain, Feather, Crown, Headphones, Gamepad2, Leaf, Flame, Eye, CircleHelp, Smile, Moon, Ghost, Share2, Download, Cake, Sun, SunMoon, Sticker, Gift
} from "lucide-react";
import awardsData from "./data/awards-1000jam.json";
import "./style.css";

const env = import.meta.env;
// Kalau jaringan pengunjung memblokir *.supabase.co, request otomatis dialihkan
// lewat domain web sendiri (/sb → rewrite Vercel ke Supabase).
const SB_URL=(env.VITE_SUPABASE_URL||"").trim().replace(/[\/.\s]+$/,""); // titik/spasi nyasar di ujung bikin upload foto gagal
let sbViaProxy=false; try{ sbViaProxy=sessionStorage.getItem("casa-sb-proxy")==="1"; }catch{}
// Storage lewat fungsi khusus (Supabase Storage nolak kalau lewat rewrite biasa), sisanya lewat /sb
const toProxy=u=>{ if(typeof location==="undefined"||!SB_URL||!u.startsWith(SB_URL)) return u; const rest=u.slice(SB_URL.length); return rest.startsWith("/storage/v1/")?location.origin+"/api/sbs?p="+encodeURIComponent(rest):location.origin+"/sb"+rest; };
async function sbFetch(input,init){
  const url=typeof input==="string"?input:input.url;
  if(sbViaProxy) return fetch(toProxy(url),init);
  const ctl=new AbortController(); const outer=init?.signal;
  if(outer){ if(outer.aborted) ctl.abort(); else outer.addEventListener("abort",()=>ctl.abort(),{once:true}); }
  // upload foto di HP bisa lama, jadi batas waktunya lebih panjang biar nggak dikira jaringan keblokir
  const slow=url.includes("/storage/v1/")&&init&&init.method&&init.method!=="GET";
  const t=setTimeout(()=>ctl.abort(),slow?90000:6000);
  try{ const r=await fetch(url,{...init,signal:ctl.signal}); clearTimeout(t); return r; }
  catch(e){ clearTimeout(t); if(outer?.aborted) throw e;
    const prox=toProxy(url); if(prox===url) throw e;
    sbViaProxy=true; try{ sessionStorage.setItem("casa-sb-proxy","1"); }catch{}
    return fetch(prox,init); }
}
const sbPub=u=>sbViaProxy?toProxy(u):u;
const supabase = SB_URL && env.VITE_SUPABASE_ANON_KEY
  ? createClient(SB_URL, env.VITE_SUPABASE_ANON_KEY, { global:{ fetch:sbFetch } }) : null;
// Segarkan data kalau realtime nggak nyambung (misal websocket keblokir) dan tiap kali tab dibuka lagi.
// iOS Safari sering mulihin halaman lama dari cache, jadi pas balik ke tab datanya ikut diambil ulang.
const rtLive={ok:false};
function onRefresh(fn){ const h=()=>fn(); window.addEventListener("casa-refresh",h); return()=>window.removeEventListener("casa-refresh",h); }
if(typeof window!=="undefined"&&supabase){
  let lastR=Date.now(); const fire=()=>{ lastR=Date.now(); window.dispatchEvent(new Event("casa-refresh")); };
  const back=()=>{ if(document.visibilityState==="visible"&&Date.now()-lastR>4000) fire(); };
  document.addEventListener("visibilitychange",back); window.addEventListener("focus",back); window.addEventListener("online",fire);
  window.addEventListener("pageshow",e=>{ if(e.persisted) fire(); });
  setInterval(()=>{ if(document.visibilityState==="visible"&&!rtLive.ok&&Date.now()-lastR>20000) fire(); },5000);
}
const SERVER_START = env.VITE_SERVER_START || "2026-02-14";
const MUSIC_URL = env.VITE_MUSIC_URL || "";
const SPOTIFY_DEFAULT = env.VITE_SPOTIFY_URL || [
  "Playlist 1 | https://open.spotify.com/playlist/1xinKcp0upG60CbXB5z5ca",
  "Playlist 2 | https://open.spotify.com/playlist/6iYg6qBOhIR2IowsJPo9RN"
].join("\n");
// Satu link per baris; boleh diberi nama: "Nama playlist | link".
function parsePlaylists(text){
  return String(text||"").split(/\n+/).map(x=>x.trim()).filter(Boolean).map((line,i)=>{
    const [maybeLabel,maybeUrl]=line.includes("|")?line.split("|").map(t=>t.trim()):["",line];
    const src=spotifyEmbed(maybeUrl);
    return src?{label:maybeLabel||`Playlist ${i+1}`,src}:null;
  }).filter(Boolean).slice(0,6);
}
// Ubah link Spotify (playlist/album/lagu/podcast) menjadi link pemutar embed.
function spotifyEmbed(raw){
  const m=String(raw||"").trim().match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?(playlist|album|track|episode|show|artist)\/([A-Za-z0-9]{10,})/i)
    || String(raw||"").trim().match(/^spotify:(playlist|album|track|episode|show|artist):([A-Za-z0-9]{10,})$/i);
  return m ? `https://open.spotify.com/embed/${m[1].toLowerCase()}/${m[2]}?utm_source=generator` : "";
}
const LOGO = `${env.BASE_URL}casa-penguin.svg`;
const STORY_LOGO = `${env.BASE_URL}cerita-logo-casa.jpg`;
const DEFAULT_LOGO_STORY = "Before the wishes, the photos, and the late-night calls, there was one small space that brought strangers together. This is where we met, and where we keep coming home.";
const DEFAULT_SPACE_HANDLE = "@micasaessucase";
// Mode demo: hanya aktif jika VITE_DEMO=true DAN Supabase belum dihubungkan.
// Dipakai untuk pratinjau; data hanya tersimpan sementara di browser dan hilang saat halaman dimuat ulang.
const DEMO = env.VITE_DEMO === "true" && !supabase;
const daysAgo = n => new Date(Date.now()-n*86400000).toISOString();
const daysAhead = n => { const d=new Date(Date.now()+n*86400000); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
const demoId = () => `demo-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;

// ── Animasi: GSAP + ScrollTrigger, Lenis, Motion ──
gsap.registerPlugin(ScrollTrigger);
const prefersReduced=()=>{try{return window.matchMedia("(prefers-reduced-motion: reduce)").matches;}catch{return false;}};
let LENIS=null;
const missionHit=id=>{try{window.dispatchEvent(new CustomEvent("casa-mission",{detail:id}));}catch{}};
function SplitWords({text}){
  const parts=String(text).split(/(\s+)/);
  return <><span className="sr-only">{text}</span><span aria-hidden="true">{parts.map((w,i)=>/^\s+$/.test(w)?w:<span key={i} className="sw"><span className="sw-in">{w}</span></span>)}</span></>;
}
const cardIn=(i=0,hover=true)=>({initial:{opacity:0,y:38,scale:.97},whileInView:{opacity:1,y:0,scale:1},viewport:{once:true,margin:"-40px"},transition:{type:"spring",stiffness:110,damping:18,mass:.9,delay:Math.min(i,8)*.06},...(hover?{whileHover:{y:-7,transition:{type:"spring",stiffness:320,damping:20}},whileTap:{scale:.985}}:{})});
const REVEAL_SEL=".page-title p,.hero2-body p,.hero2-kicker,.hero2-actions,.hero-cards > *,.bday-banner,.bday-party,.bday-top > *,.bday-month,.note-box,.bday-req,.admin-form,.manage-panel,.cal-wrap,.hang-card,.wish-form,.marquee,.searchbar,.capsule-hero,.suggest-card,.journey-summary > *,.timeline-item,.video-card,.event-card,.random-card,.spotlight";
function useSmoothScroll(){
  useEffect(()=>{
    if(prefersReduced()) return;
    const lenis=new Lenis({lerp:.09,smoothWheel:true,wheelMultiplier:1});
    LENIS=lenis;
    lenis.on("scroll",ScrollTrigger.update);
    const tick=t=>lenis.raf(t*1000); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    const sync=()=>{ document.body.style.overflow==="hidden"?lenis.stop():lenis.start(); };
    const mo=new MutationObserver(sync); mo.observe(document.body,{attributes:true,attributeFilter:["style"]});
    return()=>{ gsap.ticker.remove(tick); mo.disconnect(); lenis.destroy(); LENIS=null; };
  },[]);
}
function useScrollReveal(root,page){
  useEffect(()=>{
    if(prefersReduced()||!root.current) return;
    const ctx=gsap.context(()=>{
      root.current.querySelectorAll("h1, h2").forEach(h=>{ const w=h.querySelectorAll(".sw-in"); if(!w.length) return;
        gsap.fromTo(w,{yPercent:118,opacity:0,rotate:5},{yPercent:0,opacity:1,rotate:0,duration:1,ease:"expo.out",stagger:.075,scrollTrigger:{trigger:h,start:"top 90%",once:true}}); });
      const els=gsap.utils.toArray(root.current.querySelectorAll(REVEAL_SEL));
      if(els.length){ gsap.set(els,{opacity:0,y:40}); ScrollTrigger.batch(els,{start:"top 92%",once:true,onEnter:b=>gsap.to(b,{opacity:1,y:0,duration:1,ease:"power3.out",stagger:.09,overwrite:true,clearProps:"transform,opacity"})}); }
    },root);
    const r=requestAnimationFrame(()=>ScrollTrigger.refresh());
    const t=setTimeout(()=>ScrollTrigger.refresh(),1200);
    return()=>{ cancelAnimationFrame(r); clearTimeout(t); ctx.revert(); };
  },[page]);
}

const demoShot=(a,b,w,h,e)=>"data:image/svg+xml;utf8,"+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs><rect width='100%' height='100%' fill='url(#g)'/><circle cx='${w*.78}' cy='${h*.22}' r='${Math.min(w,h)*.12}' fill='#ffffff55'/><text x='50%' y='54%' font-size='${Math.min(w,h)*.22}' text-anchor='middle'>${e}</text></svg>`);
const ADMIN_TABS=[["home","Ringkasan",Home],["foto","Foto",Camera],["video","Video",Video],["agenda","Agenda",CalendarDays],["ultah","Ultah",Cake],["wish","Wish & Saran",Heart],["bintang","Night Sky",Star],["setting","Pengaturan",Music2]];
const seedMemories = [
  ...(env.VITE_DEMO==="true"?[
    {id:"sample-1",title:"Contoh",image_url:"",photos:[demoShot("#e3e6fb","#aeb2f2",700,700,"🐧")],taken_at:"2026-02-14",created_at:"2026-02-14"},
    {id:"sample-2",title:"Contoh",image_url:"",photos:[demoShot("#ffd9a0","#e2709b",600,800,"🎤"),demoShot("#b9bdf5","#6f74d8",800,600,"🎮"),demoShot("#c9f0dd","#7fc9a6",600,600,"🍜")],taken_at:"2026-03-31",created_at:"2026-03-31"},
    {id:"sample-3",title:"Contoh",image_url:"",photos:[demoShot("#fde2ec","#f39abb",600,900,"🐧"),demoShot("#e4f1fd","#9fcbf2",800,560,"🌙"),demoShot("#fff4dc","#f2a13a",600,760,"🎂"),demoShot("#ebeaff","#8d92ff",700,700,"✨")],taken_at:"2026-02-21",created_at:"2026-02-21"}
  ]:[])
];
const TOP_NAV=["home","wishes","memories","videos","journey","hangout"];
const navItems = [
  ["home","Home",Home], ["wishes","Wish Wall",Heart], ["memories","Memory Lane",Images],
  ["videos","Video Archive",Video], ["journey","Our Journey",CalendarDays], ["awards","Awards",Trophy], ["hangout","Hangout",Gamepad2], ["birthdays","Birthdays",Cake], ["stickers","Stickers",Sticker], ["sky","Night Sky",Star], ["capsule","Future Letters",Mail], ["saran","Suggestions",Lightbulb]
];

// ===== Statistik pengunjung (khusus admin) =====
const PAGE_LABEL=Object.fromEntries(navItems.map(([id,l])=>[id,l]));
function visitorId(){ try{ let v=localStorage.getItem("casa-vid"); if(!v){ v=(crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now().toString(36)).replace(/[^A-Za-z0-9_-]/g,"").slice(0,32); localStorage.setItem("casa-vid",v);} return v; }catch{ return null; } }
// cek versi baru: HP yang tabnya kebuka lama tetap dapet update tanpa harus nutup tab
function UpdateBanner(){
  const [upd,setUpd]=useState(false);
  useEffect(()=>{ if(DEMO) return; const cur=[...document.scripts].map(x=>x.src||"").find(x=>/\/assets\/index-[^/]+\.js/.test(x)); if(!cur) return; const curName=cur.split("/assets/")[1];
    let busy=false, found=false; const check=async()=>{ if(busy||found) return; busy=true; try{ const r=await fetch("/?_v="+Date.now(),{cache:"no-store"}); const t=await r.text(); const m=t.match(/\/assets\/(index-[^"']+\.js)/); if(m&&m[1]!==curName){ found=true; setUpd(true); } }catch{} busy=false; };
    const vis=()=>{ if(document.visibilityState==="visible") check(); };
    document.addEventListener("visibilitychange",vis); window.addEventListener("focus",vis); const iv=setInterval(check,120000); const t0=setTimeout(check,20000);
    return ()=>{ document.removeEventListener("visibilitychange",vis); window.removeEventListener("focus",vis); clearInterval(iv); clearTimeout(t0); }; },[]);
  if(!upd) return null;
  return createPortal(<div className="upd-banner"><span>✨ Ada versi baru web ini</span><button type="button" onClick={()=>location.reload()}>Muat ulang</button><button type="button" className="x" onClick={()=>setUpd(false)} aria-label="Nanti">✕</button></div>,document.body);
}
function useTrackVisit(page,isAdmin){
  useEffect(()=>{ if(DEMO||!supabase||isAdmin||!page||page==="admin") return;
    const v=visitorId(); if(!v) return; const k=`casa-seen-${mkDay()}-${page}`;
    try{ if(localStorage.getItem(k)) return; }catch{}
    const t=setTimeout(()=>{ supabase.rpc("track_visit",{v,p:page}).then(({error})=>{ if(!error) try{localStorage.setItem(k,"1");}catch{} }); },1500);
    return ()=>clearTimeout(t);
  },[page,isAdmin]);
}
function demoVisits(){ const d=new Date(); const daily=[...Array(14)].map((_,i)=>{const x=new Date(d);x.setDate(d.getDate()-13+i);return {day:x.toISOString().slice(0,10),n:[6,9,4,12,15,8,11,7,14,18,10,13,21,16][i]};}); return {today:16,week:43,month:58,all:61,daily,pages:[{page:"home",n:120},{page:"hangout",n:74},{page:"memories",n:51},{page:"wishes",n:38},{page:"videos",n:20},{page:"birthdays",n:12}]}; }
function VisitStats(){
  const [st,setSt]=useState(DEMO?demoVisits():null); const [err,setErr]=useState("");
  const load=useCallback(async()=>{ if(DEMO||!supabase) return; const {data,error}=await supabase.rpc("visit_stats"); if(error){ setErr(/visit_stats/.test(error.message)?"Belum aktif. Jalankan add_visits.sql di Supabase dulu ya.":"Belum bisa dimuat: "+error.message); return; } setErr(""); setSt(data); },[]);
  useEffect(()=>{ load(); },[load]);
  const max=Math.max(1,...(st?.daily||[]).map(x=>x.n)); const pmax=Math.max(1,...(st?.pages||[]).map(x=>x.n));
  const dl=s=>{const [y,m,d]=s.split("-").map(Number); return new Date(y,m-1,d).toLocaleDateString("id-ID",{day:"numeric",month:"short"});};
  return <div className="panel visit-panel">
    <div className="vp-head"><h3>Pengunjung</h3><button type="button" className="vp-refresh" onClick={load} aria-label="Muat ulang">↻</button></div>
    {err?<p className="subtle">{err}</p>:!st?<p className="subtle">Memuat…</p>:<>
      <div className="vp-nums">{[["Hari ini",st.today],["7 hari",st.week],["30 hari",st.month],["Total",st.all]].map(([l,n])=><div key={l}><b>{n}</b><small>{l}</small></div>)}</div>
      <div className="vp-chart" role="img" aria-label="Pengunjung 14 hari terakhir">{st.daily.map((x,i)=><div key={x.day} className={i===st.daily.length-1?"today":""}><span style={{height:`${Math.max(4,x.n/max*82)}%`}}><em>{x.n}</em></span><small>{i%2===st.daily.length%2?"":dl(x.day)}</small></div>)}</div>
      {st.pages.length>0&&<><h4>Paling sering dibuka <small>30 hari</small></h4><ul className="vp-pages">{st.pages.map(x=><li key={x.page}><span>{PAGE_LABEL[x.page]||x.page}</span><i><b style={{width:`${x.n/pmax*100}%`}}/></i><em>{x.n}</em></li>)}</ul></>}
      <small className="subtle">Dihitung per orang per hari. Kunjungan admin nggak ikut dihitung.</small>
    </>}
  </div>;
}

function burst(x,y){
  const d=document.createElement("span"); d.className="like-float"; d.textContent="♥";
  d.style.left=`${x}px`; d.style.top=`${y}px`;
  document.body.appendChild(d); setTimeout(()=>d.remove(),700);
}
// Jam berjalan: hari, jam, menit, detik sejak tanggal server, diperbarui tiap detik.
function useNow(){
  const [now,setNow]=useState(()=>Date.now());
  useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t);},[]);
  return now;
}
function Digits({value,pad=2}){
  const text=String(value).padStart(pad,"0");
  return <span className="digits">{[...text].map((ch,i)=><span className="digit" key={`${text.length-i}-${ch}`}>{ch}</span>)}</span>;
}
function HomeStats({start,anniversary}){
  const now=useNow();
  const diff=Math.max(0,now-start.getTime());
  const d=Math.floor(diff/86400000), h=Math.floor(diff/3600000)%24, m=Math.floor(diff/60000)%60, sec=Math.floor(diff/1000)%60;
  const prev=new Date(anniversary); prev.setFullYear(prev.getFullYear()-1);
  const from=Math.max(prev.getTime(),start.getTime());
  const pct=Math.min(100,Math.max(0,((now-from)/(anniversary.getTime()-from))*100));
  const left=Math.max(0,Math.ceil((anniversary.getTime()-now)/86400000));
  const nth=anniversary.getFullYear()-start.getFullYear();
  return <section className="stats">
    <div className="stat-live">
      <div className="stat-label"><span className="live-dot"/>Sudah bersama selama</div>
      <div className="clock">{[["hari",d,1],["jam",h,2],["menit",m,2],["detik",sec,2]].map(([label,val,pad])=><div className="clock-unit" key={label}><Digits value={val} pad={pad}/><small>{label}</small></div>)}</div>
      <p className="stat-note">Sejak {dateLabel(start.toISOString())}, dan masih terus berjalan.</p>
    </div>
    <div className="stat-anniv">
      <div className="stat-label">Anniversary ke-{nth}</div>
      <div className="anniv-big"><CountUp value={left}/><span>hari lagi</span></div>
      <div className="progress" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><i style={{width:`${pct}%`}}/></div>
      <p className="stat-note">{dateLabel(anniversary.toISOString())} · {Math.round(pct)}% perjalanan tahun ini</p>
    </div>
  </section>;
}

// ── Wish Wall: sticky note, surat, dan sorotan ──
const NOTE_COLORS=["yellow","pink","lilac","mint","peach","sky"];
const isLetter = text => text.length>240 || text.split("\n").length>4;
const excerpt = (text,n=170) => { const t=text.replace(/\s+/g," ").trim(); return t.length>n ? t.slice(0,t.lastIndexOf(" ",n)>60?t.lastIndexOf(" ",n):n)+"…" : t; };
const tilt = id => { let h=0; for(const c of String(id)) h=(h*31+c.charCodeAt(0))|0; return h; };

function WishSpotlight({wishes,onOpen}){
  const pool=useMemo(()=>wishes.filter(w=>w.body.length>40),[wishes]);
  const [idx,setIdx]=useState(0); const [paused,setPaused]=useState(false);
  useEffect(()=>{ if(paused||pool.length<2) return; const t=setInterval(()=>setIdx(i=>(i+1)%pool.length),7000); return()=>clearInterval(t); },[paused,pool.length]);
  if(!pool.length) return null;
  const w=pool[idx%pool.length]; const step=d=>setIdx(i=>(i+d+pool.length)%pool.length);
  return <section className="spotlight" onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)}>
    <div className="spot-label"><Sparkles size={14}/> Wish yang lagi lewat</div>
    <blockquote key={w.id} className="spot-quote">“{excerpt(w.body,190)}”</blockquote>
    <div className="spot-foot">
      <button type="button" className="spot-nav" onClick={()=>step(-1)} aria-label="Wish sebelumnya">‹</button>
      <span className="spot-dots">{pool.slice(0,Math.min(pool.length,7)).map((_,i)=><i key={i} className={i===idx%Math.min(pool.length,7)?"on":""}/>)}</span>
      <button type="button" className="spot-nav" onClick={()=>step(1)} aria-label="Wish berikutnya">›</button>
      <button type="button" className="spot-open" onClick={()=>onOpen(w)}>Lihat di dinding ↓</button>
    </div>
  </section>;
}

function WishCard({w,number,onLike,expanded,onToggle,onDelete,commentCount=0,reacts=[]}){
  const h=tilt(w.id); const rot=((h%5)-2)*0.9; const color=NOTE_COLORS[Math.abs(h)%NOTE_COLORS.length];
  const long=isLetter(w.body); const size=w.body.length<120?"note-lg":w.body.length<300?"note-md":"note-sm";
  const like=e=>{burst(e.clientX,e.clientY);onLike(w.id);};
  return <motion.article {...cardIn(Math.abs(h)%4)} id={`wish-${w.id}`} className={`wish-note note-${color} ${size}${expanded?" expanded":""}`} style={{"--rot":`${rot}deg`}}>
    <span className="tape"/>
    <div className="wish-meta"><span>WISH / {number}</span>{onDelete?<button type="button" className="wish-del" onClick={()=>onDelete(w.id)} aria-label="Hapus wish"><Trash2 size={14}/> Hapus</button>:<span>ANONIM ♡</span>}</div>
    <p className={long?"note-text clamp":"note-text"}>{w.body}</p>
    {long&&<button type="button" className="note-more" onClick={()=>onToggle(w.id)}>Baca selengkapnya →</button>}
    {reacts.length>0&&<div className="card-reacts"><StickerReacts list={reacts} max={4} size={26}/></div>}<div className="wish-foot"><small>{dateLabel(w.created_at)}</small><span className="foot-actions"><button type="button" className="comment-button" onClick={()=>onToggle(w.id)} aria-label={`${commentCount} balasan, buka untuk membalas`}><MessageCircle size={15}/> {commentCount}</button><button className="like-button" onClick={like}><Heart size={15}/> {w.likes||0}</button></span></div>
  </motion.article>;
}


// ── Casa Awards (Time To Casa · 1000 Hours) ──
const AWARD_ICONS=[Globe,Zap,Megaphone,Brain,Feather,Crown,Headphones,Gamepad2,Leaf,Flame,Smile,Moon,Ghost,CircleHelp,Eye];
const CONFETTI=[[8,0,"#f3a9c4",20],[18,.12,"#8f94e6",-30],[30,.05,"#ffc56b",45],[42,.2,"#7fd3a8",-10],[55,.08,"#f3a9c4",60],[66,.18,"#8f94e6",15],[78,.02,"#ffc56b",-50],[90,.14,"#7fd3a8",30],[24,.3,"#ffc56b",-20],[72,.28,"#f3a9c4",40]];
const AWARD_BARS=["#9dc3e6","#f15f3c","#f7afa6","#0b66aa","#3ba275","#f8be3c","#9dc3e6","#f15f3c","#f7afa6","#3ba275","#0b66aa","#0097b2","#5a7fbf","#f15f3c","#f8be3c"];
function AwardCard({award,index,revealed,onToggle}){
  const Icon=AWARD_ICONS[index%AWARD_ICONS.length];
  const color=NOTE_COLORS[index%NOTE_COLORS.length];
  return <button type="button" className={`award note-${color}${revealed?" flipped":""}`} onClick={()=>onToggle(index)} aria-pressed={revealed} aria-label={revealed?`${award.title}: ${award.winner||award.note}`:`Buka pemenang ${award.title}`}>
    <span className="award-inner">
      <span className="award-face award-front">
        <span className="award-top"><span className="award-icon"><Icon size={18}/></span><span className="award-no">#{String(index+1).padStart(2,"0")}</span></span>
        <span className="award-title">{award.title}?</span>
        <span className="award-hint"><Mail size={15}/> Ketuk untuk buka</span>
      </span>
      <span className="award-face award-back">
        <span className="confetti" aria-hidden="true">{CONFETTI.map((c,k)=><i key={k} style={{left:`${c[0]}%`,animationDelay:`${c[1]}s`,background:c[2],"--r":`${c[3]}deg`}}/>)}</span>
        <span className="medal" aria-hidden="true">
          <svg viewBox="0 0 80 92" className="rosette"><path d="M27 50 17 88l12-7 8 10 5-38Z" fill="var(--rib2)"/><path d="M53 50 63 88l-12-7-8 10-5-38Z" fill="var(--rib2)"/>{Array.from({length:14},(_,k)=>{const a=k/14*Math.PI*2;return <circle key={k} cx={40+Math.cos(a)*27} cy={36+Math.sin(a)*27} r="8" fill="var(--rib)"/>;})}<circle cx="40" cy="36" r="28" fill="var(--rib)"/><circle cx="40" cy="36" r="21" fill="#fff"/></svg>
          <img src={LOGO} alt=""/>
        </span>
        <span className="award-cheer">selamat untuk</span>
        {award.winner ? <span className="award-winner">{award.winner}</span> : <span className="award-note">{award.note}</span>}
        <span className="award-cat">{award.title}</span>
      </span>
    </span>
  </button>;
}
function AwardsPage(){
  const list=awardsData.awards;
  const [shown,setShown]=useState({});
  const opened=Object.values(shown).filter(Boolean).length; const allShown=opened===list.length;
  const toggle=i=>setShown(x=>({...x,[i]:!x[i]}));
  const surprise=()=>{const closed=list.map((_,i)=>i).filter(i=>!shown[i]); if(!closed.length) return; const k=closed[Math.floor(Math.random()*closed.length)]; setShown(x=>({...x,[k]:true})); setTimeout(()=>document.getElementById(`award-${k}`)?.scrollIntoView({behavior:"smooth",block:"center"}),50);};
  return <section className="page">
    <PageTitle eyebrow={awardsData.event} title="Awards" subtitle="Gelar resmi hasil survei warga di acara 1000 jam. Ketuk kartu untuk membuka pemenangnya."/>
    <div className="awards-bar">
      <div className="awards-progress"><span>{opened}/{list.length} terbuka</span><span className="progress"><i style={{width:`${opened/list.length*100}%`}}/></span></div>
      <div className="chips"><button type="button" className="chip" onClick={surprise} disabled={allShown}><Shuffle size={13}/> Buka acak</button><button type="button" className="chip on" onClick={()=>setShown(allShown?{}:Object.fromEntries(list.map((_,i)=>[i,true])))}>{allShown?"Tutup semua":"Buka semua"}</button></div>
    </div>
    <div className="awards-grid">{list.map((a,i)=><div id={`award-${i}`} key={a.title} className="award-slot"><AwardCard award={a} index={i} revealed={!!shown[i]} onToggle={toggle}/></div>)}</div>
    {allShown&&awardsData.closing&&<div className="awards-closing"><Trophy size={22}/><p>{awardsData.closing}</p><small>Selamat untuk semua warga ♡</small></div>}
  </section>;
}

// ── Beranda: pemandangan, wish pilihan, statistik ──

// ── Fitur seru: malam, pinguin, easter egg, mood, peluk, kartu share ──
const FORCE_THEME = (()=>{try{return new URLSearchParams(window.location.search).get("theme");}catch{return null;}})();
const isNightHour = d => { if(FORCE_THEME==="night") return true; if(FORCE_THEME==="day") return false; const h=d.getHours(); return h>=19 || h<5; };
function useNight(){
  const [pref,setPref]=useState(()=>{ if(FORCE_THEME==="night"||FORCE_THEME==="day") return FORCE_THEME; try{return localStorage.getItem("casa-theme")||"auto";}catch{return "auto";} });
  const [auto,setAuto]=useState(()=>{const h=new Date().getHours();return h>=19||h<5;});
  useEffect(()=>{const t=setInterval(()=>{const h=new Date().getHours();setAuto(h>=19||h<5);},60000);return()=>clearInterval(t);},[]);
  useEffect(()=>{try{localStorage.setItem("casa-theme",pref);}catch{}},[pref]);
  const night=pref==="night"?true:pref==="day"?false:auto;
  useEffect(()=>{document.documentElement.classList.add("theme-anim");document.documentElement.classList.toggle("night",night);const m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",night?"#1b1e3d":"#eef0fa");const t=setTimeout(()=>document.documentElement.classList.remove("theme-anim"),700);return()=>clearTimeout(t);},[night]);
  return {night,pref,setPref};
}
const PENGUIN_LINES_DAY=["udah makan belum? 🍚","ayo voice 🐧","mabar ga nih?","minum air dulu sana 💧","kamu hebat hari ini ✨","kangen kalian semua ♡","just trust me you'll be fine.","jangan lupa senyum hehe","hari ini main apa?","semangat yaa 🔥"];
const PENGUIN_LINES_NIGHT=["jangan begadang terus ya 🌙","yang masih di voice, halo 👋","good night, Casa ♡","tidur woi wkwk","besok mabar lagi ya","mimpi indah 💤","makasih udah mampir malam ini"];
function PenguinOrb({night,bday=[]}){
  const [line,setLine]=useState(""); const [shake,setShake]=useState(0); const idx=useRef(0);
  const poke=()=>{
    const lines=bday.length?[`HBD ${bday[0]}! 🎂`,"ayo tiup lilinnya 🕯️","ada kado pesan di halaman Birthdays 💌",`${bday[0]} hari ini raja/ratu Casa 👑`,"🎉🎉🎉","jangan lupa rayain yaa"]:night?PENGUIN_LINES_NIGHT:PENGUIN_LINES_DAY;
    idx.current=(idx.current+1+Math.floor(Math.random()*(lines.length-1)))%lines.length;
    setLine(lines[idx.current]); setShake(s=>s+1);
    clearTimeout(poke.t); poke.t=setTimeout(()=>setLine(""),3200);
  };
  return <>
    {shake>0&&<span className="flurry" key={shake} aria-hidden="true">{Array.from({length:22},(_,k)=><i key={k} style={{left:`${8+(k*41)%84}%`,"--dx":`${((k*53)%60)-30}px`,animationDelay:`${(k%7)*0.05}s`,width:4+(k%3)*2,height:4+(k%3)*2}}/>)}</span>}
    <button type="button" className={`orb${shake?" poked":""}`} key={`o${shake}`} onClick={poke} aria-label="Sapa Casa"><span className="orb-ring"/><span className="orb-mono" aria-hidden="true"><b>C</b><i>♡</i><small>since 2026</small></span>{bday.length>0&&<span className="party-hat" aria-hidden="true"><i/></span>}</button>
    {line&&<span className="penguin-bubble" key={`b${shake}`} role="status">{line}</span>}
  </>;
}
function penguinParade(){
  if(document.querySelector(".parade")) return;
  const wrap=document.createElement("div"); wrap.className="parade"; wrap.setAttribute("aria-hidden","true");
  let html=""; for(let k=0;k<5;k++) html+=`<img src="${LOGO}" style="animation-delay:${k*0.35}s;bottom:${12+(k%2)*10}px"/>`;
  for(let k=0;k<40;k++) html+=`<i style="left:${(k*29)%100}%;animation-delay:${-(k%10)*0.4}s;animation-duration:${3+(k%4)}s"></i>`;
  wrap.innerHTML=html+`<b>kamu nemu rahasia Casa 🐧</b>`; document.body.appendChild(wrap);
  setTimeout(()=>wrap.classList.add("out"),6200); setTimeout(()=>wrap.remove(),7000);
}
function useEasterEgg(){
  useEffect(()=>{
    let buf="";
    const k=e=>{const t=e.target; if(t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.isContentEditable)) return; if(e.key.length!==1) return; buf=(buf+e.key.toLowerCase()).slice(-4); if(buf==="casa"){buf="";penguinParade();}};
    window.addEventListener("keydown",k); return()=>window.removeEventListener("keydown",k);
  },[]);
  const clicks=useRef([]);
  return ()=>{const now=Date.now(); clicks.current=[...clicks.current.filter(t=>now-t<2500),now]; if(clicks.current.length>=5){clicks.current=[];penguinParade();return true;} return false;};
}

const MOODS=[["happy","😆","seneng"],["sleepy","😴","ngantuk"],["sad","🥲","galau"],["fire","🔥","semangat"],["hungry","🍜","laper"]];
const todayKey=()=>{const d=new Date();return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;};
const midnightISO=()=>{const d=new Date();d.setHours(0,0,0,0);return d.toISOString();};
function MoodToday(){
  const [counts,setCounts]=useState(()=>DEMO?{happy:4,sleepy:7,sad:2,fire:3,hungry:5}:{});
  const [mine,setMine]=useState(()=>{try{return localStorage.getItem(`casa-mood-${todayKey()}`)||"";}catch{return "";}});
  const load=useCallback(async()=>{ if(!supabase) return; const {data}=await supabase.from("moods").select("mood").gte("created_at",midnightISO()); if(data){const c={};data.forEach(r=>{c[r.mood]=(c[r.mood]||0)+1;});setCounts(c);} },[]);
  useEffect(()=>{ if(!supabase) return; load(); const offR=onRefresh(load); const ch=supabase.channel("casa-moods").on("postgres_changes",{event:"INSERT",schema:"public",table:"moods"},load).subscribe(); return()=>{offR(); supabase.removeChannel(ch);}; },[load]);
  const pick=async(m,e)=>{
    if(mine) return; missionHit("mood"); burst(e.clientX,e.clientY);
    setMine(m); setCounts(c=>({...c,[m]:(c[m]||0)+1}));
    try{localStorage.setItem(`casa-mood-${todayKey()}`,m);}catch{}
    if(supabase){const {error}=await supabase.from("moods").insert({mood:m}); if(error){setMine("");setCounts(c=>({...c,[m]:Math.max(0,(c[m]||1)-1)}));try{localStorage.removeItem(`casa-mood-${todayKey()}`);}catch{}}}
  };
  const total=Object.values(counts).reduce((a,b)=>a+b,0);
  const top=MOODS.reduce((a,m)=>(counts[m[0]]||0)>(counts[a[0]]||0)?m:a,MOODS[0]);
  return <motion.div {...cardIn(0,false)} className="fun-card glass mood-card">
    <span className="eyebrow">Mood hari ini</span>
    <h3>{total?<>Kebanyakan lagi <em>{top[2]}</em> {top[1]}</>:"Gimana harimu?"}</h3>
    <div className="mood-row">{MOODS.map(([k,emo,label])=>{const n=counts[k]||0;const pct=total?Math.round(n/total*100):0;return <button type="button" key={k} className={`mood-btn${mine===k?" on":""}${mine&&mine!==k?" dim":""}`} onClick={e=>pick(k,e)} disabled={!!mine} aria-label={`${label}, ${n} orang`}>
      <span className="mood-emo">{emo}</span><span className="mood-bar"><i style={{height:`${mine?Math.max(6,pct):0}%`}}/></span><small>{mine?`${pct}%`:label}</small>
    </button>;})}</div>
    <p className="fun-note">{mine?`Makasih! ${total} orang udah cerita hari ini, semuanya anonim.`:"Pilih satu, anonim. Bisa diisi sekali sehari."}</p>
  </motion.div>;
}
function HugButton(){
  const [total,setTotal]=useState(DEMO?2481:null); const [pop,setPop]=useState(0); const pending=useRef(0); const timer=useRef();
  useEffect(()=>{ if(!supabase) return;
    supabase.from("hugs").select("total").eq("id",1).maybeSingle().then(({data})=>{if(data)setTotal(Number(data.total));});
    const ch=supabase.channel("casa-hugs").on("postgres_changes",{event:"UPDATE",schema:"public",table:"hugs"},p=>{if(p.new?.total!=null)setTotal(t=>Math.max(t||0,Number(p.new.total)+pending.current));}).subscribe();
    const offR=onRefresh(()=>supabase.from("hugs").select("total").eq("id",1).maybeSingle().then(({data})=>{if(data)setTotal(t=>Math.max(t||0,Number(data.total)));}));
    return()=>{offR(); supabase.removeChannel(ch);};
  },[]);
  const hug=e=>{ missionHit("hug");
    burst(e.clientX,e.clientY); setPop(p=>p+1); setTotal(t=>(t||0)+1);
    if(!supabase) return; pending.current+=1; clearTimeout(timer.current);
    timer.current=setTimeout(async()=>{const n=Math.min(pending.current,20); pending.current-=n; const {data,error}=await supabase.rpc("add_hugs",{n}); if(!error&&data!=null) setTotal(t=>Math.max(t||0,Number(data)+pending.current));},700);
  };
  return <motion.div {...cardIn(1,false)} className="fun-card glass hug-card">
    <span className="eyebrow">Peluk bareng</span>
    <button type="button" className="hug-btn" onClick={hug} aria-label="Kirim pelukan untuk Casa"><span className="hug-ring" key={pop}/><Heart size={30} fill="currentColor"/></button>
    <h3><b>{total==null?"—":Number(total).toLocaleString("id-ID")}</b> pelukan untuk Casa ♡</h3>
    <p className="fun-note">Pencet sebanyak yang kamu mau. Angkanya naik bareng semua orang.</p>
  </motion.div>;
}

const NOTE_HEX={yellow:["#fff4dc","#5a4313","#e79a3c"],pink:["#ffe6ef","#7a2d4c","#e2709b"],lilac:["#ebeaff","#383c86","#6f74d8"],mint:["#e2f5ec","#235a43","#3fa57a"],peach:["#ffeadb","#7a3f1c","#ec8a4f"],sky:["#e4f1fd","#1f4a72","#4f95d6"]};
const SHARE_FORMATS=[
  {id:"story",label:"Story",size:"9:16",w:1080,h:1920,hint:"Instagram, WhatsApp & TikTok Story"},
  {id:"post",label:"Post",size:"4:5",w:1080,h:1350,hint:"Feed Instagram & Facebook"},
  {id:"square",label:"Square",size:"1:1",w:1080,h:1080,hint:"X, Discord & chat"}
];
const SITE_URL=()=>{try{return window.location.origin+window.location.pathname;}catch{return "";}};
async function makeWishImage(w,number,fmt="post"){
  const F=SHARE_FORMATS.find(f=>f.id===fmt)||SHARE_FORMATS[1];
  const color=NOTE_COLORS[Math.abs(tilt(w.id))%NOTE_COLORS.length]; const [bg,ink,acc]=NOTE_HEX[color];
  const W=F.w,H=F.h,c=document.createElement("canvas"); c.width=W; c.height=H; const g=c.getContext("2d");
  try{await document.fonts?.ready;}catch{}
  const serif="'Cormorant Garamond', Georgia, serif", sans="Manrope, system-ui, sans-serif";
  const rr=(x,y,w2,h2,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w2,y,x+w2,y+h2,r);g.arcTo(x+w2,y+h2,x,y+h2,r);g.arcTo(x,y+h2,x,y,r);g.arcTo(x,y,x+w2,y,r);g.closePath();};
  const snow=(n,col,alpha)=>{for(let k=0;k<n;k++){const x=(k*137+31)%W,y=(k*263+17)%H,r=1.5+(k%4)*1.2;g.globalAlpha=alpha*(.35+(k%5)*.13);g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,7);g.fill();}g.globalAlpha=1;};
  const logo=await new Promise(r=>{const im=new Image();im.onload=()=>r(im);im.onerror=()=>r(null);im.src=LOGO;});
  const drawLogo=(cx,cy,rad,ring)=>{ if(!logo) return; g.save(); if(ring){g.fillStyle=ring;g.beginPath();g.arc(cx,cy,rad+8,0,7);g.fill();} g.beginPath();g.arc(cx,cy,rad,0,7);g.clip();g.fillStyle="#fff";g.fillRect(cx-rad,cy-rad,rad*2,rad*2);g.drawImage(logo,cx-rad,cy-rad,rad*2,rad*2);g.restore(); };
  // latar
  const light = fmt==="square";
  if(light){ const grd=g.createLinearGradient(0,0,W,H); grd.addColorStop(0,"#eef0fa"); grd.addColorStop(.6,"#e6e8fb"); grd.addColorStop(1,"#fbe4ee"); g.fillStyle=grd; g.fillRect(0,0,W,H);
    g.globalAlpha=.55; g.fillStyle=acc; g.beginPath(); g.arc(W*.92,H*.08,220,0,7); g.fill(); g.globalAlpha=.35; g.fillStyle="#6f74d8"; g.beginPath(); g.arc(W*.05,H*.95,260,0,7); g.fill(); g.globalAlpha=1;
  } else { const grd=g.createLinearGradient(0,0,0,H); grd.addColorStop(0,"#34397a"); grd.addColorStop(.55,"#23264a"); grd.addColorStop(1,"#171a36"); g.fillStyle=grd; g.fillRect(0,0,W,H);
    const glow=g.createRadialGradient(W*.8,H*.1,0,W*.8,H*.1,W*.7); glow.addColorStop(0,acc+"55"); glow.addColorStop(1,"#0000"); g.fillStyle=glow; g.fillRect(0,0,W,H);
    snow(fmt==="story"?110:70,"#fff",1); }
  // tata letak
  let cx,cy,cw,ch,pad=64;
  if(fmt==="story"){ cx=80; cw=W-160; cy=470; ch=1060; }
  else if(fmt==="post"){ cx=90; cw=W-180; cy=150; ch=H-330; }
  else { cx=110; cw=W-220; cy=110; ch=H-300; pad=58; }
  if(fmt==="story"){
    drawLogo(W/2,250,86,"#ffffff33");
    g.textAlign="center"; g.fillStyle="#fff"; g.font=`600 64px ${serif}`; g.fillText("Our Little Space",W/2,410);
    g.fillStyle="#c3c7e6"; g.font=`700 26px ${sans}`; g.fillText("A WISH FROM THE WALL ♡",W/2,445+6); g.textAlign="left";
  }
  // kartu
  g.save(); g.shadowColor=light?"#23264a40":"#0009"; g.shadowBlur=60; g.shadowOffsetY=24; rr(cx,cy,cw,ch,48); g.fillStyle=bg; g.fill(); g.restore();
  g.fillStyle=acc; g.globalAlpha=.9; rr(cx+pad,cy+48,90,10,5); g.fill(); g.globalAlpha=1;
  g.fillStyle=acc; g.font=`800 28px ${sans}`; g.fillText(`WISH / ${number||"—"}`,cx+pad,cy+112);
  g.textAlign="right"; g.fillText("ANONIM ♡",cx+cw-pad,cy+112); g.textAlign="left";
  // kutip dekoratif
  const text=w.body.replace(/[ \t]+\n/g,"\n").replace(/\n{3,}/g,"\n\n").trim(); const maxW=cw-pad*2, top=cy+150, bottom=cy+ch-(fmt==="story"?120:100);
  const short=text.length<140;
  const fontOf=size=>`${short?"italic ":""}500 ${size}px ${serif}`;
  const wrap=size=>{g.font=fontOf(size); const out=[]; text.split("\n").forEach(par=>{let line="";par.split(" ").forEach(word=>{const t=line?line+" "+word:word; if(g.measureText(t).width>maxW&&line){out.push(line);line=word;}else line=t;}); out.push(line);}); return out;};
  let size=fmt==="story"?(short?84:66):(short?76:62), lines=wrap(size);
  while(size>34&&lines.length*size*1.4>bottom-top){size-=3;lines=wrap(size);}
  const lh=size*1.4, maxLines=Math.floor((bottom-top)/lh); if(lines.length>maxLines){lines=lines.slice(0,maxLines);lines[maxLines-1]=lines[maxLines-1].replace(/\s*\S*$/,"")+"…";}
  const blockH=lines.length*lh, startY=short?top+Math.max(0,(bottom-top-blockH)/2):top;
  g.fillStyle=ink; g.font=fontOf(size); lines.forEach((l,k)=>g.fillText(l,cx+pad,startY+size+k*lh));
  g.fillStyle=ink; g.globalAlpha=.6; g.font=`600 24px ${sans}`; g.fillText(dateLabel(w.created_at),cx+pad,cy+ch-48); g.globalAlpha=1;
  // kaki
  const host=(()=>{try{return window.location.host||"";}catch{return "";}})();
  if(fmt==="story"){
    g.textAlign="center"; g.fillStyle="#fff"; g.font=`700 30px ${sans}`; g.fillText("Tulis wish-mu juga 🐧",W/2,H-230);
    rr(W/2-260,H-200,520,78,39); g.fillStyle="#ffffff1f"; g.fill(); g.strokeStyle="#ffffff55"; g.lineWidth=2; g.stroke();
    g.fillStyle="#fff"; g.font=`700 28px ${sans}`; g.fillText(host||"Our Little Space",W/2,H-150); g.textAlign="left";
  } else {
    const fy=H-(fmt==="post"?110:96), dark=!light;
    drawLogo(cx+44,fy,44,dark?null:"#fff");
    g.fillStyle=dark?"#fff":"#23264a"; g.font=`600 50px ${serif}`; g.fillText("Our Little Space",cx+108,fy+6);
    g.fillStyle=dark?"#bec2dc":"#646a8f"; g.font=`600 24px ${sans}`; g.fillText(host||"a wish from the wall",cx+110,fy+42);
  }
  return await new Promise(r=>c.toBlob(r,"image/png"));
}
function ShareSheet({w,number,onClose,notify}){
  const [fmt,setFmt]=useState("story"); const [preview,setPreview]=useState(""); const [busy,setBusy]=useState(false); const blobRef=useRef(null);
  useEffect(()=>{ let alive=true, url=""; setPreview(""); makeWishImage(w,number,fmt).then(b=>{ if(!alive) return; blobRef.current=b; url=URL.createObjectURL(b); setPreview(url); }); return()=>{alive=false; if(url) URL.revokeObjectURL(url);}; },[w,number,fmt]);
  useEffect(()=>{const k=e=>{if(e.key==="Escape"){e.stopPropagation();onClose();}}; window.addEventListener("keydown",k,true); return()=>window.removeEventListener("keydown",k,true);},[onClose]);
  const link=`${SITE_URL()}#wish-${w.id}`;
  const quote=excerpt(w.body,180);
  const msg=`“${quote}”\n\n— wish anonim di Our Little Space ♡`;
  const fileName=`casa-wish-${number||"x"}-${fmt}.png`;
  const shareImage=async()=>{ if(!blobRef.current) return; setBusy(true);
    try{ const file=new File([blobRef.current],fileName,{type:"image/png"});
      if(navigator.canShare&&navigator.canShare({files:[file]})){ await navigator.share({files:[file],title:"Our Little Space",text:"wish anonim di Our Little Space ♡"}); }
      else { download(); notify?.("Perangkat ini belum bisa share gambar langsung, jadi gambarnya diunduh ✨"); }
    }catch(e){ if(e?.name!=="AbortError") notify?.("Belum bisa dibagikan."); } setBusy(false); };
  const download=()=>{ if(!blobRef.current) return; const a=document.createElement("a"); a.href=URL.createObjectURL(blobRef.current); a.download=fileName; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); };
  const open=u=>window.open(u,"_blank","noopener,noreferrer");
  const copy=async()=>{ try{ await navigator.clipboard.writeText(`${msg}\n${link}`); notify?.("Teks & link disalin ♡"); }catch{ notify?.("Belum bisa menyalin."); } };
  const socials=[
    {id:"wa",label:"WhatsApp",bg:"#25D366",go:()=>open(`https://wa.me/?text=${encodeURIComponent(`${msg}\n${link}`)}`)},
    {id:"x",label:"X",bg:"#111",go:()=>open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(msg)}&url=${encodeURIComponent(link)}`)},
    {id:"tg",label:"Telegram",bg:"#2AABEE",go:()=>open(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(msg)}`)},
    {id:"fb",label:"Facebook",bg:"#1877F2",go:()=>open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`)},
    {id:"copy",label:"Salin",bg:"#6f74d8",go:copy}
  ];
  const ico={wa:"W",x:"𝕏",tg:"✈",fb:"f"};
  const F=SHARE_FORMATS.find(f=>f.id===fmt);
  return <div className="share-backdrop" onClick={e=>{e.stopPropagation();onClose();}}>
    <div className="share-sheet" data-lenis-prevent onClick={e=>e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Bagikan wish">
      <div className="share-head"><div><span className="eyebrow">Bagikan wish</span><h3>Pilih ukuran</h3></div><button type="button" className="reader-x" onClick={onClose} aria-label="Tutup"><X size={18}/></button></div>
      <div className="share-tabs">{SHARE_FORMATS.map(f=><button type="button" key={f.id} className={fmt===f.id?"on":""} onClick={()=>setFmt(f.id)}><b>{f.label}</b><small>{f.size}</small></button>)}</div>
      <div className={`share-preview fmt-${fmt}`}>{preview?<img src={preview} alt={`Pratinjau ${F.label}`}/>:<span className="share-loading"/>}</div>
      <p className="share-hint">Cocok untuk {F.hint}</p>
      <div className="share-main"><button type="button" className="button primary" disabled={!preview||busy} onClick={shareImage}><Share2 size={16}/> Bagikan gambar</button><button type="button" className="button ghost" disabled={!preview} onClick={download}><Download size={16}/> Simpan</button></div>
      <div className="share-socials">{socials.map(s=><button type="button" key={s.id} onClick={s.go}><span style={{background:s.bg}}>{s.id==="copy"?<Link2 size={18}/>:ico[s.id]}</span><small>{s.label}</small></button>)}</div>
    </div>
  </div>;
}

const GAME_ICON=[[/mobile ?legends|mlbb/i,"⚔️"],[/honor of kings|hok/i,"👑"],[/pubg/i,"🪂"],[/roblox/i,"🧱"],[/among us/i,"🚀"],[/ludo/i,"🎲"],[/valorant/i,"🎯"],[/mafia/i,"🕵️"],[/stumble/i,"🏃"],[/undercover/i,"🤫"],[/hide/i,"🙈"],[/minecraft/i,"⛏️"],[/genshin/i,"🌸"],[/free ?fire/i,"🔥"],[/uno/i,"🃏"],[/karaoke|sing/i,"🎤"]];
const gameIcon=n=>(GAME_ICON.find(([r])=>r.test(n))||[0,"🎮"])[1];
const GAME_IMG=[[/mobile ?legends|mlbb/i,"mobile-legends"],[/honor of kings|hok/i,"honor-of-kings"],[/pubg/i,"pubg"],[/roblox/i,"roblox"],[/among us/i,"among-us"],[/ludo/i,"ludo"],[/valorant/i,"valorant"],[/mafia/i,"mafia"],[/stumble/i,"stumble-guys"],[/undercover/i,"undercover"],[/hide/i,"hide-n-seek"],[/letter ?league/i,"letter-league"]];
const gameImg=n=>{ const m=GAME_IMG.find(([r])=>r.test(n)); return m?`${env.BASE_URL}games/${m[1]}.webp`:null; };
const GAME_TINT=["#ebeaff","#ffe6ef","#fff4dc","#e2f5ec","#e4f1fd","#ffeadb"];
function HeroArt({games=[],onGo,start,bday=[],night}){
  const now=useNow(); const diff=Math.max(0,now-start.getTime());
  const d=Math.floor(diff/86400000), h=Math.floor(diff/3600000)%24, m=Math.floor(diff/60000)%60, sec=Math.floor(diff/1000)%60;
  const pad=n=>String(n).padStart(2,"0");
  const list=(games.length?games:DEFAULT_GAMES).slice(0,12); const n=list.length;
  const [pick,setPick]=useState(null);
  const ulRef=useRef(null), liRefs=useRef([]), hov=useRef(false), sp=useRef({on:false,v:0,done:null});
  const [spinning,setSpinning]=useState(false); const [hop,setHop]=useState(null);
  const choose=(g,e)=>{ setPick(g); missionHit("spin"); if(e) burst(e.clientX,e.clientY); };
  useEffect(()=>{ // muter pelan; berhenti kalau nggak kelihatan / tab ditutup / mouse di atas logo
    const ul=ulRef.current; if(!ul) return;
    const rm=window.matchMedia("(prefers-reduced-motion: reduce)");
    let W=ul.clientWidth,H=ul.clientHeight,raf=0,last=performance.now(),T=0,base=-Math.PI/2,vis=true;
    sp.current.done=()=>{ let best=0,bd=9; for(let i=0;i<n;i++){ const a=((base+i/n*Math.PI*2)%(Math.PI*2)+Math.PI*2)%(Math.PI*2); const d=Math.min(a,Math.PI*2-a); if(d<bd){bd=d;best=i;} } return best; };
    const ro=new ResizeObserver(()=>{W=ul.clientWidth;H=ul.clientHeight;draw();}); ro.observe(ul);
    const io=new IntersectionObserver(([e])=>{vis=e.isIntersecting;}); io.observe(ul);
    function draw(){ const mob=window.innerWidth<861, rx=W*.44, ry=H*.43;
      liRefs.current.forEach((el,i)=>{ if(!el) return; if(mob){ el.style.transform=""; el.style.zIndex=""; return; } const a=base+i/n*Math.PI*2, sn=Math.sin(a), k=.86+.14*(sn+1)/2;
        el.style.transform=`translate3d(${(W/2+Math.cos(a)*rx).toFixed(1)}px,${(H/2+sn*ry).toFixed(1)}px,0) translate(-50%,-50%) scale(${k.toFixed(3)})`; el.style.zIndex=String(Math.round((sn+1)*10)); }); }
    function loop(t){ const dt=Math.min(.05,(t-last)/1000); last=t;
      const S=sp.current;
      if(S.on){ S.v*=Math.pow(.3,dt); base+=S.v*dt; draw(); if(S.v<.1){ S.on=false; const i=S.done(); setPick(list[i]); setSpinning(false); missionHit("spin"); const r=ul.getBoundingClientRect(); burst(r.right-60,r.top+r.height/2); } }
      else if(vis&&!document.hidden&&!rm.matches&&window.innerWidth>=861){ T+=dt; if(!hov.current) base+=(.07+.05*Math.sin(T*.4))*dt; draw(); }
      raf=requestAnimationFrame(loop); }
    draw(); raf=requestAnimationFrame(loop);
    return()=>{ cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  },[n]);
  const spin=()=>{ if(spinning) return; setPick(null); setSpinning(true);
    if(window.innerWidth>=861){ sp.current.on=true; sp.current.v=7+Math.random()*3; return; }
    let k=Math.floor(Math.random()*n); const total=16+Math.floor(Math.random()*n); let c=0;
    const step=()=>{ setHop(list[k%n]); k++; c++; if(c>total){ const g=list[(k-1)%n]; setHop(null); setPick(g); setSpinning(false); missionHit("spin"); return; } setTimeout(step,60+c*c*.9); }; step(); };
  const shown=hop||pick; const shownImg=shown&&gameImg(shown);
  return <section className="hv1">
    <span className="hv1-ring" aria-hidden="true"/><span className="hv1-ring r2" aria-hidden="true"/>
    {["s1","s2","s3","s4","s5","s6"].map(k=><span key={k} className={`hv1-spark ${k}`} aria-hidden="true">✦</span>)}
    <div className="hv1-kicker">{bday.length?<button type="button" className="hero2-kicker bday-kicker" onClick={()=>onGo("birthdays")}>🎂 Happy birthday, {bday.join(" & ")}!</button>:night?<span className="hero2-kicker night-kicker">Good night, Casa 🌙</span>:<span className="hero2-kicker">Wishes <i/> Memories <i/> Journey</span>}</div>
    <button type="button" className="hv1-live" onClick={()=>onGo("journey")} aria-label={`Sudah bersama ${d} hari ${h} jam ${m} menit`}><span className="live-dot"/><b>{d}</b><i>d</i> <b>{pad(h)}</b><i>h</i> <b>{pad(m)}</b><i>m</i> <b>{pad(sec)}</b><i>s</i><small>together</small></button>
    <ul className="hv1-games" ref={ulRef} onMouseOver={()=>{hov.current=true;}} onMouseOut={()=>{hov.current=false;}} aria-label="Games we play together">{list.map((g,i)=>{const t=Math.abs(tilt(g)); const img=gameImg(g);
      return <li key={g} ref={el=>liRefs.current[i]=el} style={{"--rot":`${((t%9)-4)*2.2}deg`,"--fl":`${(3.6+(t%5)*.5).toFixed(1)}s`,"--dl":`${-(i*.6)}s`}}>
        <button type="button" className={`hv1-tile${pick===g&&!spinning?" is-pick":""}${hop===g?" is-hop":""}`} onClick={e=>{ if(!spinning) choose(g,e); }} aria-pressed={pick===g} aria-label={`Pilih ${g} buat malam ini`}>
          <span className="hv1-art">{img?<img src={img} alt="" width="72" height="72" loading="lazy" decoding="async"/>:<b>{gameIcon(g)}</b>}</span><span className="hv1-name">{g}</span></button></li>;})}</ul>
    <div className="hv1-center">
      <div className="hv1-now" aria-live="polite">
        <span className={`hv1-chip${pick&&!spinning?" is-pick":""}`}>{shown?<>{shownImg?<img src={shownImg} alt=""/>:<b>{gameIcon(shown)}</b>}<span>{spinning?<>{shown}…</>:<>Tonight: <strong>{shown}</strong>?</>}</span></>:<><Gamepad2 size={16}/><span>game night, every night</span></>}</span>
        <button type="button" className={`hv1-spin${spinning?" is-spinning":""}`} onClick={spin} disabled={spinning}><Dices size={16}/><span>{spinning?"Spinning…":pick?"Spin again":"Spin"}</span></button>
      </div>
      <h1><SplitWords text="Our Little"/> <em><SplitWords text="Space"/></em></h1>
      <p>A small space for our wishes, game nights, and the moments we share on Discord.</p>
      <div className="hv1-actions">
        <button className="cta-pill big" onClick={()=>onGo("memories")}>Explore memories <span className="cta-arrow"><ArrowRight size={17}/></span></button>
        <button className="play-link" onClick={()=>onGo("videos")}><span className="play-dot"><Play size={15} fill="currentColor"/></span>Watch moments</button>
      </div>
    </div>
    <span className={`hv1-pointer${spinning||pick?" on":""}`} aria-hidden="true">◀</span>
    <span className="hv1-label"><i/>{pick?<>tonight we play {pick}? ♡</>:<>games we play together ♡</>}<i/></span>
  </section>;
}
// ── Memory: banyak foto + tanggal ──
const memPhotos = m => { const arr=Array.isArray(m?.photos)?m.photos.filter(Boolean):[]; return arr.length?arr:(m?.image_url?[m.image_url]:[]); };
const memDate = m => m?.taken_at || m?.created_at;
const todayISO = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
async function shrinkImage(file,max=1600,q=.82,force=false){
  try{
    if(!file.type.startsWith("image/")||file.type==="image/gif") return file;
    if(!force&&file.size<600e3) return file;
    const bmp=await createImageBitmap(file); const k=Math.min(1,max/Math.max(bmp.width,bmp.height));
    const c=document.createElement("canvas"); c.width=Math.round(bmp.width*k); c.height=Math.round(bmp.height*k);
    c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);
    const blob=await new Promise(r=>c.toBlob(r,"image/jpeg",q)); if(!blob||(!force&&blob.size>=file.size)) return file;
    return new File([blob],file.name.replace(/\.\w+$/,"")+".jpg",{type:"image/jpeg"});
  }catch{ return file; }
}
const thumbOf = src => /\/memories\/.+\.jpg$/i.test(src||"") && !/\.t\.jpg$/i.test(src) ? src.replace(/\.jpg$/i,".t.jpg") : src;
function MemPick({file,first,onRemove}){
  const [url,setUrl]=useState(""); useEffect(()=>{const u=URL.createObjectURL(file);setUrl(u);return()=>URL.revokeObjectURL(u);},[file]);
  return <span className="mem-pick">{url&&<img src={url} alt=""/>}{first&&<em>Sampul</em>}<button type="button" onClick={onRemove} aria-label="Hapus foto ini"><X size={12}/></button></span>;
}
const MEM_STICKERS=["🐧","💗","⭐","🌸","🎀","✨","🍓","🫧","💌","🌙"];
const MEM_DOODLES=["♡","✿","☆","~","♪",""];
// ===== Galeri Kenangan: lorong 3D (CSS 3D) + pinguin yang bisa dijalanin pakai analog =====
const MUS_ROOMS=[["Ruang Pertama","tempat semuanya dimulai","#f3e9dc"],["Ruang Ketawa","yang bikin sakit perut","#e3ecf7"],["Ruang Begadang","jam 3 pagi masih online","#e9e4f5"],["Ruang Mabar","menang kalah tetap bareng","#e4f1ea"],["Ruang Random","nggak tahu kenapa ini ada","#f6e6ea"],["Ruang Hangat","yang bikin betah","#f5efd9"]];
const MUS_PER=8, MUS_GAP=520, MUS_W=900, MUS_TILE=400, MUS_D=430;
const PG_DIRS=["front","back","right","left"];
const pgSrc=(d,i)=>`./galeri/pg_${d}_${i}.png`;
function MuseumCss({photos,onOpen,onClose,note}){
  const small=typeof window!=="undefined"&&window.innerWidth<700;
  const MW=small?560:MUS_W, P=small?700:900; const n=photos.length; const rooms=Math.max(1,Math.ceil(n/MUS_PER));
  const roomLen=Math.ceil(MUS_PER/2)*MUS_GAP+700; const endZ=rooms*roomLen-60; const maxP=endZ-320;
  const zOf=i=>{ const r=Math.floor(i/MUS_PER), k=i%MUS_PER; return r*roomLen+700+Math.floor(k/2)*MUS_GAP; };
  const root=useRef(null), world=useRef(null), peng=useRef(null), shadow=useRef(null), knob=useRef(null);
  const S=useRef({px:0,pz:MUS_D,cz:0,vx:0,vz:0,dir:"back",f:0,ft:0,keys:{},joy:{x:0,y:0},wheel:0,idle:0});
  const [z,setZ]=useState(0); const [hint,setHint]=useState(true); const [nearI,setNearI]=useState(-1); const nearRef=useRef(-1);
  useEffect(()=>{ PG_DIRS.forEach(d=>{ for(let i=0;i<4;i++){ const im=new Image(); im.src=pgSrc(d,i); } }); },[]);
  useEffect(()=>{ const prev=document.body.style.overflow; document.body.style.overflow="hidden"; document.body.classList.add("mus-open");
    const st=S.current; let raf, last=performance.now(), lastZ=-1;
    const tick=now=>{ const dt=Math.min(.05,(now-last)/1000); last=now;
      const k=st.keys; let ix=st.joy.x+((k.ArrowRight||k.d)?1:0)-((k.ArrowLeft||k.a)?1:0); let iy=st.joy.y+((k.ArrowUp||k.w)?1:0)-((k.ArrowDown||k.s)?1:0);
      ix=Math.max(-1,Math.min(1,ix)); iy=Math.max(-1,Math.min(1,iy));
      st.pz+=iy*560*dt+st.wheel; st.wheel=0; st.px+=ix*380*dt;
      const lim=MW/2-90; st.px=Math.max(-lim,Math.min(lim,st.px)); st.pz=Math.max(MUS_D,Math.min(maxP,st.pz));
      const moving=Math.abs(ix)>.12||Math.abs(iy)>.12;
      if(moving){ st.dir=Math.abs(iy)>=Math.abs(ix)?(iy>0?"back":"front"):(ix>0?"right":"left"); st.ft+=dt; if(st.ft>.1){ st.ft=0; st.f=(st.f+1)%4; } st.idle=0; }
      else { st.f=0; st.idle+=dt; if(st.idle>4&&st.dir!=="front"){ st.dir="front"; } }
      st.cz+=((st.pz-MUS_D)-st.cz)*Math.min(1,dt*6);
      if(world.current) world.current.style.transform=`translateZ(${st.cz}px)`;
      const el=root.current; if(el&&peng.current){ const W=el.clientWidth, H=el.clientHeight; const d=st.pz-st.cz; const sc=P/(P+d); const h=230*sc, w=h*.833; const sx=W/2+st.px*sc, sy=H*.45+260*sc;
        peng.current.style.transform=`translate(${sx-w/2}px,${sy-h+4}px)`; peng.current.style.width=`${w}px`; peng.current.style.height=`${h}px`;
        const src=pgSrc(st.dir,st.f); if(peng.current.dataset.src!==src){ peng.current.dataset.src=src; peng.current.src=src; }
        if(shadow.current){ shadow.current.style.transform=`translate(${sx-w*.36}px,${sy-h*.06}px)`; shadow.current.style.width=`${w*.72}px`; shadow.current.style.height=`${h*.12}px`; } }
      const rz=Math.round(st.pz/60); if(rz!==lastZ){ lastZ=rz; setZ(st.cz);
        let best=-1, bd=300; for(let i=0;i<n;i++){ const dd=Math.abs(zOf(i)-st.pz+120); if(dd<bd){ bd=dd; best=i; } }
        if(best>=0&&n>1){ const other=best%2===0?best+1:best-1; if(other>=0&&other<n&&Math.abs(zOf(other)-zOf(best))<1){ const wantLeft=st.px<0; best=wantLeft?(best%2===0?best:other):(best%2===1?best:other); } }
        if(best!==nearRef.current){ nearRef.current=best; setNearI(best); } }
      raf=requestAnimationFrame(tick); };
    raf=requestAnimationFrame(tick);
    const kd=e=>{ if(document.querySelector(".gal-view")) return; if(e.key==="Escape"){ onClose(); return; } if((e.key==="Enter"||e.key==="e"||e.key===" ")&&nearRef.current>=0){ e.preventDefault(); onOpen(nearRef.current); return; } if(/^(Arrow|w$|a$|s$|d$)/.test(e.key)){ e.preventDefault(); st.keys[e.key]=true; setHint(false); } };
    const ku=e=>{ st.keys[e.key]=false; };
    window.addEventListener("keydown",kd); window.addEventListener("keyup",ku);
    return ()=>{ cancelAnimationFrame(raf); window.removeEventListener("keydown",kd); window.removeEventListener("keyup",ku); document.body.style.overflow=prev; document.body.classList.remove("mus-open"); };
  },[]);
  const wheel=e=>{ S.current.wheel+=e.deltaY*.9; S.current.dir=e.deltaY>0?"back":"front"; setHint(false); };
  // analog
  const joyRef=useRef(null);
  const jMove=e=>{ const b=joyRef.current?.getBoundingClientRect(); if(!b) return; const R=b.width/2; let dx=e.clientX-(b.left+R), dy=e.clientY-(b.top+R); const m=Math.hypot(dx,dy); if(m>R){ dx=dx/m*R; dy=dy/m*R; } S.current.joy={x:dx/R,y:-dy/R}; if(knob.current) knob.current.style.transform=`translate(${dx}px,${dy}px)`; setHint(false); };
  const jDown=e=>{ e.stopPropagation(); try{e.currentTarget.setPointerCapture(e.pointerId);}catch{} jMove(e); };
  const jUp=e=>{ e.stopPropagation(); S.current.joy={x:0,y:0}; if(knob.current) knob.current.style.transform=""; };
  const room=Math.min(rooms-1,Math.max(0,Math.floor((z+MUS_D+200)/roomLen)));
  const near=i=>{ const d=zOf(i)-z; return d>-300&&d<5200; };
  const done=z>maxP-MUS_D-200;
  return createPortal(<div className="mus" ref={root} data-lenis-prevent onWheel={wheel} style={{"--P":P+"px"}}>
    <div className="mus-view">
      <div className="mus-world" ref={world}>
        {[...Array(Math.ceil((endZ+700)/MUS_TILE))].map((_,t)=>{ const tz=-600+t*MUS_TILE; const d=tz-z; if(d<-1500||d>6200) return null; const c=MUS_ROOMS[Math.max(0,Math.min(rooms-1,Math.floor(Math.max(0,tz+MUS_TILE/2)/roomLen)))%MUS_ROOMS.length][2]; const W=MUS_TILE+2; return <Fragment key={"t"+t}>
          <div className="mus-wall" style={{"--c":c,width:W,transform:`translate3d(${-MW/2}px,-300px,${-tz}px) rotateY(90deg)`}}/>
          <div className="mus-wall" style={{"--c":c,width:W,transform:`translate3d(${MW/2}px,-300px,${-tz}px) rotateY(90deg)`}}/>
          <div className="mus-floor" style={{width:MW,height:W,transform:`translate3d(-50%,0,${-tz}px) translateY(260px) rotateX(-90deg)`}}/>
          <div className="mus-ceil" style={{width:MW,height:W,transform:`translate3d(-50%,0,${-tz}px) translateY(-300px) rotateX(-90deg)`}}/>
        </Fragment>; })}
        {photos.map((ph,i)=>{ if(!near(i)) return null; const left=i%2===0; const zz=zOf(i); return <button type="button" key={ph.key} className={`mus-frame ${left?"l":"r"}${nearI===i?" near":""}`} style={{transform:`translate3d(${(left?-MW/2+6:MW/2-6)-150}px,-50%,${-zz}px) rotateY(${left?90:-90}deg)`}} onClick={()=>onOpen(i)} aria-label={`Lihat foto ${i+1}`}>
          <span className="mus-light" aria-hidden="true"/><span className="mus-pic"><img src={thumbOf(ph.src)} onError={e=>{e.currentTarget.src=ph.src;}} alt="" loading="lazy" draggable="false"/></span><span className="mus-label">No. {String(i+1).padStart(3,"0")}</span>
        </button>; })}
        <div className="mus-end" style={{transform:`translate3d(-50%,-50%,${-endZ}px)`}}><img src="./casa-penguin.svg" alt=""/><b>Terima kasih udah mampir</b><small>Galeri Kenangan · {n} foto</small></div>
      </div>
    </div>
    <span className="mus-shadow" ref={shadow} aria-hidden="true"/>
    <img className="mus-peng" ref={peng} src={pgSrc("back",0)} alt="" draggable="false"/>
    <div className="mus-hud">
      <div className="mus-room"><small>Galeri Kenangan</small><b>Ruang {room+1} dari {rooms}</b></div>
      <div className="mus-bar"><i style={{width:`${Math.min(100,(z)/(maxP-MUS_D)*100)}%`}}/></div>
      <button type="button" className="mus-x" onClick={onClose} aria-label="Keluar galeri">Keluar</button>
    </div>
    <div className="mus-toast" key={"room"+room}><small>Galeri Kenangan</small><b>Ruang {room+1}</b><i>foto {room*MUS_PER+1}–{Math.min(n,(room+1)*MUS_PER)} dari {n}</i></div>
    <div className="mus-joy" ref={joyRef} onPointerDown={jDown} onPointerMove={e=>{ if(e.buttons||e.pointerType!=="mouse") jMove(e); }} onPointerUp={jUp} onPointerCancel={jUp} aria-label="Analog buat jalan"><span ref={knob}/></div>
    {nearI>=0&&<button type="button" className="mus-look" onClick={()=>onOpen(nearI)}>Lihat foto No. {String(nearI+1).padStart(3,"0")}</button>}
    {hint&&<div className="mus-hint">geser analog buat jalanin pinguin · di laptop bisa pakai WASD atau panah</div>}
    {note&&<div className="mus-note">mode ringan · {note}</div>}
    {done&&<button type="button" className="mus-again" onClick={()=>{ const st=S.current; st.pz=MUS_D; st.px=0; st.dir="back"; }}>Keliling lagi</button>}
  </div>,document.body);
}
// Pengunjung lain di galeri: posisi, aksi, dan chat lewat Supabase Realtime (broadcast, nggak disimpan di database).
function galleryName(){ try{ const gname=(localStorage.getItem("casa-gallery-name")||"").trim(); if(gname) return gname.slice(0,16); const n=(localStorage.getItem("casa-comment-name")||"").trim(); if(n) return n.slice(0,16); let g=localStorage.getItem("casa-guest"); if(!g){ g="Tamu "+(10+Math.floor(Math.random()*89)); localStorage.setItem("casa-guest",g); } return g; }catch{ return "Tamu"; } }
const BAD_WORDS=["anjing","anjg","ajg","bangsat","bgst","babi","kontol","kntl","memek","mmk","ngentot","ngentod","entot","tolol","goblok","goblog","bajingan","keparat","jancok","jancuk","cok","asu","pepek","perek","lonte","pelacur","tai","taik","fuck","shit","bitch"];
const cleanChat=t=>{ let s=String(t||"").replace(/\s+/g," ").trim().slice(0,120); BAD_WORDS.forEach(w=>{ s=s.replace(new RegExp(`\\b${w}\\b`,"gi"),m=>"*".repeat(m.length)); }); return s; };
function startCrowd(a,{setCrowd,nameRef,outbox,onChat,onAdmin,onCmd,onTarget,hiddenRef}){
  const lastPos=new Map();
  const apply=(id,p)=>{ const prev=lastPos.get(id)||{}; const m={...prev,...p}; lastPos.set(id,m); if(m.x!=null) a.upsertOther(id,m); };
  if(DEMO||!supabase){
    // mode demo: 3 pinguin contoh jalan-jalan, kadang joget/lompat/ngobrol
    const lines=["halo semua 👋","fotonya lucu banget","aku di dekat sofa","ke ruang penghargaan yuk","kangen mabar wkwk"];
    const bots=[["Mima",-3,9],["Keju",8,14],["Jet",-11,20]].map(([name,x,d],i)=>({id:"bot"+i,name,x,d,dir:0,t:0}));
    setCrowd(bots.length);
    const iv=setInterval(()=>{ while(outbox.current.length){ const ev=outbox.current.shift(); const b=bots.find(q=>q.id===ev.to); if(!b) continue; const now=Date.now();
        if(ev.act==="push"){ b.x=Math.max(-20,Math.min(20,b.x+(ev.px||0)*3.6)); b.d=Math.max(1,Math.min(40,b.d+(ev.pd||0)*3.6)); b.t=2; b.moving=false; }
        if(ev.act==="hug"){ apply(b.id,{act:"hug",actT:now,em:"🤗",emT:now}); b.t=2; b.moving=false; }
        if(ev.act==="tos"){ apply(b.id,{act:"jump",actT:now,em:"🙌",emT:now}); } }
      bots.forEach(b=>{ b.t-=.15; if(b.t<=0){ b.dir=Math.random()*Math.PI*2; b.t=1+Math.random()*2.5; b.moving=Math.random()>.3; } if(b.moving){ const nx=b.x+Math.sin(b.dir)*.35, nd=b.d+Math.cos(b.dir)*.35; if(nx>-20&&nx<20&&nd>1&&nd<40){ b.x=nx; b.d=nd; } else b.t=0; }
        const extra={}; const r=Math.random(); if(r<.004){ extra.em=["👋","❤️","🎉","👏"][Math.floor(Math.random()*4)]; extra.emT=Date.now(); } else if(r<.007){ extra.act=Math.random()<.5?"jump":"dance"; extra.actT=Date.now(); } else if(r<.009){ const text=lines[Math.floor(Math.random()*lines.length)]; onChat({id:b.id,name:b.name,text,t:Date.now()}); a.say(b.id,text); }
        apply(b.id,{name:b.name,x:b.x,d:b.d,dir:b.dir,moving:b.moving,...extra}); }); },150);
    return { stop:()=>clearInterval(iv), sendChat:t=>{ onChat({id:"me",name:nameRef.current,text:t,t:Date.now(),me:true}); a.say("me",t); } };
  }
  const me="g"+Math.random().toString(36).slice(2,10); const nm=()=>(nameRef?.current||galleryName()); let n=0;
  // rt = realtime jalan; fb = mode cadangan lewat database (buat HP yang websocket-nya keblokir)
  let rt=false, fb=false, rtN=0, tbN=0; const tbIds=new Set(), seenEv=new Map(), seenChat=new Map();
  const count=()=>{ n=fb?tbN:rtN+tbN; setCrowd(n); };
  const ch=supabase.channel("galeri-kenangan",{config:{broadcast:{self:false},presence:{key:me}}});
  ch.on("broadcast",{event:"pos"},({payload:p})=>{ if(!p||p.id===me||tbIds.has(p.id)) return; apply(p.id,p); })
    .on("broadcast",{event:"act"},({payload:p})=>{ if(!p||p.id===me||tbIds.has(p.id)) return; apply(p.id,p); target(p.id,p); })
    .on("broadcast",{event:"chat"},({payload:p})=>{ if(!p||p.id===me||!p.text||tbIds.has(p.id)) return; const text=cleanChat(p.text); onChat({id:p.id,name:p.name||"Tamu",text,t:Date.now()}); a.say(p.id,text); })
    .on("presence",{event:"sync"},()=>{ const keys=Object.keys(ch.presenceState()).filter(k=>k!==me); lastPos.forEach((_,id)=>{ if(!tbIds.has(id)&&!keys.includes(id)){ a.removeOther(id); lastPos.delete(id); } }); rtN=keys.length; count(); })
    .subscribe(st=>{ if(st==="SUBSCRIBED"){ rt=true; fb=false; if(!hid()) ch.track({name:nm(),at:Date.now()}); } else if(st==="CHANNEL_ERROR"||st==="TIMED_OUT"||st==="CLOSED"){ rt=false; fb=true; } });
  const fbTimer=setTimeout(()=>{ if(!rt) fb=true; },7000);
  // jalur database: semua orang lapor posisi (pelan kalau realtime jalan), yang realtime-nya keblokir dapet semua dari sini
  let pend={ev:null,chat:null}, busy=false, lastPing=0, alive=true, lastCmd=null;
  // interaksi yang ditujuin ke kita (peluk, tos, dorong)
  const seenTo=new Map(); const target=(id,p)=>{ if(!p||p.to!==me||!p.act||!p.actT||seenTo.get(id)===p.actT) return; seenTo.set(id,p.actT); onTarget&&onTarget({...p,from:id,name:p.name||lastPos.get(id)?.name||"Seseorang"}); };
  const hid=()=>!!hiddenRef?.current; let wasHid=false;
  const ping=async(leave)=>{ if(busy&&!leave) return; busy=true; lastPing=Date.now();
    const ev=pend.ev, chat=pend.chat; pend={ev:null,chat:null};
    try{ const {data,error}=await supabase.rpc("galeri_ping",{p_id:me,p_rt:!fb,p_info:{name:nm(),...a.me(),...(hid()?{hid:1}:{})},p_ev:ev,p_chat:chat,p_leave:!!leave});
      if(error||!data||leave||!alive) return;
      (data.list||[]).forEach(r=>a.setAdmin(r.id,!!r.adm)); onAdmin&&onAdmin(!!data.me_adm);
      if(data.cmd&&data.cmd_at){ if(lastCmd==null) lastCmd=data.cmd_at; else if(data.cmd_at>lastCmd){ lastCmd=data.cmd_at; onCmd&&onCmd(data.cmd); } } else if(lastCmd==null) lastCmd=0;
      const list=(data.list||[]).filter(r=>(fb||!r.rt)&&!r.info?.hid);
      (data.list||[]).forEach(r=>{ if(r.info?.hid&&lastPos.has(r.id)&&!fb&&!r.rt){ a.removeOther(r.id); lastPos.delete(r.id); } }); const ids=new Set(list.map(r=>r.id));
      tbIds.forEach(id=>{ if(!ids.has(id)){ tbIds.delete(id); a.removeOther(id); lastPos.delete(id); seenEv.delete(id); seenChat.delete(id); } });
      list.forEach(r=>{ const fresh=!tbIds.has(r.id); tbIds.add(r.id); const i=r.info||{}; const now=Date.now();
        const p={name:i.name||"Tamu",x:i.x,d:i.d,dir:i.dir,moving:i.moving,sit:i.sit};
        if(fresh){ seenEv.set(r.id,r.ev_at||0); seenChat.set(r.id,r.chat_at||0); }
        if(r.ev&&r.ev_at>(seenEv.get(r.id)||0)){ seenEv.set(r.id,r.ev_at); const e=r.ev; if(e.act) Object.assign(p,{act:e.act,actT:now}); if(e.em) Object.assign(p,{em:e.em,emT:now}); if(e.note!=null) Object.assign(p,{note:e.note,noteT:now}); if(e.to) target(r.id,{...e,name:p.name,actT:r.ev_at}); }
        apply(r.id,p);
        if(r.chat&&r.chat_at>(seenChat.get(r.id)||0)){ seenChat.set(r.id,r.chat_at); const text=cleanChat(r.chat); onChat({id:r.id,name:p.name,text,t:now}); a.say(r.id,text); } });
      tbN=list.length; count();
    }catch{} finally{ busy=false; } };
  // hemat kuota: posisi dikirim maks ~3x/detik pas jalan (makin rame makin jarang), pas diem cuma tanda online tiap 5 detik
  let last="", lastT=0, lastName="";
  const iv=setInterval(()=>{ const now=Date.now(); const m=a.me(); const name=nm();
    if(hid()!==wasHid){ wasHid=hid(); try{ wasHid?ch.untrack():ch.track({name,at:now}); }catch{} }
    while(outbox.current.length){ const ev=outbox.current.shift(); if(hid()) continue; if(rt) ch.send({type:"broadcast",event:"act",payload:{id:me,name,...m,...ev}}); if(ev.act||ev.em||ev.note!=null) pend.ev={act:ev.act,em:ev.em,note:ev.note,to:ev.to,px:ev.px,pd:ev.pd}; lastT=now; }
    const gap=fb?(m.moving?900:2500):4000;
    if(now-lastPing>gap||((pend.ev||pend.chat)&&now-lastPing>400)) ping();
    if(!rt||hid()) return;
    const g2=m.moving?Math.max(320,320*Math.max(1,n/3)):5000; const key=`${m.x},${m.d},${m.sit},${name}`;
    if((key!==last&&now-lastT>g2*(m.moving?1:.06))||now-lastT>g2){ last=key; lastT=now; if(name!==lastName&&lastName){ try{ ch.track({name,at:now}); }catch{} } lastName=name; ch.send({type:"broadcast",event:"pos",payload:{id:me,name,...m}}); } },120);
  let lastChat=0;
  const adminCmd=async(target,cmd)=>{ const {error}=await supabase.rpc("galeri_admin_cmd",{p_target:target,p_cmd:cmd,p_from:me}); if(!error) setTimeout(()=>ping(),300); return !error; };
  return { adminCmd, stop:()=>{ alive=false; clearInterval(iv); clearTimeout(fbTimer); ping(true); try{ ch.untrack(); }catch{} supabase.removeChannel(ch); },
    sendChat:t=>{ if(hid()) return "hidden"; const now=Date.now(); if(now-lastChat<2000) return false; lastChat=now; if(rt) ch.send({type:"broadcast",event:"chat",payload:{id:me,name:nm(),text:t}}); pend.chat=t; onChat({id:"me",name:nm(),text:t,t:now,me:true}); a.say("me",t); return true; } };
}

// Galeri 3D: satu aula besar (sampai 500 bingkai). Kalau WebGL nggak ada, pakai versi lorong (CSS).
// suara kecil buat galeri: piano & musik kotak musik (WebAudio, tanpa file)
const g3Audio={ctx:null,
  get(){ if(!this.ctx){ try{ this.ctx=new (window.AudioContext||window.webkitAudioContext)(); const c=this.ctx; this.out=c.createGain(); this.out.gain.value=.8; const dl=c.createDelay(); dl.delayTime.value=.23; const fb=c.createGain(); fb.gain.value=.28; const wet=c.createGain(); wet.gain.value=.25; this.out.connect(c.destination); this.out.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(c.destination); }catch{ return null; } } if(this.ctx.state==="suspended") this.ctx.resume(); return this.ctx; },
  tone(freq,vol=.3,len=1.6,type="triangle"){ const c=this.ctx; if(!c||c.state!=="running") return; const t=c.currentTime; const o=c.createOscillator(), o2=c.createOscillator(), g=c.createGain(); o.type=type; o2.type="sine"; o.frequency.value=freq; o2.frequency.value=freq*2; const g2=c.createGain(); g2.gain.value=.25;
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.008); g.gain.exponentialRampToValueAtTime(.0008,t+len); o.connect(g); o2.connect(g2); g2.connect(g); g.connect(this.out); o.start(t); o2.start(t); o.stop(t+len+.05); o2.stop(t+len+.05); } };
// efek suara kecil buat Obby (dibikin pakai oscillator, nggak perlu file)
g3Audio.sweep=function(f0,f1,vol=.2,len=.2,type="sine"){ const c=this.ctx; if(!c||c.state!=="running"||!this.sfxOn) return; const t=c.currentTime; const o=c.createOscillator(), g=c.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+len); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.01); g.gain.exponentialRampToValueAtTime(.0008,t+len); o.connect(g); g.connect(this.out); o.start(t); o.stop(t+len+.05); };
g3Audio.sfx=function(k,v){ if(!this.get()) return;
  if(k==="jump") this.sweep(260,620,.12,.16,"triangle");
  else if(k==="land") this.sweep(160,60,Math.min(.25,.06+v*.02),.14,"sine");
  else if(k==="step") this.sweep(520+v*60,780+v*60,.1,.12,"triangle");
  else if(k==="boing") { this.sweep(140,900,.2,.42,"triangle"); this.sweep(280,1400,.06,.42,"sine"); }
  else if(k==="slide") this.sweep(900,180,.08,2.4,"sine");
  else if(k==="fall") this.sweep(520,110,.16,.7,"triangle");
  else if(!this.sfxOn) return;
  else if(k==="start") [0,4,7].forEach((n,i)=>setTimeout(()=>this.tone(noteFreq(n+12),.12,.3),i*80));
  else if(k==="win") [0,4,7,12,16,19,24].forEach((n,i)=>setTimeout(()=>this.tone(noteFreq(n+5),.16,.9),i*95)); };
// suara piano yang lebih tebal: beberapa harmonik, palu, filter yang meredup, gema ruangan
// nyalain suara begitu ada sentuhan/ketikan pertama (browser nggak ngizinin suara sebelum itu)
g3Audio.unlock=function(){ const c=this.get(); if(!c) return false; try{ const b=c.createBuffer(1,1,22050), s=c.createBufferSource(); s.buffer=b; s.connect(c.destination); s.start(0); }catch{} if(c.state!=="running") c.resume?.(); return c.state==="running"; };
g3Audio.sfxOn=(()=>{ try{ return localStorage.getItem("casa-galeri-sfx")!=="0"; }catch{ return true; } })(); g3Audio.lastNote=0;
g3Audio.bgm=function(freq,vol,len,type){ if(performance.now()-this.lastNote<2600) vol*=.15; this.tone(freq,vol,len,type); };
g3Audio.piano=function(freq,vel=.9,sus=false,font="grand",lite=false){ const c=this.ctx; if(!c||c.state!=="running") return; this.lastNote=performance.now(); if(!this.sfxOn) return; const t=c.currentTime+.025;
  const nowP=performance.now(); this.voices=(this.voices||[]).filter(e=>e>nowP); if(this.voices.length>=(lite?10:22)) return; this.voices.push(nowP+(lite?1500:2400));
  if(!this.pOut){ const comp=c.createDynamicsCompressor(); comp.threshold.value=-18; comp.knee.value=12; comp.ratio.value=4; comp.attack.value=.01; comp.release.value=.25;
    const lim=c.createDynamicsCompressor(); lim.threshold.value=-3; lim.knee.value=0; lim.ratio.value=20; lim.attack.value=.002; lim.release.value=.1;
    const mg=c.createGain(); mg.gain.value=1.0; mg.connect(comp); comp.connect(lim); lim.connect(c.destination);
    const rv=c.createConvolver(); const L=c.sampleRate*2.2, ir=c.createBuffer(2,L,c.sampleRate); for(let ch=0;ch<2;ch++){ const d=ir.getChannelData(ch); for(let i=0;i<L;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/L,3.2); } rv.buffer=ir;
    const wet=c.createGain(); wet.gain.value=.22; rv.connect(wet); wet.connect(comp); this.pOut=c.createGain(); this.pOut.connect(mg); this.pOut.connect(rv); }
  if(font==="musicbox"||font==="synth"){ if(!this.pOut){ this.piano(1,0); } const o=c.createOscillator(), g=c.createGain(), f2=c.createBiquadFilter(); f2.type="lowpass";
    if(font==="musicbox"){ o.type="sine"; o.frequency.value=freq*2; const o2=c.createOscillator(); o2.type="sine"; o2.frequency.value=freq*8.1; const g2=c.createGain(); g2.gain.setValueAtTime(.06*vel,t); g2.gain.exponentialRampToValueAtTime(.0005,t+.25); o2.connect(g2); g2.connect(this.pOut); o2.start(t); o2.stop(t+.3); f2.frequency.value=9000; }
    else { o.type="sawtooth"; o.frequency.value=freq; f2.frequency.setValueAtTime(freq*8,t); f2.frequency.exponentialRampToValueAtTime(freq*1.5,t+.6); f2.Q.value=4; }
    const L2=font==="musicbox"?(sus?2.5:1.3):(sus?2.5:.9); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.3*vel,t+.005); g.gain.exponentialRampToValueAtTime(.0005,t+L2); o.connect(f2); f2.connect(g); g.connect(this.pOut); o.start(t); o.stop(t+L2+.05); return; }
  const soft=font==="lembut";
  const low=freq<220, len=(lite?1.5:(sus?5.5:2.6))*(low?1.35:freq>1000?.7:1)*(soft?1.15:1);
  const lp=c.createBiquadFilter(); lp.type="lowpass"; lp.Q.value=.6; lp.frequency.setValueAtTime(Math.min(soft?5000:14000,freq*(soft?5:14)),t); lp.frequency.exponentialRampToValueAtTime(Math.max(400,freq*2.5),t+Math.min(1.2,len*.5)); lp.connect(this.pOut);
  const v=vel*(low?1:.85);
  (lite?[[1,1],[2,.45],[3,.2]]:[[1,1],[2,.5],[3,.28],[4,.14],[5,.08],[6,.04]]).forEach(([n,a],k)=>{ const o=c.createOscillator(), g=c.createGain(); o.type=k?"sine":"triangle"; o.frequency.value=freq*n*Math.sqrt(1+.00035*n*n); o.detune.value=(k%2?3:-3);
    const dl=len/Math.pow(n,.55); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(a*v*.3,t+.008); g.gain.exponentialRampToValueAtTime(a*v*.13,t+.09); g.gain.exponentialRampToValueAtTime(.0005,t+dl);
    o.connect(g); g.connect(lp); o.start(t); o.stop(t+dl+.05); });
  if(lite) return;
  // bunyi palu
  if(!this.noise){ const b=c.createBuffer(1,c.sampleRate*.05,c.sampleRate), d=b.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*(1-i/d.length); this.noise=b; }
  const ns=c.createBufferSource(); ns.buffer=this.noise; const bp=c.createBiquadFilter(); bp.type="bandpass"; bp.frequency.value=Math.min(6000,freq*3); bp.Q.value=1.2; const ng=c.createGain(); ng.gain.value=(soft?.04:.12)*v; ns.connect(bp); bp.connect(ng); ng.connect(this.pOut); ns.start(t); };
// tuts ala Virtual Piano: 61 tuts C2–C7, tuts hitam pakai Shift
const VP_KEYS="1!2@34$5%6^78*9(0qQwWeErtTyYuiIoOpPasSdDfgGhHjJklLzZxcCvVbBnm";
const VP_IDX=Object.fromEntries([...VP_KEYS].map((ch,p)=>[ch,p-24]));
const PIANO_FONTS=[["grand","Grand Piano"],["lembut","Piano Lembut"],["musicbox","Kotak Musik"],["synth","Synth"]];
const PIANO_LIT=["#ffd36b","#8fd6b6","#f4a7bf","#8fc3ec","#b9a3ec"];
const PIANO_SHEETS=[["Twinkle Twinkle Little Star","t t o o p p o | i i u u y y t | o o i i u u y | o o i i u u y | t t o o p p o | i i u u y y t"],
  ["Happy Birthday","o o p o s a | o o p o d s | o o h f s a p | g g f s d s"],
  ["Ode to Joy (Beethoven)","u u i o o i u y | t t y u u y y | u u i o o i u y | t t y u y t t"],
  ["Für Elise (Beethoven)","f D f D f a d s p | t u p a | u O a s | u f D f D f a d s p | t u p a | u s a p"],
  ["Frère Jacques","t y u t | t y u t | u i o | u i o | o p o i u t | o p o i u t | t e t | t e t"]];
// ubah lembar Virtual Piano jadi langkah-langkah: huruf = nada, [abc] = akor, - atau | = jeda
function parseSheet(txt){ const steps=[]; const t=String(txt||""); for(let i=0;i<t.length;i++){ const ch=t[i];
    if(ch==="["){ const j=t.indexOf("]",i); if(j<0) break; const notes=[...t.slice(i+1,j)].map(c=>VP_IDX[c]).filter(v=>v!=null); if(notes.length) steps.push(notes); i=j; }
    else if(ch==="-"||ch==="|") steps.push([]); else if(VP_IDX[ch]!=null) steps.push([VP_IDX[ch]]); }
  return steps; }
const NOTE_NM=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
const PIANO_KEYS=[["C",0],["C#",1,1],["D",2],["D#",3,1],["E",4],["F",5],["F#",6,1],["G",7],["G#",8,1],["A",9],["A#",10,1],["B",11],["C",12]];
const noteFreq=i=>261.63*Math.pow(2,i/12);
// tuts laptop: baris bawah Z..M = oktaf pertama, baris atas Q..I = oktaf kedua (kayak piano virtual biasa)
const PIANO_MAP={KeyZ:0,KeyS:1,KeyX:2,KeyD:3,KeyC:4,KeyV:5,KeyG:6,KeyB:7,KeyH:8,KeyN:9,KeyJ:10,KeyM:11,Comma:12,KeyQ:12,Digit2:13,KeyW:14,Digit3:15,KeyE:16,KeyR:17,Digit5:18,KeyT:19,Digit6:20,KeyY:21,Digit7:22,KeyU:23,KeyI:24};
const PIANO_LBL={0:"Z",2:"X",4:"C",5:"V",7:"B",9:"N",11:"M",12:"Q",14:"W",16:"E",17:"R",19:"T",21:"Y",23:"U",24:"I"};
const MUSIC=[0,4,7,12,7,4,2,7,11,7,4,0,-3,4,9,4];
// buku cap: dapat cap tiap masuk ruangan baru
const STAMPS=[["Lobi","⛲"],["Balkon","🏛️"],["Biru Malam","💙"],["Senja","🌅"],["Taman Mint","🌿"],["Salju","❄️"],["Sakura","🌸"],["Langit Malam","🌙"],["Lavender","💜"],["Ruang Penghargaan","🏆"],["Ruang Rahasia","🗝️"]];
const STAMP_KEY="casa-galeri-cap";

function Museum(props){
  const [ok]=useState(()=>{ try{ const c=document.createElement("canvas"); return !!(c.getContext("webgl2")||c.getContext("webgl")); }catch{ return false; } });
  return ok?<Gallery3D {...props}/>:<MuseumCss {...props}/>;
}
const G3_TIPS=["Naik tangga di lobi buat ke balkon lantai 2.","Kumpulin cap dari semua ruangan di buku cap 📔","Katanya ada ruang rahasia di balik salah satu lemari…","Lempar koin ke air mancur sambil nyebut harapan 🪙","Geser layar buat muter pandangan, cubit buat zoom.","Ada 9 ikan emas yang disembunyiin di galeri. Bisa nemu semua?","Deketin bangku atau sofa buat duduk.","Deketin pinguin lain buat nyapa mereka.","Ada piano di deket pintu masuk, coba mainin 🎹","Ada Ruang Penghargaan di ujung aula 🏆","Capek jalan? Pakai Tur, nanti kamu diajak keliling foto satu-satu."];
// misi harian di galeri: ganti tiap hari, beresin semua buat nambah streak
const DAILY_POOL=[["coin","🪙","Lempar koin di air mancur",1],["feed","🍞","Kasih makan ikan koi",1],["sakura","🌸","Goyangin pohon sakura",1],["lantern","🏮","Terbangin lampion di Langit Malam",1],["piano","🎹","Main 8 nada di piano",8],["photo","🖼️","Lihat 3 foto kenangan",3],["emote","😊","Kirim 3 emote",3],["dance","💃","Joget sekali",1],["scope","🔭","Lihat rasi bintang di Biru Malam",1],["swing","🎠","Main ayunan di Senja",1],["flower","💐","Petik bunga di Lavender",1]];
const DAILY_KEY="casa-galeri-harian";
const dayKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const dayHash=k=>{ let h=2166136261; for(const c of k){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); } return h>>>0; };
function dailyMissions(k){ const h=dayHash(k); const a=h%DAILY_POOL.length; let b=(h>>>8)%DAILY_POOL.length; if(b===a) b=(b+1)%DAILY_POOL.length;
  return [["today","✨","Temukan Foto Hari Ini, lalu lihat fotonya",1],DAILY_POOL[a],DAILY_POOL[b]]; }
function loadDaily(){ const k=dayKey(); let d={}; try{ d=JSON.parse(localStorage.getItem(DAILY_KEY)||"{}"); }catch{}
  const y=new Date(); y.setDate(y.getDate()-1);
  const streak=(d.last===k||d.last===dayKey(y))?(d.streak||0):0;
  return d.day===k?{...d,streak}:{day:k,prog:{},done:false,streak,last:d.last,best:d.best||0}; }
// teleskop: bintang dari Night Sky disusun jadi rasi bertuliskan CASA ♡
function scopeStrokes(){ const S=[]; const L=(dx,pts)=>pts.map(([x,y])=>[x+dx,y]);
  const arc=(cx,cy,r,a0,a1,n)=>Array.from({length:n},(_,i)=>{ const a=a0+(a1-a0)*i/(n-1); return [cx+Math.cos(a)*r*.9,cy+Math.sin(a)*r]; });
  const A=dx=>{ S.push(L(dx,[[0,1],[.25,.5],[.5,0],[.75,.5],[1,1]])); S.push(L(dx,[[.25,.5],[.75,.5]])); };
  S.push(arc(.55,.5,.5,-Math.PI*.22,-Math.PI*1.78,9)); A(1.3);
  S.push(L(2.6,[[.92,.16],[.62,0],[.28,.04],[.08,.24],[.3,.46],[.7,.56],[.92,.76],[.76,.96],[.4,1],[.08,.84]])); A(3.9);
  const h=[]; for(let i=0;i<=16;i++){ const t=i/16*Math.PI*2; const x=16*Math.sin(t)**3, y=13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t); h.push([5.6+x/34+.5,.52-y/34]); } S.push(h);
  return S; }
function StarScope({onClose}){
  const cv=useRef(null); const [stars,setStars]=useState(DEMO?DEMO_STARS:[]); const [pick,setPick]=useState(null); const pts=useRef([]);
  useEffect(()=>{ if(DEMO||!supabase) return; supabase.from("stars").select("id,body,author,created_at").order("created_at",{ascending:false}).limit(400).then(({data})=>{ if(data) setStars(data); }); },[]);
  useEffect(()=>{ const c=cv.current; if(!c) return; const g=c.getContext("2d"); let raf, t0=performance.now(); const dpr=Math.min(2,window.devicePixelRatio||1);
    const strokes=scopeStrokes(); const seg=strokes.map(st=>{ let len=0; for(let i=1;i<st.length;i++) len+=Math.hypot(st[i][0]-st[i-1][0],st[i][1]-st[i-1][1]); return len; }); const tot=seg.reduce((a,b)=>a+b,0);
    const K=Math.max(42,Math.min(120,stars.length)); const shape=[];
    strokes.forEach((st,si)=>{ const n=Math.max(2,Math.round(K*seg[si]/tot)); const cum=[0]; for(let i=1;i<st.length;i++) cum.push(cum[i-1]+Math.hypot(st[i][0]-st[i-1][0],st[i][1]-st[i-1][1]));
      const line=[]; for(let k=0;k<n;k++){ const want=cum[cum.length-1]*k/(n-1); let j=1; while(j<cum.length-1&&cum[j]<want) j++; const f=(want-cum[j-1])/((cum[j]-cum[j-1])||1); line.push([st[j-1][0]+(st[j][0]-st[j-1][0])*f, st[j-1][1]+(st[j][1]-st[j-1][1])*f]); }
      shape.push(line); });
    const flat=shape.flat(); const real=[...stars]; const hsh=s=>{ let h=7; for(const ch of String(s)) h=(h*31+ch.charCodeAt(0))>>>0; return h; };
    const resize=()=>{ c.width=c.clientWidth*dpr; c.height=c.clientHeight*dpr; }; resize(); window.addEventListener("resize",resize);
    const draw=now=>{ const W=c.width, H=c.height, el=(now-t0)/1000; g.clearRect(0,0,W,H);
      const bg=g.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.max(W,H)*.7); bg.addColorStop(0,"#1c2360"); bg.addColorStop(1,"#05061a"); g.fillStyle=bg; g.fillRect(0,0,W,H);
      // bintang latar
      for(let i=0;i<160;i++){ const x=(Math.sin(i*91.7)*.5+.5)*W, y=(Math.sin(i*37.3+1)*.5+.5)*H; g.fillStyle=`rgba(255,255,255,${.15+.25*(.5+.5*Math.sin(el*1.3+i))})`; g.fillRect(x,y,1.2*dpr,1.2*dpr); }
      const sc=Math.min(W*.86/6.9,H*.42), ox=(W-6.9*sc)/2, oy=H*.5-sc*.55; const P=([x,y])=>[ox+x*sc,oy+y*sc];
      // garis rasi digambar pelan-pelan
      const prog=Math.min(1,el/3.2); let drawn=0; const total=flat.length;
      g.lineWidth=1.4*dpr; g.strokeStyle="rgba(180,205,255,.45)"; g.shadowColor="rgba(140,180,255,.8)"; g.shadowBlur=6*dpr;
      shape.forEach(line=>{ for(let i=1;i<line.length;i++){ drawn++; if(drawn/total>prog) return; const [a,b]=P(line[i-1]), [c2,d]=P(line[i]); g.beginPath(); g.moveTo(a,b); g.lineTo(c2,d); g.stroke(); } });
      g.shadowBlur=0; const list=[];
      flat.forEach((q,i)=>{ const [x,y]=P(q); const r0=real[i]; const tw=.6+.4*Math.sin(el*2.2+i*1.7); const rr=(r0?2.6:1.6)*dpr*(1+.25*tw);
        const gl=g.createRadialGradient(x,y,0,x,y,rr*5); gl.addColorStop(0,r0?"rgba(255,236,190,.9)":"rgba(200,215,255,.5)"); gl.addColorStop(1,"rgba(0,0,0,0)"); g.fillStyle=gl; g.beginPath(); g.arc(x,y,rr*5,0,7); g.fill();
        g.fillStyle=r0?"#fff6dc":"#cfd9ff"; g.beginPath(); g.arc(x,y,rr,0,7); g.fill(); if(r0) list.push({x,y,s:r0}); });
      // bintang lain (kalau lebih dari yang dipakai buat tulisan) nyebar di sekitar
      real.slice(flat.length).forEach(s0=>{ const h=hsh(s0.id); const x=((h%1000)/1000)*W, y=(((h>>10)%1000)/1000)*H; if(Math.abs(y-H/2)<sc*.75) return; g.fillStyle="rgba(255,240,210,.8)"; g.beginPath(); g.arc(x,y,1.8*dpr,0,7); g.fill(); list.push({x,y,s:s0}); });
      pts.current=list; raf=requestAnimationFrame(draw); };
    raf=requestAnimationFrame(draw); return ()=>{ cancelAnimationFrame(raf); window.removeEventListener("resize",resize); }; },[stars]);
  const tap=e=>{ const c=cv.current; const r=c.getBoundingClientRect(); const dpr=c.width/r.width; const x=(e.clientX-r.left)*dpr, y=(e.clientY-r.top)*dpr; let best=null, bd=28*dpr; pts.current.forEach(p=>{ const d=Math.hypot(p.x-x,p.y-y); if(d<bd){ bd=d; best=p.s; } }); setPick(best); };
  return createPortal(<div className="g3-scope" onClick={tap}><canvas ref={cv}/><div className="scope-ring"/>
    <div className="scope-top"><b>🔭 Rasi Bintang Casa</b><small>{stars.length} bintang dari Night Sky · ketuk bintang buat baca pesannya</small></div>
    <button type="button" className="scope-x" onClick={e=>{ e.stopPropagation(); onClose(); }}>✕</button>
    {pick&&<div className="scope-card" onClick={e=>e.stopPropagation()}><p>“{pick.body}”</p><small>{pick.author?`— ${pick.author}`:"— anonim"}</small></div>}
  </div>,document.body); }
// papan pesan di ruang penghargaan
const PESAN_COL=[["kuning","#fff3a6"],["pink","#ffd0e0"],["biru","#cde9ff"],["hijau","#d6f5cf"],["ungu","#e6dbff"],["oranye","#ffe0c2"]];
const DEMO_PESAN=[["makasih udah jadi rumah kedua aku 🐧","Bebek","kuning"],["semoga tahun depan bisa meetup bareng!!","Keju","pink"],["voice malem-malem sama kalian tuh obat","Mima","biru"],["jangan lupa minum air putih ya semua","Siena","hijau"],["kalian lucu banget, sayang Casa","","ungu"]].map(([body,author,color],i)=>({id:"dp"+i,body,author:author||null,color,created_at:new Date(Date.now()-i*36e5).toISOString()}));
function PesanAll({list,onClose,canDel,onDel}){
  return createPortal(<div className="g3-pesan-all" onClick={onClose}><div className="gpa-box" onClick={e=>e.stopPropagation()}>
    <div className="gpa-head"><b>📌 Papan Pesan Casa</b><small>{list.length} pesan</small><button type="button" onClick={onClose}>✕</button></div>
    <div className="gpa-grid">{list.length?list.map((m,i)=><div key={m.id} className="gpa-note" style={{background:(PESAN_COL.find(c=>c[0]===m.color)||PESAN_COL[0])[1],transform:`rotate(${((i*37)%7-3)*.6}deg)`}}>
      <p>{m.body}</p><small>— {m.author||"anonim"} · {new Date(m.created_at).toLocaleDateString("id-ID",{day:"numeric",month:"short"})}</small>
      {canDel&&<button type="button" className="gpa-del" onClick={()=>onDel(m.id)} aria-label="Hapus pesan">🗑</button>}</div>):<p className="gpa-empty">Belum ada pesan. Jadi yang pertama ✎</p>}</div>
  </div></div>,document.body); }
// ---------- Ruang Admin: surat & rekaman (data dilindungi RLS, cuma admin) ----------
const ADM_DEMO_REK=[{id:"demo",judul:"Suara ruangan",path:null,url:"./ruang-admin-demo.mp3",ambient:true,created_at:new Date().toISOString()}];
const THINK=["dulu tiap malam rame di sini.","nungguin 1/8 terus, tapi nggak ada yang join.","mereka masih ada kok. cuma lagi sibuk sama hidupnya.","kapan ya bisa main di jakarta sm mereka?","yaudah, aku tetep di sini aja. jagain tempatnya."];
async function rekUrl(r){ if(r.url) return r.url; if(!supabase||!r.path) return null; const {data,error}=await supabase.storage.from("admin-rekaman").createSignedUrl(r.path,3600); if(error) throw new Error(admErr(error)); return sbPub(data.signedUrl); }
// pesan error yang jelas buat ruang admin
function admErr(e){ const m=String(e?.message||e||""); const sc=String(e?.statusCode||e?.status||"");
  if(/bucket not found/i.test(m)) return "Tempat rekaman belum ada. Jalankan SQL Ruang Admin (add_ruang_admin.sql) dulu di Supabase.";
  if(/relation .*admin_|admin_rekaman|admin_surat/i.test(m)) return "Tabel Ruang Admin belum ada. Jalankan SQL Ruang Admin dulu di Supabase.";
  if(/row-level security|unauthorized|permission|not allowed|403/i.test(m)||sc==="403") return "Akun ini belum kebaca sebagai admin. Coba logout terus login lagi.";
  if(/payload too large|too large|413|maximum allowed size/i.test(m)||sc==="413") return "Filenya kebesaran. Coba file di bawah 4 MB (atau kompres mp3-nya).";
  if(/object not found|not_found|404/i.test(m)) return "File rekamannya nggak ketemu di penyimpanan. Coba upload ulang.";
  if(/failed to fetch|network|load failed/i.test(m)) return "Koneksi ke penyimpanan putus. Coba lagi pakai jaringan lain.";
  return (m||"error tidak dikenal")+(sc?` (${sc})`:""); }
function AdmModal({title,onClose,children}){ return createPortal(<div className="adm-ov" onClick={onClose}><div className="adm-box" onClick={e=>e.stopPropagation()}><div className="adm-h"><b>{title}</b><button type="button" onClick={onClose}>✕</button></div>{children}</div></div>,document.body); }
function SuratPanel({onClose,say:say0,me}){
  const [msg,setMsg]=useState(""); const say=(t,ms)=>{ setMsg(t); say0(t,ms); };
  const [list,setList]=useState(null); const [baca,setBaca]=useState(null); const [tulis,setTulis]=useState(false); const [j,setJ]=useState(""); const [isi,setIsi]=useState(""); const [busy,setBusy]=useState(false);
  const load=useCallback(async()=>{ if(DEMO||!supabase){ try{ setList(JSON.parse(localStorage.getItem("casa-admin-surat")||"[]")); }catch{ setList([]); } return; } const {data,error}=await supabase.from("admin_surat").select("*").order("created_at",{ascending:false}); if(error){ setList([]); say(/admin_surat|relation/.test(error.message)?"Ruang admin belum aktif. Jalankan add_ruang_admin.sql ya.":"Gagal buka surat: "+error.message,4000); } else setList(data||[]); },[]);
  useEffect(()=>{ load(); },[load]);
  const simpan=async()=>{ if(!j.trim()||!isi.trim()||busy) return; setBusy(true); const row={judul:j.trim().slice(0,120),isi:isi.slice(0,20000),penulis:(me||"").slice(0,40)||null};
    if(DEMO||!supabase){ const l=[{...row,id:"s"+Date.now(),created_at:new Date().toISOString()},...(list||[])]; localStorage.setItem("casa-admin-surat",JSON.stringify(l)); setList(l); }
    else { const {error}=await supabase.from("admin_surat").insert(row); if(error){ setBusy(false); say("Gagal simpan: "+error.message,4000); return; } await load(); }
    setBusy(false); setJ(""); setIsi(""); setTulis(false); say("Suratnya tersimpan ✉️",2200); };
  const hapus=async r=>{ if(!confirm(`Hapus surat "${r.judul}"?`)) return; if(DEMO||!supabase){ const l=list.filter(x=>x.id!==r.id); localStorage.setItem("casa-admin-surat",JSON.stringify(l)); setList(l); } else { const {error}=await supabase.from("admin_surat").delete().eq("id",r.id); if(error) say("Gagal hapus: "+error.message,3500); else load(); } setBaca(null); };
  const tgl=d=>new Date(d).toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"});
  return <AdmModal title="✉️ Surat-surat" onClose={onClose}>
    {msg&&<p className="adm-msg" onClick={()=>setMsg("")}>{msg}</p>}
    {baca?<div className="adm-letter"><small>{tgl(baca.created_at)}{baca.penulis?` · ${baca.penulis}`:""}</small><h3>{baca.judul}</h3><p>{baca.isi}</p><div className="adm-row"><button type="button" onClick={()=>setBaca(null)}>← Kembali</button><button type="button" className="danger" onClick={()=>hapus(baca)}>Hapus</button></div></div>
    :tulis?<div className="adm-form"><input value={j} onChange={e=>setJ(e.target.value)} maxLength={120} placeholder="judul surat" autoFocus/><textarea value={isi} onChange={e=>setIsi(e.target.value)} rows={10} placeholder="tulis suratnya di sini…"/><div className="adm-row"><button type="button" onClick={()=>setTulis(false)}>Batal</button><button type="button" className="pri" disabled={busy||!j.trim()||!isi.trim()} onClick={simpan}>{busy?"Nyimpen…":"Simpan surat"}</button></div></div>
    :<><button type="button" className="adm-new" onClick={()=>setTulis(true)}>✎ Tulis surat baru</button>
      {list==null?<p className="adm-empty">Lagi buka laci…</p>:list.length?<ul className="adm-list">{list.map(r=><li key={r.id} onClick={()=>setBaca(r)}><span className="env">✉️</span><div><b>{r.judul}</b><small>{tgl(r.created_at)}{r.penulis?` · ${r.penulis}`:""}</small></div></li>)}</ul>:<p className="adm-empty">Belum ada surat.</p>}</>}
  </AdmModal>; }
function casaDev(){ try{ let d=localStorage.getItem("casa-obby-dev"); if(!d){ d="d"+Math.random().toString(36).slice(2,12); localStorage.setItem("casa-obby-dev",d); } return d; }catch{ return "anon0"; } }
const hariIni=()=>{ const t=new Date(Date.now()+8*3600e3); return t.toISOString().slice(0,10); };
function TamuPanel({onClose}){
  const [day,setDay]=useState(hariIni()); const [list,setList]=useState(null); const [err,setErr]=useState("");
  useEffect(()=>{ let dead=false; setList(null); setErr(""); (async()=>{ if(DEMO||!supabase){ const now=Date.now(); const L=[["Iz",180,2,["Lobi","Ruang Admin"]],["Keju",95,40,["Lobi","Sakura","Ruang Rahasia"]],["Bebek",60,55,["Lobi"]],["Upi",20,5,["Lobi","Menara Obby"]]].map(([n,a,b,z])=>({nama:n,pertama:new Date(now-a*60e3).toISOString(),terakhir:new Date(now-b*60e3).toISOString(),zona:z})); if(!dead) setList(day===hariIni()?L:L.slice(1,3)); return; }
      const {data,error}=await supabase.rpc("galeri_tamu_lihat",{p_day:day}); if(dead) return; if(error){ setErr(/galeri_tamu|function/.test(error.message)?"Buku tamu belum aktif. Jalankan add_buku_tamu.sql ya.":"Gagal buka buku tamu: "+error.message); setList([]); } else setList(data||[]); })(); return ()=>{ dead=true; }; },[day]);
  const jam=t=>new Date(t).toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit",timeZone:"Asia/Makassar"});
  const lama=(a,b)=>{ const m=Math.max(1,Math.round((new Date(b)-new Date(a))/60e3)); return m>=60?`${Math.floor(m/60)} jam ${m%60} mnt`:`${m} mnt`; };
  const geser=n=>{ const t=new Date(day+"T00:00:00Z"); t.setUTCDate(t.getUTCDate()+n); const v=t.toISOString().slice(0,10); if(v<=hariIni()) setDay(v); };
  const label=day===hariIni()?"Hari ini":new Date(day+"T00:00:00Z").toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"});
  return <AdmModal title="📖 Buku Tamu" onClose={onClose}>
    <div className="adm-row tamu-nav"><button type="button" onClick={()=>geser(-1)}>‹</button><b>{label}</b><button type="button" disabled={day===hariIni()} onClick={()=>geser(1)}>›</button></div>
    {err&&<p className="adm-msg">{err}</p>}
    {list==null?<p className="adm-empty">Lagi buka buku…</p>:list.length?<><p className="tamu-sum">{list.length} orang mampir ke galeri</p><ul className="adm-list tamu-list">{list.map((r,i)=><li key={i}><span className="env">🐧</span><div><b>{r.nama}</b><small>{jam(r.pertama)}–{jam(r.terakhir)} · {lama(r.pertama,r.terakhir)}</small>{r.zona?.length?<em>{r.zona.join(" · ")}</em>:null}</div></li>)}</ul></>:<p className="adm-empty">Belum ada yang mampir.</p>}
  </AdmModal>; }
function RekamanPanel({onClose,say:say0,me,onAmbientChange,stopAmbient,nowId,onPlay}){
  const [msg,setMsg]=useState(""); const say=(t,ms)=>{ setMsg(t); say0(t,ms); };
  const [list,setList]=useState(null); const [judul,setJudul]=useState(""); const [busy,setBusy]=useState(false); const [rec,setRec]=useState(null); const [secs,setSecs]=useState(0); const [playing,setPlaying]=useState(null); const audio=useRef(null); const fileRef=useRef(null);
  const load=useCallback(async()=>{ if(DEMO||!supabase){ setList(g3Audio.demoRek||(g3Audio.demoRek=ADM_DEMO_REK.slice())); return; } const {data,error}=await supabase.from("admin_rekaman").select("*").order("created_at",{ascending:false}); if(error){ setList([]); say("Gagal buka rekaman: "+admErr(error),7000); } else setList(data||[]); },[]);
  useEffect(()=>{ load(); return ()=>{ audio.current?.pause(); rec?.stream?.getTracks().forEach(t=>t.stop()); }; },[load]);
  useEffect(()=>{ if(!rec) return; const iv=setInterval(()=>setSecs(s=>s+1),1000); return ()=>clearInterval(iv); },[rec]);
  const play=r=>{ if(nowId===r.id){ stopAmbient(); return; } onPlay(r); };
  const upload=async(blob,ext,name)=>{ setBusy(true); const title=(judul.trim()||name||"Rekaman").slice(0,120);
    if(DEMO||!supabase){ g3Audio.demoRek=[{id:"r"+Date.now(),judul:title,url:URL.createObjectURL(blob),ambient:false,created_at:new Date().toISOString()},...(g3Audio.demoRek||[])]; setList(g3Audio.demoRek); setBusy(false); setJudul(""); say("Rekaman tersimpan (preview: cuma sampai halaman ditutup)",3000); return; }
    const path=`${Date.now()}-${Math.random().toString(36).slice(2,8)}.${ext}`; const {error}=await supabase.storage.from("admin-rekaman").upload(path,blob,{contentType:blob.type||"audio/mpeg",upsert:false});
    if(error){ setBusy(false); say("Gagal upload: "+admErr(error),7000); return; }
    const {error:e2}=await supabase.from("admin_rekaman").insert({judul:title,path,penulis:(me||"").slice(0,40)||null}); setBusy(false); if(e2){ say("Gagal simpan: "+admErr(e2),7000); return; } setJudul(""); say("Rekaman tersimpan 🎙️",2200); load(); };
  const pickFile=e=>{ const f=e.target.files?.[0]; e.target.value=""; if(!f) return; if(f.size>30*1024*1024){ say("Maksimal 30 MB ya",3000); return; } if(sbViaProxy&&f.size>4*1024*1024){ say("Koneksimu lagi lewat jalur cadangan yang cuma muat file di bawah 4 MB. Coba kompres mp3-nya atau pakai jaringan lain.",7000); return; } const ext=(f.name.split(".").pop()||"mp3").toLowerCase().slice(0,5); upload(f,ext,f.name.replace(/\.[^.]+$/,"")); };
  const startRec=async()=>{ try{ const stream=await navigator.mediaDevices.getUserMedia({audio:true}); const mt=["audio/webm;codecs=opus","audio/mp4","audio/ogg"].find(t=>window.MediaRecorder?.isTypeSupported?.(t))||""; const mr=new MediaRecorder(stream,mt?{mimeType:mt}:undefined); const parts=[];
      mr.ondataavailable=e=>{ if(e.data.size) parts.push(e.data); }; mr.onstop=()=>{ stream.getTracks().forEach(t=>t.stop()); const type=mr.mimeType||"audio/webm"; const blob=new Blob(parts,{type}); upload(blob,type.includes("mp4")?"m4a":type.includes("ogg")?"ogg":"webm","Rekaman "+new Date().toLocaleString("id-ID",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})); };
      mr.start(); stopAmbient(); setSecs(0); setRec({mr,stream}); }catch{ say("Mikrofon nggak bisa dipakai. Cek izin mikrofon di browser ya",4000); } };
  const stopRec=()=>{ rec?.mr.stop(); setRec(null); };
  const setAmb=async r=>{ const v=!r.ambient; if(DEMO||!supabase){ g3Audio.demoRek=(g3Audio.demoRek||[]).map(x=>({...x,ambient:x.id===r.id?v:false})); setList(g3Audio.demoRek); onAmbientChange(); return; }
    if(v) await supabase.from("admin_rekaman").update({ambient:false}).neq("id",r.id); const {error}=await supabase.from("admin_rekaman").update({ambient:v}).eq("id",r.id); if(error) say("Gagal: "+error.message,3500); await load(); onAmbientChange(); };
  const hapus=async r=>{ if(!confirm(`Hapus rekaman "${r.judul}"?`)) return; if(nowId===r.id) stopAmbient();
    if(DEMO||!supabase){ g3Audio.demoRek=(g3Audio.demoRek||[]).filter(x=>x.id!==r.id); setList(g3Audio.demoRek); onAmbientChange(); return; }
    if(r.path) await supabase.storage.from("admin-rekaman").remove([r.path]); const {error}=await supabase.from("admin_rekaman").delete().eq("id",r.id); if(error) say("Gagal hapus: "+error.message,3500); load(); onAmbientChange(); };
  const mm=x=>`${Math.floor(x/60)}:${String(x%60).padStart(2,"0")}`;
  return <AdmModal title="🎙️ Rekaman" onClose={onClose}>
    {msg&&<p className="adm-msg" onClick={()=>setMsg("")}>{msg}</p>}
    <div className="adm-recbar">
      <input value={judul} onChange={e=>setJudul(e.target.value)} maxLength={120} placeholder="judul rekaman (opsional)"/>
      <div className="adm-row">{rec?<button type="button" className="danger" onClick={stopRec}>■ Stop · {mm(secs)}</button>:<button type="button" className="pri" disabled={busy} onClick={startRec}>● Rekam suara</button>}
        <button type="button" disabled={busy||!!rec} onClick={()=>fileRef.current?.click()}>⬆ Upload file</button><input ref={fileRef} type="file" accept="audio/*" hidden onChange={pickFile}/></div>
      {busy&&<small>Lagi nyimpen…</small>}</div>
    {list==null?<p className="adm-empty">Lagi buka arsip…</p>:list.length?<ul className="adm-list rek">{list.map(r=><li key={r.id}>
      <button type="button" className="playb" onClick={()=>play(r)}>{nowId===r.id?"❚❚":"▶"}</button>
      <div><b>{r.judul}</b><small>{new Date(r.created_at).toLocaleDateString("id-ID",{day:"numeric",month:"short",year:"numeric"})}{r.ambient?" · 🔊 suara ruangan":""}{nowId===r.id?" · ♪ lagi diputar":""}</small></div>
      <button type="button" className={"amb"+(r.ambient?" on":"")} onClick={()=>setAmb(r)} title="Putar otomatis di ruangan">🔊</button>
      <button type="button" className="del" onClick={()=>hapus(r)}>🗑</button></li>)}</ul>:<p className="adm-empty">Belum ada rekaman.</p>}
    <small className="adm-note">▶ muter rekaman di ruangan (tetap jalan walau panel ditutup). 🔊 = rekaman yang otomatis diputar pelan-pelan tiap kamu masuk ruangan ini. Semua rekaman & surat cuma bisa dibuka admin.</small>
  </AdmModal>; }
function Gallery3D({photos,onOpen,onClose}){
  const box=useRef(null), api=useRef(null), knob=useRef(null), joyRef=useRef(null), net=useRef(null), outbox=useRef([]), chatEnd=useRef(null);
  const n=photos.length;
  const [cap,setCap]=useState(500); const [crowd,setCrowd]=useState(0); const [award,setAward]=useState(-1); const [mapOpen,setMapOpen]=useState(false); const [md,setMd]=useState(null);
  const [myName,setMyName]=useState(()=>{ try{ return localStorage.getItem("casa-gallery-name")||""; }catch{ return ""; } }); const nameRef=useRef(myName||galleryName());
  const [askName,setAskName]=useState(()=>!myName); const [nameDraft,setNameDraft]=useState(()=>myName||(()=>{ try{ return localStorage.getItem("casa-comment-name")||""; }catch{ return ""; } })());
  const saveName=e=>{ e.preventDefault(); const v=nameDraft.trim().replace(/\s+/g," ").slice(0,16); if(!v) return; try{ localStorage.setItem("casa-gallery-name",v); }catch{} setMyName(v); nameRef.current=v; setAskName(false); };
  const [zone,setZone]=useState(""); const [ready,setReady]=useState(false); const [err,setErr]=useState(""); const [near,setNear]=useState(-1); const [hint,setHint]=useState(true); const [jump,setJump]=useState(false); const [jv,setJv]=useState("");
  const [run,setRun]=useState(false); const [canSit,setCanSit]=useState(false); const [sitting,setSitting]=useState(false); const [emoOpen,setEmoOpen]=useState(false);
  const [chat,setChat]=useState([]); const [chatOpen,setChatOpen]=useState(false); const [draft,setDraft]=useState(""); const [unread,setUnread]=useState(0); const chatOpenRef=useRef(false);
  const [nearOther,setNearOther]=useState(null); const [spot,setSpot]=useState(null); const [fish,setFish]=useState({got:0,total:9}); const [piano,setPiano]=useState(false); const pianoRef=useRef(false); const [oct,setOct]=useState(-1); const octRef=useRef(-1); useEffect(()=>{ octRef.current=oct; },[oct]); const [lit,setLit]=useState(-1);
  const [stamps,setStamps]=useState(()=>{ try{ return JSON.parse(localStorage.getItem(STAMP_KEY)||"{}"); }catch{ return {}; } }); const [bookOpen,setBookOpen]=useState(false); const [wishOpen,setWishOpen]=useState(false); const [wish,setWish]=useState("");
  const gotStamp=useCallback(name=>{ const e=STAMPS.find(x=>x[0]===name); if(!e) return; setStamps(prev=>{ if(prev[name]) return prev; const next={...prev,[name]:Date.now()}; try{ localStorage.setItem(STAMP_KEY,JSON.stringify(next)); }catch{} const n2=Object.keys(next).length; setTimeout(()=>say(n2===STAMPS.length?`Buku cap lengkap! Semua ${STAMPS.length} ruangan udah kamu datengin 🎉`:`Cap baru: ${e[1]} ${name} (${n2}/${STAMPS.length})`),50); return next; }); },[]);
  const [meAdm,setMeAdm]=useState(false); const [hidden,setHidden]=useState(false); const hiddenRef=useRef(false); useEffect(()=>{ hiddenRef.current=hidden&&meAdm; api.current?.setHidden?.(hidden&&meAdm); },[hidden,meAdm]);
  const [setOpen,setSetOpen]=useState(false);
  const [quality,setQuality]=useState(()=>{ try{ return localStorage.getItem("casa-galeri-grafik")||""; }catch{ return ""; } });
  const pickQuality=q=>{ setQuality(q); try{ localStorage.setItem("casa-galeri-grafik",q); }catch{} api.current?.setQuality(q); };
  const lastPush=useRef(0);
  // peluk, tos, dorong pinguin lain
  const interact=kind=>{ const a=api.current; const t=who; if(!a||!t) return; const o=a.otherPos(t.id); setWho(null); if(!o) return; const me=a.me(); a.faceTo(o.x,o.d); const now=Date.now();
    if(kind==="hug"){ a.hug(); a.emote("🤗"); outbox.current.push({act:"hug",actT:now,to:t.id,em:"🤗",emT:now}); }
    if(kind==="tos"){ a.jump(); a.emote("🙌"); outbox.current.push({act:"tos",actT:now,to:t.id,em:"🙌",emT:now}); }
    if(kind==="push"){ if(now-lastPush.current<1000) return; lastPush.current=now; const dx=o.x-me.x, dd=o.d-me.d, m=Math.hypot(dx,dd)||1; a.pushAnim(); a.knockOther(t.id,dx/m,dd/m); outbox.current.push({act:"push",actT:now,to:t.id,px:+(dx/m).toFixed(2),pd:+(dd/m).toFixed(2)}); }
    if(kind==="wave"){ emote("👋"); } };
  const onTarget=useCallback(p=>{ const a=api.current; if(!a) return; const o=a.otherPos(p.from); if(o) a.faceTo(o.x,o.d); const now=Date.now();
    if(p.act==="push"){ a.push(p.px||0,p.pd||0); outbox.current.push({act:"jump",actT:now,em:"💫",emT:now}); setTimeout(()=>say(`${p.name} dorong kamu 💨`),10); }
    if(p.act==="hug"){ a.hug(); outbox.current.push({act:"hug",actT:now}); setTimeout(()=>say(`${p.name} meluk kamu 🤗`),10); }
    if(p.act==="tos"){ a.jump(); a.emote("🙌"); outbox.current.push({act:"jump",actT:now,em:"🙌",emT:now}); setTimeout(()=>say(`Tos sama ${p.name} 🙌`),10); } },[]); const [admMsg,setAdmMsg]=useState("");
  const admin=async(target,cmd,label)=>{ const ok=await net.current?.adminCmd?.(target,cmd); setAdmMsg(ok?label:"Gagal. Pastikan kamu login admin & SQL galeri admin udah dijalankan"); setTimeout(()=>setAdmMsg(""),2600); };
  const zoneRef=useRef(""); useEffect(()=>{ zoneRef.current=zone; },[zone]);
  // admin narik orang ke ruang staff: dia boleh masuk & denger lagunya selama di dalam aja
  const tarik=async(o)=>{ const g=api.current; if(!g||!o) return; const inside=zoneRef.current==="Ruang Admin"; const me=g.me(); const e=g.admEntry(); const pos=inside?{x:me.x,d:me.d}:e;
    let u=null; try{ let row=ambRow; if(!row&&supabase&&!DEMO){ const {data}=await supabase.from("admin_rekaman").select("*").eq("ambient",true).limit(1); row=data?.[0]; } if(row?.path&&supabase){ const {data}=await supabase.storage.from("admin-rekaman").createSignedUrl(row.path,1800); if(data?.signedUrl) u=sbPub(data.signedUrl); } }catch{}
    if(DEMO||!supabase){ say(`${o.name} ditarik ke ruangan staff 🔐 (demo)`); return; }
    admin(o.id,{t:"go",x:+pos.x.toFixed(2),d:+pos.d.toFixed(2),adm:1,u},`${o.name} ditarik ke ruangan staff 🔐`); if(!inside){ setFade(true); setTimeout(()=>{ g.goTo(e.x+.6,e.d); setFade(false); },240); } };
  // musik pesta 20 detik
  const partyMusic=()=>{ const c=g3Audio.get(); if(!c) return; let k=0; clearInterval(g3Audio.partyIv); stopAmbient(300); g3Audio.partyUntil=Date.now()+20500; setPartyOn(true); const bass=[0,0,7,7,5,5,3,3], mel=[12,16,19,16,14,17,21,17,12,16,19,24,21,19,16,14];
    const iv=setInterval(()=>{ if(k%2===0) g3Audio.bgm(noteFreq(bass[(k/2|0)%8]-24),.22,.35,"square"); g3Audio.bgm(noteFreq(mel[k%16]),.09,.25,"triangle"); if(k%4===0) g3Audio.bgm(70,.3,.12,"sine"); k++; if(k>=160){ clearInterval(iv); setPartyOn(false); } },125); g3Audio.partyIv=iv; };
  const stopParty=()=>{ clearInterval(g3Audio.partyIv); g3Audio.partyUntil=0; setPartyOn(false); api.current?.stopParty?.(); };
  // ulang tahun anak Casa: papan di lobi + lobi jadi versi ultah kalau ada yang ultah hari ini
  const [bdayToday,setBdayToday]=useState([]);
  useEffect(()=>{ if(!ready) return; let dead=false; const load=async()=>{ let rows=[]; try{ if(supabase&&!DEMO){ const {data}=await supabase.from("birthdays").select("id,name,day,month"); rows=data||[]; } else rows=DEMO_BDAYS; }catch{}
      if(dead) return; const list=rows.map(b=>({name:b.name,day:b.day,month:b.month,days:nextBday(b).days})).sort((a,b)=>a.days-b.days); api.current?.setBirthdays?.(list); setBdayToday(list.filter(b=>b.days===0).map(b=>b.name)); };
    load(); const iv=setInterval(load,30*60e3); return ()=>{ dead=true; clearInterval(iv); }; },[ready]);
  const bdaySaid=useRef(false); useEffect(()=>{ if(zone==="Lobi"&&bdayToday.length&&!bdaySaid.current){ bdaySaid.current=true; say(`🎂 Hari ini ulang tahun ${bdayToday.join(" & ")}! Jangan lupa ucapin ya`,5000); } },[zone,bdayToday]);
  // catat kunjungan ke buku tamu (cuma admin yang bisa baca)
  const tamuZona=useRef(new Set());
  useEffect(()=>{ if(!ready||DEMO||!supabase) return; const catat=z=>supabase.rpc("galeri_tamu_catat",{p_dev:casaDev(),p_nama:(nameRef.current||galleryName()||"Tamu").slice(0,24),p_zona:z||null}).then(()=>{},()=>{});
    catat(zoneRef.current||null); const iv=setInterval(()=>catat(null),120e3); return ()=>clearInterval(iv); },[ready]);
  useEffect(()=>{ if(!ready||DEMO||!supabase||!zone||tamuZona.current.has(zone)) return; tamuZona.current.add(zone); supabase.rpc("galeri_tamu_catat",{p_dev:casaDev(),p_nama:(nameRef.current||galleryName()||"Tamu").slice(0,24),p_zona:zone}).then(()=>{},()=>{}); },[zone,ready]);
  const [auraSt,setAuraSt]=useState(null); useEffect(()=>{ if(ready) setAuraSt(api.current?.auraState?.()); },[ready]);
  const [cine,setCine]=useState(false);
  // intro sinematik: kamera terbang nyusurin aula dulu sebelum mulai (sekali tiap buka situs)
  useEffect(()=>{ if(!ready) return; let ok=true; try{ ok=!sessionStorage.getItem("casa-galeri-intro"); sessionStorage.setItem("casa-galeri-intro","1"); }catch{} if(!ok) return; const iv=setInterval(()=>{ if(document.querySelector(".g3-name")) return; clearInterval(iv); api.current?.cinematic?.(9); },500); return ()=>clearInterval(iv); },[ready]);
  useEffect(()=>{ document.body.classList.toggle("g3-cining",cine); return ()=>document.body.classList.remove("g3-cining"); },[cine]);
  const [diving,setDiving]=useState(false); useEffect(()=>{ if(!diving) return; const iv=setInterval(()=>{ if(!api.current?.inPit?.()) setDiving(false); },400); return ()=>clearInterval(iv); },[diving]);
  const [partyOn,setPartyOn]=useState(false); useEffect(()=>()=>{ clearInterval(g3Audio.partyIv); g3Audio.partyUntil=0; },[]);
  const [tour,setTour]=useState(null); const [fade,setFade]=useState(false); const [music,setMusic]=useState(false); const [sfxOn,setSfxOn]=useState(g3Audio.sfxOn);
  useEffect(()=>{ pianoRef.current=piano; },[piano]);
  useEffect(()=>{ if(spot!=="piano") setPiano(false); },[spot]);
  useEffect(()=>{ if(!piano){ api.current?.leavePiano(); return; } const iv=setInterval(()=>{ const st=api.current?.state; if(st&&!(st.sitting&&st.sitting.piano)) setPiano(false); },300); return ()=>clearInterval(iv); },[piano]);
  const [who,setWho]=useState(null); const [flash,setFlash]=useState(false); const [toast,setToast]=useState(""); const [tip]=useState(()=>G3_TIPS[Math.floor(Math.random()*G3_TIPS.length)]);
  useEffect(()=>{ chatOpenRef.current=chatOpen; if(chatOpen) setUnread(0); },[chatOpen]);
  useEffect(()=>{ chatEnd.current?.scrollIntoView({block:"end"}); },[chat,chatOpen]);
  const onChat=useCallback(m=>{ setChat(c=>[...c.slice(-39),m]); if(!m.me&&!chatOpenRef.current) setUnread(u=>u+1); },[]);
  const sayT=useRef(0); const say=(t,ms=1800)=>{ setToast(t); clearTimeout(sayT.current); sayT.current=setTimeout(()=>setToast(""),ms); };
  useEffect(()=>{ let dead=false; const prev=document.body.style.overflow; document.body.style.overflow="hidden"; document.body.classList.add("mus-open");
    import("./galeri3d.js").then(async mod=>{ if(dead) return; const a=await mod.mountGallery(box.current,{base:"./",onNear:i=>setNear(i),onZone:z=>{ setZone(z); gotStamp(z); },onAct:k=>{ if(k==="party"&&zoneRef.current==="Ruang Rahasia"){ partyMusic(); say("🪩 PESTA DIMULAI!!"); } },onObby:e=>onObbyRef.current(e),onAdmGuest:v=>{ if(!v){ setAdmGuest(null); say("Pintunya nutup lagi. Ruangan itu cuma buat orang beriman 🙏",3200); } },onSecret:k=>{ if(k==="closed") say("Lemarinya nutup lagi. Kumpulin 9 ikan emas biar bisa masuk sendiri 🐟"); if(k==="open") say("Lemarinya geser… ada ruang rahasia! 🗝️"); if(k==="crown"){ say("Kamu dapet mahkota emas 👑 semua orang bisa lihat"); api.current?.emote("🎉"); outbox.current.push({em:"👑",emT:Date.now()}); } },onReady:()=>setReady(true),onCine:v=>setCine(v),onAward:i=>setAward(i),onMap:()=>setMapOpen(true),onSeat:v=>{ setCanSit(v); setSitting(!!api.current?.isSitting?.()); },onNearOther:o=>{ setNearOther(o); if(!o) setWho(null); },onSpot:s=>{ setSpot(s); if(s!=="fountain") setWishOpen(false); if(s==="shelf"&&!api.current?.secretOpen()){ const f=api.current?.fish(); if(f&&f.got<f.total) say(`Lemari ini kayaknya bisa digeser… kumpulin semua ikan emas dulu (${f.got}/${f.total}) 🐟`); } },onFish:(g,t,isNew)=>{ setFish({got:g,total:t}); if(isNew){ if(g===t){ say(`Semua ${t} ikan emas ketemu! Kamu hebat 🎉`); api.current?.emote("🎉"); } else say(`Ikan emas ketemu! ${g}/${t} 🐟`); } },onNote:(i,dist)=>{ if(g3Audio.ctx&&g3Audio.ctx.state!=="running") g3Audio.ctx.resume?.(); if(dist<16) g3Audio.piano(noteFreq(i),.75*Math.max(.15,1-dist/16),false,"grand",true); },awards:awardsData.awards,awardsTitle:awardsData.event,awardsClosing:awardsData.closing}); if(dead){ a.destroy(); return; } api.current=a; setCap(a.capacity); setFish(a.fish()); if(DEMO){ a.adminSecret(true); a.setStaff(true); } /* preview: ruang rahasia & ruang admin bisa langsung dicoba */ a.setPhotos(photos.map((ph,i)=>({src:thumbOf(ph.src),fallback:ph.src,index:i}))); a.setQuality(localStorage.getItem("casa-galeri-grafik")||(window.innerWidth<700?"sedang":"tinggi")); net.current=startCrowd(a,{setCrowd,nameRef,outbox,onChat,onTarget,hiddenRef,onAdmin:v=>{ setMeAdm(v); api.current?.adminSecret?.(v); api.current?.setStaff?.(v||DEMO); },onCmd:c=>{ const g=api.current; if(!g||!c) return; if(c.t==="go"&&c.adm){ setFade(true); setTimeout(()=>{ g.admGuest(true); setAdmGuest({u:c.u||null,t:Date.now()}); g.goTo(c.x,c.d); setFade(false); say("Kamu ditarik admin ke ruangan staff 🔐 kalau keluar, pintunya nutup lagi",4200); },240); return; } setFade(true); setTimeout(()=>{ const sec=(c.t==="spot"&&c.name==="Ruang Rahasia")||(c.t==="go"&&c.x<-22); if(sec) g.adminInvite(); if(c.t==="spot") g.goSpot(c.name); else if(c.t==="go") g.goTo(c.x,c.d); setFade(false); say(sec?"Admin ngajak kamu ke ruang rahasia 🗝️ (kalau keluar, pintunya nutup lagi)":"Admin mindahin kamu ke sini 👑"); },240); }}); })
      .catch(e=>{ console.warn(e); if(!dead) setErr(String(e?.message||e).slice(0,140)); });
    // pakai e.code biar tombol nggak "nyangkut" (misal w dilepas pas Shift masih ditekan)
    const KMAP={KeyW:"w",KeyA:"a",KeyS:"s",KeyD:"d",ArrowUp:"ArrowUp",ArrowDown:"ArrowDown",ArrowLeft:"ArrowLeft",ArrowRight:"ArrowRight",ShiftLeft:"Shift",ShiftRight:"Shift"};
    const typing=t=>t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.isContentEditable);
    const kd=e=>{ if(document.querySelector(".gal-view")||typing(e.target)) return; if(e.key==="Escape"){ if(pianoRef.current){ setPiano(false); return; } onClose(); return; } const a=api.current; const st=a?.state; if(!st) return;
      if(pianoRef.current){ if(e.code==="Space"){ e.preventDefault(); susRef.current=true; setSus(true); return; } const k=VP_IDX[e.key]; if(k!=null){ e.preventDefault(); if(!e.repeat) playKey(k); } return; }
      if(e.repeat&&!KMAP[e.code]) { e.preventDefault(); return; }
      if(e.key==="Enter"){ e.preventDefault(); if(st.near>=0) openPhotoRef.current(st.near); return; }
      if(e.code==="Space"){ e.preventDefault(); if(!e.repeat) api.current?.jumpHold?.(true); return; } if(e.code==="KeyT"){ e.preventDefault(); setChatOpen(true); return; }
      const k=KMAP[e.code]; if(k){ e.preventDefault(); st.keys[k]=true; setHint(false); } };
    const ku=e=>{ if(e.code==="Space") api.current?.jumpHold?.(false); const st=api.current?.state; const k=KMAP[e.code]; if(st&&k) st.keys[k]=false; };
    const clearKeys=()=>{ const st=api.current?.state; if(st){ st.keys={}; st.input={x:0,y:0}; } api.current?.jumpHold?.(false); };
    const visK=()=>{ if(document.visibilityState!=="visible") clearKeys(); };
    // tombol di layar yang abis diklik dilepas fokusnya, biar Spasi/Enter nggak ngeklik ulang tombol itu
    const unfocus=e=>{ const b=e.target?.closest?.(".g3 button"); if(b) setTimeout(()=>b.blur(),0); };
    window.addEventListener("keydown",kd); window.addEventListener("keyup",ku); window.addEventListener("blur",clearKeys); document.addEventListener("visibilitychange",visK); document.addEventListener("pointerup",unfocus,true);
    return ()=>{ dead=true; net.current?.stop(); window.removeEventListener("keydown",kd); window.removeEventListener("keyup",ku); window.removeEventListener("blur",clearKeys); document.removeEventListener("visibilitychange",visK); document.removeEventListener("pointerup",unfocus,true); api.current?.destroy(); api.current=null; document.body.style.overflow=prev; document.body.classList.remove("mus-open"); };
  },[]);
  const act=k=>{ const a=api.current; if(!a) return; const t=Date.now();
    if(k==="jump"){ a.jump(); }
    if(k==="dance"){ a.dance(); mission("dance"); outbox.current.push({act:"dance",actT:t}); }
    if(k==="sit"){ const s=a.toggleSit(); setSitting(s); outbox.current.push({sit:s?a.me().sit:0}); }
    setHint(false); };
  const emote=e=>{ if(e==="😴"){ const on=api.current?.sleep(); setSleeping(!!on); setEmoOpen(false); if(on) say("Zzz… gerakin analog buat bangun"); return; } mission("emote"); api.current?.emote(e); outbox.current.push({em:e,emT:Date.now()}); setEmoOpen(false); };
  const lastNoteEm=useRef(0); const keyEls=useRef({}); const susRef=useRef(false); const [sus,setSus]=useState(false); const [vpLbl,setVpLbl]=useState(true); const [pVol,setPVol]=useState(()=>+(localStorage.getItem("casa-piano-vol")||100)); const [pFont,setPFont]=useState(0); const [pTr,setPTr]=useState(0); const [pLit,setPLit]=useState(0); const [sheet,setSheet]=useState(-1); const [sheetOpen,setSheetOpen]=useState(false); const [pMore,setPMore]=useState(false);
  const [autoOpen,setAutoOpen]=useState(false); const [songs,setSongs]=useState(()=>{ try{ return JSON.parse(localStorage.getItem("casa-piano-lagu")||"[]"); }catch{ return []; } }); const [sName,setSName]=useState(""); const [sText,setSText]=useState(""); const [aSpeed,setASpeed]=useState(150); const [playing,setPlaying]=useState(null); const autoT=useRef(null);
  const saveSongs=l=>{ setSongs(l); try{ localStorage.setItem("casa-piano-lagu",JSON.stringify(l)); }catch{} };
  const stopAuto=()=>{ clearTimeout(autoT.current); autoT.current=null; setPlaying(null); };
  const playAuto=(k,txt)=>{ stopAuto(); const steps=parseSheet(txt!=null?txt:songs[k]?.text); if(!steps.length){ say("Lembarnya kosong atau formatnya nggak kebaca",2500); return; } setPlaying(k); let n=0;
    const tick=()=>{ if(n>=steps.length){ stopAuto(); return; } steps[n].forEach(i=>playKey(i)); n++; autoT.current=setTimeout(tick,speedRef.current); }; tick(); };
  const speedRef=useRef(150); useEffect(()=>{ speedRef.current=aSpeed; },[aSpeed]);
  useEffect(()=>{ if(!piano) stopAuto(); },[piano]); const pSet=useRef({vol:100,font:"grand",tr:0});
  useEffect(()=>{ pSet.current={vol:pVol,font:PIANO_FONTS[pFont][0],tr:pTr}; try{ localStorage.setItem("casa-piano-vol",String(pVol)); }catch{} },[pVol,pFont,pTr]); const keysBox=useRef(null);
  useEffect(()=>{ const ku=e=>{ if(e.code==="Space"&&pianoRef.current&&!susLock.current){ susRef.current=false; setSus(false); } }; window.addEventListener("keyup",ku); return ()=>window.removeEventListener("keyup",ku); },[]);
  const susLock=useRef(false); const jumpHold=useRef(null);
  useEffect(()=>()=>clearInterval(jumpHold.current),[]);
  function playKey(i){ mission("piano"); g3Audio.get(); const P=pSet.current; g3Audio.piano(noteFreq(i+P.tr),P.vol/100,susRef.current,P.font); const kb=keyEls.current[i]; if(kb){ kb.classList.add("lit"); clearTimeout(kb._t); kb._t=setTimeout(()=>kb.classList.remove("lit"),170); } const t=Date.now(); outbox.current.push({note:i+pSet.current.tr,noteT:t}); if(t-lastNoteEm.current>1200){ lastNoteEm.current=t; api.current?.note(); } }
  // tur otomatis: pindah dari foto ke foto, berhenti kalau kamu gerak sendiri
  useEffect(()=>{ if(!tour) return; const a=api.current; if(!a) return; let i=tour.i, stop=false;
    const go=()=>{ if(stop) return; setFade(true); setTimeout(()=>{ if(stop) return; a.jumpTo(i); setTour(t=>t&&{...t,i}); setFade(false); i=(i+1)%Math.min(n,cap); },260); };
    go(); const iv=setInterval(go,6000);
    const watch=setInterval(()=>{ const st=a.state; const k=st.keys; if(st.dragging||Math.abs(st.input.x)>.1||Math.abs(st.input.y)>.1||k.w||k.a||k.s||k.d||k.ArrowUp||k.ArrowDown||k.ArrowLeft||k.ArrowRight){ setTour(null); } },150);
    return ()=>{ stop=true; clearInterval(iv); clearInterval(watch); setFade(false); }; },[tour?.start]);
  const onObbyRef=useRef(()=>{});
  // papan juara Menara Obby (disimpan di Supabase, rekor terbaik per perangkat)
  const [obBoard,setObBoard]=useState(null); const [obBoardOpen,setObBoardOpen]=useState(false);
  const obDev=()=>{ try{ let d=localStorage.getItem("casa-obby-dev"); if(!d){ d="d"+Math.random().toString(36).slice(2,12); localStorage.setItem("casa-obby-dev",d); } return d; }catch{ return "anon"; } };
  const loadObBoard=async()=>{ let rows=[]; try{ if(supabase&&!DEMO){ const {data,error}=await supabase.from("obby_rekor").select("nama,ms,dev,tahap").order("ms",{ascending:true}).limit(300); if(error){ const r2=await supabase.from("obby_rekor").select("nama,ms,dev").order("ms",{ascending:true}).limit(50); rows=(r2.data||[]).map(r=>({...r,tahap:1})); } else rows=data||[]; } else rows=JSON.parse(localStorage.getItem("casa-obby-demo")||"[]"); }catch{}
    const by=[1,2,3,4,5].map(t=>rows.filter(r=>(r.tahap||1)===t)); by.forEach((L,i)=>api.current?.obbyBoard?.(L,i)); setObBoard(by[0]); return by; };
  const kirimObby=async(ms,tahap=1)=>{ const nama=galleryName(), dev=obDev(); try{ if(supabase&&!DEMO){ const {error}=await supabase.rpc("obby_kirim",{p_dev:dev,p_nama:nama,p_ms:ms,p_tahap:tahap}); if(error) throw error; }
      else { const L=JSON.parse(localStorage.getItem("casa-obby-demo")||"[]"); const i=L.findIndex(r=>r.dev===dev&&(r.tahap||1)===tahap); if(i<0) L.push({dev,nama,ms,tahap}); else if(ms<L[i].ms) L[i]={dev,nama,ms,tahap}; L.sort((a,b)=>a.ms-b.ms); localStorage.setItem("casa-obby-demo",JSON.stringify(L.slice(0,200))); } }
    catch(err){ say("Rekor belum kesimpen: "+(err?.message||"coba lagi"),4000); }
    const by=await loadObBoard(); const rows=by[tahap-1]||[]; const k=rows.findIndex(r=>r.dev===dev); return {rank:k>=0?k+1:null,best:k>=0?rows[k].ms:null}; };
  const openPhotoRef=useRef(()=>{});
  const [daily,setDaily]=useState(loadDaily); const [dailyOpen,setDailyOpen]=useState(false); const [dailyRoom,setDailyRoom]=useState(null);
  const dailyList=dailyMissions(daily.day); const dailyIdx=dayHash(daily.day+"foto")%Math.max(1,Math.min(n,cap));
  const dailyDone=dailyList.filter(([id,,,need])=>(daily.prog[id]||0)>=need).length;
  const mission=(id,inc=1)=>setDaily(d0=>{ const d=d0.day===dayKey()?d0:loadDaily(); const list=dailyMissions(d.day); const m=list.find(x=>x[0]===id); if(!m||d.done) return d;
    const prog={...d.prog,[id]:Math.min(m[3],(d.prog[id]||0)+inc)}; let nd={...d,prog};
    if(prog[id]>=m[3]&&(d.prog[id]||0)<m[3]) say(`${m[1]} Misi beres: ${m[2]}`);
    if(list.every(([i,,,need])=>(prog[i]||0)>=need)){ const streak=(d.streak||0)+1; nd={...nd,done:true,streak,last:d.day,best:Math.max(d.best||0,streak)};
      setTimeout(()=>{ say(`Misi harian beres! 🔥 Streak ${streak} hari`); api.current?.emote("🎉"); outbox.current.push({em:"🎉",emT:Date.now()}); api.current?.play("coin"); },900); }
    try{ localStorage.setItem(DAILY_KEY,JSON.stringify(nd)); }catch{} return nd; });
  const openPhoto=i=>{ mission("photo"); if(i===dailyIdx) mission("today"); onOpen(i); }; openPhotoRef.current=openPhoto;
  useEffect(()=>{ api.current?.setStreak(daily.done||daily.last===daily.day?daily.streak:daily.streak); },[daily.streak,ready]);
  const todayDone=(daily.prog.today||0)>=1;
  useEffect(()=>{ if(!ready||!n) return; if(todayDone){ api.current?.setDaily(-1); return; } setDailyRoom(api.current?.setDaily(dailyIdx)||null); },[ready,dailyIdx,n,todayDone]);
  const [pesan,setPesan]=useState([]); const [tulis,setTulis]=useState(false); const [baca,setBaca]=useState(false); const [pText,setPText]=useState(""); const [pCol,setPCol]=useState("kuning"); const [pBusy,setPBusy]=useState(false); const [pAnon,setPAnon]=useState(false);
  const loadPesan=useCallback(async()=>{ if(DEMO||!supabase){ let l=null; try{ l=JSON.parse(localStorage.getItem("casa-galeri-pesan")||"null"); }catch{} setPesan(l||DEMO_PESAN); return; }
    const {data,error}=await supabase.from("galeri_pesan").select("*").order("created_at",{ascending:false}).limit(80); if(!error&&data) setPesan(data); },[]);
  useEffect(()=>{ loadPesan(); if(DEMO||!supabase) return; const ch=supabase.channel("galeri-pesan").on("postgres_changes",{event:"*",schema:"public",table:"galeri_pesan"},()=>loadPesan()).subscribe(); const iv=setInterval(loadPesan,60000); return ()=>{ supabase.removeChannel(ch); clearInterval(iv); }; },[loadPesan]);
  useEffect(()=>{ if(ready) api.current?.setBoard(pesan); },[ready,pesan]);
  const kirimPesan=async e=>{ e?.preventDefault(); const body=cleanChat(pText); if(!body||pBusy) return; const author=pAnon?null:(String(myName||nameRef.current||"").slice(0,24)||null); setPBusy(true);
    if(DEMO||!supabase){ const l=[{id:"p"+Date.now(),body,author,color:pCol,created_at:new Date().toISOString()},...pesan].slice(0,80); setPesan(l); try{ localStorage.setItem("casa-galeri-pesan",JSON.stringify(l)); }catch{} }
    else { const {error}=await supabase.from("galeri_pesan").insert({body,author,color:pCol}); if(error){ setPBusy(false); say(/galeri_pesan|relation/.test(error.message)?"Papan pesan belum aktif. Admin jalankan update_semua.sql ya.":"Belum kekirim: "+error.message,4000); return; } loadPesan(); }
    setPBusy(false); setPText(""); setTulis(false); say("Pesanmu udah nempel di papan 📌",2600); api.current?.emote("✍️"); };
  const hapusPesan=async id=>{ if(!confirm("Hapus pesan ini?")) return; if(DEMO||!supabase){ const l=pesan.filter(m=>m.id!==id); setPesan(l); try{ localStorage.setItem("casa-galeri-pesan",JSON.stringify(l)); }catch{} return; }
    const {error}=await supabase.from("galeri_pesan").delete().eq("id",id); if(error) say("Gagal hapus: "+error.message,3500); else loadPesan(); };
  const [flashTxt,setFlashTxt]=useState(""); const [pov,setPov]=useState(()=>{ try{ return localStorage.getItem("casa-galeri-pov")==="1"; }catch{ return false; } });
  useEffect(()=>{ const iv=setInterval(()=>{ if(api.current?.setPov){ api.current.setPov(pov); clearInterval(iv); } },300); return ()=>clearInterval(iv); },[]);
  // hujan & petir di ruang admin (suara dibikin pakai WebAudio, pelan banget)
  useEffect(()=>{ if(zone!=="Ruang Admin") return; const c=g3Audio.get(); if(!c) return; let alive=true, rain=null, tm=null;
    try{ const len=c.sampleRate*2, buf=c.createBuffer(1,len,c.sampleRate), d=buf.getChannelData(0); let b=0; for(let i=0;i<len;i++){ b=b*.6+(Math.random()*2-1)*.4; d[i]=b; }
      const src=c.createBufferSource(); src.buffer=buf; src.loop=true; const lp=c.createBiquadFilter(); lp.type="lowpass"; lp.frequency.value=1400; const g=c.createGain(); g.gain.value=0; g.gain.linearRampToValueAtTime(.05,c.currentTime+2.5); src.connect(lp); lp.connect(g); g.connect(c.destination); src.start(); rain={src,g}; }catch{}
    const thunder=()=>{ if(!alive) return; api.current?.admThunder?.(); setTimeout(()=>{ try{ if(!alive||c.state!=="running") return; const t=c.currentTime, len=c.sampleRate*3, buf=c.createBuffer(1,len,c.sampleRate), d=buf.getChannelData(0); let b=0; for(let i=0;i<len;i++){ b=b*.92+(Math.random()*2-1)*.08; d[i]=b*Math.pow(1-i/len,2)*(i<c.sampleRate*.08?i/(c.sampleRate*.08):1); }
        const src=c.createBufferSource(); src.buffer=buf; const lp=c.createBiquadFilter(); lp.type="lowpass"; lp.frequency.value=260; const g=c.createGain(); g.gain.value=.9; src.connect(lp); lp.connect(g); g.connect(c.destination); src.start(t); }catch{} },700+Math.random()*900);
      tm=setTimeout(thunder,16000+Math.random()*18000); };
    tm=setTimeout(thunder,6000);
    return ()=>{ alive=false; clearTimeout(tm); if(rain){ try{ const t=c.currentTime; rain.g.gain.cancelScheduledValues(t); rain.g.gain.setValueAtTime(rain.g.gain.value,t); rain.g.gain.linearRampToValueAtTime(0,t+.8); rain.src.stop(t+.9); }catch{} } }; },[zone]);
  // kilasan déjà vu: sesekali ruangannya "inget" waktu masih rame
  useEffect(()=>{ if(zone!=="Ruang Admin") return; const L=["…kayak pernah ngalamin ini.","dulu jam segini masih rame.","suara ketawanya masih kerasa.","\"bentar, aku ambil minum dulu\" katanya.","8/8. semua siap."]; let k=Math.floor(Math.random()*L.length);
    const fire=()=>{ api.current?.admFlash?.(); setFlashTxt(L[k++%L.length]); setTimeout(()=>setFlashTxt(""),4200); };
    const t0=setTimeout(fire,9000); const iv=setInterval(fire,32000); return ()=>{ clearTimeout(t0); clearInterval(iv); setFlashTxt(""); }; },[zone]);
  const [admGuest,setAdmGuest]=useState(null); const [think,setThink]=useState(false); const [thinkI,setThinkI]=useState(0);
  useEffect(()=>{ if(!think) return; setThinkI(0); const iv=setInterval(()=>{ setThinkI(i=>i+1); if(!api.current?.isSitting?.()) setThink(false); },5200); const iv2=setInterval(()=>{ if(!api.current?.isSitting?.()) setThink(false); },400); return ()=>{ clearInterval(iv); clearInterval(iv2); }; },[think]);
  const [admPanel,setAdmPanel]=useState(null); const [ambKey,setAmbKey]=useState(0); const [ambOn,setAmbOn]=useState(false); const [ambRow,setAmbRow]=useState(null); const [nowId,setNowId]=useState(null);
  // suara ruangan diputar lewat WebAudio (lebih jarang diblokir browser), muncul & hilang pelan-pelan
  const ambBuf=useRef(null), ambNode=useRef(null), ambTok=useRef(0), ambEls=useRef(new Set());
  // diputar streaming lewat <audio> (langsung bunyi, nggak nunggu file kedownload semua), volumenya lewat WebAudio biar bisa fade
  const stopAmbient=(ms=700)=>{ ambTok.current++; const n=ambNode.current; ambNode.current=null; ambEls.current.forEach(el=>{ if(!n||el!==n.el){ try{ el.pause(); }catch{} ambEls.current.delete(el); } }); setAmbOn(false); setNowId(null); api.current?.setRecordPlaying(false); if(!n) return; const c=g3Audio.ctx; try{ const t=c.currentTime; n.g.gain.cancelScheduledValues(t); n.g.gain.setValueAtTime(n.g.gain.value,t); n.g.gain.linearRampToValueAtTime(0,t+ms/1000); }catch{} setTimeout(()=>{ try{ n.el.pause(); n.el.removeAttribute("src"); n.el.load(); n.src.disconnect(); }catch{} ambEls.current.delete(n.el); },ms+60); };
  const playAmbient=async(row,fade=2)=>{ const c=g3Audio.get(); if(!c||!row) return false; if(ambNode.current&&ambNode.current.id===row.id) return true; const tok=++ambTok.current; try{ if(c.state!=="running") await c.resume(); }catch{}
    if(c.state!=="running") return false;
    try{ let u=ambBuf.current?.id===row.id&&Date.now()-ambBuf.current.t<50*60e3?ambBuf.current.u:null; if(!u){ u=await rekUrl(row); if(!u) return false; ambBuf.current={id:row.id,u,t:Date.now()}; }
      if(tok!==ambTok.current) return false; if(ambNode.current) stopAmbient(200); ambTok.current=tok;
      const el=new Audio(); el.crossOrigin="anonymous"; el.loop=true; el.preload="auto"; el.src=u; const src=c.createMediaElementSource(el); const g=c.createGain(); const t=c.currentTime; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.8,t+fade); src.connect(g); g.connect(c.destination);
      ambEls.current.add(el); ambNode.current={el,src,g,id:row.id}; setAmbOn(true); setNowId(row.id); setAmbRow(row); api.current?.setRecordPlaying(true);
      try{ await el.play(); }catch(err){ if(ambNode.current?.el===el){ ambNode.current=null; setAmbOn(false); setNowId(null); api.current?.setRecordPlaying(false); } if(err?.name==="NotAllowedError") return false; throw new Error(el.error?admErr({message:"file nggak bisa dibuka",status:0}):(err?.message||"gagal")); }
      return true; }catch(err){ say("Suara ruangan gagal diputar: "+(err?.message||"coba lagi"),6000); return false; } };
  useEffect(()=>{ const inRoom=zone==="Ruang Admin"&&(meAdm||DEMO||admGuest); let dead=false;
    if(!inRoom){ stopAmbient(); return; }
    (async()=>{ let row=null; if(admGuest&&!meAdm&&!DEMO){ row=admGuest.u?{id:"tamu"+admGuest.t,url:admGuest.u,ambient:true}:null; } else if(DEMO||!supabase) row=(g3Audio.demoRek||ADM_DEMO_REK).find(r=>r.ambient); else { const {data}=await supabase.from("admin_rekaman").select("*").eq("ambient",true).limit(1); row=data?.[0]; }
      if(dead) return; if(ambNode.current) return; setAmbRow(row||null); if(row) playAmbient(row); })();
    return ()=>{ dead=true; }; },[zone,meAdm,ambKey,admGuest]);
  useEffect(()=>()=>stopAmbient(100),[]);
  const [scope,setScope]=useState(false); const [swinging,setSwinging]=useState(false); const [sleeping,setSleeping]=useState(false);
  useEffect(()=>{ if(!sleeping&&!swinging) return; const iv=setInterval(()=>{ const st=api.current?.state; if(sleeping&&!st?.sleeping) setSleeping(false); if(swinging&&!st?.swing) setSwinging(false); },400); return ()=>clearInterval(iv); },[sleeping,swinging]);
  useEffect(()=>{ const ev=["pointerdown","touchend","keydown","click"]; const un=()=>{ g3Audio.unlock(); };
    ev.forEach(e=>window.addEventListener(e,un,true)); const vis=()=>{ if(!document.hidden&&g3Audio.ctx&&g3Audio.ctx.state!=="running") g3Audio.ctx.resume?.(); }; document.addEventListener("visibilitychange",vis);
    return ()=>{ ev.forEach(e=>window.removeEventListener(e,un,true)); document.removeEventListener("visibilitychange",vis); }; },[]);
  const [obby,setObby]=useState(null); // {t0, n, of, msg, win}
  const [obbyNow,setObbyNow]=useState(0);
  useEffect(()=>{ if(!obby?.t0||obby.done) return; const iv=setInterval(()=>setObbyNow(Date.now()),100); return ()=>clearInterval(iv); },[obby?.t0,obby?.done]);
  const onObby=e=>{ const fmt=s=>s.toFixed(1)+" dtk"; g3Audio.sfx(e.t,e.n||e.v||0); if(e.t==="jump"||e.t==="land"||e.t==="boing"||e.t==="slide") return;
    if(e.t==="ob-enter"){ setObby(null); say("Lompat ke balok pertama buat mulai. Mau keluar? Masuk ke portal di pojok start",4200); loadObBoard(); return; }
    if(e.t==="ob-exit"||e.t==="ob-reset"){ setObby(null); return; }
    if(e.t==="ob-stage"){ setObby(null); say(e.n===1?"Balik ke awal Menara Obby":`Tahap ${e.n} · lompat ke balok pertama buat mulai`,2600); return; }
    if(e.t==="ob-locked"){ say(`🔒 Tahap ${e.n} kebuka setelah kamu nyelesaiin tahap ${e.need}`,2600); return; }
    if(e.t==="ob-start"){ setObby({t0:Date.now(),n:0,of:e.of||15,ob:true,falls:0,stage:e.stage||1}); g3Audio.sfx("start"); return; }
    if(e.t==="ob-cp"){ setObby(o=>o&&{...o,n:e.n,of:e.of}); say(`🚩 Checkpoint ${e.n}/${e.of}`,1200); g3Audio.sfx("step",e.n*3); return; }
    if(e.t==="ob-fall"){ g3Audio.sfx("fall"); return; }
    if(e.t==="hit"){ g3Audio.sfx("land",8); return; }
    if(e.t==="ob-star"){ setObby(o=>o&&{...o,stars:e.n}); g3Audio.sfx("step",10+e.n); say(`⭐ ${e.n}/${e.of}`,1000); return; }
    if(e.t==="ob-win"&&e.stage>1){ setObby(null); const sec=(e.ms/1000).toFixed(2); g3Audio.sfx("win"); kirimObby(e.ms,e.stage).then(r=>say(e.last?`🌌 Semua tahap selesai! ${sec} detik${r?.rank?` · peringkat ${r.rank}`:""}${e.baru?" · aura Aurora punyamu":""}`:`🏆 Tahap ${e.stage} selesai ${sec} detik${r?.rank?` · peringkat ${r.rank}`:""}${e.baru?` · aura ${e.aura} kebuka! Tahap ${e.stage+1} juga kebuka`:""}`,6500)); api.current?.emote("🎉"); outbox.current.push({em:"🎉",emT:Date.now()}); setAuraSt(api.current?.auraState?.()); return; }
    if(e.t==="ob-win"){ setObby(null); const sec=(e.ms/1000).toFixed(2); g3Audio.sfx("win"); setAuraSt(api.current?.auraState?.()); if(e.baru) setTimeout(()=>say("✨ Aura Emas kebuka! Tahap 2 juga kebuka, portalnya ada di belakang start",5000),6200); kirimObby(e.ms).then(r=>{ say(`🏆 Finish ${sec} detik · ⭐ ${e.stars||0}/${e.of||6}${r?.rank?` · peringkat ${r.rank}`:""}${r?.best&&r.best<e.ms?` · rekormu ${(r.best/1000).toFixed(2)}s`:""}`,6000); }); api.current?.emote("🎉"); outbox.current.push({em:"🎉",emT:Date.now()}); return; }
    if(e.t==="start") setObby({t0:Date.now(),n:0,of:9});
    else if(e.t==="step") setObby(o=>o&&{...o,n:e.n,of:e.of});
    else if(e.t==="fall"){ setObby(null); say(`Jatuh di balok ${e.n}/${e.of}. Ulang dari MULAI ya`); }
    else if(e.t==="quit") setObby(null);
    else if(e.t==="win"){ let best=null; try{ const b=+localStorage.getItem("casa-obby-best")||0; best=!b||e.s<b?e.s:b; localStorage.setItem("casa-obby-best",String(best)); }catch{}
      setObby(null); say(`🏆 Puncak! ${fmt(e.s)}${best?` · rekor ${fmt(best)}`:""} · aura emas kamu dapet ✨`,4500);
      api.current?.emote("🎉"); outbox.current.push({em:"🎉",emT:Date.now()}); } };
  onObbyRef.current=onObby;
  const doPlay=k=>{ api.current?.play(k); outbox.current.push({act:k,actT:Date.now()}); setHint(false); };
  const throwCoin=e=>{ e?.preventDefault(); const w=cleanChat(wish); doPlay("coin"); mission("coin"); if(w) api.current?.say("me","🪙 "+w); setWish(""); setWishOpen(false); say("Koinnya masuk! Semoga terkabul ✨"); };
  const startTour=()=>{ if(tour){ setTour(null); return; } const s=Math.max(0,api.current?.state.near??0); setTour({i:s,start:Date.now()}); setHint(false); };
  // musik latar kotak musik
  useEffect(()=>{ if(!music) return; const c=g3Audio.get(); if(!c) return; let k=0; const iv=setInterval(()=>{ if(Date.now()<(g3Audio.partyUntil||0)) return; const m=MUSIC[k%MUSIC.length]; g3Audio.bgm(noteFreq(m+12)*.5*2,.07,2.2,"sine"); if(k%4===0) g3Audio.bgm(noteFreq(MUSIC[(k/4|0)%4*4]-12),.05,3,"sine"); k++; },420); return ()=>clearInterval(iv); },[music]);
  const sendChat=e=>{ e.preventDefault(); const t=cleanChat(draft); if(!t) return; const ok=net.current?.sendChat(t); if(ok==="hidden"){ say("Lagi mode ngumpet, chat dimatiin dulu"); return; } if(ok===false){ say("Tunggu sebentar ya, 1 pesan tiap 2 detik"); return; } setDraft(""); };
  const snap=()=>{ const url=api.current?.snapshot(); if(!url) return; setFlash(true); setTimeout(()=>setFlash(false),350); const l=document.createElement("a"); l.href=url; l.download=`galeri-kenangan-${Date.now()}.jpg`; document.body.appendChild(l); l.click(); l.remove(); say("Foto tersimpan 📸"); };
  const toggleRun=()=>{ const v=!run; setRun(v); api.current?.setRun(v); };
  const jMove=e=>{ const b=joyRef.current?.getBoundingClientRect(); if(!b) return; const R=b.width/2; let dx=e.clientX-(b.left+R), dy=e.clientY-(b.top+R); const m=Math.hypot(dx,dy); if(m>R){ dx=dx/m*R; dy=dy/m*R; } if(api.current) api.current.state.input={x:dx/R,y:-dy/R}; if(knob.current) knob.current.style.transform=`translate(${dx}px,${dy}px)`; setHint(false); };
  const jDown=e=>{ e.stopPropagation(); try{e.currentTarget.setPointerCapture(e.pointerId);}catch{} jMove(e); };
  const jUp=e=>{ e.stopPropagation(); if(api.current) api.current.state.input={x:0,y:0}; if(knob.current) knob.current.style.transform=""; };
  const doJump=e=>{ e.preventDefault(); const k=parseInt(jv,10); if(!k||k<1||k>Math.min(n,cap)) return; api.current?.jumpTo(k-1); setJump(false); setJv(""); setHint(false); };
  useEffect(()=>{ if(!mapOpen) return; const f=()=>{ if(api.current) setMd(api.current.mapData()); }; f(); const iv=setInterval(f,400); return ()=>clearInterval(iv); },[mapOpen]);
  const inAwards=zone==="Ruang Penghargaan";
  // sentuhan layar: geser = muter pandangan, cubit = zoom
  const touches=useRef(new Map()), down=useRef(null);
  const pDown=e=>{ touches.current.set(e.pointerId,{x:e.clientX,y:e.clientY}); try{e.currentTarget.setPointerCapture(e.pointerId);}catch{} if(touches.current.size===1) down.current={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,moved:0,t:Date.now()}; else { down.current=null; const [p1,p2]=[...touches.current.values()]; touches.current.pinch=Math.hypot(p1.x-p2.x,p1.y-p2.y); } };
  const pMove=e=>{ if(!touches.current.has(e.pointerId)) return; touches.current.set(e.pointerId,{x:e.clientX,y:e.clientY}); const a=api.current; if(!a) return;
    if(touches.current.size>=2){ const [p1,p2]=[...touches.current.values()]; const dd=Math.hypot(p1.x-p2.x,p1.y-p2.y); if(touches.current.pinch){ a.zoomBy(touches.current.pinch/dd); } touches.current.pinch=dd; return; }
    const d=down.current; if(!d) return; const dx=e.clientX-d.lx, dy=e.clientY-d.ly; d.lx=e.clientX; d.ly=e.clientY; d.moved+=Math.abs(dx)+Math.abs(dy); if(d.moved>8){ a.look(dx,dy); setHint(false); } };
  // layar cuma buat geser pandangan & zoom, nggak ada klik di dalam galeri
  const pUp=e=>{ touches.current.delete(e.pointerId); if(touches.current.size<2) touches.current.pinch=0; down.current=null; };
  const wheel=e=>{ api.current?.zoomBy(e.deltaY>0?1.08:.93); };
  if(err) return <MuseumCss photos={photos} onOpen={onOpen} onClose={onClose} note={err}/>;
  return createPortal(<div className="mus g3" data-lenis-prevent>
    <div className="g3-canvas" ref={box} onContextMenu={e=>e.preventDefault()} onPointerDown={pDown} onPointerMove={pMove} onPointerUp={pUp} onPointerCancel={e=>{ touches.current.delete(e.pointerId); down.current=null; }} onWheel={wheel}/>
    {flash&&<div className="g3-flash"/>}
    {!ready&&<div className="g3-veil"><img src="./galeri/pg_front_0.png" alt=""/><b>Galeri Kenangan</b><div className="g3-bar"><i/></div><small>{tip}</small></div>}
    <div className="g3-hud">
      <div className="g3-hud-l">
        <small>{zone||"Galeri Kenangan"}</small>
        <b>{Math.min(n,cap)} foto{crowd>0?` · 🐧 ${crowd+1} orang`:""}</b>
        <div className="g3-chips"><button type="button" className="g3-me" onClick={()=>setAskName(true)}>{myName||nameRef.current} ✎</button>{meAdm&&<span className="g3-fish done" title="Kamu login sebagai admin">👑 admin</span>}<span className={"g3-fish"+(fish.got===fish.total?" done":"")} title="Ikan emas yang udah ketemu">🐟 {fish.got}/{fish.total}</span><button type="button" className={"g3-fish g3-dchip"+(daily.done?" done":"")} onClick={()=>setDailyOpen(o=>!o)}>📅 {dailyDone}/3{daily.streak>0?` · 🔥${daily.streak}`:""}</button></div>
      </div>
      <div className="g3-hud-r">
        <button type="button" className="g3-ic" onClick={()=>{ if(inAwards) api.current?.goHall(); else api.current?.goAwards(); setHint(false); }} aria-label={inAwards?"Balik ke aula":"Ke ruang penghargaan"}>{inAwards?"↩":"🏆"}</button>
        <button type="button" className="g3-ic" onClick={()=>setChatOpen(o=>!o)} aria-label="Chat">💬{unread>0&&<em>{unread>9?"9+":unread}</em>}</button>
        <button type="button" className="g3-ic" onClick={()=>setMapOpen(true)} aria-label="Peta">🗺️</button>
        <button type="button" className="g3-ic" onClick={()=>setBookOpen(true)} aria-label="Buku cap">📔</button>
        <button type="button" className={"g3-ic"+(setOpen?" on":"")} onClick={()=>setSetOpen(o=>!o)} aria-label="Pengaturan">⚙️</button>
        <button type="button" className="g3-ic x" onClick={onClose} aria-label="Keluar">✕</button>
      </div>
    </div>
    {/* log chat singkat ala game */}
    {!chatOpen&&chat.length>0&&<div className="g3-feed">{chat.slice(-3).map((m,i)=><p key={m.t+"-"+i}><b>{m.me?"kamu":m.name}</b> {m.text}</p>)}</div>}
    {chatOpen&&<div className="g3-chat">
      <div className="g3-chat-head"><b>Chat galeri</b><small>{crowd+1} orang · pesan nggak disimpan</small><button type="button" onClick={()=>setChatOpen(false)}>✕</button></div>
      <div className="g3-chat-list">{chat.length===0&&<p className="empty">Belum ada obrolan. Sapa yang lain yuk 👋</p>}{chat.map((m,i)=><p key={m.t+"-"+i} className={m.me?"me":""}><b>{m.me?"kamu":m.name}</b><span>{m.text}</span></p>)}<span ref={chatEnd}/></div>
      <form onSubmit={sendChat}><input value={draft} onChange={e=>setDraft(e.target.value)} maxLength={120} placeholder="tulis pesan…" autoFocus/><button type="submit" disabled={!draft.trim()}>Kirim</button></form>
    </div>}
    {askName&&<form className="g3-name" onSubmit={saveName}><b>Nama kamu siapa?</b><small>Biar yang lain tahu pinguin ini kamu</small><input value={nameDraft} onChange={e=>setNameDraft(e.target.value)} maxLength={16} placeholder="nama panggilan" autoFocus/><div><button type="submit" disabled={!nameDraft.trim()}>Masuk</button>{myName&&<button type="button" className="ghost" onClick={()=>setAskName(false)}>Batal</button>}</div></form>}
    {jump&&<form className="g3-jump" onSubmit={doJump}><label>Lompat ke foto nomor</label><div><input type="number" inputMode="numeric" min="1" max={Math.min(n,cap)} value={jv} onChange={e=>setJv(e.target.value)} placeholder={`1–${Math.min(n,cap)}`} autoFocus/><button type="submit">Pergi</button></div></form>}
    {ready&&zone&&<div className="mus-toast" key={"z"+zone}><small>Galeri Kenangan</small><b>{zone}</b><i>{inAwards?"Hall of Fame Casa":`${Math.min(n,cap)} dari ${cap} bingkai udah keisi`}</i></div>}
    {toast&&<div className="g3-toast">{toast}</div>}
    <div className="mus-joy" ref={joyRef} onPointerDown={jDown} onPointerMove={e=>{ if(e.buttons||e.pointerType!=="mouse") jMove(e); }} onPointerUp={jUp} onPointerCancel={jUp} aria-label="Analog buat jalan"><span ref={knob}/></div>
    {/* tombol aksi ala game */}
    <div className="g3-pad">
      <button type="button" className="big" onPointerDown={e=>{ e.preventDefault(); e.stopPropagation(); try{ e.currentTarget.setPointerCapture(e.pointerId); }catch{} api.current?.jumpHold?.(true); }} onPointerUp={e=>{ e.stopPropagation(); api.current?.jumpHold?.(false); }} onPointerCancel={()=>api.current?.jumpHold?.(false)} onLostPointerCapture={()=>api.current?.jumpHold?.(false)} onContextMenu={e=>e.preventDefault()} aria-label="Lompat (tahan buat lompat terus)"><span>⤒</span><small>Lompat</small></button>
      <button type="button" className={run?"on":""} onPointerDown={e=>{ e.preventDefault(); e.stopPropagation(); toggleRun(); }} onClick={e=>e.preventDefault()} aria-label="Lari"><span>🏃</span><small>Lari</small></button>
      <button type="button" onClick={()=>act("dance")} aria-label="Joget"><span>💃</span><small>Joget</small></button>
      {(canSit||sitting)&&<button type="button" className="hot" onClick={()=>act("sit")} aria-label={sitting?"Berdiri":"Duduk"}><span>{sitting?"🧍":"🪑"}</span><small>{sitting?"Berdiri":"Duduk"}</small></button>}
      <button type="button" onClick={()=>setEmoOpen(o=>!o)} aria-label="Emote"><span>😊</span><small>Emote</small></button>
      <button type="button" onClick={snap} aria-label="Foto layar"><span>📸</span><small>Foto</small></button>
      <button type="button" onClick={()=>setJump(j=>!j)} aria-label="Cari foto"><span>🔍</span><small>Cari</small></button>
      {(auraSt?.max||0)>0&&<button type="button" className={(auraSt?.pakai||0)>0?"on":""} onPointerDown={e=>{ e.preventDefault(); const a=api.current; const s2=a?.auraState?.(); if(!s2) return; const nx=(s2.pakai+1)%(s2.max+1); a.setAuraLv(nx); const s3=a.auraState(); setAuraSt(s3); say(nx?`✨ Aura ${s3.names[nx]}`:"Aura dilepas",1400); }} aria-label="Ganti aura"><span>✨</span><small>{(auraSt?.pakai||0)?auraSt.names[auraSt.pakai]:"Aura"}</small></button>}
      <button type="button" className={tour?"on":""} onClick={startTour} aria-label="Tur otomatis"><span>🚶</span><small>{tour?"Stop":"Tur"}</small></button>
      <button type="button" className={pov?"on":""} onClick={()=>{ const v=!pov; setPov(v); api.current?.setPov?.(v); try{ localStorage.setItem("casa-galeri-pov",v?"1":""); }catch{} say(v?"👁️ Sudut pandang orang pertama":"🎥 Sudut pandang orang ketiga",1600); }} aria-label="Ganti sudut pandang"><span>{pov?"👁️":"🎥"}</span><small>{pov?"POV 1":"POV 3"}</small></button>
    </div>
    {emoOpen&&<div className="g3-emo">{["👋","❤️","🎉","👏","😂","😭","🔥","🙌","😍","😴"].map(e=><button key={e} type="button" onClick={()=>emote(e)}>{e}</button>)}</div>}
    {who&&<div className="g3-who"><b>🐧 {who.name}</b><div>
      <button type="button" onClick={()=>interact("wave")}>👋<small>Dadah</small></button>
      <button type="button" onClick={()=>interact("hug")}>🤗<small>Peluk</small></button>
      <button type="button" onClick={()=>interact("tos")}>🙌<small>Tos</small></button>
      <button type="button" onClick={()=>interact("push")}>💨<small>Dorong</small></button>
      {(meAdm||DEMO)&&<button type="button" onClick={()=>{ const t=who; setWho(null); tarik(t); }}>🔐<small>Tarik</small></button>}</div><button type="button" className="x" onClick={()=>setWho(null)}>✕</button></div>}
    {award>=0&&awardsData.awards[award]&&<div className="g3-award"><small>🏆 {awardsData.awards[award].title}</small><b>{awardsData.awards[award].winner||"—"}</b>{awardsData.awards[award].note&&<i>{awardsData.awards[award].note}</i>}</div>}
    {mapOpen&&md&&(()=>{ const T=md.depth+md.AD, W=md.W, X=x=>x+W/2, Y=d=>T-d; const people=[{name:(myName||nameRef.current)+" (kamu)",x:md.me.x,d:md.me.d,me:true},...md.others];
      const where=p=>p.d>md.depth?"Ruang Penghargaan":(md.rooms.find(r=>p.d<r.d2)?.name||"Galeri");
      return <div className="g3-bigmap" onClick={()=>setMapOpen(false)}>
        <div className="g3-bigmap-card" onClick={e=>e.stopPropagation()}>
          <div className="g3-bigmap-head"><b>Peta Galeri</b><span>{people.length} orang di sini</span><button type="button" onClick={()=>setMapOpen(false)}>Tutup</button></div>
          <svg viewBox={`-1 -1 ${W+2} ${T+2}`} className="g3-bigmap-svg">
            <rect x={X(-md.AW/2)} y={0} width={md.AW} height={md.AD} rx=".6" fill="#3a3366" stroke="#d8b46a" strokeWidth=".25"/>
            <text x={W/2} y={md.AD/2} textAnchor="middle" fontSize="1.3" fill="#f3d38f">Ruang Penghargaan</text>
            {md.awards.map((a,i)=><circle key={"a"+i} cx={X(a.x)} cy={Y(a.d)} r=".35" fill="#f3d38f"/>)}
            <rect x={0} y={md.AD} width={W} height={md.depth} rx=".6" fill="#23264a" stroke="#ffffff33" strokeWidth=".2"/>
            {md.rooms.map((r,i)=><g key={"r"+i}><rect x={0} y={Y(r.d2)} width={W} height={r.d2-r.d1} fill={r.color} opacity=".38"/><text x={1} y={Y(r.d2)+1.6} fontSize="1.25" fill="#fff" opacity=".85" fontWeight="700">{r.name}</text></g>)}
            <rect x={X(-md.door)} y={md.AD-.3} width={md.door*2} height=".6" fill="#d8b46a"/>
            {md.walls.map((w,i)=><rect key={"w"+i} x={X(w.x1)} y={Y(w.d2)} width={Math.max(.3,w.x2-w.x1)} height={Math.max(.3,w.d2-w.d1)} fill={w.cross?"#f3ede3":"#c9cbef"}/>)}
            <rect x={X(md.lounge.x1)} y={Y(md.lounge.d2)} width={md.lounge.x2-md.lounge.x1} height={md.lounge.d2-md.lounge.d1} rx=".5" fill="#d8b46a55"/>
            {md.marks.map((m,i)=><text key={"m"+i} x={X(m.x)} y={Y(m.d)+.6} textAnchor="middle" fontSize="1.8">{m.i}</text>)}
            {md.photos.map((p,i)=><rect key={"f"+i} x={X(p.x)-.2} y={Y(p.d)-.2} width=".4" height=".4" fill="#fff6d6"/>)}
            <text x={W/2} y={T+.2} textAnchor="middle" fontSize="1.1" fill="#cfd2f5">pintu masuk</text>
            {people.map((p,i)=><g key={"u"+i}><circle cx={X(p.x)} cy={Y(p.d)} r={p.me?.75:.6} fill={p.me?"#ff8fb1":"#7fe0ff"} stroke="#fff" strokeWidth=".15"/><text x={X(p.x)} y={Y(p.d)-1} textAnchor="middle" fontSize="1.05" fill="#fff" fontWeight="700">{p.name}</text></g>)}
          </svg>
          <div className="g3-tele"><b>Teleport</b><div>{md.spots.map(t=><button key={t.name} type="button" onClick={()=>{ setFade(true); setTimeout(()=>{ api.current?.goSpot(t.name); setFade(false); setMapOpen(false); },220); }}>{t.icon} {t.name}</button>)}</div></div>
          {meAdm&&md.others.length>0&&<div className="g3-admin"><b>👑 Kontrol admin</b><small>Pindahin pengunjung (nyampe dalam beberapa detik)</small>
            <div className="g3-admin-row"><span>Semua orang</span><button type="button" onClick={()=>admin("*",{t:"go",x:md.me.x,d:md.me.d},"Semua orang dipanggil ke tempatmu")}>Panggil ke aku</button><select defaultValue="" onChange={e=>{ if(e.target.value){ admin("*",{t:"spot",name:e.target.value},`Semua orang dipindah ke ${e.target.value}`); e.target.value=""; } }}><option value="">Pindahin ke…</option>{md.spots.map(t=><option key={t.name} value={t.name}>{t.name}</option>)}</select></div>
            {md.others.map(o=><div className="g3-admin-row" key={o.id}><span>{o.name}</span><button type="button" onClick={()=>admin(o.id,{t:"go",x:md.me.x,d:md.me.d},`${o.name} dipanggil ke tempatmu`)}>Panggil ke aku</button><select defaultValue="" onChange={e=>{ if(e.target.value){ admin(o.id,{t:"spot",name:e.target.value},`${o.name} dipindah ke ${e.target.value}`); e.target.value=""; } }}><option value="">Pindahin ke…</option>{md.spots.map(t=><option key={t.name} value={t.name}>{t.name}</option>)}</select><button type="button" onClick={()=>tarik(o)}>🔐 Tarik</button></div>)}
            {admMsg&&<p className="g3-admin-msg">{admMsg}</p>}</div>}
          <ul className="g3-people">{people.map((p,i)=><li key={i} className={p.me?"me":""}><span/>{p.adm?"👑 ":""}{p.name}{p.me&&meAdm?" · admin":""}<em>{where(p)}</em></li>)}</ul>
        </div>
      </div>; })()}
    <div className="g3-acts">
      {near>=0&&<button type="button" className={"mus-look"+(near===dailyIdx?" gold":"")} onClick={()=>openPhoto(near)}>{near===dailyIdx?"✨ ":""}Lihat foto No. {String(near+1).padStart(3,"0")}</button>}
      {spot==="fountain"&&!wishOpen&&<button type="button" className="mus-look alt" onClick={()=>setWishOpen(true)}>🪙 Lempar koin</button>}
      {spot==="party"&&!partyOn&&<button type="button" className="mus-look alt" onClick={()=>{ g3Audio.get(); doPlay("party"); }}>🪩 Mulai pesta!</button>}
      {partyOn&&<button type="button" className="mus-look alt" onClick={stopParty}>⏹ Stop pesta</button>}
      {spot==="pond"&&<button type="button" className="mus-look alt" onClick={()=>{ doPlay("feed"); mission("feed"); say("Ikan koinya dateng 🐟"); }}>🍞 Kasih makan ikan</button>}
      {spot==="sakura"&&<button type="button" className="mus-look alt" onClick={()=>{ doPlay("sakura"); mission("sakura"); }}>🌸 Goyang pohon</button>}
      {flashTxt&&<div className="adm-flash"><p>{flashTxt}</p></div>}
      {think&&<div className="adm-think" aria-live="polite"><p key={thinkI}>{THINK[thinkI%THINK.length]}</p></div>}
      {sleeping&&<button type="button" className="mus-look alt" onClick={()=>{ api.current?.sleep(); setSleeping(false); }}>☀️ Bangun</button>}
      {spot==="board"&&!tulis&&<><button type="button" className="mus-look alt" onClick={()=>setTulis(true)}>✎ Tulis pesan</button><button type="button" className="mus-look alt" onClick={()=>setBaca(true)}>📖 Baca semua ({pesan.length})</button></>}
      {spot==="staff"&&<button type="button" className="mus-look alt locked" onClick={()=>say("🔒 Maaf, ruangan ini cuma buat orang beriman 🙏",2600)}>🔒 Staff only</button>}
      {ambOn&&zone!=="Ruang Admin"&&<button type="button" className="mus-look alt" onClick={()=>stopAmbient()}>🔇 Matikan lagu</button>}
      {zone==="Ruang Admin"&&(meAdm||DEMO)&&(ambRow?<button type="button" className="mus-look alt" onClick={()=>{ if(ambOn) stopAmbient(); else playAmbient(ambRow,1.5); }}>{ambOn?"🔇 Matikan lagu":"🔊 Putar suara ruangan"}</button>:<button type="button" className="mus-look alt" onClick={()=>setAdmPanel("rekaman")}>🔊 Pilih suara ruangan</button>)}
      {spot==="obby"&&<button type="button" className="mus-look alt" onClick={()=>{ g3Audio.get(); setFade(true); setTimeout(()=>{ api.current?.obbyEnter(); setFade(false); },300); }}>🌀 Masuk Menara Obby</button>}
      {spot==="kolam"&&<>{api.current?.inPit?.()?<button type="button" className="mus-look alt" onClick={()=>{ const v=api.current?.pitDive(!diving); setDiving(!!v); if(v) say("Ngumpet di bawah bola 🫧",1600); }}>{diving?"🙃 Muncul":"🫧 Nyelam"}</button>:<button type="button" className="mus-look alt" onClick={()=>{ g3Audio.get(); if(api.current?.pitJump()){ outbox.current.push({act:"jump",actT:Date.now()}); g3Audio.sfx&&g3Audio.sfx("boing"); } }}>🫧 Nyebur!</button>}<button type="button" className="mus-look" onClick={()=>{ g3Audio.get(); doPlay("ball"); g3Audio.sfx&&g3Audio.sfx("step",3); }}>🔴 Lempar bola</button></>}
      {spot==="sofa"&&!sleeping&&<button type="button" className="mus-look alt" onClick={()=>{ if(api.current?.lieSofa()){ setSleeping(true); say("Rebahan dulu… gerakin analog buat bangun",2600); } }}>🛋️ Rebahan</button>}
      {spot==="jendela"&&!think&&<button type="button" className="mus-look alt" onClick={()=>{ if(api.current?.reflect()){ setSitting(true); setThink(true); } }}>🌧️ Merenung</button>}
      {spot==="rekaman"&&<button type="button" className="mus-look alt" onClick={()=>setAdmPanel("rekaman")}>🎙️ Buka rekaman</button>}
      {spot==="surat"&&<button type="button" className="mus-look alt" onClick={()=>setAdmPanel("surat")}>✉️ Buka surat</button>}
      {spot==="tamu"&&<button type="button" className="mus-look alt" onClick={()=>setAdmPanel("tamu")}>📖 Buka buku tamu</button>}
      {spot==="telescope"&&<button type="button" className="mus-look alt" onClick={()=>{ setScope(true); mission("scope"); }}>🔭 Lihat rasi bintang</button>}
      {(spot==="swing"||swinging)&&<button type="button" className="mus-look alt" onClick={()=>{ const on=api.current?.swing(); setSwinging(!!on); if(on) mission("swing"); }}>{swinging?"Turun dari ayunan":"🎠 Main ayunan"}</button>}
      {spot==="flowers"&&<button type="button" className="mus-look alt" onClick={()=>{ api.current?.pick(); emote("💐"); mission("flower"); say("Dapet bunga! 💐"); }}>💐 Petik bunga</button>}
      {spot==="lantern"&&<button type="button" className="mus-look alt" onClick={()=>{ doPlay("lantern"); mission("lantern"); }}>🏮 Terbangin lampion</button>}
      {spot==="piano"&&!piano&&<button type="button" className="mus-look alt" onClick={()=>{ const r=api.current?.sitPiano(); if(r?.busy){ say(`Pianonya lagi dimainin ${r.busy} 🎹 tunggu gantian ya`,2800); return; } g3Audio.get(); setPiano(true); }}>🎹 Main piano</button>}
      {nearOther&&!who&&<button type="button" className="mus-look alt" onClick={()=>setWho(nearOther)}>👋 Sapa {nearOther.name}</button>}
    </div>
    {dailyOpen&&<div className="g3-daily"><div className="g3-set-head"><b>Misi Harian</b><button type="button" onClick={()=>setDailyOpen(false)}>✕</button></div>
      <div className="gd-streak"><span>🔥</span><div><b>{daily.streak} hari</b><small>{daily.done?"Hari ini udah beres. Balik besok biar apinya nyala terus":"Beresin 3 misi hari ini biar streak nambah"}{daily.best>1?` · rekor ${daily.best} hari`:""}</small></div></div>
      <ul>{dailyList.map(([id,em,label,need])=>{ const v=Math.min(need,daily.prog[id]||0); return <li key={id} className={v>=need?"ok":""}><span>{v>=need?"✓":em}</span><p>{label}{id==="today"&&dailyRoom?<small>Petunjuk: ada di {/Balkon/.test(dailyRoom)?"":"ruang "}{dailyRoom}, cari sorot cahaya emas</small>:null}</p>{need>1&&<em>{v}/{need}</em>}</li>; })}</ul>
      <small className="gd-foot">Misi baru tiap jam 00.00. Streak kamu kelihatan di samping nama buat pemain lain.</small></div>}
    {scope&&<StarScope onClose={()=>setScope(false)}/>}
    {admPanel==="tamu"&&(meAdm||DEMO)&&<TamuPanel onClose={()=>setAdmPanel(null)}/>}
    {admPanel==="surat"&&(meAdm||DEMO)&&<SuratPanel onClose={()=>setAdmPanel(null)} say={say} me={myName||nameRef.current}/>}
    {admPanel==="rekaman"&&(meAdm||DEMO)&&<RekamanPanel onClose={()=>setAdmPanel(null)} say={say} me={myName||nameRef.current} onAmbientChange={()=>{ stopAmbient(300); setAmbKey(k=>k+1); }} stopAmbient={stopAmbient} nowId={nowId} onPlay={row=>{ stopAmbient(250); setTimeout(()=>playAmbient(row,1.2),280); }}/>}
    {baca&&<PesanAll list={pesan} onClose={()=>setBaca(false)} canDel={meAdm} onDel={hapusPesan}/>}
    {tulis&&<form className="g3-wish g3-pesan" onSubmit={kirimPesan}><b>📌 Tulis di Papan Pesan</b><small>Ditulis sebagai {pAnon?"anonim":(myName||nameRef.current||"anonim")} · semua pengunjung bisa baca</small>
      <textarea value={pText} onChange={e=>setPText(e.target.value)} maxLength={120} rows={3} placeholder="tulis sesuatu buat anak Casa…" autoFocus/>
      <div className="gp-cols">{PESAN_COL.map(([k,c])=><button type="button" key={k} className={pCol===k?"on":""} style={{background:c}} onClick={()=>setPCol(k)} aria-label={"kertas "+k}/>)}<em>{pText.length}/120</em></div>
      <label className="gp-anon"><input type="checkbox" checked={pAnon} onChange={e=>setPAnon(e.target.checked)}/> Kirim sebagai anonim (nama nggak ditampilin)</label>
      <div><button type="submit" disabled={!pText.trim()||pBusy}>{pBusy?"Nempel…":"Tempel"}</button><button type="button" className="ghost" onClick={()=>setTulis(false)}>Batal</button></div></form>}
    {obby&&!obby.done&&<div className="g3-obby"><span>{obby.ob?`${obby.stage>1?`Tahap ${obby.stage} · `:""}🚩 ${obby.n}/${obby.of}${obby.stage>1?"":` · ⭐ ${obby.stars||0}`}`:`🧗 ${obby.n}/${obby.of}`}</span><b>{(((obbyNow||Date.now())-obby.t0)/1000).toFixed(1)}s</b></div>}
    {wishOpen&&<form className="g3-wish" onSubmit={throwCoin}><b>🪙 Lempar koin ke air mancur</b><small>Tulis harapanmu (opsional, nggak disimpan)</small><input value={wish} onChange={e=>setWish(e.target.value)} maxLength={80} placeholder="semoga…" autoFocus/><div><button type="submit">Lempar</button><button type="button" className="ghost" onClick={()=>setWishOpen(false)}>Batal</button></div></form>}
    {setOpen&&<div className="g3-set"><div className="g3-set-head"><b>Pengaturan</b><button type="button" onClick={()=>setSetOpen(false)}>✕</button></div>
      <label>Grafik</label><div className="g3-seg">{[["rendah","Rendah","HP lama / biar adem"],["sedang","Sedang","seimbang"],["tinggi","Tinggi","paling bagus, ada bayangan"]].map(([k,l,d])=><button key={k} type="button" className={(quality||(window.innerWidth<700?"sedang":"tinggi"))===k?"on":""} onClick={()=>pickQuality(k)}><b>{l}</b><small>{d}</small></button>)}</div>
      <label>Aura</label><div className="g3-seg g3-aura">{["Tanpa","Emas","Sakura","Es","Galaksi","Aurora"].map((n,i)=>{ const st2=api.current?.auraState?.()||auraSt; const ok=i<=(st2?.max||0); return <button key={n} type="button" className={(st2?.pakai||0)===i?"on":""} disabled={!ok} onClick={()=>{ api.current?.setAuraLv?.(i); setAuraSt(api.current?.auraState?.()); }}><b>{ok?n:"🔒"}</b></button>; })}</div>
      {(auraSt?.max||0)<5&&<p className="g3-set-note">Aura baru kebuka tiap selesai satu tahap di Menara Obby (portal di ruang rahasia).</p>}
      <label>Intro</label><div className="g3-seg"><button type="button" onClick={()=>api.current?.cinematic?.(9)}><b>🎬 Putar intro sinematik</b></button></div>
      <label>Musik latar</label><div className="g3-seg"><button type="button" className={music?"on":""} onClick={()=>{ g3Audio.get(); setMusic(true); }}><b>🎶 Nyala</b></button><button type="button" className={!music?"on":""} onClick={()=>setMusic(false)}><b>🔇 Mati</b></button></div>
      <small className="g3-set-note">Musik latar & musik pesta otomatis mengecil waktu ada yang main piano.</small>
      <label>Suara piano & efek</label><div className="g3-seg"><button type="button" className={sfxOn?"on":""} onClick={()=>{ g3Audio.get(); g3Audio.sfxOn=true; setSfxOn(true); try{ localStorage.setItem("casa-galeri-sfx","1"); }catch{} }}><b>🎹 Nyala</b></button><button type="button" className={!sfxOn?"on":""} onClick={()=>{ g3Audio.sfxOn=false; setSfxOn(false); try{ localStorage.setItem("casa-galeri-sfx","0"); }catch{} }}><b>🔇 Mati</b></button></div>
      {meAdm&&<><label>👑 Admin</label><div className="g3-seg"><button type="button" className={hidden?"on":""} onClick={()=>{ setHidden(h=>!h); say(hidden?"Kamu kelihatan lagi":"Mode ngumpet: nggak ada yang bisa lihat kamu 👻"); }}><b>👻 Mode ngumpet {hidden?"(nyala)":"(mati)"}</b><small>pinguin & namamu nggak kelihatan, chat dimatiin</small></button></div></>}
    </div>}
    {bookOpen&&<div className="g3-bigmap" onClick={()=>setBookOpen(false)}><div className="g3-book" onClick={e=>e.stopPropagation()}>
      <div className="g3-bigmap-head"><b>Buku Cap</b><span>{Object.keys(stamps).length} dari {STAMPS.length} ruangan</span><button type="button" onClick={()=>setBookOpen(false)}>Tutup</button></div>
      <div className="g3-stamps">{STAMPS.map(([nm,em],i)=>{ const got=stamps[nm]; return <div key={nm} className={"g3-stamp"+(got?" got":"")} style={{"--r":`${((i*37)%13)-6}deg`}}><span>{got?em:"?"}</span><b>{got||nm!=="Ruang Rahasia"?nm:"???"}</b><small>{got?new Date(got).toLocaleDateString("id-ID",{day:"numeric",month:"short"}):"belum"}</small></div>; })}</div>
    </div></div>}
    {tour&&<div className="g3-tour"><span>🚶 Tur otomatis · foto {tour.i+1} dari {Math.min(n,cap)}</span><button type="button" onClick={()=>setTour(null)}>Berhenti</button></div>}
    {fade&&<div className="g3-fade"/>}
    {obBoardOpen&&<div className="ob-board" onClick={()=>setObBoardOpen(false)}><div onClick={e=>e.stopPropagation()}><h3>🏆 Papan Juara Menara Obby</h3><p>Rekor tercepat tiap pemain</p>
      <ol>{(obBoard||[]).slice(0,20).map((r,i)=><li key={r.dev||i} className={r.dev===obDev()?"me":""}><span>{i+1}</span><b>{r.nama}</b><em>{(r.ms/1000).toFixed(2)}s</em></li>)}</ol>
      {!(obBoard||[]).length&&<p className="ob-empty">Belum ada yang sampai puncak. Jadi yang pertama?</p>}<button type="button" onClick={()=>setObBoardOpen(false)}>Tutup</button></div></div>}
      {cine&&<div className="g3-cine" onClick={()=>api.current?.skipCine?.()} role="button" aria-label="Lewati intro"><i/><i/><div className="g3-cine-t"><small>OUR LITTLE SPACE</small><b>Galeri Kenangan</b><em>Casa · sejak 14.02.2026</em></div><span>ketuk buat lewati</span></div>}
    {piano&&<div className="g3-piano pv2" style={{"--lit":PIANO_LIT[pLit]}}>
      {sheet>=0&&<div className="pv-sheet"><b>{PIANO_SHEETS[sheet][0]}</b><p>{PIANO_SHEETS[sheet][1]}</p><button type="button" onClick={()=>setSheet(-1)}>✕</button></div>}
      {autoOpen&&<div className="pv-autop"><div className="pa-h"><b>▶ Putar otomatis <small>khusus admin</small></b><button type="button" onClick={()=>setAutoOpen(false)}>✕</button></div>
        {playing!=null&&<button type="button" className="pa-stopall" onClick={stopAuto}>■ Stop lagu</button>}
        {songs.length>0&&<ul>{songs.map((sg,k)=><li key={k}><span>{sg.name}</span>{playing===k?<button type="button" className="pa-stop" onClick={stopAuto}>■ Stop</button>:<button type="button" onClick={()=>playAuto(k)}>▶ Putar</button>}<button type="button" className="pa-del" onClick={()=>{ if(confirm(`Hapus "${sg.name}"?`)){ if(playing===k) stopAuto(); saveSongs(songs.filter((_,q)=>q!==k)); } }}>🗑</button></li>)}</ul>}
        <label className="pa-sp">Tempo <input type="range" min="70" max="320" step="10" value={390-aSpeed} onChange={e=>setASpeed(390-+e.target.value)}/><em>{Math.round(60000/aSpeed/2)} bpm</em></label>
        <input className="pa-in" value={sName} onChange={e=>setSName(e.target.value)} maxLength={40} placeholder="nama lagu"/>
        <textarea className="pa-in" value={sText} onChange={e=>setSText(e.target.value)} rows={4} placeholder="tempel lembar Virtual Piano di sini, contoh: [5o]-p-d-o-"/>
        <div className="pa-btns"><button type="button" disabled={!sText.trim()} onClick={()=>{ saveSongs([...songs,{name:sName.trim()||`Lagu ${songs.length+1}`,text:sText}]); setSName(""); setSText(""); say("Lagunya tersimpan 🎵",2000); }}>Simpan</button>
          <button type="button" className="ghost" disabled={!sText.trim()} onClick={()=>playAuto(-1,sText)}>Coba putar</button></div>
        <small className="pa-note">Tersimpan di perangkat ini. Pemain lain di dekat piano ikut dengar.</small></div>}
      {sheetOpen&&<div className="pv-sheets">{PIANO_SHEETS.map(([nm],k)=><button type="button" key={k} onClick={()=>{ setSheet(k); setSheetOpen(false); }}>{nm}</button>)}</div>}
      <div className={"pv-bar"+(pMore?" more":"")}>
        <div className="pv-l"><span className="pv-v">Volume: {pVol}</span><button type="button" className="pv-pm g" onClick={()=>setPVol(v=>Math.min(150,v+10))}>+</button><button type="button" className="pv-pm r" onClick={()=>setPVol(v=>Math.max(0,v-10))}>−</button>
          <button type="button" className="pv-b" onClick={()=>setPFont(f=>(f+1)%PIANO_FONTS.length)}>{PIANO_FONTS[pFont][1]}</button>
          <button type="button" className={"pv-b"+(sus?" on":"")} onClick={()=>{ const v=!susRef.current; susRef.current=v; susLock.current=v; setSus(v); }}>SpaceSustain</button></div>
        <button type="button" className="pv-exit" onClick={()=>setPiano(false)}>Keluar</button>
        <button type="button" className="pv-b pv-more" onClick={()=>setPMore(m=>!m)}>{pMore?"Tutup ▴":"Lainnya ⋯"}</button>
        <div className="pv-r"><button type="button" className="pv-b" onClick={()=>setPLit(k=>(k+1)%PIANO_LIT.length)}>Warna <i style={{background:PIANO_LIT[pLit]}}/></button>
          <button type="button" className={"pv-b"+(sheetOpen||sheet>=0?" on":"")} onClick={()=>setSheetOpen(o=>!o)}>Lembar</button>
          <button type="button" className={"pv-b"+(vpLbl?" on":"")} onClick={()=>setVpLbl(v=>!v)}>Label</button>
          {(meAdm||DEMO)&&<button type="button" className={"pv-b pv-auto"+(autoOpen||playing!=null?" on":"")} onClick={()=>setAutoOpen(o=>!o)}>{playing!=null?"■ Auto":"▶ Auto"}</button>}
          <button type="button" className="pv-pm r" onClick={()=>setPTr(t=>Math.max(-12,t-1))}>−</button><button type="button" className="pv-pm g" onClick={()=>setPTr(t=>Math.min(12,t+1))}>+</button><span className="pv-v">Trans: {pTr}</span></div>
      </div>
      <div className="pv-kwrap"><button type="button" className="pv-oct l" onClick={()=>keysBox.current?.scrollBy({left:-keysBox.current.clientWidth*.5,behavior:"smooth"})} aria-label="Geser ke nada rendah">◀</button>
      <div className="g3-keys2 pv-keys" ref={el=>{ keysBox.current=el; if(el&&!el._sc){ el._sc=1; requestAnimationFrame(()=>{ el.scrollLeft=(el.scrollWidth-el.clientWidth)/2; }); } }}><div className="gk-in">
        {(()=>{ const out=[]; let w=0; for(let i=-24;i<=36;i++){ const nm=((i%12)+12)%12, blk=[1,3,6,8,10].includes(nm); const ch=VP_KEYS[i+24];
            if(!blk){ out.push(<button key={i} ref={el=>keyEls.current[i]=el} type="button" className={"wk"+(nm===0?" c":"")} style={{left:`calc(var(--kw) * ${w})`}} onPointerDown={e=>{ e.preventDefault(); playKey(i); }}>{vpLbl&&<small>{ch}</small>}</button>); w++; }
            else out.push(<button key={i} ref={el=>keyEls.current[i]=el} type="button" className="bk" style={{left:`calc(var(--kw) * ${w} - var(--bw) / 2)`}} onPointerDown={e=>{ e.preventDefault(); playKey(i); }}>{vpLbl&&<small>{ch}</small>}</button>); }
          return out; })()}</div></div>
      <button type="button" className="pv-oct r" onClick={()=>keysBox.current?.scrollBy({left:keysBox.current.clientWidth*.5,behavior:"smooth"})} aria-label="Geser ke nada tinggi">▶</button></div>
    </div>}
    {hint&&ready&&<div className="mus-hint">analog buat jalan · geser buat muter · cari 9 ikan emas yang disembunyiin 🐟</div>}
  </div>,document.body);
}

function MemoryLane({photos,onOpen,reacts={}}){
  const [seed,setSeed]=useState(0); const [mus,setMus]=useState(false);
  const order=useMemo(()=>{ if(!seed) return photos.map((p,i)=>i); const arr=photos.map((p,i)=>i); let r=seed; for(let i=arr.length-1;i>0;i--){ r=(r*9301+49297)%233280; const j=Math.floor(r/233280*(i+1)); [arr[i],arr[j]]=[arr[j],arr[i]]; } return arr; },[photos,seed]);
  const hang=photos.slice(0,5);
  return <>
    <div className="ml-head">
      <span className="ml-float f1" aria-hidden="true">🐧</span><span className="ml-float f2" aria-hidden="true">💗</span><span className="ml-float f3" aria-hidden="true">⭐</span><span className="ml-float f4" aria-hidden="true">📸</span><span className="ml-float f5" aria-hidden="true">🎀</span>
      <span className="eyebrow">OUR SHARED MOMENTS</span>
      <h1><SplitWords text="Memory Lane"/></h1>
      <p className="ml-sub">potongan kecil kita, disimpan biar nggak lupa ♡</p>
      {photos.length>0&&<button type="button" className="mus-enter" onClick={()=>{ g3Audio.unlock(); setMus(true); }}><span aria-hidden="true">🖼️</span> Masuk Galeri Kenangan</button>}
      {mus&&<Museum photos={photos} onOpen={onOpen} onClose={()=>setMus(false)}/>}
    </div>
    {hang.length>0&&<div className="ml-string" aria-label="Foto terbaru">
      <svg className="ml-wire" viewBox="0 0 1000 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 10 Q500 90 1000 10" fill="none"/></svg>
      <div className="ml-hang">{hang.map((ph,i)=>{const n=hang.length; const x=n===1?.5:i/(n-1); const y=Math.round(4*80*x*(1-x)*.82); return <motion.button type="button" key={ph.key} className="ml-pin" style={{"--y":`${y}px`,"--sw":`${(i%2?1:-1)*(2+i%3)}deg`,"--dl":`${i*.4}s`}} initial={{opacity:0,y:-40}} animate={{opacity:1,y:0}} transition={{type:"spring",stiffness:120,damping:12,delay:.15+i*.12}} whileHover={{scale:1.08,rotate:0}} onClick={()=>onOpen(photos.indexOf(ph))} aria-label={`Buka foto terbaru ${i+1}`}><span className="ml-clip" aria-hidden="true"/><span className="ml-mini"><img src={thumbOf(ph.src)} onError={e=>{e.currentTarget.src=ph.src;}} alt=""/></span>{i===0&&<span className="ml-new">baru!</span>}</motion.button>;})}</div>
    </div>}
    {photos.length?<div className="ml-board">
      <div className="ml-board-top"><span className="ml-tag">📌 dinding kenangan · {photos.length} foto</span><button type="button" className="ml-shuffle" onClick={()=>setSeed(Date.now()%233280||1)}><Shuffle size={15}/> Acak susunan</button></div>
      <div className="gallery polaroids">{order.map((idx,i)=>{const ph=photos[idx]; const h=Math.abs(tilt(ph.key)); const rot=((h%9)-4)*0.8; const deco=["tape","pin","tape2","none","tape","corner"][h%6]; const doodle=MEM_DOODLES[h%MEM_DOODLES.length]; const sticker=h%3===0?MEM_STICKERS[h%MEM_STICKERS.length]:null; return <motion.button layout type="button" key={ph.key} initial={{opacity:0,y:50,rotate:rot*3,scale:.92}} whileInView={{opacity:1,y:0,rotate:rot,scale:1}} viewport={{once:true,margin:"-30px"}} transition={{type:"spring",stiffness:90,damping:15,delay:(i%4)*.07}} whileHover={{rotate:0,y:-8,scale:1.04,zIndex:3,transition:{type:"spring",stiffness:300,damping:18}}} whileTap={{scale:.98}} className={`gal-item pola deco-${deco}`} style={{"--tape":["#f3a9c4cc","#aeb2f2cc","#ffd36bcc","#8fd6b3cc","#9fcbf2cc"][h%5]}} onClick={()=>onOpen(idx)} aria-label={`Buka foto ${i+1}`}><span className="pola-photo"><img src={thumbOf(ph.src)} alt="" loading={i<8?"eager":"lazy"} decoding="async" onError={e=>{const im=e.currentTarget; if(im.src!==ph.src) im.src=ph.src;}}/></span><span className="pola-foot" aria-hidden="true">{doodle}</span><span className="pola-deco" aria-hidden="true"/>{sticker&&<span className={`pola-sticker s${h%4}`} aria-hidden="true">{sticker}</span>}{(reacts[`photo:${ph.key}`]||[]).length>0&&<span className="pola-reacts"><StickerReacts list={reacts[`photo:${ph.key}`]} max={3} size={30}/></span>}</motion.button>;})}</div>
      <img className="ml-peek" src={LOGO} alt="" aria-hidden="true"/>
    </div>:<div className="ml-empty"><span aria-hidden="true">📷🐧</span><b>Belum ada foto</b><p>Nanti foto-foto kita bakal ditempel di sini ♡</p></div>}
  </>;
}
// ── Koleksi stiker pinguin ──
const STICKERS=[
  {id:"tidur",name:"Pinguin Tidur",acc:"💤",bg:"#e4f1fd",r:"c",pg:0},
  {id:"ngopi",name:"Pinguin Ngopi",acc:"☕",bg:"#fff4dc",r:"c",pg:0},
  {id:"musik",name:"Pinguin Dengerin Lagu",acc:"🎧",bg:"#e2f5ec",r:"c",pg:0},
  {id:"bunga",name:"Pinguin Bawa Bunga",acc:"🌸",bg:"#ffe6ef",r:"c",pg:0},
  {id:"laper",name:"Pinguin Laper",acc:"🍜",bg:"#ffeadb",r:"c",pg:0},
  {id:"foto",name:"Pinguin Fotografer",acc:"📸",bg:"#e4f1fd",r:"c",pg:0},
  {id:"mabar",name:"Pinguin Mabar",acc:"🎮",bg:"#ebeaff",r:"c",pg:1},
  {id:"surat",name:"Pinguin Tukang Pos",acc:"💌",bg:"#ffe6ef",r:"c",pg:1},
  {id:"karaoke",name:"Pinguin Karaoke",acc:"🎤",bg:"#ebeaff",r:"r",pg:1},
  {id:"begadang",name:"Pinguin Begadang",acc:"🌙",bg:"#d9dcf7",r:"r",pg:1},
  {id:"semangat",name:"Pinguin Semangat",acc:"🔥",bg:"#ffeadb",r:"r",pg:1},
  {id:"salju",name:"Pinguin Main Salju",acc:"❄️",bg:"#e4f1fd",r:"r",pg:1},
  {id:"ultah",name:"Pinguin Ultah",acc:"🎂",bg:"#fff4dc",r:"r",pg:2},
  {id:"bintang",name:"Pinguin Bintang",acc:"⭐",bg:"#fff4dc",r:"e",pg:2},
  {id:"raja",name:"Raja Pinguin",acc:"👑",bg:"#ffe9b8",r:"e",pg:2},
  {id:"casa",name:"Pinguin Casa Asli",acc:"",bg:"#ffe9b8",r:"l",pg:2}
];
const BOOK_PAGES=[["Pinguin Santai","☁️"],["Pinguin Main","🎮"],["Pinguin Bintang","⭐"],["Edisi Spesial","🎁"]];
const RARITY={c:["Biasa",62],r:["Langka",28],e:["Epik",8],l:["Legendaris",2],s:["Edisi Spesial",0]};
const VOICE_START=new Date("2026-02-17T19:51:16+08:00");
const ymdLocal=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
function specialsToday(birthdays=[],d=new Date()){
  const out=[]; const y=d.getFullYear(); const key=ymdLocal(d);
  if(d.getMonth()===0&&d.getDate()===1) out.push({id:`sp-ny-${y}`,name:`Pinguin Tahun Baru ${y}`,acc:"🎆",bg:"#ebeaff",r:"s",note:`1 Januari ${y}`});
  if(d.getMonth()===1&&d.getDate()===14) out.push({id:`sp-anniv-${y}`,name:`Pinguin Hari Jadi Casa ${y}`,acc:"💝",bg:"#ffe6ef",r:"s",note:`14 Februari ${y}`});
  birthdays.filter(b=>nextBday(b,d).days===0).forEach(b=>out.push({id:`sp-hbd-${b.id}-${y}`,name:`Pinguin Ultah ${b.name}`,acc:"🥳",bg:"#fff4dc",r:"s",note:`${b.day} ${BULAN[b.month-1]} ${y}`}));
  const hrs=(d-VOICE_START)/36e5; for(let n=2500;n<=hrs+30;n+=2500){ const md=new Date(VOICE_START.getTime()+n*36e5); if(ymdLocal(md)===key) out.push({id:`sp-jam-${n}`,name:`Pinguin ${n.toLocaleString("id-ID")} Jam`,acc:"🎙️",bg:"#e2f5ec",r:"s",note:`${md.getDate()} ${BULAN[md.getMonth()]} ${md.getFullYear()}`}); }
  return out;
}
const STK_KEY="casa-stickers"; const STK_DAY="casa-sticker-day"; const STK_SP="casa-sticker-specials"; const MIS_KEY="casa-missions";
const loadJSON=(k,f)=>{try{return JSON.parse(localStorage.getItem(k)||"null")??f;}catch{return f;}};
const saveJSON=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
const loadAlbum=()=>loadJSON(STK_KEY,{});
const stickerDef=id=>{ const base=STICKERS.find(x=>x.id===id); if(base) return base; const sp=loadJSON(STK_SP,{}); return sp[id]||null; };
const rollSticker=()=>{ let r=Math.random()*100, tier="c"; for(const [k,[,w]] of Object.entries(RARITY)){ if(!w) continue; if(r<w){tier=k;break;} r-=w; } const pool=STICKERS.filter(x=>x.r===tier); return pool[Math.floor(Math.random()*pool.length)]; };
const MISSIONS={hug:["Kirim 1 pelukan buat Casa","🤗"],read:["Baca 1 wish sampai habis","📖"],photo:["Buka 1 foto di Memory Lane","📸"],spin:["Pilih game malam ini di halaman depan","🎮"],mood:["Isi mood hari ini","😆"],reply:["Balas 1 wish","✍️"],pet:["Kasih makan atau elus pinguin","🐟"],star:["Nyalakan 1 bintang","✨"],react:["Tempel 1 stiker","🏷️"]};
const pickMissions=day=>{ const ids=Object.keys(MISSIONS); let h=0; for(const c of day) h=(h*31+c.charCodeAt(0))|0; const out=[]; let k=Math.abs(h); while(out.length<3){ const id=ids[k%ids.length]; if(!out.includes(id)) out.push(id); k=Math.floor(k/7)+13*out.length+5; } return out; };
function StickerArt({s,locked=false,size=96}){
  if(!s) return null;
  return <span className={`stk stk-${s.r}${locked?" locked":""}`} style={{"--bg":s.bg,width:size,height:size,fontSize:size/5.3}}>
    {s.id==="casa"?<img src={LOGO} alt=""/>:<><span className="stk-peng">🐧</span><span className="stk-acc">{s.acc}</span></>}
    {s.r==="s"&&!locked&&<span className="stk-ribbon">spesial</span>}
    {locked&&<span className="stk-q">?</span>}
  </span>;
}
function useStickers(page,birthdays){
  const [album,setAlbumRaw]=useState(loadAlbum); const [eggs,setEggsRaw]=useState(()=>loadJSON("casa-eggs",[]));
  const setEggs=fn=>setEggsRaw(q=>{ const n=typeof fn==="function"?fn(q):fn; saveJSON("casa-eggs",n.slice(-9)); return n.slice(-9); });
  const setAlbum=fn=>setAlbumRaw(a=>{ const n=typeof fn==="function"?fn(a):fn; saveJSON(STK_KEY,n); return n; });
  const grant=useCallback(st=>{ const isNew=!(loadAlbum()[st.id]); if(st.r==="s"){ const sp=loadJSON(STK_SP,{}); sp[st.id]=st; saveJSON(STK_SP,sp); } setAlbum(a=>({...a,[st.id]:(a[st.id]||0)+1})); setEggs(q=>[...q,{...st,isNew,k:Date.now()}]); },[]);
  const specRef=useRef(birthdays); specRef.current=birthdays;
  const tryDrop=useCallback(chance=>{ const today=new Date().toDateString(); let d={day:today,n:0}; const x=loadJSON(STK_DAY,null); if(x&&x.day===today) d=x; if(d.n>=1) return; d.n=1; saveJSON(STK_DAY,d); setTimeout(()=>{ const got=loadAlbum(); const sp=specialsToday(specRef.current).find(x=>!got[x.id]); grant(sp||rollSticker()); },1400); },[grant]);
  // misi harian
  const today=new Date().toDateString();
  const [mis,setMis]=useState(()=>{ const m=loadJSON(MIS_KEY,null); return m&&m.day===today?m:{day:today,list:pickMissions(today),done:[],bonus:false}; });
  useEffect(()=>{ saveJSON(MIS_KEY,mis); },[mis]);
  useEffect(()=>{ const on=e=>{ setMis(m=>{ const cur=m.day===new Date().toDateString()?m:{day:new Date().toDateString(),list:pickMissions(new Date().toDateString()),done:[],bonus:false}; if(!cur.list.includes(e.detail)||cur.done.includes(e.detail)) return cur; const done=[...cur.done,e.detail]; const all=done.length===cur.list.length; if(all&&!cur.bonus) setTimeout(()=>celebrate(.5),300); return {...cur,done,bonus:cur.bonus||all}; }); }; window.addEventListener("casa-mission",on); return()=>window.removeEventListener("casa-mission",on); },[grant]);
  const first=useRef(true);
  useEffect(()=>{ if(first.current){ first.current=false; tryDrop(1); } },[page]);
  const spend=id=>setAlbum(a=>{ const n={...a}; n[id]=Math.max(0,(n[id]||0)-1); if(!n[id]) delete n[id]; return n; });
  const add=st=>{ if(st.r==="s"){ const sp=loadJSON(STK_SP,{}); sp[st.id]=st; saveJSON(STK_SP,sp); } setAlbum(a=>({...a,[st.id]:(a[st.id]||0)+1})); };
  return {album,eggs,drop:eggs[0]||null,closeDrop:()=>setEggs(q=>q.slice(1)),missions:mis,spend,add,grant};
}
const EGG={c:["#fffdf6","#e9e3d6"],r:["#e9e7ff","#aeb2f2"],e:["#ffe6ef","#f3a9c4"],l:["#ffe9b8","#f2c14e"],s:["#e2f5ec","#8fd6b3"]};
function StickerDrop({drop,onClose,onAlbum}){
  const [taps,setTaps]=useState(0); const [open,setOpen]=useState(false);
  useEffect(()=>{ setTaps(0); setOpen(false); },[drop?.k]);
  if(!drop) return null;
  const crack=()=>{ if(open) return; playPop(); const n=taps+1; setTaps(n); if(n>=3){ setOpen(true); celebrate(drop.r==="l"?1.3:drop.r==="e"||drop.r==="s"?.9:.4); } };
  const [c1,c2]=EGG[drop.r]||EGG.c;
  return <div className="stk-drop" role="dialog" aria-modal="true" aria-label="Stiker baru" onClick={()=>onClose(open)}>
    <motion.div className={`stk-drop-card${open?"":" is-egg"}`} onClick={e=>e.stopPropagation()} initial={{y:120,opacity:0,rotate:-8}} animate={{y:0,opacity:1,rotate:0}} transition={{type:"spring",stiffness:160,damping:14}}>
      {open&&<button type="button" className="stk-drop-x" onClick={()=>onClose(open)} aria-label="Tutup"><X size={16}/></button>}
      <div className="stk-drop-art">{!open?<motion.button type="button" className={`egg crack-${taps}`} style={{"--e1":c1,"--e2":c2}} onClick={crack} aria-label="Ketuk telur" animate={{rotate:[0,-8,8,-5,5,0]}} transition={{duration:.6,repeat:Infinity,repeatDelay:1.2}} key={taps}><span className="egg-shell"/><span className="egg-crack"/>{drop.r==="l"&&<span className="egg-shine"/>}</motion.button>
      :<motion.div initial={{scale:0,rotate:-30}} animate={{scale:1,rotate:-6}} transition={{type:"spring",stiffness:220,damping:10}}><StickerArt s={drop} size={110}/></motion.div>}</div>
      <div className="stk-drop-text">{!open?null:<><small>{drop.isNew?"Stiker baru! ✨":"Dapet lagi!"}</small><b>{drop.name}</b><span className={`stk-rar r-${drop.r}`}>{RARITY[drop.r][0]}</span></>}</div>
      {open&&<button type="button" className="button primary" onClick={()=>{onClose(true);onAlbum();}}><Sticker size={15}/> Lihat album</button>}
    </motion.div>
  </div>;
}
function StickerPicker({album,onPick,onClose,title}){
  const owned=Object.keys(album).map(stickerDef).filter(Boolean);
  return <div className="stk-picker" onClick={e=>e.stopPropagation()}>
    <div className="stk-picker-head"><b>{title||"Pilih stiker"}</b><button type="button" onClick={onClose} aria-label="Tutup"><X size={15}/></button></div>
    {owned.length?<div className="stk-picker-grid" data-lenis-prevent>{owned.map(s=><button type="button" key={s.id} onClick={()=>onPick(s)} title={s.name}><StickerArt s={s} size={54}/></button>)}</div>:<p className="subtle">Kamu belum punya stiker. Main-main dulu di website, nanti telur pinguin muncul 🥚</p>}
  </div>;
}
function useStickerReacts(notify){
  const [rows,setRows]=useState(DEMO?[{target:"photo:sample-1-0",sticker_id:"tidur",total:3},{target:"photo:sample-1-0",sticker_id:"casa",total:1}]:[]);
  const load=useCallback(async()=>{ if(!supabase) return; const {data}=await supabase.from("sticker_reacts").select("*"); if(data) setRows(data); },[]);
  useEffect(()=>{ if(!supabase) return; load(); const offR=onRefresh(load); const ch=supabase.channel("casa-stk-reacts").on("postgres_changes",{event:"*",schema:"public",table:"sticker_reacts"},load).subscribe(); return()=>{offR(); supabase.removeChannel(ch);}; },[load]);
  const byTarget=useMemo(()=>{ const m={}; rows.forEach(r=>{(m[r.target]=m[r.target]||[]).push(r);}); Object.values(m).forEach(a=>a.sort((x,y)=>y.total-x.total)); return m; },[rows]);
  const react=async(target,s)=>{
    setRows(rs=>{ const i=rs.findIndex(r=>r.target===target&&r.sticker_id===s.id); if(i<0) return [...rs,{target,sticker_id:s.id,total:1}]; const n=[...rs]; n[i]={...n[i],total:Number(n[i].total)+1}; return n; });
    missionHit("react");
    if(!supabase) return true;
    const {error}=await supabase.rpc("add_sticker",{t:target,s:s.id}); if(error){ notify(/add_sticker/.test(error.message)?"Fitur stiker belum aktif. Admin perlu menjalankan add_fun2.sql.":"Stiker belum ketempel: "+error.message); load(); return false; } return true;
  };
  return {byTarget,react};
}
function StickerReacts({list=[],max=4,size=26}){
  if(!list.length) return null;
  return <span className="stk-reacts">{list.slice(0,max).map(r=>{const s=stickerDef(r.sticker_id)||{id:r.sticker_id,acc:"🐧",bg:"#eef0fa",r:"c"};return <span key={r.sticker_id} className="stk-react" title={s.name||""}><StickerArt s={s} size={size}/>{r.total>1&&<em>{r.total}</em>}</span>;})}</span>;
}
function StickerBook({album,missions}){
  const [peek,setPeek]=useState(null); const [spread,setSpread]=useState(0); const [dir,setDir]=useState(1);
  const specials=Object.keys(album).map(stickerDef).filter(s=>s&&s.r==="s");
  const pages=BOOK_PAGES.map(([t,ic],i)=>({t,ic,items:i<3?STICKERS.filter(s=>s.pg===i):specials,special:i===3}));
  const isMobile=typeof window!=="undefined"&&window.innerWidth<760;
  const per=isMobile?1:2; const maxSpread=Math.ceil(pages.length/per)-1;
  const show=pages.slice(spread*per,spread*per+per);
  const got=STICKERS.filter(s=>album[s.id]).length;
  const flip=d=>{ setDir(d); setSpread(x=>Math.max(0,Math.min(maxSpread,x+d))); };
  return <>
    <PageTitle eyebrow="STICKER BOOK" title="Buku Stiker Pinguin" subtitle="Tetasin telur pinguin dan kumpulin semuanya."/>
    <div className="stk-top">
      <div className="stk-progress glass"><div><b>{got}<small>/{STICKERS.length}</small></b><span>stiker terkumpul</span></div><span className="stk-bar"><i style={{width:`${got/STICKERS.length*100}%`}}/></span><small>{got===STICKERS.length?"Lengkap! Kamu kolektor sejati 👑":`+ ${specials.length} edisi spesial`}</small></div>
      <div className="mission glass"><div className="mission-head"><b>Misi hari ini</b><small>{missions.done.length}/{missions.list.length}{missions.bonus?" · semua beres, keren! 🎉":" · telur pinguin datang 1× sehari"}</small></div>
        <ul>{missions.list.map(id=>{const [t,ic]=MISSIONS[id]||["Misi","✨"];const ok=missions.done.includes(id);return <li key={id} className={ok?"ok":""}><span>{ok?"✅":ic}</span>{t}</li>;})}</ul></div>
    </div>
    <div className="book">
      <button type="button" className="book-nav prev" onClick={()=>flip(-1)} disabled={spread===0} aria-label="Halaman sebelumnya"><ArrowLeft size={18}/></button>
      <div className="book-spread" style={{"--per":per}}>
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.div key={spread} className="book-pages" custom={dir} initial={{rotateY:dir>0?70:-70,opacity:0}} animate={{rotateY:0,opacity:1}} exit={{rotateY:dir>0?-70:70,opacity:0}} transition={{duration:.45,ease:[.2,.8,.2,1]}}>
            {show.map((pg,pi)=><div className={`book-page${pg.special?" special":""}`} key={pg.t}>
              <span className="book-tape" aria-hidden="true"/>
              <h3><span>{pg.ic}</span> {pg.t}</h3>
              {pg.special&&!pg.items.length?<div className="book-empty"><span>🎁</span><p>Stiker spesial cuma muncul di hari-hari tertentu: hari jadi Casa, ulang tahun anak Casa, milestone jam voice, dan tahun baru. Jangan sampai kelewat!</p></div>:
              <div className="book-grid">{pg.items.map(s=>{const n=album[s.id]||0;return <button type="button" key={s.id} className={`book-slot${n?"":" empty"}`} onClick={()=>n&&setPeek(s)} aria-label={n?`${s.name}, punya ${n}`:"Belum ditemukan"}>
                <StickerArt s={s} locked={!n} size={isMobile?72:80}/><b>{n?s.name:"???"}</b>{s.note&&n?<small>{s.note}</small>:null}{n>1&&<em>×{n}</em>}</button>;})}</div>}
              <span className="book-num">{spread*per+pi+1}</span>
            </div>)}
          </motion.div>
        </AnimatePresence>
      </div>
      <button type="button" className="book-nav next" onClick={()=>flip(1)} disabled={spread>=maxSpread} aria-label="Halaman berikutnya"><ArrowRight size={18}/></button>
    </div>
    {peek&&<div className="reader-backdrop" onClick={()=>setPeek(null)}><motion.div className="stk-peek" onClick={e=>e.stopPropagation()} initial={{scale:.6,opacity:0}} animate={{scale:1,opacity:1}} transition={{type:"spring",stiffness:200,damping:15}}>
      <StickerArt s={peek} size={170}/><b>{peek.name}</b><span className={`stk-rar r-${peek.r}`}>{RARITY[peek.r][0]}</span><small>Kamu punya {album[peek.id]||0} stiker ini</small>
      <button type="button" className="button primary" onClick={()=>setPeek(null)}>Tutup</button>
    </motion.div></div>}
    <p className="stk-note">Buku stiker disimpan di HP atau laptop ini. Kalau ganti perangkat atau hapus data browser, koleksinya mulai dari awal.</p>
  </>;
}

// ── Pinguin peliharaan bareng ──
const PET_DECAY={food:3,joy:2.5,clean:2};
const petNow=(p,now=Date.now())=>{ if(!p) return null; const h=Math.max(0,(now-new Date(p.updated_at).getTime())/36e5); return {food:Math.max(0,p.food-h*PET_DECAY.food),joy:Math.max(0,p.joy-h*PET_DECAY.joy),clean:Math.max(0,(p.clean??70)-h*PET_DECAY.clean),xp:p.xp,last_action:p.last_action,last_at:p.last_at}; };
const PET_LV=[0,60,180,400,750,1200]; // XP minimal tiap level (lebih pelan)
const petLevel=xp=>{ let l=1; PET_LV.forEach((t,i)=>{ if((xp||0)>=t) l=i+1; }); return Math.min(6,l); };
const petProg=xp=>{ const l=petLevel(xp); if(l>=6) return 1; const a=PET_LV[l-1], b=PET_LV[l]; return Math.max(0,Math.min(1,((xp||0)-a)/(b-a))); };
const PET_ACTIONS=[
  {id:"feed",label:"Kasih ikan",ico:"🐟",fx:["🐟","🐟","🐠"],done:"nyam nyam, enak banget!"},
  {id:"pet",label:"Elus",ico:"🤲",fx:["💗","💕","💗"],done:"hehe, enak dielus ♡"},
  {id:"play",label:"Main bola",ico:"⚽",fx:["⚽"],done:"lagi lagi! seru!"},
  {id:"bath",label:"Mandiin",ico:"🛁",fx:["🫧","🫧","🫧","🫧","🫧"],done:"wangi! makasih udah dimandiin"},
  {id:"dance",label:"Joget",ico:"💃",fx:["🎵","🎶","✨"],done:"liat aku joget!",lv:3},
  {id:"sleep",label:"Tidurin",ico:"🌙",fx:["💤","💤"],done:"zzz… met bobo",night:true}
];
const PET_LAST={feed:"ngasih ikan",pet:"ngelus",play:"ngajak main bola",bath:"mandiin",dance:"ngajak joget",sleep:"nidurin",snow:"ngelempar bola salju",guess:"main tebak-tebakan",seek:"nemu dia ngumpet"};
const POKE_LINES=["hihi geli 🤭","eh kaget!","apa sih colek-colek 😳","peluk dong 🥺","aku lagi mikirin kalian","kamu udah minum air belum?","yuk voice 🎙️","hari ini seru nggak?"];
const PetPenguin=React.memo(function PetPenguin({state="idle",mood="biasa",wear}){
  const W=wear||{}; const sp=W.special; const spBack=sp&&BACK_ITEMS.has(sp), spHead=sp==="sp_halo", spFront=sp&&!spBack&&!spHead; const noScarf=!!W.body;
  const ref=useRef(null); const eyesRef=useRef(null);
  // mata ngikutin kursor: langsung ubah DOM (tanpa render ulang), maks 1x per frame, cuma kalau kelihatan
  useEffect(()=>{ let raf=0, lx=0, ly=0, vis=true; const io=new IntersectionObserver(([en])=>{vis=en.isIntersecting;}); if(ref.current) io.observe(ref.current);
    const mv=e=>{ lx=e.clientX; ly=e.clientY; if(raf||!vis) return; raf=requestAnimationFrame(()=>{ raf=0; const el=ref.current, g=eyesRef.current; if(!el||!g) return; const r=el.getBoundingClientRect(); const dx=lx-(r.left+r.width/2), dy=ly-(r.top+r.height*.35); const d=Math.max(1,Math.hypot(dx,dy)); g.style.transform=`translate(${(dx/d*Math.min(3.2,d/40)).toFixed(1)}px,${(dy/d*Math.min(2.6,d/40)).toFixed(1)}px)`; }); };
    window.addEventListener("pointermove",mv,{passive:true}); return()=>{ window.removeEventListener("pointermove",mv); cancelAnimationFrame(raf); io.disconnect(); }; },[]);
  if(state==="sulk") return <svg ref={ref} className="peng st-sulk" viewBox="0 0 200 220" aria-hidden="true">
    <ellipse className="peng-shadow" cx="100" cy="206" rx="52" ry="8"/>
    <g className="peng-feet"><ellipse className="foot l" cx="80" cy="198" rx="16" ry="7"/><ellipse className="foot r" cx="120" cy="198" rx="16" ry="7"/></g>
    <g className="peng-body"><path className="wing l" d="M52 112 C30 130 30 165 46 178 C56 168 60 140 60 118 Z"/><path className="wing r" d="M148 112 C170 130 170 165 154 178 C144 168 140 140 140 118 Z"/>
      <ellipse className="torso" cx="100" cy="140" rx="54" ry="62"/><circle className="head" cx="100" cy="84" r="46"/>
      <path className="scarf" d="M60 122 Q100 138 140 122 L140 133 Q100 149 60 133 Z"/><path className="scarf" d="M72 128 L60 128 L64 160 L76 154 Z"/></g>
  </svg>;
  const closed=state==="sleep"; const happy=!closed&&(state==="pet"||state==="dance"||mood==="senang"); const sad=!closed&&(mood==="sedih"||mood==="laper");
  return <svg ref={ref} className={`peng st-${state} md-${mood}`} viewBox="0 0 200 220" aria-hidden="true">
    <ellipse className="peng-shadow" cx="100" cy="206" rx="52" ry="8"/>
    <g className="peng-feet"><ellipse className="foot l" cx="80" cy="198" rx="16" ry="7"/><ellipse className="foot r" cx="120" cy="198" rx="16" ry="7"/></g>
    <g className="peng-body">
      {spBack&&<WearSvg id={sp}/>}
      {!W.body&&<><path className="wing l" d="M52 112 C30 130 30 165 46 178 C56 168 60 140 60 118 Z"/>
      <path className="wing r" d="M148 112 C170 130 170 165 154 178 C144 168 140 140 140 118 Z"/></>}
      <ellipse className="torso" cx="100" cy="140" rx="54" ry="62"/>
      <ellipse className="belly" cx="100" cy="150" rx="38" ry="46"/>
      {mood==="kotor"&&<g className="dirt"><circle cx="82" cy="158" r="6"/><circle cx="116" cy="172" r="4.5"/><circle cx="108" cy="140" r="3.5"/></g>}
      {W.body&&<g className="wear-body-sway"><WearSvg id={W.body}/></g>}
      <g className="peng-head">
        <circle className="head" cx="100" cy="84" r="46"/>
        <ellipse className="face" cx="86" cy="90" rx="19" ry="21"/><ellipse className="face" cx="114" cy="90" rx="19" ry="21"/><ellipse className="face" cx="100" cy="100" rx="24" ry="14"/>
        {closed?<g className="eyes-closed"><path d="M80 88 Q87 93 94 88"/><path d="M106 88 Q113 93 120 88"/></g>
        :happy?<g className="eyes-happy"><path d="M80 90 Q87 82 94 90"/><path d="M106 90 Q113 82 120 90"/></g>
        :<g className="eyes" ref={eyesRef}><circle className="pupil" cx="87" cy="87" r="6"/><circle className="pupil" cx="113" cy="87" r="6"/><circle className="shine" cx="89" cy="85" r="2"/><circle className="shine" cx="115" cy="85" r="2"/><rect className="lid" x="78" y="78" width="20" height="18" rx="9"/><rect className="lid" x="104" y="78" width="20" height="18" rx="9"/></g>}
        {sad&&<path className="brow" d="M78 76 L94 80 M122 76 L106 80"/>}
        <ellipse className="cheek" cx="74" cy="101" rx="7" ry="4.5"/><ellipse className="cheek" cx="126" cy="101" rx="7" ry="4.5"/>
        <g className="beak"><path className="beak-top" d="M91 98 Q100 92 109 98 Q100 104 91 98 Z"/><path className="beak-low" d="M93 100 Q100 110 107 100 Z"/></g>
        {mood==="sedih"&&!closed&&<path className="tear" d="M80 96 Q78 102 80 105 Q83 102 80 96 Z"/>}
        {W.glasses&&!closed&&<WearSvg id={W.glasses}/>}
        {W.hat&&<WearSvg id={W.hat}/>}
        {spHead&&<WearSvg id={sp}/>}
      </g>
      {!noScarf&&<><path className="scarf" d="M60 122 Q100 138 140 122 L140 133 Q100 149 60 133 Z"/>
      <path className="scarf" d="M120 132 L134 132 L132 160 L120 156 Z"/></>}
      {W.bow&&<WearSvg id={W.bow}/>}
      {spFront&&<WearSvg id={sp}/>}
    </g>
    {closed&&<text className="zzz" x="150" y="50">z</text>}
  </svg>;
},(a,b)=>a.state===b.state&&a.mood===b.mood&&JSON.stringify(a.wear||{})===JSON.stringify(b.wear||{}));
function PetGame({onClose,onDone,mode="fish"}){
  const STAR=mode==="star"; const IC=STAR?{a:"⭐",b:"🌟",bad:"🌧️"}:{a:"🐟",b:"🐠",bad:"🥾"};
  const cv=useRef(null); const [phase,setPhase]=useState("ready"); const [score,setScore]=useState(0); const [left,setLeft]=useState(20);
  const cdKey=STAR?"casa-star-game":"casa-pet-game"; const cd=(()=>{try{return Math.max(0,(STAR?600000:180000)-(Date.now()-Number(localStorage.getItem(cdKey)||0)));}catch{return 0;}})();
  useEffect(()=>{ if(phase!=="play") return; const c=cv.current, g=c.getContext("2d"); const dpr=Math.min(2,window.devicePixelRatio||1);
    const W=c.clientWidth, H=c.clientHeight; c.width=W*dpr; c.height=H*dpr; g.setTransform(dpr,0,0,dpr,0,0);
    let px=W/2, tx=W/2, items=[], t0=performance.now(), last=t0, spawn=0, sc=0, hit=0, raf=0, keys={};
    const mv=e=>{ const r=c.getBoundingClientRect(); tx=Math.max(24,Math.min(W-24,(e.touches?e.touches[0].clientX:e.clientX)-r.left)); };
    const kd=e=>{ if(e.key==="ArrowLeft"||e.key==="ArrowRight"){ keys[e.key]=true; e.preventDefault(); } }, ku=e=>{ keys[e.key]=false; };
    c.addEventListener("pointermove",mv); c.addEventListener("pointerdown",mv); c.addEventListener("touchmove",mv,{passive:true}); window.addEventListener("keydown",kd); window.addEventListener("keyup",ku);
    const loop=t=>{ const dt=Math.min(.05,(t-last)/1000); last=t; const el=(t-t0)/1000; const rem=Math.max(0,20-el); setLeft(Math.ceil(rem));
      if(keys.ArrowLeft) tx=Math.max(24,tx-380*dt); if(keys.ArrowRight) tx=Math.min(W-24,tx+380*dt);
      px+=(tx-px)*Math.min(1,dt*14);
      spawn-=dt; if(spawn<=0){ spawn=Math.max(.32,.75-el*.02); const r=Math.random(); items.push({x:20+Math.random()*(W-40),y:-20,v:120+el*9+Math.random()*60,k:r<.12?"gold":r<.3?"boot":"fish",w:Math.random()*6}); }
      g.clearRect(0,0,W,H); const grd=g.createLinearGradient(0,0,0,H); grd.addColorStop(0,STAR?"#2a2e6e":"#dff1ff"); grd.addColorStop(1,STAR?"#4b4fa0":"#bfe3fb"); g.fillStyle=grd; g.fillRect(0,0,W,H);
      g.fillStyle="#ffffffaa"; g.fillRect(0,H-26,W,26);
      g.textAlign="center"; g.textBaseline="middle";
      items.forEach(it=>{ it.y+=it.v*dt; it.w+=dt*3; g.font="28px serif"; g.save(); g.translate(it.x,it.y); g.rotate(Math.sin(it.w)*.25); g.fillText(it.k==="boot"?IC.bad:it.k==="gold"?IC.b:IC.a,0,0); g.restore();
        if(it.y>H-62&&it.y<H-20&&Math.abs(it.x-px)<34&&!it.got){ it.got=true; if(it.k==="boot"){ sc=Math.max(0,sc-2); hit=.4; } else { sc+=it.k==="gold"?3:1; } setScore(sc); } });
      items=items.filter(it=>!it.got&&it.y<H+30);
      g.font="44px serif"; g.save(); g.translate(px,H-44); if(hit>0){ hit-=dt; g.rotate(Math.sin(t/30)*.2); } g.fillText(hit>0?"😵":"🐧",0,0); g.restore();
      if(rem<=0){ setPhase("end"); try{localStorage.setItem(cdKey,String(Date.now()));}catch{} return; }
      raf=requestAnimationFrame(loop); };
    raf=requestAnimationFrame(loop);
    return()=>{ cancelAnimationFrame(raf); c.removeEventListener("pointermove",mv); c.removeEventListener("pointerdown",mv); c.removeEventListener("touchmove",mv); window.removeEventListener("keydown",kd); window.removeEventListener("keyup",ku); };
  },[phase]);
  return <div className="pet-game-wrap" role="dialog" aria-modal="true" aria-label="Mini game tangkap ikan" onClick={e=>{e.stopPropagation();onClose();}}>
    <div className="pet-game glass" onClick={e=>e.stopPropagation()} data-lenis-prevent>
      <button type="button" className="stk-drop-x" onClick={onClose} aria-label="Tutup"><X size={16}/></button>
      <div className="pg-head"><b>{STAR?"⭐ Tangkap bintang":"🎣 Tangkap ikan"}</b><span>{IC.a} {score}</span><span>⏱ {phase==="play"?left:20}s</span></div>
      {phase==="play"?<canvas ref={cv} className="pg-canvas"/>:
      <div className="pg-screen">{phase==="ready"?<>
        <p className="pg-big">🐧</p><p>Geser jari / mouse (atau tombol ← →) buat gerakin pinguin.<br/>{IC.a} = 1 · {IC.b} = 3 · {IC.bad} = −2{STAR?<><br/>Tiap 4 poin = 1 bintang lemari (maks 6)</>:null}</p>
        {cd>0?<p className="pg-cd">{STAR?"Bintangnya lagi ngumpul lagi":"Pinguinnya masih kenyang"}, main lagi {Math.ceil(cd/60000)} menit lagi ya ♡</p>:<button type="button" className="button primary" onClick={()=>{setScore(0);setPhase("play");}}>Mulai</button>}
      </>:<>
        <p className="pg-big">{score>=12?"🥳":score>=5?"😋":"🙂"}</p>{STAR?<p><b>{score} poin</b> = <b>{Math.min(6,Math.floor(score/4))} ⭐</b> buat lemari</p>:<p><b>{score} ikan</b> ketangkep!{score>=12?" XP dobel buat pinguin ✨":""}</p>}
        <button type="button" className="button primary" onClick={()=>onDone(score)}>{STAR?"Simpan bintang ⭐":"Kasih ke pinguin 🐟"}</button>
      </>}</div>}
    </div>
  </div>;
}
// ── Lemari baju pinguin ──
const WARD_SLOTS=[["hat","Topi","🎩"],["glasses","Kacamata","👓"],["bow","Pita","🎀"],["body","Baju","👕"],["special","Spesial","⭐"]];
const WARD_TIER={c:["Common","#9aa0b8"],r:["Rare","#4b8fe8"],e:["Epic","#9b5de5"],l:["Legendary","#f0a92c"]};
const BOX_COST={c:80,r:200,e:450,l:900};
const BOX_IMG={c:"common",r:"rare",e:"epic",l:"legend"};
const FREE_LV={bow_pink:2,hat_baret:3,gls_hati:4,hat_pilot:5,hat_mahkota:6};
const WARD=[["hat_baret","Topi Baret","c"],["hat_jerami","Topi Jerami","c"],["hat_beanie","Beanie Biru","c"],["hat_kucing","Telinga Kucing","r"],["hat_pilot","Topi Pilot","e"],["hat_wisuda","Topi Wisuda","r"],["hat_pelaut","Topi Pelaut","r"],["hat_mahkota","Mahkota","l"],
["hat_sihir","Topi Sihir","e"],["hat_kelinci","Telinga Kelinci","r"],["hat_beruang","Topi Beruang","r"],["hat_katak","Topi Katak","r"],["hat_bucket","Bucket Senyum","c"],["hat_sapi","Topi Sapi","r"],["hat_dino","Topi Dino","e"],["hat_headphone","Headphone","e"],
["hat_cap","Topi Bintang","c"],["hat_salju","Beanie Salju","c"],["hat_bando","Bando Pita","c"],["hat_krem","Topi Krem","c"],["hat_aviator","Aviator Pink","e"],["hat_tiara","Tiara","l"],["hat_bunga","Mahkota Bunga","r"],["hat_tinggi","Topi Pesulap","l"],
["gls_bulat","Kacamata Bulat","c"],["gls_hati","Kacamata Hati","r"],["gls_pixel","Kacamata Pixel","e"],["gls_biru","Kacamata Biru","c"],["gls_pilot","Goggle Pilot","r"],["gls_bintang","Kacamata Bintang","r"],["gls_pink","Kacamata Pink","c"],["gls_ungu","Kacamata Ungu","c"],["gls_hitam","Kacamata Hitam","c"],["gls_bunga","Kacamata Bunga","r"],["gls_salju","Kacamata Salju","e"],["gls_pelangi","Visor Pelangi","l"],
["bow_pink","Pita Pink","c"],["bow_krem","Pita Krem","c"],["bow_bintang","Pita Bintang","r"],["bow_kotak","Pita Kotak","c"],["bow_hitam","Pita Hitam","c"],["bow_sakura","Pita Sakura","r"],["bow_ungu","Pita Ungu","c"],["bow_lilac","Pita Lilac","r"],["bow_putih","Pita Putih","c"],["bow_hati","Pita Hati","e"],["bow_emas","Pita Emas","e"],["bow_gotik","Pita Gotik","l"],
["body_sweater","Sweater Hati","c"],["body_kardigan","Kardigan Krem","c"],["body_hoodie","Hoodie Awan","r"],["body_jaket","Jaket Ungu","r"],["body_pelaut","Baju Pelaut","r"],["body_bebek","Hoodie Bebek","e"],["body_hoodiehitam","Hoodie Hitam","r"],["body_overall","Overall","c"],["body_mantel","Mantel Pink","e"],["body_jaslab","Jas Lab","r"],["body_jas","Jas Rapi","e"],["body_jubah","Jubah Salju","l"],
["sp_sayap","Sayap Malaikat","e"],["sp_kelelawar","Sayap Kelelawar","e"],["sp_halo","Halo","l"],["sp_tongkat","Tongkat Bintang","r"],["sp_bulan","Bulan Gantung","r"],["sp_tassayap","Tas Sayap","r"],["sp_tasungu","Tas Ungu","c"],["sp_plush","Boneka Pinguin","l"]]
  .map(([id,n,t])=>({id,n,t,slot:id.startsWith("hat_")?"hat":id.startsWith("gls_")?"glasses":id.startsWith("bow_")?"bow":id.startsWith("body_")?"body":"special"}));
const WARD_BY=Object.fromEntries(WARD.map(w=>[w.id,w]));
const wardImg=id=>`${env.BASE_URL}wardrobe/${id}.webp`;
const boxImg=t=>`${env.BASE_URL}wardrobe/box_${BOX_IMG[t]}.webp`;
// posisi di badan pinguin (persen dari kotak svg 200x220)
const WEAR_POS={hat:{l:50,t:33,w:64,ty:-84},glasses:{l:50,t:40.5,w:44,ty:-50},bow:{l:50,t:57,w:28,ty:-50},body:{l:50,t:52.5,w:66,ty:0},special:{l:50,t:52,w:118,ty:-50}};
const WEAR_FIX={hat_pilot:{t:31,w:58},body_jas:{w:58},body_jaslab:{w:60},body_mantel:{w:62},hat_kucing:{t:35,w:60},hat_kelinci:{t:33,w:56,ty:-92},hat_bando:{t:33,w:56},hat_headphone:{t:4,w:78,ty:0,ar:.6},hat_mahkota:{w:50,t:26},hat_tiara:{w:52,t:28},hat_bunga:{w:62,t:30},hat_tinggi:{w:58,t:26},hat_sihir:{w:70,t:28},hat_wisuda:{w:64,t:28},
  gls_pilot:{w:50},gls_pelangi:{w:52},gls_pixel:{w:50},
  sp_halo:{t:10,w:44},sp_kelelawar:{w:100,t:50},sp_sayap:{w:108,t:50},sp_tongkat:{l:84,t:68,w:22},sp_bulan:{l:15,t:62,w:28},sp_tassayap:{l:84,t:76,w:30},sp_tasungu:{l:84,t:76,w:26},sp_plush:{l:16,t:82,w:32}};
const BACK_ITEMS=new Set(["sp_sayap","sp_kelelawar"]);
function wearStyle(id){ const w=WARD_BY[id]; if(!w) return null; const p={...WEAR_POS[w.slot],...(WEAR_FIX[id]||{})}; return {left:`${p.l}%`,top:`${p.t}%`,width:`${p.w}%`,transform:`translate(-50%,${p.ty??-50}%)`}; }
const wearImg=id=>`${env.BASE_URL}wardrobe/w/${id}.webp`;
const WEAR_AR={"body_bebek":0.708,"body_hoodie":0.627,"body_hoodiehitam":0.835,"body_jaket":0.73,"body_jas":0.848,"body_jaslab":0.89,"body_jubah":0.77,"body_kardigan":0.662,"body_mantel":0.771,"body_overall":0.847,"body_pelaut":0.636,"body_sweater":0.639,"bow_bintang":0.713,"bow_emas":0.76,"bow_gotik":0.73,"bow_hati":0.752,"bow_hitam":0.689,"bow_kotak":0.735,"bow_krem":0.701,"bow_lilac":0.809,"bow_pink":0.696,"bow_putih":0.752,"bow_sakura":0.69,"bow_ungu":0.75,"gls_bintang":0.483,"gls_biru":0.358,"gls_bulat":0.474,"gls_bunga":0.518,"gls_hati":0.425,"gls_hitam":0.425,"gls_pelangi":0.471,"gls_pilot":0.508,"gls_pink":0.367,"gls_pixel":0.304,"gls_salju":0.526,"gls_ungu":0.462,"hat_aviator":0.653,"hat_bando":0.587,"hat_baret":0.629,"hat_beanie":0.853,"hat_beruang":0.662,"hat_bucket":0.653,"hat_bunga":0.507,"hat_cap":0.593,"hat_dino":0.801,"hat_headphone":0.76,"hat_jerami":0.642,"hat_katak":0.671,"hat_kelinci":0.883,"hat_krem":0.633,"hat_kucing":0.652,"hat_mahkota":0.789,"hat_pelaut":0.611,"hat_pilot":0.763,"hat_salju":0.743,"hat_sapi":0.647,"hat_sihir":0.82,"hat_tiara":0.603,"hat_tinggi":0.855,"hat_wisuda":0.708,"sp_bulan":1.239,"sp_halo":0.637,"sp_kelelawar":0.511,"sp_plush":0.858,"sp_sayap":0.535,"sp_tassayap":0.822,"sp_tasungu":1.11,"sp_tongkat":1.592};
// gambar aksesori di dalam SVG pinguin, jadi ikut gerak kepala/badan
function WearSvg({id}){ const w=WARD_BY[id]; if(!w) return null; const p={...WEAR_POS[w.slot],...(WEAR_FIX[id]||{})}; const W=p.w*2, H=W*(p.ar||WEAR_AR[id]||1); const x=p.l*2-W/2, y=p.t*2.2+(p.ty??-50)/100*H;
  return <image className={`wear-svg ws-${w.slot}`} href={wearImg(id)} x={x.toFixed(1)} y={y.toFixed(1)} width={W.toFixed(1)} height={H.toFixed(1)} preserveAspectRatio={p.ar?"none":"xMidYMid meet"}/>; }
function useWardItems(){
  const [items,setItems]=useState(()=>new Set(DEMO?(/allwear/.test(location.search)?WARD.map(w=>w.id):["hat_jerami","gls_bulat","body_sweater","bow_sakura","sp_tongkat"]):[]));
  const load=useCallback(async()=>{ if(!supabase) return; const {data}=await supabase.from("pet_items").select("id"); if(data) setItems(new Set(data.map(r=>r.id))); },[]);
  useEffect(()=>{ if(!supabase) return; load(); const offR=onRefresh(load); const ch=supabase.channel("pet-items").on("postgres_changes",{event:"*",schema:"public",table:"pet_items"},load).subscribe(); return()=>{offR(); supabase.removeChannel(ch);}; },[load]);
  return [items,setItems];
}
const STAR_DAY_CAP=25;
function starLeftToday(){ try{ const k="casa-stars-"+mkDay(); return Math.max(0,STAR_DAY_CAP-Number(localStorage.getItem(k)||0)); }catch{ return STAR_DAY_CAP; } }
function useStarAward(setPet,notify){
  return useCallback(async n=>{ n=Math.max(0,Math.min(6,n|0)); const left=starLeftToday(); const g=Math.min(n,left);
    if(n>0&&g===0){ notify(`Bintang kamu hari ini udah penuh (${STAR_DAY_CAP}⭐). Besok lagi ya ♡`); return 0; }
    if(!g) return 0; try{ const k="casa-stars-"+mkDay(); localStorage.setItem(k,String(Number(localStorage.getItem(k)||0)+g)); }catch{}
    if(DEMO||!supabase){ setPet(p=>({...p,stars:(p?.stars||0)+g})); notify(`+${g} ⭐ masuk ke tabungan bareng!`); return g; }
    const {data,error}=await supabase.rpc("pet_stars",{n:g}); if(error){ notify(/pet_stars/.test(error.message)?"Lemari belum aktif. Admin jalankan update_semua.sql ya.":"Belum berhasil: "+error.message); return 0; }
    if(data){ setPet(data); } notify(`+${g} ⭐ masuk ke tabungan bareng!`); return g; },[setPet,notify]);
}
function GuessPic({onClose,onDone}){
  const k="casa-guesspic-"+mkDay(); const used=(()=>{try{return Number(localStorage.getItem(k)||0);}catch{return 0;}})();
  const mk=()=>{ const t=WARD[Math.floor(Math.random()*WARD.length)]; const others=WARD.filter(w=>w.slot===t.slot&&w.id!==t.id).sort(()=>Math.random()-.5).slice(0,3); return {t,opts:[t,...others].sort(()=>Math.random()-.5),ox:20+Math.random()*60,oy:20+Math.random()*60,res:null}; };
  const [q,setQ]=useState(mk); const [n,setN]=useState(0); const [ok,setOk]=useState(0); const done=n>=5;
  const pick=o=>{ if(q.res) return; const r=o.id===q.t.id; setQ(v=>({...v,res:r?"ok":"no",pick:o.id})); if(r) setOk(x=>x+1); setTimeout(()=>{ setN(x=>x+1); setQ(mk()); },900); };
  return <div className="pet-game-wrap" role="dialog" aria-modal="true" aria-label="Tebak gambar" onClick={e=>{e.stopPropagation();onClose();}}><div className="pet-game glass" onClick={e=>e.stopPropagation()}>
    <button type="button" className="stk-drop-x" onClick={onClose} aria-label="Tutup"><X size={16}/></button>
    <div className="pg-head"><b>🔍 Tebak gambar</b><span>{Math.min(n+1,5)}/5</span><span>✅ {ok}</span></div>
    {used>=2?<div className="pg-screen"><p className="pg-big">🙈</p><p>Jatah tebak gambar hari ini udah habis (2×). Besok lagi ya!</p></div>
    :!done?<div className="gp-box"><div className={`gp-zoom${q.res?" reveal":""}`}><img src={wardImg(q.t.id)} alt="" style={{transformOrigin:`${q.ox}% ${q.oy}%`}}/></div>
      <p>Ini aksesori apa?</p><div className="gp-opts">{q.opts.map(o=><button key={o.id} type="button" className={q.res&&o.id===q.t.id?"right":q.res&&q.pick===o.id?"wrong":""} onClick={()=>pick(o)}>{o.n}</button>)}</div></div>
    :<div className="pg-screen"><p className="pg-big">{ok>=4?"🥳":ok>=2?"😄":"🙂"}</p><p>Bener <b>{ok}/5</b> → <b>{Math.min(6,ok+(ok===5?1:0))} ⭐</b></p><button type="button" className="button primary" onClick={()=>{ try{localStorage.setItem(k,String(used+1));}catch{} onDone(Math.min(6,ok+(ok===5?1:0))); }}>Simpan bintang ⭐</button></div>}
  </div></div>;
}
function MemoryCards({onClose,onDone}){
  const k="casa-memory-"+mkDay(); const used=(()=>{try{return Number(localStorage.getItem(k)||0);}catch{return 0;}})();
  const [cards]=useState(()=>{ const pool=[...WARD].sort(()=>Math.random()-.5).slice(0,6); return [...pool,...pool].map((w,i)=>({w,i})).sort(()=>Math.random()-.5); });
  const [open,setOpen]=useState([]); const [got,setGot]=useState([]); const [moves,setMoves]=useState(0); const lock=useRef(false);
  const flip=c=>{ if(lock.current||open.includes(c.i)||got.includes(c.w.id)) return; const o=[...open,c.i]; setOpen(o);
    if(o.length===2){ setMoves(m=>m+1); lock.current=true; const [a,b]=o.map(i=>cards.find(x=>x.i===i)); setTimeout(()=>{ if(a.w.id===b.w.id) setGot(g=>[...g,a.w.id]); setOpen([]); lock.current=false; },a.w.id===b.w.id?350:800); } };
  const done=got.length===6; const reward=moves<=10?6:moves<=14?4:2;
  return <div className="pet-game-wrap" role="dialog" aria-modal="true" aria-label="Memory card" onClick={e=>{e.stopPropagation();onClose();}}><div className="pet-game glass" onClick={e=>e.stopPropagation()}>
    <button type="button" className="stk-drop-x" onClick={onClose} aria-label="Tutup"><X size={16}/></button>
    <div className="pg-head"><b>🃏 Memory card</b><span>🔁 {moves}</span><span>✨ {got.length}/6</span></div>
    {used>=2?<div className="pg-screen"><p className="pg-big">🙈</p><p>Jatah memory card hari ini udah habis (2×). Besok lagi ya!</p></div>
    :!done?<div className="mc-grid">{cards.map(c=>{ const up=open.includes(c.i)||got.includes(c.w.id); return <button key={c.i} type="button" className={`mc-card${up?" up":""}${got.includes(c.w.id)?" got":""}`} onClick={()=>flip(c)} aria-label={up?c.w.n:"Kartu tertutup"}><span className="mc-back">🐧</span><span className="mc-front"><img src={wardImg(c.w.id)} alt=""/></span></button>; })}</div>
    :<div className="pg-screen"><p className="pg-big">{reward>=6?"🥳":"😄"}</p><p>Selesai dalam <b>{moves} langkah</b> → <b>{reward} ⭐</b><br/><small>≤10 langkah = 6⭐ · ≤14 = 4⭐ · lebih = 2⭐</small></p><button type="button" className="button primary" onClick={()=>{ try{localStorage.setItem(k,String(used+1));}catch{} onDone(reward); }}>Simpan bintang ⭐</button></div>}
  </div></div>;
}
function Wardrobe({pet,setPet,items,setItems,lv,notify,onClose,start="hat"}){
  const [tab,setTab]=useState(start==="games"?"hat":start); const [sel,setSel]=useState(null); const [busy,setBusy]=useState(false);
  const [reveal,setReveal]=useState(null); const [game,setGame]=useState(null); const award=useStarAward(setPet,notify);
  const gamesRef=useRef(null); useEffect(()=>{ if(start==="games") setTimeout(()=>gamesRef.current?.scrollIntoView({behavior:"smooth",block:"start"}),250); },[start]);
  const wear=pet?.wear||{}; const stars=pet?.stars||0;
  const owned=id=>items.has(id)||(FREE_LV[id]&&lv>=FREE_LV[id]);
  const preview={...wear,...(sel?{[WARD_BY[sel].slot]:sel}:{})};
  const list=WARD.filter(w=>w.slot===tab); const ownCount=WARD.filter(w=>owned(w.id)).length;
  const callWear=async(slot,id)=>{ if(DEMO||!supabase){ setPet(p=>{ const w={...(p.wear||{})}; if(id) w[slot]=id; else delete w[slot]; return {...p,wear:w}; }); return true; }
    const {data,error}=await supabase.rpc("pet_wear",{s:slot,i:id||""}); if(error){ notify(/pet_wear/.test(error.message)?"Lemari belum aktif. Admin jalankan update_semua.sql ya.":"Belum bisa: "+error.message); return false; } if(data) setPet(data); return true; };
  const put=async()=>{ if(!sel) return; const w=WARD_BY[sel]; if(!owned(sel)){ notify(FREE_LV[sel]?`${w.n} kebuka gratis di level ${FREE_LV[sel]} ✨`:`${w.n} belum kebuka. Buka dari kotak hadiah ${WARD_TIER[w.t][0]} ya 🎁`); return; } setBusy(true); const ok=await callWear(w.slot,sel); setBusy(false); if(ok){ notify(`Pinguin sekarang pakai ${w.n} ✨`); setSel(null); missionHit("pet"); } };
  const off=async()=>{ setBusy(true); await callWear(tab,null); setBusy(false); setSel(null); };
  const reset=async()=>{ setBusy(true); for(const [s] of WARD_SLOTS) if(wear[s]) await callWear(s,null); setBusy(false); setSel(null); };
  const openBox=async t=>{ const cost=BOX_COST[t]; if(stars<cost){ notify(`Bintangnya kurang. Kotak ${WARD_TIER[t][0]} butuh ${cost} ⭐ (sekarang ${stars} ⭐)`); return; }
    const left=WARD.filter(w=>w.t===t&&!FREE_LV[w.id]&&!items.has(w.id)); if(!left.length){ notify(`Semua aksesori ${WARD_TIER[t][0]} udah kebuka 🎉`); return; }
    if(!window.confirm(`Buka kotak ${WARD_TIER[t][0]} pakai ${cost} ⭐ tabungan bareng?`)) return;
    setBusy(true); let got=null;
    if(DEMO||!supabase){ got=left[Math.floor(Math.random()*left.length)].id; setItems(s=>new Set([...s,got])); setPet(p=>({...p,stars:(p.stars||0)-cost})); }
    else { const {data,error}=await supabase.rpc("pet_open_box",{t}); if(error){ setBusy(false); notify(/pet_open_box/.test(error.message)?"Lemari belum aktif. Admin jalankan update_semua.sql ya.":error.message); return; } got=data?.item; setItems(s=>new Set([...s,got])); setPet(p=>({...p,stars:data?.stars??p.stars})); }
    setBusy(false); setReveal({t,id:got,k:Date.now(),open:false}); setTimeout(()=>setReveal(r=>r&&{...r,open:true}),900); };
  const shown=sel?WARD_BY[sel]:null;
  return <div className="ward-wrap" role="dialog" aria-modal="true" aria-label="Lemari baju pinguin" onClick={onClose}>
    <motion.div className="ward" onClick={e=>e.stopPropagation()} initial={{y:40,opacity:0}} animate={{y:0,opacity:1}} data-lenis-prevent>
      <div className="ward-top"><b className="ward-title">🧥 Lemari Baju</b><span className="ward-stars" title="Tabungan bintang bareng">⭐ {stars}</span><button type="button" className="stk-drop-x" onClick={onClose} aria-label="Tutup"><X size={16}/></button></div>
      <div className="ward-main">
        <div className="ward-stage">
          <div className="ward-room" aria-hidden="true"><span className="wr-mirror"/><span className="wr-plant">🪴</span><span className="wr-rack"/></div>
          <div className="ward-peng"><PetPenguin state="idle" mood="senang" wear={preview}/></div>
          <span className="ward-podium" aria-hidden="true"/>
          <p className="ward-cap">{shown?<><b>{shown.n}</b> <i className="tier" style={{"--tc":WARD_TIER[shown.t][1]}}>{WARD_TIER[shown.t][0]}</i>{!owned(shown.id)&&<small> · cuma coba-coba 👀</small>}</>:<>Koleksi <b>{ownCount}/{WARD.length}</b> · ketuk aksesori buat coba</>}</p>
        </div>
        <div className="ward-panel">
          <div className="ward-tabs" role="tablist">{WARD_SLOTS.map(([k,l,e])=><button key={k} type="button" role="tab" aria-selected={tab===k} className={tab===k?"on":""} onClick={()=>{setTab(k);setSel(null);}}><span>{e}</span>{l}</button>)}</div>
          <div className="ward-grid">{list.map(w=>{ const own=owned(w.id); const on=wear[w.slot]===w.id; return <button key={w.id} type="button" className={`wg${own?"":" locked"}${on?" on":""}${sel===w.id?" sel":""}`} style={{"--tc":WARD_TIER[w.t][1]}} onClick={()=>setSel(sel===w.id?null:w.id)} title={`${w.n} · ${WARD_TIER[w.t][0]}`}>
            <img src={wardImg(w.id)} alt={w.n} loading="lazy" decoding="async"/>{on&&<i className="wg-on" aria-label="dipakai">✓</i>}{!own&&<i className="wg-lock" aria-label="terkunci">{FREE_LV[w.id]?`Lv${FREE_LV[w.id]}`:"🔒"}</i>}<span className="wg-dot"/></button>; })}</div>
          <div className="ward-btns"><button type="button" className="wb ghost" onClick={reset} disabled={busy}>↺ Reset</button><button type="button" className="wb ghost" onClick={off} disabled={busy||!wear[tab]}>✕ Lepas</button><button type="button" className="wb primary" onClick={put} disabled={busy||!sel||wear[WARD_BY[sel]?.slot]===sel}>{sel&&!owned(sel)?"🔒 Terkunci":"✓ Pakai"}</button></div>
        </div>
      </div>
      <div className="ward-sec"><b>🎁 Kotak hadiah</b><small>Isinya acak dari aksesori yang belum kebuka. Bintangnya tabungan bareng semua orang.</small>
        <div className="ward-boxes">{["c","r","e","l"].map(t=>{ const left=WARD.filter(w=>w.t===t&&!FREE_LV[w.id]&&!items.has(w.id)).length; return <button key={t} type="button" className={`wbox${stars>=BOX_COST[t]&&left?" can":""}`} style={{"--tc":WARD_TIER[t][1]}} onClick={()=>openBox(t)} disabled={busy}>
          <img src={boxImg(t)} alt=""/><b>{WARD_TIER[t][0]}</b><span>{left?`${BOX_COST[t]} ⭐`:"habis 🎉"}</span><small>{left} lagi</small></button>; })}</div></div>
      <div className="ward-sec" ref={gamesRef}><b>⭐ Kumpulin bintang</b><small>Tiap orang maks {STAR_DAY_CAP}⭐ sehari · semua orang bareng maks 150⭐ sehari · sisa jatah kamu hari ini: {starLeftToday()}⭐</small>
        <div className="ward-games">
          <button type="button" onClick={()=>setGame("star")}><img src={`${env.BASE_URL}wardrobe/game_bintang.webp`} alt=""/><b>Tangkap bintang</b><small>tiap 10 menit · maks 6⭐</small></button>
          <button type="button" onClick={()=>setGame("guess")}><img src={`${env.BASE_URL}wardrobe/game_tebak.webp`} alt=""/><b>Tebak gambar</b><small>2× sehari · maks 6⭐</small></button>
          <button type="button" onClick={()=>setGame("memory")}><img src={`${env.BASE_URL}wardrobe/game_memory.webp`} alt=""/><b>Memory card</b><small>2× sehari · maks 6⭐</small></button>
        </div></div>
    </motion.div>
    {game==="star"&&<PetGame mode="star" onClose={()=>setGame(null)} onDone={sc=>{ setGame(null); award(Math.min(6,Math.floor(sc/4))); }}/>}
    {game==="guess"&&<GuessPic onClose={()=>setGame(null)} onDone={n=>{ setGame(null); award(n); }}/>}
    {game==="memory"&&<MemoryCards onClose={()=>setGame(null)} onDone={n=>{ setGame(null); award(n); }}/>}
    <AnimatePresence>{reveal&&<motion.div className="ward-reveal" onClick={e=>{e.stopPropagation(); if(reveal.open) setReveal(null);}} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>
      {!reveal.open?<motion.img className="wr-box" src={boxImg(reveal.t)} alt="" animate={{rotate:[0,-10,10,-14,14,-8,0],scale:[1,1.05,1.1,1.15]}} transition={{duration:.9}}/>
      :<motion.div className="wr-got" initial={{scale:.3,rotate:-20}} animate={{scale:1,rotate:0}} transition={{type:"spring",stiffness:200,damping:11}} onAnimationComplete={()=>celebrate(reveal.t==="l"?1.3:reveal.t==="e"?.9:.5)} onClick={e=>e.stopPropagation()}>
        <span className="wr-rays" style={{"--tc":WARD_TIER[reveal.t][1]}}/><img src={wardImg(reveal.id)} alt=""/><i className="wr-ribbon">Aksesori baru!</i><b>{WARD_BY[reveal.id]?.n}</b><span className="tier" style={{"--tc":WARD_TIER[reveal.t][1]}}>{WARD_TIER[reveal.t][0]}</span>
        <div className="wr-btns"><button type="button" className="wb primary" onClick={async()=>{ const w=WARD_BY[reveal.id]; await callWear(w.slot,w.id); setTab(w.slot); setReveal(null); }}>Pakai sekarang</button><button type="button" className="wb ghost" onClick={()=>setReveal(null)}>Nanti</button></div>
      </motion.div>}
    </motion.div>}</AnimatePresence>
  </div>;
}

const PET_EXTRA=[
  {id:"snow",label:"Lempar salju",ico:"❄️",fx:["❄️","❄️"],done:"brrr dingin! 😆"},
  {id:"guess",label:"Tebak",ico:"🤔",fx:["✨","🎵","✨"],done:"bener! kamu ngerti aku banget 🥹"},
  {id:"seek",label:"Ketemu",ico:"👀",fx:["🎉","✨"],done:"yah ketahuan 🙈"}
];
const ROOM=[[2,"rug","Karpet empuk"],[3,"lights","Lampu tumblr"],[4,"poster","Poster bintang"],[5,"plant","Tanaman kecil"],[6,"window","Jendela salju"]];
const SOUVENIRS=[["🐚","Kerang"],["🪨","Batu lucu"],["⭐","Bintang laut"],["🧊","Es batu"],["🪶","Bulu"],["🍬","Permen"],["🎈","Balon"],["💌","Surat kecil"],["🌸","Bunga"],["🧦","Kaos kaki"]];
const GUESS=[["🥱💤","Ngantuk"],["🐟🤤","Laper"],["⚽👀","Pengen main"],["🥺📱","Kangen kalian"],["🎶🕺","Pengen joget"],["🫧😖","Pengen mandi"],["🥶❄️","Kedinginan"],["🥳🎉","Lagi seneng"]];
const WEEK_GOAL=300;
const mkDay=(d=new Date())=>d.toLocaleDateString("en-CA",{timeZone:"Asia/Makassar"});
const weekStart=()=>{ const t=new Date(mkDay()+"T00:00:00"); const dow=(t.getDay()+6)%7; t.setDate(t.getDate()-dow); return t.toLocaleDateString("en-CA"); };
const HIDE_PAGES=[["wishes","Wish Wall"],["memories","Memory Lane"],["videos","Video Archive"],["journey","Our Journey"],["birthdays","Birthdays"],["sky","Night Sky"],["stickers","Stickers"]];
const hideSpot=()=>{ const k=mkDay(); let h=0; for(const c of k) h=(h*31+c.charCodeAt(0))>>>0; return {page:HIDE_PAGES[h%HIDE_PAGES.length][0],spot:(h>>4)%4}; };
async function petRpc(a,bonus=false,fish=0){ if(DEMO||!supabase) return {data:null,error:null,demo:true}; return supabase.rpc("pet_action",{a,bonus,fish}); }
function timeLine(now){ const d=new Date(now), h=d.getHours(), dow=d.getDay();
  if(dow===6&&h>=19) return "malam minggu! voice nggak nih? 🎙️";
  if(h>=5&&h<11) return "morning! udah sarapan belum? 🍞";
  if(h>=11&&h<15) return "siang-siang gini enaknya tidur siang… 😴";
  if(h>=15&&h<18) return "sore! abis ini pada main nggak?";
  if(h>=18&&h<21) return "malem! cerita dong hari ini gimana";
  if(h>=21) return "udah malem, jangan begadang ya 🌙";
  return "kok belum tidur… aku temenin deh 🌙"; }
function demoDaily(){ const out=[]; for(let i=0;i<6;i++){ const d=new Date(Date.now()-i*864e5); const s=(i*7+3)%9; out.push({day:mkDay(d),feed:4+s,pet:3+(s%4),play:2+(s%3),bath:1+(s%5),dance:s%3,sleep:i%2,seek:i?2:0,guess:1+(s%4),snow:s%4,fish:20+s*9,total:14+s*3}); } return out; }
function usePetDaily(){
  const [rows,setRows]=useState(DEMO?demoDaily():[]);
  const load=useCallback(async()=>{ if(!supabase) return; const since=new Date(Date.now()-9*864e5); const {data}=await supabase.from("pet_daily").select("*").gte("day",mkDay(since)).order("day",{ascending:false}); if(data) setRows(data); },[]);
  useEffect(()=>{ if(!supabase) return; load(); const offR=onRefresh(load); const ch=supabase.channel("pet-daily").on("postgres_changes",{event:"*",schema:"public",table:"pet_daily"},load).subscribe(); return()=>{offR(); supabase.removeChannel(ch);}; },[load]);
  return [rows,setRows];
}
function diaryLine(r){
  const parts=[["feed",n=>`dikasih makan ${n} kali`],["bath",n=>`dimandiin ${n} kali`],["play",n=>`diajak main bola ${n} kali`],["pet",n=>`dielus ${n} kali`],["dance",n=>`joget ${n} kali`],["snow",n=>`dilempar salju ${n} kali`],["guess",n=>`ditebak-tebak ${n} kali`]]
    .filter(([k])=>r[k]>0).sort((a,b)=>r[b[0]]-r[a[0]]).slice(0,2).map(([k,f])=>f(r[k]));
  let s=parts.length?`Aku ${parts.join(" dan ")}.`:"Hari ini sepi… nggak ada yang main sama aku.";
  if(r.fish) s+=` ${r.fish} ikan masuk perutku 🐟.`;
  if(r.seek) s+=` ${r.seek} orang nemu aku ngumpet 🙈.`;
  s+=r.total>=30?" Capek tapi seneng banget 🥹":r.total>=10?" Seru!":r.total>0?" Besok main lagi ya.":"";
  return s;
}
function PetHide({page,notify}){
  const spot=hideSpot(); const today=mkDay();
  const [found,setFound]=useState(()=>{try{return localStorage.getItem("casa-seek")===today;}catch{return false;}});
  if(found||page!==spot.page) return null;
  const click=async e=>{ setFound(true); try{localStorage.setItem("casa-seek",today);}catch{} celebrate(.6); burst(e.clientX,e.clientY); missionHit("pet");
    const {error,demo}=await petRpc("seek",true); notify(error?"Ketemu! Tapi pinguinnya belum aktif di database 🙈":demo?"Ketemu! 🎉 (mode pratinjau)":"Ketemu! 🎉 Pinguin dapet XP dobel"); };
  return <motion.button type="button" className={`pet-hide spot-${spot.spot}`} onClick={click} initial={{opacity:0}} animate={{opacity:1}} transition={{delay:1.2}} aria-label="Pinguin ngumpet di sini! Ketuk buat nemuin" title="psst… 👀"><PetPenguin state="idle" mood="senang"/></motion.button>;
}
function CasaPet({notify}){
  const [pet,setPet]=useState(DEMO?{food:46,joy:72,clean:38,xp:130,stars:520,wear:{hat:"hat_jerami",bow:"bow_sakura"},updated_at:new Date().toISOString(),last_action:"feed",last_at:new Date(Date.now()-6e5).toISOString()}:null);
  const [daily,setDaily]=usePetDaily();
  const [fx,setFx]=useState(null); const [say,setSay]=useState(""); const [poke,setPoke]=useState(0); const [pose,setPoseRaw]=useState("idle"); const poseT=useRef();
  const setPose=(p,ms)=>{ clearTimeout(poseT.current); setPoseRaw(p); poseT.current=setTimeout(()=>setPoseRaw("idle"),ms); }; const [busy,setBusy]=useState(false); const now=useNow();
  const [tab,setTab]=useState("rawat"); const [splat,setSplat]=useState(0);
  const load=useCallback(async()=>{ if(!supabase) return; const {data}=await supabase.from("casa_pet").select("*").eq("id",1).maybeSingle(); if(data) setPet(data); },[]);
  useEffect(()=>{ if(!supabase) return; load(); const offR=onRefresh(load); const ch=supabase.channel("casa-pet").on("postgres_changes",{event:"*",schema:"public",table:"casa_pet"},p=>{ if(p.new) setPet(p.new); }).subscribe(); return()=>{offR(); supabase.removeChannel(ch);}; },[load]);
  const st=petNow(pet,now)||{food:0,joy:0,clean:0,xp:0}; const lv=petLevel(st.xp);
  const today=mkDay(); const todayRow=daily.find(r=>r.day===today); const yRow=daily.find(r=>r.day===mkDay(new Date(Date.now()-864e5)));
  const wk=weekStart(); const weekFish=daily.filter(r=>r.day>=wk).reduce((s,r)=>s+(r.fish||0),0); const weekOk=weekFish>=WEEK_GOAL;
    const [items,setItems]=useWardItems(); const [ward,setWard]=useState(null); const wear=pet?.wear||{};
  const sulk=!!pet&&(!pet.last_at||now-new Date(pet.last_at).getTime()>12*36e5);
  const isNight=(()=>{const h=new Date(now).getHours();return h>=21||h<5;})();
  const low=[["food",st.food,"laper"],["clean",st.clean,"kotor"],["joy",st.joy,"sedih"]].sort((a,b)=>a[1]-b[1])[0];
  const mood=sulk?"sedih":low[1]<25?low[2]:st.food>70&&st.joy>70&&st.clean>60?"senang":"biasa";
  const face=sulk?"😤":{senang:"😆",biasa:"🙂",laper:"🥺",sedih:"😢",kotor:"😖"}[mood];
  const hourKey=Math.floor(now/36e5);
  const want=["feed","play","bath","pet","dance"][hourKey%5];
  const wantAct=PET_ACTIONS.find(a=>a.id===want);
  const wantOk=!wantAct.lv||lv>=wantAct.lv;
  const minuteFlip=Math.floor(now/60000)%2===0;
  const idleLine=sulk?"hmph. seharian nggak ada yang inget aku 😤 (elus-elus aku dulu)":(mood==="senang"||mood==="biasa")&&minuteFlip?timeLine(now):{senang:"aku lagi seneng banget hari ini ♡",biasa:"main sama aku dong",laper:"perutku bunyi… ada ikan nggak? 🐟",sedih:"aku kesepian 🥺",kotor:"aku bau… mandiin dong 🫧"}[mood];
  useEffect(()=>{ if(!say) return; const t=setTimeout(()=>setSay(""),3200); return()=>clearTimeout(t); },[say]);
  // oleh-oleh (per orang, tiap 6 jam ada peluang)
  const [gift,setGift]=useState(null);
  const [souv,setSouv]=useState(()=>loadJSON("casa-souvenirs",{}));
  useEffect(()=>{ try{ const next=Number(localStorage.getItem("casa-souvenir-next")||0); if(Date.now()<next) return; localStorage.setItem("casa-souvenir-next",String(Date.now()+6*36e5)); if(Math.random()<.65){ const t=setTimeout(()=>setGift(SOUVENIRS[Math.floor(Math.random()*SOUVENIRS.length)]),2500); return()=>clearTimeout(t);} }catch{} },[]);
  const takeGift=()=>{ if(!gift) return; const n={...souv,[gift[0]]:(souv[gift[0]]||0)+1}; setSouv(n); saveJSON("casa-souvenirs",n); setSay(`aku nemu ${gift[1].toLowerCase()} ${gift[0]} buat kamu!`); setPose("dance",1600); celebrate(.3); setGift(null); };
  // elus beneran
  const [game,setGame]=useState(false); const [hearts,setHearts]=useState([]); const stroke=useRef({on:false,x:0,y:0,d:0,tot:0,moved:0});
  const sDown=e=>{ stroke.current={on:true,x:e.clientX,y:e.clientY,d:0,tot:0,moved:0}; try{e.currentTarget.setPointerCapture(e.pointerId);}catch{} };
  const sMove=e=>{ const S=stroke.current; if(!S.on) return; const dd=Math.hypot(e.clientX-S.x,e.clientY-S.y); S.x=e.clientX; S.y=e.clientY; S.d+=dd; S.tot+=dd; S.moved+=dd;
    if(S.d>70){ S.d=0; const r=e.currentTarget.getBoundingClientRect(); const id=Math.random(); setHearts(h=>[...h.slice(-8),{id,x:e.clientX-r.left,y:e.clientY-r.top}]); setTimeout(()=>setHearts(h=>h.filter(v=>v.id!==id)),900); if(!sulk) setPose("pet",600); }
    if(S.tot>(sulk?320:520)){ S.tot=-99999; act(PET_ACTIONS.find(x=>x.id==="pet"),{skipCd:sulk,say:sulk?"…yaudah deh, aku maafin. makasih udah ngelus 🥹":"aaa enak banget dielus-elus 🥹"}); } };
  const sUp=()=>{ stroke.current.on=false; };
  const doPoke=()=>{ if(stroke.current.moved>12){ stroke.current.moved=0; return; } if(sulk){ setSay("hmph 😤 elus aku dulu…"); return; } setPoke(p=>p+1); setPose("pet",700); setSay(POKE_LINES[Math.floor(Math.random()*POKE_LINES.length)]); playPop(); };
  const bumpDaily=(id,fish)=>setDaily(rows=>{ const r=rows.find(x=>x.day===today)||{day:today,feed:0,pet:0,play:0,bath:0,dance:0,sleep:0,seek:0,guess:0,snow:0,fish:0,total:0}; const n={...r,[id]:(r[id]||0)+1,total:r.total+1,fish:r.fish+(id==="feed"?Math.max(1,fish||0):0)}; return [n,...rows.filter(x=>x.day!==today)]; });
  const act=async(a,opt={})=>{
    if(busy) return; if(sulk&&a.id!=="pet"){ notify("Pinguinnya lagi ngambek 😤 Elus-elus dia dulu ya (tahan & usap pinguinnya)."); return; }
    if(a.lv&&lv<a.lv){notify(`${a.label} kebuka di level ${a.lv} ✨`);return;} if(a.night&&!isNight){notify("Belum ngantuk, ini masih siang 😆 Tidurin bisa mulai jam 9 malam.");return;}
    if(!opt.skipCd) try{const k=`casa-pet-${a.id}`;const last=Number(localStorage.getItem(k)||0); if(Date.now()-last<15000){notify("Pinguinnya masih asyik, tunggu sebentar ya ♡");return;} localStorage.setItem(k,String(Date.now()));}catch{}
    const bonus=opt.bonus??(a.id===want); setFx({id:a.id,k:Date.now(),bonus}); setPose(a.id==="snow"||a.id==="guess"||a.id==="seek"?(a.id==="guess"?"dance":"play"):a.id,a.id==="sleep"?6500:2400); setSay(opt.say||(bonus?"iya ini yang aku mau! makasih 🥹":a.done)); missionHit("pet"); playPop(); if(bonus) celebrate(.4);
    const fish=opt.fish||0;
    if(DEMO||!supabase){ bumpDaily(a.id,fish); setPet(p=>{const c=petNow(p);const n={...c};if(a.id==="feed")n.food=Math.min(100,c.food+12+Math.min(fish,20)*.6);if(a.id==="pet")n.joy=Math.min(100,c.joy+8);if(a.id==="play"){n.joy=Math.min(100,c.joy+14);n.food=Math.max(0,c.food-4);n.clean=Math.max(0,c.clean-6);}if(a.id==="bath"){n.clean=Math.min(100,c.clean+25);n.joy=Math.max(0,c.joy-2);}if(a.id==="dance")n.joy=Math.min(100,c.joy+18);if(a.id==="sleep"){n.joy=Math.min(100,c.joy+5);}if(a.id==="snow"){n.joy=Math.min(100,c.joy+10);n.clean=Math.max(0,c.clean-3);}if(a.id==="guess")n.joy=Math.min(100,c.joy+6);return {...p,...n,xp:c.xp+(bonus?2:1),updated_at:new Date().toISOString(),last_action:a.id,last_at:new Date().toISOString()};}); return; }
    setBusy(true); const {data,error}=await petRpc(a.id,bonus,fish); setBusy(false);
    if(error){ notify(/pet_action/.test(error.message)?"Pinguin imup perlu update database. Admin jalankan update_semua.sql ya.":"Belum berhasil: "+error.message); return; }
    if(data) setPet(data); else load();
    if(a.id==="feed") supabase.rpc("pet_week_bonus").then(()=>load());
  };
  // bola salju: kadang dibales
  const throwSnow=()=>{ const before=Date.now(); act(PET_EXTRA[0]); try{ if(Number(localStorage.getItem("casa-pet-snow")||0)<before-5) return; }catch{} if(Math.random()<.4) setTimeout(()=>{ setSay("BALES! 😆❄️"); setSplat(Date.now()); setTimeout(()=>setSplat(0),1600); },900); };
  // tebak ekspresi
  const newRound=()=>{ const t=GUESS[Math.floor(Math.random()*GUESS.length)]; const others=GUESS.filter(g=>g!==t).sort(()=>Math.random()-.5).slice(0,2); return {t,opts:[t,...others].sort(()=>Math.random()-.5),res:null}; };
  const [round,setRound]=useState(newRound);
  const answer=o=>{ if(round.res) return; const ok=o===round.t; setRound(r=>({...r,res:ok?"ok":"no",pick:o[1]}));
    if(ok){ const k="casa-guess-"+today; let n=0; try{n=Number(localStorage.getItem(k)||0); localStorage.setItem(k,String(n+1));}catch{} if(n<8) act(PET_EXTRA[1],{skipCd:true}); else { setPose("dance",1600); setSay("bener lagi! (XP tebakan hari ini udah penuh)"); } }
    else { setPose("pet",800); setSay(`salah wkwk, aku sebenernya ${round.t[1].toLowerCase()} 😆`); } };
  const seekDone=(()=>{try{return localStorage.getItem("casa-seek")===today;}catch{return false;}})();
  const nextFree=Object.entries(FREE_LV).find(([,l])=>l>lv); const nextItem=nextFree&&{e:"🎁",n:WARD_BY[nextFree[0]].n,lv:nextFree[1]}; const nextRoom=ROOM.find(([l])=>l>lv);
  const fxAct=fx&&[...PET_ACTIONS,...PET_EXTRA].find(a=>a.id===fx.id);
  const bodyAnim=sulk&&!fx?{rotate:[0,-2,0]}:fx?({feed:{y:[0,-14,0,-6,0],scale:[1,1.05,1]},pet:{rotate:[0,-8,8,-5,0],scale:[1,1.04,1]},play:{x:[0,-26,24,-12,0],y:[0,-22,0,-10,0],rotate:[0,-12,10,-4,0]},bath:{rotate:[0,-4,4,-4,4,0],y:[0,-3,0,-3,0]},dance:{rotate:[0,-14,14,-14,14,0],y:[0,-10,0,-10,0],scale:[1,1.06,1,1.06,1]},sleep:{rotate:[0,-10],y:[0,6]},snow:{x:[0,-10,10,-8,8,0],rotate:[0,-10,10,-6,0]},guess:{rotate:[0,-14,14,-14,14,0],y:[0,-10,0,-10,0]},seek:{y:[0,-20,0]}}[fx.id]):(poke?{scale:[1,.88,1.1,1],rotate:[0,8,-6,0]}:{y:[0,-4,0],rotate:[0,-2,0,2,0]});
  const bodyTr=fx?{duration:fx.id==="sleep"?.8:1.1}:poke?{duration:.45}:{duration:4,repeat:Infinity,ease:"easeInOut"};
  const TABS=[["rawat","Rawat"],["main","Main"],["lemari","Lemari"],["diary","Diary"]];
  return <div className={`pet-card glass mood-${mood}${pose==="sleep"?" sleeping":""}${sulk?" sulking":""}`}>
    <div className={`pet-stage room-lv${lv}`}>
      {ROOM.filter(([l])=>lv>=l).map(([l,k])=><span key={k} className={`room-${k}`} aria-hidden="true">{k==="poster"?"⭐":k==="plant"?"🪴":null}</span>)}
      {say&&<motion.span className="pet-say" key={say+String(fx?.k||poke)} initial={{opacity:0,y:8,scale:.8}} animate={{opacity:1,y:0,scale:1}}>{say}</motion.span>}
      <motion.button type="button" className={`pet-body lv${lv}`} key={`${fx?.k||0}-${poke}-${sulk}`} animate={bodyAnim} transition={bodyTr} onClick={doPoke} onPointerDown={sDown} onPointerMove={sMove} onPointerUp={sUp} onPointerLeave={sUp} aria-label={sulk?"Pinguin lagi ngambek, elus buat bujuk":"Colek atau elus pinguin"}>
        <PetPenguin state={sulk&&pose==="idle"?"sulk":pose} mood={mood} wear={sulk?null:wear}/>
        {st.clean<30&&!sulk&&<span className="pet-dirt" aria-hidden="true">💨</span>}
        <span className="pet-face">{pose==="sleep"?"😴":face}</span>
        {sulk&&<span className="pet-angry" aria-hidden="true">💢</span>}
        {hearts.map(h=><span key={h.id} className="pet-heart" style={{left:h.x,top:h.y}} aria-hidden="true">💗</span>)}
      </motion.button>
      <AnimatePresence>{fx&&fxAct&&fxAct.fx.map((e,i)=><motion.span key={fx.k+"-"+i} className={`pet-fx fx-${fx.id}`} style={{left:`${fx.id==="bath"?15+i*17:40+i*8}%`}} initial={{opacity:0,y:fx.id==="feed"?-70:10,x:fx.id==="feed"?-90+i*20:fx.id==="play"||fx.id==="snow"?-120:0,scale:.5}} animate={{opacity:[0,1,1,0],y:fx.id==="bath"?-90-i*10:fx.id==="feed"?0:fx.id==="snow"?-30:-70,x:fx.id==="play"?[-120,60,-30,120]:fx.id==="snow"?[-140,0]:0,scale:fx.id==="play"?1.3:1.2,rotate:fx.id==="play"||fx.id==="snow"?720:0}} transition={{duration:fx.id==="play"?1.4:1.1,delay:i*.12}} onAnimationComplete={()=>{ if(i===fxAct.fx.length-1) setFx(null); }}>{e}</motion.span>)}</AnimatePresence>
      <AnimatePresence>{gift&&<motion.button type="button" className="pet-gift" onClick={takeGift} initial={{scale:0,y:20}} animate={{scale:1,y:0}} exit={{scale:0}} aria-label="Pinguin bawa oleh-oleh, ketuk buat ambil">🎁<small>buat kamu!</small></motion.button>}</AnimatePresence>
      <span className="pet-bowl" aria-hidden="true">🥣</span>
    </div>
    <div className="pet-info">
      <span className="eyebrow">Pinguin imup</span>
      <h3>Level {lv} <small className="pet-starbal" title="Tabungan bintang bareng">⭐ {pet?.stars||0}</small></h3>
      <div className="pet-xp"><i style={{width:`${petProg(st.xp)*100}%`}}/><small>{lv>=6?"Level maksimal 👑":`${Math.max(0,PET_LV[lv]-(st.xp||0))} XP lagi ke level ${lv+1}`}</small></div>
      <p className="pet-line">“{idleLine}”</p>
      <div className="pet-tabs" role="tablist">{TABS.map(([k,l])=><button key={k} type="button" role="tab" aria-selected={tab===k} className={tab===k?"on":""} onClick={()=>setTab(k)}>{l}</button>)}</div>
      {tab==="rawat"&&<>
        <div className={`pet-want${wantOk&&!sulk?"":" off"}`}>{sulk?<>😤 Lagi ngambek: <b>elus-elus dulu</b><small>tahan & usap pinguinnya sampai keluar hati</small></>:<>💭 Lagi pengen: <b>{wantAct.ico} {wantAct.label}</b><small>{wantOk?"kalau dikasih, XP dobel":"kebuka di level "+wantAct.lv}</small></>}</div>
        <div className="pet-bars">
          <label><span>🐟 Kenyang</span><span className="pet-bar food"><i style={{width:`${st.food}%`}}/></span><b>{Math.round(st.food)}%</b></label>
          <label><span>💗 Senang</span><span className="pet-bar joy"><i style={{width:`${st.joy}%`}}/></span><b>{Math.round(st.joy)}%</b></label>
          <label><span>🫧 Bersih</span><span className="pet-bar clean"><i style={{width:`${st.clean}%`}}/></span><b>{Math.round(st.clean)}%</b></label>
        </div>
        <div className="pet-actions">{PET_ACTIONS.map(a=>{const locked=(a.lv&&lv<a.lv)||(a.night&&!isNight)||(sulk&&a.id!=="pet");return <motion.button type="button" key={a.id} className={`pet-act${a.id===want&&!sulk?" want":""}${locked?" locked":""}`} onClick={()=>act(a)} whileTap={{scale:.9}} whileHover={{y:-3}}><span>{a.ico}</span>{a.label}{a.lv&&lv<a.lv&&<small>Lv{a.lv}</small>}{a.id===want&&!sulk&&<i className="want-dot" aria-label="lagi pengen ini">💭</i>}</motion.button>;})}</div>
        <div className="pet-week"><div><b>🎯 Target minggu ini</b><small>{weekFish}/{WEEK_GOAL} ikan bareng-bareng · hadiah +150⭐ buat lemari{weekOk?" · tercapai! 🎉":""}</small></div><span className="pet-bar fish"><i style={{width:`${Math.min(100,weekFish/WEEK_GOAL*100)}%`}}/></span></div>
      </>}
      {tab==="main"&&<div className="pet-play">
        <button type="button" className="pet-game-btn" onClick={()=>setGame(true)} disabled={sulk}><span>🎣</span><b>Tangkap ikan</b><small>mini game 20 detik · ikannya masuk target mingguan</small></button>
        <button type="button" className="pet-game-btn is-snow" onClick={throwSnow} disabled={sulk}><span>❄️</span><b>Lempar bola salju</b><small>hati-hati, kadang dia bales 😆</small></button>
        <div className="pet-guess"><b>🤔 Tebak aku lagi kenapa?</b><p className="pg-emo" aria-label="petunjuk">{round.t[0]}</p>
          <div className="pg-opts">{round.opts.map(o=><button key={o[1]} type="button" className={round.res&&o===round.t?"right":round.res==="no"&&round.pick===o[1]?"wrong":""} onClick={()=>answer(o)} disabled={!!round.res||sulk}>{o[1]}</button>)}</div>
          {round.res&&<button type="button" className="pg-next" onClick={()=>setRound(newRound())}>Soal lain →</button>}</div>
        <button type="button" className="pet-game-btn is-star" onClick={()=>setWard("games")}><span>⭐</span><b>Kumpulin bintang buat lemari</b><small>tangkap bintang · tebak gambar · memory card</small></button>
        <div className="pet-seek">{seekDone?"✅ Kamu udah nemu aku ngumpet hari ini. Besok aku pindah tempat!":"🙈 Hari ini aku ngumpet di salah satu halaman web. Cari aku ya, nemu = XP dobel!"}</div>
      </div>}
      {tab==="lemari"&&<div className="pet-closet">
        <button type="button" className="pet-ward-open" onClick={()=>setWard("hat")}><span className="pwo-ico">🧥</span><span><b>Buka Lemari Baju</b><small>Koleksi {WARD.filter(w=>items.has(w.id)||(FREE_LV[w.id]&&lv>=FREE_LV[w.id])).length}/{WARD.length} · ⭐ {pet?.stars||0} tabungan bareng</small></span><ChevronRight size={18}/></button>
        <div className="pc-wearing">{WARD_SLOTS.map(([k,l,e])=>{ const id=wear[k]; return <span key={k} title={l}>{id?<img src={wardImg(id)} alt={WARD_BY[id]?.n}/>:<em>{e}</em>}</span>; })}</div>
        <b className="pc-h">Kamar <small>{nextRoom?`berikutnya: ${nextRoom[2].toLowerCase()} di level ${nextRoom[0]}`:"udah lengkap ✨"}</small></b>
        <div className="pc-room">{ROOM.map(([l,k,n])=><span key={k} className={lv>=l?"":"locked"}>{lv>=l?"✓":"🔒"} {n}</span>)}</div>
        <b className="pc-h">Oleh-oleh dari pinguin <small>koleksi kamu sendiri</small></b>
        <div className="pc-souv">{Object.keys(souv).length?SOUVENIRS.filter(([e])=>souv[e]).map(([e,n])=><span key={e} title={n}>{e}<small>×{souv[e]}</small></span>):<small className="muted">Belum ada. Sesekali pinguin bawa oleh-oleh 🎁, ketuk aja.</small>}</div>
      </div>}
      {tab==="diary"&&<div className="pet-diary">
        {yRow&&<p className="pd-stat">Kemarin aku dirawat <b>{yRow.total} kali</b> sama kalian 🥹</p>}
        {daily.filter(r=>r.total>0).slice(0,5).map(r=><div key={r.day} className="pd-entry"><span>{r.day===today?"Hari ini":r.day===mkDay(new Date(Date.now()-864e5))?"Kemarin":new Date(r.day+"T00:00:00").toLocaleDateString("id-ID",{day:"numeric",month:"short"})}</span><p>{diaryLine(r)}</p></div>)}
        {!daily.some(r=>r.total>0)&&<p className="muted">Buku harianku masih kosong. Rawat aku dulu ya 📔</p>}
      </div>}
      {ward&&createPortal(<Wardrobe pet={pet} setPet={setPet} items={items} setItems={setItems} lv={lv} notify={notify} onClose={()=>setWard(null)} start={ward}/>,document.body)}
      {game&&createPortal(<PetGame onClose={()=>setGame(false)} onDone={score=>{ setGame(false); if(score>0) act(PET_ACTIONS.find(x=>x.id==="feed"),{skipCd:true,fish:score,bonus:score>=12,say:score>=12?`${score} ikan! kenyang banget aku 🥹💗`:`makasih ${score} ikannya! nyam 🐟`}); }}/>,document.body)}
      <small className="pet-next">{st.last_action&&st.last_at?`Terakhir: seseorang ${PET_LAST[st.last_action]||"main bareng"} · ${timeAgo(st.last_at)}. `:""}{nextItem?`Hadiah gratis berikutnya: ${nextItem.n} di level ${nextItem.lv} 🎁`:""}</small>
    </div>
    {splat>0&&<div className="snow-splat" key={splat} aria-hidden="true"><i/><i/><i/><i/><i/></div>}
  </div>;
}
// Admin: lihat semua pesan ulang tahun (termasuk yang belum kebuka)
function AdminBdayNotes({birthdays}){
  const [list,setList]=useState(DEMO?DEMO_NOTES.map((body,i)=>({id:"dn"+i,birthday_id:birthdays[0]?.id,year:new Date().getFullYear(),body,author:i===1?"Contoh Bebek":null,created_at:new Date().toISOString()})):null);
  const [who,setWho]=useState("");
  const load=useCallback(async()=>{ if(!supabase) return; const {data,error}=await supabase.from("birthday_notes").select("*").order("created_at",{ascending:false}).limit(1000); setList(error?[]:data||[]); },[]);
  useEffect(()=>{ if(!supabase) return; load(); return onRefresh(load); },[load]);
  const del=async id=>{ if(!window.confirm("Hapus pesan ini?")) return; if(DEMO){ setList(l=>l.filter(x=>x.id!==id)); return; } const {error}=await supabase.from("birthday_notes").delete().eq("id",id); if(!error) setList(l=>l.filter(x=>x.id!==id)); };
  const name=id=>birthdays.find(b=>b.id===id)?.name||"(udah dihapus)";
  const shown=(list||[]).filter(x=>!who||x.birthday_id===who);
  const opened=x=>{ const b=birthdays.find(v=>v.id===x.birthday_id); if(!b) return true; const now=new Date(); const hday=new Date(x.year,b.month-1,b.day); return now>=hday; };
  return <div className="panel manage-panel"><h3><Gift size={18}/> Pesan ulang tahun <span className="count">{list?list.length:"…"}</span></h3>
    <select className="bday-note-filter" value={who} onChange={e=>setWho(e.target.value)} aria-label="Pilih orang"><option value="">Semua orang</option>{[...birthdays].sort((a,b)=>a.name.localeCompare(b.name)).map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
    {list===null?<p className="subtle">Memuat…</p>:shown.length?<div className="manage-scroll" data-lenis-prevent>{shown.map(x=><div className="manage-row bday-note-row" key={x.id}><span>{name(x.birthday_id)} · {x.year}{opened(x)?"":" 🔒"}</span><b className="suggest-body">{x.body}<small className="subtle"> — {x.author||"anonim"}</small></b><small className="suggest-date">{dateLabel(x.created_at)}</small><button onClick={()=>del(x.id)} aria-label="Hapus pesan"><Trash2 size={15}/></button></div>)}</div>:<p className="subtle">Belum ada pesan.</p>}
  </div>;
}

// Admin: kelola bintang Night Sky
function AdminStars({onDelete}){
  const [list,setList]=useState(DEMO?DEMO_STARS:null);
  const load=useCallback(async()=>{ if(!supabase) return; const {data,error}=await supabase.from("stars").select("*").order("created_at",{ascending:false}).limit(400); setList(error?[]:data||[]); },[]);
  useEffect(()=>{ if(!supabase) return; load(); const offR=onRefresh(load); return offR; },[load]);
  const del=async id=>{ if(await onDelete(id)) setList(l=>(l||[]).filter(x=>x.id!==id)); };
  const odd=x=>{ const a=Number(x.x), b=Number(x.y); return !Number.isFinite(a)||!Number.isFinite(b)||a<0||a>1||b<0||b>1; };
  return <div className="panel manage-panel"><h3><Star size={18}/> Bintang di Night Sky <span className="count">{list?list.length:"…"}</span></h3>
    {list===null?<p className="subtle">Memuat…</p>:list.length?<div className="manage-scroll" data-lenis-prevent>{list.map(x=><div className="manage-row" key={"s"+x.id}><span>{x.author||"anonim"}</span><b title={x.body}>{excerpt(String(x.body||"(kosong)"),70)}{odd(x)?" · ⚠️ posisi di luar langit":""}</b><small className="suggest-date">{dateLabel(x.created_at)}</small><button onClick={()=>del(x.id)} aria-label="Hapus bintang"><Trash2 size={15}/></button></div>)}</div>:<p className="subtle">Belum ada bintang.</p>}
  </div>;
}

// ── Langit bintang Casa ──
const DEMO_STARS=[["semoga kita tetap kayak gini terus",.18,.32,null],["makasih udah jadi tempat pulang",.42,.18,"Bebek"],["voice jam 3 pagi tetap yang terbaik",.66,.4,null],["kangen semua anak Casa",.83,.22,null],["tahun depan ketemu langsung ya",.3,.62,"Keju"],["kalian lucu banget sumpah",.58,.7,null],["semangat buat yang lagi berjuang",.12,.78,null],["🐧🐧🐧",.9,.66,null]].map(([body,x,y,author],i)=>({id:`ds${i}`,body,x,y,author,created_at:new Date(Date.now()-i*86400e3).toISOString()}));
function NightSky({notify,isAdmin,onDelete}){
  const [stars,setStars]=useState(DEMO?DEMO_STARS:[]); const [open,setOpen]=useState(null); const [text,setText]=useState(""); const [busy,setBusy]=useState(false); const [fresh,setFresh]=useState(null);
  const [named,setNamed]=useState(()=>{try{return localStorage.getItem("casa-comment-named")==="1";}catch{return false;}});
  const [name,setName]=useState(()=>{try{return localStorage.getItem("casa-comment-name")||"";}catch{return "";}});
  const load=useCallback(async()=>{ if(!supabase) return; const {data}=await supabase.from("stars").select("*").order("created_at",{ascending:false}).limit(400); if(data) setStars(data); },[]);
  useEffect(()=>{ if(!supabase) return; load(); const offR=onRefresh(load); const ch=supabase.channel("casa-stars").on("postgres_changes",{event:"*",schema:"public",table:"stars"},load).subscribe(); return()=>{offR(); supabase.removeChannel(ch);}; },[load]);
  const light=async e=>{ e.preventDefault(); const body=text.trim(); if(!body||busy) return; if(named&&!name.trim()){notify("Isi nama dulu, atau pilih anonim.");return;}
    try{const last=Number(localStorage.getItem("casa-star")||0); if(Date.now()-last<30000){notify("Tunggu sebentar sebelum nyalain bintang lagi ✨");return;}}catch{}
    const x=.06+Math.random()*.88, y=.08+Math.random()*.8; const author=named?name.trim().slice(0,40):null; setBusy(true);
    if(DEMO||!supabase){ const st={id:`l${Date.now()}`,body,x,y,author,created_at:new Date().toISOString()}; setStars(s=>[st,...s]); setFresh(st.id); }
    else { const {data,error}=await supabase.from("stars").insert({body,x,y,author}).select().single(); if(error){setBusy(false);notify(/stars/.test(error.message)?"Langit bintang belum aktif. Admin perlu menjalankan add_fun2.sql.":"Bintang belum nyala: "+error.message);return;} setFresh(data.id); load(); }
    try{localStorage.setItem("casa-star",String(Date.now()));localStorage.setItem("casa-comment-named",named?"1":"0");localStorage.setItem("casa-comment-name",name);}catch{}
    setBusy(false); setText(""); missionHit("star"); celebrate(.3); notify("Bintangmu udah nyala di langit Casa ✨"); };
  // bintang yang posisinya numpuk digeser dikit biar semuanya kelihatan
  const pos=useMemo(()=>{ const m=new Map(), placed=[]; [...stars].reverse().forEach(st=>{ const cx=v=>Math.min(.95,Math.max(.05,Number.isFinite(+v)?+v:.5)), cy=v=>Math.min(.9,Math.max(.08,Number.isFinite(+v)?+v:.5)); let x=cx(st.x), y=cy(st.y);
      for(let k=1;k<40&&placed.some(p=>Math.abs(p[0]-x)<.045&&Math.abs(p[1]-y)<.08);k++){ const a=k*2.4, r=.03+k*.006; x=cx(cx(st.x)+Math.cos(a)*r); y=cy(cy(st.y)+Math.sin(a)*r*1.6); }
      placed.push([x,y]); m.set(st.id,{x,y}); }); return m; },[stars]);
  const P=st=>pos.get(st.id)||{x:st.x,y:st.y};
  const cur0=stars.find(s=>s.id===open); const cur=cur0&&{...cur0,...P(cur0)};
  return <>
    <PageTitle eyebrow="NIGHT SKY" title="Langit Bintang Casa" subtitle="Tiap bintang di sini dinyalain sama anak Casa. Ketuk buat baca pesannya."/>
    <div className="sky" onClick={()=>setOpen(null)}>
      <span className="sky-moon" aria-hidden="true">🌙</span>
      <span className="sky-count">{stars.length.toLocaleString("id-ID")} bintang menyala</span>
      {stars.map((st,i)=>{ const h=Math.abs(tilt(st.id)); const size=8+(h%5)*3; return <motion.button type="button" key={st.id} className={`star${open===st.id?" on":""}${fresh===st.id?" fresh":""}`} style={{left:`${P(st).x*100}%`,top:`${P(st).y*100}%`,"--s":`${size}px`,"--tw":`${2+(h%30)/10}s`,"--dl":`${-(h%40)/10}s`}} initial={{scale:0,opacity:0}} animate={{scale:1,opacity:1}} transition={{type:"spring",stiffness:180,damping:12,delay:fresh===st.id?0:Math.min(i,40)*.02}} onClick={e=>{e.stopPropagation();setOpen(o=>o===st.id?null:st.id);}} aria-label="Baca pesan bintang"><i/></motion.button>; })}
      <AnimatePresence>{cur&&<div className="sky-msg-pos" key={cur.id} style={{left:`clamp(min(150px,40%), ${cur.x*100}%, calc(100% - min(150px,40%)))`,top:`${Math.max(.28,cur.y)*100}%`}}><motion.div className="sky-msg" initial={{opacity:0,y:10,scale:.9}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,scale:.9}} onClick={e=>e.stopPropagation()}>
        <p>“{cur.body}”</p><small>{cur.author?`— ${cur.author}`:"— anonim"} · {timeAgo(cur.created_at)}</small>{isAdmin&&<button type="button" onClick={async()=>{ if(await onDelete(cur.id)){ setStars(s=>s.filter(x=>x.id!==cur.id)); setOpen(null);} }} aria-label="Hapus bintang"><Trash2 size={13}/></button>}
      </motion.div></div>}</AnimatePresence>
    </div>
    <form className="sky-form glass" onSubmit={light}>
      <div className="sky-form-head"><span aria-hidden="true">✨</span><div><b>Nyalain bintangmu</b><small>Satu kalimat pendek, buat Casa atau buat siapa aja.</small></div></div>
      <textarea value={text} onChange={e=>setText(e.target.value)} maxLength={140} placeholder="Tulis sesuatu yang pengen kamu titipin ke langit…" aria-label="Pesan bintang" required/>
      <div className="wc-who" role="radiogroup" aria-label="Kirim sebagai"><button type="button" role="radio" aria-checked={!named} className={!named?"on":""} onClick={()=>setNamed(false)}>🙈 Anonim</button><button type="button" role="radio" aria-checked={named} className={named?"on":""} onClick={()=>setNamed(true)}>✍️ Pakai nama</button>{named&&<input className="wc-name" value={name} onChange={e=>setName(e.target.value)} maxLength={40} placeholder="Nama kamu" aria-label="Nama kamu"/>}</div>
      <div className="nb-foot"><small>{text.length}/140</small><button className="button primary" disabled={busy||!text.trim()}>✨ Nyalakan</button></div>
    </form>
  </>;
}

function LogoStory({story,credit}){
  const handle=(credit&&credit.trim())||DEFAULT_SPACE_HANDLE;
  const url=`https://x.com/${handle.replace(/^@/,"").trim()}`;
  return <motion.div className="logo-story glass" {...cardIn(0,false)}>
    <figure className="ls-photo"><span className="ls-tape" aria-hidden="true"/><img src={STORY_LOGO} alt="Mi Casa Es Su Casa"/><figcaption><a href={url} target="_blank" rel="noopener noreferrer">{handle}</a></figcaption></figure>
    <div className="ls-text">
      <span className="eyebrow">Where it all began</span>
      <h3>Mi casa es su casa</h3>
      <p>{story||DEFAULT_LOGO_STORY}</p>
      <a className="ls-handle" href={url} target="_blank" rel="noopener noreferrer"><span className="ls-x" aria-hidden="true">𝕏</span>{handle}</a>
    </div>
  </motion.div>;
}
function GalleryViewer({photos,index,onClose,onIndex,reacts={},onReact,album={}}){
  const [picking,setPicking]=useState(false); useEffect(()=>setPicking(false),[index]);
  const touch=useRef(null); const open=index!=null&&index>=0&&photos[index];
  useEffect(()=>{ if(open) missionHit("photo"); },[!!open]);
  useEffect(()=>{ if(!open) return; const k=e=>{if(e.key==="Escape")onClose(); if(e.key==="ArrowRight")onIndex(i=>Math.min(photos.length-1,i+1)); if(e.key==="ArrowLeft")onIndex(i=>Math.max(0,i-1));}; window.addEventListener("keydown",k); const o=document.body.style.overflow; document.body.style.overflow="hidden"; return()=>{window.removeEventListener("keydown",k);document.body.style.overflow=o;}; },[open,photos.length,onClose,onIndex]);
  useEffect(()=>{ if(!open) return; document.body.classList.add("gal-open"); return ()=>document.body.classList.remove("gal-open"); },[!!open]);
  if(!open) return null;
  const go=d=>onIndex(i=>Math.max(0,Math.min(photos.length-1,i+d)));
  // lewat portal ke body biar selalu tampil di atas Galeri 3D
  return createPortal(<div className="gal-view" onClick={onClose} role="dialog" aria-modal="true" aria-label="Foto">
    <div className="gal-stage" onClick={e=>e.stopPropagation()} onTouchStart={e=>{touch.current=e.touches[0].clientX;}} onTouchEnd={e=>{if(touch.current==null)return;const dx=e.changedTouches[0].clientX-touch.current;if(Math.abs(dx)>40)go(dx<0?1:-1);touch.current=null;}}>
      <span className="gal-frame" key={photos[index].key}><img src={photos[index].src} alt=""/></span>
    </div>
    <button type="button" className="gal-x" onClick={onClose} aria-label="Tutup"><X size={20}/></button>
    {index>0&&<button type="button" className="gal-nav prev" onClick={e=>{e.stopPropagation();go(-1);}} aria-label="Foto sebelumnya"><ArrowLeft size={20}/></button>}
    {index<photos.length-1&&<button type="button" className="gal-nav next" onClick={e=>{e.stopPropagation();go(1);}} aria-label="Foto berikutnya"><ArrowRight size={20}/></button>}
    <span className="gal-count">{index+1} / {photos.length}</span>
    <div className="gal-stk" onClick={e=>e.stopPropagation()}><StickerReacts list={reacts[`photo:${photos[index].key}`]||[]} max={6} size={34}/><button type="button" className="gal-stk-btn" onClick={()=>setPicking(v=>!v)}>🏷️ Tempel stiker</button>
      {picking&&<div className="gal-picker"><StickerPicker album={album} title="Tempel stiker di foto ini" onClose={()=>setPicking(false)} onPick={async st=>{setPicking(false); await onReact(`photo:${photos[index].key}`,st);}}/></div>}</div>
  </div>,document.body);
}
function MemoryViewer({m,onClose}){
  const photos=memPhotos(m); const [i,setI]=useState(0); const touch=useRef(null);
  useEffect(()=>{setI(0);},[m?.id]);
  useEffect(()=>{ if(!m) return; const k=e=>{if(e.key==="Escape")onClose(); if(e.key==="ArrowRight")setI(x=>Math.min(photos.length-1,x+1)); if(e.key==="ArrowLeft")setI(x=>Math.max(0,x-1));}; window.addEventListener("keydown",k); const o=document.body.style.overflow; document.body.style.overflow="hidden"; return()=>{window.removeEventListener("keydown",k);document.body.style.overflow=o;}; },[m,onClose,photos.length]);
  if(!m) return null;
  const go=d=>setI(x=>Math.max(0,Math.min(photos.length-1,x+d)));
  return <div className="reader-backdrop mem-backdrop" onClick={onClose}>
    <div className="mem-viewer" onClick={e=>e.stopPropagation()} role="dialog" aria-modal="true">
      <div className="mem-stage" onTouchStart={e=>{touch.current=e.touches[0].clientX;}} onTouchEnd={e=>{if(touch.current==null)return;const dx=e.changedTouches[0].clientX-touch.current;if(Math.abs(dx)>40)go(dx<0?1:-1);touch.current=null;}}>
        <div className="mem-track" style={{transform:`translateX(-${i*100}%)`}}>{photos.map((src,k)=><div className="mem-slide" key={k}><img src={src} alt={`${m.title} ${k+1}`} loading={k===0?"eager":"lazy"}/></div>)}</div>
        {photos.length>1&&<><button type="button" className="mem-nav prev" onClick={()=>go(-1)} disabled={i===0} aria-label="Foto sebelumnya"><ArrowLeft size={18}/></button><button type="button" className="mem-nav next" onClick={()=>go(1)} disabled={i===photos.length-1} aria-label="Foto berikutnya"><ArrowRight size={18}/></button><span className="mem-count">{i+1} / {photos.length}</span></>}
        <button type="button" className="reader-x mem-x" onClick={onClose} aria-label="Tutup"><X size={18}/></button>
      </div>
      {photos.length>1&&<div className="mem-thumbs">{photos.map((src,k)=><button type="button" key={k} className={k===i?"on":""} onClick={()=>setI(k)}><img src={src} alt=""/></button>)}</div>}
      <div className="mem-info" data-lenis-prevent><span className="tag">{m.category||"Memory"}</span><h3>{m.title}</h3>{m.description&&<p>{m.description}</p>}<small>{dateLabel(memDate(m))}{photos.length>1?` · ${photos.length} foto`:""}</small></div>
    </div>
  </div>;
}

// ── Komentar anonim di wish ──
const DEMO_COMMENTS=["setuju bangett 🥹","aaa ini manis banget","peluk jauh dari sini ♡","semoga terus bareng yaa","wkwk relate parah"];
function useWishComments(wishes,notify){
  const [list,setList]=useState([]);
  const load=useCallback(async()=>{ if(!supabase) return; const {data,error}=await supabase.from("wish_comments").select("*").order("created_at",{ascending:true}).limit(2000); if(!error&&data) setList(data); },[]);
  useEffect(()=>{ if(!supabase) return; load(); const offR=onRefresh(load); const ch=supabase.channel("casa-wish-comments").on("postgres_changes",{event:"*",schema:"public",table:"wish_comments"},load).subscribe(); return()=>{offR(); supabase.removeChannel(ch);}; },[load]);
  useEffect(()=>{ if(!DEMO||!wishes.length||list.length) return; const seed=[]; wishes.slice(0,8).forEach((w,i)=>{ for(let k=0;k<(i%3);k++) seed.push({id:`dc-${i}-${k}`,wish_id:w.id,body:DEMO_COMMENTS[(i+k)%DEMO_COMMENTS.length],created_at:new Date(Date.now()-(i*5+k)*3600e3).toISOString()}); }); setList(seed); },[wishes,list.length]);
  const byWish=useMemo(()=>{const m={}; list.forEach(c=>{(m[c.wish_id]=m[c.wish_id]||[]).push(c);}); return m;},[list]);
  const last=useRef(0);
  const add=async(wishId,body,author)=>{
    const text=body.trim(); if(!text) return false; const name=(author||"").trim().slice(0,40)||null;
    if(Date.now()-last.current<15000){notify("Tunggu sebentar sebelum balas lagi ya ♡");return false;}
    if(DEMO||!supabase){ setList(l=>[...l,{id:`local-${Date.now()}`,wish_id:wishId,body:text,author:name,created_at:new Date().toISOString()}]); last.current=Date.now(); return true; }
    let {error}=await supabase.from("wish_comments").insert(name?{wish_id:wishId,body:text,author:name}:{wish_id:wishId,body:text});
    if(error&&name&&/author/.test(error.message||"")){notify("Nama belum bisa dipakai, admin perlu menjalankan add_comments.sql versi baru. Balasan dikirim sebagai anonim.");({error}=await supabase.from("wish_comments").insert({wish_id:wishId,body:text}));}
    if(error){notify(/wish_comments/.test(error.message)?"Fitur komentar belum aktif. Admin perlu menjalankan add_comments.sql.":"Komentar belum terkirim: "+error.message);return false;}
    last.current=Date.now(); load(); return true;
  };
  const remove=async id=>{
    if(!confirm("Hapus komentar ini?")) return;
    if(DEMO||!supabase){ setList(l=>l.filter(c=>c.id!==id)); return; }
    const {error}=await supabase.from("wish_comments").delete().eq("id",id);
    if(error){notify("Komentar belum bisa dihapus: "+error.message);return;}
    setList(l=>l.filter(c=>c.id!==id));
  };
  return {byWish,add,remove};
}
const timeAgo=iso=>{const s=(Date.now()-new Date(iso).getTime())/1000; if(s<60)return "baru saja"; if(s<3600)return `${Math.floor(s/60)} mnt lalu`; if(s<86400)return `${Math.floor(s/3600)} jam lalu`; if(s<86400*7)return `${Math.floor(s/86400)} hari lalu`; return dateLabel(iso);};
function WishComments({wishId,comments,onAdd,onRemove,isAdmin}){
  const [text,setText]=useState(""); const [busy,setBusy]=useState(false); const endRef=useRef(null); const first=useRef(true);
  const [named,setNamed]=useState(()=>{try{return localStorage.getItem("casa-comment-named")==="1";}catch{return false;}});
  const [name,setName]=useState(()=>{try{return localStorage.getItem("casa-comment-name")||"";}catch{return "";}});
  useEffect(()=>{try{localStorage.setItem("casa-comment-named",named?"1":"0");localStorage.setItem("casa-comment-name",name);}catch{}},[named,name]);
  useEffect(()=>{ if(first.current){first.current=false;return;} endRef.current?.scrollIntoView({behavior:"smooth",block:"nearest"}); },[comments.length]);
  const canSend=text.trim()&&(!named||name.trim())&&!busy;
  const submit=async e=>{e.preventDefault(); if(!canSend) return; setBusy(true); const ok=await onAdd(wishId,text,named?name:""); setBusy(false); if(ok){ setText(""); missionHit("reply"); }};
  return <div className="wcomments">
    <div className="wcomments-head"><MessageCircle size={15}/> {comments.length?`${comments.length} balasan`:"Belum ada balasan"}</div>
    {comments.length>0&&<ul>{comments.map((c,k)=><li key={c.id} style={{"--d":`${Math.min(k,8)*40}ms`}}>{c.author?<span className="wc-ava named" aria-hidden="true">{c.author.trim().charAt(0).toUpperCase()}</span>:<span className="wc-ava" aria-hidden="true">{["🐧","🌙","✨","🍜","🎮","🌸"][Math.abs(tilt(c.id))%6]}</span>}<div><p>{c.body}</p><small>{c.author?<b>{c.author}</b>:"anonim"} · {timeAgo(c.created_at)}</small></div>{isAdmin&&<button type="button" onClick={()=>onRemove(c.id)} aria-label="Hapus komentar"><Trash2 size={13}/></button>}</li>)}<span ref={endRef}/></ul>}
    <div className="wc-who" role="radiogroup" aria-label="Kirim sebagai">
      <button type="button" role="radio" aria-checked={!named} className={!named?"on":""} onClick={()=>setNamed(false)}>🙈 Anonim</button>
      <button type="button" role="radio" aria-checked={named} className={named?"on":""} onClick={()=>setNamed(true)}>✍️ Pakai nama</button>
      {named&&<input className="wc-name" value={name} onChange={e=>setName(e.target.value)} maxLength={40} placeholder="Nama kamu" aria-label="Nama kamu"/>}
    </div>
    <form className="wc-form" onSubmit={submit}><input value={text} onChange={e=>setText(e.target.value)} maxLength={500} placeholder={named?(name.trim()?`Balas sebagai ${name.trim()}…`:"Isi nama dulu di atas…"):"Balas sebagai anonim…"} aria-label="Tulis balasan"/><button type="submit" disabled={!canSend} aria-label="Kirim balasan"><Send size={16}/></button></form>
  </div>;
}

function WishReader({w,number,onLike,onClose,notify,onDelete,comments,onComment,onRemoveComment,isAdmin,reacts=[],onReact,album={}}){
  const [sharing,setSharing]=useState(false); const [picking,setPicking]=useState(false);
  useEffect(()=>{setSharing(false); setPicking(false); if(w) missionHit("read");},[w?.id]);
  const closeShare=useCallback(()=>setSharing(false),[]);
  useEffect(()=>{ if(!w) return; const k=e=>{if(e.key==="Escape"&&!document.querySelector(".share-sheet"))onClose();}; window.addEventListener("keydown",k); const o=document.body.style.overflow; document.body.style.overflow="hidden"; return()=>{window.removeEventListener("keydown",k);document.body.style.overflow=o;}; },[w,onClose]);
  if(!w) return null;
  const color=NOTE_COLORS[Math.abs(tilt(w.id))%NOTE_COLORS.length];
  return <div className="reader-backdrop" onClick={onClose}>
    <article className={`reader-card wish-note note-${color}`} onClick={e=>e.stopPropagation()} role="dialog" aria-modal="true">
      <div className="wish-meta"><span>WISH / {number||"—"}</span><button type="button" className="reader-x" onClick={onClose} aria-label="Tutup"><X size={18}/></button></div>
      <div className="reader-body" data-lenis-prevent><p className="note-text">{w.body}</p>{reacts.length>0&&<div className="reader-reacts"><StickerReacts list={reacts} max={8} size={34}/></div>}<WishComments key={w.id} wishId={w.id} comments={comments||[]} onAdd={onComment} onRemove={onRemoveComment} isAdmin={isAdmin}/></div>
      <div className="wish-foot"><small>{dateLabel(w.created_at)} · anonim ♡</small><span className="reader-actions"><button type="button" className="stk-btn" onClick={()=>setPicking(v=>!v)} aria-label="Tempel stiker">🏷️</button>{onDelete&&<button type="button" className="wish-del solid" onClick={async()=>{if(await onDelete(w.id))onClose();}} aria-label="Hapus wish"><Trash2 size={15}/></button>}<button type="button" className="share-button" onClick={()=>setSharing(true)}><Share2 size={15}/> Bagikan</button><button className="like-button" onClick={e=>{burst(e.clientX,e.clientY);onLike(w.id);}}><Heart size={15}/> {w.likes||0}</button></span></div>
    </article>
    {picking&&<div className="picker-pop"><StickerPicker album={album} title="Tempel stiker di wish ini" onClose={()=>setPicking(false)} onPick={async st=>{ setPicking(false); const ok=await onReact(`wish:${w.id}`,st); if(ok) burst(window.innerWidth/2,window.innerHeight/2); }}/></div>}
    {sharing&&<ShareSheet w={w} number={number} onClose={closeShare} notify={notify}/>}
  </div>;
}

function FeaturedWish({wishes,onOpen,onLike,numbers,onRead}){
  const pool=useMemo(()=>[...wishes].filter(w=>w.body.length>40).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).slice(0,8),[wishes]);
  const [i,setI]=useState(0); const [open,setOpen]=useState(false); const [paused,setPaused]=useState(false);
  const k=pool.length?i%pool.length:0; const w=pool[k];
  useEffect(()=>{ if(pool.length<2||paused||open) return; const t=setTimeout(()=>{setI(x=>(x+1)%pool.length);},9000); return()=>clearTimeout(t); },[i,pool.length,paused,open]);
  if(!w) return <div className="feat-card glass"><div className="feat-side"><span className="feat-label">Featured wish</span><b className="feat-title">No wishes yet</b><button className="text-link" onClick={onOpen}>Write a wish <ArrowRight size={14}/></button></div></div>;
  const step=d=>{setOpen(false);setI(x=>(x+d+pool.length)%pool.length);};
  const color=NOTE_COLORS[Math.abs(tilt(w.id))%NOTE_COLORS.length];
  return <div className="feat-card glass">
    <article className={`feat-note wish-note note-${color}`} key={w.id}>
      <div className="wish-meta"><span>WISH / {numbers[w.id]||"—"}</span><span>{dateLabel(w.created_at)}</span></div>
      <p className="note-text clamp">{w.body}</p>
      {w.body.length>160&&<button type="button" className="note-more" onClick={()=>onRead(w.id)}>Read all →</button>}
    </article>
    <div className="feat-side">
      <div className="feat-head"><span className="feat-label">Featured</span><span className="feat-count">{String(k+1).padStart(2,"0")}<em>/{String(pool.length).padStart(2,"0")}</em></span></div>
      <button type="button" className="feat-like" onClick={e=>{burst(e.clientX,e.clientY);onLike(w.id);}}><Heart size={18}/><b>{w.likes||0}</b><small>send a hug</small></button>
      <button className="text-link" onClick={onOpen}>Open the Wall <ArrowRight size={14}/></button>
      <div className="feat-foot"><span className="feat-progress"><i key={`${k}-${paused||open}`} className={paused||open?"paused":""}/></span>
        <span className="feat-arrows"><button className="round-btn light" onClick={()=>step(-1)} aria-label="Sebelumnya"><ArrowLeft size={16}/></button><button className="round-btn" onClick={()=>step(1)} aria-label="Berikutnya"><ArrowRight size={16}/></button></span></div>
    </div>
  </div>;
}
function LiveStats({start,wishes,memories}){
  const now=useNow(); const diff=Math.max(0,now-start.getTime());
  const d=Math.floor(diff/86400000), h=Math.floor(diff/3600000)%24, m=Math.floor(diff/60000)%60, sec=Math.floor(diff/1000)%60;
  return <div className="stats-card glass">
    <div className="stat-item"><Clock3 size={22}/><b><CountUp value={d}/></b><small>Days together</small></div>
    <div className="stat-item"><Heart size={22}/><b><CountUp value={wishes}/></b><small>Wishes pinned</small></div>
    <div className="stat-item"><Images size={22}/><b><CountUp value={memories}/></b><small>Memories kept</small></div>
  </div>;
}

// ── Hangout: pemutar game, topik ngobrol, event berikutnya ──
const DEFAULT_GAMES=["Mobile Legends","Honor of Kings","PUBG","Roblox","Among Us","Ludo","Valorant","Mafia","Stumble Guys","Undercover","Hide n Seek","Letter League"];
function NextEvent({events}){
  const now=useNow();
  const ev=useMemo(()=>events.filter(e=>new Date(`${e.event_date}T23:59:59`)>=new Date()).sort((a,b)=>a.event_date.localeCompare(b.event_date))[0],[events]);
  if(!ev) return <div className="hang-card event-next glass"><div className="hang-head"><span className="hang-icon"><CalendarDays size={18}/></span><div><b>Next Event</b><small>Belum ada agenda</small></div></div><p className="subtle">Event baru akan muncul di sini dengan hitung mundurnya.</p></div>;
  const timeMatch=(ev.schedule||"").match(/(\d{1,2})[.:](\d{2})/);
  const start=new Date(`${ev.event_date}T${timeMatch?`${timeMatch[1].padStart(2,"0")}:${timeMatch[2]}`:"20:00"}:00`);
  const diff=Math.max(0,start-now); const d=Math.floor(diff/86400000),h=Math.floor(diff/3600000)%24,m=Math.floor(diff/60000)%60,sec=Math.floor(diff/1000)%60;
  const pad=n=>String(n).padStart(2,"0"); const fmt=x=>`${x.getFullYear()}${pad(x.getMonth()+1)}${pad(x.getDate())}T${pad(x.getHours())}${pad(x.getMinutes())}00`;
  const end=new Date(start.getTime()+2*3600000);
  const gcal=`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(ev.title)}&dates=${fmt(start)}/${fmt(end)}&details=${encodeURIComponent((ev.description||"")+(ev.schedule?`\n${ev.schedule}`:""))}`;
  return <div className="hang-card event-next glass">
    <div className="hang-head"><span className="hang-icon"><CalendarDays size={18}/></span><div><b>Next Event</b><small>{dateLabel(ev.event_date)}{ev.schedule?` · ${ev.schedule}`:""}</small></div></div>
    <h3>{ev.title}</h3>{ev.description&&<p className="subtle">{ev.description}</p>}
    <div className="clock event-clock">{diff>0?[["hari",d,1],["jam",h,2],["menit",m,2],["detik",sec,2]].map(([l,v,pd])=><div className="clock-unit" key={l}><Digits value={v} pad={pd}/><small>{l}</small></div>):<b className="event-live">Sedang berlangsung ♡</b>}</div>
    <a className="button ghost" href={gcal} target="_blank" rel="noopener noreferrer"><CalendarPlus size={15}/> Simpan ke Google Calendar</a>
  </div>;
}

// ── Kalender kegiatan ──
const ymd = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const HARI=["Sen","Sel","Rab","Kam","Jum","Sab","Min"];
// ── Ulang tahun anak Casa ──
const BULAN=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const bdayIn=(b,year)=>{ let d=b.day; if(b.month===2&&d===29&&!(year%4===0&&(year%100!==0||year%400===0))) d=28; return new Date(year,b.month-1,d); };
const nextBday=(b,from=new Date())=>{ const t=new Date(from.getFullYear(),from.getMonth(),from.getDate()); let d=bdayIn(b,t.getFullYear()); if(d<t) d=bdayIn(b,t.getFullYear()+1); return {date:d,days:Math.round((d-t)/86400000)}; };
const DEMO_BDAYS=(()=>{const t=new Date();const m=t.getMonth()+1;return [
  {id:"b1",name:"Contoh Pinguin",day:t.getDate(),month:m},
  {id:"b2",name:"Contoh Bebek",day:Math.min(28,t.getDate()+5),month:m},
  {id:"b3",name:"Contoh Keju",day:3,month:(m%12)+1},
  {id:"b4",name:"Contoh Upi",day:17,month:((m+2)%12)+1},
  {id:"b5",name:"Contoh Arabela",day:9,month:((m+5)%12)+1}];})();
function celebrate(intense=1){
  if(typeof document==="undefined") return;
  const reduce=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const wrap=document.createElement("div"); wrap.className="party"; wrap.setAttribute("aria-hidden","true");
  const colors=["#f2a13a","#e2709b","#6f74d8","#8fd6b3","#9fcbf2","#ffd36b"];
  let html="";
  const n=reduce?12:Math.round(70*intense);
  for(let k=0;k<n;k++){ const c=colors[k%colors.length]; const left=Math.random()*100; const dx=(Math.random()*2-1)*120; const rot=Math.random()*720-360; const dur=2.2+Math.random()*1.8; const delay=Math.random()*0.5; const w=6+Math.random()*6, h=8+Math.random()*10;
    html+=`<i style="left:${left}%;width:${w}px;height:${h}px;background:${c};--dx:${dx}px;--rot:${rot}deg;animation-duration:${dur}s;animation-delay:${delay}s;border-radius:${k%3?2:50}%"></i>`; }
  const bal=reduce?0:Math.round(7*intense);
  for(let k=0;k<bal;k++){ const c=colors[(k*2)%colors.length]; html+=`<b style="left:${5+k*(90/Math.max(1,bal-1))}%;--c:${c};animation-delay:${k*0.18}s;animation-duration:${4.5+(k%3)}s"></b>`; }
  wrap.innerHTML=html; document.body.appendChild(wrap);
  setTimeout(()=>wrap.remove(),7500);
}
function useBirthdayCheers(todayList){
  const year=new Date().getFullYear(); const ids=todayList.map(b=>b.id).join(",");
  const [cheers,setCheers]=useState({});
  const load=useCallback(async()=>{ if(!supabase||!ids) return; const {data}=await supabase.from("birthday_cheers").select("birthday_id,total").eq("year",year).in("birthday_id",ids.split(",")); if(data){const m={};data.forEach(r=>m[r.birthday_id]=Number(r.total));setCheers(m);} },[ids,year]);
  useEffect(()=>{ if(!supabase||!ids) return; load(); const offR=onRefresh(load); const ch=supabase.channel("casa-bday-cheers").on("postgres_changes",{event:"*",schema:"public",table:"birthday_cheers"},load).subscribe(); return()=>{offR(); supabase.removeChannel(ch);}; },[load,ids]);
  useEffect(()=>{ if(DEMO&&ids&&!Object.keys(cheers).length){const m={};ids.split(",").forEach((id,i)=>m[id]=12+i*5);setCheers(m);} },[ids]);
  const pending=useRef({}); const timer=useRef({});
  const cheer=id=>{ setCheers(c=>({...c,[id]:(c[id]||0)+1})); if(!supabase) return;
    pending.current[id]=(pending.current[id]||0)+1; clearTimeout(timer.current[id]);
    timer.current[id]=setTimeout(async()=>{ const n=Math.min(pending.current[id],20); pending.current[id]-=n; await supabase.rpc("cheer_birthday",{target:id,n}); },700); };
  return {cheers,cheer};
}
let _actx=null;
const audioCtx=()=>{ try{ if(!_actx){ const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return null; _actx=new AC(); } if(_actx.state==="suspended") _actx.resume(); return _actx; }catch{ return null; } };
function playPop(){ const a=audioCtx(); if(!a) return; const t=a.currentTime; const o=a.createOscillator(), g=a.createGain(); o.type="triangle"; o.frequency.setValueAtTime(900,t); o.frequency.exponentialRampToValueAtTime(180,t+.12); g.gain.setValueAtTime(.25,t); g.gain.exponentialRampToValueAtTime(.001,t+.15); o.connect(g).connect(a.destination); o.start(t); o.stop(t+.16); }
// "Happy Birthday to You" (domain publik)
const HBD=[[67,.75],[67,.25],[69,1],[67,1],[72,1],[71,2],[67,.75],[67,.25],[69,1],[67,1],[74,1],[72,2],[67,.75],[67,.25],[79,1],[76,1],[72,1],[71,1],[69,2],[77,.75],[77,.25],[76,1],[72,1],[74,1],[72,2.5]];
function playHappyBirthday(onEnd){
  const a=audioCtx(); if(!a){onEnd?.();return ()=>{};} const beat=.42; let t=a.currentTime+.08; const nodes=[];
  const master=a.createGain(); master.gain.value=.22; master.connect(a.destination);
  HBD.forEach(([m,d])=>{ const f=440*Math.pow(2,(m-69)/12); const o=a.createOscillator(), o2=a.createOscillator(), g=a.createGain(); o.type="triangle"; o2.type="sine"; o.frequency.value=f; o2.frequency.value=f*2; const dur=d*beat;
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.9,t+.02); g.gain.exponentialRampToValueAtTime(.25,t+Math.min(.25,dur*.6)); g.gain.exponentialRampToValueAtTime(.001,t+dur*.98);
    const g2=a.createGain(); g2.gain.value=.15; o.connect(g); o2.connect(g2).connect(g); g.connect(master); o.start(t); o2.start(t); o.stop(t+dur); o2.stop(t+dur); nodes.push(o,o2); t+=dur; });
  const id=setTimeout(()=>onEnd?.(),(t-a.currentTime)*1000);
  return ()=>{ clearTimeout(id); try{ master.gain.setTargetAtTime(0,a.currentTime,.05); nodes.forEach(n=>{try{n.stop(a.currentTime+.1);}catch{}}); }catch{} onEnd?.(); };
}
function useMicBlow(onBlow){
  const [state,setState]=useState("idle"); const ref=useRef({});
  const stop=useCallback(()=>{ const r=ref.current; cancelAnimationFrame(r.raf); r.stream?.getTracks().forEach(t=>t.stop()); ref.current={}; setState("idle"); },[]);
  useEffect(()=>stop,[stop]);
  const start=async()=>{
    if(state==="listening"){stop();return;}
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false}});
      const a=audioCtx(); const src=a.createMediaStreamSource(stream); const an=a.createAnalyser(); an.fftSize=512; src.connect(an);
      const buf=new Uint8Array(an.fftSize); let loud=0; ref.current={stream}; setState("listening");
      const tick=()=>{ an.getByteTimeDomainData(buf); let sum=0; for(let i=0;i<buf.length;i++){const v=(buf[i]-128)/128; sum+=v*v;} const rms=Math.sqrt(sum/buf.length);
        loud = rms>.18 ? loud+1 : Math.max(0,loud-1);
        if(loud>8){ stop(); onBlow(); return; }
        ref.current.raf=requestAnimationFrame(tick); };
      tick();
    }catch{ setState("denied"); setTimeout(()=>setState("idle"),3000); }
  };
  return {state,start};
}
const GIFTS=[
  "Makasih udah jadi bagian dari Casa. Tanpa kamu, voice nggak bakal serame ini.",
  "Semoga tahun ini lebih banyak hal baik yang datang tanpa harus dikejar.",
  "Kamu nggak harus selalu kuat. Casa selalu ada buat kamu.",
  "Semoga semua yang lagi kamu usahain pelan-pelan ketemu jalannya.",
  "Tetap jadi kamu yang sekarang. Itu udah cukup banget.",
  "Semoga hari ini kamu dikelilingi orang-orang yang sayang sama kamu.",
  "Umur nambah, mabar tetap jalan. Selamat ulang tahun!",
  "Semoga sehat terus, rezekinya lancar, dan tidurnya cukup.",
  "Satu tahun lagi buat bikin cerita bareng. Kita tunggu yang seru-seru.",
  "Jangan lupa istirahat. Kamu juga pantas dirayain, bukan cuma ngerayain orang lain.",
  "Semoga hal-hal kecil hari ini bikin kamu senyum.",
  "Kamu salah satu alasan Casa terasa kayak rumah.",
  "Semoga tahun ini kamu lebih sayang sama diri sendiri.",
  "Selamat bertambah umur. Semoga makin dewasa, tapi jangan berhenti receh."
];
function GiftBox({name,notes=[]}){
  const [stage,setStage]=useState("closed"); const [cur,setCur]=useState(null); const order=useRef([]); const pos=useRef(0); const seenDef=useRef([]);
  useEffect(()=>{ const ids=notes.map(n=>n.id); const fresh=ids.filter(id=>!order.current.includes(id)).sort(()=>Math.random()-.5); order.current=[...order.current,...fresh]; },[notes.map(n=>n.id).join(",")]);
  const nextItem=()=>{ if(pos.current<order.current.length){ const id=order.current[pos.current]; pos.current+=1; const n=notes.find(x=>x.id===id); if(n) return {from:n.author||"anonim",body:n.body,idx:pos.current,real:true}; }
    let pool=GIFTS.map((_,i)=>i).filter(i=>!seenDef.current.includes(i)); if(!pool.length){seenDef.current=[];pool=GIFTS.map((_,i)=>i);} const i=pool[Math.floor(Math.random()*pool.length)]; seenDef.current.push(i); return {from:"Casa 🐧",body:GIFTS[i],real:false}; };
  const open=()=>{ if(stage==="opening") return; setStage("opening"); playPop(); setTimeout(()=>{ setCur({...nextItem(),k:Date.now()}); setStage("open"); celebrate(.4); },stage==="open"?450:900); };
  const left=Math.max(0,order.current.length-pos.current);
  return <div className={`gift gift-${stage}`}>
    <button type="button" className="gift-box" onClick={open} aria-label="Buka kado pesan"><span className="gift-lid"><i/></span><span className="gift-body"><i/></span>{notes.length>0&&stage!=="open"&&<span className="gift-badge">{notes.length}</span>}</button>
    <div className="gift-text" aria-live="polite">{stage==="open"&&cur?<><small className="gift-to">💌 dari {cur.from} buat {name}</small><p className="gift-msg" key={cur.k}>“{cur.body}”</p><button type="button" className="text-link" onClick={open}>{left>0?`Buka pesan berikutnya (${left} lagi)`:"Buka pesan lain"} <RefreshCw size={13}/></button></>:<><b>{stage==="opening"?"Lagi dibuka…":notes.length?`Ada ${notes.length} pesan buat ${name}`:"Ada kado pesan"}</b><small>{notes.length?"Dari anak-anak Casa. Ketuk kotaknya buat buka satu per satu.":"Ketuk kotaknya. Isinya pesan dari Casa."}</small></>}</div>
  </div>;
}
function BirthdayCake({lit,onBlow}){
  return <button type="button" className={`cake${lit?"":" out"}`} onClick={onBlow} aria-label={lit?"Tiup lilinnya":"Nyalakan lagi lilinnya"}>
    <span className="candles">{[0,1,2].map(k=><span key={k} className="candle" style={{"--k":k}}><i className="flame"/><i className="smoke"/></span>)}</span>
    <span className="tier top"><i/></span><span className="tier bottom"><i/></span><span className="plate"/>
  </button>;
}
function BirthdayCelebration({list,big=false,onOpen,notes=[]}){
  const today=list.filter(b=>nextBday(b).days===0);
  const {cheers,cheer}=useBirthdayCheers(today);
  const [lit,setLit]=useState(true); const [singing,setSinging]=useState(false); const stopSong=useRef(null);
  const [sound,setSound]=useState(()=>{try{return localStorage.getItem("casa-bday-sound")!=="0";}catch{return true;}});
  useEffect(()=>{try{localStorage.setItem("casa-bday-sound",sound?"1":"0");}catch{}},[sound]);
  useEffect(()=>()=>stopSong.current?.(),[]);
  useEffect(()=>{ if(!today.length) return; const key=`casa-bday-party-${todayKey()}`; try{ if(sessionStorage.getItem(key)) return; sessionStorage.setItem(key,"1"); }catch{} const t=setTimeout(()=>celebrate(.6),900); return()=>clearTimeout(t); },[today.length]);
  const blowOut=()=>{ setLit(false); celebrate(1.3); today.forEach(b=>cheer(b.id)); if(sound){ stopSong.current?.(); setSinging(true); stopSong.current=playHappyBirthday(()=>setSinging(false)); } };
  const mic=useMicBlow(()=>{ if(lit) blowOut(); });
  if(!today.length) return null;
  const names=today.map(b=>b.name).join(", ").replace(/, ([^,]*)$/," & $1");
  const total=today.reduce((n,b)=>n+(cheers[b.id]||0),0);
  const tapCake=()=>{ if(lit) blowOut(); else { stopSong.current?.(); setLit(true); } };
  const party=()=>{ celebrate(.8); playPop(); today.forEach(b=>cheer(b.id)); };
  const sing=()=>{ if(singing){ stopSong.current?.(); return; } setSinging(true); stopSong.current=playHappyBirthday(()=>setSinging(false)); };
  return <div className={`bday-party glass${big?" big":""}${singing?" singing":""}`}>
    <span className="bunting" aria-hidden="true">{Array.from({length:14},(_,k)=><i key={k} style={{"--k":k}}/>)}</span>
    <div className="bp-stage">
      <BirthdayCake lit={lit} onBlow={tapCake}/>
      {singing&&<span className="notes" aria-hidden="true">{["♪","♫","♪","♬"].map((n,k)=><i key={k} style={{"--k":k}}>{n}</i>)}</span>}
    </div>
    <div className="bp-body">
      <span className="eyebrow">Hari ini ulang tahun</span>
      <h3>{names} <span className="hb-wave" aria-hidden="true">🎂</span></h3>
      <p>{lit?(mic.state==="listening"?"Tiup ke mic HP kamu sekarang… 🌬️":"Ketuk kuenya atau tiup lewat mic buat matiin lilin 🕯️"):"Yeay! Lilinnya udah ditiup 🎉 Ketuk kuenya buat nyalain lagi."}</p>
      <div className="bp-actions">
        <button type="button" className="button primary" onClick={party}>🎉 Rayain</button>
        {lit&&<button type="button" className={`chip-btn${mic.state==="listening"?" on":""}`} onClick={mic.start}>{mic.state==="listening"?"🎙️ Lagi dengerin… (stop)":mic.state==="denied"?"Mic nggak diizinkan":"🎤 Tiup pakai mic"}</button>}
        <button type="button" className={`chip-btn${singing?" on":""}`} onClick={sing}>{singing?"⏹ Stop lagu":"🎵 Nyanyiin"}</button>
        <button type="button" className="chip-btn icon" onClick={()=>setSound(v=>!v)} aria-label={sound?"Matikan suara":"Nyalakan suara"} title={sound?"Suara nyala":"Suara mati"}>{sound?"🔊":"🔇"}</button>
      </div>
      <small className="bp-count"><b key={total}>{total.toLocaleString("id-ID")}</b> kali dirayain hari ini</small>
      {onOpen&&<button type="button" className="text-link" onClick={onOpen}>Buka kado & lihat semua ultah <ArrowRight size={14}/></button>}
    </div>
    {big&&<GiftBox name={today.map(b=>b.name).join(" & ")} notes={notes}/>}
  </div>;
}
function BirthdayBanner({list,onOpen}){
  const isToday=list.some(b=>nextBday(b).days===0);
  if(isToday) return <BirthdayCelebration list={list} onOpen={onOpen}/>;
  const soon=list.map(b=>({...b,...nextBday(b)})).filter(b=>b.days>0&&b.days<=7).sort((a,b)=>a.days-b.days);
  if(!soon.length) return null;
  const b=soon[0];
  return <button type="button" className="bday-banner glass soon" onClick={onOpen}><span className="bday-cake" aria-hidden="true">🎈</span><div><span className="eyebrow">Sebentar lagi</span><h3>{b.name} ulang tahun {b.days===1?"besok":`${b.days} hari lagi`}</h3><p>{b.date.getDate()} {BULAN[b.date.getMonth()]}{soon.length>1?` · ${soon.length-1} lainnya minggu ini`:""}</p></div><ChevronRight size={18}/></button>;
}
const DEMO_NOTES=["Selamat ulang tahun! Makasih udah selalu bikin voice rame 🐧","HBD! Semoga tahun ini lebih banyak ketawanya","Happy birthday, jangan lupa traktir mabar wkwk","Semoga sehat terus dan semua rencananya lancar ♡"];
function useBirthdayNotes(birthdays,notify){
  const [counts,setCounts]=useState({}); const [notes,setNotes]=useState([]);
  const todayIds=useMemo(()=>birthdays.filter(b=>nextBday(b).days===0).map(b=>b.id),[birthdays]);
  const year=new Date().getFullYear();
  const load=useCallback(async()=>{
    if(DEMO){ return; }
    if(!supabase) return;
    const {data:c}=await supabase.rpc("birthday_note_counts"); if(c){const m={};c.forEach(r=>m[`${r.birthday_id}-${r.year}`]=Number(r.total));setCounts(m);}
    if(todayIds.length){ const {data}=await supabase.from("birthday_notes").select("*").in("birthday_id",todayIds).eq("year",year).order("created_at"); if(data) setNotes(data); } else setNotes([]);
  },[todayIds.join(","),year]);
  useEffect(()=>{ load(); if(!supabase) return; const offR=onRefresh(load); const ch=supabase.channel("casa-bday-notes").on("postgres_changes",{event:"*",schema:"public",table:"birthday_notes"},load).subscribe(); return()=>{offR(); supabase.removeChannel(ch);}; },[load]);
  useEffect(()=>{ if(!DEMO||!todayIds.length||notes.length) return; const seed=DEMO_NOTES.map((body,i)=>({id:`dn${i}`,birthday_id:todayIds[0],year,body,author:i===1?"Contoh Bebek":null,created_at:new Date().toISOString()})); setNotes(seed); setCounts(c=>({...c,[`${todayIds[0]}-${year}`]:seed.length})); },[todayIds.join(",")]);
  const add=async(b,body,author)=>{
    const text=body.trim(); if(!text) return false; const name=(author||"").trim().slice(0,40)||null;
    const y=nextBday(b).date.getFullYear(); const key=`${b.id}-${y}`;
    try{const last=Number(localStorage.getItem("casa-bday-note")||0); if(Date.now()-last<20000){notify("Tunggu sebentar sebelum kirim lagi ya.");return false;}}catch{}
    if(DEMO||!supabase){ setCounts(c=>({...c,[key]:(c[key]||0)+1})); if(nextBday(b).days===0) setNotes(n=>[...n,{id:`l${Date.now()}`,birthday_id:b.id,year:y,body:text,author:name,created_at:new Date().toISOString()}]); }
    else { const {error}=await supabase.from("birthday_notes").insert({birthday_id:b.id,year:y,body:text,author:name}); if(error){notify(/birthday_notes/.test(error.message)?"Kotak pesan belum aktif. Admin perlu menjalankan add_birthdays.sql versi baru.":"Pesan belum terkirim: "+error.message);return false;} load(); }
    try{localStorage.setItem("casa-bday-note",String(Date.now()));}catch{}
    return true;
  };
  const countFor=b=>counts[`${b.id}-${nextBday(b).date.getFullYear()}`]||0;
  return {notes,add,countFor};
}
function BirthdayNoteForm({list,onSend,countFor}){
  const sorted=useMemo(()=>list.map(b=>({...b,...nextBday(b)})).sort((a,b)=>a.days-b.days),[list]);
  const [to,setTo]=useState(""); const [text,setText]=useState(""); const [busy,setBusy]=useState(false); const [done,setDone]=useState("");
  const [named,setNamed]=useState(()=>{try{return localStorage.getItem("casa-comment-named")==="1";}catch{return false;}});
  const [name,setName]=useState(()=>{try{return localStorage.getItem("casa-comment-name")||"";}catch{return "";}});
  useEffect(()=>{try{localStorage.setItem("casa-comment-named",named?"1":"0");localStorage.setItem("casa-comment-name",name);}catch{}},[named,name]);
  useEffect(()=>{ if(!to&&sorted[0]) setTo(sorted[0].id); },[sorted.length]);
  const target=sorted.find(b=>b.id===to);
  const submit=async e=>{e.preventDefault(); if(!target||busy) return; setBusy(true); const ok=await onSend(target,text,named?name:""); setBusy(false); if(ok){ setText(""); setDone(target.days===0?`Terkirim! Pesanmu udah bisa dibuka ${target.name} sekarang 🎁`:`Terkirim! Pesanmu disimpan dan baru kebuka pas ulang tahun ${target.name} (${target.date.getDate()} ${BULAN[target.date.getMonth()]}).`); setTimeout(()=>setDone(""),6000);} };
  if(!sorted.length) return null;
  return <form className="note-box glass" onSubmit={submit}>
    <div className="bday-req-head"><span className="bday-cake" aria-hidden="true">💌</span><div><h3>Titip pesan ulang tahun</h3><p>Pilih orangnya, tulis pesanmu. Pesannya dirahasiakan dan baru kebuka di hari ulang tahunnya, di dalam kado.</p></div></div>
    <label className="nb-to"><span>Buat</span><select value={to} onChange={e=>setTo(e.target.value)} aria-label="Penerima pesan">{sorted.map(b=><option key={b.id} value={b.id}>{b.name} · {b.days===0?"hari ini 🎂":`${b.date.getDate()} ${BULAN[b.date.getMonth()].slice(0,3)} (${b.days} hari lagi)`}</option>)}</select></label>
    {target&&<small className="nb-count">{countFor(target)?`💌 ${countFor(target)} pesan udah nunggu buat ${target.name}`:`Belum ada pesan buat ${target.name}. Jadi yang pertama, yuk.`}</small>}
    <textarea value={text} onChange={e=>setText(e.target.value)} maxLength={400} placeholder={target?`Tulis pesan buat ${target.name}…`:"Tulis pesan…"} aria-label="Isi pesan" required/>
    <div className="wc-who" role="radiogroup" aria-label="Kirim sebagai"><button type="button" role="radio" aria-checked={!named} className={!named?"on":""} onClick={()=>setNamed(false)}>🙈 Anonim</button><button type="button" role="radio" aria-checked={named} className={named?"on":""} onClick={()=>setNamed(true)}>✍️ Pakai nama</button>{named&&<input className="wc-name" value={name} onChange={e=>setName(e.target.value)} maxLength={40} placeholder="Nama kamu" aria-label="Nama kamu"/>}</div>
    <div className="nb-foot"><small>{text.length}/400</small><button className="button primary" disabled={busy||!text.trim()||(named&&!name.trim())}><Send size={15}/> Titip pesan</button></div>
    {done&&<p className="nb-done" role="status">{done}</p>}
  </form>;
}
function BirthdayRequestForm({onSubmit}){
  const [name,setName]=useState(""); const [day,setDay]=useState(""); const [month,setMonth]=useState(""); const [busy,setBusy]=useState(false); const [sent,setSent]=useState(false);
  const submit=async e=>{e.preventDefault(); if(busy) return; setBusy(true); const ok=await onSubmit({name:name.trim(),day:Number(day),month:Number(month)}); setBusy(false); if(ok){setSent(true);setName("");setDay("");setMonth("");}};
  if(sent) return <div className="bday-req glass sent"><span className="bday-cake" aria-hidden="true">💌</span><div><h3>Makasih, udah terkirim!</h3><p>Admin bakal cek dulu. Kalau sudah dicek, namamu muncul di daftar.</p><button type="button" className="text-link" onClick={()=>setSent(false)}>Kirim punya orang lain <ArrowRight size={14}/></button></div></div>;
  return <form className="bday-req glass" onSubmit={submit}>
    <div className="bday-req-head"><span className="bday-cake" aria-hidden="true">🎈</span><div><h3>Ultahmu belum ada?</h3><p>Kirim nama dan tanggal lahirmu di sini. Admin cek dulu sebelum masuk daftar.</p></div></div>
    <div className="bday-req-fields">
      <input value={name} onChange={e=>setName(e.target.value)} maxLength={40} placeholder="Nama panggilan di Casa" aria-label="Nama" required/>
      <select value={day} onChange={e=>setDay(e.target.value)} required aria-label="Tanggal"><option value="">Tgl</option>{Array.from({length:31},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}</select>
      <select value={month} onChange={e=>setMonth(e.target.value)} required aria-label="Bulan"><option value="">Bulan</option>{BULAN.map((b,i)=><option key={b} value={i+1}>{b}</option>)}</select>
      <button className="button primary" disabled={busy||!name.trim()||!day||!month}><Send size={15}/> Kirim</button>
    </div>
    <small className="subtle">Cukup tanggal dan bulan, tahun lahir nggak perlu.</small>
  </form>;
}
function BirthdayPage({list,onRequest,notesApi}){
  const now=new Date(); const curMonth=now.getMonth()+1;
  const withNext=list.map(b=>({...b,...nextBday(b)})).sort((a,b)=>a.days-b.days);
  const today=withNext.filter(b=>b.days===0); const upcoming=withNext.filter(b=>b.days>0);
  const next=upcoming[0];
  const byMonth=Array.from({length:12},(_,i)=>list.filter(b=>b.month===i+1).sort((a,b)=>a.day-b.day));
  const order=Array.from({length:12},(_,i)=>((curMonth-1+i)%12)+1);
  return <>
    <PageTitle eyebrow="CASA BIRTHDAYS" title="Birthdays 🎂" subtitle="Biar nggak ada yang kelewat dirayain."/>
    {today.length>0&&<BirthdayCelebration list={list} big notes={notesApi.notes}/>}
    <div className="bday-top">
      {next&&<div className="bday-hero glass"><span className="eyebrow">Berikutnya</span><h2>{next.name}</h2><p className="bday-when"><b>{next.days===1?"Besok":`${next.days} hari lagi`}</b> · {next.date.getDate()} {BULAN[next.date.getMonth()]}</p>{upcoming.length>1&&<ul className="bday-next">{upcoming.slice(1,4).map(b=><li key={b.id}><span>{b.name}</span><small>{b.date.getDate()} {BULAN[b.date.getMonth()].slice(0,3)} · {b.days} hari</small></li>)}</ul>}</div>}
      {!list.length&&<div className="bday-hero glass"><span className="bday-cake big" aria-hidden="true">🎈</span><h2>Belum ada data</h2><p>Tanggal ulang tahun anak Casa belum dimasukkan.</p></div>}
    </div>
    <div className="bday-months">{order.map(m=><div key={m} className={`bday-month glass${m===curMonth?" now":""}`}><div className="bm-head"><b>{BULAN[m-1]}</b>{m===curMonth&&<small>bulan ini</small>}</div>{byMonth[m-1].length?<ul>{byMonth[m-1].map(b=>{const d=nextBday(b).days;return <li key={b.id} className={d===0?"is-today":""}><span className="bm-day">{b.day}</span><span className="bm-name">{b.name}</span>{notesApi.countFor(b)>0&&<span className="bm-notes" title="pesan yang nunggu dibuka">💌{notesApi.countFor(b)}</span>}{d===0&&<span aria-label="hari ini">🎂</span>}</li>;})}</ul>:<p className="bm-empty">—</p>}</div>)}</div>
    <BirthdayNoteForm list={list} onSend={notesApi.add} countFor={notesApi.countFor}/>
    <BirthdayRequestForm onSubmit={onRequest}/>
  </>;
}
function CalendarView({events,timeline,birthdays=[]}){
  const today=new Date(); const todayKey=ymd(today);
  const [month,setMonth]=useState(()=>new Date(today.getFullYear(),today.getMonth(),1));
  const [picked,setPicked]=useState(todayKey);
  const start=new Date(`${SERVER_START}T00:00:00`);
  const itemsFor=useMemo(()=>{
    const map={};
    const add=(key,item)=>{(map[key]=map[key]||[]).push(item);};
    events.forEach(e=>add(e.event_date,{kind:"event",title:e.title,sub:e.schedule||e.description}));
    timeline.forEach(t=>add(t.event_date,{kind:"milestone",title:t.title,sub:t.description}));
    for(let y=start.getFullYear()+1;y<=today.getFullYear()+2;y++) add(ymd(new Date(y,start.getMonth(),start.getDate())),{kind:"anniv",title:`Hari jadi ke-${y-start.getFullYear()}`,sub:"Hari jadi kita ♡"});
    for(let y=today.getFullYear()-1;y<=today.getFullYear()+2;y++) birthdays.forEach(b=>add(ymd(bdayIn(b,y)),{kind:"bday",title:`Ulang tahun ${b.name} 🎂`,sub:"Ayo rayain bareng 🎉"}));
    return map;
  },[events,timeline,birthdays]);
  const first=(month.getDay()+6)%7; const days=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
  const cells=[...Array(first).fill(null),...Array.from({length:days},(_,i)=>new Date(month.getFullYear(),month.getMonth(),i+1))];
  while(cells.length%7) cells.push(null);
  const shift=n=>setMonth(m=>new Date(m.getFullYear(),m.getMonth()+n,1));
  const monthItems=Object.entries(itemsFor).filter(([k])=>k.startsWith(ymd(month).slice(0,7))).sort(([a],[b])=>a.localeCompare(b));
  const pickedItems=itemsFor[picked]||[];
  const label=month.toLocaleDateString("id-ID",{month:"long",year:"numeric"});
  return <div className="cal-wrap">
    <div className="cal">
      <div className="cal-head">
        <button type="button" className="cal-nav" onClick={()=>shift(-1)} aria-label="Bulan sebelumnya"><ChevronRight size={18} style={{transform:"rotate(180deg)"}}/></button>
        <b key={label} className="cal-title">{label}</b>
        <button type="button" className="cal-nav" onClick={()=>shift(1)} aria-label="Bulan berikutnya"><ChevronRight size={18}/></button>
      </div>
      <div className="cal-grid cal-dow">{HARI.map(h=><span key={h}>{h}</span>)}</div>
      <div className="cal-grid" key={ymd(month)}>{cells.map((d,i)=>{ if(!d) return <span key={i} className="cal-empty"/>; const k=ymd(d); const its=itemsFor[k]||[];
        return <button type="button" key={k} className={`cal-day${k===todayKey?" today":""}${k===picked?" picked":""}${its.length?" has":""}${its.some(x=>x.kind==="anniv")?" anniv":""}`} onClick={()=>setPicked(k)} aria-label={`${d.getDate()} ${label}${its.length?`, ${its.length} kegiatan`:""}`}>
          <span>{d.getDate()}</span>{its.length>0&&<em className="cal-dots">{its.slice(0,3).map((x,n)=><i key={n} className={`dot-${x.kind}`}/>)}</em>}
        </button>;})}</div>
      <div className="cal-legend"><span><i className="dot-event"/>Event</span><span><i className="dot-milestone"/>Momen</span><span><i className="dot-anniv"/>Hari jadi</span><span><i className="dot-bday"/>Ultah</span>{(month.getMonth()!==today.getMonth()||month.getFullYear()!==today.getFullYear())&&<button type="button" className="chip" onClick={()=>{setMonth(new Date(today.getFullYear(),today.getMonth(),1));setPicked(todayKey);}}>Hari ini</button>}</div>
    </div>
    <aside className="cal-side">
      <div className="cal-picked" key={picked}>
        <small>{new Date(`${picked}T00:00:00`).toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</small>
        {pickedItems.length? pickedItems.map((x,n)=><div key={n} className={`cal-item item-${x.kind}`}><b>{x.title}</b>{x.sub&&<span>{x.sub}</span>}</div>) : <p className="subtle">Tidak ada kegiatan di tanggal ini.</p>}
      </div>
      <div className="cal-month">
        <h4>Bulan ini</h4>
        {monthItems.length? monthItems.map(([k,its])=>its.map((x,n)=><button type="button" key={k+n} className="cal-row" onClick={()=>setPicked(k)}><span className="cal-row-date">{Number(k.slice(8))}</span><span><b>{x.title}</b><small className={`kind-${x.kind}`}>{x.kind==="event"?"Event":x.kind==="anniv"?"Hari jadi":x.kind==="bday"?"Ultah":"Momen"}</small></span></button>)) : <p className="subtle">Belum ada agenda di bulan ini.</p>}
      </div>
    </aside>
  </div>;
}

// ── Kotak Saran ──
const SUGGEST_CATS=[
  ["fitur","Fitur baru",Sparkles,"Halaman atau fitur yang belum ada","Contoh: tambahin halaman playlist karaoke…"],
  ["tampilan","Tampilan",Palette,"Warna, tata letak, animasi","Contoh: tombolnya kekecilan di HP…"],
  ["bug","Ada yang error",Bug,"Sesuatu yang nggak jalan","Contoh: video di halaman archive nggak mau keputer…"],
  ["lainnya","Lainnya",Lightbulb,"Apa pun di luar itu","Tulis apa aja yang kepikiran…"]
];
const SUGGEST_IDEAS={
  fitur:["Playlist karaoke","Galeri meme","Jadwal mabar","Profil warga"],
  tampilan:["Mode gelap","Huruf lebih besar","Lebih banyak warna"],
  bug:["Di HP","Di laptop","Saat upload"],
  lainnya:["Makasih adminnn","Semangat terus"]
};

// ── Future Letters ──
function CapsuleCountdown({target}){
  const now=useNow(); const diff=Math.max(0,target.getTime()-now);
  const d=Math.floor(diff/86400000),h=Math.floor(diff/3600000)%24,m=Math.floor(diff/60000)%60,sec=Math.floor(diff/1000)%60;
  return <div className="clock capsule-clock">{[["hari",d,1],["jam",h,2],["menit",m,2],["detik",sec,2]].map(([l,v,p])=><div className="clock-unit" key={l}><Digits value={v} pad={p}/><small>{l}</small></div>)}</div>;
}

function CountUp({value}){
  const [n,setN]=useState(0);
  useEffect(()=>{let raf,start;const dur=1100;const tick=t=>{if(!start)start=t;const p=Math.min(1,(t-start)/dur);setN(Math.round(value*(1-Math.pow(1-p,3))));if(p<1)raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);},[value]);
  return <>{n.toLocaleString("id-ID")}</>;
}

// ── Video dari link: YouTube atau X (Twitter) ──
function parseVideoLink(raw){
  const text=(raw||"").trim(); if(!text) return null;
  let u; try{u=new URL(/^https?:\/\//i.test(text)?text:`https://${text}`);}catch{return null;}
  const host=u.hostname.replace(/^www\.|^m\.|^mobile\./,"");
  const ytId=(id)=>/^[\w-]{11}$/.test(id||"")?id:null;
  if(host==="youtu.be"){const id=ytId(u.pathname.split("/")[1]);if(id)return{source:"youtube",id,url:`https://www.youtube.com/watch?v=${id}`};}
  if(host==="youtube.com"||host==="music.youtube.com"){
    const parts=u.pathname.split("/").filter(Boolean);
    const id=ytId(u.searchParams.get("v"))||(["shorts","embed","live","v"].includes(parts[0])?ytId(parts[1]):null);
    if(id) return {source:"youtube",id,url:`https://www.youtube.com/watch?v=${id}`};
  }
  if(host==="x.com"||host==="twitter.com"){
    const m=u.pathname.match(/^\/([A-Za-z0-9_]{1,15})\/status(?:es)?\/(\d+)/);
    if(m) return {source:"x",id:m[2],url:`https://twitter.com/${m[1]}/status/${m[2]}`};
  }
  return null;
}
let xScriptPromise=null;
function loadXScript(){
  if(window.twttr?.widgets) return Promise.resolve(window.twttr);
  if(!xScriptPromise) xScriptPromise=new Promise((resolve,reject)=>{const sc=document.createElement("script");sc.src="https://platform.twitter.com/widgets.js";sc.async=true;sc.onload=()=>resolve(window.twttr);sc.onerror=reject;document.body.appendChild(sc);});
  return xScriptPromise;
}
function XEmbed({url,title}){
  const ref=useRef(null); const [state,setState]=useState("loading");
  useEffect(()=>{
    let alive=true; setState("loading");
    const timer=setTimeout(()=>{if(alive)setState(s=>s==="loading"?"failed":s);},8000);
    loadXScript().then(tw=>tw?.widgets?.load(ref.current)).then(()=>{if(alive&&ref.current?.querySelector("iframe"))setState("ready");}).catch(()=>alive&&setState("failed"));
    return()=>{alive=false;clearTimeout(timer);};
  },[url]);
  return <div className={`x-embed ${state}`}>
    {state!=="failed"&&<div ref={ref} className="x-holder"><blockquote className="twitter-tweet" data-dnt="true" data-conversation="none" data-theme="light" data-align="center"><a href={url}>{title||"Video"}</a></blockquote></div>}
    {state!=="ready"&&<a className={`video-facade x ${state}`} href={url} target="_blank" rel="noopener noreferrer" aria-label={`Tonton ${title||"video"} di X`}>
      <span className="facade-glow"/>
      <span className="play-ring">{state==="loading"?<span className="spinner light"/>:<Play size={26} fill="currentColor"/>}</span>
      <span className="facade-text"><b>{state==="loading"?"Memuat video…":"Tonton di X"}</b><small>{state==="loading"?"Sebentar ya ♡":"Videonya tersimpan di postingan X · ketuk untuk membuka"}</small></span>
      <span className="facade-badge"><ExternalLink size={12}/> x.com</span>
    </a>}
  </div>;
}
function YouTubeEmbed({id,title}){
  const [play,setPlay]=useState(false); const [thumbOk,setThumbOk]=useState(true);
  if(play) return <div className="yt-embed"><iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`} title={title||"Video YouTube"} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/></div>;
  return <button type="button" className="video-facade yt" onClick={()=>setPlay(true)} aria-label={`Putar ${title||"video"}`}>
    {thumbOk&&<img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" onError={()=>setThumbOk(false)}/>}
    <span className="facade-glow"/>
    <span className="play-ring"><Play size={26} fill="currentColor"/></span>
    {!thumbOk&&<span className="facade-text"><b>Putar video</b><small>dari YouTube</small></span>}
    <span className="facade-badge"><Play size={11} fill="currentColor"/> YouTube</span>
  </button>;
}
function VideoPlayer({video}){
  const link = video.source && video.source!=="file" ? parseVideoLink(video.video_url) : null;
  if(link?.source==="youtube") return <YouTubeEmbed id={link.id} title={video.title}/>;
  if(link?.source==="x") return <XEmbed url={link.url} title={video.title}/>;
  return <video src={video.video_url} controls preload="metadata" playsInline/>;
}

function daysBetween(a,b){ return Math.max(0, Math.floor((b-a)/86400000)); }
function dateLabel(value){ return value ? new Date(value).toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"}) : ""; }
function nextAnniversary(){
  const start = new Date(`${SERVER_START}T00:00:00`);
  const now = new Date();
  let year = now.getFullYear();
  let next = new Date(year, start.getMonth(), start.getDate());
  if (next < new Date(now.getFullYear(),now.getMonth(),now.getDate())) next = new Date(year+1,start.getMonth(),start.getDate());
  return next;
}

function App(){
  const [page,setPage] = useState("home");
  const [mobileOpen,setMobileOpen] = useState(false);
  const [wishes,setWishes] = useState([]);
  const [memories,setMemories] = useState(seedMemories);
  const [videos,setVideos] = useState([]);
  const [events,setEvents] = useState(DEMO ? [
    {id:"de1",title:"Movie night bareng",description:"Nonton film pilihan voting di voice channel.",event_date:daysAhead(5),schedule:"20.00 WITA · Voice #bioskop"},
    {id:"de2",title:"Game tournament kecil-kecilan",description:"Main bareng, hadiahnya role spesial.",event_date:daysAgo(20).slice(0,10),schedule:""}] : []);
  const [timeline,setTimeline] = useState([{id:"origin",title:"Awal kita di Discord Casa",description:"Hari pertama perjalanan kita dimulai.",event_date:SERVER_START,kind:"milestone"}]);
  const [wishText,setWishText] = useState("");
  const [birthdays,setBirthdays] = useState(DEMO?DEMO_BDAYS:[]);
  const bdayNames = useMemo(()=>birthdays.filter(b=>nextBday(b).days===0).map(b=>b.name),[birthdays]);
  useEffect(()=>{ document.documentElement.classList.toggle("bday",bdayNames.length>0); },[bdayNames.length]);
  const [capsuleStats,setCapsuleStats] = useState({sealed:0,opened:0});
  const [openedCapsules,setOpenedCapsules] = useState([]);
  const [capsuleText,setCapsuleText] = useState("");
  const [justSealed,setJustSealed] = useState(false);
  const [demoCapsules,setDemoCapsules] = useState([]);
  const [demoPeek,setDemoPeek] = useState(false);
  const [wishSort,setWishSort] = useState("new");
  const [shuffleSeed,setShuffleSeed] = useState(0);
  const [expandedWishes,setExpandedWishes] = useState({});
  const [readingId,setReadingId] = useState(null);
  const {night,pref:themePref,setPref:setThemePref} = useNight();
  const mainRef = useRef(null);
  useSmoothScroll();
  useScrollReveal(mainRef,page);
  const stickers = useStickers(page,birthdays); const [eggOpen,setEggOpen]=useState(false);
  const cycleTheme = () => { const next=themePref==="auto"?"night":themePref==="night"?"day":"auto"; setThemePref(next); notify(next==="auto"?"Mode otomatis: malam mulai jam 7 malam 🌗":next==="night"?"Mode malam nyala 🌙":"Mode siang nyala ☀️"); };
  const secretTap = useEasterEgg();
  const toggleWish = id => setReadingId(id);
  const closeReader = useCallback(()=>setReadingId(null),[]);
  const closeGallery = useCallback(()=>setGalleryIdx(null),[]);
  const showWish = w => { setExpandedWishes(x=>({...x,[w.id]:true})); setTimeout(()=>document.getElementById(`wish-${w.id}`)?.scrollIntoView({behavior:"smooth",block:"center"}),60); };
  useEffect(()=>{ if(!DEMO) return; import("./data/wishes-1000jam.json").then(m=>{
    const seeded=(m.default||[]).map((w,i)=>({id:`form-${i}`,likes:0,...w}));
    setWishes(cur=>[...cur,...seeded].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)));
  }); },[]);
  const [journeyTab,setJourneyTab] = useState("calendar");
  const [suggestText,setSuggestText] = useState("");
  const [suggestCat,setSuggestCat] = useState("fitur");
  const [suggestSent,setSuggestSent] = useState(false);
  const [suggestions,setSuggestions] = useState([]);
  const [adminTab,setAdminTabRaw] = useState(()=>{try{return localStorage.getItem("casa-admin-tab")||"home";}catch{return "home";}});
  const setAdminTab = t => { setAdminTabRaw(t); try{localStorage.setItem("casa-admin-tab",t);}catch{} };
  const [bdayRequests,setBdayRequests] = useState(DEMO?[{id:"r1",name:"Contoh Natt",day:8,month:3,created_at:new Date().toISOString()}]:[]);
  const [search,setSearch] = useState("");
  const [toast,setToast] = useState("");
  const [session,setSession] = useState(null);
  const [isAdmin,setIsAdmin] = useState(false);
  useTrackVisit(page,isAdmin);
  useEffect(()=>{ if(DEMO) setIsAdmin(Boolean(session)); },[session]);
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [musicOn,setMusicOn] = useState(false);
  const [spotifyUrl,setSpotifyUrl] = useState(SPOTIFY_DEFAULT);
  const [spotifyInput,setSpotifyInput] = useState("");
  const [playerState,setPlayerState] = useState("closed"); // closed | open | mini
  const playlists = parsePlaylists(spotifyUrl);
  const [plIndex,setPlIndex] = useState(0);
  const spotifySrc = playlists[Math.min(plIndex,playlists.length-1)]?.src || "";
  const [logoStory,setLogoStory]=useState(""); const [logoCredit,setLogoCredit]=useState(""); const [storyInput,setStoryInput]=useState(""); const [creditInput,setCreditInput]=useState("");
  const [gamesText,setGamesText] = useState("");
  const [gamesInput,setGamesInput] = useState("");
  const gamesList = gamesText.split(/[\n,]/).map(x=>x.trim()).filter(Boolean).slice(0,12);
  const [busy,setBusy] = useState(false);
  const [randomMemory,setRandomMemory] = useState(null);
  const EMPTY_FORM = {title:"",description:"",date:"",category:""};
  const [forms,setForms] = useState({});
  const F = key => forms[key] || EMPTY_FORM;
  const setF = (key,patch) => setForms(all=>({...all,[key]:{...(all[key]||EMPTY_FORM),...patch}}));
  const resetF = key => setForms(all=>({...all,[key]:EMPTY_FORM}));
  const [uploadFiles,setUploadFiles] = useState({});
  const [memFiles,setMemFiles] = useState([]);
  const [uploadProgress,setUploadProgress] = useState("");
  const [galleryIdx,setGalleryIdx] = useState(null);
  const [videoMode,setVideoMode] = useState("file");
  const [videoLink,setVideoLink] = useState("");
  const detectedLink = useMemo(()=>parseVideoLink(videoLink),[videoLink]);

  const [toastKey,setToastKey] = useState(0);
  const [scrolled,setScrolled] = useState(false);
  const notify = (message) => { setToast(message); setToastKey(k=>k+1); window.clearTimeout(notify.t); notify.t = window.setTimeout(()=>setToast(""),3500); };
  const wishComments = useWishComments(wishes,notify);
  const stickerReacts = useStickerReacts(notify);
  const bdayNotes = useBirthdayNotes(birthdays,notify);
  useEffect(()=>{const onScroll=()=>setScrolled(window.scrollY>8);window.addEventListener("scroll",onScroll,{passive:true});return()=>{window.removeEventListener("scroll",onScroll);};},[]);
  const serverDays = daysBetween(new Date(`${SERVER_START}T00:00:00`), new Date());
  const anniversary = nextAnniversary();
  const daysToAnniversary = daysBetween(new Date(), anniversary);

  useEffect(()=>{
    if(!supabase) return;
    supabase.auth.getSession().then(({data})=>setSession(data.session));
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event,newSession)=>setSession(newSession));
    return ()=>subscription.unsubscribe();
  },[]);

  useEffect(()=>{
    if(!supabase) return;
    refreshAll();
    const channel = supabase.channel("our-little-space-live")
      .on("postgres_changes",{event:"*",schema:"public",table:"wishes"},loadWishes)
      .on("postgres_changes",{event:"*",schema:"public",table:"memories"},loadMemories)
      .on("postgres_changes",{event:"*",schema:"public",table:"videos"},loadVideos)
      .on("postgres_changes",{event:"*",schema:"public",table:"events"},loadEvents)
      .on("postgres_changes",{event:"*",schema:"public",table:"birthdays"},loadBirthdays)
      .on("postgres_changes",{event:"*",schema:"public",table:"timeline"},loadTimeline)
      .subscribe(st=>{ rtLive.ok=st==="SUBSCRIBED"; });
    const offR=onRefresh(refreshAll);
    return ()=>{offR(); supabase.removeChannel(channel);};
  },[]);

  useEffect(()=>{
    if(DEMO) return;
    if(!supabase || !session){setIsAdmin(false);return;}
    supabase.from("admins").select("user_id").eq("user_id",session.user.id).maybeSingle()
      .then(({data})=>setIsAdmin(Boolean(data)));
  },[session]);

  async function refreshAll(){ await Promise.all([loadWishes(),loadMemories(),loadVideos(),loadEvents(),loadTimeline(),loadCapsules(),loadSettings(),loadBirthdays()]); }
  async function loadSettings(){
    const {data,error}=await supabase.from("site_settings").select("key,value");
    if(error||!data) return;
    const get=k=>data.find(r=>r.key===k)?.value;
    if(get("spotify_url")) setSpotifyUrl(get("spotify_url"));
    if(get("games")!=null) setGamesText(get("games"));
    if(get("logo_story")) setLogoStory(get("logo_story"));
    if(get("logo_credit")) setLogoCredit(get("logo_credit"));
  }
  async function saveSetting(key,value,done){
    if(DEMO){done(value);notify("Tersimpan (demo).");return;}
    if(!supabase||!isAdmin){notify("Pastikan login sebagai admin.");return;}
    const {error}=await supabase.from("site_settings").upsert({key,value,updated_at:new Date().toISOString()});
    if(error){notify(`Gagal menyimpan: ${error.message}`);return;}
    done(value);notify("Tersimpan ♡");
  }
  async function saveSpotify(e){
    e.preventDefault();
    const url=spotifyInput.trim();
    if(url && parsePlaylists(url).length!==url.split(/\n+/).filter(x=>x.trim()).length){notify("Ada link yang belum dikenali. Salin dari Spotify: Bagikan → Salin link.");return;}
    if(DEMO){setSpotifyUrl(url);setSpotifyInput("");notify(url?"Playlist disimpan (demo).":"Pemutar musik dimatikan (demo).");return;}
    if(!supabase||!isAdmin){notify("Pastikan login sebagai admin.");return;}
    const {error}=await supabase.from("site_settings").upsert({key:"spotify_url",value:url,updated_at:new Date().toISOString()});
    if(error){notify(`Gagal menyimpan: ${error.message}`);return;}
    setSpotifyUrl(url);setSpotifyInput("");setPlIndex(0);notify(url?"Playlist Spotify disimpan ♡":"Pemutar musik dimatikan.");
  }
  async function loadCapsules(){
    const {data}=await supabase.rpc("capsule_stats"); if(data) setCapsuleStats(data);
    const r=await supabase.from("capsules").select("id,body,created_at,open_at").order("created_at",{ascending:true});
    if(!r.error) setOpenedCapsules(r.data||[]);
  }
  async function sealCapsule(e){
    e.preventDefault();
    const body=capsuleText.trim(); if(!body) return;
    if(DEMO){ setDemoCapsules(c=>[...c,{id:demoId(),body,created_at:new Date().toISOString()}]); }
    else {
      if(!supabase){notify("Hubungkan database terlebih dahulu.");return;}
      const {error}=await supabase.from("capsules").insert({body});
      if(error){notify("Surat gagal dikirim. Coba lagi.");return;}
      loadCapsules();
    }
    setCapsuleText(""); setJustSealed(true); setTimeout(()=>setJustSealed(false),2600);
    notify("Suratmu tersimpan. Nanti dibuka bareng-bareng ♡");
  }
  async function loadWishes(){
    const {data,error}=await supabase.from("wishes").select("id,body,created_at,likes").eq("approved",true).order("created_at",{ascending:false}).limit(100);
    if(error){console.error("Supabase:",error);return;}
    setWishes(data||[]);
  }
  async function loadMemories(){
    const {data,error}=await supabase.from("memories").select("*").order("created_at",{ascending:false});
    if(!error && data) setMemories([...data].sort((a,b)=>new Date(memDate(b))-new Date(memDate(a))));
  }
  async function loadVideos(){
    const {data,error}=await supabase.from("videos").select("*").order("created_at",{ascending:false});
    if(!error) setVideos(data||[]);
  }
  async function loadBirthdays(){
    const {data,error}=await supabase.from("birthdays").select("*").order("month").order("day");
    if(!error) setBirthdays(data||[]);
  }
  async function loadEvents(){
    const {data,error}=await supabase.from("events").select("*").order("event_date",{ascending:true});
    if(!error) setEvents(data||[]);
  }
  async function loadTimeline(){
    const {data,error}=await supabase.from("timeline").select("*").order("event_date",{ascending:true});
    if(!error && data?.length) setTimeline(data);
  }

  async function submitWish(e){
    e.preventDefault();
    if(!wishText.trim()) return;
    if(DEMO){setWishes(w=>[{id:demoId(),body:wishText.trim(),likes:0,created_at:new Date().toISOString()},...w]);setWishText("");notify("Wish kamu sudah dikirim secara anonim ♡");return;}
    if(!supabase){notify("Website belum terhubung ke Supabase. Isi konfigurasi terlebih dahulu.");return;}
    const {error}=await supabase.from("wishes").insert({body:wishText.trim()});
    if(error){console.error("Supabase:",error);notify(`Wish gagal dikirim: ${error.message||"periksa koneksi database"}`);return;}
    setWishText(""); notify("Wish kamu sudah dikirim secara anonim ♡"); loadWishes();
  }
  async function likeWish(id){
    if(DEMO){setWishes(ws=>ws.map(w=>w.id===id?{...w,likes:(w.likes||0)+1}:w));return;}
    if(!supabase){notify("Hubungkan database untuk mengaktifkan reaction.");return;}
    const key=`ols-liked-${id}`;
    if(localStorage.getItem(key)){notify("Kamu sudah memberi reaction pada wish ini.");return;}
    const {error}=await supabase.rpc("react_to_wish",{target_wish_id:id});
    if(error){notify("Reaction belum berhasil.");return;}
    localStorage.setItem(key,"1"); loadWishes();
  }
  async function submitSuggestion(e){
    e.preventDefault();
    const body=suggestText.trim(); if(!body) return;
    if(DEMO){ setSuggestions(x=>[{id:demoId(),body,category:suggestCat,created_at:new Date().toISOString()},...x]); }
    else {
      if(!supabase){notify("Hubungkan database terlebih dahulu.");return;}
      const {error}=await supabase.from("suggestions").insert({body,category:suggestCat});
      if(error){notify("Saran gagal dikirim. Coba lagi ya.");return;}
      if(isAdmin) loadSuggestions();
    }
    setSuggestText(""); setSuggestSent(true);
  }
  async function loadBdayRequests(){
    const {data,error}=await supabase.from("birthday_requests").select("*").order("created_at",{ascending:false}).limit(200);
    if(!error) setBdayRequests(data||[]);
  }
  async function requestBirthday({name,day,month}){
    if(!name||!day||!month){notify("Isi nama, tanggal, dan bulan dulu.");return false;}
    if(day>new Date(2024,month,0).getDate()){notify(`${BULAN[month-1]} nggak punya tanggal ${day}.`);return false;}
    try{const last=Number(localStorage.getItem("casa-bday-req")||0); if(Date.now()-last<60000){notify("Tunggu sebentar sebelum kirim lagi ya.");return false;}}catch{}
    if(DEMO||!supabase){setBdayRequests(r=>[{id:demoId(),name,day,month,created_at:new Date().toISOString()},...r]);}
    else { const {error}=await supabase.from("birthday_requests").insert({name,day,month}); if(error){notify(/birthday_requests/.test(error.message)?"Form ini belum aktif. Admin perlu menjalankan add_birthdays.sql versi baru.":"Belum terkirim: "+error.message);return false;} if(isAdmin) loadBdayRequests(); }
    try{localStorage.setItem("casa-bday-req",String(Date.now()));}catch{}
    return true;
  }
  async function reviewBdayRequest(r,approve){
    if(DEMO){ if(approve) setBirthdays(l=>[...l,{id:demoId(),name:r.name,day:r.day,month:r.month}]); setBdayRequests(l=>l.filter(x=>x.id!==r.id)); notify(approve?`${r.name} masuk daftar ultah. (demo)`:"Kiriman ditolak. (demo)"); return; }
    if(approve){ const {error}=await supabase.from("birthdays").insert({name:r.name,day:r.day,month:r.month}); if(error){notify("Gagal menyetujui: "+error.message);return;} }
    else if(!confirm(`Tolak kiriman ${r.name}?`)) return;
    const {error}=await supabase.from("birthday_requests").delete().eq("id",r.id);
    if(error){notify("Kiriman belum bisa dihapus: "+error.message);return;}
    setBdayRequests(l=>l.filter(x=>x.id!==r.id)); notify(approve?`${r.name} masuk daftar ultah!`:"Kiriman ditolak."); if(approve) loadBirthdays();
  }
  async function loadSuggestions(){
    const {data,error}=await supabase.from("suggestions").select("*").order("created_at",{ascending:false}).limit(200);
    if(!error) setSuggestions(data||[]);
  }
  async function signIn(e){
    e.preventDefault();
    if(DEMO){setSession({user:{id:"demo",email}});setPassword("");notify("Masuk sebagai admin (mode demo).");return;}
    if(!supabase){notify("Isi konfigurasi Supabase terlebih dahulu.");return;}
    const {error}=await supabase.auth.signInWithPassword({email,password});
    if(error) notify("Login gagal. Periksa email dan password admin.");
    else {setPassword("");notify("Berhasil login.");}
  }
  async function signOut(){if(DEMO){setSession(null);notify("Berhasil logout.");return;}await supabase.auth.signOut();notify("Berhasil logout.");}
  async function uploadAsset(e,kind){
    e.preventDefault();
    const form=F(kind), formEl=e.target;
    const files=kind==="memory"?(memFiles||[]):(uploadFiles[kind]?[uploadFiles[kind]]:[]);
    if(!files.length){notify(kind==="memory"?"Pilih minimal satu foto dulu.":"Pilih file dulu.");return;}
    const takenAt=kind==="memory"?todayISO():null;
    if(DEMO){
      const base={id:demoId(),title:form.title||`Foto ${dateLabel(takenAt||todayISO())}`,description:form.description,category:form.category||"Umum",created_at:new Date().toISOString()};
      if(kind==="memory"){const urls=files.map(f=>URL.createObjectURL(f)); setMemories(m=>[{...base,image_url:urls[0],photos:urls,taken_at:takenAt},...m]); setMemFiles([]);}
      else setVideos(v=>[{...base,video_url:URL.createObjectURL(files[0]),source:"file"},...v]);
      resetF(kind);setUploadFiles(u=>({...u,[kind]:null}));formEl.reset();notify(kind==="memory"?`${files.length} foto ditambahkan! (demo)`:"Konten berhasil ditambahkan! (demo)");return;
    }
    if(!supabase || !isAdmin){notify("Pastikan login sebagai admin.");return;}
    setBusy(true);
    const bucket = kind==="memory" ? "memories" : "videos";
    const urls=[];
    for(let n=0;n<files.length;n++){
      if(files.length>1) setUploadProgress(`Mengunggah ${n+1} dari ${files.length}…`);
      if(kind==="memory"){
        const full=await shrinkImage(files[n],1600,.82,true), thumb=await shrinkImage(files[n],640,.74,true);
        const base=`${Date.now()}-${n}-${Math.random().toString(36).slice(2,7)}`;
        const isJpg=full.type==="image/jpeg";
        const path=isJpg?`${base}.jpg`:`${base}-${full.name.replace(/[^a-zA-Z0-9._-]/g,"-")}`;
        const {error:uploadError}=await supabase.storage.from(bucket).upload(path,full,{upsert:false,cacheControl:"31536000",contentType:full.type});
        if(uploadError){setBusy(false);setUploadProgress("");notify(`Foto ke-${n+1} gagal diunggah: `+uploadError.message);return;}
        if(isJpg&&thumb.type==="image/jpeg") await supabase.storage.from(bucket).upload(`${base}.t.jpg`,thumb,{upsert:false,cacheControl:"31536000",contentType:"image/jpeg"});
        urls.push(sbPub(supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl));
        continue;
      }
      const f=files[n];
      const safeName=f.name.replace(/[^a-zA-Z0-9._-]/g,"-");
      const path=`${Date.now()}-${n}-${safeName}`;
      const {error:uploadError}=await supabase.storage.from(bucket).upload(path,f,{upsert:false});
      if(uploadError){setBusy(false);setUploadProgress("");notify(`Foto ke-${n+1} gagal diunggah: `+uploadError.message);return;}
      urls.push(sbPub(supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl));
    }
    setUploadProgress("");
    const table = kind==="memory" ? "memories" : "videos";
    let payload = kind==="memory"
      ? {title:form.title||`Foto ${dateLabel(takenAt)}${urls.length>1?` (${urls.length})`:""}`,description:form.description||null,image_url:urls[0],photos:urls,taken_at:takenAt,category:form.category||"Umum"}
      : {title:form.title,description:form.description,video_url:urls[0],source:"file",category:form.category||"Umum"};
    let {error}=await supabase.from(table).insert(payload); let partial=false;
    if(error && kind==="memory" && /photos|taken_at/.test(error.message||"")){
      ({error}=await supabase.from(table).insert({title:form.title||`Foto ${dateLabel(takenAt)}`,description:form.description||null,image_url:urls[0],category:form.category||"Umum"}));
      if(!error){partial=true; notify("Tersimpan, tapi cuma foto pertama. Jalankan update_memories.sql di Supabase supaya banyak foto & tanggal aktif.");}
    }
    setBusy(false);
    if(error){notify("File terunggah, tetapi data gagal disimpan: "+error.message);return;}
    resetF(kind);setUploadFiles(u=>({...u,[kind]:null}));if(kind==="memory")setMemFiles([]);formEl.reset();
    if(!partial) notify(kind==="memory"&&urls.length>1?`${urls.length} foto berhasil ditambahkan!`:"Konten berhasil ditambahkan!");
    kind==="memory"?loadMemories():loadVideos();
  }
  async function updateMemoryDate(id,date){
    if(DEMO){setMemories(ms=>ms.map(x=>x.id===id?{...x,taken_at:date}:x));notify("Tanggal diubah. (demo)");return;}
    const {error}=await supabase.from("memories").update({taken_at:date||null}).eq("id",id);
    if(error){notify("Tanggal belum bisa diubah: "+error.message);return;}
    notify("Tanggal memory diubah."); loadMemories();
  }
  async function saveVideoLink(e){
    e.preventDefault();
    const form=F("video");
    if(!DEMO && (!supabase || !isAdmin)){notify("Pastikan login sebagai admin.");return;}
    if(!detectedLink){notify("Link belum dikenali. Pakai link YouTube atau postingan X.");return;}
    if(DEMO){setVideos(v=>[{id:demoId(),title:form.title,description:form.description,video_url:detectedLink.url,source:detectedLink.source,category:form.category||"Umum",created_at:new Date().toISOString()},...v]);resetF("video");setVideoLink("");notify("Video berhasil ditambahkan! (demo)");return;}
    setBusy(true);
    const {error}=await supabase.from("videos").insert({title:form.title,description:form.description,video_url:detectedLink.url,source:detectedLink.source,category:form.category||"Umum"});
    setBusy(false);
    if(error){notify("Gagal menyimpan video: "+error.message);return;}
    resetF("video");setVideoLink("");notify("Video berhasil ditambahkan!");loadVideos();
  }
  async function saveBirthday(e){
    e.preventDefault(); const f=F("bday"); const name=(f.title||"").trim(); const day=Number(f.day), month=Number(f.month);
    if(!name||!day||!month){notify("Isi nama, tanggal, dan bulan dulu.");return;}
    if(day>new Date(2024,month,0).getDate()){notify(`${BULAN[month-1]} nggak punya tanggal ${day}.`);return;}
    if(DEMO){setBirthdays(l=>[...l,{id:demoId(),name,day,month}]);resetF("bday");notify(`Ultah ${name} ditambahkan! (demo)`);return;}
    const {error}=await supabase.from("birthdays").insert({name,day,month});
    if(error){notify(/birthdays/.test(error.message)?"Tabel ulang tahun belum ada. Jalankan add_birthdays.sql dulu di Supabase.":"Gagal menyimpan: "+error.message);return;}
    resetF("bday"); notify(`Ultah ${name} ditambahkan!`); loadBirthdays();
  }
  async function saveRecord(table,payload){
    if(DEMO){const row={id:demoId(),...payload};(table==="timeline"?setTimeline:setEvents)(list=>[...list,row].sort((a,b)=>a.event_date.localeCompare(b.event_date)));notify("Berhasil disimpan! (demo)");resetF(table==="timeline"?"timeline":"event");return;}
    const {error}=await supabase.from(table).insert(payload);
    if(error) notify("Gagal menyimpan data: "+error.message);
    else {notify("Berhasil disimpan!");refreshAll();resetF(table==="timeline"?"timeline":"event");}
  }
  async function deleteRecord(table,id){
    if(DEMO){const drop=list=>list.filter(x=>x.id!==id);{const f=({memories:setMemories,videos:setVideos,timeline:setTimeline,events:setEvents,wishes:setWishes,suggestions:setSuggestions,birthdays:setBirthdays})[table]; if(f) f(drop);}notify("Konten dihapus. (demo)");return true;}
    if(!confirm(table==="wishes"?"Hapus wish ini? Tidak bisa dikembalikan.":table==="stars"?"Hapus bintang ini?":"Hapus konten ini?")) return false;
    const {error}=await supabase.from(table).delete().eq("id",id);
    if(error){notify("Tidak dapat menghapus: "+error.message);return false;}
    notify(table==="wishes"?"Wish dihapus.":"Konten dihapus."); if(table==="wishes") setWishes(ws=>ws.filter(x=>x.id!==id)); refreshAll(); return true;
  }

  const wishNumbers=useMemo(()=>{const m={};[...wishes].sort((a,b)=>new Date(a.created_at)-new Date(b.created_at)).forEach((w,i)=>{m[w.id]=String(i+1).padStart(3,"0");});return m;},[wishes]);
  const deepLinked=useRef(false);
  useEffect(()=>{ if(deepLinked.current||!wishes.length) return; const h=(window.location.hash||"").match(/^#wish-(.+)$/); if(!h) return; const found=wishes.find(x=>String(x.id)===decodeURIComponent(h[1])); if(found){deepLinked.current=true; setReadingId(found.id);} },[wishes]);
  const sortedWishes=useMemo(()=>{
    const list=[...wishes];
    if(wishSort==="love") return list.sort((a,b)=>(b.likes||0)-(a.likes||0)||new Date(b.created_at)-new Date(a.created_at));
    if(wishSort==="random"){ return list.map(w=>[tilt(String(w.id)+shuffleSeed),w]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]); }
    return list.sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
  },[wishes,wishSort,shuffleSeed]);
  useEffect(()=>{ if(supabase && isAdmin){ loadSuggestions(); loadBdayRequests(); } },[isAdmin]);
  const latestWish=useMemo(()=>[...wishes].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).find(w=>w.body.length>30),[wishes]);
  const marqueeWishes=useMemo(()=>wishes.filter(w=>w.body.length>25).slice(0,12),[wishes]);
  const latestMemory=memories[0];
  const galleryPhotos=useMemo(()=>memories.flatMap(m=>memPhotos(m).map((src,k)=>({src,key:`${m.id}-${k}`}))),[memories]);
  const nextEvent=useMemo(()=>events.filter(x=>new Date(`${x.event_date}T23:59:59`)>=new Date()).sort((a,b)=>a.event_date.localeCompare(b.event_date))[0],[events]);
  const filteredMemories=useMemo(()=>memories.filter(x=>(`${x.title||""} ${x.description||""} ${x.category||""}`).toLowerCase().includes(search.toLowerCase())),[memories,search]);
  const filteredVideos=useMemo(()=>videos.filter(x=>(`${x.title||""} ${x.description||""} ${x.category||""}`).toLowerCase().includes(search.toLowerCase())),[videos,search]);
  const upcomingEvents=events.filter(x=>new Date(`${x.event_date}T23:59:59`)>=new Date());
  const pastEvents=events.filter(x=>new Date(`${x.event_date}T23:59:59`)<new Date());

  function go(target){
    setMobileOpen(false);
    if(target===page){LENIS?LENIS.scrollTo(0):window.scrollTo({top:0,behavior:"smooth"});return;}
    const apply=()=>{setPage(target);setSearch("");LENIS?LENIS.scrollTo(0,{immediate:true}):window.scrollTo({top:0});};
    const reduce=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if(document.startViewTransition&&!reduce){document.startViewTransition(()=>flushSync(apply));}else apply();
  }
  useEffect(()=>{ if(!mobileOpen) return; const k=e=>{if(e.key==="Escape")setMobileOpen(false);}; document.addEventListener("keydown",k); return()=>document.removeEventListener("keydown",k); },[mobileOpen]);
  function randomize(){ const all=memories.flatMap(m=>memPhotos(m)); if(!all.length){notify("Belum ada foto untuk diacak.");return;} const pool=[...new Set(all)]; for(let i=pool.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [pool[i],pool[j]]=[pool[j],pool[i]]; } setRandomMemory({shots:pool.slice(0,3),_k:Date.now()}); }

  return <div className="app">
    {stickers.eggs.length>0&&!eggOpen&&<motion.button type="button" className="egg-fab" onClick={()=>setEggOpen(true)} initial={{scale:0}} animate={{scale:1}} transition={{type:"spring",stiffness:260,damping:14}} aria-label={`Ada ${stickers.eggs.length} telur pinguin, ketuk buat netasin`} title="Telur pinguin">
      <span className="egg-fab-egg" style={{"--e1":(EGG[stickers.eggs[0].r]||EGG.c)[0],"--e2":(EGG[stickers.eggs[0].r]||EGG.c)[1]}}/>{stickers.eggs.length>1&&<b>{stickers.eggs.length}</b>}</motion.button>}
    <PetHide page={page} notify={notify}/>
    {eggOpen&&<StickerDrop drop={stickers.drop} onClose={opened=>{ if(opened) stickers.closeDrop(); setEggOpen(false); }} onAlbum={()=>go("stickers")}/>}
    <GalleryViewer photos={galleryPhotos} index={galleryIdx} onIndex={setGalleryIdx} onClose={closeGallery} reacts={stickerReacts.byTarget} onReact={stickerReacts.react} album={stickers.album}/>
    <WishReader w={readingId?wishes.find(x=>x.id===readingId):null} number={readingId?wishNumbers[readingId]:null} onLike={likeWish} onClose={closeReader} notify={notify} onDelete={isAdmin?id=>deleteRecord("wishes",id):null} comments={readingId?wishComments.byWish[readingId]:[]} onComment={wishComments.add} onRemoveComment={wishComments.remove} isAdmin={isAdmin} reacts={readingId?stickerReacts.byTarget[`wish:${readingId}`]||[]:[]} onReact={stickerReacts.react} album={stickers.album}/>
    <div className="bg-blobs"><i></i><i></i><i></i></div>
    {DEMO&&<div className="demo-banner"><Sparkles size={14}/> Mode pratinjau · data contoh, perubahan hilang saat halaman dimuat ulang{page!=="admin"&&<button onClick={()=>go("admin")}>Coba dashboard admin</button>}</div>}
    {bdayNames.length>0&&page!=="birthdays"&&<button type="button" className="bday-ribbon" onClick={()=>go("birthdays")}><span className="br-track">{Array.from({length:2},(_,k)=><span key={k}>🎂 Hari ini ulang tahun <b>{bdayNames.join(" & ")}</b> · ketuk buat ikut rayain 🎉 · tiup lilin, buka kado pesan, nyanyi bareng 🎈 · </span>)}</span></button>}
    <header className={scrolled?"header-wrap scrolled":"header-wrap"}><div className="header">
      <button className="brand no-logo" onClick={()=>{if(!secretTap())go("home");}}><span><b>Our Little Space</b><small>since 14.02.2026</small></span></button>
      <div className={mobileOpen?"nav-backdrop show":"nav-backdrop"} onClick={()=>setMobileOpen(false)} aria-hidden="true"/>
      <nav className={mobileOpen?"nav nav-open":"nav"}>
        {navItems.map(([id,label,Icon],n)=><button key={id} style={{"--i":n}} className={`${page===id?"nav-item active":"nav-item"}${TOP_NAV.includes(id)?"":" nav-extra"}`} onClick={()=>go(id)}><span className="nav-ico"><Icon size={16}/></span><span className="nav-label">{label}</span></button>)}
      </nav>
      <div className="header-actions">
        <button type="button" className={`icon-circle theme-btn ${themePref}`} onClick={cycleTheme} aria-label={themePref==="auto"?"Tema otomatis, ketuk untuk ganti":night?"Mode malam, ketuk untuk ganti":"Mode siang, ketuk untuk ganti"} title={themePref==="auto"?"Otomatis":night?"Malam":"Siang"}><span className="theme-ico" key={themePref+String(night)}>{themePref==="auto"?<SunMoon size={17}/>:night?<Moon size={17}/>:<Sun size={17}/>}</span>{themePref==="auto"&&<i className="theme-auto">A</i>}</button>
        <button className={playerState!=="closed"?"icon-circle on":"icon-circle"} aria-label="Musik" onClick={()=>{if(!spotifySrc){notify("Admin belum mengisi playlist Spotify.");return;}setPlayerState(st=>st==="open"?"mini":"open");}}>{playerState!=="closed"?<span className="eq"><i/><i/><i/></span>:<Music2 size={17}/>}</button>
        <button className="cta-pill" onClick={()=>go("wishes")}>Write a wish <span className="cta-arrow"><ArrowRight size={16}/></span></button>
        <button className="mobile-menu" aria-label="Menu" onClick={()=>setMobileOpen(!mobileOpen)}>{mobileOpen?<X/>:<Menu/>}</button>
      </div>
    </div></header>
    <aside className="rail" aria-label="Navigasi cepat">{navItems.map(([id,label,Icon])=><button key={id} className={page===id?"rail-btn on":"rail-btn"} onClick={()=>go(id)} aria-label={label} data-tip={label}><Icon size={18}/></button>)}</aside>
    {spotifySrc && playerState!=="closed" && <div className={`player glass ${playerState}`} role="region" aria-label="Pemutar musik">
      <div className="player-head"><span className="eq"><i/><i/><i/></span><b>Musik kita</b>
        <button className="player-btn" onClick={()=>setPlayerState(st=>st==="mini"?"open":"mini")} aria-label={playerState==="mini"?"Buka pemutar":"Kecilkan pemutar"}>{playerState==="mini"?<ChevronRight size={16} style={{transform:"rotate(-90deg)"}}/>:<ChevronRight size={16} style={{transform:"rotate(90deg)"}}/>}</button>
        <button className="player-btn" onClick={()=>setPlayerState("closed")} aria-label="Tutup pemutar"><X size={16}/></button></div>
      {playlists.length>1&&<div className="player-tabs">{playlists.map((pl,i)=><button key={pl.src} type="button" className={i===Math.min(plIndex,playlists.length-1)?"chip on":"chip"} onClick={()=>setPlIndex(i)}>{pl.label}</button>)}</div>}
      <iframe key={spotifySrc} src={spotifySrc} title="Spotify" width="100%" height="152" frameBorder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"/>
      <small className="player-note">Masuk ke akun Spotify di browser ini supaya lagu terputar penuh.</small>
    </div>}

    <main className="container" ref={mainRef}><div className="page-anim" key={page}>
      {page==="home" && <>
        <HeroArt games={gamesList} onGo={go} bday={bdayNames} night={night} start={new Date(`${SERVER_START}T00:00:00`)}/>

        <section className="hero-cards">
          <FeaturedWish wishes={wishes} onOpen={()=>go("wishes")} onLike={likeWish} numbers={wishNumbers} onRead={setReadingId}/>
          <LiveStats start={new Date(`${SERVER_START}T00:00:00`)} wishes={wishes.length} memories={memories.length}/>
          <button className="cta-card" onClick={()=>go("capsule")}>
            <span className="cta-card-top"><span className="cta-card-ico"><Mail size={22}/></span><span className="cta-card-arrow"><ArrowRight size={18}/></span></span>
            <b>Letters to Future Us</b>
            <small>Write a letter now, everyone reads it later.</small>
          </button>
        </section>

        <section className="section">
          <div className="section-head"><div><span className="eyebrow">Today at Casa</span><h2><SplitWords text="How's everyone?"/></h2></div></div>
          <BirthdayBanner list={birthdays} onOpen={()=>go("birthdays")}/>
          <div className="fun-row"><MoodToday/><HugButton/></div>
          <CasaPet notify={notify}/>
        </section>

        <section className="section">
          <div className="section-head"><div><span className="eyebrow">Explore</span><h2><SplitWords text="Our little corners"/></h2></div></div>
          <div className="bento">
            <motion.button {...cardIn(0)} className="tile tile-wish" onClick={()=>go("wishes")}>
              <span className="tile-top"><Heart size={18}/> Wish Wall</span>
              <span className="tile-quote">{latestWish?`“${excerpt(latestWish.body,110)}”`:"A place to leave wishes, no names attached."}</span>
              <span className="tile-foot">{wishes.length?`${wishes.length} wishes pinned`:"Be the first"} <ChevronRight size={16}/></span>
            </motion.button>
            <motion.button {...cardIn(1)} className="tile tile-memory" onClick={()=>go("memories")} style={latestMemory?.image_url?{"--bg":`url("${new URL(latestMemory.image_url,window.location.href).href}")`}:undefined}>
              <span className="tile-shade"/>
              <span className="tile-top"><Images size={18}/> Memory Lane</span>
              <span className="tile-foot"><span><b>Our gallery</b><small>{galleryPhotos.length} photos</small></span><ChevronRight size={16}/></span>
            </motion.button>
            <motion.button {...cardIn(2)} className="tile tile-video" onClick={()=>go("videos")}>
              <span className="tile-top"><Video size={18}/> Video Archive</span>
              <span className="tile-play"><Play size={18} fill="currentColor"/></span>
              <span className="tile-foot">{videos.length?`${videos.length} videos`:"Coming soon"} <ChevronRight size={16}/></span>
            </motion.button>
            <motion.button {...cardIn(3)} className="tile tile-journey" onClick={()=>go("journey")}>
              <span className="tile-top"><CalendarDays size={18}/> Our Journey</span>
              {nextEvent?<span className="tile-event"><small>Next up</small><b>{nextEvent.title}</b><small>{dateLabel(nextEvent.event_date)}</small></span>:<span className="tile-event"><b>History & agenda</b><small>No upcoming events yet</small></span>}
              <span className="tile-foot">See the journey <ChevronRight size={16}/></span>
            </motion.button>
            <motion.button {...cardIn(4)} className="tile tile-hangout" onClick={()=>go("hangout")}>
              <span className="tile-top"><Gamepad2 size={18}/> Hangout</span>
              <span className="tile-event"><b>Voice, games & talks</b><small>Game spinner · topics · next event</small></span>
              <span className="tile-foot">Let's hang out <ChevronRight size={16}/></span>
            </motion.button>
            <motion.button {...cardIn(5)} className="tile tile-capsule" onClick={()=>go("capsule")}>
              <span className="tile-top"><Mail size={18}/> Future Letters</span>
              <span className="tile-capsule-body"><Lock size={20}/><span><b>{(DEMO?demoCapsules.length:capsuleStats.sealed)} letters sealed</b><small>Opens {dateLabel(anniversary.toISOString())}</small></span></span>
              <span className="tile-foot">Write to the future <ChevronRight size={16}/></span>
            </motion.button>
            <motion.button {...cardIn(6)} className="tile tile-awards" onClick={()=>go("awards")}>
              <span className="tile-top"><Trophy size={18}/> Awards</span>
              <span className="tile-event"><b>{awardsData.awards.length} titles</b><small>1000 hours edition</small></span>
              <span className="tile-foot">Open the envelopes <ChevronRight size={16}/></span>
            </motion.button>
            <motion.button {...cardIn(7)} className="tile tile-guest" onClick={()=>go("saran")}>
              <span className="tile-top"><Lightbulb size={18}/> Suggestions</span>
              <span className="tile-line">Got an idea to make this place even better?</span>
              <span className="tile-foot">Send a suggestion <ChevronRight size={16}/></span>
            </motion.button>
          </div>
        </section>

        {wishes.length>2&&<section className="section whispers">
          <div className="section-head"><div><span className="eyebrow">From the Wish Wall</span><h2><SplitWords text="Little whispers"/></h2></div><button className="link-button" onClick={()=>go("wishes")}>See all <ChevronRight size={15}/></button></div>
          <div className="marquee" aria-label="Potongan wish"><div className="marquee-track">{[...marqueeWishes,...marqueeWishes].map((w,i)=><figure className={`whisper note-${NOTE_COLORS[i%marqueeWishes.length%NOTE_COLORS.length]}`} key={i} aria-hidden={i>=marqueeWishes.length}>{excerpt(w.body,120)}</figure>)}</div></div>
        </section>}

        <section className="section">
          <div className="section-head"><div><span className="eyebrow">From the archive</span><h2><SplitWords text="A random memory"/></h2></div><button className="link-button" onClick={randomize}><Shuffle size={14}/> Shuffle</button></div>
          {randomMemory ? <div className={`random-shots n${randomMemory.shots.length}`} key={randomMemory._k}>{randomMemory.shots.map((u,i)=><motion.button type="button" key={u+i} className="rs-shot" onClick={()=>go("memories")} initial={{opacity:0,y:30,rotate:0}} animate={{opacity:1,y:0,rotate:[-5,3,-2][i]}} transition={{type:"spring",stiffness:160,damping:14,delay:i*.08}} whileHover={{rotate:0,scale:1.04,y:-6}} aria-label="Buka Memory Lane"><img src={u} alt="" loading="lazy" decoding="async"/></motion.button>)}</div> : <button className="random-empty" onClick={randomize}><Shuffle size={18}/> Tap to open a random memory</button>}
        </section>
      </>}

      {page==="wishes" && <section className="page">
        <PageTitle eyebrow="LEAVE A LITTLE LIGHT" title="Wish Wall ♡" subtitle="Tuliskan harapanmu. Identitasmu aman."/>
        <WishSpotlight wishes={wishes} onOpen={showWish}/>
        <form className="wish-form note-form" onSubmit={submitWish}><span className="tape"/><label htmlFor="wish-input">Tulis wish-mu ♡</label><textarea id="wish-input" value={wishText} onChange={e=>setWishText(e.target.value)} maxLength={3000} placeholder="Tulis aja, bebas mau apa…" required/><div className="form-bottom"><small>Anonim · {wishText.length}/3000</small><button className="button primary"><Send size={15}/> Tempel di dinding</button></div></form>
        {wishes.length>0&&<div className="wish-toolbar"><span>{wishes.length} wish tertempel</span><div className="chips">{[["new","Terbaru"],["love","Paling disayang"],["random","Acak"]].map(([k,l])=><button key={k} type="button" className={wishSort===k?"chip on":"chip"} onClick={()=>{setWishSort(k);if(k==="random")setShuffleSeed(Date.now());}}>{k==="random"&&<Shuffle size={13}/>}{l}</button>)}</div></div>}
        <div className="wish-board" key={wishSort+shuffleSeed}>{sortedWishes.map(w=><WishCard key={w.id} w={w} number={wishNumbers[w.id]} onLike={likeWish} expanded={!!expandedWishes[w.id]} onToggle={toggleWish} onDelete={isAdmin?id=>deleteRecord("wishes",id):null} commentCount={(wishComments.byWish[w.id]||[]).length} reacts={stickerReacts.byTarget[`wish:${w.id}`]||[]}/>)}</div>
        {!wishes.length&&<Empty text="Belum ada wish. Jadilah yang pertama meninggalkan harapan. ♡"/>}
      </section>}

      {page==="memories" && <section className="page mem-page">
        <MemoryLane photos={galleryPhotos} onOpen={setGalleryIdx} reacts={stickerReacts.byTarget}/>
      </section>}

      {page==="videos" && <section className="page">
        <PageTitle eyebrow="PRESS PLAY, REMEMBER" title="Video Archive" subtitle="Putar kembali momen yang pernah kita buat bersama."/>
        <SearchBar value={search} onChange={setSearch} placeholder="Cari video..."/>
        <div className="video-grid">{filteredVideos.map(v=><article className="video-card" key={v.id}><VideoPlayer video={v}/><div><span className="tag">{v.category||"Video"}</span><h3>{v.title}</h3><p>{v.description}</p></div></article>)}</div>
        {!filteredVideos.length&&<Empty text="Belum ada video di arsip. Admin bisa mengunggah video melalui dashboard."/>}
      </section>}

      {page==="journey" && <section className="page">
        <PageTitle eyebrow="Then, now & always" title="Our Journey" subtitle="Sejak 14 Februari 2026."/>
        <LogoStory story={logoStory} credit={logoCredit}/>
        <div className="journey-summary"><div><small>Sudah bersama</small><strong>{serverDays} hari</strong><span>Sejak 14 Februari 2026</span></div><div><small>Event mendatang</small><strong>{upcomingEvents.length}</strong><span>Kegiatan terjadwal</span></div></div>
        <div className="journey-tabs" role="tablist">{[["calendar","Kalender kegiatan"],["history","Sejarah perjalanan"]].map(([k,l])=><button key={k} type="button" role="tab" aria-selected={journeyTab===k} className={journeyTab===k?"tab-active":""} onClick={()=>setJourneyTab(k)}>{l}</button>)}</div>
        {journeyTab==="calendar" ? <>
          <CalendarView events={events} timeline={timeline} birthdays={birthdays}/>
          <h2 className="subheading">Kegiatan mendatang</h2>
          <div className="event-grid">{upcomingEvents.map(ev=><article className="event-card" key={ev.id}><span className="tag">Upcoming</span><small>{dateLabel(ev.event_date)}</small><h3>{ev.title}</h3><p>{ev.description}</p>{ev.schedule&&<div className="event-schedule">{ev.schedule}</div>}</article>)}</div>
          {!upcomingEvents.length&&<Empty text="Belum ada jadwal kegiatan. Nantikan agenda berikutnya!"/>}
          {pastEvents.length>0&&<><h2 className="subheading">Arsip kegiatan</h2><div className="past-list">{pastEvents.map(ev=><div key={ev.id}><span>{dateLabel(ev.event_date)}</span><b>{ev.title}</b><small>Selesai</small></div>)}</div></>}
        </> : <>
          <h2 className="subheading">Sejarah kita</h2>
          <div className="timeline">{timeline.map(t=><div className="timeline-row" key={t.id}><span className="timeline-dot">✦</span><div className="timeline-content"><small>{dateLabel(t.event_date)}</small><h3>{t.title}</h3><p>{t.description}</p></div></div>)}</div>
        </>}
      </section>}

      {page==="saran" && <section className="page">
        <PageTitle eyebrow="Bantu kita berkembang" title="Suggestion Box" subtitle="Ada ide fitur, tampilan, atau nemu yang error di web ini? Tulis di sini. Saranmu anonim dan cuma dibaca admin."/>
        <div className="suggest-wrap">
          {!suggestSent ? <form className="suggest-card" onSubmit={submitSuggestion}>
            <span className="suggest-step">1 · Tentang apa?</span>
            <div className="suggest-cats" role="radiogroup" aria-label="Jenis saran">{SUGGEST_CATS.map(([k,label,Icon,hint])=><button type="button" role="radio" aria-checked={suggestCat===k} key={k} className={suggestCat===k?"suggest-cat on":"suggest-cat"} onClick={()=>setSuggestCat(k)}><Icon size={20}/><b>{label}</b><small>{hint}</small></button>)}</div>
            <label className="suggest-step" htmlFor="suggest-input">2 · Ceritain idenya</label>
            <textarea id="suggest-input" value={suggestText} onChange={e=>setSuggestText(e.target.value)} maxLength={3000} placeholder={SUGGEST_CATS.find(c=>c[0]===suggestCat)[4]} required/>
            <div className="suggest-ideas"><span>Butuh inspirasi?</span>{SUGGEST_IDEAS[suggestCat].map(t=><button type="button" key={t} className="chip" onClick={()=>setSuggestText(v=>v?`${v} ${t}`:t)}>{t}</button>)}</div>
            <div className="form-bottom"><small>Anonim · {suggestText.length}/3000</small><button className="button primary" disabled={!suggestText.trim()}><Send size={15}/> Kirim saran</button></div>
          </form>
          : <div className="suggest-card suggest-done">
            <span className="done-check"><Check size={30}/></span>
            <h3>Makasih, saranmu sudah sampai!</h3>
            <p>Admin bakal baca dan pertimbangkan. Siapa tahu fitur idamanmu muncul di update berikutnya ♡</p>
            <button type="button" className="button ghost" onClick={()=>setSuggestSent(false)}><RotateCcw size={15}/> Kirim saran lain</button>
          </div>}
          <aside className="suggest-side">
            <h3>Yang terjadi setelah kamu kirim</h3>
            <ol><li><b>Tersimpan tanpa nama.</b> Identitasmu aman, tidak ada yang tahu siapa pengirimnya.</li><li><b>Dibaca admin.</b> Saran tidak tampil ke publik, jadi bebas jujur.</li><li><b>Masuk daftar update.</b> Ide yang memungkinkan akan dikerjakan pelan-pelan.</li></ol>
          </aside>
        </div>
      </section>}

      {page==="awards" && <AwardsPage/>}

      {page==="birthdays" && <section className="page"><BirthdayPage list={birthdays} onRequest={requestBirthday} notesApi={bdayNotes}/></section>}
      {page==="sky" && <section className="page sky-page"><NightSky notify={notify} isAdmin={isAdmin} onDelete={id=>deleteRecord("stars",id)}/></section>}
      {page==="stickers" && <section className="page"><StickerBook album={stickers.album} missions={stickers.missions}/></section>}
      {page==="hangout" && <section className="page">
        <PageTitle eyebrow="Pet · Events" title="Hangout" subtitle="Rawat pinguin bareng dan lihat event berikutnya."/>
        <CasaPet notify={notify}/>
        <div className="hang-grid">
          <NextEvent events={events}/>
        </div>
      </section>}

      {page==="capsule" && (()=>{
        const sealedCount = DEMO ? demoCapsules.length : capsuleStats.sealed;
        const opened = DEMO ? (demoPeek ? demoCapsules : []) : openedCapsules;
        const isOpenView = DEMO && demoPeek;
        return <section className="page">
          <PageTitle eyebrow="Letters to future us" title="Future Letters" subtitle={`Tulis pesan sekarang, dan pesan itu baru bisa dibaca semua warga pada ${dateLabel(anniversary.toISOString())}. Tanpa nama.`}/>
          <div className={`capsule-hero${justSealed?" sealing":""}`}>
            <div className="capsule-lock">{isOpenView?<Unlock size={26}/>:<Lock size={26}/>}</div>
            <div className="capsule-info">
              <span className="stat-label">{isOpenView?"Surat sudah dibuka":"Surat dibuka dalam"}</span>
              {!isOpenView&&<CapsuleCountdown target={anniversary}/>}
              <p className="stat-note"><b>{sealedCount}</b> surat tersimpan{opened.length?` · ${opened.length} sudah dibuka`:""}</p>
            </div>
          </div>
          <form className="wish-form note-form capsule-form" onSubmit={sealCapsule}><span className="tape"/><label htmlFor="capsule-input">Dear future us…</label><textarea id="capsule-input" value={capsuleText} onChange={e=>setCapsuleText(e.target.value)} maxLength={5000} placeholder="Tulis apa aja yang pengen kamu sampaikan nanti…" required/><div className="form-bottom"><small>Anonim · {capsuleText.length}/5000 · tidak bisa diubah setelah dikirim</small><button className="button primary"><Send size={15}/> Kirim surat</button></div></form>
          {DEMO&&<div className="demo-peek"><button type="button" className="chip" onClick={()=>setDemoPeek(v=>!v)}>{demoPeek?"Kembali ke tampilan awal":"Pratinjau: lihat saat surat dibuka"}</button></div>}
          {opened.length>0&&<><h2 className="subheading capsule-sub">Surat-surat kita</h2><div className="wish-board">{opened.map((c,i)=><article key={c.id} className={`wish-note note-${NOTE_COLORS[i%NOTE_COLORS.length]}`} style={{"--rot":`${((i%5)-2)*0.8}deg`}}><span className="tape"/><div className="wish-meta"><span>LETTER / {String(i+1).padStart(3,"0")}</span><span>ditulis {dateLabel(c.created_at)}</span></div><p className="note-text">{c.body}</p></article>)}</div></>}
          {DEMO&&demoPeek&&!opened.length&&<Empty text="Belum ada pesan. Coba kirim satu surat dulu, lalu lihat lagi tampilan ini."/>}
        </section>;
      })()}

      {page==="admin" && <section className="page">
        <PageTitle eyebrow="PRIVATE CORNER" title="Admin Dashboard" subtitle="Kelola konten website."/>
        {!session ? <form className="panel login-form" onSubmit={signIn}><h3>Login admin</h3>{DEMO&&<p className="demo-hint">Mode demo: isi email dan password apa saja, lalu klik Masuk.</p>}<label>Email</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/><label>Password</label><input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/><button className="button primary"><LogIn size={15}/> Masuk</button></form>
        : !isAdmin ? <div className="panel empty">Akun ini belum diberi akses admin. <button className="link-button" onClick={signOut}>Logout</button></div>
        : <div className="admin-layout">
          <div className="admin-top"><div><h2>Halo, Admin ♡</h2><p>Pilih menu di bawah buat ngatur isi website.</p></div><button className="button ghost" onClick={signOut}><LogOut size={15}/> Logout</button></div>
          <div className="admin-tabs" role="tablist" aria-label="Menu admin" data-lenis-prevent>{ADMIN_TABS.map(([id,label,Icon])=>{const badge=id==="ultah"?bdayRequests.length:id==="wish"?suggestions.length:0;return <button key={id} type="button" role="tab" aria-selected={adminTab===id} className={adminTab===id?"on":""} onClick={()=>setAdminTab(id)}><Icon size={16}/><span>{label}</span>{badge>0&&<em>{badge}</em>}</button>;})}</div>
          <div className="admin-pane" key={adminTab}>
          {adminTab==="home"&&<>
            <div className="admin-stats">{[["foto","Foto",galleryPhotos.length,Images],["video","Video",videos.length,Video],["agenda","Event",events.length,CalendarDays],["ultah","Ultah",birthdays.length,Cake],["wish","Wish",wishes.length,Heart]].map(([t,l,n,I])=><button type="button" key={t} onClick={()=>setAdminTab(t)}><I size={18}/><b>{n}</b><small>{l}</small></button>)}</div>
            <div className="panel admin-todo"><h3>Perlu dicek</h3>
              {bdayRequests.length===0&&suggestions.length===0?<p className="subtle">Semua beres. Nggak ada yang nunggu dicek ✨</p>:<ul>
                {bdayRequests.length>0&&<li><button type="button" onClick={()=>setAdminTab("ultah")}><Cake size={16}/><span><b>{bdayRequests.length} kiriman ulang tahun</b><small>Cek lalu setujui atau tolak</small></span><ChevronRight size={16}/></button></li>}
                {suggestions.length>0&&<li><button type="button" onClick={()=>setAdminTab("wish")}><Lightbulb size={16}/><span><b>{suggestions.length} saran masuk</b><small>Baca masukan dari anggota</small></span><ChevronRight size={16}/></button></li>}
              </ul>}
            </div>
            <VisitStats/>
            <div className="admin-quick"><h3>Mau ngapain?</h3><div>{[["foto","Upload foto",Camera],["video","Tambah video",Video],["agenda","Bikin event",CalendarPlus],["ultah","Tambah ultah",Cake],["setting","Ganti playlist",Music2]].map(([t,l,I])=><button type="button" key={t+l} onClick={()=>setAdminTab(t)}><I size={18}/>{l}</button>)}</div></div>
          </>}
          {adminTab==="foto"&&<div className="admin-split">
            <form className="panel admin-form" onSubmit={e=>uploadAsset(e,"memory")}><h3><Camera/> Tambah Foto</h3>
              <label className="mem-drop"><input type="file" accept="image/*" multiple onChange={e=>{const add=[...(e.target.files||[])];setMemFiles(f=>[...f,...add].slice(0,30));e.target.value="";}}/><UploadCloud size={20}/><span><b>Pilih foto</b><small>Bisa beberapa sekaligus, maksimal 30</small></span></label>
              {memFiles.length>0&&<div className="mem-picks">{memFiles.map((f,k)=><MemPick key={k+f.name} file={f} first={false} onRemove={()=>setMemFiles(x=>x.filter((_,j)=>j!==k))}/>)}</div>}
              
              <button className="button primary" disabled={busy||!memFiles.length}><UploadCloud size={15}/> {busy&&uploadProgress?uploadProgress:memFiles.length>1?`Upload ${memFiles.length} foto`:"Upload foto"}</button></form>
            <div className="panel manage-panel"><h3><Images size={18}/> Foto di Memory Lane <span className="count">{galleryPhotos.length}</span></h3>{memories.length?<div className="admin-thumbs" data-lenis-prevent>{memories.map(m=>{const ph=memPhotos(m);return <div className="admin-thumb" key={m.id}><img src={thumbOf(ph[0])} onError={e=>{e.currentTarget.src=ph[0];}} alt=""/>{ph.length>1&&<em>{ph.length} foto</em>}<button type="button" onClick={()=>deleteRecord("memories",m.id)} aria-label="Hapus foto ini"><Trash2 size={14}/></button></div>;})}</div>:<p className="subtle">Belum ada foto.</p>}<small className="subtle">Foto yang di-upload barengan dihapus barengan juga.</small></div>
          </div>}
          {adminTab==="video"&&<div className="admin-split">
            <form className="panel admin-form" onSubmit={e=>videoMode==="file"?uploadAsset(e,"video"):saveVideoLink(e)}><h3><Video/> Tambah Video</h3>
              <div className="segmented" role="tablist" aria-label="Sumber video"><button type="button" role="tab" aria-selected={videoMode==="file"} className={videoMode==="file"?"on":""} onClick={()=>setVideoMode("file")}><UploadCloud size={15}/> Upload file</button><button type="button" role="tab" aria-selected={videoMode==="link"} className={videoMode==="link"?"on":""} onClick={()=>setVideoMode("link")}><Link2 size={15}/> Link YouTube / X</button></div>
              <input placeholder="Judul video" value={F("video").title} onChange={e=>setF("video",{title:e.target.value})} required/><textarea placeholder="Deskripsi" value={F("video").description} onChange={e=>setF("video",{description:e.target.value})}/><input placeholder="Kategori" value={F("video").category} onChange={e=>setF("video",{category:e.target.value})}/>
              {videoMode==="file" ? <><input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={e=>setUploadFiles(u=>({...u,video:e.target.files?.[0]||null}))} required/><button className="button primary" disabled={busy}><UploadCloud size={15}/> Upload video</button><small>Maks. 50 MB per file (paket gratis Supabase). Video panjang lebih baik lewat link.</small></>
              : <><input type="text" inputMode="url" autoComplete="off" placeholder="https://youtu.be/... atau https://x.com/.../status/..." value={videoLink} onChange={e=>setVideoLink(e.target.value)} required/>
                <div className={detectedLink?"link-check ok":videoLink?"link-check bad":"link-check"}>{detectedLink?(detectedLink.source==="youtube"?"✓ Link YouTube terdeteksi":"✓ Postingan X terdeteksi"):videoLink?"Link belum dikenali — salin link dari tombol Share di YouTube atau X":"Tempel link video YouTube (boleh Unlisted) atau postingan X yang berisi video."}</div>
                <button className="button primary" disabled={busy||!detectedLink}><Link2 size={15}/> Simpan video</button><small>Video tidak memakai kuota Supabase. Postingan X harus dari akun publik.</small></>}
            </form>
            <div className="panel manage-panel"><h3><Video size={18}/> Daftar video <span className="count">{videos.length}</span></h3>{videos.length?<div className="manage-scroll" data-lenis-prevent>{videos.map(x=><div className="manage-row" key={x.id}><span>{x.source==="youtube"?"YouTube":x.source==="x"?"X":"File"}</span><b>{x.title}</b><button onClick={()=>deleteRecord("videos",x.id)} aria-label="Hapus"><Trash2 size={15}/></button></div>)}</div>:<p className="subtle">Belum ada video.</p>}</div>
          </div>}
          {adminTab==="agenda"&&<div className="admin-split">
            <div className="admin-stack"><form className="panel admin-form" onSubmit={e=>{e.preventDefault();saveRecord("events",{title:F("event").title,description:F("event").description,event_date:F("event").date,schedule:F("event").category});}}><h3><CalendarDays/> Tambah Event</h3><input placeholder="Nama event" value={F("event").title} onChange={e=>setF("event",{title:e.target.value})} required/><textarea placeholder="Deskripsi event" value={F("event").description} onChange={e=>setF("event",{description:e.target.value})}/><input type="date" value={F("event").date} onChange={e=>setF("event",{date:e.target.value})} required/><input placeholder="Rundown / jam (opsional)" value={F("event").category} onChange={e=>setF("event",{category:e.target.value})}/><button className="button primary">Simpan event</button></form><form className="panel admin-form" onSubmit={e=>{e.preventDefault();saveRecord("timeline",{title:F("timeline").title,description:F("timeline").description,event_date:F("timeline").date,kind:"milestone"});}}><h3><Clock3/> Tambah Timeline</h3><input placeholder="Judul kejadian" value={F("timeline").title} onChange={e=>setF("timeline",{title:e.target.value})} required/><textarea placeholder="Deskripsi" value={F("timeline").description} onChange={e=>setF("timeline",{description:e.target.value})}/><input type="date" value={F("timeline").date} onChange={e=>setF("timeline",{date:e.target.value})} required/><button className="button primary">Simpan timeline</button></form></div>
            <div className="panel manage-panel"><h3><CalendarDays size={18}/> Event & momen <span className="count">{events.length+timeline.filter(x=>x.id!=="origin").length}</span></h3>{(events.length||timeline.length>1)?<div className="manage-scroll" data-lenis-prevent>{[...events.map(x=>({...x,_t:"events",_l:"Event"})),...timeline.filter(x=>x.id!=="origin").map(x=>({...x,_t:"timeline",_l:"Momen"}))].sort((a,b)=>String(b.event_date).localeCompare(String(a.event_date))).map(x=><div className="manage-row" key={x._t+x.id}><span>{x._l}</span><b>{x.title}<small> · {dateLabel(x.event_date)}</small></b><button onClick={()=>deleteRecord(x._t,x.id)} aria-label="Hapus"><Trash2 size={15}/></button></div>)}</div>:<p className="subtle">Belum ada event atau momen.</p>}</div>
          </div>}
          {adminTab==="ultah"&&<div className="admin-split">
            <div className="admin-stack"><form className="panel admin-form" onSubmit={saveBirthday}><h3><Cake/> Tambah Ulang Tahun</h3><input placeholder="Nama (panggilan di Casa)" value={F("bday").title} onChange={e=>setF("bday",{title:e.target.value})} maxLength={40} required/><div className="bday-pick"><select value={F("bday").day||""} onChange={e=>setF("bday",{day:e.target.value})} required aria-label="Tanggal"><option value="">Tanggal</option>{Array.from({length:31},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}</select><select value={F("bday").month||""} onChange={e=>setF("bday",{month:e.target.value})} required aria-label="Bulan"><option value="">Bulan</option>{BULAN.map((b,i)=><option key={b} value={i+1}>{b}</option>)}</select></div><small className="subtle">Tahun lahir nggak disimpan, jadi umur nggak ikut tampil.</small><button className="button primary"><Cake size={15}/> Simpan ulang tahun</button></form><div className="panel manage-panel bday-admin"><h3><Cake size={18}/> Kiriman ultah <span className="count">{bdayRequests.length}</span></h3>{bdayRequests.length?<div className="manage-scroll" data-lenis-prevent>{bdayRequests.map(r=>{const dup=birthdays.some(b=>b.name.trim().toLowerCase()===r.name.trim().toLowerCase());return <div className="req-row" key={r.id}><div><b>{r.name}</b><small>{r.day} {BULAN[r.month-1]} · dikirim {timeAgo(r.created_at)}{dup?" · nama ini sudah ada di daftar":""}</small></div><button type="button" className="req-ok" onClick={()=>reviewBdayRequest(r,true)}><Check size={15}/> Setujui</button><button type="button" className="req-no" onClick={()=>reviewBdayRequest(r,false)} aria-label={`Tolak ${r.name}`}><X size={15}/></button></div>;})}</div>:<p className="subtle">Belum ada kiriman baru.</p>}</div></div>
            <div className="panel manage-panel"><h3><Cake size={18}/> Daftar ulang tahun <span className="count">{birthdays.length}</span></h3>{birthdays.length?<div className="manage-scroll" data-lenis-prevent>{[...birthdays].sort((a,b)=>a.month-b.month||a.day-b.day).map(x=><div className="manage-row" key={x.id}><span>{x.day} {BULAN[x.month-1].slice(0,3)}</span><b>{x.name}</b><button onClick={()=>deleteRecord("birthdays",x.id)} aria-label={`Hapus ${x.name}`}><Trash2 size={15}/></button></div>)}</div>:<p className="subtle">Belum ada data ulang tahun.</p>}</div>
            <AdminBdayNotes birthdays={birthdays}/>
          </div>}
          {adminTab==="wish"&&<div className="admin-split">
            <div className="panel manage-panel"><h3><Heart size={18}/> Kelola wish <span className="count">{wishes.length}</span></h3><div className="manage-scroll" data-lenis-prevent>{[...wishes].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).map(x=><div className="manage-row" key={"w"+x.id}><span>#{wishNumbers[x.id]}</span><b title={x.body}>{excerpt(x.body,70)}</b><button onClick={()=>deleteRecord("wishes",x.id)} aria-label="Hapus wish"><Trash2 size={15}/></button></div>)}</div></div>
            <div className="panel manage-panel suggest-admin"><h3><Lightbulb size={18}/> Saran masuk <span className="count">{suggestions.length}</span></h3>{suggestions.length?suggestions.map(x=><div className="manage-row" key={x.id}><span className={`cat-tag cat-${x.category}`}>{(SUGGEST_CATS.find(c=>c[0]===x.category)||SUGGEST_CATS[3])[1]}</span><b className="suggest-body">{x.body}</b><small className="suggest-date">{dateLabel(x.created_at)}</small><button onClick={()=>deleteRecord("suggestions",x.id)} aria-label="Hapus saran"><Trash2 size={15}/></button></div>):<p className="subtle">Belum ada saran masuk.</p>}</div>
          </div>}
          {adminTab==="bintang"&&<div className="admin-split"><AdminStars onDelete={id=>deleteRecord("stars",id)}/></div>}
          {adminTab==="setting"&&<div className="admin-split">
            <form className="panel admin-form" onSubmit={async e=>{e.preventDefault(); await saveSetting("logo_story",(storyInput||logoStory||DEFAULT_LOGO_STORY).trim(),x=>setLogoStory(x)); await saveSetting("logo_credit",(creditInput||logoCredit||DEFAULT_SPACE_HANDLE).trim(),x=>setLogoCredit(x));}}><h3><BookHeart/> Ruang yang mempertemukan kita</h3>
              <p className="subtle">Tampil di halaman Our Journey, bagian "Where it all began".</p>
              <input value={creditInput||logoCredit||DEFAULT_SPACE_HANDLE} onChange={e=>setCreditInput(e.target.value)} maxLength={40} placeholder="@micasaessucase"/>
              <textarea value={storyInput||logoStory||DEFAULT_LOGO_STORY} onChange={e=>setStoryInput(e.target.value)} maxLength={600}/>
              <button className="button primary">Simpan</button>
            </form>
            <form className="panel admin-form spotify-admin" onSubmit={saveSpotify}><h3><Music2/> Musik (Spotify)</h3>
            <p className="subtle">Satu link per baris (maks. 6). Boleh diberi nama dengan format <b>Nama | link</b>, contoh: <i>Lagu galau | https://open.spotify.com/playlist/…</i></p>
            {playlists.length>0&&<div className="spotify-current"><span className="eq"><i/><i/><i/></span><span>Sedang dipakai: {playlists.map(pl=><b key={pl.src} className="pl-name">{pl.label}</b>)}</span></div>}
            <textarea placeholder={"Playlist santai | https://open.spotify.com/playlist/...\nPlaylist karaoke | https://open.spotify.com/playlist/..."} value={spotifyInput} onChange={e=>setSpotifyInput(e.target.value)}/>
            <div className="spotify-actions"><button className="button primary" disabled={!spotifyInput.trim()}>Simpan playlist</button><button type="button" className="button ghost" onClick={()=>setSpotifyInput(spotifyUrl)}>Edit daftar sekarang</button>{spotifySrc&&<button type="button" className="button ghost" onClick={()=>{setSpotifyInput("");setTimeout(()=>document.querySelector(".spotify-admin")?.requestSubmit(),0);}}>Matikan musik</button>}</div>
          </form>
            <form className="panel admin-form" onSubmit={e=>{e.preventDefault();saveSetting("games",gamesInput.trim(),x=>{setGamesText(x);});}}><h3><Dices/> Daftar game spinner</h3>
            <p className="subtle">Satu game per baris (maks. 12). Kosongkan untuk memakai daftar bawaan: {DEFAULT_GAMES.join(", ")}.</p>
            <textarea value={gamesInput||gamesText} onChange={e=>setGamesInput(e.target.value)} placeholder={DEFAULT_GAMES.join("\n")}/>
            <button className="button primary">Simpan daftar game</button>
          </form>
          </div>}
          </div>
        </div>}
      </section>}
    </div></main>

    <CasaFooter go={go} games={gamesList} handle={(logoCredit&&logoCredit.trim())||DEFAULT_SPACE_HANDLE}/>
    {toast&&<div className="toast" key={toastKey}>{toast}</div>}
  </div>;
}

function CasaFooter({go,games,handle}){
  const now=useNow(); const days=Math.max(0,Math.floor((now-new Date(`${SERVER_START}T00:00:00`).getTime())/86400000));
  const list=(games&&games.length?games:DEFAULT_GAMES).slice(0,12);
  const links=[["wishes","Wish Wall"],["memories","Memory Lane"],["hangout","Hangout"],["sky","Night Sky"],["stickers","Stickers"],["birthdays","Birthdays"]];
  const top=()=>{ if(LENIS) LENIS.scrollTo(0); else window.scrollTo({top:0,behavior:"smooth"}); };
  return <footer className="cfoot">
    <div className="cfoot-card">
      <span className="cfoot-spark a" aria-hidden="true">✦</span><span className="cfoot-spark b" aria-hidden="true">✦</span><span className="cfoot-spark c" aria-hidden="true">✦</span>
      <div className="cfoot-brand">
        <b>Our Little <em>Space</em> <span className="cfoot-heart" aria-hidden="true">♡</span></b>
        <small>since 14 February 2026</small>
        <span className="cfoot-days"><i/> {days.toLocaleString("id-ID")} days together</span>
      </div>
      <nav className="cfoot-links" aria-label="Footer">{links.map(([k,l])=><button key={k} type="button" onClick={()=>go(k)}>{l}</button>)}</nav>
      <div className="cfoot-note">
        <p>Made with little memories <br/>and lots of love.</p>
        <a className="cfoot-x" href={`https://x.com/${handle.replace(/^@/,"")}`} target="_blank" rel="noreferrer">𝕏 {handle}</a>
      </div>
      <div className="cfoot-games" aria-hidden="true"><div className="cfoot-track">{[...list,...list].map((g,i)=>{const img=gameImg(g);return <span key={i} className="cfoot-g" title={g}>{img?<img src={img} alt="" loading="lazy"/>:<b>{gameIcon(g)}</b>}</span>;})}</div></div>
      <div className="cfoot-bottom">
        <span>© {new Date().getFullYear()} bowcilgege</span>
        <div><button type="button" onClick={top}>Back to top ↑</button><button type="button" onClick={()=>go("admin")}>Admin</button></div>
      </div>
    </div>
  </footer>;
}

function PageTitle({eyebrow,title,subtitle}){return <div className="page-title"><span className="eyebrow">{eyebrow}</span><h1><SplitWords text={title}/></h1><p>{subtitle}</p></div>;}
function SearchBar({value,onChange,placeholder}){return <div className="searchbar"><Search size={16}/><input value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}/></div>;}
function Empty({text}){return <div className="empty-state"><Sparkles size={22}/><p>{text}</p></div>;}

createRoot(document.getElementById("root")).render(<MotionConfig reducedMotion="user"><App/><UpdateBanner/>{!DEMO&&<Analytics/>}</MotionConfig>);
