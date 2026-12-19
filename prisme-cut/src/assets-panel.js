import {assetTypes,FILE_LIMIT,fetchAsset,openAssetCode} from "../lib/assets.js";
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
const svg=(name)=>{
 const ns="http://www.w3.org/2000/svg",icon=document.createElementNS(ns,"svg");icon.setAttribute("viewBox","0 0 24 24");icon.setAttribute("aria-hidden","true");
 const p=document.createElementNS(ns,"path");p.setAttribute("d",({plus:"M12 5v14M5 12h14",video:"M8 5l12 7-12 7z",image:"M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4",audio:"M10 17V7l9-2v10M10 17a2 2 0 1 1-2-2h2m9 0a2 2 0 1 1-2-2h2",file:"M6 3h8l4 4v14H6zM14 3v5h4M9 13h6m-6 4h6"})[name]||"M6 3h12v18H6z");
 p.setAttribute("fill","none");p.setAttribute("stroke","currentColor");p.setAttribute("stroke-width","1.7");p.setAttribute("stroke-linecap","round");p.setAttribute("stroke-linejoin","round");icon.append(p);return icon;
};
export function assetPanel(root,{read,add,remove,applyVideo,addImage,download,alert}){
 let locked=false;let codeEntry;
 const button=(label,cb)=>{const b=el("button","quiet",label);b.type="button";b.disabled=locked;b.onclick=cb;return b;};
 const msg=el("p","muted");msg.id="media-status";msg.setAttribute("role","status");
 const picker=el("input");picker.type="file";picker.accept=assetTypes.join(",");picker.multiple=true;picker.hidden=true;
 picker.onchange=async()=>{const files=[...picker.files].slice(0,8);picker.value="";if(!files.length)return;try{await add(files);}catch(e){alert(e.message);}};
 function render(isLocked=false){
  locked=isLocked;const p=read();root.replaceChildren();
  const header=el("div","subheading");header.append(el("h2","","Media proyek"),el("span","","ASET · "+(p?.assets?.length||0)));root.append(header,picker);
  const actions=el("div","asset-actions"), local=button("Tambah file",()=>picker.click());local.prepend(svg("plus"));actions.append(local);root.append(actions);
  const box=el("details","asset-import"),sum=el("summary","","Impor aset dari AI (PCAS1)");box.append(sum,el("p","muted","Pakai kode upload dari MCP. URL file hanya dibuka setelah kamu menyetujuinya."));root.append(box);
  codeEntry=el("textarea");codeEntry.setAttribute("aria-label","Kode aset dari MCP");codeEntry.rows=2;codeEntry.maxLength=1080000;codeEntry.placeholder="Tempel kode PCAS1…";
  const preview=el("div","asset-review");box.append(codeEntry,button("Tinjau aset",()=>{
   preview.replaceChildren();msg.textContent="";
   try{
    const q=openAssetCode(codeEntry.value);if(q.id!==read()?.id)throw Error("Kode aset ini dibuat untuk proyek lain.");
    preview.append(el("strong","",q.name),el("p","muted",q.sourceUrl?"Sumber: "+new URL(q.sourceUrl).hostname:"File ada di dalam kode · "+Math.round(q.bytes/1024)+" KB"));
    const accept=button("Impor file ke proyek",async()=>{
      if(accept.disabled)return;accept.disabled=true;msg.textContent="Mengimpor file…";
      try{const file=await fetchAsset(q,AbortSignal.timeout(30000));if(q.id!==read()?.id)throw Error("Proyek sudah berubah.");await add([file]);alert("Aset "+q.name+" sudah masuk ke proyek.");}
      catch(e){msg.textContent=e instanceof TypeError?"URL tidak bisa diakses langsung. Gunakan tautan file dengan CORS, tanpa redirect.":e.message;accept.disabled=false;}
    });preview.append(accept);
   }catch(e){msg.textContent=e.message;}
  }),preview);root.append(msg);
  const gallery=el("div","asset-gallery");root.append(gallery);
  for(const item of p?.assets||[]){
   const card=el("article","asset-card"),icon=el("span","asset-icon"),info=el("div","asset-info"),bar=el("div","asset-actions");
   const kind=item.mime.split("/")[0];icon.append(svg(["video","image","audio"].includes(kind)?kind:"file"));info.append(el("strong","",item.name),el("small","",item.mime+" · "+(item.file.size/1024/1024).toFixed(2)+" MB"));
   card.append(icon,info,bar);gallery.append(card);
   if(kind==="video")bar.append(button("Jadikan klip",()=>applyVideo(item)));
   if(kind==="image")bar.append(button("+ Lapisan",()=>addImage(item)));
   bar.append(button("Simpan",()=>download(item)),button("Hapus",()=>remove(item)));
  }
  if(!p?.assets?.length)gallery.append(el("p","muted","Tambahkan gambar, video, audio, PDF, atau teks. Aset tersimpan di perangkat ini."));
 }
 return {render,open(){const d=root.querySelector("details");if(d)d.open=true;codeEntry?.focus();root.scrollIntoView({block:"center"});}};
}
