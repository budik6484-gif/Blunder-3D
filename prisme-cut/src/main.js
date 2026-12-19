import {shell} from "./ui.js";
import "./style.css";
import "./connect.css";
import "./studio-v2.css";
import {assetPanel} from "./assets-panel.js";
import {fileName,typeFor,FILE_LIMIT} from "../lib/assets.js";
import {connectStudio} from "./connect.js";
import {defaultPlan,normalizePlan} from "../lib/plan.js";
import {painter} from "./render.js";
import {exportVideo,exportMp3,audioContext} from "./media.js";
import {layersUI} from "./layers.js";
import {saveInApp} from "./native.js";
document.querySelector("#app").innerHTML=shell;
const $=id=>document.getElementById(id), vid=document.createElement("video"), images=new Map(), draw=painter($("preview"),id=>images.get(id)?.image);
vid.preload="auto";vid.playsInline=true;
let project=null,sourceURL,outputURL,active=null,aiBusy=false,t=0,playing=false,last=0,cache=[];
const keys=Object.keys(defaultPlan).filter(k=>k!=="elements");
let undoStack=[],redoStack=[],previewLayers;
const assets=assetPanel($("assets-panel"),{read:()=>project,add:addAssets,remove:removeAsset,
 applyVideo:it=>useClip(it.file),addImage,download:saveAsset,alert:mediaStatus});
function mediaStatus(msg){const box=$("media-status");if(box)box.textContent=msg;notify(msg);}
function assetImages(){
 const wanted=(project?.assets||[]).filter(it=>it.mime.startsWith("image/"));
 for(const [id,value] of images)if(!wanted.some(a=>a.id===id)){URL.revokeObjectURL(value.src);images.delete(id);}
 for(const it of wanted)if(!images.has(it.id)){
  const image=new Image(),src=URL.createObjectURL(it.file);
  images.set(it.id,{image,src});image.onload=()=>{if(project&&!active)paint();};image.src=src;
 }
}
async function addAssets(files){
 if(!project||active||aiBusy)throw Error("Buka proyek dan tunggu render selesai.");
 const old=project.assets||[], total=old.reduce((n,it)=>n+it.file.size,0);
 if(files.length+old.length>20)throw Error("Maksimal 20 aset per proyek.");
 let batch=0;
 const next=files.map(file=>{
  const mime=typeFor(file);if(!mime)throw Error("Format aset tidak didukung: "+file.name);
  batch+=file.size;if(!file.size||total+batch>FILE_LIMIT)throw Error("Total aset per proyek maksimal 120 MB.");
  const name=fileName(file.name,mime);return {id:crypto.randomUUID(),mime,name,file:new File([file],name,{type:mime})};
 });
 project.assets=[...old,...next];assets.render();assetImages();await save();mediaStatus(next.length+" aset ditambahkan.");
}
async function removeAsset(asset){
 if(!project||active||aiBusy||!confirm("Hapus aset ini dari proyek?"))return;
 project.assets=(project.assets||[]).filter(a=>a.id!==asset.id);assetImages();
 if(line().elements.some(o=>o.assetId===asset.id))setLayers(line().elements.filter(o=>o.assetId!==asset.id));
 assets.render();await save();paint();
}
function addImage(asset){
 if(!project?.duration){mediaStatus("Pilih klip atau buat kanvas motion sebelum menambah lapisan.");return;}
 if(line().elements.length>=20){mediaStatus("Maksimal 20 lapisan.");return;}
 const start=Math.min(t,Math.max(0,line().out-.2));setLayers([...line().elements,{type:"image",assetId:asset.id,x:.5,y:.5,start,end:Math.min(line().out,start+4)}]);mediaStatus("Lapisan gambar ditambahkan.");
}
async function saveAsset(asset){
 try{if(await saveInApp(asset.file,asset.name)){mediaStatus("Aset tersimpan di Unduhan/Prisme Cut.");return;}
 const href=URL.createObjectURL(asset.file),a=document.createElement("a");a.href=href;a.download=asset.name;a.click();setTimeout(()=>URL.revokeObjectURL(href),15000);
 }catch(e){mediaStatus(e.message);}
}
const layers=layersUI($("layers-panel"),()=>({plan:line(),duration:project?.duration||0,time:t}),next=>setLayers(next),next=>{previewLayers=next;paint();},()=>history(-1),()=>history(1));
function syncLayers(){if(project)layers.refresh({locked:!!active||aiBusy,history:{undo:undoStack.length>0,redo:redoStack.length>0}});}
function remember(){undoStack.push(structuredClone(line()));if(undoStack.length>25)undoStack.shift();redoStack=[];}
function history(step){if(!project||active||aiBusy)return;const stack=step<0?undoStack:redoStack;if(!stack.length)return;(step<0?redoStack:undoStack).push(structuredClone(line()));project.plan=stack.pop();previewLayers=undefined;controls();seek(Math.max(line().in,Math.min(t,line().out)));save();}
function setLayers(next){if(!project||active||aiBusy)return;remember();project.plan=normalizePlan({elements:next},project.duration,line());previewLayers=undefined;syncLayers();paint();save();}
let dragging=false;
function dragAt(e,saveNow){const c=$("preview"),rect=c.getBoundingClientRect(),clamp=n=>Math.min(1,Math.max(0,n));return layers.drag(clamp((e.clientX-rect.left)/rect.width),clamp((e.clientY-rect.top)/rect.height),saveNow);}
$("preview").addEventListener("pointerdown", e=>{if(e.button!==0||!project)return;dragging=dragAt(e,false);if(dragging){pause();$("preview").setPointerCapture(e.pointerId);}});
$("preview").addEventListener("pointermove",e=>{if(dragging)dragAt(e,false);});
$("preview").addEventListener("pointerup",e=>{if(dragging){dragging=false;dragAt(e,true);}});
$("preview").addEventListener("pointercancel",()=>{dragging=false;previewLayers=undefined;paint();});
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
  $("source-name").textContent=project.file?.name||((project.blank||project.demo)?"Kanvas motion · 12 detik · tanpa audio":"Belum ada video.");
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
  syncLayers();
  assets.render(busy);
}
function clearResult(){if(outputURL){URL.revokeObjectURL(outputURL);outputURL=null;}$("result").replaceChildren();}
function pause(){playing=false;vid.pause();$("play").textContent="▶";}
function paint(){const p=previewLayers?{...line(),elements:previewLayers}:line();draw(project?.file?vid:null,p,t,!!(project?.blank||project?.demo));$("seek").value=t;$("time").value=pretty(t);$("total").value=pretty(project?.duration||0);}
function seek(value){t=value;if(project?.file&&Number.isFinite(vid.duration))vid.currentTime=value;paint();}
function frame(now){if(project&&!$("editor").hidden&&!active){if(playing){t=project.file?vid.currentTime:t+Math.min((now-last)/1000,.1);if(t>=line().out||vid.ended){pause();seek(line().out);}else paint();}}last=now;requestAnimationFrame(frame);}
requestAnimationFrame(frame);vid.addEventListener("seeked",()=>{if(!active&&project)paint();});vid.addEventListener("loadeddata",()=>{if(!active&&project)paint();});
function open(p){
  pause();clearResult();if(sourceURL)URL.revokeObjectURL(sourceURL);sourceURL=null;vid.removeAttribute("src");vid.load();
  project={...p,plan:normalizePlan(p.plan,p.duration),assets:p.assets||[]};assetImages();p=project;undoStack=[];redoStack=[];previewLayers=undefined;t=p.plan.in;$("home").hidden=true;$("editor").hidden=false;$("prompt").value="";notify("");
  if(p.file){sourceURL=URL.createObjectURL(p.file);vid.src=sourceURL;vid.addEventListener("loadedmetadata",()=>{if(project===p)seek(p.plan.in);},{once:true});}
  controls();paint();
}
async function list(){
  try{cache=(await tx("readonly",s=>s.getAll())).sort((a,b)=>b.edited-a.edited);}catch{}
  $("project-count").textContent=cache.length+" TERSIMPAN";const dest=$("projects");dest.replaceChildren();
  if(!cache.length){const empty=document.createElement("p");empty.className="empty";empty.textContent="Belum ada proyek. Impor video atau mulai dengan kanvas kosong.";dest.append(empty);}
  for(const p of cache){const row=document.createElement("div"),on=document.createElement("button"),del=document.createElement("button");row.className="project-row";on.textContent=p.name+" · "+pretty(p.duration);on.onclick=()=>open(p);
    del.textContent="Hapus";del.onclick=async()=>{if(confirm("Hapus proyek lokal ini?")){await tx("readwrite",s=>s.delete(p.id));await list();}};row.append(on,del);dest.append(row);}
}
function create(blank=false){
  const p={id:crypto.randomUUID(),name:blank?"Motion baru":"Proyek baru",duration:blank?12:0,blank,file:null,plan:normalizePlan({},blank?12:0)};
  open(p);save();if(!blank)$("file").click();
}
$("new").onclick=()=>create();$("demo").onclick=()=>create(true);$("pick").onclick=()=>$("file").click();
$("back").onclick=async()=>{pause();clearResult();$("key").value="";await save();project=null;assetImages();vid.removeAttribute("src");vid.load();if(sourceURL)URL.revokeObjectURL(sourceURL);sourceURL=null;$("editor").hidden=true;$("home").hidden=false;await list();};
$("file").onchange=async()=>{
  const file=$("file").files[0];$("file").value="";if(file)await useClip(file);
};
async function useClip(file){
  if(!file||!project||active||aiBusy)return;
  const original=project;
  if(file.size>120*1024*1024){notify("Batas file versi ini 120 MB.");return;}
  const probe=document.createElement("video"), url=URL.createObjectURL(file);probe.preload="metadata";
  try{
    await new Promise((ok,no)=>{const timeout=setTimeout(()=>no(Error("Video terlalu lama dibaca.")),10000);probe.onloadedmetadata=()=>{clearTimeout(timeout);ok();};probe.onerror=()=>{clearTimeout(timeout);no(Error("Format video tidak bisa dibuka browser ini."));};probe.src=url;});
    if(!Number.isFinite(probe.duration)||probe.duration<=0||probe.duration>3600||!probe.videoWidth)throw Error("Gunakan video berdurasi maksimal satu jam.");
    if(project!==original)return;
    open({...original,file,demo:false,blank:false,duration:probe.duration,plan:normalizePlan({...original.plan,in:0,out:probe.duration},probe.duration)});await save();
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
async function exportFile(kind,auto=false,warmed){
  if(active||!project)return;
  pause();clearResult();const current=project,p={...line()},controller=new AbortController();active=controller;
  const progress=i=>notify("Merender "+(kind==="audio"?"audio ":"video ")+i+"%. Biarkan tab ini terbuka.");
  syncButtons();progress(0);
  const waitForVisible=()=>{if(document.hidden)controller.abort(new DOMException("Tab tidak aktif.","AbortError"));};
  document.addEventListener("visibilitychange",waitForVisible);
  try{
    const out=kind==="audio"?await exportMp3(current.file,p,controller.signal,progress):await exportVideo({file:current.file,plan:p,demo:current.blank||current.demo,canvas:$("preview"),draw,signal:controller.signal,onProgress:progress,warmed});
    outputURL=URL.createObjectURL(out.blob);const a=document.createElement("a");a.href=outputURL;a.download=(current.name.replace(/[^\p{L}\p{N} -]/gu,"").trim()||"prisme-cut")+"."+out.ext;a.textContent=(window.Prismesave?"↓ Simpan ":"↓ Unduh ")+out.ext.toUpperCase();$("result").append(a);notify("Render selesai.");
    if(window.Prismesave){
      const saveNative=async()=>{a.setAttribute("aria-disabled","true");try{await saveInApp(out.blob,a.download,i=>notify("Menyimpan "+i+"%"));notify("File tersimpan di folder Unduhan/Prisme Cut.");}catch(err){notify(err.message);}finally{a.removeAttribute("aria-disabled");}};
      a.onclick=e=>{e.preventDefault();if(a.getAttribute("aria-disabled")!=="true")void saveNative();};
      if(auto)await saveNative();
    }else if(auto)a.click();
  }catch(e){notify(e.name==="AbortError"?"Render dibatalkan. Biarkan tab aktif saat mencoba lagi.":e.message);}
  finally{active=null;document.removeEventListener("visibilitychange",waitForVisible);syncButtons();paint();}
}
$("render").onclick=()=>exportFile("video");$("mp3").onclick=()=>exportFile("audio");$("cancel").onclick=()=>active?.abort();
$("ask").onclick=async()=>{
  if(!project?.duration||active||aiBusy)return;
  const prompt=$("prompt").value.trim(),key=$("key").value.trim();
  if(!prompt||!key){notify("Isi instruksi dan API key AI Gateway sebelum menjalankan AI.");return;}
  let warmed;
  if(project.file&&$("auto").checked){try{warmed=audioContext();warmed.resume().catch(()=>{});}catch{}}
  aiBusy=true;pause();syncButtons();notify("AI sedang menyiapkan edit…");
  let auto=false;
  try{
    const response=await fetch("/api/ai",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},body:JSON.stringify({prompt,duration:project.duration,current:line(),blank:!!project.blank})});
    const data=await response.json();if(!response.ok)throw Error(data.error||"AI belum siap.");
    remember();previewLayers=undefined;project.plan=normalizePlan(data.plan,project.duration,line());controls();seek(line().in);await save();
    notify("Edit AI dari MCP diterapkan.");auto=$("auto").checked;
  }catch(e){notify(e instanceof SyntaxError?"Endpoint AI belum tersedia. Buka versi Vercel.":e.message);}finally{aiBusy=false;syncButtons();}
  if(auto)await exportFile("video",true,warmed);else if(warmed)await warmed.close().catch(()=>{});
};
const connect=connectStudio({
 read:()=>project,
 getProject:id=>tx("readonly",s=>s.get(id)),
 selectProject:open,
 openAssets:()=>assets.open(),
 apply:async(edit)=>{
  if(active||aiBusy)throw Error("Tunggu proses edit atau render yang sedang jalan.");
  if(!project||project.id!==edit.id||Math.abs(project.duration-edit.length)>.03)throw Error("Proyek atau durasi sudah berubah.");
  pause();remember();clearResult();previewLayers=undefined;project.plan=normalizePlan(edit.plan,project.duration);controls();seek(line().in);await save();
  notify("Edit dari AI Connect diterapkan. Pilih Render video untuk menyimpan hasil.");
 }
});
["connect-home","connect-slab","connect-editor","connect-panel"].forEach(id=>{const launch=$(id);if(launch)launch.onclick=()=>connect.show();});
list();
void connect.importLink();
