import test from "node:test";
import assert from "node:assert/strict";
import {normalizePlan} from "../lib/plan.js";
import mcp from "../api/mcp.js";
import ai from "../api/ai.js";
test("timeline clamps invalid values and retains existing edits",()=>{
 const p=normalizePlan({in:99,out:-9,zoom:8,volume:-1,effect:"xyz"},10,normalizePlan({effect:"orbit",title:"Halo"},10));
 assert.equal(p.in,9.8);assert.equal(p.out,10);assert.equal(p.effect,"orbit");assert.equal(p.title,"Halo");assert.equal(p.zoom,1.8);assert.equal(p.volume,0);
});
const request=(method,params)=>new Request("https://example.org/api/mcp",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json, text/event-stream"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params})});
test("MCP handshake and tool call",async()=>{
 for(const [method,params,expect] of [["initialize",{protocolVersion:"2025-03-26",capabilities:{},clientInfo:{name:"client",version:"1"}},"Prisme Cut"],["tools/list",{},"validate_portrait_edit"],["tools/call",{name:"validate_portrait_edit",arguments:{duration:4,in:2,out:7,effect:"orbit"}},"orbit"]]){
  const r=await mcp.fetch(request(method,params));assert.equal(r.status,200);assert.ok((await r.text()).includes(expect));
 }
});
test("AI rejects missing key and validates model output",async()=>{
 const make=(auth={})=>new Request("https://example.org/api/ai",{method:"POST",headers:auth,body:JSON.stringify({prompt:"Tambahkan judul",current:{},duration:5})});
 assert.equal((await ai.fetch(make())).status,401);
 const old=globalThis.fetch;globalThis.fetch=async(url,opts)=>{assert.equal(url,"https://ai-gateway.vercel.sh/v1/chat/completions");assert.ok(!opts.body.includes("Bearer"));return Response.json({choices:[{message:{content:JSON.stringify({title:"Hai",out:9})}}]});};
 try{const result=await ai.fetch(make({Authorization:"Bearer prisme_test_token_0000"}));assert.equal(result.status,200);const {plan}=await result.json();assert.equal(plan.title,"Hai");assert.equal(plan.out,5);}finally{globalThis.fetch=old;}
});