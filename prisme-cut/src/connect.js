import {MCP_URL,promptForAI,readHandoff} from "../lib/handoff.js";
const make=(tag,cls,value)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(value)node.textContent=value;return node;};
const template=
'<form method="dialog" class="connect-close"><button class="quiet" aria-label="Tutup AI Connect">×</button></form>'+
'<div class="eyebrow">PRISME STUDIO / CONNECT</div><h2 id="connect-title">Brief ke AI.<br><em>Balik jadi edit.</em></h2>'+
'<p class="connect-intro">Pakai website AI favoritmu. Video asli tidak ikut dikirim.</p>'+
'<div class="connect-step"><span class="stepnum">01</span><div><h3>Hubungkan server</h3><label>URL Custom MCP<input id="connect-url" readonly spellcheck="false"></label>'+
'<div class="connect-actions"><button type="button" id="connect-copy-url" class="primary">Salin URL MCP</button><a href="https://claude.ai/settings/connectors" rel="noreferrer noopener" target="_blank">Buka Claude ↗</a></div>'+
'<small>Streamable HTTP · Pilih No sign-in. Ikuti menu Customize → Connectors → Add → Custom → Web di Claude.</small></div></div>'+
'<div class="connect-step"><span class="stepnum">02</span><div><h3>Kirim instruksi ke AI</h3><p>Salin konteks proyek, tempel di chat AI, lalu tambahkan: “Buat judul pembuka dan stiker bintang selama 3 detik.”</p>'+
'<button type="button" id="connect-copy-prompt" class="quiet">Salin instruksi proyek</button>'+
'<textarea id="connect-prompt" readonly rows="4" hidden aria-label="Instruksi proyek siap disalin"></textarea><small id="connect-context"></small></div></div>'+
'<div class="connect-step"><span class="stepnum">03</span><div><h3>Impor hasil AI</h3><p>Buka tautan hasil di browser proyek asal, atau tempel kodenya di sini, termasuk dari APK.</p>'+
'<label>Tautan hasil atau kode PCUT1<textarea rows="2" maxlength="23000" id="connect-import" placeholder="Tempel kode atau tautan dari AI…"></textarea></label>'+
'<button type="button" id="connect-inspect" class="quiet">Tinjau perubahan</button><div id="connect-preview" class="connect-review" hidden></div>'+
'<button type="button" id="connect-apply" class="primary" hidden>Terapkan ke proyek</button><button type="button" id="connect-asset" class="quiet">Impor aset (PCAS1)</button></div></div>'+
'<p id="connect-status" role="status" aria-live="polite"></p>';
export function connectStudio({read,getProject,selectProject,apply,openAssets}){
 const dlg=make("dialog","connect-dialog");dlg.setAttribute("aria-labelledby","connect-title");dlg.innerHTML=template;document.body.append(dlg);
 const $=id=>dlg.querySelector("#"+id);
 $("connect-asset").onclick=()=>{if(!read()){status("Buka proyek asal dulu untuk menerima aset.");return;}dlg.close();openAssets?.();};
 const entry=$("connect-import"),result=$("connect-preview"),applyBtn=$("connect-apply"),prompt=$("connect-prompt");
 const reviewCode=()=>{result.hidden=true;applyBtn.hidden=true;candidate=null;};
 let candidate=null, generation=0;
 if(window.Prismesave){const external=dlg.querySelector("a");external.replaceWith(make("span","muted","Buka claude.ai di browser."));}
 $("connect-url").value=MCP_URL;
 function status(text){$("connect-status").textContent=text;}
 function describe(){
  const p=read();
  $("connect-copy-prompt").disabled=!p?.duration;
  $("connect-context").textContent=p?.duration?"Proyek: "+p.name+" · hanya durasi, teks, dan pengaturan edit.":"Buka proyek atau buat kanvas kosong dulu untuk menyalin konteks.";
 }
 async function copy(input,done){
  try{await navigator.clipboard.writeText(input.value);status(done);return true;}
  catch{input.hidden=false;input.focus();input.select();status("Teks dipilih. Tahan lalu pilih Salin jika tidak tersalin otomatis.");return false;}
 }
 function show(){
  if(!dlg.open){status("");prompt.hidden=true;describe();dlg.showModal();}
 }
 $("connect-copy-url").onclick=()=>copy($("connect-url"),"URL server disalin.");
 $("connect-copy-prompt").onclick=async()=>{try{prompt.value=promptForAI(read());await copy(prompt,"Instruksi disalin. Tempel di chat AI, lalu tambahkan permintaanmu.");}catch(e){status(e.message);}};
 entry.oninput=()=>{generation++;reviewCode();status("");};
 async function inspect(auto=false){
  const turn=++generation;reviewCode();
  try{
   const edit=readHandoff(entry.value);
   let p=read();
   if(auto&&p?.id!==edit.id){
    if(p)throw Error("Kode ini untuk proyek lain. Buka proyek asal dulu.");
    p=await getProject(edit.id);if(turn!==generation)return;
    if(!p)throw Error("Proyek asal tidak ada di browser ini. Buka AI Connect di perangkat atau aplikasi asal, lalu tempel kodenya.");
    selectProject(p);describe();
   }
   if(p?.id!==edit.id)throw Error("Kode ini untuk proyek lain. Buka proyek asal yang mengirim instruksi.");
   if(Math.abs(p.duration-edit.length)>.03)throw Error("Durasi proyek sudah berubah. Kirim ulang instruksi proyek ke AI.");
   candidate=edit;
   result.replaceChildren(make("strong","","Pratinjau perubahan"),make("p","",p.name+" · "+edit.plan.in.toFixed(1)+" sampai "+edit.plan.out.toFixed(1)+" detik"),
    make("p","",edit.plan.elements.length+" elemen · warna "+edit.plan.look+" · efek "+edit.plan.effect+(edit.plan.title?" · judul: "+edit.plan.title:"")));
   if(edit.plan.elements.length){const ul=make("ul");for(const o of edit.plan.elements.slice(0,6))ul.append(make("li","",({text:"Teks",shape:"Bentuk",sticker:"Stiker",motion:"Motion 3D"}[o.type])+" · "+o.start.toFixed(1)+"–"+o.end.toFixed(1)+" dtk"+(o.text?" · "+o.text:"")));result.append(ul);}
   result.hidden=false;applyBtn.hidden=false;status("Belum ada perubahan yang diterapkan.");
  }catch(e){if(turn===generation)status(e.message);}
 }
 $("connect-inspect").onclick=()=>inspect();
 applyBtn.onclick=async()=>{
  if(!candidate)return;
  const next=candidate;applyBtn.disabled=true;
  try{await apply(next);reviewCode();entry.value="";dlg.close();}catch(e){status(e.message);}finally{applyBtn.disabled=false;}
 };
 dlg.addEventListener("close",()=>{generation++;reviewCode();});
 async function importLink(){
  if(!location.hash.startsWith("#edit="))return;
  const incoming=location.hash.slice(6,23006);history.replaceState(null,"",location.pathname+location.search);
  show();entry.value=incoming;await inspect(true);
 }
 window.addEventListener("hashchange",importLink);
 return {show,importLink};
}
