import {shell} from "./ui.js";
import "./style.css";
import {defaultPlan,normalizePlan} from "../lib/plan.js";
import {painter} from "./render.js";
import {exportVideo,exportMp3} from "./media.js";
document.querySelector("#app").innerHTML=shell;
const $=id=>document.getElementById(id), vid=document.createElement("video"), draw=painter($("preview"));
vid.preload="auto";vid.playsInline=true;
let project=null,sourceURL,outputURL,active=null,aiBusy=false,t=0,playing=false,last=0,cache=[];
const keys=Object.keys(defaultPlan);
const db=new Promise((ok,no)=>{const r=indexedDB.open("prisme-studio",1);r.onupgradeneeded=()=>r.result.createObjectStore("projects",{keyPath:"id"});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
db.catch(()=>{});
async function tx(mode,fn){const d=await db;return new Promise((ok,no)=>{const tr=d.transaction("projects",mode),q=fn(tr.objectStore("projects"));tr.oncomplete=()=>ok(q.result);tr.onerror=()=>no(tr.error);tr.onabort=()=>no(tr.error);});}
const save=async()=>{if(!project)return;const data={...project,edited:Date.now()};try{await tx("readwrite",s=>s.put(data));}catch{notify("Penyimpanan browser penuh atau tidak tersedia. Proyek ini hanya aktif di tab sekarang.");}};
function notify(msg){$("status").textContent=msg;}
function line(){return project?.plan||defaultPlan;}
function pretty(t){return new Date(Math.round(t*1000)).toISOString().slice(14,19);}
function controls(){
  for(const key of keys)$(key).value=line()[key];
  for(const k of ["in","out","seek"])$(k).max=project.duration||0;
  $("source-name").textContent=project.file?.name||(project.demo?"Demo bawaan · 12 detik · tanpa audio":"Belum ada video.");
  $("name").value=project.name;
  vid.volume=line().volume;
  syncButtons();
}
function syncButtons(){
  const busy=Boolean(active)||aiBusy;
  for(const k of ["pick","back","play","seek","name",...keys])$(k).disabled=busy;
  $("ask").disabled=busy||!project?.duration;
  $("render").disabled=busy||!project?.duration;
  $("mp3").disabled=busy||!project?.file;
  $("cancel").hidden=!active;
}
function clearResult(){if(outputURL){URL.revokeObjectURL(outputURL);outputURL=null;}$("result").replaceChildren();}
function pause(){playing=false;vid.pause();$("play").textContent="▶";}
function paint(){const p=line();draw(project?.file?vid:null,p,t,project?.demo);$("seek").value=t;$("time").value=pretty(t);$("total").value=pretty(project?.duration||0);}
function seek(value){t=value;if(project?.file&&Number.isFinite(vid.duration))vid.currentTime=value;paint();}
function frame(now){if(project&&!$("editor").hidden&&!active){if(playing){t=project.file?vid.currentTime:t+Math.min((now-last)/1000,.1);if(t>=line().out||vid.ended){pause();seek(line().out);}else paint();}}last=now;requestAnimationFrame(frame);}
requestAnimationFrame(frame);vid.addEventListener("seeked",()=>{if(!active&&project)paint();});vid.addEventListener("loadeddata",()=>{if(!active&&project)paint();});
function open(p){
  pause();clearResult();if(sourceURL)URL.revokeObjectURL(sourceURL);sourceURL=null;vid.removeAttribute("src");vid.load();
  project=p;t=p.plan.in;$("home").hidden=true;$("editor").hidden=false;$("prompt").value="";notify("");
  if(p.file){sourceURL=URL.createObjectURL(p.file);vid.src=sourceURL;vid.addEventListener("loadedmetadata",()=>{if(project===p)seek(p.plan.in);},{once:true});}
  controls();paint();
}
async function list(){
  try{cache=(await tx("readonly",s=>s.getAll())).sort((a,b)=>b.edited-a.edited);}catch{}
  $("project-count").textContent=cache.length+" TERSIMPAN";const dest=$("projects");dest.replaceChildren();
  if(!cache.length){const empty=document.createElement("p");empty.className="empty";empty.textContent="Belum ada proyek. Buat proyek baru atau coba demo.";dest.append(empty);}
  for(const p of cache){const row=document.createElement("div"),on=document.createElement("button"),del=document.createElement("button");row.className="project-row";on.textContent=p.name+" · "+pretty(p.duration);on.onclick=()=>open(p);
    del.textContent="Hapus";del.onclick=async()=>{if(confirm("Hapus proyek lokal ini?")){await tx("readwrite",s=>s.delete(p.id));await list();}};row.append(on,del);dest.append(row);}
}
function create(demo=false){
  const p={id:crypto.randomUUID(),name:demo?"Demo • Orbit":"Proyek baru",duration:demo?12:0,demo,file:null,plan:normalizePlan(demo?{title:"Gerak dalam warna",effect:"orbit"}:{},demo?12:0)};
  open(p);save();if(!demo)$("file").click();
}
$("new").onclick=()=>create();$("demo").onclick=()=>create(true);$("pick").onclick=()=>$("file").click();
$("back").onclick=async()=>{pause();clearResult();$("key").value="";await save();project=null;vid.removeAttribute("src");vid.load();if(sourceURL)URL.revokeObjectURL(sourceURL);sourceURL=null;$("editor").hidden=true;$("home").hidden=false;await list();};
$("file").onchange=async()=>{
  const file=$("file").files[0];$("file").value="";if(!file||!project)return;
  const original=project;
  if(file.size>120*1024*1024){notify("Batas file versi ini 120 MB.");return;}
  const probe=document.createElement("video"), url=URL.createObjectURL(file);probe.preload="metadata";
  try{
    await new Promise((ok,no)=>{const timeout=setTimeout(()=>no(Error("Video terlalu lama dibaca.")),10000);probe.onloadedmetadata=()=>{clearTimeout(timeout);ok();};probe.onerror=()=>{clearTimeout(timeout);no(Error("Format video tidak bisa dibuka browser ini."));};probe.src=url;});
    if(!Number.isFinite(probe.duration)||probe.duration<=0||probe.duration>3600||!probe.videoWidth)throw Error("Gunakan video berdurasi maksimal satu jam.");
    if(project!==original)return;
    open({...original,file,demo:false,duration:probe.duration,plan:normalizePlan({...original.plan,in:0,out:probe.duration},probe.duration)});await save();
  }catch(e){if(project===original)notify(e.message);}finally{probe.removeAttribute("src");probe.load();URL.revokeObjectURL(url);}
};
$("name").onchange=()=>{project.name=$("name").value.trim()||"Proyek baru";$("name").value=project.name;save();};
$("seek").oninput=()=>{pause();seek(Number($("seek").value));};
for(const key of keys){const element=$(key);const apply=(persist)=>{
  if(!project||active)return;const val=typeof defaultPlan[key]==="number"?Number(element.value):element.value;
  project.plan=normalizePlan({[key]:val},project.duration,line());vid.volume=line().volume;
  if(t<line().in||t>line().out)seek(line().in);else paint();
  if(persist){controls();save();}
};element.onchange=()=>apply(true);if(!["in","out"].includes(key))element.oninput=()=>apply(false);}
$("play").onclick=async()=>{
  if(!project?.duration)return;
  if(playing){pause();return;}
  if(t<line().in||t>=line().out-.02)seek(line().in);
  try{if(project.file)await vid.play();playing=true;$("play").textContent="Ⅱ";}catch{notify("Video belum bisa diputar di browser ini.");}
};
async function exportFile(kind,auto=false){
  if(active||!project)return;
  pause();clearResult();const current=project,p={...line()},controller=new AbortController();active=controller;
  const progress=i=>notify("Merender "+(kind==="audio"?"audio ":"video ")+i+"%. Biarkan tab ini terbuka.");
  syncButtons();progress(0);
  const waitForVisible=()=>{if(document.hidden)controller.abort(new DOMException("Tab tidak aktif.","AbortError"));};
  document.addEventListener("visibilitychange",waitForVisible);
  try{
    const out=kind==="audio"?await exportMp3(current.file,p,controller.signal,progress):await exportVideo({file:current.file,plan:p,demo:current.demo,canvas:$("preview"),draw,signal:controller.signal,onProgress:progress});
    outputURL=URL.createObjectURL(out.blob);const a=document.createElement("a");a.href=outputURL;a.download=(current.name.replace(/[^\p{L}\p{N} -]/gu,"").trim()||"prisme-cut")+"."+out.ext;a.textContent="↓ Unduh "+out.ext.toUpperCase();$("result").append(a);notify("Render selesai.");
    if(auto)a.click();
  }catch(e){notify(e.name==="AbortError"?"Render dibatalkan. Biarkan tab aktif saat mencoba lagi.":e.message);}
  finally{active=null;document.removeEventListener("visibilitychange",waitForVisible);syncButtons();paint();}
}
$("render").onclick=()=>exportFile("video");$("mp3").onclick=()=>exportFile("audio");$("cancel").onclick=()=>active?.abort();
$("ask").onclick=async()=>{
  if(!project?.duration||active||aiBusy)return;
  const prompt=$("prompt").value.trim(),key=$("key").value.trim();
  if(!prompt||!key){notify("Isi instruksi dan API key AI Gateway sebelum menjalankan AI.");return;}
  aiBusy=true;pause();syncButtons();notify("AI sedang menyiapkan edit…");
  let auto=false;
  try{
    const response=await fetch("/api/ai",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},body:JSON.stringify({prompt,duration:project.duration,current:line()})});
    const data=await response.json();if(!response.ok)throw Error(data.error||"AI belum siap.");
    project.plan=normalizePlan(data.plan,project.duration,line());controls();seek(line().in);await save();
    notify("Edit AI diterapkan.");auto=$("auto").checked;
  }catch(e){notify(e instanceof SyntaxError?"Endpoint AI belum tersedia. Buka versi Vercel.":e.message);}finally{aiBusy=false;syncButtons();}
  if(auto)await exportFile("video",true);
};
list();