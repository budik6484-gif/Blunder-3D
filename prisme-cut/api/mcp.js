import {createMcpHandler} from "mcp-handler";
import {z} from "zod";
import {normalizePlan,effects,looks,elementTypes,shapes,marks,moves,palette} from "../lib/plan.js";
const num=z.number().optional();
export const layerFields={type:z.enum(elementTypes),text:z.string().max(100).optional(),mark:z.enum(marks).optional(),shape:z.enum(shapes).optional(),effect:z.enum(["orbit","ribbon"]).optional(),color:z.enum(palette).optional(),motion:z.enum(moves).optional(),x:num,y:num,size:num,opacity:num,rotation:num,start:num,end:num};
export const editFields={in:num,out:num,title:z.string().max(100).optional(),position:z.enum(["top","middle","bottom"]).optional(),effect:z.enum(effects).optional(),look:z.enum(looks).optional(),zoom:num,volume:num,elements:z.array(z.object(layerFields)).max(20).optional()};
const edit=z.object(editFields);
const descriptor={description:"Apply a validated, non-destructive edit plan to a Prisme Cut timeline. This plans the render but never receives uploaded video.",
  inputSchema:{duration:z.number().positive().max(3600),current:edit.optional(),changes:edit},
  annotations:{readOnlyHint:true,idempotentHint:true,openWorldHint:false}};
const handler=createMcpHandler(server=>{
  server.registerTool("compose_portrait_video",descriptor,({duration,current,changes})=>({
    content:[{type:"text",text:JSON.stringify(normalizePlan(changes,duration,normalizePlan(current||{},duration)))}]
  }));
  server.registerTool("validate_portrait_edit",{...descriptor,description:"Validate an existing or proposed edit plan; returns sanitized, render-ready timeline settings."},({duration,current,changes})=>({
    content:[{type:"text",text:JSON.stringify(normalizePlan(changes,duration,normalizePlan(current||{},duration)))}]
  }));
},{serverInfo:{name:"Prisme Cut",version:"0.2.0"}},{basePath:"/api",disableSse:true,maxDuration:15});
export default {fetch:handler};