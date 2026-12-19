import test from "node:test";
import assert from "node:assert/strict";
import {createHandoff,readHandoff,promptForAI,MCP_URL} from "../lib/handoff.js";
import mcp from "../api/mcp.js";
const id="31212130-2f29-470b-8e8b-12aa2cd4c919";
test("handoff preserves Unicode and clips times; includes no media",()=>{
 const t=createHandoff({id,length:6,current:{title:"Asal",volume:.7},changes:{title:"Langit sore 🌆",elements:[{type:"sticker",start:1,end:99}]}});
 assert.equal(readHandoff(t.code).id,id);const p=readHandoff(t.url).plan;
 assert.equal(p.title,"Langit sore 🌆");assert.equal(p.volume,.7);assert.equal(p.elements[0].end,6);
 assert.throws(()=>readHandoff("PCUT1.invalid"));assert.throws(()=>createHandoff({id:"bad",length:4,changes:{}}));
 assert.ok(promptForAI({id,duration:6,plan:p,file:new Blob(["NEVER"]) }).includes("prepare_edit_handoff"));
 assert.ok(!promptForAI({id,duration:6,plan:p,file:new Blob(["NEVER"])}).includes("NEVER"));
});
test("external MCP discovers handoff and returns import code",async()=>{
 const call=(method,params)=>mcp.fetch(new Request(MCP_URL,{method:"POST",headers:{Accept:"application/json, text/event-stream","Content-Type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:2,method,params})}));
 const tools=await call("tools/list",{});assert.equal(tools.status,200);assert.ok((await tools.text()).includes("prepare_edit_handoff"));
 const result=await call("tools/call",{name:"prepare_edit_handoff",arguments:{id,length:4,changes:{title:"Dari MCP"}}});
 const text=await result.text();assert.equal(result.status,200);assert.equal(readHandoff(text).plan.title,"Dari MCP");
});
