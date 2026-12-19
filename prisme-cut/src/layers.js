import {marks,shapes,moves,palette,normalizeElements} from "../lib/plan.js";
const catalog={text:"Teks",shape:"Bentuk",sticker:"Stiker",motion:"Motion 3D",image:"Gambar"};
const icons={text:"T",shape:"◼",sticker:"★",motion:"◉",image:"▧"};
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
export function layersUI(root,read,commit,preview,undo,redo){
 let chosen=0;let history={undo:false,redo:false};let locked=false;
 function render(){
  const {plan,duration,time}=read();
  const items=plan.elements||[];chosen=Math.min(chosen,Math.max(0,items.length-1));
  root.replaceChildren();const head=el("div","subheading"),title=el("h2","","Elemen video");head.append(title,el("span","","LAPISAN · "+items.length));root.append(head);
  const toolbar=el("div","layer-buttons");root.append(toolbar);
  function button(parent,label,action,disabled=false){const b=el("button","quiet",label);b.type="button";b.disabled=locked||disabled;b.onclick=action;parent.append(b);return b;}
  for(const type of Object.keys(catalog).filter(x=>x!=="image"))button(toolbar,icons[type]+" "+catalog[type],()=>{
   if(!duration)return;const start=Math.min(Math.max(0,time),Math.max(0,plan.out-.4));const end=Math.min(plan.out,start+4);
   const item={type,text:type==="text"?"Judul baru":"",x:.5,y:type==="text"?.72:.46,start,end,color:"#d9f588"};
   chosen=items.length;commit([...items,item]);
  },!duration||items.length>=20);
  const steps=el("div","layer-buttons layer-history");root.append(steps);button(steps,"↶ Urungkan",undo,!history.undo);button(steps,"↷ Ulangi",redo,!history.redo);
  if(!items.length){root.append(el("p","muted","Tambahkan elemen untuk diatur di timeline."));return;}
  const list=el("div","layer-list");list.setAttribute("aria-label","Lapisan");root.append(list);
  for(const [i,o] of items.entries()){
   const b=button(list,icons[o.type]+" "+(o.type==="text"&&o.text?o.text:catalog[o.type])+" · "+o.start.toFixed(1)+"s",()=>{chosen=i;render();});
   b.classList.toggle("selected",i===chosen);b.setAttribute("aria-pressed",i===chosen?"true":"false");
  }
  const tracks=el("div","layer-tracks");root.append(tracks);
  for(const [i,o] of items.entries()){
   const lane=el("div","layer-lane");tracks.append(lane);const b=button(lane,icons[o.type],()=>{chosen=i;render();});
   b.setAttribute("aria-label",catalog[o.type]+" "+o.start.toFixed(1)+" sampai "+o.end.toFixed(1)+" detik");
   b.style.left=(o.start/duration*100)+"%";b.style.width=Math.max(3,(o.end-o.start)/duration*100)+"%";
   b.classList.toggle("selected",i===chosen);
  }
  const selected=items[chosen], row=el("div","layer-properties");root.append(row);
  const mutate=(field,value,persist)=>{
   const current=read();const copy=(current.plan.elements||[]).map((o,i)=>i===chosen?{...o,[field]:value}:o);
   const normalized=normalizeElements(copy,current.duration);
   if(persist)commit(normalized);else preview(normalized);
  };
  function field(label,key,type,options){
   const l=el("label","",label), input=el(type==="select"?"select":"input");l.append(input);row.append(l);
   if(type==="select")options.forEach(([val,text])=>{const opt=el("option","",text);opt.value=val;input.append(opt);});
   else{input.type=type;if(type==="text")input.maxLength=100;else{input.min=options[0];input.max=options[1];input.step=options[2];}}
   input.value=selected[key];input.disabled=locked;
   const value=()=>["range","number"].includes(type)?Number(input.value):input.value;
   input.onchange=()=>mutate(key,value(),true);
   if(type!=="number")input.oninput=()=>mutate(key,value(),false);
  }
  const pairs=a=>a.map(v=>[v,v]);
  if(selected.type==="text")field("Isi teks","text","text");
  if(selected.type==="shape")field("Bentuk","shape","select",[[shapes[0],"Kotak"],[shapes[1],"Lingkaran"],[shapes[2],"Garis"]]);
  if(selected.type==="sticker")field("Stiker","mark","select",[[marks[0],"Bintang"],[marks[1],"Hati"],[marks[2],"Kilat"],[marks[3],"Kilau"],[marks[4],"Panah"]]);
  if(selected.type==="motion")field("Efek 3D","effect","select",[["orbit","Orbit"],["ribbon","Pita"]]);
  field("Warna","color","select",palette.map((c,i)=>[c,["Putih","Limau","Lavender","Biru","Rose","Emas","Arang"][i]]));field("Animasi","motion","select",pairs(moves));
  for(const [label,key,min,max,step] of [["Posisi X","x",0,1,.01],["Posisi Y","y",0,1,.01],["Ukuran","size",.2,2.5,.05],["Opasitas","opacity",0,1,.05],["Rotasi","rotation",-180,180,1]])field(label,key,"range",[min,max,step]);
  field("Mulai (dtk)","start","number",[0,duration,.1]);field("Selesai (dtk)","end","number",[0,duration,.1]);
  const actions=el("div","layer-buttons layer-history");root.append(actions);
  function shift(step){const other=chosen+step,copy=[...items];[copy[chosen],copy[other]]=[copy[other],copy[chosen]];chosen=other;commit(copy);}
  button(actions,"↓ Ke belakang",()=>shift(-1),chosen===0);button(actions,"↑ Ke depan",()=>shift(1),chosen>=items.length-1);
  button(actions,"Duplikat",()=>{chosen=items.length;commit([...items,selected]);},items.length>=20);
  button(actions,"Hapus",()=>commit(items.filter((_,i)=>i!==chosen)));
 }
 return {refresh(options={}){history=options.history||history;locked=options.locked??locked;render();},drag(x,y,persist=false){const {plan}=read();if(locked||!plan.elements?.[chosen])return false;
   const result=plan.elements.map((o,i)=>i===chosen?{...o,x,y}:o);if(persist)commit(result);else preview(result);return true;
 }};
}