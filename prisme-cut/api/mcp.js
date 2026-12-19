import {createMcpHandler} from "mcp-handler";
import {z} from "zod";
import {normalizePlan,effects,looks,elementTypes,shapes,marks,moves,palette} from "../lib/plan.js";
import {createHandoff,MCP_URL} from "../lib/handoff.js";
import {assetCode,assetTypes} from "../lib/assets.js";
const num=z.number().optional();
export const layerFields={assetId:z.string().uuid().optional(),type:z.enum(elementTypes),text:z.string().max(100).optional(),mark:z.enum(marks).optional(),shape:z.enum(shapes).optional(),effect:z.enum(["orbit","ribbon"]).optional(),color:z.enum(palette).optional(),motion:z.enum(moves).optional(),x:num,y:num,size:num,opacity:num,rotation:num,start:num,end:num};
export const editFields={in:num,out:num,title:z.string().max(100).optional(),position:z.enum(["top","middle","bottom"]).optional(),effect:z.enum(effects).optional(),look:z.enum(looks).optional(),zoom:num,volume:num,elements:z.array(z.object(layerFields)).max(20).optional()};
const edit=z.object(editFields);
const descriptor={description:"Apply a validated, non-destructive edit plan to a Prisme Cut timeline. This plans the render but never receives uploaded video.",
  inputSchema:{duration:z.number().positive().max(3600),current:edit.optional(),changes:edit},
  annotations:{readOnlyHint:true,idempotentHint:true,openWorldHint:false}};
const handler=createMcpHandler(server=>{
  server.registerTool("upload_project_asset",{
    title:"Transfer a file into a Prisme Cut project",
    description:"Transfer only to a project the user has selected. Input id is the project's identifier from AI Connect. Use raw base64 for a video/image/audio/document up to 768 KB, or a direct HTTPS URL accessible from the user's browser for larger files up to 120 MB. The server validates and packages bytes or the URL; it never opens remote URLs or stores uploads. Return the complete PCAS1 code. The project owner must review and approve the import.",
    inputSchema:{id:z.string().uuid(),name:z.string().min(1).max(100),mime:z.enum(assetTypes),sourceUrl:z.string().max(2000).optional(),base64:z.string().max(1048576).optional()},
    annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}
  },args=>{
    try{const code=assetCode(args);return {content:[{type:"text",text:"Di proyek asal buka AI Connect → Impor aset. Salin kode lengkap:\n"+code}]};}
    catch(err){return {isError:true,content:[{type:"text",text:err.message}]};}
  });

  server.registerTool("prepare_edit_handoff",{
    title:"Prepare an edit for Prisme Cut",
    description:"Use from a connected AI website. Take id, length, and current from the context copied from Prisme Cut. Put requested edits in changes only. Do not invent an id. The user reviews and applies the result in their local project; no media is accessible.",
    inputSchema:{id:z.string().uuid(),length:z.number().positive().max(3600),current:edit.optional(),changes:edit},
    annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}
  },args=>{
    const result=createHandoff(args);
    const text="Tinjau edit: "+result.url+"\n\nKode impor (salin semua):\n"+result.code;
    return {content:[{type:"text",text}],structuredContent:{url:result.url,code:result.code}};
  });
  server.registerTool("get_prisme_connection",{
    title:"Get Prisme Cut connection instructions",
    description:"How an AI website can return edits to the user's local Prisme Cut studio.",
    inputSchema:{},annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}
  },()=>({content:[{type:"text",text:JSON.stringify({mcp:MCP_URL,transport:"Streamable HTTP",instructions:"Ask the user to open a project and use AI Connect → Salin instruksi proyek. Then call prepare_edit_handoff. Return its URL and complete PCUT1 code. Only the user can apply and render changes in the studio."})}]}));

  server.registerTool("compose_portrait_video",descriptor,({duration,current,changes})=>({
    content:[{type:"text",text:JSON.stringify(normalizePlan(changes,duration,normalizePlan(current||{},duration)))}]
  }));
  server.registerTool("validate_portrait_edit",{...descriptor,description:"Validate an existing or proposed edit plan; returns sanitized, render-ready timeline settings."},({duration,current,changes})=>({
    content:[{type:"text",text:JSON.stringify(normalizePlan(changes,duration,normalizePlan(current||{},duration)))}]
  }));
},{serverInfo:{name:"Prisme Cut",version:"2.0.0"}},{basePath:"/api",disableSse:true,maxDuration:15});
export default {fetch:handler};