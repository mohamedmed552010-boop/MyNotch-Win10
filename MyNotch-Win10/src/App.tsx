import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity, Airplay, AppWindow, BatteryFull, Bluetooth, CalendarDays, Check, ChevronDown, Cloud,
  Copy, File, FileImage, Files, Folder, FolderOpen, Globe2, Home, Laptop, Lock, Maximize2,
  Mic2, Minus, Music2, Pause, Play, Plus, Power, Search, Settings, SkipBack, SkipForward,
  SlidersHorizontal, Sun, Volume2, Wifi, X, Zap, Clock3, CloudSun, Trash2, StickyNote,
  PanelTop, CircleHelp, Monitor, Moon, Radio, Download, Image as ImageIcon, Video
} from "lucide-react";

type SettingsState = { notch:boolean; dock:boolean; widgets:boolean; lyrics:boolean; autoStart:boolean; notchWidth:number; dockScale:number; transparency:number; blur:number; wallpaper:string };
type Song = { title:string; artist:string; };
type FileItem = { name:string; path:string; isDirectory:boolean; size:number; modified:number; url:string };
const defaults:SettingsState = { notch:true,dock:true,widgets:true,lyrics:true,autoStart:false,notchWidth:220,dockScale:100,transparency:0,blur:30,wallpaper:"mountain-01.svg" };
const songs:Song[] = [
  {title:"Risk It All",artist:"Bruno Mars"},
  {title:"Die With A Smile",artist:"Lady Gaga & Bruno Mars"},
  {title:"Grenade",artist:"Bruno Mars"}
];
const wallpaperMap:Record<string,string> = {
  "mountain-01.svg":new URL("./assets/wallpapers/mountain-01.svg",import.meta.url).href,
  "mountain-02.svg":new URL("./assets/wallpapers/mountain-02.svg",import.meta.url).href,
  "mountain-03.svg":new URL("./assets/wallpapers/mountain-03.svg",import.meta.url).href,
  "mountain-04.svg":new URL("./assets/wallpapers/mountain-04.svg",import.meta.url).href,
  "mountain-05.svg":new URL("./assets/wallpapers/mountain-05.svg",import.meta.url).href,
  "mountain-06.svg":new URL("./assets/wallpapers/mountain-06.svg",import.meta.url).href
};
const apps = [
  ["spotify","Spotify","♫"],["whatsapp","WhatsApp","◉"],["photoshop","Photoshop","Ps"],["chatgpt","ChatGPT","✳"],
  ["notes","Sticky Notes","▤"],["zoom","Zoom","◉"],["notion","Notion","N"],["teams","Teams","T"],
  ["telegram","Telegram","➤"],["settings","Settings","⚙"],["taskmgr","Task Manager","▥"],["chrome","Chrome","◉"]
] as const;
const docks = [
  ["chrome","Chrome","🌐"],["whatsapp","WhatsApp","◉"],["spotify","Spotify","♫"],["chatgpt","ChatGPT","✳"],
  ["files","Files","📁"],["settings","Settings","⚙"],["telegram","Telegram","➤"],["photoshop","Photoshop","Ps"],["zoom","Zoom","◉"]
] as const;
const lyricLines = ["Easy come, easy go, that's just how you live","Oh, take, take, take it all, but you never give","Should've known you was trouble from the first kiss"];
const timeIn = (zone:string) => new Intl.DateTimeFormat("en-GB",{hour:"2-digit",minute:"2-digit",hour12:false,timeZone:zone}).format(new Date());
const formatSize = (n:number) => n < 1024*1024 ? (n/1024).toFixed(0)+" KB" : (n/1024/1024).toFixed(1)+" MB";
const dateLine = (d:Date) => d.toLocaleDateString("en-US",{weekday:"long",day:"2-digit",month:"long"}).toUpperCase();
type WidgetShellProps = { id:string; children:React.ReactNode; className?:string; style:React.CSSProperties; onPosition:(id:string,x:number,y:number)=>void; onRemove:(id:string)=>void };
function WidgetShell({id,children,className="",style,onPosition,onRemove}:WidgetShellProps) {
  return <motion.div drag dragMomentum={false} dragElastic={0.05} onDragEnd={(_e,info)=>onPosition(id,Number(style.left||24)+info.offset.x,Number(style.top||120)+info.offset.y)} onContextMenu={e=>{e.preventDefault();onRemove(id)}} onMouseEnter={()=>void window.mynotch.setInteractive(true)} onMouseLeave={()=>void window.mynotch.setInteractive(false)} style={style} className={"widget interactive "+className}>{children}</motion.div>;
}
function App() {
  const [settings,setSettings] = useState<SettingsState>(defaults);
  const [now,setNow] = useState(new Date());
  const [hello,setHello] = useState(true);
  const [notchOpen,setNotchOpen] = useState(false);
  const [notchHovered,setNotchHovered] = useState(false);
  const [control,setControl] = useState(false);
  const [launcher,setLauncher] = useState(false);
  const [fileWindow,setFileWindow] = useState(false);
  const [settingsOpen,setSettingsOpen] = useState(false);
  const [lyricOn,setLyricOn] = useState(true);
  const [track,setTrack] = useState(0);
  const [spotifyTrack,setSpotifyTrack] = useState<Song|null>(null);
  const [albumArt,setAlbumArt] = useState("");
  const [playing,setPlaying] = useState(false);
  const [audioUrl,setAudioUrl] = useState("");
  const audioRef = useRef<HTMLAudioElement|null>(null);
  const [spotifyToken,setSpotifyToken] = useState("");
  const [notice,setNotice] = useState("");
  const [search,setSearch] = useState("");
  const [launcherTab,setLauncherTab] = useState("Apps");
  const [folders,setFolders] = useState<{name:string;path:string}[]>([]);
  const [folder,setFolder] = useState("");
  const [fileItems,setFileItems] = useState<FileItem[]>([]);
  const [preview,setPreview] = useState<FileItem|null>(null);
  const [dragFile,setDragFile] = useState("");
  const [deletedWidgets,setDeletedWidgets] = useState<string[]>([]);
  const [widgetPositions,setWidgetPositions] = useState<Record<string,{x:number;y:number}>>({});
  const [quiet,setQuiet] = useState(true);
  const [wifi,setWifi] = useState(true);
  const [bluetooth,setBluetooth] = useState(false);
  const [brightness,setBrightness] = useState(75);
  const [volume,setVolume] = useState(65);
  const [transparency,setTransparency] = useState(0);
  const [activeColor,setActiveColor] = useState("#8eb5a0");
  const [recent,setRecent] = useState<string[]>([]);
  const [clipboardText,setClipboardText] = useState("");
  const [shelfCount,setShelfCount] = useState(0);
  const [mirror,setMirror] = useState(false);
  const [activeApp,setActiveApp] = useState("");
  const [filesHover,setFilesHover] = useState(false);
  const [dockHover,setDockHover] = useState(-1);
  const [lyricIndex,setLyricIndex] = useState(0);
  const [activePage,setActivePage] = useState("Daily");
  const [showMusicToken,setShowMusicToken] = useState(false);
  const [weatherText,setWeatherText] = useState("Cloudy · 22°");
  const [showTopMenu,setShowTopMenu] = useState(true);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(()=>{ window.mynotch.getSettings().then((s:any)=>{setSettings({...defaults,...s});setTransparency(Number(s.transparency)||0)}); window.mynotch.getFolders().then((f:any[])=>{setFolders(f);const d=f.find(x=>x.name==="Documents")||f[0];if(d)setFolder(d.path);}); window.mynotch.on("launcher:toggle",()=>{window.mynotch.setInteractive(true);setLauncher(v=>!v)}); window.mynotch.on("notch:toggle",()=>{window.mynotch.setInteractive(true);setNotchOpen(v=>!v)}); window.mynotch.on("settings:open",()=>{window.mynotch.setInteractive(true);setSettingsOpen(true)}); const t=setTimeout(()=>setHello(false),2100); return()=>clearTimeout(t); },[]);
  useEffect(()=>{const id=setInterval(()=>setNow(new Date()),1000);return()=>clearInterval(id)},[]);
  useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==="Escape"){setLauncher(false);setControl(false);setSettingsOpen(false);setFileWindow(false);setPreview(null);}};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key)},[]);
  useEffect(()=>{if(folder)window.mynotch.listFiles(folder).then(setFileItems).catch(()=>setFileItems([]));},[folder]);
  useEffect(()=>{if(!audioUrl)return; const a=new Audio(audioUrl);audioRef.current=a;a.onended=()=>setPlaying(false);return()=>{a.pause();audioRef.current=null}},[audioUrl]);
  useEffect(()=>{if(!playing||!audioRef.current)return;audioRef.current.play().catch(()=>setPlaying(false));},[playing,audioUrl]);
  useEffect(()=>{const id=setInterval(()=>setLyricIndex(i=>(i+1)%lyricLines.length),4000);return()=>clearInterval(id)},[]);
  useEffect(()=>{if(!notice)return;const id=setTimeout(()=>setNotice(""),3200);return()=>clearTimeout(id)},[notice]);
  useEffect(()=>{const id=setInterval(()=>window.mynotch.readClipboard().then((v:string)=>{if(v&&v!==clipboardText){setClipboardText(v);setShelfCount(1)}}).catch(()=>{}),2500);return()=>clearInterval(id)},[clipboardText]);
  const saveSettings=async(next:SettingsState)=>{setSettings(next);await window.mynotch.setSettings(next)};
  const interactive={onMouseEnter:()=>window.mynotch.setInteractive(true),onMouseLeave:()=>window.mynotch.setInteractive(false)};
  const launch=(id:string)=>{setActiveApp(id);if(id==="files"){setFileWindow(true);setLauncher(false);return;}if(id==="settings"){setSettingsOpen(true);setLauncher(false);return;}window.mynotch.openApp(id).then(()=>setNotice("Opened "+id)).catch((e:any)=>setNotice(String(e)));};
  const pickAudio=async()=>{const item=await window.mynotch.pickAudio();if(item){setAudioUrl(item.url);setAlbumArt("");setSpotifyTrack({title:item.name,artist:"Local file"});setTrack(0);setPlaying(true);setNotice("Playing local file: "+item.name)}};
  const spotify=async(endpoint:string,method="GET",body?:unknown)=>{if(!spotifyToken){setShowMusicToken(true);setSettingsOpen(true);setNotice("Add a Spotify access token to connect the Web API.");return null;}try{return await window.mynotch.spotifyRequest(spotifyToken,method,endpoint,body)}catch(e:any){setNotice("Spotify: "+e.message);return null}};
  const playSpotifySong=async()=>{const q=currentSong.title+" "+currentSong.artist;const result=await spotify("/search?type=track&limit=1&q="+encodeURIComponent(q));const item=result?.tracks?.items?.[0];const uri=item?.uri;if(uri){audioRef.current?.pause();setAudioUrl("");await spotify("/me/player/play","PUT",{uris:[uri]});setSpotifyTrack({title:item.name,artist:item.artists?.map((a:any)=>a.name).join(", ")||"Spotify"});setAlbumArt(item.album?.images?.[0]?.url||"");setPlaying(true);setNotice("Sent track to Spotify");}};
  const togglePlay=async()=>{if(audioRef.current){if(playing){audioRef.current.pause();setPlaying(false)}else{setPlaying(true)}return;}if(spotifyToken){await spotify(playing?"/me/player/pause":"/me/player/play","PUT");setPlaying(v=>!v)}else{await playSpotifySong();}};
  const nextSong=()=>{audioRef.current?.pause();setAudioUrl("");setSpotifyTrack(null);setTrack(v=>(v+1)%songs.length);setPlaying(false);if(spotifyToken)void spotify("/me/player/next","POST");};
  const syncSpotify=async()=>{const d=await spotify("/me/player/currently-playing");if(d?.item){audioRef.current?.pause();setAudioUrl("");setSpotifyTrack({title:d.item.name,artist:d.item.artists?.map((a:any)=>a.name).join(", ")||"Spotify"});setAlbumArt(d.item.album?.images?.[0]?.url||"");setNotice("Spotify: "+d.item.name+" — "+d.item.artists?.[0]?.name);setPlaying(Boolean(d.is_playing));}};
  const openFolder=(p:string)=>{setFolder(p);setPreview(null)};
  const moveDropped=async(destination:string)=>{if(!dragFile)return;try{await window.mynotch.moveFile(dragFile,destination);setDragFile("");if(folder)window.mynotch.listFiles(folder).then(setFileItems);setNotice("File moved")}catch(e:any){setNotice(e.message)}};
  const widgets=[
    {id:"weather",x:24,y:120},{id:"world",x:24,y:326},{id:"stocks",x:24,y:462},{id:"small",x:24,y:554}
  ].filter(w=>!deletedWidgets.includes(w.id));
  const currentSong=spotifyTrack||songs[track];
  const clockItems=[["Mecca","Asia/Riyadh"],["London","Europe/London"],["Tokyo","Asia/Tokyo"],["New York","America/New_York"]] as const;
  const widgetStyle=(id:string)=>({left:widgetPositions[id]?.x??widgets.find(w=>w.id===id)?.x??24,top:widgetPositions[id]?.y??widgets.find(w=>w.id===id)?.y??120});
  const saveWidget=(id:string,x:number,y:number)=>setWidgetPositions(v=>({...v,[id]:{x:Math.max(8,x),y:Math.max(65,y)}}));

  const analog=(zone:string)=>{const d=new Date(new Date().toLocaleString("en-US",{timeZone:zone}));const mins=d.getMinutes(),hrs=d.getHours()%12;return <span className="analog"><i style={{transform:"translateX(-50%) rotate("+(hrs*30+mins/2)+"deg)"}}/><b style={{transform:"translateX(-50%) rotate("+(mins*6)+"deg)"}}/></span>};
  const fileName=folder.split(/[\\/]/).filter(Boolean).pop()||"Documents";
  const recentNames=fileItems.filter(f=>!f.isDirectory).slice(0,8);
  const fileGroups=useMemo(()=>{const t=new Date();const today=new Date(t.getFullYear(),t.getMonth(),t.getDate()).getTime();const week=today-7*86400000;const month=new Date(t.getFullYear(),t.getMonth(),1).getTime();const visible=fileItems.filter(f=>f.name.toLowerCase().includes(search.toLowerCase()));return [{label:"Yesterday",items:visible.filter(f=>f.modified>=today-86400000&&f.modified<today)},{label:"Last week",items:visible.filter(f=>f.modified>=week&&f.modified<today-86400000)},{label:"Earlier this month",items:visible.filter(f=>f.modified>=month&&f.modified<week)},{label:"Older",items:visible.filter(f=>f.modified<month)}]},[fileItems,search]);
  const showExplorer=async()=>{if(!folder){const p=await window.mynotch.pickFolder();if(p)setFolder(p);}setFileWindow(true)};
  const startFileDrag=(f:FileItem)=>setDragFile(f.path);
  const imageFile=(f:FileItem)=>/\.(png|jpe?g|gif|webp|bmp)$/i.test(f.name);
  const openPreview=(f:FileItem)=>{if(imageFile(f))setPreview(f);else void window.mynotch.openFile(f.path)};
  return <main className="stage" ref={stageRef} style={{backgroundImage:"url("+wallpaperMap[settings.wallpaper]+")"}} onContextMenu={e=>e.preventDefault()}>
    {settings.notch&&<motion.section className={"notch interactive "+(notchOpen?"notch-clicked":"")} {...interactive} onClick={()=>setNotchOpen(v=>!v)} onMouseEnter={()=>{window.mynotch.setInteractive(true);setNotchHovered(true)}} onMouseLeave={()=>{window.mynotch.setInteractive(false);setNotchHovered(false)}} animate={{width:hello?320:notchOpen?520:notchHovered?380:settings.notchWidth,height:hello?48:notchOpen?180:notchHovered?90:32,borderRadius:hello||notchOpen||notchHovered?28:999}} transition={{type:"spring",stiffness:300,damping:30,duration:.45}} style={{background:"rgba(0,0,0,"+(1-settings.transparency/100)+")",backdropFilter:"blur("+settings.blur+"px)"}}>
      {hello?<motion.div className="hello" initial={{opacity:0,width:0}} animate={{opacity:1,width:"auto"}}>hello</motion.div>:notchOpen?<div className="notch-expanded" onClick={e=>e.stopPropagation()}>
        <div className="notch-player-art">{albumArt?<img src={albumArt}/>: "♫"}</div><div className="notch-player-info"><b>{currentSong.title}</b><small>{currentSong.artist}</small><div className="notch-progress"><span style={{width:playing?"38%":"12%"}}/></div><button onClick={()=>setLyricOn(v=>!v)}>{lyricOn?"Hide":"Show"} Floating lyrics</button><button onClick={()=>void pickAudio()}>Open local audio</button></div>
        <div className="notch-controls"><button onClick={()=>setTrack(v=>(v+2)%3)}><SkipBack/></button><button onClick={()=>void togglePlay()}>{playing?<Pause/>:<Play/>}</button><button onClick={nextSong}><SkipForward/></button></div>
        <div className="notch-lyric-preview">{lyricLines[lyricIndex]}</div>
      </div>:notchHovered?<div className="notch-hover"><div className="notch-hover-art">{albumArt?<img src={albumArt}/>: "♫"}</div><div className="notch-hover-track"><b>{currentSong.title}</b><small>{currentSong.artist}</small></div><button onClick={e=>{e.stopPropagation();void togglePlay()}}>{playing?<Pause/>:<Play/>}</button></div>:<div className="notch-idle"><div className="waveform"><i/><i/><i/><i/><i/><i/><i/></div><div className="scroll-song">{currentSong.title} — {currentSong.artist}</div><button className="notch-cc" onClick={e=>{e.stopPropagation();setControl(v=>!v)}}><SlidersHorizontal size={13}/></button></div>}
    </motion.section>}
    <div className="clock-center"><div>{dateLine(now)}</div><strong>{now.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",hour12:false})}</strong></div>
    {settings.widgets&&widgets.map(w=>w.id==="weather"?<WidgetShell key={w.id} id={w.id} className="weather-widget" style={widgetStyle(w.id)} onPosition={saveWidget} onRemove={id=>setDeletedWidgets(v=>[...v,id])}><div className="weather-head"><div><small>Afternoon</small><b>Cloudy</b><strong>22°</strong><span>Uni Emirat Arab</span></div><CloudSun size={58}/></div><div className="hourly">{["15:00","16:00","17:00","18:00","19:00"].map((h,i)=><div key={h}><small>{h}</small><Cloud size={15}/><b>{22+i}°</b></div>)}</div><div className="weekly"><b>Weekly</b><span>27° / 16°</span></div></WidgetShell>:w.id==="world"?<WidgetShell key={w.id} id={w.id} className="world-widget" style={widgetStyle(w.id)} onPosition={saveWidget} onRemove={id=>setDeletedWidgets(v=>[...v,id])}><b className="widget-title">World Clock</b><div className="world-grid">{clockItems.map(([city,zone])=><div key={city}>{analog(zone)}<span><b>{city}</b><small>{timeIn(zone)}</small></span></div>)}</div></WidgetShell>:w.id==="stocks"?<WidgetShell key={w.id} id={w.id} className="stocks-widget" style={widgetStyle(w.id)} onPosition={saveWidget} onRemove={id=>setDeletedWidgets(v=>[...v,id])}><b>IHSG</b><strong>5,151.49</strong><span>+30.89　+0.60%</span></WidgetShell>:<WidgetShell key={w.id} id={w.id} className="small-widget-grid" style={widgetStyle(w.id)} onPosition={saveWidget} onRemove={id=>setDeletedWidgets(v=>[...v,id])}>{[["Files",FolderOpen],["Chrome",Globe2],["Music",Music2],["Notes",StickyNote]].map(([n,I]:any)=><button key={n} onClick={()=>n==="Files"?void showExplorer():n==="Music"?setNotchOpen(true):launch(String(n).toLowerCase())}><I size={20}/><span>{n}</span></button>)}</WidgetShell>)}
    {playing&&showTopMenu&&<div className="top-menu interactive" {...interactive}><div className="top-menu-left"><Music2 size={16}/><span>{currentSong.title}</span><button onClick={()=>void togglePlay()}>{playing?<Pause size={13}/>:<Play size={13}/>}</button></div><div className="top-menu-weather"><Cloud size={15}/> Weather 22° Cloudy</div><div className="top-menu-calendar"><CalendarDays size={15}/><span>Dec 30 31<br/><small>No agenda today</small></span></div><button onClick={()=>setMirror(v=>!v)}><Monitor size={15}/>{mirror?"Mirroring":"Mirror"}</button><button onClick={()=>setShelfCount(v=>v?0:1)}><Copy size={15}/>Shelf · {shelfCount} items</button><div className="page-tabs"><button className={activePage==="Daily"?"selected":""} onClick={()=>setActivePage("Daily")}>Daily</button><button className={activePage==="Work"?"selected":""} onClick={()=>setActivePage("Work")}>Work</button></div></div>}
    {settings.dock&&<nav className="dock interactive" {...interactive} onMouseLeave={()=>{window.mynotch.setInteractive(false);setFilesHover(false);setDockHover(-1)}} style={{transform:"translateX(-50%) scale("+settings.dockScale/100+")",backdropFilter:"blur("+settings.blur+"px)",background:"rgba(255,255,255,"+Math.max(.05,.25-settings.transparency/400)+")"}}>{docks.map(([id,name,emoji],i)=><motion.button key={id} className="dock-icon" animate={{scale:dockHover===i?1.5:dockHover>=0&&Math.abs(dockHover-i)===1?1.25:1,y:dockHover===i?-9:dockHover>=0&&Math.abs(dockHover-i)===1?-4:0}} transition={{type:"spring",stiffness:300,damping:30}} whileTap={{scale:.88}} onMouseEnter={()=>{setDockHover(i);setFilesHover(id==="files")}} onClick={()=>launch(id)} title={name}><span className={"dock-glyph glyph-"+id}>{emoji}</span>{activeApp===id&&<i/>}</motion.button>)}{filesHover&&<div className="files-preview" onMouseEnter={()=>setFilesHover(true)}><b>Recent Files</b><div>{recentNames.slice(0,4).map(f=><button key={f.path} onClick={()=>{void window.mynotch.openFile(f.path);setFilesHover(false)}}><span>{imageFile(f)?<img src={f.url}/>:<File/>}</span><small>{f.name}</small></button>)}</div></div>}</nav>}
    <button className="control-trigger interactive" {...interactive} onClick={()=>setControl(v=>!v)}><SlidersHorizontal size={18}/></button>
    <AnimatePresence>{control&&<motion.section className="control-panel interactive" {...interactive} initial={{opacity:0,y:-10,scale:.96}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:-10,scale:.96}}><header><span>39%　IND　{now.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"})} {now.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</span><button onClick={()=>setControl(false)}><X size={16}/></button></header><div className="control-music"><div className="control-art">{albumArt?<img src={albumArt}/>: "♫"}</div><div><b>{currentSong.title} - {currentSong.artist}</b><small>Music</small><div className="control-progress"><i style={{width:playing?"38%":"12%"}}/></div><div className="control-music-actions"><button onClick={()=>setTrack(v=>(v+2)%3)}><SkipBack/></button><button onClick={()=>void togglePlay()}>{playing?<Pause/>:<Play/>}</button><button onClick={nextSong}><SkipForward/></button></div></div></div><button className="local-audio" onClick={()=>void pickAudio()}>Open local audio file</button><div className="toggle-row"><button className={wifi?"on-blue":""} onClick={()=>setWifi(v=>!v)}><Wifi/><span>Wi-Fi<br/><small>{wifi?"On":"Off"}</small></span></button><button className={quiet?"on-purple":""} onClick={()=>setQuiet(v=>!v)}><Moon/><span>Quiet<br/><small>{quiet?"On":"Off"}</small></span></button></div><div className="control-grid">{[[Bluetooth,"Bluetooth",bluetooth,()=>setBluetooth(v=>!v)],[Radio,"Airplane",false,()=>setNotice("Airplane mode is managed by Windows.")],[Moon,"Do Not Disturb",quiet,()=>setQuiet(v=>!v)],[Lock,"Lock",false,()=>setNotice("Use Win+L to lock Windows.")],[Airplay,"Screen Mirroring",mirror,()=>setMirror(v=>!v)],[Power,"Power",false,()=>setNotice("Power options are available in Windows.")],[PanelTop,"Stage Manager",false,()=>setNotice("Stage Manager is a desktop layout preview.")],[Mic2,"Live Captions",false,()=>setNotice("Enable Live Captions in Windows accessibility settings.")]].map(([I,n,on,fn]:any)=><button key={n} className={on?"tile-on":""} onClick={fn}><I/><small>{n}</small></button>)}</div><div className="control-slider"><Sun/><input type="range" min="0" max="100" value={brightness} onChange={e=>setBrightness(+e.target.value)}/><span>{brightness}%</span></div><div className="control-slider"><Volume2/><input type="range" min="0" max="100" value={volume} onChange={e=>setVolume(+e.target.value)}/><span>{volume}%</span></div><div className="control-bottom"><label>Transparency <input type="range" min="0" max="80" value={transparency} onChange={e=>{setTransparency(+e.target.value);void saveSettings({...settings,transparency:+e.target.value})}}/>{transparency}%</label><div className="colors">{["#8eb5a0","#a6b8d4","#d7b6a0","#b4a1ca","#e2c879"].map(c=><button key={c} style={{background:c}} onClick={()=>setActiveColor(c)} className={activeColor===c?"chosen":""}/>)}</div><div className="control-actions"><button onClick={()=>{setWifi(true);setQuiet(true);setBrightness(75);setVolume(65);setTransparency(0);void saveSettings({...settings,transparency:0})}}>Reset</button><button onClick={()=>{setSettingsOpen(true);setControl(false)}}>Settings</button><button onClick={()=>setControl(false)}>Done</button></div></div></motion.section>}</AnimatePresence>
    {settings.lyrics&&lyricOn&&<motion.section className="floating-lyrics interactive" {...interactive} drag dragMomentum={false} initial={{opacity:0}} animate={{opacity:1}}><div className="lyrics-art">{albumArt?<img src={albumArt}/>: "♫"}</div><div className="lyrics-content"><b>{lyricLines[lyricIndex]}</b><span>{lyricLines[(lyricIndex+1)%3]}</span><span>{lyricLines[(lyricIndex+2)%3]}</span><div className="lyrics-progress"><i style={{width:(12+lyricIndex*26)+"%"}}/></div><small>00:{String(11+lyricIndex*4).padStart(2,"0")} / 03:30</small></div><button onClick={()=>setLyricOn(false)}><X size={13}/></button></motion.section>}
    <AnimatePresence>{launcher&&<motion.section className="launcher interactive" {...interactive} initial={{opacity:0,scale:.95,y:10}} animate={{opacity:1,scale:1,y:0}} exit={{opacity:0,scale:.95,y:10}} onKeyDown={e=>{if(e.key==="Escape")setLauncher(false)}}><div className="launcher-search"><Search/><input autoFocus placeholder="Search apps..." value={search} onChange={e=>setSearch(e.target.value)}/><kbd>ESC</kbd></div><div className="launcher-tabs">{["Apps","Modules","Widgets"].map(t=><button className={launcherTab===t?"selected":""} onClick={()=>setLauncherTab(t)} key={t}>{t}</button>)}</div>{launcherTab==="Apps"?<div className="launcher-grid">{apps.filter(a=>a[1].toLowerCase().includes(search.toLowerCase())).map(([id,name,icon])=><button key={id} onClick={()=>{launch(id);setLauncher(false)}}><span className={"launcher-app-icon glyph-"+id}>{icon}</span><small>{name}</small></button>)}</div>:launcherTab==="Modules"?<div className="launcher-grid">{[["Control Center",SlidersHorizontal,()=>setControl(true)],["Aya Files",FolderOpen,()=>setFileWindow(true)],["Settings",Settings,()=>setSettingsOpen(true)],["Music",Music2,()=>setNotchOpen(true)]].map(([n,I,fn]:any)=><button key={n} onClick={()=>{fn();setLauncher(false)}}><span className="launcher-app-icon"><I/></span><small>{n}</small></button>)}</div>:<div className="launcher-grid">{[["Weather","weather"],["World Clock","world"],["Stocks","stocks"],["Quick Apps","small"]].map(([n,id])=><button key={n} onClick={()=>{setDeletedWidgets(v=>v.filter(x=>x!==id));setLauncher(false)}}><span className="launcher-app-icon"><CloudSun/></span><small>{n}</small></button>)}</div>}<div className="recent-strip"><b>Recent Files</b><div>{recentNames.slice(0,6).map(f=><button key={f.path} onClick={()=>void window.mynotch.openFile(f.path)}><span>{imageFile(f)?<img src={f.url}/>:<File/>}</span><small>{f.name}</small></button>)}</div></div></motion.section>}</AnimatePresence>
    <AnimatePresence>{fileWindow&&<motion.section className="file-window interactive" {...interactive} initial={{opacity:0,scale:.97}} animate={{opacity:1,scale:1}} exit={{opacity:0,scale:.97}}><header className="file-titlebar"><div className="traffic"><button className="red" onClick={()=>setFileWindow(false)}/><button className="yellow" onClick={()=>setFileWindow(false)}/><button className="green" onClick={()=>setFileWindow(false)}/></div><b>Aya Files</b><button onClick={()=>setFileWindow(false)}><X size={16}/></button></header><div className="file-layout"><aside>{folders.map((f,i)=><button key={f.name+i} className={folder===f.path?"active":""} onClick={()=>openFolder(f.path)} onDragOver={e=>e.preventDefault()} onDrop={()=>moveDropped(f.path)}><Folder size={16}/>{f.name}</button>)}</aside><div className="file-main"><div className="file-toolbar"><b>{fileName}</b><input placeholder="Search" onChange={e=>setSearch(e.target.value)}/><select defaultValue="date"><option value="date">Sort by Date</option><option value="name">Sort by Name</option></select><button onClick={async()=>{const p=await window.mynotch.pickFolder();if(p)openFolder(p)}}><Plus size={16}/></button></div><div className="file-groups">{fileGroups.map(group=>group.items.length>0&&<section key={group.label}><h4>{group.label}</h4><div className="file-grid">{group.items.map(f=><button key={f.path} draggable onDragStart={()=>startFileDrag(f)} onDoubleClick={()=>openPreview(f)} onClick={()=>f.isDirectory?openFolder(f.path):setPreview(imageFile(f)?f:null)}><span className="file-thumb">{imageFile(f)?<img src={f.url}/>:f.isDirectory?<FolderOpen/>:<File/>}</span><b>{f.name}</b><small>{f.isDirectory?"Folder":formatSize(f.size)}</small></button>)}</div></section>)}{fileItems.length===0&&<p className="empty-files">This folder is empty or unavailable. Choose a folder using the folder button.</p>}</div>{preview&&<div className="image-preview"><button onClick={()=>setPreview(null)}><X/></button><img src={preview.url}/><b>{preview.name}</b></div>}</div></div></motion.section>}</AnimatePresence>
    <AnimatePresence>{settingsOpen&&<motion.section className="settings-window interactive" {...interactive} initial={{opacity:0,scale:.96}} animate={{opacity:1,scale:1}} exit={{opacity:0,scale:.96}}><header><b>MyNotch Settings</b><button onClick={()=>setSettingsOpen(false)}><X/></button></header><div className="settings-content"><h3>Desktop features</h3>{(["notch","dock","widgets","lyrics","autoStart"] as const).map(k=><label className="setting-row" key={k}>{({notch:"Notch",dock:"Dock",widgets:"Widgets",lyrics:"Floating lyrics",autoStart:"Auto-start with Windows"})[k]}<input type="checkbox" checked={settings[k]} onChange={e=>void saveSettings({...settings,[k]:e.target.checked})}/></label>)}<h3>Appearance</h3><label>Notch size <input type="range" min="180" max="360" value={settings.notchWidth} onChange={e=>void saveSettings({...settings,notchWidth:+e.target.value})}/><b>{settings.notchWidth}px</b></label><label>Dock size <input type="range" min="70" max="130" value={settings.dockScale} onChange={e=>void saveSettings({...settings,dockScale:+e.target.value})}/><b>{settings.dockScale}%</b></label><label>Transparency <input type="range" min="0" max="80" value={settings.transparency} onChange={e=>{setTransparency(+e.target.value);void saveSettings({...settings,transparency:+e.target.value})}}/><b>{settings.transparency}%</b></label><label>Blur <input type="range" min="0" max="60" value={settings.blur} onChange={e=>void saveSettings({...settings,blur:+e.target.value})}/><b>{settings.blur}px</b></label><h3>Wallpaper</h3><div className="wallpaper-picker">{Object.keys(wallpaperMap).map((w,i)=><button key={w} className={settings.wallpaper===w?"selected":""} style={{backgroundImage:"url("+wallpaperMap[w]+")"}} onClick={()=>void saveSettings({...settings,wallpaper:w})}><small>{i+1}</small></button>)}</div><h3>Spotify Web API</h3><p>Paste a short-lived Spotify access token with playback and read scopes. Tokens stay in memory and are not written to disk. Spotify playback control requires an active Spotify Premium account and device.</p><input className="spotify-token" type="password" placeholder="Spotify access token" value={spotifyToken} onChange={e=>setSpotifyToken(e.target.value)}/><div className="settings-actions"><button onClick={()=>void syncSpotify()}>Test Spotify</button><button onClick={()=>{setSettingsOpen(false);setShowTopMenu(true)}}>Done</button></div></div></motion.section>}</AnimatePresence>
    {notice&&<div className="toast interactive" {...interactive} onClick={()=>setNotice("")}>{notice}<X size={14}/></div>}
  </main>;
}
export default App;
