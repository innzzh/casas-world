import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import {
  Home, Heart, Images, Video, CalendarDays, BookHeart, Music2, Search,
  Send, Camera, Plus, LogIn, LogOut, Trash2, Pencil, Play, Pause,
  Sparkles, Clock3, Menu, X, ChevronRight, Shuffle, Star, UploadCloud, Link2, ExternalLink,
  Trophy, Hourglass, Lock, Unlock, Mail, Lightbulb, Bug, Palette, RotateCcw, Check, Globe, Zap, Megaphone, Brain, Feather, Crown, Headphones, Gamepad2, Leaf, Flame, Eye, CircleHelp, Smile, Moon, Ghost
} from "lucide-react";
import awardsData from "./data/awards-1000jam.json";
import "./style.css";

const env = import.meta.env;
const supabase = env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY
  ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY) : null;
const SERVER_START = env.VITE_SERVER_START || "2026-02-14";
const MUSIC_URL = env.VITE_MUSIC_URL || "";
const LOGO = `${env.BASE_URL}casa-logo.jpg`;
// Mode demo: hanya aktif jika VITE_DEMO=true DAN Supabase belum dihubungkan.
// Dipakai untuk pratinjau; data hanya tersimpan sementara di browser dan hilang saat halaman dimuat ulang.
const DEMO = env.VITE_DEMO === "true" && !supabase;
const daysAgo = n => new Date(Date.now()-n*86400000).toISOString();
const daysAhead = n => { const d=new Date(Date.now()+n*86400000); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
const demoId = () => `demo-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;

const seedMemories = [
  { id:"sample-1", title:"Awal cerita kita", description:"Satu ruang kecil, banyak cerita yang akan datang.", image_url:LOGO, created_at:"2026-02-14" }
];
const navItems = [
  ["home","Beranda",Home], ["wishes","Wish Wall",Heart], ["memories","Memory Lane",Images],
  ["videos","Video Archive",Video], ["journey","Our Journey",CalendarDays], ["awards","Casa Awards",Trophy], ["capsule","Kapsul Waktu",Hourglass], ["saran","Kotak Saran",Lightbulb]
];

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
const isLetter = text => text.length>380 || text.split("\n").length>6;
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

function WishCard({w,number,onLike,expanded,onToggle}){
  const h=tilt(w.id); const rot=((h%5)-2)*0.9; const color=NOTE_COLORS[Math.abs(h)%NOTE_COLORS.length];
  const long=isLetter(w.body); const size=w.body.length<120?"note-lg":w.body.length<300?"note-md":"note-sm";
  const like=e=>{burst(e.clientX,e.clientY);onLike(w.id);};
  return <article id={`wish-${w.id}`} className={`wish-note note-${color} ${size}${expanded?" expanded":""}`} style={{"--rot":`${rot}deg`}}>
    <span className="tape"/>
    <div className="wish-meta"><span>WISH / {number}</span><span>ANONIM ♡</span></div>
    <p className={long&&!expanded?"note-text clamped":"note-text"}>{w.body}</p>
    {long&&<button type="button" className="note-more" onClick={()=>onToggle(w.id)}>{expanded?"Lipat lagi ↑":"Lanjut baca ↓"}</button>}
    <div className="wish-foot"><small>{dateLabel(w.created_at)}</small><button className="like-button" onClick={like}><Heart size={15}/> {w.likes||0}</button></div>
  </article>;
}


// ── Casa Awards (Time To Casa · 1000 Hours) ──
const AWARD_ICONS=[Globe,Zap,Megaphone,Brain,Feather,Crown,Headphones,Gamepad2,Leaf,Flame,Smile,Moon,Ghost,CircleHelp,Eye];
const CONFETTI=[[8,0,"#f3a9c4",20],[18,.12,"#8f94e6",-30],[30,.05,"#ffd38a",45],[42,.2,"#7fd3a8",-10],[55,.08,"#f3a9c4",60],[66,.18,"#8f94e6",15],[78,.02,"#ffd38a",-50],[90,.14,"#7fd3a8",30],[24,.3,"#ffd38a",-20],[72,.28,"#f3a9c4",40]];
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
    <PageTitle eyebrow={awardsData.event} title="Casa Awards" subtitle="Gelar resmi hasil survei warga di acara 1000 jam. Ketuk kartu untuk membuka pemenangnya."/>
    <div className="awards-bar">
      <div className="awards-progress"><span>{opened}/{list.length} terbuka</span><span className="progress"><i style={{width:`${opened/list.length*100}%`}}/></span></div>
      <div className="chips"><button type="button" className="chip" onClick={surprise} disabled={allShown}><Shuffle size={13}/> Buka acak</button><button type="button" className="chip on" onClick={()=>setShown(allShown?{}:Object.fromEntries(list.map((_,i)=>[i,true])))}>{allShown?"Tutup semua":"Buka semua"}</button></div>
    </div>
    <div className="awards-grid">{list.map((a,i)=><div id={`award-${i}`} key={a.title} className="award-slot"><AwardCard award={a} index={i} revealed={!!shown[i]} onToggle={toggle}/></div>)}</div>
    {allShown&&awardsData.closing&&<div className="awards-closing"><Trophy size={22}/><p>{awardsData.closing}</p><small>Selamat untuk semua warga Casa ♡</small></div>}
  </section>;
}

// ── Kalender kegiatan ──
const ymd = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const HARI=["Sen","Sel","Rab","Kam","Jum","Sab","Min"];
function CalendarView({events,timeline}){
  const today=new Date(); const todayKey=ymd(today);
  const [month,setMonth]=useState(()=>new Date(today.getFullYear(),today.getMonth(),1));
  const [picked,setPicked]=useState(todayKey);
  const start=new Date(`${SERVER_START}T00:00:00`);
  const itemsFor=useMemo(()=>{
    const map={};
    const add=(key,item)=>{(map[key]=map[key]||[]).push(item);};
    events.forEach(e=>add(e.event_date,{kind:"event",title:e.title,sub:e.schedule||e.description}));
    timeline.forEach(t=>add(t.event_date,{kind:"milestone",title:t.title,sub:t.description}));
    for(let y=start.getFullYear()+1;y<=today.getFullYear()+2;y++) add(ymd(new Date(y,start.getMonth(),start.getDate())),{kind:"anniv",title:`Anniversary ke-${y-start.getFullYear()} Casa's World`,sub:"Hari jadi kita ♡"});
    return map;
  },[events,timeline]);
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
      <div className="cal-legend"><span><i className="dot-event"/>Event</span><span><i className="dot-milestone"/>Momen</span><span><i className="dot-anniv"/>Anniversary</span>{(month.getMonth()!==today.getMonth()||month.getFullYear()!==today.getFullYear())&&<button type="button" className="chip" onClick={()=>{setMonth(new Date(today.getFullYear(),today.getMonth(),1));setPicked(todayKey);}}>Hari ini</button>}</div>
    </div>
    <aside className="cal-side">
      <div className="cal-picked" key={picked}>
        <small>{new Date(`${picked}T00:00:00`).toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</small>
        {pickedItems.length? pickedItems.map((x,n)=><div key={n} className={`cal-item item-${x.kind}`}><b>{x.title}</b>{x.sub&&<span>{x.sub}</span>}</div>) : <p className="subtle">Tidak ada kegiatan di tanggal ini.</p>}
      </div>
      <div className="cal-month">
        <h4>Bulan ini</h4>
        {monthItems.length? monthItems.map(([k,its])=>its.map((x,n)=><button type="button" key={k+n} className="cal-row" onClick={()=>setPicked(k)}><span className="cal-row-date">{Number(k.slice(8))}</span><span><b>{x.title}</b><small className={`kind-${x.kind}`}>{x.kind==="event"?"Event":x.kind==="anniv"?"Anniversary":"Momen"}</small></span></button>)) : <p className="subtle">Belum ada agenda di bulan ini.</p>}
      </div>
    </aside>
  </div>;
}

// ── Kotak Saran ──
const SUGGEST_CATS=[
  ["fitur","Fitur baru",Sparkles,"Halaman atau fitur yang belum ada","Contoh: tambahin halaman playlist karaoke Casa…"],
  ["tampilan","Tampilan",Palette,"Warna, tata letak, animasi","Contoh: tombolnya kekecilan di HP…"],
  ["bug","Ada yang error",Bug,"Sesuatu yang nggak jalan","Contoh: video di halaman archive nggak mau keputer…"],
  ["lainnya","Lainnya",Lightbulb,"Apa pun di luar itu","Tulis apa aja yang kepikiran…"]
];
const SUGGEST_IDEAS={
  fitur:["Playlist karaoke","Galeri meme Casa","Jadwal mabar","Profil warga"],
  tampilan:["Mode gelap","Huruf lebih besar","Lebih banyak warna"],
  bug:["Di HP","Di laptop","Saat upload"],
  lainnya:["Makasih adminnn","Semangat terus"]
};

// ── Kapsul Waktu ──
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
  const [timeline,setTimeline] = useState([{id:"origin",title:"Casa's World dibuat",description:"Hari pertama perjalanan komunitas kita dimulai.",event_date:SERVER_START,kind:"milestone"}]);
  const [wishText,setWishText] = useState("");
  const [capsuleStats,setCapsuleStats] = useState({sealed:0,opened:0});
  const [openedCapsules,setOpenedCapsules] = useState([]);
  const [capsuleText,setCapsuleText] = useState("");
  const [justSealed,setJustSealed] = useState(false);
  const [demoCapsules,setDemoCapsules] = useState([]);
  const [demoPeek,setDemoPeek] = useState(false);
  const [wishSort,setWishSort] = useState("new");
  const [shuffleSeed,setShuffleSeed] = useState(0);
  const [expandedWishes,setExpandedWishes] = useState({});
  const toggleWish = id => setExpandedWishes(x=>({...x,[id]:!x[id]}));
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
  const [search,setSearch] = useState("");
  const [toast,setToast] = useState("");
  const [session,setSession] = useState(null);
  const [isAdmin,setIsAdmin] = useState(false);
  useEffect(()=>{ if(DEMO) setIsAdmin(Boolean(session)); },[session]);
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [musicOn,setMusicOn] = useState(false);
  const [busy,setBusy] = useState(false);
  const [randomMemory,setRandomMemory] = useState(null);
  const EMPTY_FORM = {title:"",description:"",date:"",category:""};
  const [forms,setForms] = useState({});
  const F = key => forms[key] || EMPTY_FORM;
  const setF = (key,patch) => setForms(all=>({...all,[key]:{...(all[key]||EMPTY_FORM),...patch}}));
  const resetF = key => setForms(all=>({...all,[key]:EMPTY_FORM}));
  const [uploadFiles,setUploadFiles] = useState({});
  const [videoMode,setVideoMode] = useState("file");
  const [videoLink,setVideoLink] = useState("");
  const detectedLink = useMemo(()=>parseVideoLink(videoLink),[videoLink]);

  const [toastKey,setToastKey] = useState(0);
  const [scrolled,setScrolled] = useState(false);
  const notify = (message) => { setToast(message); setToastKey(k=>k+1); window.clearTimeout(notify.t); notify.t = window.setTimeout(()=>setToast(""),3500); };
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
      .on("postgres_changes",{event:"*",schema:"public",table:"timeline"},loadTimeline)
      .subscribe();
    return ()=>{supabase.removeChannel(channel);};
  },[]);

  useEffect(()=>{
    if(DEMO) return;
    if(!supabase || !session){setIsAdmin(false);return;}
    supabase.from("admins").select("user_id").eq("user_id",session.user.id).maybeSingle()
      .then(({data})=>setIsAdmin(Boolean(data)));
  },[session]);

  async function refreshAll(){ await Promise.all([loadWishes(),loadMemories(),loadVideos(),loadEvents(),loadTimeline(),loadCapsules()]); }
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
      if(error){notify("Kapsul gagal disegel. Coba lagi.");return;}
      loadCapsules();
    }
    setCapsuleText(""); setJustSealed(true); setTimeout(()=>setJustSealed(false),2600);
    notify("Kapsul tersegel. Sampai jumpa di hari anniversary ♡");
  }
  async function loadWishes(){
    const {data,error}=await supabase.from("wishes").select("id,body,created_at,likes").eq("approved",true).order("created_at",{ascending:false}).limit(100);
    if(error){console.error("Supabase:",error);return;}
    setWishes(data||[]);
  }
  async function loadMemories(){
    const {data,error}=await supabase.from("memories").select("*").order("created_at",{ascending:false});
    if(!error && data?.length) setMemories(data);
  }
  async function loadVideos(){
    const {data,error}=await supabase.from("videos").select("*").order("created_at",{ascending:false});
    if(!error) setVideos(data||[]);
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
    const form=F(kind), uploadFile=uploadFiles[kind];
    if(DEMO){
      if(!uploadFile){notify("Pilih file dulu.");return;}
      const url=URL.createObjectURL(uploadFile); const base={id:demoId(),title:form.title,description:form.description,category:form.category||"Umum",created_at:new Date().toISOString()};
      if(kind==="memory") setMemories(m=>[{...base,image_url:url},...m]); else setVideos(v=>[{...base,video_url:url,source:"file"},...v]);
      resetF(kind);setUploadFiles(u=>({...u,[kind]:null}));e.target.reset();notify("Konten berhasil ditambahkan! (demo)");return;
    }
    if(!supabase || !isAdmin || !uploadFile){notify("Pilih file dan pastikan login sebagai admin.");return;}
    setBusy(true);
    const bucket = kind==="memory" ? "memories" : "videos";
    const safeName = uploadFile.name.replace(/[^a-zA-Z0-9._-]/g,"-");
    const path = `${Date.now()}-${safeName}`;
    const formEl=e.target;
    const {error:uploadError}=await supabase.storage.from(bucket).upload(path,uploadFile,{upsert:false});
    if(uploadError){setBusy(false);notify("Upload gagal: "+uploadError.message);return;}
    const {data:urlData}=supabase.storage.from(bucket).getPublicUrl(path);
    const table = kind==="memory" ? "memories" : "videos";
    const payload = kind==="memory"
      ? {title:form.title,description:form.description,image_url:urlData.publicUrl,category:form.category||"Umum"}
      : {title:form.title,description:form.description,video_url:urlData.publicUrl,source:"file",category:form.category||"Umum"};
    const {error}=await supabase.from(table).insert(payload);
    setBusy(false);
    if(error){notify("File terunggah, tetapi data gagal disimpan: "+error.message);return;}
    resetF(kind);setUploadFiles(u=>({...u,[kind]:null}));formEl.reset();notify("Konten berhasil ditambahkan!");kind==="memory"?loadMemories():loadVideos();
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
  async function saveRecord(table,payload){
    if(DEMO){const row={id:demoId(),...payload};(table==="timeline"?setTimeline:setEvents)(list=>[...list,row].sort((a,b)=>a.event_date.localeCompare(b.event_date)));notify("Berhasil disimpan! (demo)");resetF(table==="timeline"?"timeline":"event");return;}
    const {error}=await supabase.from(table).insert(payload);
    if(error) notify("Gagal menyimpan data: "+error.message);
    else {notify("Berhasil disimpan!");refreshAll();resetF(table==="timeline"?"timeline":"event");}
  }
  async function deleteRecord(table,id){
    if(DEMO){const drop=list=>list.filter(x=>x.id!==id);({memories:setMemories,videos:setVideos,timeline:setTimeline,events:setEvents,wishes:setWishes,suggestions:setSuggestions}[table])(drop);notify("Konten dihapus. (demo)");return;}
    if(!confirm("Hapus konten ini?")) return;
    const {error}=await supabase.from(table).delete().eq("id",id);
    if(error) notify("Tidak dapat menghapus konten.");
    else {notify("Konten dihapus.");refreshAll();}
  }

  const wishNumbers=useMemo(()=>{const m={};[...wishes].sort((a,b)=>new Date(a.created_at)-new Date(b.created_at)).forEach((w,i)=>{m[w.id]=String(i+1).padStart(3,"0");});return m;},[wishes]);
  const sortedWishes=useMemo(()=>{
    const list=[...wishes];
    if(wishSort==="love") return list.sort((a,b)=>(b.likes||0)-(a.likes||0)||new Date(b.created_at)-new Date(a.created_at));
    if(wishSort==="random"){ return list.map(w=>[tilt(String(w.id)+shuffleSeed),w]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]); }
    return list.sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
  },[wishes,wishSort,shuffleSeed]);
  useEffect(()=>{ if(supabase && isAdmin) loadSuggestions(); },[isAdmin]);
  const latestWish=useMemo(()=>[...wishes].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).find(w=>w.body.length>30),[wishes]);
  const marqueeWishes=useMemo(()=>wishes.filter(w=>w.body.length>25).slice(0,12),[wishes]);
  const latestMemory=memories[0];
  const nextEvent=useMemo(()=>events.filter(x=>new Date(`${x.event_date}T23:59:59`)>=new Date()).sort((a,b)=>a.event_date.localeCompare(b.event_date))[0],[events]);
  const filteredMemories=useMemo(()=>memories.filter(x=>(`${x.title||""} ${x.description||""} ${x.category||""}`).toLowerCase().includes(search.toLowerCase())),[memories,search]);
  const filteredVideos=useMemo(()=>videos.filter(x=>(`${x.title||""} ${x.description||""} ${x.category||""}`).toLowerCase().includes(search.toLowerCase())),[videos,search]);
  const upcomingEvents=events.filter(x=>new Date(`${x.event_date}T23:59:59`)>=new Date());
  const pastEvents=events.filter(x=>new Date(`${x.event_date}T23:59:59`)<new Date());

  function go(target){setPage(target);setMobileOpen(false);setSearch("");window.scrollTo({top:0,behavior:"smooth"});}
  function randomize(){if(!memories.length){notify("Belum ada memory untuk diacak.");return;}setRandomMemory({...memories[Math.floor(Math.random()*memories.length)],_k:Date.now()});}

  return <div className="app">
    <div className="bg-blobs"><i></i><i></i><i></i></div>
    {DEMO&&<div className="demo-banner"><Sparkles size={14}/> Mode pratinjau · data contoh, perubahan hilang saat halaman dimuat ulang{page!=="admin"&&<button onClick={()=>go("admin")}>Coba dashboard admin</button>}</div>}
    <header className={scrolled?"header-wrap scrolled":"header-wrap"}><div className="header">
      <button className="brand" onClick={()=>go("home")}><img src={LOGO} alt="Logo Casa's World"/><span><b>Casa's World</b><small>since 14.02.2026</small></span></button>
      <button className="mobile-menu" onClick={()=>setMobileOpen(!mobileOpen)}>{mobileOpen?<X/>:<Menu/>}</button>
      <nav className={mobileOpen?"nav nav-open":"nav"}>
        {navItems.map(([id,label,Icon])=><button key={id} className={page===id?"nav-item active":"nav-item"} onClick={()=>go(id)}><Icon size={15}/>{label}</button>)}
      </nav>
      <button className="music-toggle" onClick={()=>{if(!MUSIC_URL){notify("Admin perlu mengisi URL musik di .env.local.");return;}setMusicOn(!musicOn);}}><Music2 size={16}/>{musicOn?"Pause":"Music"}</button>
    </div></header>
    {musicOn && MUSIC_URL && <audio src={MUSIC_URL} autoPlay loop controls className="audio"/>}

    <main className="container"><div className="page-anim" key={page}>
      {page==="home" && <>
        <section className="hero">
          <div className="hero-logo"><img src={LOGO} alt="Maskot Casa's World"/></div>
          <span className="eyebrow">Rumah kecil kita · sejak 14 Februari 2026</span>
          <h1>Casa's <em>World</em></h1>
          <p>Satu ruang kecil untuk menyimpan harapan, cerita, dan semua kenangan kita bersama.</p>
          <div className="hero-buttons"><button className="button primary" onClick={()=>go("memories")}>Jelajahi kenangan <ChevronRight size={16}/></button><button className="button ghost" onClick={()=>go("wishes")}>Tulis wish</button></div>
        </section>

        <HomeStats start={new Date(`${SERVER_START}T00:00:00`)} anniversary={anniversary}/>

        <section className="section">
          <div className="section-head"><div><span className="eyebrow">Jelajahi</span><h2>Ruang kecil kita</h2></div></div>
          <div className="bento">
            <button className="tile tile-wish" onClick={()=>go("wishes")}>
              <span className="tile-top"><Heart size={18}/> Wish Wall</span>
              <span className="tile-quote">{latestWish?`“${excerpt(latestWish.body,110)}”`:"Tempat menitipkan harapan tanpa nama."}</span>
              <span className="tile-foot">{wishes.length?`${wishes.length} wish tertempel`:"Jadilah yang pertama"} <ChevronRight size={16}/></span>
            </button>
            <button className="tile tile-memory" onClick={()=>go("memories")} style={latestMemory?.image_url?{"--bg":`url("${new URL(latestMemory.image_url,window.location.href).href}")`}:undefined}>
              <span className="tile-shade"/>
              <span className="tile-top"><Images size={18}/> Memory Lane</span>
              <span className="tile-foot"><span><b>{latestMemory?.title||"Foto & cerita"}</b><small>{memories.length} kenangan tersimpan</small></span><ChevronRight size={16}/></span>
            </button>
            <button className="tile tile-video" onClick={()=>go("videos")}>
              <span className="tile-top"><Video size={18}/> Video Archive</span>
              <span className="tile-play"><Play size={18} fill="currentColor"/></span>
              <span className="tile-foot">{videos.length?`${videos.length} video`:"Segera hadir"} <ChevronRight size={16}/></span>
            </button>
            <button className="tile tile-journey" onClick={()=>go("journey")}>
              <span className="tile-top"><CalendarDays size={18}/> Our Journey</span>
              {nextEvent?<span className="tile-event"><small>Agenda berikutnya</small><b>{nextEvent.title}</b><small>{dateLabel(nextEvent.event_date)}</small></span>:<span className="tile-event"><b>Sejarah & agenda</b><small>Belum ada agenda baru</small></span>}
              <span className="tile-foot">Lihat perjalanan <ChevronRight size={16}/></span>
            </button>
            <button className="tile tile-capsule" onClick={()=>go("capsule")}>
              <span className="tile-top"><Hourglass size={18}/> Kapsul Waktu</span>
              <span className="tile-capsule-body"><Lock size={20}/><span><b>{(DEMO?demoCapsules.length:capsuleStats.sealed)} pesan tersegel</b><small>Terbuka {dateLabel(anniversary.toISOString())}</small></span></span>
              <span className="tile-foot">Tulis untuk masa depan <ChevronRight size={16}/></span>
            </button>
            <button className="tile tile-awards" onClick={()=>go("awards")}>
              <span className="tile-top"><Trophy size={18}/> Casa Awards</span>
              <span className="tile-event"><b>{awardsData.awards.length} gelar</b><small>Time To Casa · 1000 Hours</small></span>
              <span className="tile-foot">Buka amplop <ChevronRight size={16}/></span>
            </button>
            <button className="tile tile-guest" onClick={()=>go("saran")}>
              <span className="tile-top"><Lightbulb size={18}/> Kotak Saran</span>
              <span className="tile-line">Punya ide biar web ini makin seru?</span>
              <span className="tile-foot">Kirim saran <ChevronRight size={16}/></span>
            </button>
          </div>
        </section>

        {wishes.length>2&&<section className="section whispers">
          <div className="section-head"><div><span className="eyebrow">Dari Wish Wall</span><h2>Bisikan warga Casa</h2></div><button className="link-button" onClick={()=>go("wishes")}>Lihat semua <ChevronRight size={15}/></button></div>
          <div className="marquee" aria-label="Potongan wish"><div className="marquee-track">{[...marqueeWishes,...marqueeWishes].map((w,i)=><figure className={`whisper note-${NOTE_COLORS[i%marqueeWishes.length%NOTE_COLORS.length]}`} key={i} aria-hidden={i>=marqueeWishes.length}>{excerpt(w.body,120)}</figure>)}</div></div>
        </section>}

        <section className="section">
          <div className="section-head"><div><span className="eyebrow">Dari arsip</span><h2>Satu kenangan acak</h2></div><button className="link-button" onClick={randomize}><Shuffle size={14}/> Acak</button></div>
          {randomMemory ? <div className="random-card" key={randomMemory._k}><img src={randomMemory.image_url} alt={randomMemory.title}/><div><h3>{randomMemory.title}</h3><p>{randomMemory.description}</p><small>{dateLabel(randomMemory.created_at)}</small></div></div> : <button className="random-empty" onClick={randomize}><Shuffle size={18}/> Ketuk untuk membuka satu kenangan dari arsip</button>}
        </section>
      </>}

      {page==="wishes" && <section className="page">
        <PageTitle eyebrow="LEAVE A LITTLE LIGHT" title="Wish Wall ♡" subtitle="Tuliskan harapanmu. Nama dan identitas Discord tidak ditampilkan."/>
        <WishSpotlight wishes={wishes} onOpen={showWish}/>
        <form className="wish-form note-form" onSubmit={submitWish}><span className="tape"/><label htmlFor="wish-input">Tulis wish-mu ♡</label><textarea id="wish-input" value={wishText} onChange={e=>setWishText(e.target.value)} maxLength={500} placeholder="Semoga Casa's World selalu jadi tempat yang menyenangkan..." required/><div className="form-bottom"><small>Anonim · {wishText.length}/500</small><button className="button primary"><Send size={15}/> Tempel di dinding</button></div></form>
        {wishes.length>0&&<div className="wish-toolbar"><span>{wishes.length} wish tertempel</span><div className="chips">{[["new","Terbaru"],["love","Paling disayang"],["random","Acak"]].map(([k,l])=><button key={k} type="button" className={wishSort===k?"chip on":"chip"} onClick={()=>{setWishSort(k);if(k==="random")setShuffleSeed(Date.now());}}>{k==="random"&&<Shuffle size={13}/>}{l}</button>)}</div></div>}
        <div className="wish-board" key={wishSort+shuffleSeed}>{sortedWishes.map(w=><WishCard key={w.id} w={w} number={wishNumbers[w.id]} onLike={likeWish} expanded={!!expandedWishes[w.id]} onToggle={toggleWish}/>)}</div>
        {!wishes.length&&<Empty text="Belum ada wish. Jadilah yang pertama meninggalkan harapan. ♡"/>}
      </section>}

      {page==="memories" && <section className="page">
        <PageTitle eyebrow="OUR SHARED MOMENTS" title="Memory Lane" subtitle="Potongan kecil perjalanan Casa's World yang ingin kita simpan."/>
        <SearchBar value={search} onChange={setSearch} placeholder="Cari memory..."/>
        <div className="media-grid">{filteredMemories.map(m=><article className="media-card" key={m.id}><img src={m.image_url} alt={m.title}/><div><span className="tag">{m.category||"Memory"}</span><h3>{m.title}</h3><p>{m.description}</p><small>{dateLabel(m.created_at)}</small></div></article>)}</div>
        {!filteredMemories.length&&<Empty text="Memory belum ditemukan."/>}
      </section>}

      {page==="videos" && <section className="page">
        <PageTitle eyebrow="PRESS PLAY, REMEMBER" title="Video Archive" subtitle="Putar kembali momen yang pernah kita buat bersama."/>
        <SearchBar value={search} onChange={setSearch} placeholder="Cari video..."/>
        <div className="video-grid">{filteredVideos.map(v=><article className="video-card" key={v.id}><VideoPlayer video={v}/><div><span className="tag">{v.category||"Video"}</span><h3>{v.title}</h3><p>{v.description}</p></div></article>)}</div>
        {!filteredVideos.length&&<Empty text="Belum ada video di arsip. Admin bisa mengunggah video melalui dashboard."/>}
      </section>}

      {page==="journey" && <section className="page">
        <PageTitle eyebrow="Then, now & always" title="Our Journey" subtitle="Sejarah, kegiatan, dan cerita yang terus berjalan sejak 14 Februari 2026."/>
        <div className="journey-summary"><div><small>Usia Casa's World</small><strong>{serverDays} hari</strong><span>Sejak 14 Februari 2026</span></div><div><small>Event mendatang</small><strong>{upcomingEvents.length}</strong><span>Kegiatan terjadwal</span></div></div>
        <div className="journey-tabs" role="tablist">{[["calendar","Kalender kegiatan"],["history","Sejarah perjalanan"]].map(([k,l])=><button key={k} type="button" role="tab" aria-selected={journeyTab===k} className={journeyTab===k?"tab-active":""} onClick={()=>setJourneyTab(k)}>{l}</button>)}</div>
        {journeyTab==="calendar" ? <>
          <CalendarView events={events} timeline={timeline}/>
          <h2 className="subheading">Kegiatan mendatang</h2>
          <div className="event-grid">{upcomingEvents.map(ev=><article className="event-card" key={ev.id}><span className="tag">Upcoming</span><small>{dateLabel(ev.event_date)}</small><h3>{ev.title}</h3><p>{ev.description}</p>{ev.schedule&&<div className="event-schedule">{ev.schedule}</div>}</article>)}</div>
          {!upcomingEvents.length&&<Empty text="Belum ada jadwal kegiatan. Nantikan agenda berikutnya!"/>}
          {pastEvents.length>0&&<><h2 className="subheading">Arsip kegiatan</h2><div className="past-list">{pastEvents.map(ev=><div key={ev.id}><span>{dateLabel(ev.event_date)}</span><b>{ev.title}</b><small>Selesai</small></div>)}</div></>}
        </> : <>
          <h2 className="subheading">Sejarah Casa's World</h2>
          <div className="timeline">{timeline.map(t=><div className="timeline-row" key={t.id}><span className="timeline-dot">✦</span><div className="timeline-content"><small>{dateLabel(t.event_date)}</small><h3>{t.title}</h3><p>{t.description}</p></div></div>)}</div>
        </>}
      </section>}

      {page==="saran" && <section className="page">
        <PageTitle eyebrow="Bantu kita berkembang" title="Kotak Saran" subtitle="Ada ide fitur, tampilan, atau nemu yang error di web ini? Tulis di sini. Saranmu anonim dan cuma dibaca admin."/>
        <div className="suggest-wrap">
          {!suggestSent ? <form className="suggest-card" onSubmit={submitSuggestion}>
            <span className="suggest-step">1 · Tentang apa?</span>
            <div className="suggest-cats" role="radiogroup" aria-label="Jenis saran">{SUGGEST_CATS.map(([k,label,Icon,hint])=><button type="button" role="radio" aria-checked={suggestCat===k} key={k} className={suggestCat===k?"suggest-cat on":"suggest-cat"} onClick={()=>setSuggestCat(k)}><Icon size={20}/><b>{label}</b><small>{hint}</small></button>)}</div>
            <label className="suggest-step" htmlFor="suggest-input">2 · Ceritain idenya</label>
            <textarea id="suggest-input" value={suggestText} onChange={e=>setSuggestText(e.target.value)} maxLength={800} placeholder={SUGGEST_CATS.find(c=>c[0]===suggestCat)[4]} required/>
            <div className="suggest-ideas"><span>Butuh inspirasi?</span>{SUGGEST_IDEAS[suggestCat].map(t=><button type="button" key={t} className="chip" onClick={()=>setSuggestText(v=>v?`${v} ${t}`:t)}>{t}</button>)}</div>
            <div className="form-bottom"><small>Anonim · {suggestText.length}/800</small><button className="button primary" disabled={!suggestText.trim()}><Send size={15}/> Kirim saran</button></div>
          </form>
          : <div className="suggest-card suggest-done">
            <span className="done-check"><Check size={30}/></span>
            <h3>Makasih, saranmu sudah sampai!</h3>
            <p>Admin bakal baca dan pertimbangkan. Siapa tahu fitur idamanmu muncul di update berikutnya ♡</p>
            <button type="button" className="button ghost" onClick={()=>setSuggestSent(false)}><RotateCcw size={15}/> Kirim saran lain</button>
          </div>}
          <aside className="suggest-side">
            <h3>Yang terjadi setelah kamu kirim</h3>
            <ol><li><b>Tersimpan tanpa nama.</b> Tidak ada nama, email, atau akun Discord yang ikut tercatat.</li><li><b>Dibaca admin.</b> Saran tidak tampil ke publik, jadi bebas jujur.</li><li><b>Masuk daftar update.</b> Ide yang memungkinkan akan dikerjakan pelan-pelan.</li></ol>
          </aside>
        </div>
      </section>}

      {page==="awards" && <AwardsPage/>}

      {page==="capsule" && (()=>{
        const sealedCount = DEMO ? demoCapsules.length : capsuleStats.sealed;
        const opened = DEMO ? (demoPeek ? demoCapsules : []) : openedCapsules;
        const isOpenView = DEMO && demoPeek;
        return <section className="page">
          <PageTitle eyebrow="Untuk kita di masa depan" title="Kapsul Waktu" subtitle={`Tulis pesan sekarang, dan pesan itu baru bisa dibaca semua warga pada ${dateLabel(anniversary.toISOString())}. Tanpa nama.`}/>
          <div className={`capsule-hero${justSealed?" sealing":""}`}>
            <div className="capsule-lock">{isOpenView?<Unlock size={26}/>:<Lock size={26}/>}</div>
            <div className="capsule-info">
              <span className="stat-label">{isOpenView?"Kapsul sudah terbuka":"Kapsul terbuka dalam"}</span>
              {!isOpenView&&<CapsuleCountdown target={anniversary}/>}
              <p className="stat-note"><b>{sealedCount}</b> pesan tersegel{opened.length?` · ${opened.length} sudah terbuka`:""}</p>
            </div>
          </div>
          <form className="wish-form note-form capsule-form" onSubmit={sealCapsule}><span className="tape"/><label htmlFor="capsule-input">Untuk Casa's World di hari anniversary…</label><textarea id="capsule-input" value={capsuleText} onChange={e=>setCapsuleText(e.target.value)} maxLength={1000} placeholder="Hai, kita yang setahun lebih tua…" required/><div className="form-bottom"><small>Anonim · {capsuleText.length}/1000 · tidak bisa diubah setelah disegel</small><button className="button primary"><Lock size={15}/> Segel kapsul</button></div></form>
          {DEMO&&<div className="demo-peek"><button type="button" className="chip" onClick={()=>setDemoPeek(v=>!v)}>{demoPeek?"Kembali ke tampilan tersegel":"Pratinjau: lihat saat kapsul terbuka"}</button></div>}
          {opened.length>0&&<><h2 className="subheading capsule-sub">Isi kapsul</h2><div className="wish-board">{opened.map((c,i)=><article key={c.id} className={`wish-note note-${NOTE_COLORS[i%NOTE_COLORS.length]}`} style={{"--rot":`${((i%5)-2)*0.8}deg`}}><span className="tape"/><div className="wish-meta"><span>KAPSUL / {String(i+1).padStart(3,"0")}</span><span>disegel {dateLabel(c.created_at)}</span></div><p className="note-text">{c.body}</p></article>)}</div></>}
          {DEMO&&demoPeek&&!opened.length&&<Empty text="Belum ada pesan. Coba segel satu kapsul dulu, lalu lihat lagi tampilan ini."/>}
        </section>;
      })()}

      {page==="admin" && <section className="page">
        <PageTitle eyebrow="PRIVATE CORNER" title="Admin Dashboard" subtitle="Kelola konten Casa's World."/>
        {!session ? <form className="panel login-form" onSubmit={signIn}><h3>Login admin</h3>{DEMO&&<p className="demo-hint">Mode demo: isi email dan password apa saja, lalu klik Masuk.</p>}<label>Email</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/><label>Password</label><input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/><button className="button primary"><LogIn size={15}/> Masuk</button></form>
        : !isAdmin ? <div className="panel empty">Akun ini belum diberi akses admin. <button className="link-button" onClick={signOut}>Logout</button></div>
        : <div className="admin-layout">
          <div className="admin-top"><div><h2>Halo, Admin ♡</h2><p>Tambahkan kenangan dan atur perjalanan komunitas.</p></div><button className="button ghost" onClick={signOut}><LogOut size={15}/> Logout</button></div>
          <div className="admin-stats"><div><b>{wishes.length}</b><small>Wish tampil</small></div><div><b>{memories.length}</b><small>Memory</small></div><div><b>{videos.length}</b><small>Video</small></div><div><b>{events.length}</b><small>Event</small></div></div>
          <div className="admin-grid">
            <form className="panel admin-form" onSubmit={e=>uploadAsset(e,"memory")}><h3><Camera/> Tambah Memory</h3><input placeholder="Judul memory" value={F("memory").title} onChange={e=>setF("memory",{title:e.target.value})} required/><textarea placeholder="Deskripsi" value={F("memory").description} onChange={e=>setF("memory",{description:e.target.value})}/><input placeholder="Kategori" value={F("memory").category} onChange={e=>setF("memory",{category:e.target.value})}/><input type="file" accept="image/*" onChange={e=>setUploadFiles(u=>({...u,memory:e.target.files?.[0]||null}))} required/><button className="button primary" disabled={busy}><UploadCloud size={15}/> Upload foto</button></form>
            <form className="panel admin-form" onSubmit={e=>videoMode==="file"?uploadAsset(e,"video"):saveVideoLink(e)}><h3><Video/> Tambah Video</h3>
              <div className="segmented" role="tablist" aria-label="Sumber video"><button type="button" role="tab" aria-selected={videoMode==="file"} className={videoMode==="file"?"on":""} onClick={()=>setVideoMode("file")}><UploadCloud size={15}/> Upload file</button><button type="button" role="tab" aria-selected={videoMode==="link"} className={videoMode==="link"?"on":""} onClick={()=>setVideoMode("link")}><Link2 size={15}/> Link YouTube / X</button></div>
              <input placeholder="Judul video" value={F("video").title} onChange={e=>setF("video",{title:e.target.value})} required/><textarea placeholder="Deskripsi" value={F("video").description} onChange={e=>setF("video",{description:e.target.value})}/><input placeholder="Kategori" value={F("video").category} onChange={e=>setF("video",{category:e.target.value})}/>
              {videoMode==="file" ? <><input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={e=>setUploadFiles(u=>({...u,video:e.target.files?.[0]||null}))} required/><button className="button primary" disabled={busy}><UploadCloud size={15}/> Upload video</button><small>Maks. 50 MB per file (paket gratis Supabase). Video panjang lebih baik lewat link.</small></>
              : <><input type="text" inputMode="url" autoComplete="off" placeholder="https://youtu.be/... atau https://x.com/.../status/..." value={videoLink} onChange={e=>setVideoLink(e.target.value)} required/>
                <div className={detectedLink?"link-check ok":videoLink?"link-check bad":"link-check"}>{detectedLink?(detectedLink.source==="youtube"?"✓ Link YouTube terdeteksi":"✓ Postingan X terdeteksi"):videoLink?"Link belum dikenali — salin link dari tombol Share di YouTube atau X":"Tempel link video YouTube (boleh Unlisted) atau postingan X yang berisi video."}</div>
                <button className="button primary" disabled={busy||!detectedLink}><Link2 size={15}/> Simpan video</button><small>Video tidak memakai kuota Supabase. Postingan X harus dari akun publik.</small></>}
            </form>
            <form className="panel admin-form" onSubmit={e=>{e.preventDefault();saveRecord("timeline",{title:F("timeline").title,description:F("timeline").description,event_date:F("timeline").date,kind:"milestone"});}}><h3><Clock3/> Tambah Timeline</h3><input placeholder="Judul kejadian" value={F("timeline").title} onChange={e=>setF("timeline",{title:e.target.value})} required/><textarea placeholder="Deskripsi" value={F("timeline").description} onChange={e=>setF("timeline",{description:e.target.value})}/><input type="date" value={F("timeline").date} onChange={e=>setF("timeline",{date:e.target.value})} required/><button className="button primary">Simpan timeline</button></form>
            <form className="panel admin-form" onSubmit={e=>{e.preventDefault();saveRecord("events",{title:F("event").title,description:F("event").description,event_date:F("event").date,schedule:F("event").category});}}><h3><CalendarDays/> Tambah Event</h3><input placeholder="Nama event" value={F("event").title} onChange={e=>setF("event",{title:e.target.value})} required/><textarea placeholder="Deskripsi event" value={F("event").description} onChange={e=>setF("event",{description:e.target.value})}/><input type="date" value={F("event").date} onChange={e=>setF("event",{date:e.target.value})} required/><input placeholder="Rundown / jam (opsional)" value={F("event").category} onChange={e=>setF("event",{category:e.target.value})}/><button className="button primary">Simpan event</button></form>
          </div>
          <div className="panel manage-panel suggest-admin"><h3><Lightbulb size={18}/> Saran masuk <span className="count">{suggestions.length}</span></h3>{suggestions.length?suggestions.map(x=><div className="manage-row" key={x.id}><span className={`cat-tag cat-${x.category}`}>{(SUGGEST_CATS.find(c=>c[0]===x.category)||SUGGEST_CATS[3])[1]}</span><b className="suggest-body">{x.body}</b><small className="suggest-date">{dateLabel(x.created_at)}</small><button onClick={()=>deleteRecord("suggestions",x.id)} aria-label="Hapus saran"><Trash2 size={15}/></button></div>):<p className="subtle">Belum ada saran masuk.</p>}</div>
          <div className="panel manage-panel"><h3>Kelola konten</h3>{[...memories.map(x=>({...x,_table:"memories",_type:"Memory"})),...videos.map(x=>({...x,_table:"videos",_type:"Video"})),...timeline.filter(x=>x.id!=="origin").map(x=>({...x,_table:"timeline",_type:"Timeline"})),...events.map(x=>({...x,_table:"events",_type:"Event"}))].map(x=><div className="manage-row" key={x._table+x.id}><span>{x._type}</span><b>{x.title}</b><button onClick={()=>deleteRecord(x._table,x.id)} aria-label="Hapus"><Trash2 size={15}/></button></div>)}</div>
        </div>}
      </section>}
    </div></main>

    <footer className="footer"><div className="footer-brand"><img src={LOGO} alt="Casa mascot"/><span><b>Casa's World ♡</b><small>since 14 February 2026</small></span></div><p>Made with little memories and lots of love.</p><button onClick={()=>go("admin")}>Admin</button></footer>
    {toast&&<div className="toast" key={toastKey}>{toast}</div>}
  </div>;
}

function PageTitle({eyebrow,title,subtitle}){return <div className="page-title"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{subtitle}</p></div>;}
function SearchBar({value,onChange,placeholder}){return <div className="searchbar"><Search size={16}/><input value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}/></div>;}
function Empty({text}){return <div className="empty-state"><Sparkles size={22}/><p>{text}</p></div>;}

createRoot(document.getElementById("root")).render(<App/>);
