const finite=(v,d)=>typeof v==="number"&&Number.isFinite(v)?v:d;
const bound=(v,a,b)=>Math.min(b,Math.max(a,v));
export const effects=["none","orbit","ribbon"];
export const looks=["natural","cinema","mono","warm"];
export const defaultPlan={in:0,out:0,title:"",position:"bottom",effect:"none",look:"natural",zoom:1,volume:1};
export function normalizePlan(raw,duration,base=defaultPlan){
  if (!raw||typeof raw!=="object"||Array.isArray(raw)) throw Error("Rencana edit tidak valid.");
  const len=bound(finite(duration,0),0,3600);
  const min=Math.min(.2,len);
  const start=bound(finite(raw.in,finite(base.in,0)),0,len-min);
  return {in:start,out:bound(finite(raw.out,base.out||len),start+min,len),
    title:typeof raw.title==="string"?raw.title.trim().slice(0,100):base.title,
    position:["top","middle","bottom"].includes(raw.position)?raw.position:base.position,
    effect:effects.includes(raw.effect)?raw.effect:base.effect,look:looks.includes(raw.look)?raw.look:base.look,
    zoom:bound(finite(raw.zoom,base.zoom),1,1.8),volume:bound(finite(raw.volume,base.volume),0,1)};
}