import test from "node:test";
import assert from "node:assert/strict";
import {assetCode,openAssetCode,fetchAsset} from "../lib/assets.js";
import mcp from "../api/mcp.js";
const id="31212130-2f29-470b-8e8b-12aa2cd4c919";
test("inline MCP transfer preserves exact bytes and sanitizes names",async()=>{
 const base64=btoa("hello");const req=new Request("https://prisme-cut-studio.vercel.app/api/mcp",{method:"POST",headers:{Accept:"application/json, text/event-stream","Content-Type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{name:"upload_project_asset",arguments:{id,name:"../clip.html",mime:"text/plain",base64}}})});
 const res=await mcp.fetch(req);assert.equal(res.status,200);const code=await res.text();const entry=openAssetCode(code);
 assert.equal(entry.id,id);assert.ok(entry.name.endsWith(".txt"));assert.ok(!entry.name.includes("/"));assert.equal(await (await fetchAsset(entry)).text(),"hello");
});
test("URL transfer rejects unsafe targets and imports only from vetted explicit input",async()=>{
 for(const sourceUrl of ["http://example.com/x","https://127.0.0.1/x","https://localhost/x","https://user:pw@example.com/x","https://example.com/x#tracking"]){assert.throws(()=>assetCode({id,name:"video",mime:"video/mp4",sourceUrl}));}
 assert.throws(()=>assetCode({id,name:"foo",mime:"text/html",base64:btoa("bad")}));
 const x=openAssetCode(assetCode({id,name:"Clip",mime:"video/mp4",sourceUrl:"https://example.org/clip.mp4"}));
 const f=globalThis.fetch;globalThis.fetch=async(u,opts)=>{assert.equal(u,x.sourceUrl);assert.equal(opts.credentials,"omit");assert.equal(opts.redirect,"error");return new Response(new Uint8Array([1,2,3]),{headers:{"Content-Type":"video/mp4"}});};
 try{assert.equal((await fetchAsset(x)).size,3);}finally{globalThis.fetch=f;}
});
