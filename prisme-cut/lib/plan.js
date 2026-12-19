const finite=(v,d)=>typeof v==="number"&&Number.isFinite(v)?v:d;
const bound=(v,a,b)=>Math.min(b,Math.max(a,v));
export const effects=["none","orbit","ribbon"];
export const looks=["natural","cinema","mono","warm"];
export const defaultPlan={in:0,out:0,title:"",position:"bottom",effect:"none",look:"natural",zoom:1,volume:1,elements:[]};
export const elementTypes=["text","shape","sticker","motion","image"];
export const marks=["star","heart","bolt","spark","arrow"];
export const shapes=["box","circle","bar"];
export const moves=["none","fade","slide","pop","float"];
export const palette=["#ffffff","#d9f588","#c5a8f6","#84ddfa","#ff9caa","#f9d88a","#2a293b"];
const choose=(xs,v,d)=>xs.includes(v)?v:d;
export function normalizeElements(list,len){
 if(!Array.isArray(list))return [];
 return list.slice(0,20).filter(o=>o&&typeof o==="object"&&elementTypes.includes(o.type)).map((o,i)=>{
  const start=bound(finite(o.start,0),0,Math.max(0,len-.05)),end=bound(finite(o.end,len),Math.min(len,start+.05),len);
  return {id:"layer-"+i,type:o.type,...(o.type==="image"&&typeof o.assetId==="string"&&/^[0-9a-f-]{36}$/i.test(o.assetId)?{assetId:o.assetId}:{}),text:typeof o.text==="string"?o.text.slice(0,100):"",mark:choose(marks,o.mark,"star"),
    shape:choose(shapes,o.shape,"box"),effect:choose(effects.slice(1),o.effect,"orbit"),color:choose(palette,typeof o.color==="string"?o.color.toLowerCase():"","#ffffff"),
    motion:choose(moves,o.motion,"fade"),x:bound(finite(o.x,.5),0,1),y:bound(finite(o.y,.5),0,1),size:bound(finite(o.size,1),.2,2.5),opacity:bound(finite(o.opacity,1),0,1),
    rotation:bound(finite(o.rotation,0),-180,180),start,end};
 });
}
export function normalizePlan(raw,duration,base=defaultPlan){
  if (!raw||typeof raw!=="object"||Array.isArray(raw)) throw Error("Rencana edit tidak valid.");
  const len=bound(finite(duration,0),0,3600);
  const min=Math.min(.2,len);
  const start=bound(finite(raw.in,finite(base.in,0)),0,len-min);
  return {in:start,out:bound(finite(raw.out,base.out||len),start+min,len),
    title:typeof raw.title==="string"?raw.title.trim().slice(0,100):base.title,
    position:["top","middle","bottom"].includes(raw.position)?raw.position:base.position,
    effect:effects.includes(raw.effect)?raw.effect:base.effect,look:looks.includes(raw.look)?raw.look:base.look,
    zoom:bound(finite(raw.zoom,base.zoom),1,1.8),volume:bound(finite(raw.volume,base.volume),0,1),elements:normalizeElements(Array.isArray(raw.elements)?raw.elements:base.elements,len)};
}