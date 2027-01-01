import React, { useEffect, useMemo, useState } from "react";
import { Activity, AudioLines, CalendarDays, Cat, Check, ChevronDown, Clock3, Copy, Disc3, FileClock, FolderOpen, Mic, Minus, Music2, Pause, Play, Plus, Settings2, Sparkles, Timer, Volume2, X } from "lucide-react";

type Settings = { notchPosition:string; notchWidth:number; notchColor:string; startWithWindows:boolean; widgets:Record<string,boolean> };
type Clip = {type:string;value:string;at:number};
const initial:Settings = {notchPosition:"top-center",notchWidth:360,notchColor:"#111318",startWithWindows:false,widgets:{music:true,lyrics:true,volume:true,clipboard:true,recent:true,focus:true,recording:true,discord:false,calls:true}};
const clock = () => new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});
function App() {
  const [settings,setSettings] = useState<Settings>(initial);
  const [expanded,setExpanded] = useState(false), [panel,setPanel] = useState("home"), [time,setTime] = useState(clock());
  const [clips,setClips] = useState<Clip[]>([]), [recent,setRecent] = useState<string[]>([]);
  const [seconds,setSeconds] = useState(25*60), [running,setRunning] = useState(false), [recording,setRecording] = useState(false);
  const [wallpaper,setWallpaper] = useState(""), [metrics,setMetrics] = useState({memory:0,cpu:0});
  const [song,setSong] = useState({title:"Nothing playing",artist:"Connect a supported player",art:""});
  const [lyrics,setLyrics] = useState("Lyrics appear when a track is selected.");
  const [volume,setVolume] = useState(65);
  const [mic,setMic] = useState(false);
  const [notice,setNotice] = useState("");
  useEffect(()=>{ window.mynotch.getSettings().then(s=>setSettings({...initial,...s,widgets:{...initial.widgets,...s.widgets}})); window.mynotch.onOpenSettings(()=>{setPanel("settings");setExpanded(true);}); },[]);
  useEffect(()=>{const id=setInterval(()=>setTime(clock()),1000);return()=>clearInterval(id)},[]);
  useEffect(()=>{window.mynotch.setExpanded(expanded, expanded ? Math.max(settings.notchWidth,520) : settings.notchWidth).catch(()=>{});},[expanded,settings.notchWidth,settings.notchPosition]);
  useEffect(()=>{if(!running)return;const id=setInterval(()=>setSeconds(s=>{if(s<=1){setRunning(false);return 0;}return s-1}),1000);return()=>clearInterval(id)},[running]);
  useEffect(()=>{const id=setInterval(()=>window.mynotch.getMetrics().then(setMetrics).catch(()=>{}),3000);return()=>clearInterval(id)},[]);
  useEffect(()=>{const id=setInterval(async()=>{const c=await window.mynotch.readClipboard();if(c?.value){setClips(old=>c.value===old[0]?.value?old:[c,...old].slice(0,20));}},1800);return()=>clearInterval(id)},[]);
  useEffect(()=>{window.mynotch.getRecentFiles().then(setRecent)},[]);
  const toggleWidget=(key:string)=>setSettings(s=>({...s,widgets:{...s.widgets,[key]:!s.widgets[key]}}));
  const save=async(next:Settings)=>{setSettings(next);await window.mynotch.setSettings(next);};
  const pickWallpaper=async()=>{const p=await window.mynotch.pickWallpaper();if(p){setWallpaper(p);await window.mynotch.setWallpaper(p);setNotice("Wallpaper applied");}};
  const copy=(v:string)=>{window.mynotch.writeClipboard(v);setNotice("Copied to clipboard");};
  const startCapture=async()=>{try{const p=await window.mynotch.captureScreen();setNotice(`Screenshot saved: ${p}`)}catch(e){setNotice(String(e))}};
  const fmt=(s:number)=>`${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
  const panelTitle:Record<string,string>={home:"Overview",music:"Music",lyrics:"Lyrics",volume:"Volume",clipboard:"Clipboard",recent:"Recent files",focus:"Focus timer",recording:"Screen capture",settings:"Settings"};
  return <main className="stage">
    <section className={`notch ${expanded?"expanded":""}`} style={{width:expanded?Math.max(settings.notchWidth,520):settings.notchWidth,background:settings.notchColor}} onMouseEnter={()=>setExpanded(true)} onMouseLeave={()=>{if(panel==="home")setExpanded(false)}}>
      <header className="topline" onClick={()=>{setExpanded(v=>!v);setPanel("home")}}>
        <div className="left-status"><span className="live-dot"/><span>{time}</span><span className="tiny-sep"/><Music2 size={14}/><span className="song-mini">{song.title}</span></div>
        <div className="notch-mark"><span/><span/><span/></div>
        <div className="right-status"><Mic size={14} className={mic?"mic-on":""}/><span className="tiny-sep"/><span className="expand-hint">{expanded?"−":"＋"}</span></div>
      </header>
      {expanded&&<div className="expanded-content">
        <nav className="tabs">
          {(["home","music","lyrics","volume","clipboard","recent","focus","recording","settings"] as const).map((k)=> <button key={k} className={panel===k?"active":""} onClick={()=>setPanel(k)} title={panelTitle[k]}>{({home:<Sparkles/>,music:<Music2/>,lyrics:<AudioLines/>,volume:<Volume2/>,clipboard:<Copy/>,recent:<FolderOpen/>,focus:<Timer/>,recording:<Disc3/>,settings:<Settings2/>} as any)[k]}</button>)}
        </nav>
        {panel==="home"&&<div className="home-grid">
          <div className="music-card"><div className="album">{song.art?<img src={song.art}/>:<Music2 size={26}/>}</div><div className="track"><b>{song.title}</b><small>{song.artist}</small><div className="track-actions"><button onClick={()=>setNotice("Player control needs a connected provider.")}><Play size={13}/></button><button onClick={()=>setNotice("Player control needs a connected provider.")}><Pause size={13}/></button></div></div></div>
          <div className="mini-card"><Clock3/><b>{fmt(seconds)}</b><small>Focus timer</small></div>
          <div className="mini-card"><Activity/><b>{metrics.memory}%</b><small>RAM usage</small></div>
          <div className="mini-card"><Mic/><b>{mic?"Active":"Idle"}</b><small>Microphone</small><button className="small-toggle" onClick={()=>setMic(v=>!v)}>Toggle</button></div>
        </div>}
        {panel==="music"&&<div className="panel-body"><h3>Music player</h3><p className="muted">Windows media-session detection and Spotify/YouTube control require a provider adapter. No credentials are stored in this starter build.</p><div className="music-row"><div className="album big"><Music2/></div><div><b>{song.title}</b><small>{song.artist}</small></div></div><div className="progress"><span/></div><div className="controls"><button onClick={()=>setNotice("Previous track requires player integration.")}>Prev</button><button onClick={()=>setNotice("Playback control requires player integration.")}><Play size={16}/></button><button onClick={()=>setNotice("Next track requires player integration.")}>Next</button></div></div>}
        {panel==="lyrics"&&<div className="panel-body"><h3>Synced lyrics</h3><p>{lyrics}</p><small className="muted">LRCLIB lookup can be enabled when track metadata is available.</small></div>}
        {panel==="volume"&&<div className="panel-body"><h3>Volume</h3><div className="volume-line"><Volume2/><input type="range" min="0" max="100" value={volume} onChange={e=>setVolume(+e.target.value)}/><b>{volume}%</b></div><p className="muted">This control is a UI preview only. Per-process Windows 10 session volume requires a native Core Audio COM bridge; this build does not claim to control individual app volumes.</p>{["Spotify","Discord","Steam","Browser","System"].map(x=><div className="disabled-volume" key={x}><span>{x}</span><span>Windows mixer adapter not installed</span></div>)}</div>}
        {panel==="clipboard"&&<div className="panel-body"><h3>Clipboard history <small>last 20 text entries</small></h3>{clips.length?clips.map((c,i)=><button className="list-row" key={c.at+i} onClick={()=>copy(c.value)}><span>{c.value.slice(0,100)}</span><Copy size={14}/></button>):<p className="muted">Copy text to Windows clipboard to collect it here. Image history is not enabled.</p>}</div>}
        {panel==="recent"&&<div className="panel-body"><h3>Recent files</h3>{recent.length?recent.map(p=><button className="list-row" key={p} onClick={()=>window.mynotch.openFile(p)}><span>{p}</span><FolderOpen size={14}/></button>):<p className="muted">Files opened through MyNotch will appear here. Windows-wide file history is not available without a shell integration.</p>}</div>}
        {panel==="focus"&&<div className="panel-body center"><h3>Focus timer</h3><div className="timer">{fmt(seconds)}</div><div className="controls"><button onClick={()=>setRunning(v=>!v)}>{running?"Pause":"Start"}</button><button onClick={()=>{setRunning(false);setSeconds(25*60)}}>Reset 25:00</button></div></div>}
        {panel==="recording"&&<div className="panel-body"><h3>Screen capture</h3><div className="record-status"><span className={recording?"red-dot":"grey-dot"}/>{recording?"Recording":"Not recording"}</div><p className="muted">Capture a screenshot of the primary display. Continuous video recording is not included in this build.</p><button className="primary" onClick={startCapture}>Capture screenshot</button></div>}
        {panel==="settings"&&<div className="panel-body settings"><h3>Settings</h3><label>Notch width <b>{settings.notchWidth}px</b><input type="range" min="300" max="680" value={settings.notchWidth} onChange={e=>save({...settings,notchWidth:+e.target.value})}/></label><label>Notch color <input type="color" value={settings.notchColor} onChange={e=>save({...settings,notchColor:e.target.value})}/></label><label>Position <select value={settings.notchPosition} onChange={e=>save({...settings,notchPosition:e.target.value})}><option value="top-center">Top center</option><option value="top-left">Top left</option><option value="top-right">Top right</option></select></label><label className="switch-row">Start with Windows <input type="checkbox" checked={settings.startWithWindows} onChange={e=>save({...settings,startWithWindows:e.target.checked})}/></label><h4>Widgets</h4>{Object.entries(settings.widgets).map(([k,v])=><label className="switch-row" key={k}>{k[0].toUpperCase()+k.slice(1)}<input type="checkbox" checked={v} onChange={()=>toggleWidget(k)}/></label>)}<button className="primary" onClick={pickWallpaper}>Choose & apply wallpaper</button></div>}
        {notice&&<div className="notice" onClick={()=>setNotice("")}>{notice}<X size={13}/></div>}
      </div>}
    </section>
    <div className="desktop-widgets">
      <div className="desktop-clock"><Clock3/><strong>{time}</strong><small>{new Date().toLocaleDateString()}</small></div>
      <div className="desktop-stats"><Activity/><span>RAM {metrics.memory}%</span></div>
    </div>
    <div className="cat" title="MyNotch pixel cat"><span> /\_/\\ </span><span>( o.o )</span><span> &gt; ^ &lt; </span></div>
  </main>;
}
export default App;
