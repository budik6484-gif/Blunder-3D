import test from "node:test";
import assert from "node:assert/strict";
import {normalizePlan} from "../lib/plan.js";
import mcp from "../api/mcp.js";
import ai from "../api/ai.js";
test("timeline validates and preserves layered edits",()=>{
 const p=normalizePlan({in:99,out:-9,zoom:8,volume:-1,effect:"xyz"},10,normalizePlan({effect:"orbit",title:"Halo",elements:[{type:"sticker",x:4,end:500}]},10));
 assert.equal(p.in,9.8);assert.equal(p.out,10);assert.equal(p.effect,"orbit");assert.equal(p.title,"Halo");assert.equal(p.zoom,1.8);assert.equal(p.volume,0);
 assert.equal(p.elements[0].x,1);assert.equal(p.elements[0].end,10);
});
const request=(method,params)=>new Request("https://example.org/api/mcp",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json, text/event-stream"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params})});
test("HTTP MCP handshake and composition call",async()=>{
 for(const [method,params,expect] of [["initialize",{protocolVersion:"2025-03-26",capabilities:{},clientInfo:{name:"client",version:"1"}},"Prisme Cut"],["tools/list",{},"compose_portrait_video"],["tools/call",{name:"compose_portrait_video",arguments:{duration:4,changes:{in:2,out:7,elements:[{type:"motion",effect:"orbit"}]}}},"orbit"]]){
  const r=await mcp.fetch(request(method,params));assert.equal(r.status,200);assert.ok((await r.text()).includes(expect));
 }
});
test("gateway tool selection flows through real MCP handler",async()=>{
 const make=(auth={})=>new Request("https://example.org/api/ai",{method:"POST",headers:auth,body:JSON.stringify({prompt:"Tambahkan judul",current:{},duration:5})});
 assert.equal((await ai.fetch(make())).status,401);
 const old=globalThis.fetch, methods=[];
 globalThis.fetch=async(input,opts)=>{
   if(String(input).includes("ai-gateway.vercel.sh")){
      const body=JSON.parse(opts.body);assert.equal(body.tools[0].function.name,"compose_portrait_video");
      return Response.json({choices:[{message:{tool_calls:[{function:{name:"compose_portrait_video",arguments:JSON.stringify({elements:[{type:"text",text:"Hai",start:2,end:99}]})}}]}}]});
   }
   const req=new Request(input,opts);if(req.method==="POST")methods.push((await req.clone().json()).method);
   return mcp.fetch(req);
 };
 try{
  const result=await ai.fetch(make({Authorization:"Bearer prisme_test_token_0000"}));assert.equal(result.status,200);
  const response=await result.json();assert.equal(response.tool,"compose_portrait_video");assert.equal(response.plan.elements[0].text,"Hai");assert.equal(response.plan.elements[0].end,5);
  assert.ok(methods.includes("tools/list")&&methods.includes("tools/call"));
 }finally{globalThis.fetch=old;}
});