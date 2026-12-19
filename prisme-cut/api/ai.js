import {normalizePlan} from "../lib/plan.js";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
async function handler(req){
  if(req.method!=="POST") return json({error:"Gunakan POST."},405);
  const key=(req.headers.get("authorization")||"").match(/^Bearer ([\w.-]{16,300})$/)?.[1];
  if(!key) return json({error:"Masukkan API key Vercel AI Gateway milikmu. Ini bisa memakai kuota akunmu."},401);
  try{
    if(Number(req.headers.get("content-length"))>4000) return json({error:"Permintaan terlalu besar."},413);
    const body=await req.text();
    if(body.length>4000) return json({error:"Permintaan terlalu besar."},413);
    const {prompt,duration,current}=JSON.parse(body);
    if(typeof prompt!=="string"||!prompt.trim()||prompt.length>650||!Number.isFinite(duration)||duration<=0||duration>3600) return json({error:"Instruksi tidak valid."},400);
    const base=normalizePlan(current||{},duration);
    const reply=await fetch("https://ai-gateway.vercel.sh/v1/chat/completions",{
      method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},signal:AbortSignal.timeout(24000),
      body:JSON.stringify({model:process.env.PRISME_AI_MODEL||"openai/gpt-4.1-mini",max_tokens:450,response_format:{type:"json_object"},messages:[
        {role:"system",content:"You edit a portrait timeline from text only; you cannot see or hear footage. Respond only with a JSON object of fields to change: in and out in seconds, title (max 100 chars), position top/middle/bottom, effect none/orbit/ribbon, look natural/cinema/mono/warm, zoom 1–1.8, volume 0–1. Keep unspecified fields unchanged. Never claim to analyze media."},
        {role:"user",content:JSON.stringify({prompt,duration,current:base})}
      ]})
    });
    if(!reply.ok) return json({error:reply.status===401||reply.status===403?"API key ditolak. Periksa akses AI Gateway.":reply.status===429?"Kuota AI Gateway habis atau sedang dibatasi.":"AI Gateway belum bisa memproses permintaan."},502);
    const value=(await reply.json()).choices?.[0]?.message?.content;
    return json({plan:normalizePlan(JSON.parse(value),duration,base)});
  }catch{ return json({error:"AI belum bisa menyiapkan edit. Coba lagi atau lanjutkan secara manual."},502); }
}
export default {fetch:handler};
