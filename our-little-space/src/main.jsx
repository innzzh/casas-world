import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { createClient } from "@supabase/supabase-js";
import {
  Home, Heart, Images, Video, CalendarDays, BookHeart, Music2, Search,
  Send, Camera, Plus, LogIn, LogOut, Trash2, Pencil, Play, Pause,
  Sparkles, Clock3, Menu, X, ChevronRight, Shuffle, Star, UploadCloud, Link2, ExternalLink,
  Trophy, Hourglass, Lock, Unlock, Mail, ArrowRight, ArrowLeft, PlayCircle, Lightbulb, Bug, Palette, RotateCcw, Check, Mic, Users, Dices, MessageCircle, RefreshCw, CalendarPlus, Globe, Zap, Megaphone, Brain, Feather, Crown, Headphones, Gamepad2, Leaf, Flame, Eye, CircleHelp, Smile, Moon, Ghost, Share2, Download, Cake
} from "lucide-react";
import awardsData from "./data/awards-1000jam.json";
import "./style.css";

const env = import.meta.env;
const supabase = env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY
  ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY) : null;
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
const LOGO = `${env.BASE_URL}casa-logo.jpg`;
// Mode demo: hanya aktif jika VITE_DEMO=true DAN Supabase belum dihubungkan.
// Dipakai untuk pratinjau; data hanya tersimpan sementara di browser dan hilang saat halaman dimuat ulang.
const DEMO = env.VITE_DEMO === "true" && !supabase;
const daysAgo = n => new Date(Date.now()-n*86400000).toISOString();
const daysAhead = n => { const d=new Date(Date.now()+n*86400000); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
const demoId = () => `demo-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;

const demoShot=(a,b,w,h,e)=>"data:image/svg+xml;utf8,"+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs><rect width='100%' height='100%' fill='url(#g)'/><circle cx='${w*.78}' cy='${h*.22}' r='${Math.min(w,h)*.12}' fill='#ffffff55'/><text x='50%' y='54%' font-size='${Math.min(w,h)*.22}' text-anchor='middle'>${e}</text></svg>`);
const seedMemories = [
  { id:"sample-1", title:"Awal cerita kita", description:"", image_url:LOGO, created_at:"2026-02-14" },
  ...(env.VITE_DEMO==="true"?[
    {id:"sample-2",title:"Contoh",image_url:"",photos:[demoShot("#ffd9a0","#e2709b",600,800,"🎤"),demoShot("#b9bdf5","#6f74d8",800,600,"🎮"),demoShot("#c9f0dd","#7fc9a6",600,600,"🍜")],taken_at:"2026-03-31",created_at:"2026-03-31"},
    {id:"sample-3",title:"Contoh",image_url:"",photos:[demoShot("#fde2ec","#f39abb",600,900,"🐧"),demoShot("#e4f1fd","#9fcbf2",800,560,"🌙"),demoShot("#fff4dc","#f2a13a",600,760,"🎂"),demoShot("#ebeaff","#8d92ff",700,700,"✨")],taken_at:"2026-02-21",created_at:"2026-02-21"}
  ]:[])
];
const TOP_NAV=["home","wishes","memories","videos","journey","hangout"];
const navItems = [
  ["home","Home",Home], ["wishes","Wish Wall",Heart], ["memories","Memory Lane",Images],
  ["videos","Video Archive",Video], ["journey","Our Journey",CalendarDays], ["awards","Awards",Trophy], ["hangout","Hangout",Gamepad2], ["birthdays","Birthdays",Cake], ["capsule","Future Letters",Mail], ["saran","Suggestions",Lightbulb]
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

function WishCard({w,number,onLike,expanded,onToggle,onDelete,commentCount=0}){
  const h=tilt(w.id); const rot=((h%5)-2)*0.9; const color=NOTE_COLORS[Math.abs(h)%NOTE_COLORS.length];
  const long=isLetter(w.body); const size=w.body.length<120?"note-lg":w.body.length<300?"note-md":"note-sm";
  const like=e=>{burst(e.clientX,e.clientY);onLike(w.id);};
  return <article id={`wish-${w.id}`} className={`wish-note note-${color} ${size}${expanded?" expanded":""}`} style={{"--rot":`${rot}deg`}}>
    <span className="tape"/>
    <div className="wish-meta"><span>WISH / {number}</span>{onDelete?<button type="button" className="wish-del" onClick={()=>onDelete(w.id)} aria-label="Hapus wish"><Trash2 size={14}/> Hapus</button>:<span>ANONIM ♡</span>}</div>
    <p className={long?"note-text clamp":"note-text"}>{w.body}</p>
    {long&&<button type="button" className="note-more" onClick={()=>onToggle(w.id)}>Baca selengkapnya →</button>}
    <div className="wish-foot"><small>{dateLabel(w.created_at)}</small><span className="foot-actions"><button type="button" className="comment-button" onClick={()=>onToggle(w.id)} aria-label={`${commentCount} balasan, buka untuk membalas`}><MessageCircle size={15}/> {commentCount}</button><button className="like-button" onClick={like}><Heart size={15}/> {w.likes||0}</button></span></div>
  </article>;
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
  const [night,setNight]=useState(()=>isNightHour(new Date()));
  useEffect(()=>{const t=setInterval(()=>setNight(isNightHour(new Date())),60000);return()=>clearInterval(t);},[]);
  useEffect(()=>{document.documentElement.classList.toggle("night",night);const m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",night?"#1b1e3d":"#eef0fa");},[night]);
  return night;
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
    <button type="button" className={`orb${shake?" poked":""}`} key={`o${shake}`} onClick={poke} aria-label="Sapa pinguin Casa"><span className="orb-ring"/><img src={LOGO} alt="Maskot Casa's World"/>{bday.length>0&&<span className="party-hat" aria-hidden="true"><i/></span>}</button>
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
  useEffect(()=>{ if(!supabase) return; load(); const ch=supabase.channel("casa-moods").on("postgres_changes",{event:"INSERT",schema:"public",table:"moods"},load).subscribe(); return()=>{supabase.removeChannel(ch);}; },[load]);
  const pick=async(m,e)=>{
    if(mine) return; burst(e.clientX,e.clientY);
    setMine(m); setCounts(c=>({...c,[m]:(c[m]||0)+1}));
    try{localStorage.setItem(`casa-mood-${todayKey()}`,m);}catch{}
    if(supabase){const {error}=await supabase.from("moods").insert({mood:m}); if(error){setMine("");setCounts(c=>({...c,[m]:Math.max(0,(c[m]||1)-1)}));try{localStorage.removeItem(`casa-mood-${todayKey()}`);}catch{}}}
  };
  const total=Object.values(counts).reduce((a,b)=>a+b,0);
  const top=MOODS.reduce((a,m)=>(counts[m[0]]||0)>(counts[a[0]]||0)?m:a,MOODS[0]);
  return <div className="fun-card glass mood-card">
    <span className="eyebrow">Mood hari ini</span>
    <h3>{total?<>Kebanyakan lagi <em>{top[2]}</em> {top[1]}</>:"Gimana harimu?"}</h3>
    <div className="mood-row">{MOODS.map(([k,emo,label])=>{const n=counts[k]||0;const pct=total?Math.round(n/total*100):0;return <button type="button" key={k} className={`mood-btn${mine===k?" on":""}${mine&&mine!==k?" dim":""}`} onClick={e=>pick(k,e)} disabled={!!mine} aria-label={`${label}, ${n} orang`}>
      <span className="mood-emo">{emo}</span><span className="mood-bar"><i style={{height:`${mine?Math.max(6,pct):0}%`}}/></span><small>{mine?`${pct}%`:label}</small>
    </button>;})}</div>
    <p className="fun-note">{mine?`Makasih! ${total} orang udah cerita hari ini, semuanya anonim.`:"Pilih satu, anonim. Bisa diisi sekali sehari."}</p>
  </div>;
}
function HugButton(){
  const [total,setTotal]=useState(DEMO?2481:null); const [pop,setPop]=useState(0); const pending=useRef(0); const timer=useRef();
  useEffect(()=>{ if(!supabase) return;
    supabase.from("hugs").select("total").eq("id",1).maybeSingle().then(({data})=>{if(data)setTotal(Number(data.total));});
    const ch=supabase.channel("casa-hugs").on("postgres_changes",{event:"UPDATE",schema:"public",table:"hugs"},p=>{if(p.new?.total!=null)setTotal(t=>Math.max(t||0,Number(p.new.total)+pending.current));}).subscribe();
    return()=>{supabase.removeChannel(ch);};
  },[]);
  const hug=e=>{
    burst(e.clientX,e.clientY); setPop(p=>p+1); setTotal(t=>(t||0)+1);
    if(!supabase) return; pending.current+=1; clearTimeout(timer.current);
    timer.current=setTimeout(async()=>{const n=Math.min(pending.current,20); pending.current-=n; const {data,error}=await supabase.rpc("add_hugs",{n}); if(!error&&data!=null) setTotal(t=>Math.max(t||0,Number(data)+pending.current));},700);
  };
  return <div className="fun-card glass hug-card">
    <span className="eyebrow">Peluk bareng</span>
    <button type="button" className="hug-btn" onClick={hug} aria-label="Kirim pelukan untuk Casa"><span className="hug-ring" key={pop}/><Heart size={30} fill="currentColor"/></button>
    <h3><b>{total==null?"—":Number(total).toLocaleString("id-ID")}</b> pelukan untuk Casa ♡</h3>
    <p className="fun-note">Pencet sebanyak yang kamu mau. Angkanya naik bareng semua orang.</p>
  </div>;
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
    g.textAlign="center"; g.fillStyle="#fff"; g.font=`600 64px ${serif}`; g.fillText("Casa's World",W/2,410);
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
    g.fillStyle="#fff"; g.font=`700 28px ${sans}`; g.fillText(host||"Casa's World",W/2,H-150); g.textAlign="left";
  } else {
    const fy=H-(fmt==="post"?110:96), dark=!light;
    drawLogo(cx+44,fy,44,dark?null:"#fff");
    g.fillStyle=dark?"#fff":"#23264a"; g.font=`600 50px ${serif}`; g.fillText("Casa's World",cx+108,fy+6);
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
  const msg=`“${quote}”\n\n— wish anonim di Casa's World ♡`;
  const fileName=`casa-wish-${number||"x"}-${fmt}.png`;
  const shareImage=async()=>{ if(!blobRef.current) return; setBusy(true);
    try{ const file=new File([blobRef.current],fileName,{type:"image/png"});
      if(navigator.canShare&&navigator.canShare({files:[file]})){ await navigator.share({files:[file],title:"Casa's World",text:"wish anonim di Casa's World ♡"}); }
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
    <div className="share-sheet" onClick={e=>e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Bagikan wish">
      <div className="share-head"><div><span className="eyebrow">Bagikan wish</span><h3>Pilih ukuran</h3></div><button type="button" className="reader-x" onClick={onClose} aria-label="Tutup"><X size={18}/></button></div>
      <div className="share-tabs">{SHARE_FORMATS.map(f=><button type="button" key={f.id} className={fmt===f.id?"on":""} onClick={()=>setFmt(f.id)}><b>{f.label}</b><small>{f.size}</small></button>)}</div>
      <div className={`share-preview fmt-${fmt}`}>{preview?<img src={preview} alt={`Pratinjau ${F.label}`}/>:<span className="share-loading"/>}</div>
      <p className="share-hint">Cocok untuk {F.hint}</p>
      <div className="share-main"><button type="button" className="button primary" disabled={!preview||busy} onClick={shareImage}><Share2 size={16}/> Bagikan gambar</button><button type="button" className="button ghost" disabled={!preview} onClick={download}><Download size={16}/> Simpan</button></div>
      <div className="share-socials">{socials.map(s=><button type="button" key={s.id} onClick={s.go}><span style={{background:s.bg}}>{s.id==="copy"?<Link2 size={18}/>:ico[s.id]}</span><small>{s.label}</small></button>)}</div>
    </div>
  </div>;
}

function HeroArt({wishCount,memory,nextEvent,onGo,onMusic,start,night,bday=[]}){
  const now=useNow(); const diff=Math.max(0,now-start.getTime());
  const d=Math.floor(diff/86400000), h=Math.floor(diff/3600000)%24, m=Math.floor(diff/60000)%60, sec=Math.floor(diff/1000)%60;
  const pad=n=>String(n).padStart(2,"0");
  return <div className="hero-art" aria-label="Sorotan">
    <span className="snow" aria-hidden="true">{Array.from({length:14},(_,k)=><i key={k} style={{left:`${(k*37)%100}%`,animationDelay:`${-(k*1.7)%12}s`,animationDuration:`${9+(k%5)*2}s`,width:4+(k%3)*2,height:4+(k%3)*2}}/>)}</span>
    <PenguinOrb night={night} bday={bday}/>
    <button type="button" className="float-chip fc-live" onClick={()=>onGo("journey")} aria-label={`Sudah bersama ${d} hari ${h} jam ${m} menit`}><span className="live-dot"/><span className="fc-time"><b>{d}</b><i>d</i> <b>{pad(h)}</b><i>h</i> <b>{pad(m)}</b><i>m</i> <b>{pad(sec)}</b><i>s</i></span><small>together</small></button>
    <button type="button" className="float-card fc-polaroid" onClick={()=>onGo("memories")}>
      <span className="pol-img">{memory?.image_url?<img src={memory.image_url} alt=""/>:<span className="pol-empty"><Images size={22}/></span>}</span>
      <small>Memory Lane</small>
    </button>
    <button type="button" className="float-card fc-wish" onClick={()=>onGo("wishes")}><Heart size={16} fill="currentColor"/><span><b>{wishCount}</b> wishes</span></button>
    <button type="button" className="float-chip fc-event" onClick={()=>onGo("hangout")}><Gamepad2 size={15}/>{nextEvent?<span>Next: <b>{nextEvent.title}</b></span>:<span>Game night?</span>}</button>
    <button type="button" className="float-chip fc-music" onClick={onMusic}><Music2 size={15}/> Play our songs</button>
  </div>;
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
function GalleryViewer({photos,index,onClose,onIndex}){
  const touch=useRef(null); const open=index!=null&&index>=0&&photos[index];
  useEffect(()=>{ if(!open) return; const k=e=>{if(e.key==="Escape")onClose(); if(e.key==="ArrowRight")onIndex(i=>Math.min(photos.length-1,i+1)); if(e.key==="ArrowLeft")onIndex(i=>Math.max(0,i-1));}; window.addEventListener("keydown",k); const o=document.body.style.overflow; document.body.style.overflow="hidden"; return()=>{window.removeEventListener("keydown",k);document.body.style.overflow=o;}; },[open,photos.length,onClose,onIndex]);
  if(!open) return null;
  const go=d=>onIndex(i=>Math.max(0,Math.min(photos.length-1,i+d)));
  return <div className="gal-view" onClick={onClose} role="dialog" aria-modal="true" aria-label="Foto">
    <div className="gal-stage" onClick={e=>e.stopPropagation()} onTouchStart={e=>{touch.current=e.touches[0].clientX;}} onTouchEnd={e=>{if(touch.current==null)return;const dx=e.changedTouches[0].clientX-touch.current;if(Math.abs(dx)>40)go(dx<0?1:-1);touch.current=null;}}>
      <img key={photos[index].key} src={photos[index].src} alt=""/>
    </div>
    <button type="button" className="gal-x" onClick={onClose} aria-label="Tutup"><X size={20}/></button>
    {index>0&&<button type="button" className="gal-nav prev" onClick={e=>{e.stopPropagation();go(-1);}} aria-label="Foto sebelumnya"><ArrowLeft size={20}/></button>}
    {index<photos.length-1&&<button type="button" className="gal-nav next" onClick={e=>{e.stopPropagation();go(1);}} aria-label="Foto berikutnya"><ArrowRight size={20}/></button>}
    <span className="gal-count">{index+1} / {photos.length}</span>
  </div>;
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
      <div className="mem-info"><span className="tag">{m.category||"Memory"}</span><h3>{m.title}</h3>{m.description&&<p>{m.description}</p>}<small>{dateLabel(memDate(m))}{photos.length>1?` · ${photos.length} foto`:""}</small></div>
    </div>
  </div>;
}

// ── Komentar anonim di wish ──
const DEMO_COMMENTS=["setuju bangett 🥹","aaa ini manis banget","peluk jauh dari sini ♡","semoga terus bareng yaa","wkwk relate parah"];
function useWishComments(wishes,notify){
  const [list,setList]=useState([]);
  const load=useCallback(async()=>{ if(!supabase) return; const {data,error}=await supabase.from("wish_comments").select("*").order("created_at",{ascending:true}).limit(2000); if(!error&&data) setList(data); },[]);
  useEffect(()=>{ if(!supabase) return; load(); const ch=supabase.channel("casa-wish-comments").on("postgres_changes",{event:"*",schema:"public",table:"wish_comments"},load).subscribe(); return()=>{supabase.removeChannel(ch);}; },[load]);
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
  const submit=async e=>{e.preventDefault(); if(!canSend) return; setBusy(true); const ok=await onAdd(wishId,text,named?name:""); setBusy(false); if(ok) setText("");};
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

function WishReader({w,number,onLike,onClose,notify,onDelete,comments,onComment,onRemoveComment,isAdmin}){
  const [sharing,setSharing]=useState(false);
  useEffect(()=>{setSharing(false);},[w?.id]);
  const closeShare=useCallback(()=>setSharing(false),[]);
  useEffect(()=>{ if(!w) return; const k=e=>{if(e.key==="Escape"&&!document.querySelector(".share-sheet"))onClose();}; window.addEventListener("keydown",k); const o=document.body.style.overflow; document.body.style.overflow="hidden"; return()=>{window.removeEventListener("keydown",k);document.body.style.overflow=o;}; },[w,onClose]);
  if(!w) return null;
  const color=NOTE_COLORS[Math.abs(tilt(w.id))%NOTE_COLORS.length];
  return <div className="reader-backdrop" onClick={onClose}>
    <article className={`reader-card wish-note note-${color}`} onClick={e=>e.stopPropagation()} role="dialog" aria-modal="true">
      <div className="wish-meta"><span>WISH / {number||"—"}</span><button type="button" className="reader-x" onClick={onClose} aria-label="Tutup"><X size={18}/></button></div>
      <div className="reader-body"><p className="note-text">{w.body}</p><WishComments key={w.id} wishId={w.id} comments={comments||[]} onAdd={onComment} onRemove={onRemoveComment} isAdmin={isAdmin}/></div>
      <div className="wish-foot"><small>{dateLabel(w.created_at)} · anonim ♡</small><span className="reader-actions">{onDelete&&<button type="button" className="wish-del solid" onClick={async()=>{if(await onDelete(w.id))onClose();}} aria-label="Hapus wish"><Trash2 size={15}/></button>}<button type="button" className="share-button" onClick={()=>setSharing(true)}><Share2 size={15}/> Bagikan</button><button className="like-button" onClick={e=>{burst(e.clientX,e.clientY);onLike(w.id);}}><Heart size={15}/> {w.likes||0}</button></span></div>
    </article>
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
  return <div className="feat-card glass" onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)}>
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
const DEFAULT_GAMES=["Mobile Legends","Honor of Kings","PUBG","Roblox","Among Us","Ludo","Valorant","Mafia","Stumble Guys","Undercover","Hide n Seek"];
const TOPICS={
  "Random":["Kalau bisa pindah ke dunia game mana pun, mau tinggal di game apa?","Makanan apa yang selalu bikin mood balik?","Lagu apa yang lagi diputer terus minggu ini?","Kalau Casa's World punya maskot kedua, hewan apa?","Hal paling random yang kamu beli tahun ini?","Kalau besok libur sehari penuh, ngapain?","Emoji yang paling sering kamu pakai dan kenapa?","Siapa karakter fiksi yang paling mirip kamu?"],
  "Deep talk":["Momen kecil apa yang bikin kamu bersyukur minggu ini?","Apa yang pengen kamu bilang ke diri kamu setahun lalu?","Hal apa yang lagi kamu perjuangkan diam-diam?","Kapan terakhir kali kamu merasa benar-benar tenang?","Kebiasaan baru apa yang pengen kamu mulai?","Apa arti 'rumah' buat kamu?"],
  "Game":["Game pertama yang bikin kamu jatuh cinta sama game?","Rage quit paling legendaris yang pernah kamu alamin?","Kalau bikin game sendiri, genrenya apa?","Role favorit kamu kalau main bareng?","Game apa yang pengen dimainin bareng satu server?","Skill paling ga berguna yang kamu kuasai di game?"],
  "Kalau kamu…":["Kalau kamu jadi admin sehari, aturan baru apa yang dibuat?","Kalau kamu bisa punya satu kekuatan super, pilih apa?","Kalau kamu harus nyanyi satu lagu di karaoke sekarang, lagu apa?","Kalau kamu jadi hantu, mau gangguin siapa duluan? wkwk","Kalau kamu bisa makan malam sama satu orang terkenal, siapa?","Kalau kamu menang lotre, barang pertama yang dibeli?"]
};
function GameSpinner({games}){
  const list=games.length?games:DEFAULT_GAMES; const n=list.length;
  const [rot,setRot]=useState(0); const [spinning,setSpinning]=useState(false); const [pick,setPick]=useState(null);
  const colors=["#c3c7f2","#ffd6e4","#ffe3c2","#d9f1e6","#e4e6ff","#ffeef4"];
  const spin=()=>{ if(spinning) return; const k=Math.floor(Math.random()*n); const seg=360/n; const target=rot+360*5+(360-(k*seg+seg/2))-(rot%360); setPick(null); setSpinning(true); setRot(target); setTimeout(()=>{setSpinning(false);setPick(list[k]);burst(window.innerWidth/2,window.innerHeight/2);},4200); };
  const R=150,C=160;
  return <div className="hang-card spinner-card glass">
    <div className="hang-head"><span className="hang-icon"><Dices size={18}/></span><div><b>Game Night Spinner</b><small>Bingung main apa? Putar aja.</small></div></div>
    <div className="wheel-wrap">
      <span className="wheel-pointer"/>
      <svg viewBox="0 0 320 320" className="wheel" style={{transform:`rotate(${rot}deg)`,transition:spinning?"transform 4.2s cubic-bezier(.12,.75,.1,1)":"none"}}>
        {list.map((g,i)=>{const a0=(i/n)*2*Math.PI-Math.PI/2,a1=((i+1)/n)*2*Math.PI-Math.PI/2;const large=a1-a0>Math.PI?1:0;const x0=C+R*Math.cos(a0),y0=C+R*Math.sin(a0),x1=C+R*Math.cos(a1),y1=C+R*Math.sin(a1);const mid=(a0+a1)/2;let deg=mid*180/Math.PI;const nd=((deg%360)+360)%360;if(nd>90&&nd<270)deg+=180;
          return <g key={i}><path d={`M${C} ${C} L${x0} ${y0} A${R} ${R} 0 ${large} 1 ${x1} ${y1}Z`} fill={colors[i%colors.length]} stroke="#fff" strokeWidth="3"/><text x={C+R*0.6*Math.cos(mid)} y={C+R*0.6*Math.sin(mid)} transform={`rotate(${deg} ${C+R*0.6*Math.cos(mid)} ${C+R*0.6*Math.sin(mid)})`} textAnchor="middle" dominantBaseline="middle" className="wheel-text">{g.length>15?g.slice(0,14)+"…":g}</text></g>;})}
        <circle cx={C} cy={C} r="30" fill="#fff" stroke="#e4e6f7" strokeWidth="3"/>
      </svg>
      <button type="button" className="wheel-btn" onClick={spin} disabled={spinning}>{spinning?"…":"Spin"}</button>
    </div>
    <div className="wheel-result" aria-live="polite">{pick?<><small>Tonight we play</small><b key={pick}>{pick}</b></>:<small>{spinning?"Lagi muter…":"Tekan Spin untuk memilih"}</small>}</div>
  </div>;
}
function TopicDeck(){
  const cats=Object.keys(TOPICS); const [cat,setCat]=useState(cats[0]); const [idx,setIdx]=useState(()=>Math.floor(Math.random()*TOPICS[cats[0]].length)); const [flip,setFlip]=useState(0);
  const next=()=>{const arr=TOPICS[cat];let k=idx;if(arr.length>1)while(k===idx)k=Math.floor(Math.random()*arr.length);setIdx(k);setFlip(f=>f+1);};
  const pickCat=c=>{setCat(c);setIdx(Math.floor(Math.random()*TOPICS[c].length));setFlip(f=>f+1);};
  return <div className="hang-card topic-card glass">
    <div className="hang-head"><span className="hang-icon"><MessageCircle size={18}/></span><div><b>Topic of the Night</b><small>Buat yang lagi sepi di voice</small></div></div>
    <div className="chips">{cats.map(c=><button key={c} type="button" className={cat===c?"chip on":"chip"} onClick={()=>pickCat(c)}>{c}</button>)}</div>
    <div className="topic-q" key={flip}><span>“</span>{TOPICS[cat][idx%TOPICS[cat].length]}</div>
    <button type="button" className="cta-pill" onClick={next}>Next topic <span className="cta-arrow"><RefreshCw size={15}/></span></button>
  </div>;
}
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
  useEffect(()=>{ if(!supabase||!ids) return; load(); const ch=supabase.channel("casa-bday-cheers").on("postgres_changes",{event:"*",schema:"public",table:"birthday_cheers"},load).subscribe(); return()=>{supabase.removeChannel(ch);}; },[load,ids]);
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
  useEffect(()=>{ load(); if(!supabase) return; const ch=supabase.channel("casa-bday-notes").on("postgres_changes",{event:"*",schema:"public",table:"birthday_notes"},load).subscribe(); return()=>{supabase.removeChannel(ch);}; },[load]);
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
  const [timeline,setTimeline] = useState([{id:"origin",title:"Casa's World dibuat",description:"Hari pertama perjalanan komunitas kita dimulai.",event_date:SERVER_START,kind:"milestone"}]);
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
  const night = useNight();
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
  const [bdayRequests,setBdayRequests] = useState(DEMO?[{id:"r1",name:"Contoh Natt",day:8,month:3,created_at:new Date().toISOString()}]:[]);
  const [search,setSearch] = useState("");
  const [toast,setToast] = useState("");
  const [session,setSession] = useState(null);
  const [isAdmin,setIsAdmin] = useState(false);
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
      .subscribe();
    return ()=>{supabase.removeChannel(channel);};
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
        urls.push(supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl);
        continue;
      }
      const f=files[n];
      const safeName=f.name.replace(/[^a-zA-Z0-9._-]/g,"-");
      const path=`${Date.now()}-${n}-${safeName}`;
      const {error:uploadError}=await supabase.storage.from(bucket).upload(path,f,{upsert:false});
      if(uploadError){setBusy(false);setUploadProgress("");notify(`Foto ke-${n+1} gagal diunggah: `+uploadError.message);return;}
      urls.push(supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl);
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
    if(DEMO){const drop=list=>list.filter(x=>x.id!==id);({memories:setMemories,videos:setVideos,timeline:setTimeline,events:setEvents,wishes:setWishes,suggestions:setSuggestions,birthdays:setBirthdays}[table])(drop);notify("Konten dihapus. (demo)");return true;}
    if(!confirm(table==="wishes"?"Hapus wish ini? Tidak bisa dikembalikan.":"Hapus konten ini?")) return false;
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
    if(target===page){window.scrollTo({top:0,behavior:"smooth"});return;}
    const apply=()=>{setPage(target);setSearch("");window.scrollTo({top:0});};
    const reduce=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if(document.startViewTransition&&!reduce){document.startViewTransition(()=>flushSync(apply));}else apply();
  }
  useEffect(()=>{ if(!mobileOpen) return; const k=e=>{if(e.key==="Escape")setMobileOpen(false);}; document.addEventListener("keydown",k); return()=>document.removeEventListener("keydown",k); },[mobileOpen]);
  function randomize(){if(!memories.length){notify("Belum ada memory untuk diacak.");return;}setRandomMemory({...memories[Math.floor(Math.random()*memories.length)],_k:Date.now()});}

  return <div className="app">
    <GalleryViewer photos={galleryPhotos} index={galleryIdx} onIndex={setGalleryIdx} onClose={closeGallery}/>
    <WishReader w={readingId?wishes.find(x=>x.id===readingId):null} number={readingId?wishNumbers[readingId]:null} onLike={likeWish} onClose={closeReader} notify={notify} onDelete={isAdmin?id=>deleteRecord("wishes",id):null} comments={readingId?wishComments.byWish[readingId]:[]} onComment={wishComments.add} onRemoveComment={wishComments.remove} isAdmin={isAdmin}/>
    <div className="bg-blobs"><i></i><i></i><i></i></div>
    {DEMO&&<div className="demo-banner"><Sparkles size={14}/> Mode pratinjau · data contoh, perubahan hilang saat halaman dimuat ulang{page!=="admin"&&<button onClick={()=>go("admin")}>Coba dashboard admin</button>}</div>}
    {bdayNames.length>0&&page!=="birthdays"&&<button type="button" className="bday-ribbon" onClick={()=>go("birthdays")}><span className="br-track">{Array.from({length:2},(_,k)=><span key={k}>🎂 Hari ini ulang tahun <b>{bdayNames.join(" & ")}</b> · ketuk buat ikut rayain 🎉 · tiup lilin, buka kado pesan, nyanyi bareng 🎈 · </span>)}</span></button>}
    <header className={scrolled?"header-wrap scrolled":"header-wrap"}><div className="header">
      <button className="brand" onClick={()=>{if(!secretTap())go("home");}}><img src={LOGO} alt="Logo"/><span><b>Casa's World</b><small>since 14.02.2026</small></span></button>
      <div className={mobileOpen?"nav-backdrop show":"nav-backdrop"} onClick={()=>setMobileOpen(false)} aria-hidden="true"/>
      <nav className={mobileOpen?"nav nav-open":"nav"}>
        {navItems.map(([id,label,Icon],n)=><button key={id} style={{"--i":n}} className={`${page===id?"nav-item active":"nav-item"}${TOP_NAV.includes(id)?"":" nav-extra"}`} onClick={()=>go(id)}><span className="nav-ico"><Icon size={16}/></span><span className="nav-label">{label}</span></button>)}
      </nav>
      <div className="header-actions">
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

    <main className="container"><div className="page-anim" key={page}>
      {page==="home" && <>
        <section className="hero2">
          <div className="hero2-body">
            {bdayNames.length?<button type="button" className="hero2-kicker bday-kicker" onClick={()=>go("birthdays")}>🎂 Happy birthday, {bdayNames.join(" & ")}!</button>:night?<span className="hero2-kicker night-kicker">Good night, Casa 🌙</span>:<span className="hero2-kicker">Wishes <i/> Memories <i/> Journey</span>}
            <h1>Casa's <em>World</em></h1>
            <p>A little corner of the internet for our wishes, late-night voice calls, game nights, and every moment we share.</p>
            <div className="hero2-actions">
              <button className="cta-pill big" onClick={()=>go("memories")}>Explore memories <span className="cta-arrow"><ArrowRight size={17}/></span></button>
              <button className="play-link" onClick={()=>go("videos")}><span className="play-dot"><Play size={15} fill="currentColor"/></span>Watch moments</button>
            </div>
          </div>
          <HeroArt night={night} bday={bdayNames} wishCount={wishes.length} memory={latestMemory} nextEvent={nextEvent} onGo={go} start={new Date(`${SERVER_START}T00:00:00`)} onMusic={()=>{if(!spotifySrc){notify("Admin belum mengisi playlist Spotify.");return;}setPlayerState("open");}}/>
        </section>

        <section className="hero-cards">
          <FeaturedWish wishes={wishes} onOpen={()=>go("wishes")} onLike={likeWish} numbers={wishNumbers} onRead={setReadingId}/>
          <LiveStats start={new Date(`${SERVER_START}T00:00:00`)} wishes={wishes.length} memories={memories.length}/>
          <button className="cta-card" onClick={()=>go("capsule")}>
            <span className="cta-card-top"><img src={LOGO} alt=""/><span className="cta-card-arrow"><ArrowRight size={18}/></span></span>
            <b>Letters to Future Us</b>
            <small>Write a letter now, everyone reads it later.</small>
          </button>
        </section>

        <section className="section">
          <div className="section-head"><div><span className="eyebrow">Today at Casa</span><h2>How's everyone?</h2></div></div>
          <BirthdayBanner list={birthdays} onOpen={()=>go("birthdays")}/>
          <div className="fun-row"><MoodToday/><HugButton/></div>
        </section>

        <section className="section">
          <div className="section-head"><div><span className="eyebrow">Explore</span><h2>Our little corners</h2></div></div>
          <div className="bento">
            <button className="tile tile-wish" onClick={()=>go("wishes")}>
              <span className="tile-top"><Heart size={18}/> Wish Wall</span>
              <span className="tile-quote">{latestWish?`“${excerpt(latestWish.body,110)}”`:"A place to leave wishes, no names attached."}</span>
              <span className="tile-foot">{wishes.length?`${wishes.length} wishes pinned`:"Be the first"} <ChevronRight size={16}/></span>
            </button>
            <button className="tile tile-memory" onClick={()=>go("memories")} style={latestMemory?.image_url?{"--bg":`url("${new URL(latestMemory.image_url,window.location.href).href}")`}:undefined}>
              <span className="tile-shade"/>
              <span className="tile-top"><Images size={18}/> Memory Lane</span>
              <span className="tile-foot"><span><b>Our gallery</b><small>{galleryPhotos.length} photos</small></span><ChevronRight size={16}/></span>
            </button>
            <button className="tile tile-video" onClick={()=>go("videos")}>
              <span className="tile-top"><Video size={18}/> Video Archive</span>
              <span className="tile-play"><Play size={18} fill="currentColor"/></span>
              <span className="tile-foot">{videos.length?`${videos.length} videos`:"Coming soon"} <ChevronRight size={16}/></span>
            </button>
            <button className="tile tile-journey" onClick={()=>go("journey")}>
              <span className="tile-top"><CalendarDays size={18}/> Our Journey</span>
              {nextEvent?<span className="tile-event"><small>Next up</small><b>{nextEvent.title}</b><small>{dateLabel(nextEvent.event_date)}</small></span>:<span className="tile-event"><b>History & agenda</b><small>No upcoming events yet</small></span>}
              <span className="tile-foot">See the journey <ChevronRight size={16}/></span>
            </button>
            <button className="tile tile-hangout" onClick={()=>go("hangout")}>
              <span className="tile-top"><Gamepad2 size={18}/> Hangout</span>
              <span className="tile-event"><b>Voice, games & talks</b><small>Game spinner · topics · next event</small></span>
              <span className="tile-foot">Let's hang out <ChevronRight size={16}/></span>
            </button>
            <button className="tile tile-capsule" onClick={()=>go("capsule")}>
              <span className="tile-top"><Mail size={18}/> Future Letters</span>
              <span className="tile-capsule-body"><Lock size={20}/><span><b>{(DEMO?demoCapsules.length:capsuleStats.sealed)} letters sealed</b><small>Opens {dateLabel(anniversary.toISOString())}</small></span></span>
              <span className="tile-foot">Write to the future <ChevronRight size={16}/></span>
            </button>
            <button className="tile tile-awards" onClick={()=>go("awards")}>
              <span className="tile-top"><Trophy size={18}/> Awards</span>
              <span className="tile-event"><b>{awardsData.awards.length} titles</b><small>1000 hours edition</small></span>
              <span className="tile-foot">Open the envelopes <ChevronRight size={16}/></span>
            </button>
            <button className="tile tile-guest" onClick={()=>go("saran")}>
              <span className="tile-top"><Lightbulb size={18}/> Suggestions</span>
              <span className="tile-line">Got an idea to make this place even better?</span>
              <span className="tile-foot">Send a suggestion <ChevronRight size={16}/></span>
            </button>
          </div>
        </section>

        {wishes.length>2&&<section className="section whispers">
          <div className="section-head"><div><span className="eyebrow">From the Wish Wall</span><h2>Little whispers</h2></div><button className="link-button" onClick={()=>go("wishes")}>See all <ChevronRight size={15}/></button></div>
          <div className="marquee" aria-label="Potongan wish"><div className="marquee-track">{[...marqueeWishes,...marqueeWishes].map((w,i)=><figure className={`whisper note-${NOTE_COLORS[i%marqueeWishes.length%NOTE_COLORS.length]}`} key={i} aria-hidden={i>=marqueeWishes.length}>{excerpt(w.body,120)}</figure>)}</div></div>
        </section>}

        <section className="section">
          <div className="section-head"><div><span className="eyebrow">From the archive</span><h2>A random memory</h2></div><button className="link-button" onClick={randomize}><Shuffle size={14}/> Shuffle</button></div>
          {randomMemory ? <div className="random-card" key={randomMemory._k}><img src={randomMemory.image_url} alt={randomMemory.title}/><div><h3>{randomMemory.title}</h3><p>{randomMemory.description}</p><small>{dateLabel(randomMemory.created_at)}</small></div></div> : <button className="random-empty" onClick={randomize}><Shuffle size={18}/> Tap to open a random memory</button>}
        </section>
      </>}

      {page==="wishes" && <section className="page">
        <PageTitle eyebrow="LEAVE A LITTLE LIGHT" title="Wish Wall ♡" subtitle="Tuliskan harapanmu. Identitasmu aman."/>
        <WishSpotlight wishes={wishes} onOpen={showWish}/>
        <form className="wish-form note-form" onSubmit={submitWish}><span className="tape"/><label htmlFor="wish-input">Tulis wish-mu ♡</label><textarea id="wish-input" value={wishText} onChange={e=>setWishText(e.target.value)} maxLength={3000} placeholder="Semoga Casa's World selalu jadi tempat yang menyenangkan..." required/><div className="form-bottom"><small>Anonim · {wishText.length}/3000</small><button className="button primary"><Send size={15}/> Tempel di dinding</button></div></form>
        {wishes.length>0&&<div className="wish-toolbar"><span>{wishes.length} wish tertempel</span><div className="chips">{[["new","Terbaru"],["love","Paling disayang"],["random","Acak"]].map(([k,l])=><button key={k} type="button" className={wishSort===k?"chip on":"chip"} onClick={()=>{setWishSort(k);if(k==="random")setShuffleSeed(Date.now());}}>{k==="random"&&<Shuffle size={13}/>}{l}</button>)}</div></div>}
        <div className="wish-board" key={wishSort+shuffleSeed}>{sortedWishes.map(w=><WishCard key={w.id} w={w} number={wishNumbers[w.id]} onLike={likeWish} expanded={!!expandedWishes[w.id]} onToggle={toggleWish} onDelete={isAdmin?id=>deleteRecord("wishes",id):null} commentCount={(wishComments.byWish[w.id]||[]).length}/>)}</div>
        {!wishes.length&&<Empty text="Belum ada wish. Jadilah yang pertama meninggalkan harapan. ♡"/>}
      </section>}

      {page==="memories" && <section className="page">
        <PageTitle eyebrow="OUR SHARED MOMENTS" title="Memory Lane" subtitle="Potongan kecil perjalanan kita."/>
        {galleryPhotos.length?<div className="gallery">{galleryPhotos.map((ph,i)=><button type="button" key={ph.key} className="gal-item" style={{"--d":`${Math.min(i,24)*45}ms`}} onClick={()=>setGalleryIdx(i)} aria-label={`Buka foto ${i+1}`}><img src={thumbOf(ph.src)} alt="" loading={i<8?"eager":"lazy"} decoding="async" onLoad={e=>e.currentTarget.parentElement.classList.add("ready")} onError={e=>{const im=e.currentTarget; if(im.src!==ph.src){im.src=ph.src;} else im.parentElement.classList.add("ready");}}/></button>)}</div>:<Empty text="Belum ada foto."/>}
      </section>}

      {page==="videos" && <section className="page">
        <PageTitle eyebrow="PRESS PLAY, REMEMBER" title="Video Archive" subtitle="Putar kembali momen yang pernah kita buat bersama."/>
        <SearchBar value={search} onChange={setSearch} placeholder="Cari video..."/>
        <div className="video-grid">{filteredVideos.map(v=><article className="video-card" key={v.id}><VideoPlayer video={v}/><div><span className="tag">{v.category||"Video"}</span><h3>{v.title}</h3><p>{v.description}</p></div></article>)}</div>
        {!filteredVideos.length&&<Empty text="Belum ada video di arsip. Admin bisa mengunggah video melalui dashboard."/>}
      </section>}

      {page==="journey" && <section className="page">
        <PageTitle eyebrow="Then, now & always" title="Our Journey" subtitle="Sejarah, kegiatan, dan cerita yang terus berjalan sejak 14 Februari 2026."/>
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
      {page==="hangout" && <section className="page">
        <PageTitle eyebrow="Games · Talks · Events" title="Hangout" subtitle="Mau main apa malam ini, topik buat ngobrol di voice, dan event berikutnya."/>
        <div className="hang-grid">
          <NextEvent events={events}/>
          <GameSpinner games={gamesList}/>
          <TopicDeck/>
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
          <div className="admin-top"><div><h2>Halo, Admin ♡</h2><p>Tambahkan kenangan dan atur perjalanan komunitas.</p></div><button className="button ghost" onClick={signOut}><LogOut size={15}/> Logout</button></div>
          <div className="admin-stats"><div><b>{wishes.length}</b><small>Wish tampil</small></div><div><b>{memories.length}</b><small>Memory</small></div><div><b>{videos.length}</b><small>Video</small></div><div><b>{events.length}</b><small>Event</small></div></div>
          <div className="admin-grid">
            <form className="panel admin-form" onSubmit={e=>uploadAsset(e,"memory")}><h3><Camera/> Tambah Foto</h3>
              <label className="mem-drop"><input type="file" accept="image/*" multiple onChange={e=>{const add=[...(e.target.files||[])];setMemFiles(f=>[...f,...add].slice(0,30));e.target.value="";}}/><UploadCloud size={20}/><span><b>Pilih foto</b><small>Bisa beberapa sekaligus, maksimal 30</small></span></label>
              {memFiles.length>0&&<div className="mem-picks">{memFiles.map((f,k)=><MemPick key={k+f.name} file={f} first={false} onRemove={()=>setMemFiles(x=>x.filter((_,j)=>j!==k))}/>)}</div>}
              
              <button className="button primary" disabled={busy||!memFiles.length}><UploadCloud size={15}/> {busy&&uploadProgress?uploadProgress:memFiles.length>1?`Upload ${memFiles.length} foto`:"Upload foto"}</button></form>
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
            <form className="panel admin-form" onSubmit={saveBirthday}><h3><Cake/> Tambah Ulang Tahun</h3><input placeholder="Nama (panggilan di Casa)" value={F("bday").title} onChange={e=>setF("bday",{title:e.target.value})} maxLength={40} required/><div className="bday-pick"><select value={F("bday").day||""} onChange={e=>setF("bday",{day:e.target.value})} required aria-label="Tanggal"><option value="">Tanggal</option>{Array.from({length:31},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}</select><select value={F("bday").month||""} onChange={e=>setF("bday",{month:e.target.value})} required aria-label="Bulan"><option value="">Bulan</option>{BULAN.map((b,i)=><option key={b} value={i+1}>{b}</option>)}</select></div><small className="subtle">Tahun lahir nggak disimpan, jadi umur nggak ikut tampil.</small><button className="button primary"><Cake size={15}/> Simpan ulang tahun</button></form>
          </div>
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
          <div className="panel manage-panel bday-admin"><h3><Cake size={18}/> Kiriman ultah <span className="count">{bdayRequests.length}</span></h3>{bdayRequests.length?<div className="manage-scroll">{bdayRequests.map(r=>{const dup=birthdays.some(b=>b.name.trim().toLowerCase()===r.name.trim().toLowerCase());return <div className="req-row" key={r.id}><div><b>{r.name}</b><small>{r.day} {BULAN[r.month-1]} · dikirim {timeAgo(r.created_at)}{dup?" · nama ini sudah ada di daftar":""}</small></div><button type="button" className="req-ok" onClick={()=>reviewBdayRequest(r,true)}><Check size={15}/> Setujui</button><button type="button" className="req-no" onClick={()=>reviewBdayRequest(r,false)} aria-label={`Tolak ${r.name}`}><X size={15}/></button></div>;})}</div>:<p className="subtle">Belum ada kiriman baru.</p>}</div>
          <div className="panel manage-panel suggest-admin"><h3><Lightbulb size={18}/> Saran masuk <span className="count">{suggestions.length}</span></h3>{suggestions.length?suggestions.map(x=><div className="manage-row" key={x.id}><span className={`cat-tag cat-${x.category}`}>{(SUGGEST_CATS.find(c=>c[0]===x.category)||SUGGEST_CATS[3])[1]}</span><b className="suggest-body">{x.body}</b><small className="suggest-date">{dateLabel(x.created_at)}</small><button onClick={()=>deleteRecord("suggestions",x.id)} aria-label="Hapus saran"><Trash2 size={15}/></button></div>):<p className="subtle">Belum ada saran masuk.</p>}</div>
          <div className="panel manage-panel"><h3><Heart size={18}/> Kelola wish <span className="count">{wishes.length}</span></h3><div className="manage-scroll">{[...wishes].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).map(x=><div className="manage-row" key={"w"+x.id}><span>#{wishNumbers[x.id]}</span><b title={x.body}>{excerpt(x.body,70)}</b><button onClick={()=>deleteRecord("wishes",x.id)} aria-label="Hapus wish"><Trash2 size={15}/></button></div>)}</div></div>
          <div className="panel manage-panel"><h3>Kelola konten</h3>{[...memories.map(x=>({...x,_table:"memories",_type:"Memory"})),...videos.map(x=>({...x,_table:"videos",_type:"Video"})),...timeline.filter(x=>x.id!=="origin").map(x=>({...x,_table:"timeline",_type:"Timeline"})),...events.map(x=>({...x,_table:"events",_type:"Event"})),...birthdays.map(x=>({...x,title:`${x.name} · ${x.day} ${BULAN[x.month-1]}`,_table:"birthdays",_type:"Ultah"}))].map(x=><div className="manage-row" key={x._table+x.id}><span>{x._type}</span><b>{x.title}</b>{x._table==="memories"&&memPhotos(x)[0]&&<img className="row-thumb" src={thumbOf(memPhotos(x)[0])} onError={e=>{e.currentTarget.src=memPhotos(x)[0];}} alt=""/>}<button onClick={()=>deleteRecord(x._table,x.id)} aria-label="Hapus"><Trash2 size={15}/></button></div>)}</div>
        </div>}
      </section>}
    </div></main>

    <footer className="footer"><div className="footer-brand"><img src={LOGO} alt="Logo"/><span><b>Casa's World ♡</b><small>since 14 February 2026</small></span></div><p>Made with little memories and lots of love.</p><button onClick={()=>go("admin")}>Admin</button></footer>
    {toast&&<div className="toast" key={toastKey}>{toast}</div>}
  </div>;
}

function PageTitle({eyebrow,title,subtitle}){return <div className="page-title"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{subtitle}</p></div>;}
function SearchBar({value,onChange,placeholder}){return <div className="searchbar"><Search size={16}/><input value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}/></div>;}
function Empty({text}){return <div className="empty-state"><Sparkles size={22}/><p>{text}</p></div>;}

createRoot(document.getElementById("root")).render(<App/>);
