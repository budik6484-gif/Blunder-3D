import {Client} from "@modelcontextprotocol/sdk/client/index.js";
import {StreamableHTTPClientTransport} from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import {normalizePlan} from "../lib/plan.js";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const toolName="compose_portrait_video";
const gateway="https://ai-gateway.vercel.sh/v1/chat/completions";
const mcpURL="https://prisme-cut-studio.vercel.app/api/mcp";
async function handler(req){
  if(req.method!=="POST") return json({error:"Gunakan POST."},405);
  const key=(req.headers.get("authorization")||"").match(/^Bearer ([\w.-]{16,350})$/)?.[1];
  if(!key) return json({error:"Masukkan API key Vercel AI Gateway milikmu."},401);
  let mcp;
  try{
    if(Number(req.headers.get("content-length"))>12000) return json({error:"Permintaan terlalu besar."},413);
    const body=await req.text();
    if(body.length>12000) return json({error:"Permintaan terlalu besar."},413);
    const {prompt,duration,current,blank}=JSON.parse(body);
    if(typeof prompt!=="string"||!prompt.trim()||prompt.length>650||!Number.isFinite(duration)||duration<=0||duration>3600) return json({error:"Instruksi tidak valid."},400);
    const base=normalizePlan(current||{},duration);
    const signal=AbortSignal.timeout(45000);
    mcp=new Client({name:"prisme-ai-editor",version:"0.2.0"});
    await mcp.connect(new StreamableHTTPClientTransport(new URL(mcpURL),{requestInit:{signal}}),{signal,timeout:7000});
    const tool=(await mcp.listTools({}, {signal,timeout:7000})).tools.find(t=>t.name===toolName);
    const schema=tool?.inputSchema?.properties?.changes;
    if(!schema) throw Error("MCP tidak menyediakan alat komposisi.");
    const response=await fetch(gateway,{
      method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},signal,
      body:JSON.stringify({model:process.env.PRISME_AI_MODEL||"openai/gpt-4.1-mini",max_tokens:1500,
        tools:[{type:"function",function:{name:toolName,description:tool.description,parameters:schema}}],
        tool_choice:{type:"function",function:{name:toolName}},parallel_tool_calls:false,
        messages:[{role:"system",content:"Edit a vertical timeline. You cannot see footages. Call the composition tool with only the fields requested; elements replaces the entire array, so retain existing elements when adding. Layer times are seconds relative to source, x/y from 0 to 1, and size is scale. When source is blank, create a composition with timed title, shapes, and motion; never claim photographic generation."},
          {role:"user",content:JSON.stringify({prompt,duration,current:base,blank:blank===true})}]
      })
    });
    if(!response.ok) return json({error:response.status===401||response.status===403?"API key ditolak. Periksa akses AI Gateway.":response.status===429?"Kuota AI Gateway habis atau sedang dibatasi.":"AI Gateway belum bisa memproses permintaan."},502);
    const call=(await response.json()).choices?.[0]?.message?.tool_calls?.find(c=>c.function?.name===toolName);
    if(!call) throw Error("AI tidak memilih alat MCP.");
    const changes=JSON.parse(call.function.arguments);
    const result=await mcp.callTool({name:toolName,arguments:{duration,current:base,changes} },undefined,{signal,timeout:8000});
    const value=result.content?.find(c=>c.type==="text")?.text;
    if(result.isError||!value) throw Error("Server MCP tidak dapat menerapkan rencana.");
    return json({plan:normalizePlan(JSON.parse(value),duration,base),tool:toolName});
  }catch{ return json({error:"AI atau MCP belum bisa menerapkan edit. Coba lagi atau lanjutkan secara manual."},502); }
  finally{if(mcp)await mcp.close().catch(()=>{});}
}
export default {fetch:handler};