import {createMcpHandler} from "mcp-handler";
import {z} from "zod";
import {normalizePlan, effects, looks} from "../lib/plan.js";
const handler=createMcpHandler((server)=>{
  server.registerTool("validate_portrait_edit",{description:"Validates non-destructive timeline edits for Prisme Cut. Does not upload, access, or render any media.",inputSchema:{
    duration:z.number().min(0).max(3600),in:z.number().optional(),out:z.number().optional(),
    title:z.string().max(100).optional(),position:z.enum(["top","middle","bottom"]).optional(),
    effect:z.enum(effects).optional(),look:z.enum(looks).optional(),zoom:z.number().optional(),volume:z.number().optional()
  },annotations:{readOnlyHint:true,idempotentHint:true,openWorldHint:false}},({duration,...p})=>({
    content:[{type:"text",text:JSON.stringify(normalizePlan(p,duration))}]
  }));
},{serverInfo:{name:"Prisme Cut",version:"0.1.0"}},{basePath:"/api",disableSse:true,maxDuration:15});
export default {fetch:handler};